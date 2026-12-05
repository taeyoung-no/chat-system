import express from "express";
import { sessionMiddleware } from "./session.js";
import { authRouter } from "./routes/auth.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

export const app = express();

app.use(express.json());
app.use(sessionMiddleware);

app.get("/api/hello", (_req, res) => {
  res.send("Hello, World!");
});

app.use("/api/auth", authRouter);

app.use(notFoundHandler);
app.use(errorHandler);
