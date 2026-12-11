# Habitus MVP 개발 플랜

> 링크 하나로 "이 사람은 이런 영화·책·음악을 좋아하는구나"를 보여주는 웹

## 0. 목표와 범위

**만드는 것**
- 소셜 로그인 (카카오 / 구글)
- 영화·책·음악 아이템 추가·삭제·순서 변경 (제목, 이미지, 한 줄 코멘트)
- 공개 프로필 `/@username` — 로그인 없이 열람, 링크 복사
- 링크 공유 시 미리보기 카드 (OG 이미지)
- 작품 검색 자동완성 (TMDB / 카카오 책 / iTunes)

**안 만드는 것**: 팔로우, 피드, 좋아요, 댓글, 추천, 알림, 네이티브 앱

**완료 기준**: 처음 온 사람이 로그인 → 아이템 9개 추가 → 링크 복사 → 카톡에 붙였을 때 미리보기가 뜨고, 친구가 로그인 없이 페이지를 볼 수 있다.

---

## 1. 기술 스택

| 영역 | 선택 |
|---|---|
| 프레임워크 | Next.js (App Router) + TypeScript |
| 스타일 | Tailwind CSS |
| DB / 인증 / 이미지 | Supabase (Postgres, Auth, Storage) |
| 배포 | Vercel |
| OG 이미지 | `next/og` |
| 검색 API | TMDB(영화), 카카오 책 검색(책), iTunes Search(음악) |

---

## 2. 구조 설계

### 라우트
| 경로 | 설명 | 접근 |
|---|---|---|
| `/` | 랜딩 + 로그인 버튼 | 누구나 |
| `/onboarding` | 첫 로그인 시 username 정하기 | 로그인 |
| `/me` | 내 취향 편집 (영화/책/음악 탭) | 로그인 |
| `/@[username]` | 공개 프로필 | 누구나 |
| `/@[username]/opengraph-image` | 공유 카드 이미지 | 누구나 |
| `/api/search/[category]?q=` | 외부 API 프록시 (키 숨김) | 로그인 |
| `/auth/callback` | OAuth 콜백 | - |

### DB 스키마
```sql
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text,
  bio text check (char_length(bio) <= 80),
  created_at timestamptz default now()
);

create type item_category as enum ('movie', 'book', 'music');

create table items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  category item_category not null,
  title text not null,
  subtitle text,            -- 감독 / 저자 / 아티스트
  image_url text,
  comment text check (char_length(comment) <= 100),
  external_id text,         -- TMDB id, ISBN, iTunes id
  position int not null default 0,
  created_at timestamptz default now()
);
create index on items (user_id, category, position);
```

### 보안 (RLS)
- `profiles`, `items`: **읽기는 누구나**, 쓰기·수정·삭제는 **본인(`auth.uid()`)만**
- 외부 API 키는 서버(Route Handler)에서만 사용, 클라이언트에 노출 금지

### 폴더 구조
```
src/
  app/
    page.tsx                 # 랜딩
    onboarding/page.tsx
    me/page.tsx
    u/[username]/page.tsx    # /@username 으로 rewrite (아래 참고)
    u/[username]/opengraph-image.tsx
    api/search/[category]/route.ts
    auth/callback/route.ts
  components/                # ItemCard, ItemGrid, SearchDialog, CategoryTabs ...
  lib/
    supabase/{client,server}.ts
    search/{tmdb,kakao,itunes}.ts
  types/
supabase/migrations/         # SQL 스키마
```
> Next.js 폴더명에 `@`는 쓸 수 없어서 실제 경로는 `/u/[username]`이고, `next.config`의 rewrite로 `/@username` → `/u/username`을 연결합니다.

---

## 3. 단계별 진행

### Phase 0. 준비 — 계정·키 발급 *(사용자 작업)*
- [ ] Supabase 프로젝트 생성 → `URL`, `anon key` 확보
- [ ] 카카오 디벨로퍼스 앱 생성 → 로그인용 REST 키 + 책 검색용 키
- [ ] 구글 OAuth 클라이언트 (선택)
- [ ] TMDB API 키 발급
- [ ] GitHub 저장소, Vercel 계정
- iTunes Search는 키 필요 없음

### Phase 1. 프로젝트 세팅 ✅
- [x] `create-next-app` (TS, Tailwind, App Router, src/)
- [x] git init, `.env.local` / `.env.example` 작성
- [x] Supabase 클라이언트(@supabase/ssr) 연결 — 세션 갱신은 `src/proxy.ts` (Next 16에서 middleware → proxy로 이름 변경)
- [x] 기본 레이아웃·폰트

### Phase 2. DB + 로그인 ✅
- [x] 마이그레이션 SQL 작성 (`supabase/migrations/0001_init.sql`)
- [x] SQL Editor에서 적용
- [x] 구글 로그인, 콜백, 로그아웃 (코드)
- [x] Google Cloud·Supabase 콘솔 설정
- [x] 첫 로그인 시 `/onboarding`에서 username 설정 (중복 체크)
- [x] `/me`, `/onboarding` 비로그인 접근 차단 (proxy)

### Phase 3. 내 취향 편집 `/me`
- [x] 영화/책/음악 섹션 (한 화면에 세로로)
- [x] 아이템 직접 입력 추가·수정 (제목, 부제, 이미지 URL, 코멘트)
- [x] 삭제, 순서 변경 (앞/뒤 버튼 — 드래그는 추후)
- [x] 프로필 이름·한 줄 소개 수정
- [x] 카테고리당 12개 제한 (서버 + DB 트리거 `0002_item_limit.sql`)
- [ ] `0002_item_limit.sql` SQL Editor에서 적용 *(사용자 작업)*

### Phase 4. 공개 프로필 `/@username` ✅
- [x] 서버 렌더링으로 카테고리별 그리드 (빈 카테고리는 숨김)
- [x] 링크 복사 버튼, `/me` ↔ 공개 페이지 이동 (본인일 때만 "편집하기")
- [x] 없는 username → "없는 페이지예요" 화면
- [x] `generateMetadata` + OG 이미지 (대표 이미지 4장 + "OOO의 취향", 한글 폰트 서브셋)
- 참고: OG 이미지는 webp를 못 그려서 해당 칸은 제목으로 대체됨 → TMDB(jpg) 도입 시 해소

### Phase 5. 이미지 넣기 (링크 + 직접 업로드)
> 검색 API(TMDB 등)는 기획을 더 구체화한 뒤 진행. 당분간 외부 API 없이 운영.
- [x] 이미지 주소 붙여넣기 (구글 이미지 링크 자동 변환)
- [x] 사진 직접 올리기 → Supabase Storage `item-images/{user_id}/` (`0003_item_images_storage.sql`)
- [x] 브라우저에서 JPEG·최대 1200px로 줄여서 업로드 (공유 카드에서도 보이도록)
- [x] 이미지 교체·아이템 삭제·저장 안 하고 닫기 시 안 쓰는 파일 자동 정리
- [ ] `0003_item_images_storage.sql` SQL Editor에서 적용 *(사용자 작업)*
- 보류: 검색 자동완성 (TMDB / 책 / iTunes) — 기획 후 재개

### Phase 6. 마무리·배포
- [ ] 모바일 실기기 점검 (휴대폰에서 추가·사진 업로드·공개 페이지)
- [x] 빈 상태 화면 (`/me` "첫 영화 담기", 공개 페이지 "아직 담은 취향이 없어요")
- [x] Vercel 배포 → https://habitus-new.vercel.app (Supabase 연동, OAuth 리다이렉트 등록)
- [ ] 카톡·인스타 DM에서 링크 미리보기 확인
- [ ] Google OAuth 앱 게시 (테스트 모드 해제 → 누구나 가입 가능)
- [ ] 지인 5명에게 써보게 하고 피드백

---

## 4. 결정이 필요한 것들 (진행하며 확정)
- ~~카테고리별 최대 아이템 수~~ → **12개**
- ~~로그인 수단~~ → **구글만으로 시작** (카카오는 추후 Supabase provider 추가)
- 도메인 이름
- 이미지: 외부 URL 그대로 사용 vs Storage 업로드 지원 (MVP는 URL만 제안)

## 5. 리스크
| 리스크 | 대응 |
|---|---|
| 외부 API 이미지 URL이 깨짐 | 이미지 실패 시 제목 기반 플레이스홀더 표시 |
| 카카오 로그인 심사·설정 지연 | 개발 중에는 구글/이메일 로그인으로 먼저 진행 |
| username 선점·부적절한 이름 | 정규식 제한 + 예약어 목록(admin, me, api 등) |
