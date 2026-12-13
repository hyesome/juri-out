import { NextResponse } from "next/server";
import { currentUser, displayName } from "@/lib/auth-server";
import { db, FACE_BUCKET, signUrls } from "@/lib/supabase";
import type { FaceLayout, FaceParts, Part } from "@/lib/face";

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
  const files = (data ?? []).filter((f) => f.id && !f.name.startsWith(".") && !f.name.endsWith(".json"));
  const paths = files.map((f) => `${folder}/${f.name}`);
  const urls = await signUrls(FACE_BUCKET, paths);
  return files
    .map((f, i) => ({ url: urls[paths[i]], name: safeDecode(f.name.replace(/\.[^.]+$/, "").replace(/--[0-9a-f]{8}$/, "")) }))
    .filter((p) => p.url);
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

const KINDS = ["base", "face", "eyes", "nose", "mouth"] as const;
const FOLDER: Record<(typeof KINDS)[number], string> = { base: "base", face: "faces", eyes: "eyes", nose: "nose", mouth: "mouth" };
const MAX_BYTES = 3 * 1024 * 1024;

function isAdmin(email: string | undefined) {
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return !!email && admins.includes(email.toLowerCase());
}

// 얼굴 조각 등록. 구글 로그인 필요, 게임 바탕(base)은 관리자(ADMIN_EMAILS)만.
// 참가자의 지운 얼굴형(face)은 faces/ 에 저장만 하고 게임에는 쓰지 않습니다.
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "구글 로그인 후 등록할 수 있어요." }, { status: 401 });
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  if (form.get("consent") !== "yes") return NextResponse.json({ error: "사진 사용 동의가 필요해요." }, { status: 400 });

  const admin = isAdmin(user.email);
  const name = (String(form.get("name") ?? "").trim() || displayName(user)).slice(0, 20);
  const uploads: { kind: (typeof KINDS)[number]; file: File }[] = [];
  for (const kind of KINDS) {
    const f = form.get(kind);
    if (!(f instanceof File)) continue;
    if (kind === "base" && !admin) return NextResponse.json({ error: "바탕 얼굴은 관리자만 바꿀 수 있어요." }, { status: 403 });
    if (f.type !== "image/png" || f.size > MAX_BYTES) return NextResponse.json({ error: "PNG 3MB 이하만 올릴 수 있어요." }, { status: 400 });
    uploads.push({ kind, file: f });
  }
  if (!uploads.length) return NextResponse.json({ error: "올릴 조각이 없어요." }, { status: 400 });

  const enc = encodeURIComponent(name).replace(/%/g, "@");
  const stamp = Date.now();
  const layoutRaw = String(form.get("layout") ?? "");
  const saved: string[] = [];
  for (const { kind, file } of uploads) {
    const key = kind === "base" ? `base/base-${stamp}.png` : `${FOLDER[kind]}/${enc}--${user.id.replace(/-/g, "").slice(0, 8)}.png`;
    const { error } = await db().storage.from(FACE_BUCKET).upload(key, file, { contentType: "image/png", upsert: true });
    if (!error) saved.push(kind);
  }
  // 바탕 얼굴의 칸 위치도 같이 저장
  if (saved.includes("base") && layoutRaw) {
    try {
      const layout = JSON.parse(layoutRaw) as FaceLayout;
      const ok = (["eyes", "nose", "mouth"] as const).every((k) =>
        ["left", "top", "width", "height"].every((f) => typeof layout[k]?.[f as keyof FaceLayout["eyes"]] === "number"),
      );
      if (ok) {
        await db()
          .storage.from(FACE_BUCKET)
          .upload(`base/base-${stamp}.json`, new Blob([JSON.stringify(layout)], { type: "application/json" }), { contentType: "application/json", upsert: true });
      }
    } catch {
      // 칸 정보가 없으면 기본 칸을 씀
    }
  }
  return NextResponse.json({ saved, admin });
}
