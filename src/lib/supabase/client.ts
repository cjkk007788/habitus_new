import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

/** 클라이언트 컴포넌트("use client")에서 사용 */
export function createClient() {
  return createBrowserClient(supabaseUrl!, supabaseKey!);
}
