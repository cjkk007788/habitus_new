# Habitus

> 나를 만든 영화, 책, 음악을 한 페이지에 모아 링크 하나로 공유하는 웹 서비스

**🔗 Live:** https://habitus-new.vercel.app

<!-- 스크린샷: docs/images/ 에 추가 후 아래 주석 해제
| 편집 페이지 `/me` | 공개 페이지 `/@username` | 공유 카드 |
|---|---|---|
| ![](docs/images/me.png) | ![](docs/images/public.png) | ![](docs/images/og.png) |
-->

---

## 왜 만들었나

취향은 왓챠, 밀리의서재, 스포티파이처럼 여러 앱에 흩어져 기록됩니다. 그런데 "나는 이런 걸 좋아하는 사람이야"를 **한 번에 보여줄 곳**은 없습니다.

Habitus는 이 문제를 가장 작게 푸는 데서 출발했습니다.

- 카테고리는 **영화, 책, 음악** 세 가지
- 카테고리마다 **최대 12개**만 담습니다. 무한한 기록장이 아니라 *큐레이션*이 되도록 했습니다.
- 결과물은 **로그인 없이 열리는 공개 페이지 하나**이고, 카톡에 링크를 붙이면 미리보기 카드가 뜹니다.

이름은 부르디외의 *아비투스(habitus)*에서 가져왔습니다. 취향은 그 사람이 살아온 방식이 몸에 밴 결과라는 개념입니다.

## 주요 기능

| 기능 | 설명 |
|---|---|
| **구글 로그인** | Supabase Auth (OAuth + PKCE), 첫 로그인 시 아이디(`@username`) 설정 |
| **취향 편집** `/me` | 아이템 추가·수정·삭제, 순서 변경, 이름·한 줄 소개 수정. 변경 즉시 저장 |
| **이미지** | 이미지 링크 붙여넣기 또는 사진 업로드. 업로드 전 브라우저에서 JPEG·1200px로 압축 |
| **공개 페이지** `/@username` | 로그인 없이 열람, 링크 복사, 본인이 볼 때만 "편집하기" 표시 |
| **공유 카드** | 링크 공유 시 이름, 소개, 대표 이미지 4장으로 OG 이미지 동적 생성 (한글 폰트 포함) |

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| Framework | **Next.js 16** (App Router, Cache Components / PPR, Server Actions, `proxy.ts`) |
| Language / UI | TypeScript, React 19, Tailwind CSS 4 |
| Backend | **Supabase** (Postgres, Auth, Storage, Row Level Security) |
| OG 이미지 | `next/og` (Satori) + Google Fonts 서브셋 |
| 배포 | Vercel (GitHub push 시 자동 배포) |

별도 API 서버 없이 **Next.js 서버 액션과 Supabase RLS**만으로 백엔드를 구성했습니다. 권한 검사는 DB 레벨에서 강제합니다.

## 아키텍처 한눈에 보기

```mermaid
flowchart LR
  B[Browser] -->|요청| P[proxy.ts<br/>세션 갱신·보호 경로]
  P --> RSC[Server Components<br/>페이지 렌더링]
  B -->|폼 제출| SA[Server Actions<br/>추가·수정·삭제]
  B -->|사진 업로드| ST[(Supabase Storage)]
  RSC --> DB[(Supabase Postgres<br/>RLS)]
  SA --> DB
  K[카카오톡 등] -->|미리보기 요청| OG[opengraph-image<br/>동적 PNG]
  OG --> DB
```

자세한 내용은 아래 문서를 참고하세요.

## 문서

| 문서 | 내용 |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 폴더 구조, 라우팅, 인증 흐름, 렌더링 방식, 주요 설계 결정 |
| [docs/DATABASE.md](docs/DATABASE.md) | ERD, 테이블·제약조건, RLS 정책, Storage, 마이그레이션 |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | 로컬 개발 환경 세팅, 코드 컨벤션, 배포, 트러블슈팅 |
| [docs/PLAN.md](docs/PLAN.md) | MVP 기획과 단계별 진행 기록 |

## 빠른 시작

```bash
git clone https://github.com/cjkk007788/habitus_new.git
cd habitus_new
npm install
cp .env.example .env.local   # Supabase URL, 키 입력
npm run dev                  # http://localhost:3000
```

Supabase 프로젝트 생성, 마이그레이션, 구글 로그인 설정까지 포함한 전체 과정은 [DEVELOPMENT.md](docs/DEVELOPMENT.md)에 있습니다.

## 로드맵

- [ ] 작품 검색 자동완성 (TMDB / 도서 / iTunes) — 기획 구체화 중
- [ ] 카카오 로그인
- [ ] 다른 사람의 아이템을 내 페이지에 "담기"
- [ ] 드래그 앤 드롭 정렬
- [ ] 커스텀 도메인
