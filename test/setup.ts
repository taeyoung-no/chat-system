import { afterAll, beforeAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import { connectDB } from "../src/db.js";
import { User } from "../src/models/user.js";

beforeAll(async () => {
  await connectDB();
  await User.init();
});

beforeEach(async () => {
  await User.deleteMany({});
  await mongoose.connection.collection("sessions").deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});
