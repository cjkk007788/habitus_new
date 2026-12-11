import { createClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./env";

/** 로그인과 무관한 공개 데이터 조회용 (쿠키를 읽지 않음) */
export function createPublicClient() {
  return createClient(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
