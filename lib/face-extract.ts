"use client";

/**
 * 사진 한 장에서 얼굴형(눈·코·입을 지운 바탕) / 눈 / 코 / 입 조각을 뽑습니다.
 * 모든 처리는 브라우저 안에서만 일어나고, 원본 사진은 서버로 보내지 않습니다.
 * 얼굴 인식: MediaPipe Face Landmarker (Apache-2.0)
 */
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { FACE_FRAME, toLayout, type FaceLayout, type PartKind, type Units } from "./face";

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

/** glasses: 안경을 쓴 것 같으면 true (눈 조각을 올리지 못하게 함). glassesScore 는 판정 근거 수치 */
export type Extracted = { base: Blob; eyes: Blob; nose: Blob; mouth: Blob; skin: string; yaw: number; layout: FaceLayout; glasses: boolean; glassesScore: number };

// 이보다 옆으로 돌아간 얼굴은 받지 않음 (0 = 정면)
const YAW_LIMIT = 0.08;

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

type Rect = { x: number; y: number; w: number; h: number };
const OUT_W = 900; // 바탕 가로 픽셀. 조각도 같은 배율로 저장
const OUT_H = 1200;

/** 얼굴 폭 단위 칸 → 원본 사진 픽셀 사각형 */
type FaceBox = { left: number; width: number; eyeY: number };
type CellUnits = Record<PartKind, Units> & { bridge: { x0: number; x1: number } };

function unitRect(u: Units, face: FaceBox): Rect {
  return { x: face.left + u.x0 * face.width, y: face.eyeY + u.y0 * face.width, w: (u.x1 - u.x0) * face.width, h: (u.y1 - u.y0) * face.width };
}

/**
 * 조각 자르기: 칸 사각형 그대로(얼굴 윤곽 밖은 투명), 가장자리는 부드럽게.
 * 눈은 가운데 콧대 칸을 비움. 슬롯과 같은 비율·배율로 저장.
 */
async function cutCell(src: HTMLCanvasElement, kind: PartKind, units: CellUnits, face: FaceBox, oval: Pt[], feather: number) {
  const r = unitRect(units[kind], face);
  const mask = canvas(src.width, src.height);
  const m = mask.getContext("2d")!;
  m.fillStyle = "#000";
  const inset = feather * 0.6;
  m.beginPath();
  m.roundRect(r.x + inset, r.y + inset, r.w - inset * 2, r.h - inset * 2, feather * 2);
  m.fill();
  if (kind === "eyes" && units.bridge.x1 > units.bridge.x0) {
    // 두 눈 안쪽 끝 사이(콧대)만 비움. 눈이 몰린 얼굴은 눈이 코 칸 위로 겹쳐도 그대로 남김
    const x0 = face.left + units.bridge.x0 * face.width;
    const x1 = face.left + units.bridge.x1 * face.width;
    m.globalCompositeOperation = "destination-out";
    m.fillRect(x0, r.y - 1, x1 - x0, r.h + 2);
  }
  m.globalCompositeOperation = "destination-in";
  path(m, [oval]);
  m.fill();
  const cut = applyMask(src, mask, r, feather);
  // 바탕과 같은 배율로 저장 (얼굴 폭이 바탕 가로의 FACE_FRAME.width 가 되도록)
  const k = (OUT_W * FACE_FRAME.width) / face.width;
  const out = canvas(r.w * k, r.h * k);
  out.getContext("2d")!.drawImage(cut, 0, 0, out.width, out.height);
  return toBlob(out);
}

/** 마스크 캔버스(불투명=남길 곳)를 부드럽게 해서 src 를 잘라 냄 */
function applyMask(src: HTMLCanvasElement, mask: HTMLCanvasElement, rect: Rect, feather: number) {
  const out = canvas(rect.w, rect.h);
  const ctx = out.getContext("2d")!;
  ctx.filter = `blur(${feather}px)`;
  ctx.drawImage(mask, -rect.x, -rect.y);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-in";
  ctx.drawImage(src, -rect.x, -rect.y);
  return out;
}

/**
 * 얼굴형 바탕
 * 1) 눈·코·입을 피부색으로 덮어 지우고
 * 2) 얼굴 폭·눈 높이가 FACE_FRAME 에 오도록 3:4 로 자른 뒤
 * 3) 이 얼굴에서 잰 눈·코·입 칸 자리를 투명하게 뚫음 (게임에서 조각이 이 구멍 아래로 보임)
 */
async function makeBase(
  src: HTMLCanvasElement,
  parts: Record<PartKind, Pt[][]>,
  skin: Pt[],
  oval: Pt[],
  face: FaceBox,
  layout: FaceLayout,
  featherBase: number,
): Promise<{ base: Blob; color: string }> {
  const work = canvas(src.width, src.height);
  const ctx = work.getContext("2d")!;
  ctx.drawImage(src, 0, 0);
  const color = sampleSkin(src, skin);
  const kinds: PartKind[] = ["eyes", "nose", "mouth"];
  for (const [blur, k] of [[featherBase * 2.2, 1], [featherBase, 0.85], [featherBase * 0.5, 0.7]] as const) {
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = color;
    for (const kind of kinds) {
      path(ctx, parts[kind].map((p) => grow(p, (ERASE_GROW[kind] / GROW[kind]) * k)));
      ctx.fill();
    }
  }
  ctx.filter = "none";

  const W = face.width / FACE_FRAME.width;
  const H = (W * 4) / 3;
  const left = face.left - FACE_FRAME.left * W;
  const top = face.eyeY - FACE_FRAME.eyeY * H;
  const sx = OUT_W / W;
  const out = canvas(OUT_W, OUT_H);
  const octx = out.getContext("2d")!;
  octx.fillStyle = color;
  octx.fillRect(0, 0, OUT_W, OUT_H);
  octx.drawImage(work, left, top, W, H, 0, 0, OUT_W, OUT_H);

  // 구멍: 세 칸을 조금 안쪽으로, 얼굴 윤곽 안에서만
  const hole = canvas(OUT_W, OUT_H);
  const h = hole.getContext("2d")!;
  path(h, [oval.map((p) => ({ x: (p.x - left) * sx, y: (p.y - top) * sx }))]);
  h.clip();
  h.fillStyle = "#000";
  const inset = OUT_W / 70;
  for (const k of kinds) {
    const L = layout[k];
    h.beginPath();
    h.roundRect(L.left * OUT_W + inset, L.top * OUT_H + inset, L.width * OUT_W - inset * 2, L.height * OUT_H - inset * 2, inset);
    h.fill();
  }
  octx.globalCompositeOperation = "destination-out";
  octx.filter = `blur(${Math.round(OUT_W / 150)}px)`;
  octx.drawImage(hole, 0, 0);
  return { base: await toBlob(out), color };
}

/**
 * 이 얼굴의 칸을 잼 (얼굴 폭 = 1, 두 눈 높이 = 0 단위)
 *   눈 ㅁ ㅁ : 얼굴 폭 전체, 눈꺼풀 위아래로 여유
 *   코 세로 : 두 눈 안쪽 끝 사이, 눈 칸 위부터 콧볼 아래까지
 *   입 가로 : 입꼬리 양옆 여유, 코 칸 아래부터 아랫입술 아래까지
 */
function measureUnits(P: (ids: number[]) => Pt[], f: FaceBox): CellUnits {
  const ux = (x: number) => (x - f.left) / f.width;
  const uy = (y: number) => (y - f.eyeY) / f.width;
  const [rTop, lTop, rBot, lBot, rIn, lIn, noseBot, alarR, alarL, mL, mR, mTop, mBot] = P([159, 386, 145, 374, 133, 362, 2, 129, 358, 61, 291, 0, 17]);
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const eyeY0 = uy(Math.min(rTop.y, lTop.y)) - 0.08;
  const eyeY1 = uy(Math.max(rBot.y, lBot.y)) + 0.07;
  const noseX0 = clamp(Math.min(ux(rIn.x) + 0.01, ux(alarR.x) - 0.02), 0.25, 0.45);
  const noseX1 = clamp(Math.max(ux(lIn.x) - 0.01, ux(alarL.x) + 0.02), 0.55, 0.75);
  const noseY1 = uy(noseBot.y) + 0.04;
  const mouthY0 = Math.max(noseY1, uy(mTop.y) - 0.05);
  const mouthY1 = uy(mBot.y) + 0.06;
  // 콧대 빈칸: 두 눈 안쪽 끝에서 조금 안쪽까지
  const bx0 = ux(rIn.x) + 0.035;
  const bx1 = ux(lIn.x) - 0.035;
  return {
    bridge: { x0: bx0, x1: Math.max(bx0, bx1) },
    eyes: { x0: 0, x1: 1, y0: eyeY0, y1: eyeY1 },
    nose: { x0: noseX0, x1: noseX1, y0: eyeY0, y1: noseY1 },
    mouth: { x0: clamp(ux(mL.x) - 0.09, 0.05, 0.4), x1: clamp(ux(mR.x) + 0.09, 0.6, 0.95), y0: mouthY0, y1: mouthY1 },
  };
}

/**
 * 안경 감지 (브라우저 안에서, 간단한 경계선 검사)
 * 안경테는 콧대 위 브리지, 눈 아래 테두리에서 가로로 길게 이어진 진한 경계선을 만듦.
 * 각 부위에서 "가장 진한 가로 경계선 한 줄"의 세기를 볼 경계선 세기와 비교함.
 */
function glassesScore(src: HTMLCanvasElement, P: (ids: number[]) => Pt[], faceW: number): number {
  const ctx = src.getContext("2d", { willReadFrequently: true })!;
  const [rIn, lIn, rOut, lOut, rTop, lTop, rBot, lBot, cheekR, cheekL] = P([133, 362, 33, 263, 159, 386, 145, 374, 50, 280]);
  const d = Math.max(1, Math.round(faceW / 160));
  // 사각형 안에서 행마다 세로 밝기 변화(|위-아래|) 평균 → 가장 센 두 줄 평균
  const rowEdge = (x0: number, x1: number, y0: number, y1: number) => {
    const X0 = Math.max(0, Math.round(x0));
    const Y0 = Math.max(d, Math.round(y0));
    const w = Math.max(1, Math.min(src.width, Math.round(x1)) - X0);
    const h = Math.max(1, Math.min(src.height - d, Math.round(y1)) - Y0);
    const img = ctx.getImageData(X0, Y0 - d, w, h + 2 * d).data;
    const g = (x: number, y: number) => {
      const i = (y * w + x) * 4;
      return 0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2];
    };
    const rows: number[] = [];
    for (let y = d; y < h + d; y++) {
      let sum = 0;
      for (let x = 0; x < w; x++) sum += Math.abs(g(x, y + d) - g(x, y - d));
      rows.push(sum / w);
    }
    rows.sort((a, b) => b - a);
    return (rows[0] + (rows[1] ?? rows[0])) / 2;
  };
  const gap = lIn.x - rIn.x;
  const eyeTop = Math.min(rTop.y, lTop.y);
  const eyeY = (rIn.y + lIn.y) / 2;
  // 콧대 위 브리지 (눈썹 사이 아래쪽 ~ 눈 안쪽 끝 높이)
  const bridge = rowEdge(rIn.x + gap * 0.3, lIn.x - gap * 0.3, eyeTop - faceW * 0.06, eyeY + faceW * 0.03);
  // 눈 아래 테두리 (양쪽 중 약한 쪽: 안경은 양쪽 다 있음)
  const under = (o: Pt, i: Pt, b: Pt) => rowEdge(Math.min(o.x, i.x), Math.max(o.x, i.x), b.y + faceW * 0.035, b.y + faceW * 0.13);
  const rim = Math.min(under(rOut, rIn, rBot), under(lOut, lIn, lBot));
  // 기준: 양 볼 피부 (너무 매끈한 사진에서 비율이 튀지 않게 바닥값 3)
  const r = faceW * 0.05;
  const ref = Math.max(3, (rowEdge(cheekR.x - r, cheekR.x + r, cheekR.y - r, cheekR.y + r) + rowEdge(cheekL.x - r, cheekL.x + r, cheekL.y - r, cheekL.y + r)) / 2);
  // 안경이면 브리지와 아래 테두리가 둘 다 진함 (눈 밑 그늘만으로는 안 걸리게 약한 쪽으로 판정)
  return Math.min(bridge, rim) / ref;
}
const GLASSES_LIMIT = 7; // 테스트: 안경 없음 2~4, 안경(굵은·얇은 테) 11 이상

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

  // 정면 확인: 코끝이 양 볼 가운데에서 얼마나 벗어났는지
  const [cheekL, cheekR, noseTip] = P([234, 454, 1]);
  const faceW = cheekR.x - cheekL.x;
  const yaw = (noseTip.x - (cheekL.x + cheekR.x) / 2) / faceW;
  if (Math.abs(yaw) > YAW_LIMIT) throw new Error("NOT_FRONTAL");

  const parts: Record<PartKind, Pt[][]> = {
    eyes: [grow(hull(P(IDX.rightEye)), GROW.eyes), grow(hull(P(IDX.leftEye)), GROW.eyes)],
    nose: [grow(hull(P(IDX.nose)), GROW.nose)],
    mouth: [grow(hull(P(IDX.mouth)), GROW.mouth)],
  };
  const oval = P(IDX.oval);
  const feather = Math.max(2, faceW / 90);
  const [er, el] = P([33, 263]);
  const faceBox: FaceBox = { left: cheekL.x, width: faceW, eyeY: (er.y + el.y) / 2 };
  const units = measureUnits(P, faceBox);
  const layout: FaceLayout = { eyes: toLayout(units.eyes), nose: toLayout(units.nose), mouth: toLayout(units.mouth) };

  const [eyes, nose, mouth, made] = await Promise.all([
    cutCell(src, "eyes", units, faceBox, oval, feather),
    cutCell(src, "nose", units, faceBox, oval, feather),
    cutCell(src, "mouth", units, faceBox, oval, feather),
    makeBase(src, parts, P(IDX.skin), oval, faceBox, layout, feather * 1.5),
  ]);
  const gs = glassesScore(src, P, faceW);
  return { base: made.base, eyes, nose, mouth, skin: made.color, yaw, layout, glasses: gs > GLASSES_LIMIT, glassesScore: gs };
}
