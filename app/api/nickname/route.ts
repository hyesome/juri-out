import { NextResponse } from "next/server";
import { DEVICE_MAX_AGE, NICK_COOKIE, NICK_MAX } from "@/lib/device";
import { deviceId } from "@/lib/device-server";
import { db } from "@/lib/supabase";

// 닉네임 저장: 쿠키에 기억하고, 관리자가 볼 수 있게 기기 ID 와 함께 DB 에도 남김
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { nickname?: string };
  const nickname = (body.nickname ?? "").trim().replace(/\s+/g, " ");
  if (!nickname || nickname.length > NICK_MAX) {
    return NextResponse.json({ error: `닉네임은 1~${NICK_MAX}자로 적어 주세요.` }, { status: 400 });
  }
  const device = await deviceId();
  if (device) {
    try {
      await db().from("devices").upsert({ device_id: device, nickname, updated_at: new Date().toISOString() });
    } catch {
      // DB 가 없어도 닉네임 쿠키는 저장
    }
  }
  const res = NextResponse.json({ ok: true, nickname });
  res.cookies.set(NICK_COOKIE, encodeURIComponent(nickname), {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEVICE_MAX_AGE,
  });
  return res;
}
