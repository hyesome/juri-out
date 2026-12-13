/** 얼굴 게임 공용 타입과 배치. 비율은 바탕 사진(정면 얼굴로 자른 사진) 기준 0~1 값입니다. */
export type PartKind = "eyes" | "nose" | "mouth";
export type Part = { url: string; name: string };
export type Cell = { left: number; top: number; width: number; height: number };
export type FaceLayout = Record<PartKind, Cell>;
export type Units = { x0: number; x1: number; y0: number; y1: number };
/** layout: 바탕 얼굴에서 잰 칸 위치 (없으면 FACE_LAYOUT 기본값) */
export type FaceParts = { base: string | null; layout?: FaceLayout | null; eyes: Part[]; nose: Part[]; mouth: Part[] };

export const PART_LABEL: Record<PartKind, string> = { eyes: "눈", nose: "코", mouth: "입" };

/**
 * 칸 나누기 (얼굴 폭 = 1, 두 눈 높이 = 0 기준 단위)
 *   눈:  ㅁ  ㅁ   얼굴 폭 전체 띠, 가운데 콧대 칸은 비움
 *   코:    ㅁ     눈 높이부터 코끝까지 세로 칸
 *          ㅁ
 *   입:   ㅁㅁ    가로 칸
 * 아래는 평균값이고, 실제 칸은 사진마다 눈·코·입 위치를 재서 정합니다 (face-extract.ts measureUnits).
 */
export const FACE_UNITS: Record<PartKind, Units> = {
  eyes: { x0: 0, x1: 1, y0: -0.13, y1: 0.12 },
  nose: { x0: 0.35, x1: 0.65, y0: -0.13, y1: 0.41 },
  mouth: { x0: 0.22, x1: 0.78, y0: 0.41, y1: 0.69 },
};
/** 바탕(3:4)에서 얼굴이 차지하는 자리: 얼굴 폭 비율과 눈 높이 */
export const FACE_FRAME = { left: 0.2, width: 0.6, eyeY: 0.47 };

export const toLayout = (u: Units): Cell => {
  const ky = FACE_FRAME.width * (3 / 4); // 얼굴 폭 단위 → 바탕 세로 비율
  return {
    left: FACE_FRAME.left + u.x0 * FACE_FRAME.width,
    width: (u.x1 - u.x0) * FACE_FRAME.width,
    top: FACE_FRAME.eyeY + u.y0 * ky,
    height: (u.y1 - u.y0) * ky,
  };
};

// 기본 칸 (바탕 사진 기준 0~1 비율). 실제로는 바탕 얼굴에서 잰 칸을 씁니다.
export const FACE_LAYOUT: FaceLayout = {
  eyes: toLayout(FACE_UNITS.eyes),
  nose: toLayout(FACE_UNITS.nose),
  mouth: toLayout(FACE_UNITS.mouth),
};

const svg = (body: string, vb = "0 0 300 80") =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`)}`;

/** 저장소에 조각이 아직 없을 때 쓰는 그림 조각 (오리지널 일러스트) */
export const SAMPLE_PARTS: Omit<FaceParts, "base"> = {
  eyes: [
    { name: "졸린 눈", url: svg('<path d="M40 45 Q80 30 120 45" stroke="#111" stroke-width="8" fill="none"/><path d="M180 45 Q220 30 260 45" stroke="#111" stroke-width="8" fill="none"/>') },
    { name: "놀란 눈", url: svg('<circle cx="80" cy="40" r="26" fill="#fff" stroke="#111" stroke-width="6"/><circle cx="80" cy="40" r="10"/><circle cx="220" cy="40" r="26" fill="#fff" stroke="#111" stroke-width="6"/><circle cx="220" cy="40" r="10"/>') },
    { name: "째려보는 눈", url: svg('<path d="M40 30 L120 45" stroke="#111" stroke-width="8"/><ellipse cx="85" cy="52" rx="24" ry="10"/><path d="M180 45 L260 30" stroke="#111" stroke-width="8"/><ellipse cx="215" cy="52" rx="24" ry="10"/>') },
    { name: "하트 눈", url: svg('<path d="M80 62 L52 36 A16 16 0 0 1 80 22 A16 16 0 0 1 108 36 Z" fill="#B3261E"/><path d="M220 62 L192 36 A16 16 0 0 1 220 22 A16 16 0 0 1 248 36 Z" fill="#B3261E"/>') },
  ],
  nose: [
    { name: "동그란 코", url: svg('<circle cx="60" cy="60" r="30" fill="#e7a98f" stroke="#111" stroke-width="5"/>', "0 0 120 120") },
    { name: "뾰족 코", url: svg('<path d="M60 10 L40 95 L80 95 Z" fill="none" stroke="#111" stroke-width="6"/>', "0 0 120 120") },
    { name: "돼지 코", url: svg('<ellipse cx="60" cy="65" rx="42" ry="30" fill="#f2a7b5" stroke="#111" stroke-width="5"/><ellipse cx="45" cy="65" rx="7" ry="11"/><ellipse cx="75" cy="65" rx="7" ry="11"/>', "0 0 120 120") },
  ],
  mouth: [
    { name: "활짝", url: svg('<path d="M60 20 Q150 110 240 20 Z" fill="#B3261E" stroke="#111" stroke-width="6"/>') },
    { name: "시무룩", url: svg('<path d="M80 60 Q150 15 220 60" stroke="#111" stroke-width="8" fill="none"/>') },
    { name: "오!", url: svg('<ellipse cx="150" cy="40" rx="26" ry="32" fill="#111"/>') },
    { name: "메롱", url: svg('<path d="M80 30 L220 30" stroke="#111" stroke-width="8"/><path d="M130 30 Q130 75 150 75 Q170 75 170 30" fill="#f2a7b5" stroke="#111" stroke-width="5"/>') },
  ],
};
