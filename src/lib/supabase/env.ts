export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

/**
 * 공개용 키. 직접 넣을 땐 PUBLISHABLE_KEY, Vercel–Supabase 연동은 ANON_KEY 이름으로 넣어줌.
 * 둘 다 브라우저에 노출돼도 되는 키이고 RLS로 보호됨.
 */
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** 키를 아직 발급받지 않았을 때도 앱이 뜨도록 확인용으로 사용 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
