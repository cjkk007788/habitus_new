import type { ItemCategory } from "@/types/database";

export const MAX_ITEMS_PER_CATEGORY = 12;

export const CATEGORIES: {
  id: ItemCategory;
  label: string;
  emoji: string;
  subtitleLabel: string;
  /** 표지 비율: 포스터·책 표지는 세로, 앨범은 정사각형 */
  aspect: string;
}[] = [
  { id: "movie", label: "영화", emoji: "🎬", subtitleLabel: "감독", aspect: "aspect-[2/3]" },
  { id: "book", label: "책", emoji: "📚", subtitleLabel: "저자", aspect: "aspect-[2/3]" },
  { id: "music", label: "음악", emoji: "🎵", subtitleLabel: "아티스트", aspect: "aspect-square" },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export function getCategory(id: ItemCategory) {
  return CATEGORIES.find((c) => c.id === id)!;
}
