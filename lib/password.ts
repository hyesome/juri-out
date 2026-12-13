import "server-only";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** 글 비밀번호를 "salt:hash" 형태로 저장 (원문은 저장하지 않음) */
export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(pw, salt, 32);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function checkPassword(pw: string, stored: string | null | undefined): boolean {
  if (!stored || !pw) return false;
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(pw, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}
