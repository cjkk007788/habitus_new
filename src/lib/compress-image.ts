/**
 * 브라우저에서 사진을 JPEG로 줄여서 변환.
 * - 긴 변 최대 1200px → 용량↓, 업로드 빠름
 * - 항상 JPEG → 공유 카드(OG 이미지)에서도 그려짐 (webp/png 투명 배경 문제 없음)
 */
export async function compressImage(file: File, maxSize = 1200, quality = 0.85): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("이 사진 형식은 열 수 없어요. JPG나 PNG로 올려 주세요.");
  }

  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; // 투명 PNG 배경
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("사진을 변환하지 못했어요."))),
      "image/jpeg",
      quality,
    ),
  );
}
