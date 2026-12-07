import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { Room } from "../src/models/room.js";

const creds = { username: "username", password: "qwer1234" };

let cookie: string;
let userId: string;

beforeEach(async () => {
  const signupRes = await request(app).post("/api/auth/signup").send(creds);
  userId = signupRes.body.id;

  const loginRes = await request(app).post("/api/auth/login").send(creds);
  cookie = (loginRes.headers["set-cookie"] as unknown as string[])[0].split(";")[0];
});

const createRoom = (body: unknown, withCookie = true) => {
  const req = request(app).post("/api/rooms");
  if (withCookie) req.set("Cookie", cookie);
  return req.send(body as object);
};

describe("POST /api/rooms", () => {
  it("정상적인 요청이면 201과 id, name 반환, owner는 로그인한 유저", async () => {
    const res = await createRoom({ name: "room" });

    const room = await Room.findOne({ name: "room" });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: room!.id, name: "room" });
    expect(room!.owner.toString()).toBe(userId);
  });

  it("로그인 안 했으면 401", async () => {
    const res = await createRoom({ name: "room" }, false);
    expect(res.status).toBe(401);
  });

  it("NoSQL Injection이면 400", async () => {
    const res = await createRoom({ name: { $ne: null } });
    expect(res.status).toBe(400);
  });

  it("name이 공백이면 400", async () => {
    const res = await createRoom({ name: " " });
    expect(res.status).toBe(400);
  });

  it("name 30자 초과면 400", async () => {
    const res = await createRoom({ name: "a".repeat(31) });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/rooms", () => {
  it("로그인 안 해도 200, 최신순 목록 반환", async () => {
    await createRoom({ name: "old" });
    await createRoom({ name: "new" });

    const res = await request(app).get("/api/rooms");

    expect(res.status).toBe(200);
    expect(res.body.map((room: { name: string }) => room.name)).toEqual(["new", "old"]);
  });
});
