import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db, PHOTO_BUCKET } from "@/lib/supabase";
import { deviceId } from "@/lib/device-server";
import { NICK_COOKIE, NICK_MAX } from "@/lib/device";
import { FACE_BYTES_MAX } from "@/lib/limits";

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

// 완성한 얼굴을 모음집에 올리기 (이름은 첫 방문 때 정한 닉네임)
export async function POST(request: Request) {
  const device = await deviceId();
  if (!device) return bad("이 기기를 알아보지 못했어요. 새로고침 후 다시 시도해 주세요.");
  let nickname = "";
  try {
    nickname = decodeURIComponent((await cookies()).get(NICK_COOKIE)?.value ?? "").trim();
  } catch {
    nickname = "";
  }
  if (!nickname || nickname.length > NICK_MAX) return bad("닉네임을 먼저 정해 주세요.");

  const form = await request.formData().catch(() => null);
  const image = form?.get("image");
  if (!(image instanceof File) || image.type !== "image/jpeg") return bad("이미지를 읽을 수 없어요.");
  if (image.size > FACE_BYTES_MAX) return bad("이미지 용량이 너무 커요.");

  const path = `face/${crypto.randomUUID()}.jpg`;
  try {
    const up = await db().storage.from(PHOTO_BUCKET).upload(path, image, { contentType: "image/jpeg", upsert: false });
    if (up.error) return bad("올리지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
    const { data, error } = await db().from("faces").insert({ nickname, path, device_id: device }).select("id").single();
    if (error || !data) {
      await db().storage.from(PHOTO_BUCKET).remove([path]);
      return bad("올리지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
    }
    return NextResponse.json({ id: data.id });
  } catch {
    return bad("올리지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  }
}
