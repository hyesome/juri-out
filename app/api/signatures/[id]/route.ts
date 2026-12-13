import { NextResponse } from "next/server";
import { db, PHOTO_BUCKET } from "@/lib/supabase";
import { deviceId } from "@/lib/device-server";
import { checkPassword } from "@/lib/password";
import { MESSAGE_MAX, NAME_MAX, PHOTO_BYTES_MAX, PHOTO_MAX } from "@/lib/limits";

const ALLOWED = new Map([
  ["image/webp", "webp"],
  ["image/jpeg", "jpg"],
]);

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

type Owned = { id: number; photos: { id: number; path: string }[] };
type Check = { ok: true; sig: Owned } | { ok: false; error: string; status: number };

/**
 * 수정·삭제 권한 확인.
 * 비밀번호가 있는 글은 비밀번호로, 비밀번호 기능 전에 쓴 글은 같은 기기에서만.
 */
async function authorize(rawId: string, password: string): Promise<Check> {
  const id = Number(rawId);
  if (!Number.isInteger(id)) return { ok: false, error: "글을 찾을 수 없어요.", status: 404 };
  const { data, error } = await db()
    .from("signatures")
    .select("id, device_id, password_hash, signature_photos(id, path)")
    .eq("id", id)
    .eq("hidden", false)
    .maybeSingle();
  if (error || !data) return { ok: false, error: "글을 찾을 수 없어요.", status: 404 };
  const sig = { id: data.id as number, photos: (data.signature_photos ?? []) as { id: number; path: string }[] };
  if (data.password_hash) {
    return checkPassword(password, data.password_hash as string)
      ? { ok: true, sig }
      : { ok: false, error: "비밀번호가 맞지 않아요.", status: 403 };
  }
  const device = await deviceId();
  return device && data.device_id === device
    ? { ok: true, sig }
    : { ok: false, error: "비밀번호 없이 쓴 글이라 쓴 기기에서만 고칠 수 있어요.", status: 403 };
}

// 수정: 서명인·메시지 변경, 기존 사진 빼기(removePhotos), 새 사진 추가(photos)
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const form = await request.formData().catch(() => null);
  if (!form) return bad("잘못된 요청입니다.");
  const auth = await authorize((await params).id, String(form.get("password") ?? ""));
  if (!auth.ok) return bad(auth.error, auth.status);
  const sig = auth.sig;
  const name = String(form.get("name") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  const remove = new Set(form.getAll("removePhotos").map((v) => Number(v)));
  const photos = form.getAll("photos").filter((v): v is File => v instanceof File);

  if (!name || name.length > NAME_MAX) return bad(`서명인은 1~${NAME_MAX}자로 적어 주세요.`);
  if (!message || message.length > MESSAGE_MAX) return bad(`메시지는 1~${MESSAGE_MAX}자로 적어 주세요.`);
  const dropped = sig.photos.filter((p) => remove.has(p.id));
  if (sig.photos.length - dropped.length + photos.length > PHOTO_MAX) return bad(`사진은 최대 ${PHOTO_MAX}장까지예요.`);
  for (const p of photos) {
    if (!ALLOWED.has(p.type)) return bad("사진 형식을 읽을 수 없어요.");
    if (p.size > PHOTO_BYTES_MAX) return bad("사진 용량이 너무 커요.");
  }

  const { error } = await db().from("signatures").update({ name, message }).eq("id", sig.id);
  if (error) return bad("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);

  if (dropped.length) {
    await db().from("signature_photos").delete().in("id", dropped.map((p) => p.id));
    await db().storage.from(PHOTO_BUCKET).remove(dropped.map((p) => p.path));
  }

  const rows: { signature_id: number; path: string }[] = [];
  for (const p of photos) {
    const path = `sig/${sig.id}/${crypto.randomUUID()}.${ALLOWED.get(p.type)}`;
    const { error: upErr } = await db().storage.from(PHOTO_BUCKET).upload(path, p, { contentType: p.type, upsert: false });
    if (!upErr) rows.push({ signature_id: sig.id, path });
  }
  if (rows.length) await db().from("signature_photos").insert(rows);

  return NextResponse.json({ id: sig.id, photos: rows.length, skipped: photos.length - rows.length });
}

// 삭제: 글과 첨부 사진을 함께 지움
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const body = (await request.json().catch(() => ({}))) as { password?: unknown };
  const auth = await authorize((await params).id, typeof body.password === "string" ? body.password : "");
  if (!auth.ok) return bad(auth.error, auth.status);
  const sig = auth.sig;
  const { error } = await db().from("signatures").delete().eq("id", sig.id);
  if (error) return bad("지우지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  if (sig.photos.length) await db().storage.from(PHOTO_BUCKET).remove(sig.photos.map((p) => p.path));
  return NextResponse.json({ ok: true });
}
