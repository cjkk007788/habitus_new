export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** 키를 아직 발급받지 않았을 때도 앱이 뜨도록 확인용으로 사용 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
