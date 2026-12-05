import type { ErrorRequestHandler, RequestHandler } from "express";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ message: "그런 경로는 없는데요." });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ message: "똑바로 입력하세요." });
    return;
  }

  console.error(err);
  res.status(500).json({ message: "뭔가 잘못됨." });
};
