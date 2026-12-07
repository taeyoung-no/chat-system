import request from "supertest";
import { app } from "../src/app.js";

// 가입 + 로그인 후 "sid=..." 쿠키와 userId 반환
export async function signupAndLogin() {
  const creds = { username: "username", password: "qwer1234" };

  const signupRes = await request(app).post("/api/auth/signup").send(creds);
  const loginRes = await request(app).post("/api/auth/login").send(creds);

  const cookie = (loginRes.headers["set-cookie"] as unknown as string[])[0].split(";")[0];
  return { cookie, userId: signupRes.body.id as string };
}
