import { afterAll, beforeAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import { connectDB } from "../src/db.js";
import { User } from "../src/models/user.js";
import { Room } from "../src/models/room.js";

beforeAll(async () => {
  await connectDB();
  await User.init();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Room.deleteMany({});
  await mongoose.connection.collection("sessions").deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});
