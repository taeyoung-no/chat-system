import { describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { app } from "../src/app.js";
import { User } from "../src/models/user.js";

const signup = (body: unknown) => request(app).post("/api/auth/signup").send(body as object);
const login = (body: unknown) => request(app).post("/api/auth/login").send(body as object);

const creds = { username: "username", password: "qwer1234" };

describe("POST /api/auth/signup", () => {
  it("정상적인 요청이면 201과 id, username 반환", async () => {
    const res = await signup(creds);

    const user = await User.findOne({ username: "username" });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: user!.id, username: "username" });
  });

  it("password 암호화", async () => {
    await signup(creds);

    const user = await User.findOne({ username: "username" });
    expect(await bcrypt.compare("qwer1234", user!.password)).toBe(true);
  });

  it("NoSQL Injection이면 400", async () => {
    const res = await signup({ username: { $ne: null }, password: "qwer1234" });
    expect(res.status).toBe(400);
  });

  it("username 4자 미만이면 400", async () => {
    const res = await signup({ username: "abc", password: "qwer1234" });
    expect(res.status).toBe(400);
  });

  it("password 8자 미만이면 400", async () => {
    const res = await signup({ username: "username", password: "qwer123" });
    expect(res.status).toBe(400);
  });

  it("username 중복이면 409", async () => {
    await signup(creds);

    const res = await signup({ username: "username", password: "qwer1234" });
    expect(res.status).toBe(409);
  });
});

describe("POST /api/auth/login", () => {
  it("정상적인 요청이면 200, HttpOnly sid 쿠키 반환, 세션에 userId 저장", async () => {
    const { body: user } = await signup(creds);

    const res = await login(creds);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: user.id, username: "username" });

    const cookie = (res.headers["set-cookie"] as unknown as string[])[0];
    expect(cookie).toMatch(/^sid=/);
    expect(cookie).toMatch(/HttpOnly/);

    const session = await mongoose.connection.collection("sessions").findOne();
    expect(JSON.parse(session?.session).userId).toBe(user.id);
  });

  it("password 틀리면 401, 쿠키도 없음", async () => {
    await signup(creds);

    const res = await login({ username: "username", password: "qwer5678" });
    expect(res.status).toBe(401);
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("없는 username이면 401", async () => {
    const res = await login(creds);
    expect(res.status).toBe(401);
  });

  it("NoSQL Injection이면 400", async () => {
    await signup(creds);

    const res = await login({ username: { $ne: null }, password: "qwer1234" });
    expect(res.status).toBe(400);
  });
});
