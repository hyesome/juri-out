import { NextResponse } from "next/server";
import { db, FACE_BUCKET, signUrls } from "@/lib/supabase";
import type { FaceParts, Part } from "@/lib/face";

export const dynamic = "force-dynamic";

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s.replace(/@/g, "%"));
  } catch {
    return s;
  }
}

// face-parts 버킷 구조: base/*, eyes/*, nose/*, mouth/* (파일 이름 = 조각 주인 이름)
async function listFolder(folder: string): Promise<Part[]> {
  const { data } = await db().storage.from(FACE_BUCKET).list(folder, { limit: 200, sortBy: { column: "name", order: "asc" } });
  const files = (data ?? []).filter((f) => f.id && !f.name.startsWith("."));
  const paths = files.map((f) => `${folder}/${f.name}`);
  const urls = await signUrls(FACE_BUCKET, paths);
  return files
    .map((f, i) => ({ url: urls[paths[i]], name: safeDecode(f.name.replace(/\.[^.]+$/, "")) }))
    .filter((p) => p.url);
}

export async function GET() {
  try {
    const [base, eyes, nose, mouth] = await Promise.all(["base", "eyes", "nose", "mouth"].map(listFolder));
    const body: FaceParts = { base: base.at(-1)?.url ?? null, eyes, nose, mouth };
    return NextResponse.json(body);
  } catch {
    return NextResponse.json({ base: null, eyes: [], nose: [], mouth: [] } satisfies FaceParts);
  }
}
