/**
 * 브라우저에서 사진을 JPEG 로 줄입니다. canvas 로 다시 그리므로 EXIF(위치 정보 등)가 모두 지워집니다.
 * WebP 는 휴대폰 갤러리에 저장하면 "지원하지 않는 파일 형식"이 뜨는 경우가 있어 쓰지 않습니다.
 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // 투명 PNG 를 JPEG 로 바꿀 때 검은 배경이 되지 않게
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("이미지 변환 실패"))), "image/jpeg", quality));
}
