import { NextResponse } from "next/server";
import { deviceId } from "@/lib/device-server";
import { db, FACE_BUCKET, signUrls } from "@/lib/supabase";
import type { FaceLayout, FaceParts, Part } from "@/lib/face";
import { romanize } from "@/lib/romanize";

export const dynamic = "force-dynamic";

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s.replace(/@/g, "%"));
  } catch {
    return s;
  }
}

// face-parts 버킷 구조: base/*, eyes/*, nose/*, mouth/*
// 파일 이름 = 로마자 이름--기기 (예: eyes/honggildong--1a2b3c4d.png). 한글 이름은 face_parts 표에 있음
async function listFolder(folder: string): Promise<Part[]> {
  const { data } = await db().storage.from(FACE_BUCKET).list(folder, { limit: 200, sortBy: { column: "name", order: "asc" } });
  const files = (data ?? []).filter((f) => f.id && !f.name.startsWith(".") && !f.name.endsWith(".json"));
  const paths = files.map((f) => `${folder}/${f.name}`);
  const [urls, names] = await Promise.all([signUrls(FACE_BUCKET, paths), partNames(paths)]);
  return files
    .map((f, i) => ({ url: urls[paths[i]], name: names[paths[i]] ?? safeDecode(f.name.replace(/\.[^.]+$/, "").replace(/--[0-9a-f]{8}$/, "")) }))
    .filter((p) => p.url);
}

async function partNames(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data } = await db().from("face_parts").select("path, name").in("path", paths);
  return Object.fromEntries((data ?? []).map((r) => [r.path, r.name]));
}

// 가장 최근 바탕 얼굴의 칸 위치 (base/base-<시각>.json)
async function baseLayout(): Promise<FaceLayout | null> {
  const { data } = await db().storage.from(FACE_BUCKET).list("base", { limit: 200, sortBy: { column: "name", order: "asc" } });
  const pngs = (data ?? []).filter((f) => /\.(png|jpe?g|webp)$/i.test(f.name));
  const latest = pngs.at(-1);
  if (!latest) return null;
  const json = latest.name.replace(/\.[^.]+$/, ".json");
  if (!(data ?? []).some((f) => f.name === json)) return null;
  const { data: blob } = await db().storage.from(FACE_BUCKET).download(`base/${json}`);
  try {
    return blob ? (JSON.parse(await blob.text()) as FaceLayout) : null;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const [base, eyes, nose, mouth] = await Promise.all(["base", "eyes", "nose", "mouth"].map(listFolder));
    const body: FaceParts = { base: base.at(-1)?.url ?? null, layout: await baseLayout(), eyes, nose, mouth };
    return NextResponse.json(body);
  } catch {
    return NextResponse.json({ base: null, eyes: [], nose: [], mouth: [] } satisfies FaceParts);
  }
}

const KINDS = ["eyes", "nose", "mouth"] as const;
const MAX_BYTES = 3 * 1024 * 1024;

// 얼굴 조각 등록. 로그인 없이, 기기별 익명 ID 로 한 기기당 한 세트. 체크한 눈·코·입만 올라옴.
// 얼굴형(게임 바탕)은 서주리 회장 사진 하나로 고정이라 여기서 받지 않습니다 (scripts/upload-face.mjs 로만 올림).
export async function POST(request: Request) {
  const device = await deviceId();
  if (!device) return NextResponse.json({ error: "페이지를 새로 고친 뒤 다시 시도해 주세요." }, { status: 400 });
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  if (form.get("consent") !== "yes") return NextResponse.json({ error: "사진 사용 동의가 필요해요." }, { status: 400 });

  const name = String(form.get("name") ?? "").trim().slice(0, 20);
  if (!name) return NextResponse.json({ error: "조각 이름을 적어 주세요." }, { status: 400 });
  const uploads: { kind: (typeof KINDS)[number]; file: File }[] = [];
  for (const kind of KINDS) {
    const f = form.get(kind);
    if (!(f instanceof File)) continue;
    if (f.type !== "image/png" || f.size > MAX_BYTES) return NextResponse.json({ error: "PNG 3MB 이하만 올릴 수 있어요." }, { status: 400 });
    uploads.push({ kind, file: f });
  }
  if (!uploads.length) return NextResponse.json({ error: "올릴 조각을 하나 이상 골라 주세요." }, { status: 400 });

  // 대시보드에서 바로 알아보게 로마자 이름으로 저장 (저장소 파일 이름엔 한글을 못 씀)
  const slug = romanize(name);
  const dev = device.replace(/-/g, "").slice(0, 8);
  const saved: string[] = [];
  for (const { kind, file } of uploads) {
    const key = `${kind}/${slug}--${dev}.png`;
    const { error } = await db().storage.from(FACE_BUCKET).upload(key, file, { contentType: "image/png", upsert: true });
    if (error) continue;
    saved.push(kind);
    await db().from("face_parts").upsert({ path: key, kind, name, device_id: device, updated_at: new Date().toISOString() });
  }
  return NextResponse.json({ saved });
}
