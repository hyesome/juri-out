import { NextResponse } from "next/server";
import { db, PHOTO_BUCKET } from "@/lib/supabase";
import { deviceId } from "@/lib/device-server";

// 내가 올린 얼굴 지우기 (올린 기기에서만)
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  const device = await deviceId();
  const { data } = await db().from("faces").select("path, device_id").eq("id", id).single();
  if (!data) return NextResponse.json({ error: "이미 지워졌어요." }, { status: 404 });
  if (!device || data.device_id !== device) return NextResponse.json({ error: "올린 기기에서만 지울 수 있어요." }, { status: 403 });
  const { error } = await db().from("faces").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "지우지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  await db().storage.from(PHOTO_BUCKET).remove([data.path]);
  return NextResponse.json({ ok: true });
}
