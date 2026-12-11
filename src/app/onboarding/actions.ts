"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateUsername } from "@/lib/username";

export type OnboardingState = { error: string | null; username: string; displayName: string };

export async function createProfile(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("displayName") ?? "").trim().slice(0, 30);
  const fail = (error: string) => ({ error, username, displayName });

  const invalid = validateUsername(username);
  if (invalid) return fail(invalid);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");

  const { error } = await supabase.from("profiles").insert({
    id: data.claims.sub,
    username,
    display_name: displayName || null,
  });

  if (error) {
    if (error.code === "23505") {
      // 이미 프로필이 있는 경우(pkey)는 그냥 진행, 아이디 중복이면 안내
      if (error.message.includes("profiles_pkey")) redirect("/me");
      return fail("이미 사용 중인 아이디예요.");
    }
    console.error("createProfile", error);
    return fail("저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  redirect("/me");
}
