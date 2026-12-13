import "server-only";
import { db, PHOTO_BUCKET, signUrls } from "./supabase";

export type Signature = {
  id: number;
  name: string;
  message: string;
  createdAt: string;
  photos: string[]; // 서명된 임시 URL
};

type Row = {
  id: number;
  name: string;
  message: string;
  created_at: string;
  signature_photos: { path: string; hidden: boolean }[];
};

export async function listSignatures(): Promise<Signature[]> {
  const { data, error } = await db()
    .from("signatures")
    .select("id, name, message, created_at, signature_photos(path, hidden)")
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .order("id", { referencedTable: "signature_photos", ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as Row[];
  const paths = rows.flatMap((r) => r.signature_photos.filter((p) => !p.hidden).map((p) => p.path));
  const urls = await signUrls(PHOTO_BUCKET, paths);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    message: r.message,
    createdAt: r.created_at,
    photos: r.signature_photos.filter((p) => !p.hidden).map((p) => urls[p.path]).filter(Boolean),
  }));
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(d);
}

export async function countSignatures(): Promise<number> {
  const { count, error } = await db().from("signatures").select("id", { count: "exact", head: true }).eq("hidden", false);
  if (error) throw error;
  return count ?? 0;
}

export type SignatureDetail = {
  sig: Signature;
  no: number;
  prevId: number | null;
  nextId: number | null;
  /** 비밀번호로 수정·삭제할 수 있는 글 */
  hasPassword: boolean;
  /** 비밀번호 없이 쓴 옛 글: 지금 보는 기기에서 썼으면 true */
  mine: boolean;
  /** 수정 화면용: 사진 id 와 임시 URL */
  photoItems: { id: number; url: string }[];
};

type DetailRow = {
  id: number;
  name: string;
  message: string;
  created_at: string;
  device_id: string | null;
  password_hash: string | null;
  signature_photos: { id: number; path: string; hidden: boolean }[];
};

export async function getSignature(id: number, device: string | null = null): Promise<SignatureDetail | null> {
  // 목록 순서(최신순) 기준으로 이전/다음과 '제N호'(오래된 순 번호)를 계산
  const { data, error } = await db().from("signatures").select("id").eq("hidden", false).order("created_at", { ascending: false });
  if (error) throw error;
  const ids = (data ?? []).map((r) => r.id as number);
  const idx = ids.indexOf(id);
  if (idx < 0) return null;
  const { data: row, error: e2 } = await db()
    .from("signatures")
    .select("id, name, message, created_at, device_id, password_hash, signature_photos(id, path, hidden)")
    .eq("id", id)
    .order("id", { referencedTable: "signature_photos", ascending: true })
    .single();
  if (e2 || !row) return null;
  const r = row as DetailRow;
  const visible = r.signature_photos.filter((p) => !p.hidden);
  const urls = await signUrls(PHOTO_BUCKET, visible.map((p) => p.path));
  const photoItems = visible.filter((p) => urls[p.path]).map((p) => ({ id: p.id, url: urls[p.path] }));
  return {
    sig: { id: r.id, name: r.name, message: r.message, createdAt: r.created_at, photos: photoItems.map((p) => p.url) },
    no: ids.length - idx,
    prevId: idx > 0 ? ids[idx - 1] : null,
    nextId: idx < ids.length - 1 ? ids[idx + 1] : null,
    hasPassword: !!r.password_hash,
    mine: !!device && r.device_id === device,
    photoItems,
  };
}

export type EvidencePhoto = { url: string; signatureId: number; name: string; createdAt: string };

export async function listEvidence(): Promise<EvidencePhoto[]> {
  const sigs = await listSignatures();
  return sigs.flatMap((s) => s.photos.map((url) => ({ url, signatureId: s.id, name: s.name, createdAt: s.createdAt })));
}
