import "server-only";
import { db } from "./supabase";
import { deviceId } from "./device-server";
import { checkPassword } from "./password";

type Owned = { id: number; photos: { id: number; path: string }[] };
type Check = { ok: true; sig: Owned } | { ok: false; error: string; status: number };

/**
 * 수정·삭제 권한 확인.
 * 비밀번호가 있는 글은 비밀번호로, 비밀번호 기능 전에 쓴 글은 같은 기기에서만.
 */
export async function authorize(rawId: string, password: string): Promise<Check> {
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
