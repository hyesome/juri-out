"use client";

/**
 * 사진 한 장에서 얼굴형(눈·코·입을 지운 바탕) / 눈 / 코 / 입 조각을 뽑습니다.
 * 모든 처리는 브라우저 안에서만 일어나고, 원본 사진은 서버로 보내지 않습니다.
 * 얼굴 인식: MediaPipe Face Landmarker (Apache-2.0)
 */
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { FACE_LAYOUT, type PartKind } from "./face";

type Pt = { x: number; y: number };

// MediaPipe 얼굴 메시(478점) 번호
const IDX = {
  rightEye: [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246],
  leftEye: [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466],
  nose: [6, 197, 195, 5, 4, 1, 19, 94, 2, 98, 327, 129, 358, 64, 294, 48, 278, 49, 279, 240, 460, 75, 305, 166, 392],
  mouth: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185],
  oval: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109],
  // 피부색 샘플 위치 (양 볼, 이마, 코 옆)
  skin: [50, 280, 101, 330, 108, 337, 205, 425],
};

// 조각을 자를 때 윤곽을 얼마나 넉넉히 키울지
const GROW: Record<PartKind, number> = { eyes: 1.6, nose: 1.25, mouth: 1.3 };
// 바탕에서 지울 때 덮는 크기 (조각보다 조금 더 크게)
const ERASE_GROW: Record<PartKind, number> = { eyes: 2.1, nose: 1.4, mouth: 1.5 };

export type Extracted = { base: Blob; eyes: Blob; nose: Blob; mouth: Blob };

const REMOTE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let landmarker: Promise<FaceLandmarker> | null = null;

function getLandmarker() {
  if (!landmarker) {
    landmarker = (async () => {
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
      const make = (modelAssetPath: string) =>
        FaceLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath }, runningMode: "IMAGE", numFaces: 1 });
      // 배포 때 같이 올린 모델을 먼저 쓰고, 없으면 Google 공식 주소에서 받음
      return make("/mediapipe/face_landmarker.task").catch(() => make(REMOTE_MODEL));
    })();
    landmarker.catch(() => (landmarker = null));
  }
  return landmarker;
}

function hull(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

function grow(poly: Pt[], k: number): Pt[] {
  const c = poly.reduce((s, p) => ({ x: s.x + p.x / poly.length, y: s.y + p.y / poly.length }), { x: 0, y: 0 });
  return poly.map((p) => ({ x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k }));
}

function bbox(polys: Pt[][]) {
  const all = polys.flat();
  const x0 = Math.min(...all.map((p) => p.x));
  const y0 = Math.min(...all.map((p) => p.y));
  const x1 = Math.max(...all.map((p) => p.x));
  const y1 = Math.max(...all.map((p) => p.y));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function path(ctx: CanvasRenderingContext2D, polys: Pt[][], dx = 0, dy = 0) {
  ctx.beginPath();
  for (const poly of polys) {
    poly.forEach((p, i) => (i ? ctx.lineTo(p.x - dx, p.y - dy) : ctx.moveTo(p.x - dx, p.y - dy)));
    ctx.closePath();
  }
}

const toBlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("이미지 변환 실패"))), "image/png"));

/** 부드러운 가장자리로 다각형 영역만 남긴 투명 PNG */
async function cutPart(src: HTMLCanvasElement, polys: Pt[][], feather: number): Promise<Blob> {
  const b = bbox(polys);
  const pad = feather * 2;
  const out = canvas(b.w + pad * 2, b.h + pad * 2);
  const ctx = out.getContext("2d")!;
  const dx = b.x - pad;
  const dy = b.y - pad;
  ctx.filter = `blur(${feather}px)`;
  ctx.fillStyle = "#000";
  path(ctx, polys, dx, dy);
  ctx.fill();
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-in";
  ctx.drawImage(src, -dx, -dy);
  return toBlob(out);
}

function sampleSkin(src: HTMLCanvasElement, pts: Pt[]): string {
  const ctx = src.getContext("2d", { willReadFrequently: true })!;
  const r = Math.max(2, Math.round(src.width / 200));
  const vals: [number, number, number][] = [];
  for (const p of pts) {
    const d = ctx.getImageData(Math.round(p.x) - r, Math.round(p.y) - r, r * 2, r * 2).data;
    for (let i = 0; i < d.length; i += 4) vals.push([d[i], d[i + 1], d[i + 2]]);
  }
  const med = (k: 0 | 1 | 2) => vals.map((v) => v[k]).sort((a, b) => a - b)[Math.floor(vals.length / 2)];
  return `rgb(${med(0)}, ${med(1)}, ${med(2)})`;
}

/** 얼굴형 바탕: 눈·코·입을 피부색으로 덮고, FACE_LAYOUT 자리에 맞게 3:4 로 자름 */
async function makeBase(src: HTMLCanvasElement, parts: Record<PartKind, Pt[][]>, skin: Pt[], featherBase: number): Promise<Blob> {
  const work = canvas(src.width, src.height);
  const ctx = work.getContext("2d")!;
  ctx.drawImage(src, 0, 0);
  const color = sampleSkin(src, skin);
  const kinds: PartKind[] = ["eyes", "nose", "mouth"];
  // 넓게 흐린 피부색으로 덮고, 안쪽으로 갈수록 덜 흐리게 여러 번 덮어 자국을 없앰
  for (const [blur, k] of [[featherBase * 2.2, 1], [featherBase, 0.85], [featherBase * 0.5, 0.7]] as const) {
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = color;
    for (const kind of kinds) {
      path(ctx, parts[kind].map((p) => grow(p, (ERASE_GROW[kind] / GROW[kind]) * k)));
      ctx.fill();
    }
  }
  ctx.filter = "none";

  // 눈 중심과 입 중심이 FACE_LAYOUT 의 슬롯 중심에 오도록 자르기
  const eye = bbox(parts.eyes);
  const mouth = bbox(parts.mouth);
  const eyeY = FACE_LAYOUT.eyes.top + FACE_LAYOUT.eyes.height / 2;
  const mouthY = FACE_LAYOUT.mouth.top + FACE_LAYOUT.mouth.height / 2;
  const H = (mouth.cy - eye.cy) / (mouthY - eyeY);
  const W = (H * 3) / 4;
  const top = eye.cy - eyeY * H;
  const left = (eye.cx + mouth.cx) / 2 - W / 2;
  const outW = 900;
  const outH = 1200;
  const out = canvas(outW, outH);
  const octx = out.getContext("2d")!;
  octx.fillStyle = color;
  octx.fillRect(0, 0, outW, outH);
  octx.drawImage(work, left, top, W, H, 0, 0, outW, outH);
  return toBlob(out);
}

export async function extractFace(file: File): Promise<Extracted> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const raw = canvas(bitmap.width * scale, bitmap.height * scale);
  raw.getContext("2d")!.drawImage(bitmap, 0, 0, raw.width, raw.height);
  bitmap.close();

  const lm = await getLandmarker();
  const face = lm.detect(raw).faceLandmarks[0];
  if (!face) throw new Error("NO_FACE");

  // 고개가 기울어진 사진은 두 눈이 수평이 되도록 돌려서 자름
  const a = { x: face[33].x * raw.width, y: face[33].y * raw.height };
  const b = { x: face[263].x * raw.width, y: face[263].y * raw.height };
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const c = { x: raw.width / 2, y: raw.height / 2 };
  const src = canvas(raw.width, raw.height);
  const sctx = src.getContext("2d", { willReadFrequently: true })!;
  sctx.translate(c.x, c.y);
  sctx.rotate(-angle);
  sctx.translate(-c.x, -c.y);
  sctx.drawImage(raw, 0, 0);
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const P = (ids: number[]) =>
    ids.map((i) => {
      const x = face[i].x * raw.width - c.x;
      const y = face[i].y * raw.height - c.y;
      return { x: c.x + x * cos - y * sin, y: c.y + x * sin + y * cos };
    });

  const parts: Record<PartKind, Pt[][]> = {
    eyes: [grow(hull(P(IDX.rightEye)), GROW.eyes), grow(hull(P(IDX.leftEye)), GROW.eyes)],
    nose: [grow(hull(P(IDX.nose)), GROW.nose)],
    mouth: [grow(hull(P(IDX.mouth)), GROW.mouth)],
  };
  const faceW = bbox([P(IDX.oval)]).w;
  const feather = Math.max(2, faceW / 90);

  const [eyes, nose, mouth, base] = await Promise.all([
    cutPart(src, parts.eyes, feather),
    cutPart(src, parts.nose, feather),
    cutPart(src, parts.mouth, feather),
    makeBase(src, parts, P(IDX.skin), feather * 1.5),
  ]);
  return { base, eyes, nose, mouth };
}
