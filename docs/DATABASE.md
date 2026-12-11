# Database

Supabase(Postgres) 스키마, 보안 정책, 스토리지 구조입니다. 실제 SQL은 [`supabase/migrations/`](../supabase/migrations/)에 있습니다.

---

## ERD

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : "1:1 (가입 후 온보딩에서 생성)"
  PROFILES ||--o{ ITEMS : "1:N (카테고리당 최대 12개)"
  PROFILES ||--o{ STORAGE_OBJECTS : "item-images/{user_id}/"

  AUTH_USERS {
    uuid id PK "Supabase Auth가 관리"
    text email
  }
  PROFILES {
    uuid id PK, FK "auth.users.id"
    text username UK "^[a-z0-9_]{3,20}$"
    text display_name "≤ 30자"
    text bio "≤ 80자"
    timestamptz created_at
  }
  ITEMS {
    uuid id PK
    uuid user_id FK "profiles.id"
    item_category category "movie | book | music"
    text title "1~200자"
    text subtitle "감독/저자/아티스트, ≤ 200자"
    text image_url "https:// 만"
    text comment "≤ 100자"
    text external_id "추후 검색 API용"
    int position "카테고리 내 순서"
    timestamptz created_at
  }
  STORAGE_OBJECTS {
    text bucket_id "item-images"
    text name "{user_id}/{uuid}.jpg"
  }
```

---

## 테이블

### `profiles`

사용자 공개 프로필입니다. `auth.users`와 1:1이고, **가입 직후가 아니라 온보딩에서 아이디를 정할 때** 생성됩니다. 아이디가 필수라서 트리거로 자동 생성하지 않았습니다.

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| `id` | uuid | PK, FK → `auth.users(id)` ON DELETE CASCADE | 사용자 ID |
| `username` | text | UNIQUE, NOT NULL, `^[a-z0-9_]{3,20}$` | 공개 주소 `/@username` |
| `display_name` | text | ≤ 30자 | 페이지에 보이는 이름 |
| `bio` | text | ≤ 80자 | 한 줄 소개 |
| `created_at` | timestamptz | default now() | |

> 예약어(`admin`, `me`, `api`, `auth`, `u` 등)는 앱 코드(`src/lib/username.ts`)에서 막습니다.

### `items`

사용자가 담은 영화, 책, 음악입니다.

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| `id` | uuid | PK, default `gen_random_uuid()` | |
| `user_id` | uuid | FK → `profiles(id)` ON DELETE CASCADE | 소유자 |
| `category` | `item_category` enum | `'movie' \| 'book' \| 'music'` | |
| `title` | text | NOT NULL, 1~200자 | 제목 |
| `subtitle` | text | ≤ 200자 | 감독, 저자, 아티스트 |
| `image_url` | text | `^https://` | 외부 링크 또는 Storage 공개 URL |
| `comment` | text | ≤ 100자 | 한 줄 코멘트 |
| `external_id` | text | | 추후 검색 API 연동용 (TMDB id, ISBN 등) |
| `position` | int | default 0 | 카테고리 안에서의 순서 (오름차순) |
| `created_at` | timestamptz | default now() | 같은 position이면 보조 정렬 |

**인덱스:** `(user_id, category, position)`. 페이지에서 "이 사용자의 카테고리별 목록을 순서대로" 읽는 쿼리에 맞춘 인덱스입니다.

### 트리거: 카테고리당 12개 제한

`enforce_item_limit()`이 `items`에 INSERT하거나 `category`, `user_id`를 UPDATE하기 **전에** 같은 사용자·카테고리의 개수를 세서, 12개 이상이면 `check_violation`(SQLSTATE `23514`) 에러를 냅니다.

- 앱에서도 먼저 확인하지만, publishable 키로 API를 직접 호출하는 경우까지 막기 위해 DB에서도 강제합니다.
- 함수에 `set search_path = ''`를 지정해 search_path 하이재킹을 방지했습니다.
- 제한을 바꾸려면 `src/lib/categories.ts`의 `MAX_ITEMS_PER_CATEGORY`와 트리거 숫자를 **같이** 바꿔야 합니다.

---

## RLS 정책

모든 테이블에 Row Level Security가 켜져 있습니다. 원칙은 **"읽기는 누구나, 쓰기는 본인만"**입니다. 공개 프로필이 서비스의 핵심이라 읽기를 열어뒀습니다.

| 테이블 | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | 누구나 | 본인 (`auth.uid() = id`) | 본인 | ✗ (계정 삭제 시 cascade) |
| `items` | 누구나 | 본인 (`auth.uid() = user_id`) | 본인 | 본인 |

- 정책 안에서는 `auth.uid()` 대신 `(select auth.uid())`를 씁니다. 행마다 함수를 다시 호출하지 않고 한 번만 평가되어 성능에 유리합니다(Supabase 권장 방식).
- UPDATE에는 `using`과 `with check`를 둘 다 지정해서, 다른 사람의 행으로 소유자를 바꾸는 것도 막습니다.

---

## Storage

| 항목 | 값 |
|---|---|
| 버킷 | `item-images` (public) |
| 경로 | `{user_id}/{uuid}.jpg` |
| 최대 크기 | 5MB (클라이언트에서 압축 후 보통 수백 KB) |
| 허용 형식 | jpeg, png, webp, gif (앱은 항상 jpeg로 올림) |
| 캐시 | `cache-control: 31536000` (파일명이 UUID라 내용이 바뀌지 않음) |

**정책** (`storage.objects`):

| 동작 | 조건 |
|---|---|
| 열람 (공개 URL) | 누구나. public 버킷이라 정책 없이 가능 |
| INSERT | 로그인 + 첫 폴더가 본인 ID `(storage.foldername(name))[1] = auth.uid()` |
| SELECT | 본인 폴더만. 삭제(`remove`)할 때 필요 |
| DELETE | 본인 폴더만 |

`items.image_url`이 Storage 주소인지는 `src/lib/storage.ts`의 `storagePathFromUrl()`로 판별합니다. 공개 URL의 prefix를 비교하는 방식입니다.

---

## 마이그레이션

| 파일 | 내용 |
|---|---|
| `0001_init.sql` | `profiles`, `items`, `item_category` enum, 인덱스, RLS 정책 |
| `0002_item_limit.sql` | 카테고리당 12개 제한 트리거 |
| `0003_item_images_storage.sql` | `item-images` 버킷 + Storage 정책 |

### 적용 방법

지금은 Supabase CLI 없이 **대시보드 SQL Editor에서 번호 순서대로 실행**합니다.

1. Supabase 대시보드 → **SQL Editor → New query**
2. 파일 내용을 붙여넣고 **Run**
3. 다음 번호 파일로 반복

### 새 마이그레이션을 추가할 때

- 파일명은 `000N_설명.sql` 형식으로, **이미 적용된 파일은 수정하지 않고** 새 파일을 추가합니다.
- 테이블을 추가하면 **RLS 활성화와 정책을 같은 파일에** 포함합니다.
- 컬럼을 바꾸면 `src/types/database.ts`의 타입도 같이 수정합니다.
- 운영 DB에 적용한 뒤 PR이나 커밋 메시지에 "적용 완료"를 남겨두면 팀원 간 혼선을 줄일 수 있습니다.

> 팀 규모가 커지면 Supabase CLI(`supabase db push`)와 `supabase gen types`로 마이그레이션 적용과 타입 생성을 자동화하는 것을 권장합니다.
