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

export async function getSignature(id: number): Promise<{ sig: Signature; no: number; prevId: number | null; nextId: number | null } | null> {
  // 목록 순서(최신순) 기준으로 이전/다음과 '제N호'(오래된 순 번호)를 계산
  const { data, error } = await db().from("signatures").select("id").eq("hidden", false).order("created_at", { ascending: false });
  if (error) throw error;
  const ids = (data ?? []).map((r) => r.id as number);
  const idx = ids.indexOf(id);
  if (idx < 0) return null;
  const { data: row, error: e2 } = await db()
    .from("signatures")
    .select("id, name, message, created_at, signature_photos(path, hidden)")
    .eq("id", id)
    .single();
  if (e2 || !row) return null;
  const r = row as Row;
  const visible = r.signature_photos.filter((p) => !p.hidden).map((p) => p.path);
  const urls = await signUrls(PHOTO_BUCKET, visible);
  return {
    sig: { id: r.id, name: r.name, message: r.message, createdAt: r.created_at, photos: visible.map((p) => urls[p]).filter(Boolean) },
    no: ids.length - idx,
    prevId: idx > 0 ? ids[idx - 1] : null,
    nextId: idx < ids.length - 1 ? ids[idx + 1] : null,
  };
}

export type EvidencePhoto = { url: string; signatureId: number; name: string; createdAt: string };

export async function listEvidence(): Promise<EvidencePhoto[]> {
  const sigs = await listSignatures();
  return sigs.flatMap((s) => s.photos.map((url) => ({ url, signatureId: s.id, name: s.name, createdAt: s.createdAt })));
}

/** 이 기기에서 쓴 촉구문 (1인 1개). 수정 화면에서 씀 */
export type MySignature = { id: number; name: string; message: string; photos: { id: number; url: string }[] };

export async function mySignature(device: string | null): Promise<MySignature | null> {
  if (!device) return null;
  const { data, error } = await db()
    .from("signatures")
    .select("id, name, message, signature_photos(id, path, hidden)")
    .eq("device_id", device)
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error || !data?.length) return null;
  const r = data[0] as { id: number; name: string; message: string; signature_photos: { id: number; path: string; hidden: boolean }[] };
  const photos = r.signature_photos.filter((p) => !p.hidden).sort((a, b) => a.id - b.id);
  const urls = await signUrls(PHOTO_BUCKET, photos.map((p) => p.path));
  return { id: r.id, name: r.name, message: r.message, photos: photos.map((p) => ({ id: p.id, url: urls[p.path] })).filter((p) => p.url) };
}

export async function mySignatureId(device: string | null): Promise<number | null> {
  if (!device) return null;
  const { data } = await db().from("signatures").select("id").eq("device_id", device).eq("hidden", false).limit(1);
  return (data?.[0]?.id as number | undefined) ?? null;
}
