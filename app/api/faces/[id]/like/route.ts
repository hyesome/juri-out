import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { deviceId } from "@/lib/device-server";

// 웃겨요 누르기/취소 (기기마다 한 번)
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const device = await deviceId();
  if (!Number.isInteger(id) || !device) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  const body = (await request.json().catch(() => ({}))) as { like?: boolean };
  const q = db().from("face_likes");
  const { error } = body.like === false
    ? await q.delete().eq("face_id", id).eq("device_id", device)
    : await q.upsert({ face_id: id, device_id: device }, { onConflict: "face_id,device_id", ignoreDuplicates: true });
  if (error) return NextResponse.json({ error: "반영하지 못했어요." }, { status: 500 });
  const { count } = await db().from("face_likes").select("face_id", { count: "exact", head: true }).eq("face_id", id);
  return NextResponse.json({ liked: body.like !== false, likes: count ?? 0 });
}
