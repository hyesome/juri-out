"use client";

/**
 * 피부톤 맞추기 (브라우저 안에서, 외부 API 없음)
 * 조각과 바탕의 '피부 픽셀'을 Lab 색공간(L=명도, a·b=색감·채도)으로 바꿔
 * 평균과 편차를 바탕 쪽에 맞춥니다 (Reinhard 색 전이).
 */
export type Lab = [number, number, number];
export type SkinStats = { mean: Lab; std: Lab };

// --- sRGB <-> Lab (D65) ---
const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const toSrgb = (v: number) => {
  const c = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(c * 255)));
};
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const fi = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
const XN = 0.95047;
const ZN = 1.08883;

export function rgbToLab(r: number, g: number, b: number): Lab {
  const R = toLinear(r);
  const G = toLinear(g);
  const B = toLinear(b);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / XN);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / ZN);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function labToRgb(L: number, A: number, Bv: number): [number, number, number] {
  const y = (L + 16) / 116;
  const x = fi(A / 500 + y) * XN;
  const yy = fi(y);
  const z = fi(y - Bv / 200) * ZN;
  return [
    toSrgb(3.2406 * x - 1.5372 * yy - 0.4986 * z),
    toSrgb(-0.9689 * x + 1.8758 * yy + 0.0415 * z),
    toSrgb(0.0557 * x - 0.204 * yy + 1.057 * z),
  ];
}

/** 피부로 볼 만한 픽셀인지: 불투명, 너무 어둡지 않고(눈동자·눈썹·머리), 너무 붉지 않음(입술) */
function isSkin(r: number, g: number, b: number, a: number) {
  if (a < 220) return false;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum >= 70 && r - g <= 70 && r >= b;
}

/** 이미지 데이터의 피부 픽셀 통계. step 으로 표본을 줄임 */
export function skinStats(d: Uint8ClampedArray, step = 4): SkinStats | null {
  let n = 0;
  const sum: Lab = [0, 0, 0];
  const sq: Lab = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4 * step) {
    if (!isSkin(d[i], d[i + 1], d[i + 2], d[i + 3])) continue;
    const lab = rgbToLab(d[i], d[i + 1], d[i + 2]);
    for (let k = 0; k < 3; k++) {
      sum[k] += lab[k];
      sq[k] += lab[k] * lab[k];
    }
    n++;
  }
  if (n < 30) return null;
  const mean = sum.map((s) => s / n) as Lab;
  const std = sq.map((s, k) => Math.sqrt(Math.max(1e-6, s / n - mean[k] ** 2))) as Lab;
  return { mean, std };
}

/** 바탕 사진에서 구멍 밖 양 볼 영역(비율 사각형들)의 피부 통계 */
export function regionStats(ctx: CanvasRenderingContext2D, w: number, h: number, rects: [number, number, number, number][]): SkinStats | null {
  const chunks: number[] = [];
  for (const [x0, y0, x1, y1] of rects) {
    const d = ctx.getImageData(Math.round(x0 * w), Math.round(y0 * h), Math.max(1, Math.round((x1 - x0) * w)), Math.max(1, Math.round((y1 - y0) * h))).data;
    for (let i = 0; i < d.length; i++) chunks.push(d[i]);
  }
  return skinStats(Uint8ClampedArray.from(chunks), 2);
}

const cache = new Map<string, Promise<string>>();

export function matchTone(url: string, target: SkinStats): Promise<string> {
  if (url.startsWith("data:")) return Promise.resolve(url); // 그림 샘플 조각은 그대로
  const key = `${url}|${target.mean.map((v) => v.toFixed(1)).join(",")}`;
  let p = cache.get(key);
  if (!p) {
    p = toned(url, target).catch(() => url);
    cache.set(key, p);
  }
  return p;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

async function toned(url: string, target: SkinStats): Promise<string> {
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = url;
  });
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  const source = skinStats(d);
  if (!source) return url;

  // 편차 비율은 너무 튀지 않게 제한 (대비가 과하게 바뀌는 것 방지)
  const scale = source.std.map((s, k) => clamp(target.std[k] / s, 0.7, 1.4));
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const lab = rgbToLab(d[i], d[i + 1], d[i + 2]);
    const L = (lab[0] - source.mean[0]) * scale[0] + target.mean[0];
    const A = (lab[1] - source.mean[1]) * scale[1] + target.mean[1];
    const B = (lab[2] - source.mean[2]) * scale[2] + target.mean[2];
    const [r, g, b] = labToRgb(clamp(L, 0, 100), A, B);
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }
  ctx.putImageData(data, 0, 0);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  return blob ? URL.createObjectURL(blob) : url;
}
