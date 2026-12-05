import type { RequestHandler } from "express";

export const requireLogin: RequestHandler = (req, res, next) => {
  if (!req.session.userId) {
    res.status(401).json({ message: "로그인부터 하세요." });
    return;
  }
  next();
};
