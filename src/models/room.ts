import { Schema, model } from "mongoose";

const roomSchema = new Schema({
  name: { type: String, required: true },
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
});

export const Room = model("Room", roomSchema);
