import type { Server } from "socket.io";
import type { Request } from "express";
import { isValidObjectId } from "mongoose";
import { sessionMiddleware } from "./session.js";
import { User } from "./models/user.js";
import { Room } from "./models/room.js";

const BATCH_INTERVAL = 100;

type Message = { username: string; text: string; sentAt: number };

export function setupSocket(io: Server) {
  const buffers = new Map<string, Message[]>(); // roomId -> 아직 안 보낸 메시지

  io.engine.use(sessionMiddleware);

  io.use(async (socket, next) => {
    const userId = (socket.request as Request).session.userId;
    // TODO: 세션이 username을 포함하도록 바꾸기
    const user = userId && (await User.findById(userId));
    if (!user) {
      next(new Error("로그인부터 하세요."));
      return;
    }
    socket.data.userId = user.id;
    socket.data.username = user.username;
    next();
  });

  io.on("connection", (socket) => {
    socket.on("join", async (data, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const { roomId } = (data ?? {}) as Record<string, unknown>;
      if (typeof roomId !== "string" || !isValidObjectId(roomId)) {
        reply({ ok: false, message: "똑바로 입력하세요." });
        return;
      }

      try {
        if (!(await Room.exists({ _id: roomId }))) {
          reply({ ok: false, message: "없는 방입니다." });
          return;
        }
      } catch (err) {
        console.error(err);
        reply({ ok: false, message: "뭔가 잘못됨." });
        return;
      }

      if (socket.data.roomId) socket.leave(socket.data.roomId);
      socket.join(roomId);
      socket.data.roomId = roomId;
      reply({ ok: true });
    });

    socket.on("message", (data, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const roomId = socket.data.roomId;
      if (!roomId) {
        reply({ ok: false, message: "방부터 들어가세요." });
        return;
      }

      const { text } = (data ?? {}) as Record<string, unknown>;
      if (typeof text !== "string" || text.trim().length < 1 || text.trim().length > 200) {
        reply({ ok: false, message: "똑바로 입력하세요." });
        return;
      }

      if (!buffers.has(roomId)) {
        buffers.set(roomId, []);
        setTimeout(() => {
          io.to(roomId).emit("messages", buffers.get(roomId));
          buffers.delete(roomId);
        }, BATCH_INTERVAL);
      }
      buffers.get(roomId)!.push({ username: socket.data.username, text: text.trim(), sentAt: Date.now() });
      reply({ ok: true });
    });
  });
}
