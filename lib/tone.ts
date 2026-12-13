"use client";

/**
 * 피부톤 맞추기: 조각 이미지의 피부색(불투명 픽셀의 중앙값)을 바탕 얼굴의 피부색으로 옮깁니다.
 * 채널별 배율을 곱하는 간단한 색 보정이라 외부 API 없이 브라우저에서 바로 돌아갑니다.
 */
export type RGB = [number, number, number];

const cache = new Map<string, Promise<string>>();

export function matchTone(url: string, target: RGB): Promise<string> {
  if (url.startsWith("data:")) return Promise.resolve(url); // 그림 샘플 조각은 그대로
  const key = `${url}|${target.join(",")}`;
  let p = cache.get(key);
  if (!p) {
    p = toned(url, target).catch(() => url);
    cache.set(key, p);
  }
  return p;
}

async function toned(url: string, target: RGB): Promise<string> {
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

  // 피부색 추정: 불투명하고 너무 어둡거나(눈동자·눈썹) 너무 붉지 않은(입술) 픽셀의 중앙값
  const chans: number[][] = [[], [], []];
  for (let i = 0; i < d.length; i += 16) {
    if (d[i + 3] < 220) continue;
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 70 || r - g > 70) continue;
    chans[0].push(r);
    chans[1].push(g);
    chans[2].push(b);
  }
  if (chans[0].length < 20) return url;
  const med = chans.map((a) => a.sort((x, y) => x - y)[a.length >> 1]);
  const gain = med.map((m, k) => Math.min(1.6, Math.max(0.6, target[k] / Math.max(1, m))));
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.min(255, d[i] * gain[0]);
    d[i + 1] = Math.min(255, d[i + 1] * gain[1]);
    d[i + 2] = Math.min(255, d[i + 2] * gain[2]);
  }
  ctx.putImageData(data, 0, 0);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  return blob ? URL.createObjectURL(blob) : url;
}
