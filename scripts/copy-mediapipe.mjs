// 얼굴 인식(MediaPipe) 파일을 public/mediapipe 로 준비합니다. npm install 때 자동 실행됩니다.
// - wasm: node_modules 에서 복사
// - 모델(face_landmarker.task, 약 3.7MB): Google 공식 저장소에서 한 번 내려받음 (실패하면 브라우저가 직접 받아 씀)
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";

const src = "node_modules/@mediapipe/tasks-vision/wasm";
if (existsSync(src)) {
  cpSync(src, "public/mediapipe/wasm", { recursive: true });
  console.log("mediapipe wasm → public/mediapipe/wasm");
}

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const MODEL = "public/mediapipe/face_landmarker.task";
if (!existsSync(MODEL)) {
  try {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    mkdirSync("public/mediapipe", { recursive: true });
    writeFileSync(MODEL, Buffer.from(await res.arrayBuffer()));
    console.log("face_landmarker.task 내려받음");
  } catch (e) {
    console.warn("얼굴 인식 모델을 미리 받지 못했어요 (브라우저에서 직접 받음):", e.message);
  }
}
