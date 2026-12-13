import { NextResponse } from "next/server";
import { GATE_COOKIE, gateToken } from "@/lib/gate";

export async function POST(request: Request) {
  const code = process.env.ACCESS_CODE;
  if (!code) return NextResponse.json({ ok: true });
  const body = (await request.json().catch(() => ({}))) as { code?: string };
  if ((body.code ?? "").trim() !== code) {
    return NextResponse.json({ error: "입장 코드가 틀렸어요." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(GATE_COOKIE, await gateToken(code), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return res;
}
