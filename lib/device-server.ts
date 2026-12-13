import "server-only";
import { cookies } from "next/headers";
import { DEVICE_COOKIE } from "./device";

/** 요청한 기기의 익명 ID (proxy.ts 가 처음 방문 때 만들어 둠). 형식이 이상하면 null */
export async function deviceId(): Promise<string | null> {
  const v = (await cookies()).get(DEVICE_COOKIE)?.value ?? "";
  return /^[0-9a-f-]{36}$/.test(v) ? v : null;
}

/** 관리자 코드 확인 (ADMIN_CODE 가 비어 있으면 관리자 기능 꺼짐) */
export function isAdminCode(code: unknown): boolean {
  const admin = process.env.ADMIN_CODE;
  return !!admin && typeof code === "string" && code.trim() === admin;
}
