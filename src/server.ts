import { createServer } from "node:http";
import { Server } from "socket.io";
import { app } from "./app.js";
import { connectDB } from "./db.js";
import { setupSocket } from "./socket.js";

await connectDB();

const httpServer = createServer(app);
const io = new Server(httpServer);
setupSocket(io);

const PORT = Number(process.env.PORT) || 3000;

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
