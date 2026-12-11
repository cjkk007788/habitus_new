import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import type { Item, Profile } from "@/types/database";

/** 공개 프로필 + 아이템. 같은 요청 안(메타데이터·페이지)에서는 한 번만 조회 */
export const getPublicProfile = cache(async (rawUsername: string) => {
  const username = decodeURIComponent(rawUsername).toLowerCase();
  const supabase = createPublicClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle<Profile>();
  if (!profile) return null;

  const { data: items } = await supabase
    .from("items")
    .select("*")
    .eq("user_id", profile.id)
    .order("position")
    .order("created_at")
    .returns<Item[]>();

  return { profile, items: items ?? [] };
});
