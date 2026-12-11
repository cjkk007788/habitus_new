# Habitus

좋아하는 영화·책·음악을 한 페이지에 모아 링크로 공유하는 웹. 개발 계획은 [PLAN.md](PLAN.md) 참고.

## 시작하기

```bash
npm install
cp .env.example .env.local   # Supabase 키 입력 (없어도 화면은 뜸)
npm run dev                  # http://localhost:3000
```

## 스택
Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Supabase · Vercel

## 구조
```
src/
  app/              # 라우트
  lib/supabase/     # client.ts(브라우저) / server.ts(서버) / proxy.ts(세션 갱신)
  proxy.ts          # 요청마다 Supabase 세션 갱신 (구 middleware)
```
