# Architecture

Habitus의 코드 구조, 요청 흐름, 그리고 그렇게 설계한 이유를 정리한 문서입니다.

- [1. 폴더 구조](#1-폴더-구조)
- [2. 라우트](#2-라우트)
- [3. 인증 흐름](#3-인증-흐름)
- [4. 데이터 읽기·쓰기](#4-데이터-읽기쓰기)
- [5. 이미지 처리](#5-이미지-처리)
- [6. 공유 카드 (OG 이미지)](#6-공유-카드-og-이미지)
- [7. 렌더링 방식 (Cache Components)](#7-렌더링-방식-cache-components)
- [8. 주요 설계 결정](#8-주요-설계-결정)

---

## 1. 폴더 구조

```
habitus/
├─ src/
│  ├─ proxy.ts                     # 모든 요청 앞단: Supabase 세션 갱신 + 보호 경로 리다이렉트
│  ├─ app/                         # App Router (라우트 = 폴더)
│  │  ├─ layout.tsx                # 루트 레이아웃: 폰트, 메타데이터, metadataBase
│  │  ├─ page.tsx                  # / 랜딩 + 로그인 버튼
│  │  ├─ globals.css               # Tailwind + 색상 토큰 (라이트/다크)
│  │  ├─ auth/
│  │  │  ├─ actions.ts             # signInWithGoogle, signOut (Server Actions)
│  │  │  └─ callback/route.ts      # OAuth 콜백: code → 세션 교환
│  │  ├─ onboarding/               # 첫 로그인 시 아이디 정하기
│  │  │  ├─ page.tsx
│  │  │  ├─ onboarding-form.tsx    # (client) 폼
│  │  │  └─ actions.ts             # createProfile
│  │  ├─ me/                       # 내 취향 편집 (로그인 필요)
│  │  │  ├─ page.tsx               # 데이터 조회 + 섹션 배치
│  │  │  ├─ actions.ts             # saveItem, deleteItem, moveItem, updateProfile
│  │  │  ├─ profile-editor.tsx     # (client) 이름·소개 편집
│  │  │  ├─ category-section.tsx   # (client) 카테고리별 그리드 + 추가 버튼
│  │  │  ├─ item-card.tsx          # (client) 카드 + 순서/삭제 버튼
│  │  │  ├─ item-dialog.tsx        # (client) 추가·수정 모달
│  │  │  └─ image-picker.tsx       # (client) 사진 업로드 / 링크 입력
│  │  └─ u/[username]/             # 공개 프로필 (실제 URL은 /@username)
│  │     ├─ page.tsx
│  │     ├─ not-found.tsx
│  │     └─ opengraph-image.tsx    # 공유 카드 PNG 동적 생성
│  ├─ components/                  # 여러 라우트에서 쓰는 UI
│  │  ├─ item-cover.tsx            # 이미지 / 깨지면 제목으로 대체
│  │  ├─ copy-link-button.tsx
│  │  ├─ google-sign-in-button.tsx
│  │  └─ sign-out-button.tsx
│  ├─ lib/                         # UI 없는 로직
│  │  ├─ supabase/
│  │  │  ├─ env.ts                 # 환경변수 (PUBLISHABLE_KEY / ANON_KEY 둘 다 인식)
│  │  │  ├─ client.ts              # 브라우저용 클라이언트
│  │  │  ├─ server.ts              # 서버 컴포넌트·액션용 (쿠키 세션)
│  │  │  ├─ proxy.ts               # proxy.ts에서 쓰는 세션 갱신 로직
│  │  │  └─ public.ts              # 쿠키 없이 공개 데이터만 읽는 클라이언트
│  │  ├─ auth.ts                   # getSession(): 로그인 사용자 + 프로필
│  │  ├─ public-profile.ts         # getPublicProfile(): React.cache로 요청당 1회 조회
│  │  ├─ categories.ts             # 카테고리 정의, 최대 개수(12)
│  │  ├─ username.ts               # 아이디 규칙·예약어 검증
│  │  ├─ image-url.ts              # 붙여넣은 링크 정리 (구글 이미지 링크 → 원본)
│  │  ├─ compress-image.ts         # 브라우저에서 JPEG 압축
│  │  ├─ storage.ts                # Storage 버킷 이름, 공개 URL ↔ 경로 변환
│  │  └─ og-font.ts                # OG 이미지용 한글 폰트 서브셋 로드
│  └─ types/database.ts            # Profile, Item 타입
├─ supabase/migrations/            # DB 스키마 (순서대로 적용)
├─ docs/                           # 문서
├─ next.config.ts                  # /@:username → /u/:username rewrite
└─ .env.example
```

### 배치 규칙

| 위치 | 무엇을 두나 |
|---|---|
| `app/<route>/` | 그 라우트에서만 쓰는 컴포넌트와 `actions.ts`를 함께 둡니다 (colocation) |
| `components/` | 두 개 이상의 라우트에서 쓰는 UI |
| `lib/` | UI가 없는 순수 로직, 외부 서비스 클라이언트 |
| 파일명 | `kebab-case.tsx`, 클라이언트 컴포넌트는 파일 첫 줄에 `"use client"` |

---

## 2. 라우트

| URL | 파일 | 접근 | 렌더링 |
|---|---|---|---|
| `/` | `app/page.tsx` | 누구나 | 정적 셸 + 로그인 상태만 스트리밍 |
| `/onboarding` | `app/onboarding/page.tsx` | 로그인 + 프로필 없음 | 동적 |
| `/me` | `app/me/page.tsx` | 로그인 + 프로필 있음 | 동적 |
| `/@username` | `app/u/[username]/page.tsx` | 누구나 | 동적 |
| `/u/username/opengraph-image` | `opengraph-image.tsx` | 누구나 | 요청 시 PNG 생성 |
| `/auth/callback` | `app/auth/callback/route.ts` | OAuth 리다이렉트 | Route Handler |

**`/@username` 주소:** Next.js 폴더 이름에는 `@`를 쓸 수 없습니다(병렬 라우트 문법과 충돌). 그래서 실제 라우트는 `/u/[username]`에 두고 `next.config.ts`의 rewrite로 연결했습니다. 사용자에게는 `/@username`만 보입니다.

---

## 3. 인증 흐름

```mermaid
sequenceDiagram
  actor U as 사용자
  participant App as Next.js
  participant SB as Supabase Auth
  participant G as Google

  U->>App: "Google로 시작하기" (Server Action)
  App->>SB: signInWithOAuth (PKCE verifier를 쿠키에 저장)
  SB-->>U: Google 로그인 페이지로 리다이렉트
  U->>G: 계정 선택
  G-->>SB: 인가 코드
  SB-->>U: /auth/callback?code=... 로 리다이렉트
  U->>App: GET /auth/callback
  App->>SB: exchangeCodeForSession(code)
  SB-->>App: 세션 (쿠키에 저장)
  App->>App: profiles에 내 행이 있나?
  alt 처음 로그인
    App-->>U: /onboarding (아이디 정하기)
  else 기존 사용자
    App-->>U: /me
  end
```

### 세션 유지

- 세션은 **쿠키**에 저장됩니다(`@supabase/ssr`).
- `src/proxy.ts`가 모든 요청 앞에서 `getClaims()`를 호출해 **만료된 토큰을 갱신**하고 쿠키를 다시 씁니다. Next.js 16에서 `middleware`가 `proxy`로 이름이 바뀌었습니다.
- 서버 컴포넌트는 쿠키를 쓸 수 없기 때문에 갱신은 proxy만 담당합니다.

### 접근 제어는 3겹입니다

| 계층 | 하는 일 | 위치 |
|---|---|---|
| 1. proxy | 비로그인 사용자의 `/me`, `/onboarding` 요청을 `/`로 리다이렉트 | `lib/supabase/proxy.ts` |
| 2. 페이지 | 로그인·프로필 유무를 확인해 알맞은 페이지로 보냄 | 각 `page.tsx` |
| 3. **DB (RLS)** | **최종 방어선.** 본인 행만 쓰기·삭제 가능 | [DATABASE.md](DATABASE.md#rls-정책) |

publishable 키는 브라우저에 노출되는 것을 전제로 만들어진 키입니다. 그래서 누군가 API를 직접 호출하더라도 RLS가 막도록 설계했습니다.

---

## 4. 데이터 읽기·쓰기

### 읽기: Server Components

```
page.tsx (정적 셸)
 └─ <Suspense>
     └─ async 컴포넌트: getSession() / getPublicProfile() → Supabase 조회 → 렌더
```

- **`/me`:** 쿠키 세션 클라이언트(`lib/supabase/server.ts`)로 조회합니다.
- **공개 페이지:** 쿠키를 읽지 않는 클라이언트(`lib/supabase/public.ts`)로 조회합니다. 메타데이터, 페이지, OG 이미지가 같은 데이터를 쓰기 때문에 `React.cache`로 한 요청 안에서는 한 번만 조회합니다.

### 쓰기: Server Actions

| 액션 | 파일 | 하는 일 |
|---|---|---|
| `createProfile` | `onboarding/actions.ts` | 아이디 검증 → `profiles` insert → `/me` |
| `saveItem` | `me/actions.ts` | id가 있으면 수정, 없으면 추가 (12개 확인, position = 최댓값 + 1) |
| `deleteItem` | `me/actions.ts` | 삭제 + 업로드한 이미지 파일도 삭제 |
| `moveItem` | `me/actions.ts` | 같은 카테고리 안에서 한 칸 이동, 바뀐 행만 position 재부여 |
| `updateProfile` | `me/actions.ts` | 이름·소개 수정 |

공통 패턴은 이렇습니다.
1. `requireUser()`로 세션을 확인합니다. 없으면 `/`로 보냅니다.
2. 입력값을 서버에서 다시 검증합니다. 클라이언트 검증은 UX용입니다.
3. 쿼리에 항상 `.eq("user_id", userId)`를 붙입니다. RLS와 이중으로 막는 셈입니다.
4. 성공하면 `refresh()`로 현재 화면의 서버 데이터를 다시 그립니다.
5. 폼은 `useActionState`로 `{ error, savedAt }`을 받아 에러를 표시하고 모달을 닫습니다.

---

## 5. 이미지 처리

이미지를 넣는 방법은 두 가지입니다.

```mermaid
flowchart TD
  A[이미지 입력] --> B{방법}
  B -->|링크 붙여넣기| C[normalizeImageUrl<br/>구글 imgres 링크 → 원본 주소<br/>https만 허용]
  B -->|사진 올리기| D[compressImage<br/>JPEG · 긴 변 1200px]
  D --> E[Storage 업로드<br/>item-images/USER_ID/UUID.jpg]
  E --> F[공개 URL]
  C --> G[(items.image_url)]
  F --> G
```

**업로드를 브라우저에서 직접 하는 이유:** 파일이 Next.js 서버를 거치지 않아서 서버 부하나 요청 크기 제한이 없습니다. 권한은 Storage RLS가 `{user_id}/` 폴더 단위로 강제합니다.

**항상 JPEG로 변환하는 이유:** 용량을 줄이는 목적도 있지만, OG 이미지 생성기(Satori)가 WebP를 그리지 못하기 때문입니다.

**쓰이지 않는 파일 정리:**

| 상황 | 처리 |
|---|---|
| 이미지를 다른 것으로 바꿔 저장 | 서버 액션이 이전 파일 삭제 |
| 아이템 삭제 | 서버 액션이 파일 삭제 |
| 사진을 올린 뒤 저장하지 않고 모달 닫기 | 클라이언트가 이번에 올린 파일 삭제 |

**깨진 이미지:** `ItemCover`가 `onError`를 받으면 제목 텍스트 카드로 대체합니다.

---

## 6. 공유 카드 (OG 이미지)

`app/u/[username]/opengraph-image.tsx`가 1200×630 PNG를 요청 시점에 생성합니다.

- **구성:** 왼쪽에 `@아이디`, "OOO의 취향", 한 줄 소개, 카테고리별 개수, 오른쪽에 대표 이미지 4장(카테고리를 번갈아 선택)
- **한글 폰트:** Satori의 기본 폰트에는 한글이 없습니다. 카드에 들어갈 글자만 Google Fonts에 `text=` 파라미터로 요청해 수 KB짜리 서브셋을 받습니다. Satori는 woff2를 못 읽기 때문에 truetype으로 요청합니다.
- **외부 이미지:** 미리 받아서 PNG, JPEG, GIF만 data URL로 넣습니다. 그 외 형식이거나 3초 안에 못 받으면 제목 카드로 대체합니다.
- **절대 URL:** `layout.tsx`의 `metadataBase`를 기준으로 합니다. `NEXT_PUBLIC_SITE_URL`, 그다음 Vercel의 `VERCEL_PROJECT_PRODUCTION_URL`, 둘 다 없으면 localhost 순서로 정합니다.

---

## 7. 렌더링 방식 (Cache Components)

Next.js 16의 `cacheComponents: true`(Partial Prerendering)를 사용합니다.

- 페이지는 **정적 셸**(레이아웃, 제목 등)을 먼저 보내고, 쿠키·params·DB 조회처럼 요청마다 다른 부분은 `<Suspense>` 안에서 **스트리밍**합니다.
- 그래서 `cookies()`, `params`, Supabase 조회를 하는 컴포넌트는 **반드시 `<Suspense>` 안에** 있어야 합니다. 밖에 두면 개발 모드에서 "blocking-route" 경고가 뜹니다.
- `searchParams`와 `params`는 Promise로 받아서, 그 값을 실제로 쓰는 하위 컴포넌트에서 `await`합니다.

**알려진 제약:** 없는 아이디(`/@nobody`) 페이지는 화면에는 "없는 페이지예요"가 나오지만 HTTP 상태는 200입니다. 셸을 이미 보낸 뒤에 `notFound()`가 호출되기 때문입니다. MVP에서는 허용했습니다.

---

## 8. 주요 설계 결정

| 결정 | 이유 | 트레이드오프 |
|---|---|---|
| **Supabase + Server Actions만 사용** (별도 API 서버 없음) | 1인 개발 속도. 인증, DB, 스토리지를 한 곳에서 해결 | Supabase 종속 |
| **권한은 RLS로 강제** | publishable 키가 브라우저에 노출되는 구조라 앱 코드만으로는 막을 수 없음 | 정책 SQL을 따로 관리해야 함 |
| **카테고리당 12개 제한을 DB 트리거로도 강제** | API를 직접 호출해 우회하는 것까지 차단 | 제한을 바꾸려면 마이그레이션 필요 |
| **공개 페이지는 웹(SSR)** | 링크 공유가 핵심. 앱 설치 없이 열리고 미리보기 카드가 떠야 함 | 네이티브 앱 경험 없음 |
| **외부 검색 API 보류** | 기획 우선. 링크와 업로드로 먼저 검증 | 이미지 넣기가 다소 번거로움 |
| **이미지는 클라이언트에서 압축·업로드** | 서버 부하 없음, OG 호환(JPEG) | GIF 애니메이션은 사라짐 |
| **position은 정수 + 이동 시 재부여** | 최대 12개라 단순한 방식으로 충분 | 대량 데이터에는 부적합 |
| **`/@username` rewrite** | 사람이 기억하기 쉬운 공유 주소 | 실제 라우트(`/u/`)와 이름이 다름 |
