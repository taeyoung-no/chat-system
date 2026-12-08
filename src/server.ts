import { createServer } from "node:http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";
import { app } from "./app.js";
import { connectDB } from "./db.js";
import { setupSocket } from "./socket.js";

await connectDB();

const httpServer = createServer(app);
const io = new Server(httpServer);

const redis = createClient({ url: process.env.REDIS_URL }); // 저장소 + 발행
const subClient = redis.duplicate(); // 구독
await Promise.all([redis.connect(), subClient.connect()]);
io.adapter(createAdapter(redis, subClient));

setupSocket(io, redis);

const PORT = Number(process.env.PORT) || 3000;

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
