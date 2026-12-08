import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Server } from "socket.io";
import { io as connect, type Socket } from "socket.io-client";
import { Types } from "mongoose";
import { createClient } from "redis";
import { createAdapter } from "@socket.io/redis-adapter";
import { app } from "../src/app.js";
import { setupSocket } from "../src/socket.js";
import { Room } from "../src/models/room.js";
import { signupAndLogin } from "./helpers.js";

async function startInstance() {
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const redis = createClient({ url: process.env.REDIS_URL });
  const subClient = redis.duplicate();
  await Promise.all([redis.connect(), subClient.connect()]);
  io.adapter(createAdapter(redis, subClient));
  setupSocket(io, redis);

  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  const url = `http://localhost:${(httpServer.address() as AddressInfo).port}`;
  const close = async () => {
    await io.close();
    await Promise.all([redis.close(), subClient.close()]);
  };
  return { url, close };
}

let instances: Awaited<ReturnType<typeof startInstance>>[];
let urlA: string;
let urlB: string;
let cookie: string;
let roomA: string;
let roomB: string;
const sockets: Socket[] = [];

beforeAll(async () => {
  instances = await Promise.all([startInstance(), startInstance()]);
  [urlA, urlB] = instances.map(({ url }) => url);
});

afterAll(async () => {
  await Promise.all(instances.map(({ close }) => close()));
});

beforeEach(async () => {
  let userId: string;
  ({ cookie, userId } = await signupAndLogin());
  roomA = (await Room.create({ name: "A", owner: userId })).id;
  roomB = (await Room.create({ name: "B", owner: userId })).id;
});

afterEach(() => {
  sockets.splice(0).forEach((socket) => socket.close());
});

function open(url = urlA, withCookie = true) {
  const socket = connect(url, {
    transports: ["websocket"],
    extraHeaders: withCookie ? { cookie } : {},
    reconnection: false,
    forceNew: true,
  });
  sockets.push(socket);
  return new Promise<Socket>((resolve, reject) => {
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", (err) => reject(err));
  });
}

const join = (socket: Socket, roomId: string) => socket.emitWithAck("join", { roomId });
const send = (socket: Socket, text: string) => socket.emitWithAck("message", { text });
const nextMessages = (socket: Socket) => new Promise((resolve) => socket.once("messages", resolve));
const received = (socket: Socket) => {
  const messages: unknown[] = [];
  socket.on("messages", (batch: unknown[]) => messages.push(...batch));
  return messages;
};

describe("connect", () => {
  it("로그인 안 했으면 거부", async () => {
    await expect(open(urlA, false)).rejects.toThrow();
  });
});

describe("join", () => {
  it("없는 방이면 실패", async () => {
    const socket = await open();
    expect(await join(socket, new Types.ObjectId().toString())).toMatchObject({ ok: false });
  });
});

describe("message", () => {
  it("방에 안 들어갔으면 실패", async () => {
    const socket = await open();
    expect(await send(socket, "Hello, World!")).toMatchObject({ ok: false });
  });

  it("text가 공백이면 실패", async () => {
    const socket = await open();
    await join(socket, roomA);
    expect(await send(socket, " ")).toMatchObject({ ok: false });
  });

  it("같은 방 사람만 받음", async () => {
    const [sender, sameRoom, otherRoom] = await Promise.all([open(), open(), open()]);
    await join(sender, roomA);
    await join(sameRoom, roomA);
    await join(otherRoom, roomB);
    const otherRoomMessages = received(otherRoom);

    const arrived = nextMessages(sameRoom);
    expect(await send(sender, "Hello, World!")).toEqual({ ok: true });

    expect(await arrived).toEqual([{ username: "username", text: "Hello, World!", sentAt: expect.any(Number) }]);
    await new Promise((r) => setTimeout(r, 50));
    expect(otherRoomMessages).toEqual([]);
  });

  it("샘플링 결과 중복이 없으며 순서를 유지함", async () => {
    const [sender, receiver] = await Promise.all([open(), open()]);
    await join(sender, roomA);
    await join(receiver, roomA);

    const arrived = nextMessages(receiver);
    const texts = Array.from({ length: 40 }, (_, i) => String(i + 1));
    await Promise.all(texts.map((text) => send(sender, text)));

    const batch = (await arrived) as { text: string }[];
    const got = batch.map(({ text }) => Number(text));
    expect(got).toHaveLength(30);
    expect(got).toEqual([...new Set(got)].sort((a, b) => a - b));
  });

  it("다른 방으로 옮기면 이전 방 메시지 안 받음", async () => {
    const [sender, mover] = await Promise.all([open(), open()]);
    await join(sender, roomA);
    await join(mover, roomA);
    await join(mover, roomB);
    const moverMessages = received(mover);

    await send(sender, "Hello, World!");

    await new Promise((r) => setTimeout(r, 200));
    expect(moverMessages).toEqual([]);
  });
});

describe("멀티 인스턴스", () => {
  it("인스턴스 두 개여도 정상 작동", async () => {
    const [senderA, senderB, receiverA, receiverB] = await Promise.all([open(urlA), open(urlB), open(urlA), open(urlB)]);
    await Promise.all([senderA, senderB, receiverA, receiverB].map((socket) => join(socket, roomA)));

    const arrived = Promise.all([nextMessages(receiverA), nextMessages(receiverB)]);
    const texts = Array.from({ length: 20 }, (_, i) => String(i + 1));
    await Promise.all(texts.flatMap((text) => [send(senderA, `A${text}`), send(senderB, `B${text}`)]));

    const [batchA, batchB] = await arrived;
    expect(batchA).toHaveLength(30);
    expect(batchB).toEqual(batchA);
  });
});
