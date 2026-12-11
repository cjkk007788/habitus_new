import { supabaseUrl } from "@/lib/supabase/env";

export const ITEM_IMAGES_BUCKET = "item-images";

const publicPrefix = () => `${supabaseUrl}/storage/v1/object/public/${ITEM_IMAGES_BUCKET}/`;

/** 우리 Storage에 올린 이미지면 버킷 안 경로, 외부 링크면 null */
export function storagePathFromUrl(url: string | null | undefined): string | null {
  if (!url || !supabaseUrl) return null;
  const prefix = publicPrefix();
  return url.startsWith(prefix) ? decodeURIComponent(url.slice(prefix.length)) : null;
}
