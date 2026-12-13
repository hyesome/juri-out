import { NextResponse } from "next/server";
import { db, PHOTO_BUCKET } from "@/lib/supabase";
import { deviceId } from "@/lib/device-server";
import { MESSAGE_MAX, NAME_MAX, PHOTO_BYTES_MAX, PHOTO_MAX } from "@/lib/limits";

const ALLOWED = new Map([
  ["image/webp", "webp"],
  ["image/jpeg", "jpg"],
]);

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

type Parsed = { name: string; message: string; photos: File[]; removePhotos: number[] };

async function parse(request: Request): Promise<Parsed | NextResponse> {
  const form = await request.formData().catch(() => null);
  if (!form) return bad("잘못된 요청입니다.");
  const name = String(form.get("name") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  const photos = form.getAll("photos").filter((v): v is File => v instanceof File);
  const removePhotos = form.getAll("removePhotos").map(Number).filter(Number.isInteger);
  if (!name || name.length > NAME_MAX) return bad(`서명인은 1~${NAME_MAX}자로 적어 주세요.`);
  if (!message || message.length > MESSAGE_MAX) return bad(`촉구문은 1~${MESSAGE_MAX}자로 적어 주세요.`);
  for (const p of photos) {
    if (!ALLOWED.has(p.type)) return bad("사진 형식을 읽을 수 없어요.");
    if (p.size > PHOTO_BYTES_MAX) return bad("사진 용량이 너무 커요.");
  }
  return { name, message, photos, removePhotos };
}

async function uploadPhotos(signatureId: number, photos: File[]) {
  const rows: { signature_id: number; path: string }[] = [];
  for (const p of photos) {
    const path = `sig/${signatureId}/${crypto.randomUUID()}.${ALLOWED.get(p.type)}`;
    const { error: upErr } = await db().storage.from(PHOTO_BUCKET).upload(path, p, { contentType: p.type, upsert: false });
    if (!upErr) rows.push({ signature_id: signatureId, path });
  }
  if (rows.length) await db().from("signature_photos").insert(rows);
  return rows.length;
}

// 이 기기의 촉구문 id (1인 1개)
async function mine(device: string): Promise<number | null> {
  const { data } = await db().from("signatures").select("id").eq("device_id", device).eq("hidden", false).limit(1);
  return (data?.[0]?.id as number | undefined) ?? null;
}

// 새로 쓰기. 이 기기에서 이미 쓴 촉구문이 있으면 409 (수정 화면으로 보냄)
export async function POST(request: Request) {
  const device = await deviceId(); // 같은 기기 = 같은 사람 (화면에는 안 보임)
  if (!device) return bad("페이지를 새로 고친 뒤 다시 시도해 주세요.");
  const parsed = await parse(request);
  if (parsed instanceof NextResponse) return parsed;
  const { name, message, photos } = parsed;
  if (photos.length > PHOTO_MAX) return bad(`사진은 최대 ${PHOTO_MAX}장까지예요.`);

  let sig: { id: number } | null = null;
  try {
    const existing = await mine(device);
    if (existing) return NextResponse.json({ error: "이미 쓴 촉구문이 있어요. 수정 화면으로 이동할게요.", id: existing }, { status: 409 });
    const res = await db().from("signatures").insert({ name, message, device_id: device }).select("id").single();
    sig = res.error ? null : res.data;
  } catch {
    sig = null; // 환경 변수 누락 등
  }
  if (!sig) return bad("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  const saved = await uploadPhotos(sig.id, photos);
  return NextResponse.json({ id: sig.id, photos: saved, skipped: photos.length - saved });
}

// 내 촉구문 고치기: 이름·내용 바꾸기, 사진 빼기(removePhotos), 사진 더하기(photos)
export async function PUT(request: Request) {
  const device = await deviceId();
  if (!device) return bad("페이지를 새로 고친 뒤 다시 시도해 주세요.");
  const parsed = await parse(request);
  if (parsed instanceof NextResponse) return parsed;
  const { name, message, photos, removePhotos } = parsed;
  try {
    const id = await mine(device);
    if (!id) return bad("고칠 촉구문이 없어요.", 404);
    const { data: cur } = await db().from("signature_photos").select("id, path").eq("signature_id", id).eq("hidden", false);
    const current = (cur ?? []) as { id: number; path: string }[];
    const removing = current.filter((p) => removePhotos.includes(p.id));
    if (current.length - removing.length + photos.length > PHOTO_MAX) return bad(`사진은 최대 ${PHOTO_MAX}장까지예요.`);

    const { error } = await db().from("signatures").update({ name, message }).eq("id", id);
    if (error) return bad("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
    if (removing.length) {
      await db().from("signature_photos").delete().in("id", removing.map((p) => p.id));
      await db().storage.from(PHOTO_BUCKET).remove(removing.map((p) => p.path));
    }
    const saved = await uploadPhotos(id, photos);
    return NextResponse.json({ id, photos: saved, skipped: photos.length - saved });
  } catch {
    return bad("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  }
}
