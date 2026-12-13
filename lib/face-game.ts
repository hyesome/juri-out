/** 얼굴 맞추기 게임: 바탕과 조각 (모두 바탕 900×1200 좌표계, 픽셀) */
export const BASE = { src: "/face/base.jpg", w: 900, h: 1200 };

export type Piece = {
  key: "browL" | "browR" | "eyeL" | "eyeR" | "nose" | "mouth";
  label: string; // 단계 표시
  hint: string; // "○○을 놓을 차례예요"
  src: string;
  w: number;
  h: number;
  /** 원래 자리 (왼쪽 위 모서리) */
  x: number;
  y: number;
  /** 겹칠 때 위에 그릴 순서 (클수록 위) */
  z: number;
};

export const PIECES: Piece[] = [
  { key: "browL", label: "왼눈썹", hint: "왼쪽 눈썹을", src: "/face/parts/browL.png", w: 224, h: 64, x: 200, y: 446, z: 2 },
  { key: "browR", label: "오른눈썹", hint: "오른쪽 눈썹을", src: "/face/parts/browR.png", w: 224, h: 64, x: 484, y: 446, z: 2 },
  { key: "eyeL", label: "왼눈", hint: "왼쪽 눈을", src: "/face/parts/eyeL.png", w: 194, h: 104, x: 223, y: 520, z: 3 },
  { key: "eyeR", label: "오른눈", hint: "오른쪽 눈을", src: "/face/parts/eyeR.png", w: 194, h: 104, x: 483, y: 520, z: 3 },
  { key: "nose", label: "코", hint: "코를", src: "/face/parts/nose.png", w: 200, h: 275, x: 355, y: 495, z: 1 },
  { key: "mouth", label: "입", hint: "입을", src: "/face/parts/mouth.png", w: 230, h: 120, x: 335, y: 765, z: 1 },
];

/** 조각을 집었을 때 처음 놓이는 자리 (조각 가운데, 바탕 좌표) */
export const START = { cx: BASE.w / 2, cy: 240 };

/** 조이스틱 끝까지 밀었을 때 초당 이동 거리 (바탕 픽셀) */
export const MAX_SPEED = 420;
