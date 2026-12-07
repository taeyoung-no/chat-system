import { Router } from "express";
import { User } from "../models/user.js";
import bcrypt from "bcrypt";

export const authRouter = Router();

const USERNAME_RULE = /^[a-zA-Z0-9_]{4,20}$/;

function parseCredentials(body: unknown) {
  const { username, password } = (body ?? {}) as Record<string, unknown>;
  if (typeof username !== "string" || typeof password !== "string") return null;
  return { username, password };
}

authRouter.post("/signup", async (req, res) => {
  const creds = parseCredentials(req.body);
  if (
    !creds ||
    !USERNAME_RULE.test(creds.username) ||
    creds.password.length < 8 ||
    Buffer.byteLength(creds.password) > 72
  ) {
    res.status(400).json({ message: "똑바로 입력하세요." });
    return;
  }

  try {
    const user = await User.create({
      username: creds.username,
      password: await bcrypt.hash(creds.password, 10),
    });
    res.status(201).json({ id: user.id, username: user.username });
  } catch (err) {
    // E11000: unique 인덱스 중복
    if ((err as { code?: number }).code === 11000) {
      res.status(409).json({ message: "username 중복임." });
      return;
    }
    throw err;
  }
});

authRouter.post("/login", async (req, res) => {
  const creds = parseCredentials(req.body);
  if (!creds) {
    res.status(400).json({ message: "똑바로 입력하세요." });
    return;
  }

  const user = await User.findOne({ username: creds.username });
  if (!user || !(await bcrypt.compare(creds.password, user.password))) {
    res.status(401).json({ message: "뭔가 잘못 입력함." });
    return;
  }

  req.session.userId = user.id;
  res.json({ id: user.id, username: user.username });
});
