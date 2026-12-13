// 얼굴 게임 사진을 Supabase 비공개 버킷(face-parts)에 올립니다. 레포에는 사진을 넣지 마세요.
//
// 사용법 (프로젝트 폴더에서, .env.local 에 NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 있어야 함):
//   node --env-file=.env.local scripts/upload-face.mjs base  ./회장정면.jpg
//   node --env-file=.env.local scripts/upload-face.mjs eyes  ./눈.png  "홍길동"
//   node --env-file=.env.local scripts/upload-face.mjs nose  ./코.png  "홍길동"
//   node --env-file=.env.local scripts/upload-face.mjs mouth ./입.png  "홍길동"
//
// base 는 얼굴이 사진 중앙에 정면으로 꽉 차도록(가로:세로 = 3:4) 자른 사진 1장을 권장합니다.
// 눈·코·입 조각은 배경을 투명하게 지운 PNG 가 가장 자연스럽습니다.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const [folder, file, label] = process.argv.slice(2);
const FOLDERS = ["base", "eyes", "nose", "mouth"];
if (!FOLDERS.includes(folder) || !file) {
  console.error("사용법: node --env-file=.env.local scripts/upload-face.mjs <base|eyes|nose|mouth> <파일> [이름]");
  process.exit(1);
}
const { NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(".env.local 에 NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 를 넣어 주세요.");
  process.exit(1);
}

const ext = path.extname(file).toLowerCase();
const type = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" }[ext];
if (!type) {
  console.error("png / jpg / webp 만 올릴 수 있어요.");
  process.exit(1);
}
// 저장소 키에는 한글을 못 쓰므로 이름을 인코딩해 둡니다 (게임 화면에서 다시 한글로 보입니다).
const name = folder === "base" ? `base-${Date.now()}` : (label || path.basename(file, ext));
const key = `${folder}/${encodeURIComponent(name).replace(/%/g, "@")}${ext}`;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { error } = await supabase.storage.from("face-parts").upload(key, await readFile(file), { contentType: type, upsert: true });
if (error) {
  console.error("업로드 실패:", error.message);
  process.exit(1);
}
console.log(`올림: face-parts/${key}`);
