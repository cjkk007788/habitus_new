import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

/** 로그인한 사용자와 프로필. 로그인 안 했으면 user가 null, 프로필 미생성이면 profile이 null */
export async function getSession() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return { supabase, user: null, profile: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", claims.sub)
    .maybeSingle<Profile>();

  return { supabase, user: claims, profile };
}
