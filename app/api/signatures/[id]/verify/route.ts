import { NextResponse } from "next/server";
import { authorize } from "@/lib/signature-auth";

// 수정 화면에 들어가기 전 비밀번호 확인
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const body = (await request.json().catch(() => ({}))) as { password?: unknown };
  const auth = await authorize((await params).id, typeof body.password === "string" ? body.password : "");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  return NextResponse.json({ ok: true });
}
