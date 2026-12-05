import type { Server } from "socket.io";
import type { Request } from "express";
import { isValidObjectId } from "mongoose";
import { sessionMiddleware } from "./session.js";
import { User } from "./models/user.js";

export function setupSocket(io: Server) {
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
    socket.on("message", (data, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const { roomId, text } = (data ?? {}) as Record<string, unknown>;
      if (
        typeof roomId !== "string" ||
        !isValidObjectId(roomId) ||
        typeof text !== "string" ||
        text.trim().length < 1 ||
        text.trim().length > 200
      ) {
        reply({ ok: false, message: "똑바로 입력하세요." });
        return;
      }

      io.to(roomId).emit("message", {
        username: socket.data.username,
        text: text.trim(),
        sentAt: Date.now(),
      });
      reply({ ok: true });
    });
  });
}
