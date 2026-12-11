# Development Guide

이 프로젝트에 처음 참여하는 개발자가 로컬 개발 환경을 세팅하고, 코드 규칙을 익히고, 배포까지 하는 데 필요한 내용입니다.

- [1. 준비물](#1-준비물)
- [2. 로컬 실행](#2-로컬-실행)
- [3. 내 Supabase 프로젝트로 처음부터 세팅하기](#3-내-supabase-프로젝트로-처음부터-세팅하기)
- [4. 환경변수](#4-환경변수)
- [5. 스크립트](#5-스크립트)
- [6. 코드 컨벤션](#6-코드-컨벤션)
- [7. Next.js 16에서 주의할 점](#7-nextjs-16에서-주의할-점)
- [8. 배포](#8-배포)
- [9. 트러블슈팅](#9-트러블슈팅)

---

## 1. 준비물

- Node.js 20 이상 (개발은 24에서 진행)
- npm
- Supabase 프로젝트 접근 권한. 기존 프로젝트에 초대받거나, 개인 프로젝트를 새로 만듭니다(3장).

## 2. 로컬 실행

```bash
npm install
cp .env.example .env.local    # 값 채우기 (4장)
npm run dev                   # http://localhost:3000
```

- 코드를 저장하면 브라우저에 바로 반영됩니다.
- `.env.local`을 수정한 뒤에는 개발 서버를 **재시작**해야 합니다.
- Supabase 키가 없어도 화면은 뜹니다. 로그인과 데이터 기능만 동작하지 않습니다.

---

## 3. 내 Supabase 프로젝트로 처음부터 세팅하기

운영 DB를 건드리지 않고 개발하려면 개인 Supabase 프로젝트를 만들어 쓰는 것을 권장합니다. 무료 플랜으로 충분합니다.

### 3-1. 프로젝트 생성
1. [supabase.com](https://supabase.com)에서 **New project**를 누릅니다. Region은 `Northeast Asia (Seoul)`을 권장합니다.
2. **Project Settings → API Keys**에서 Project URL과 **Publishable key**를 `.env.local`에 넣습니다.
   - ⚠️ `secret` / `service_role` 키는 이 프로젝트에서 쓰지 않습니다. 절대 `NEXT_PUBLIC_` 변수에 넣지 마세요.

### 3-2. 스키마 적용
**SQL Editor**에서 `supabase/migrations/` 파일을 번호 순서대로 실행합니다. 자세한 내용은 [DATABASE.md → 마이그레이션](DATABASE.md#마이그레이션)을 참고하세요.

### 3-3. 구글 로그인
1. **Google Cloud Console**에서 프로젝트를 만들고 **Google Auth Platform**으로 갑니다.
   - 대상: 외부. 테스트 중에는 **테스트 사용자**에 본인 계정을 추가합니다.
   - **클라이언트 → 웹 애플리케이션**을 만듭니다.
     - 승인된 JavaScript 원본: `http://localhost:3000`
     - 승인된 리디렉션 URI: `https://<project-ref>.supabase.co/auth/v1/callback`
2. Supabase **Authentication → Sign In / Providers → Google**에서 Client ID와 Secret을 넣고 **Save**를 누릅니다.
3. Supabase **Authentication → URL Configuration**에서 아래를 설정합니다.
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback`

---

## 4. 환경변수

| 변수 | 필수 | 노출 | 설명 |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | 브라우저 | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅* | 브라우저 | 공개용 키. RLS로 보호됨 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅* | 브라우저 | 위 키의 예전 이름. Vercel–Supabase 연동이 이 이름으로 넣어줌 |
| `NEXT_PUBLIC_SITE_URL` | | 브라우저 | 공유 카드의 절대 주소 기준. Vercel에서는 생략 가능 |

\* 둘 중 하나만 있으면 됩니다(`src/lib/supabase/env.ts`).

- `NEXT_PUBLIC_` 변수는 **빌드할 때 코드에 박힙니다.** 값을 바꾸면 다시 빌드(배포)해야 반영됩니다.
- 서버 전용 비밀 키가 필요해지면 `NEXT_PUBLIC_` 없이 이름을 짓고, 서버 코드에서만 읽습니다.

---

## 5. 스크립트

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 (Turbopack) |
| `npm run build` | 프로덕션 빌드. **타입 체크 포함**. PR 전에 꼭 실행하세요 |
| `npm start` | 빌드 결과 실행 |
| `npm run lint` | ESLint |

> `npx tsc --noEmit`만 단독으로 실행하면 `LayoutProps`, `PageProps`를 찾지 못한다는 에러가 납니다. 이 타입들은 Next.js가 빌드나 개발 서버를 돌릴 때 자동으로 생성합니다. 타입 확인은 `npm run build`로 하세요.

---

## 6. 코드 컨벤션

### 컴포넌트
- **기본은 Server Component**입니다. 상태, 이벤트, 브라우저 API가 필요할 때만 `"use client"`를 붙입니다.
- 클라이언트 컴포넌트는 가능한 한 **작게, 트리의 아래쪽에** 둡니다.
- 라우트 전용 컴포넌트는 그 라우트 폴더에, 공용 컴포넌트는 `src/components/`에 둡니다.

### 데이터 변경
- 쓰기는 **Server Action**(`actions.ts`, `"use server"`)으로만 합니다. 예외는 사진 업로드(브라우저 → Storage 직접)입니다.
- 액션의 첫 줄에서 `requireUser()`로 세션을 확인합니다.
- 입력은 **서버에서 다시 검증**합니다. 클라이언트의 `maxLength`, `pattern`은 UX용입니다.
- 쿼리에 `.eq("user_id", userId)`를 붙입니다(RLS와 이중 방어).
- 성공하면 `refresh()`를 호출하고, 폼 액션은 `{ error, savedAt }`을 반환합니다.
- 사용자에게 보이는 에러는 한국어 문장으로, 내부 에러는 `console.error("함수명", error)`로 남깁니다.

### Supabase 클라이언트 고르기

| 상황 | 사용 |
|---|---|
| Server Component, Server Action, Route Handler (로그인 사용자 기준) | `@/lib/supabase/server` |
| 로그인과 무관한 공개 데이터 (공개 페이지, OG) | `@/lib/supabase/public` |
| 클라이언트 컴포넌트 (업로드 등) | `@/lib/supabase/client` |
| proxy | `@/lib/supabase/proxy` (직접 쓸 일 없음) |

### 스타일
- Tailwind 유틸리티 클래스를 씁니다. 색은 `globals.css`의 토큰(`background`, `foreground`, `muted`, `line`)을 사용해서 다크모드가 자동으로 적용되게 합니다.
- 모바일 우선, 최대 폭은 `max-w-md`(폼)와 `max-w-xl`(목록)입니다.

### 커밋
- 영어 명령형 제목을 씁니다. 예: `Add photo upload for item images`
- 본문에는 무엇을, 왜 바꿨는지 bullet로 적습니다.
- DB 변경이 있으면 마이그레이션 파일을 같은 커밋에 포함합니다.

---

## 7. Next.js 16에서 주의할 점

이 프로젝트는 Next.js 16.5를 씁니다. 예전 버전에 익숙하다면 아래를 확인하세요. 정확한 내용은 `node_modules/next/dist/docs/`의 번들 문서가 기준입니다.

| 바뀐 점 | 이 프로젝트에서 |
|---|---|
| `middleware.ts` → **`proxy.ts`** | `src/proxy.ts` |
| **Cache Components** 기본 활성화 | `cookies()`, `params`, DB 조회는 `<Suspense>` 안에서만 |
| `params`, `searchParams`가 Promise | 쓰는 곳에서 `await` |
| `LayoutProps<"/">`, `PageProps<"/route">` 전역 타입 | 빌드 시 자동 생성 |
| Server Action 후 갱신은 `refresh()` (`next/cache`) | `me/actions.ts` |
| 폴더 이름에 `@` 불가 (병렬 라우트 문법) | `/u/[username]` + rewrite |

---

## 8. 배포

**Vercel**이 GitHub `main` 브랜치와 연결되어 있어 **push하면 자동으로 배포**됩니다.

### 새 환경에 처음 배포할 때
1. Vercel에서 저장소를 Import합니다(Framework: Next.js).
2. 환경변수를 넣습니다. **Supabase 연동**을 쓰면 자동으로 들어갑니다. 이때 `NEXT_PUBLIC_SUPABASE_URL`이 의도한 프로젝트인지 꼭 확인하세요. 연동 과정에서 새 프로젝트가 만들어지는 경우가 있습니다.
3. 배포 주소를 아래 세 곳에 등록합니다.
   - Supabase **URL Configuration**: Site URL과 Redirect URLs(`https://<도메인>/auth/callback`)
   - Google **승인된 JavaScript 원본**: `https://<도메인>`
4. 일반 사용자가 가입하려면 Google Auth Platform에서 **앱 게시**를 해야 합니다(테스트 모드 해제).

### 공유 미리보기 캐시
카카오톡은 미리보기를 캐시합니다. 카드를 바꾼 뒤 예전 카드가 보이면 [카카오 공유 디버거](https://developers.kakao.com/tool/debugger/sharing)에서 캐시를 초기화하세요.

---

## 9. 트러블슈팅

개발 중 실제로 겪은 문제들입니다.

| 증상 | 원인 | 해결 |
|---|---|---|
| `create-next-app` 실패: *name can no longer contain capital letters* | 폴더 이름에 대문자가 있음 | 소문자 이름으로 생성한 뒤 옮기기 |
| 로그인 시 `Unsupported provider: missing OAuth secret` | Supabase Google provider에 Secret이 없거나 저장 안 함 | Secret을 넣고 **Save** |
| 배포 후 로그인하면 `localhost:3000`으로 이동 | Redirect URLs에 배포 도메인이 없어서 Site URL로 돌아감 | URL Configuration에 배포 도메인 추가 |
| 이미지가 안 보임 | 구글 이미지 **검색 결과 페이지** 링크(`google.com/imgres?...`)를 붙여넣음 | `normalizeImageUrl`이 자동 변환. 이미지 위에서 우클릭 → "이미지 주소 복사" |
| 공유 카드에서 특정 이미지만 빈칸 | WebP 이미지는 Satori가 그리지 못함 | 업로드는 JPEG로 자동 변환됨. 외부 링크라면 JPG/PNG 사용 |
| `npx tsc`에서 `Cannot find name 'LayoutProps'` | 자동 생성 타입이 아직 없음 | `npm run build`로 확인 |
| 환경변수를 바꿨는데 반영 안 됨 | `NEXT_PUBLIC_`은 빌드 시점에 고정 | 로컬은 재시작, Vercel은 Redeploy |
| REST 루트(`/rest/v1/`) 호출 시 401 | publishable 키로는 스키마 조회 불가 (정상) | 테이블 경로로 호출 |
