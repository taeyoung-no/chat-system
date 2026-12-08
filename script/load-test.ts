import { io, type Socket } from "socket.io-client";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const VIEWERS = Number(process.env.VIEWERS ?? 15000);
const RATE = Number(process.env.RATE ?? 30);
const DURATION = Number(process.env.DURATION ?? 30);
const RAMP = Number(process.env.RAMP ?? 60);
const DEADLINE = 5000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const latencies: number[] = [];
let sent = 0;
let connectFailed = 0;
let joinFailed = 0;
let disconnected = 0;

// 테스트 계정 로그인, 방 만들기
const creds = JSON.stringify({ username: "username", password: "qwer1234" });
const headers = { "Content-Type": "application/json" };
await fetch(`${BASE_URL}/api/auth/signup`, {
  method: "POST",
  headers,
  body: creds,
});
const login = await fetch(`${BASE_URL}/api/auth/login`, {
  method: "POST",
  headers,
  body: creds,
});
const cookie = login.headers.getSetCookie()[0].split(";")[0];
const room = await fetch(`${BASE_URL}/api/rooms`, {
  method: "POST",
  headers: { ...headers, Cookie: cookie },
  body: JSON.stringify({ name: "username" }),
});
const { id: roomId } = await room.json();

// RAMP초 동안 시청자 접속
async function viewer() {
  const socket = io(BASE_URL, {
    transports: ["websocket"],
    extraHeaders: { cookie },
    reconnection: false,
    forceNew: true,
  });

  try {
    await new Promise((resolve, reject) => {
      socket.once("connect", () => resolve(undefined));
      socket.once("connect_error", reject);
    });
  } catch {
    connectFailed++;
    return socket;
  }

  socket.on("disconnect", (reason) => reason === "ping timeout" && disconnected++);
  socket.on("messages", (batch: { text: string }[]) => {
    const now = Date.now();
    batch.forEach((msg) => latencies.push(now - Number(msg.text)));
  });
  const res = await socket.emitWithAck("join", { roomId });
  if (!res.ok) joinFailed++;
  return socket;
}

const sockets: Promise<Socket>[] = [];
for (let i = 0; i < VIEWERS; i++) {
  sockets.push(viewer());
  await sleep((RAMP * 1000) / VIEWERS);
}
const all = await Promise.all(sockets);
await sleep(2000);

// DURATION초 동안 RATE명이 초당 한 개 전송
const senders = all.slice(0, RATE).map(async (socket, i) => {
  await sleep((i / RATE) * 1000);
  for (let t = 0; t < DURATION; t++) {
    socket.emit("message", { text: String(Date.now()) });
    sent++;
    await sleep(1000);
  }
});
await Promise.all(senders);
await sleep(DEADLINE);

// 결과
all.forEach((socket) => socket.close());
latencies.sort((a, b) => a - b);
const expected = sent * VIEWERS;
const delivered = latencies.filter((ms) => ms <= DEADLINE).length;
const p95 = latencies[Math.ceil(0.95 * expected) - 1];

console.log(`
viewers: ${VIEWERS}, rate: ${RATE}/s, duration: ${DURATION}s
sent: ${sent}
delivered within ${DEADLINE / 1000}s: ${delivered} / ${expected} (${((delivered / expected) * 100).toFixed(2)}%)
p95: ${p95 === undefined ? "timeout" : `${p95}ms`}
connect failed: ${connectFailed}, join failed: ${joinFailed}, disconnected: ${disconnected}`);
