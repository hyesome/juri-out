import { NextResponse } from "next/server";
import { db, PHOTO_BUCKET } from "@/lib/supabase";
import { deviceId } from "@/lib/device-server";
import { MESSAGE_MAX, NAME_MAX, PASSWORD_MAX, PASSWORD_MIN, PHOTO_BYTES_MAX, PHOTO_MAX } from "@/lib/limits";
import { hashPassword } from "@/lib/password";

const ALLOWED = new Map([
  ["image/webp", "webp"],
  ["image/jpeg", "jpg"],
]);

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: Request) {
  const device = await deviceId(); // 같은 기기에서 쓴 글 구분용 (화면에는 안 보임)
  const form = await request.formData().catch(() => null);
  if (!form) return bad("잘못된 요청입니다.");
  const name = String(form.get("name") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const photos = form.getAll("photos").filter((v): v is File => v instanceof File);

  if (!name || name.length > NAME_MAX) return bad(`서명인은 1~${NAME_MAX}자로 적어 주세요.`);
  if (!message || message.length > MESSAGE_MAX) return bad(`촉구문은 1~${MESSAGE_MAX}자로 적어 주세요.`);
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
    return bad(`비밀번호는 ${PASSWORD_MIN}~${PASSWORD_MAX}자로 정해 주세요.`);
  if (photos.length > PHOTO_MAX) return bad(`사진은 최대 ${PHOTO_MAX}장까지예요.`);
  for (const p of photos) {
    if (!ALLOWED.has(p.type)) return bad("사진 형식을 읽을 수 없어요.");
    if (p.size > PHOTO_BYTES_MAX) return bad("사진 용량이 너무 커요.");
  }

  let sig: { id: number } | null = null;
  try {
    const res = await db().from("signatures").insert({ name, message, device_id: device, password_hash: hashPassword(password) }).select("id").single();
    sig = res.error ? null : res.data;
  } catch {
    sig = null; // 환경 변수 누락 등
  }
  if (!sig) return bad("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);

  const rows: { signature_id: number; path: string }[] = [];
  for (const p of photos) {
    const path = `sig/${sig.id}/${crypto.randomUUID()}.${ALLOWED.get(p.type)}`;
    const { error: upErr } = await db().storage.from(PHOTO_BUCKET).upload(path, p, { contentType: p.type, upsert: false });
    if (!upErr) rows.push({ signature_id: sig.id, path });
  }
  if (rows.length) await db().from("signature_photos").insert(rows);

  return NextResponse.json({ id: sig.id, photos: rows.length, skipped: photos.length - rows.length });
}
