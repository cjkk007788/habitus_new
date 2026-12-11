import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 구글 로그인 후 돌아오는 곳: code를 세션으로 바꾸고, 프로필 유무에 따라 이동 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", data.user.id)
        .maybeSingle();
      return NextResponse.redirect(new URL(profile ? "/me" : "/onboarding", origin));
    }
  }

  return NextResponse.redirect(new URL("/?error=login", origin));
}
