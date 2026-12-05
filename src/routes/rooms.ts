import { Router } from "express";
import { Room } from "../models/room.js";
import { requireLogin } from "../middleware/requireLogin.js";

export const roomsRouter = Router();

roomsRouter.post("/", requireLogin, async (req, res) => {
  const { name } = (req.body ?? {}) as Record<string, unknown>;
  if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 30) {
    res.status(400).json({ message: "똑바로 입력하세요." });
    return;
  }

  const room = await Room.create({ name: name.trim(), owner: req.session.userId });
  res.status(201).json({ id: room.id, name: room.name });
});

// TODO: 커서 페이지네이션
roomsRouter.get("/", async (_req, res) => {
  const rooms = await Room.find().sort({ _id: -1 });
  res.json(rooms.map((room) => ({ id: room.id, name: room.name })));
});
