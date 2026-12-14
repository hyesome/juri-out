import "server-only";
import { db, PHOTO_BUCKET, signUrls } from "./supabase";

export type FaceSort = "popular" | "new";

export type FaceItem = {
  id: number;
  nickname: string;
  url: string;
  likes: number;
  createdAt: string;
};

type Row = {
  id: number;
  nickname: string;
  path: string;
  created_at: string;
  face_likes: { count: number }[];
};

async function rows(): Promise<Row[]> {
  const { data, error } = await db()
    .from("faces")
    .select("id, nickname, path, created_at, face_likes(count)")
    .eq("hidden", false)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Row[];
}

const likesOf = (r: Row) => r.face_likes?.[0]?.count ?? 0;

/** 정렬된 목록 (인기순: ♥ 많은 순, 같으면 최신순) */
function sorted(list: Row[], sort: FaceSort): Row[] {
  if (sort === "new") return list;
  return [...list].sort((a, b) => likesOf(b) - likesOf(a)); // 안정 정렬이라 같은 수면 최신순 유지
}

export async function listFaces(sort: FaceSort): Promise<FaceItem[]> {
  const list = sorted(await rows(), sort);
  const urls = await signUrls(PHOTO_BUCKET, list.map((r) => r.path));
  return list
    .filter((r) => urls[r.path])
    .map((r) => ({ id: r.id, nickname: r.nickname, url: urls[r.path], likes: likesOf(r), createdAt: r.created_at }));
}

export type FaceDetail = {
  face: FaceItem;
  no: number;
  prevId: number | null;
  nextId: number | null;
  mine: boolean;
  liked: boolean;
};

export async function getFace(id: number, sort: FaceSort, device: string | null): Promise<FaceDetail | null> {
  const all = await rows();
  const r = all.find((x) => x.id === id);
  if (!r) return null;
  const order = sorted(all, sort).map((x) => x.id);
  const idx = order.indexOf(id);
  const newest = all.map((x) => x.id); // 최신순 → 제N호는 오래된 순 번호
  const urls = await signUrls(PHOTO_BUCKET, [r.path]);
  if (!urls[r.path]) return null;
  const { data: own } = await db().from("faces").select("device_id").eq("id", id).single();
  let liked = false;
  if (device) {
    const { count } = await db().from("face_likes").select("face_id", { count: "exact", head: true }).eq("face_id", id).eq("device_id", device);
    liked = (count ?? 0) > 0;
  }
  return {
    face: { id: r.id, nickname: r.nickname, url: urls[r.path], likes: likesOf(r), createdAt: r.created_at },
    no: newest.length - newest.indexOf(id),
    prevId: idx > 0 ? order[idx - 1] : null,
    nextId: idx < order.length - 1 ? order[idx + 1] : null,
    mine: !!device && own?.device_id === device,
    liked,
  };
}

export function parseSort(v: unknown): FaceSort {
  return v === "new" ? "new" : "popular";
}
