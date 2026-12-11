/**
 * OG 이미지용 한글 폰트. 카드에 들어갈 글자만 Google Fonts에서 잘라 받아옴(text= 서브셋).
 * Satori는 woff2를 못 읽으므로, 브라우저 UA 없이 요청해 truetype을 받음.
 */
export async function loadKoreanFont(text: string, weight: 400 | 700) {
  const unique = Array.from(new Set(text)).join("");
  const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@${weight}&text=${encodeURIComponent(unique)}`;

  try {
    const css = await (await fetch(cssUrl)).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!src) return null;
    const res = await fetch(src);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}
