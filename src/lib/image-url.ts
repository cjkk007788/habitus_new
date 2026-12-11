/**
 * 사용자가 붙여넣은 이미지 주소를 실제 이미지 주소로 정리.
 * - 구글 이미지 검색 결과 링크(google.*\/imgres?imgurl=...)면 안에 든 원본 주소를 꺼냄
 * - https가 아니면 null
 */
export function normalizeImageUrl(input: string | null | undefined): string | null {
  const raw = input?.trim();
  if (!raw) return null;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (/(^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname === "/imgres") {
    const inner = url.searchParams.get("imgurl");
    return inner ? normalizeImageUrl(inner) : null;
  }

  return url.protocol === "https:" ? url.toString() : null;
}
