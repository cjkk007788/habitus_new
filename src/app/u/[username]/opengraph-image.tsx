import { ImageResponse } from "next/og";
import { CATEGORIES } from "@/lib/categories";
import { normalizeImageUrl } from "@/lib/image-url";
import { loadKoreanFont } from "@/lib/og-font";
import { getPublicProfile } from "@/lib/public-profile";
import type { Item } from "@/types/database";

export const alt = "Habitus 취향 페이지";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const COLORS = { bg: "#faf8f5", fg: "#1c1a17", muted: "#8a8278", line: "#e7e2da" };
const SUPPORTED = ["image/png", "image/jpeg", "image/gif"];

/** 이미지를 미리 받아 data URL로. Satori가 못 그리는 형식(webp 등)이나 실패는 null */
async function toDataUrl(src: string | null) {
  const url = normalizeImageUrl(src);
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    const type = res.headers.get("content-type")?.split(";")[0] ?? "";
    if (!res.ok || !SUPPORTED.includes(type)) return null;
    const base64 = Buffer.from(await res.arrayBuffer()).toString("base64");
    return `data:${type};base64,${base64}`;
  } catch {
    return null;
  }
}

/** 카테고리를 번갈아 가며 대표 아이템 최대 4개 */
function pickCovers(items: Item[]) {
  const byCategory = CATEGORIES.map((c) => items.filter((i) => i.category === c.id));
  const picked: Item[] = [];
  for (let round = 0; picked.length < 4 && round < 12; round++) {
    for (const list of byCategory) if (list[round] && picked.length < 4) picked.push(list[round]);
  }
  return picked;
}

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const data = await getPublicProfile(username);

  const name = data ? (data.profile.display_name ?? data.profile.username) : "Habitus";
  const handle = data ? `@${data.profile.username}` : "";
  const bio = data?.profile.bio ?? "좋아하는 영화, 책, 음악";
  const covers = data ? pickCovers(data.items) : [];
  const coverImages = await Promise.all(covers.map((c) => toDataUrl(c.image_url)));

  const title = `${name}의 취향`;
  const counts = data
    ? CATEGORIES.map((c) => `${c.label} ${data.items.filter((i) => i.category === c.id).length}`).join(" · ")
    : "";

  const allText = [title, handle, bio, counts, "HABITUS", ...covers.map((c) => c.title)].join("");
  const [regular, bold] = await Promise.all([loadKoreanFont(allText, 400), loadKoreanFont(allText, 700)]);
  const fonts = [
    regular && { name: "Noto Sans KR", data: regular, weight: 400 as const, style: "normal" as const },
    bold && { name: "Noto Sans KR", data: bold, weight: 700 as const, style: "normal" as const },
  ].filter((f): f is NonNullable<typeof f> => Boolean(f));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: COLORS.bg,
          color: COLORS.fg,
          fontFamily: "Noto Sans KR",
          padding: 64,
          gap: 48,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 30, color: COLORS.muted }}>{handle}</div>
            <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
            <div style={{ fontSize: 32, color: COLORS.fg, lineHeight: 1.4 }}>{bio}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 26, color: COLORS.muted }}>{counts}</div>
            <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 4 }}>HABITUS</div>
          </div>
        </div>

        {covers.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", width: 470, gap: 18, alignContent: "center" }}>
            {covers.map((item, i) => (
              <div
                key={item.id}
                style={{
                  width: 226,
                  height: 226,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 16,
                  overflow: "hidden",
                  background: COLORS.line,
                  border: `1px solid ${COLORS.line}`,
                }}
              >
                {coverImages[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverImages[i]!} alt="" width={226} height={226} style={{ objectFit: "cover" }} />
                ) : (
                  <div
                    style={{
                      display: "flex",
                      padding: 20,
                      fontSize: 26,
                      fontWeight: 700,
                      color: COLORS.muted,
                      textAlign: "center",
                      lineHeight: 1.3,
                    }}
                  >
                    {item.title}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    { ...size, fonts },
  );
}
