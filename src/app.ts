import express from "express";
import { sessionMiddleware } from "./session.js";
import { authRouter } from "./routes/auth.js";

export const app = express();

app.use(express.json());
app.use(sessionMiddleware);

app.get("/api/hello", (_req, res) => {
  res.send("Hello, World!");
});

app.use("/api/auth", authRouter);
