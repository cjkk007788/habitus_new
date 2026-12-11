export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

/** URL 경로와 겹치거나 혼동을 주는 아이디 */
const RESERVED = new Set([
  "admin", "api", "auth", "me", "u", "onboarding", "login", "logout",
  "signin", "signup", "settings", "about", "help", "support", "habitus",
  "root", "null", "undefined",
]);

/** 문제가 있으면 에러 메시지, 없으면 null */
export function validateUsername(username: string): string | null {
  if (!USERNAME_PATTERN.test(username)) {
    return "영문 소문자, 숫자, 밑줄(_)로 3~20자까지 쓸 수 있어요.";
  }
  if (RESERVED.has(username)) return "사용할 수 없는 아이디예요.";
  return null;
}
