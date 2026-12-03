# 역검 무제한 연습하기

한국 AI 역량검사(역검) 전략게임을 브라우저에서 그대로 연습할 수 있는 비공식 연습 사이트.

- **신역검(ACCA) 9종 전부**: 가위바위보 · 도형 회전하기 · 약속 정하기 · 길 만들기 · 마법약 만들기 · 숫자 누르기 · 고양이 술래잡기 · 도형 순서 기억하기 · 개수 비교하기
- **구버전(구 AI면접·구역검) 6종**: 풍선 불기(BART) · 카드 뒤집기 · 색-단어 일치(스트룹) · 글자-숫자 분류 · 공 무게 비교 · 공 옮기기(하노이)
- 게임마다 **시작 전 공략 가이드**가 먼저 나온다 (확률적 사고 기반 전략 포함)
- **DB 없음** — 기록(최고 점수·히스토리)은 `localStorage` 에만 저장
- 디자인: Cal.com 스타일 시스템 (흰 캔버스 + #111 CTA + #f5f5f5 카드 + 다크 푸터, Pretendard)

## 게임 선정 근거 (시장 점유율 기준)

한국 게임형 채용검사 시장은 마이다스인 잡다(JOBDA) AI역량검사가 사실상 독점
(1,200개+ 기업 도입, 2025). 따라서 잡다 신역검 전략게임 9종을 전부 재현하고,
일부 기업이 아직 쓸 수 있는 구역검 게임 중 룰이 확실히 확인된 6종을 추가했다.

룰 출처: 잡다 공식 유튜브 공략 시리즈("전략게임 꿀팁대방출.zip") 자막·프레임 분석
+ 응시 후기 교차 검증. 문항 수·제한시간 등 세부 수치는 실제 검사와 다를 수 있다.

제외: 감정 맞히기(얼굴 사진 자산 필요), 날씨 맞히기(마법약과 동일 룰),
입 길이·블록 방향·블록 쌓기(룰 미확인).

## 개발

```bash
npm install
npm run dev    # http://localhost:3000
npm run build
npm test       # vitest (lib 단위 테스트)
```

스택: Next.js (App Router) + TypeScript + Tailwind CSS v4. 외부 런타임 의존성 없음.

## 구조

```
lib/games.ts          # 게임 메타데이터 단일 출처 (룰·공략·난이도)
lib/storage.ts        # localStorage 기록 (yga:<slug>)
components/game-shell.tsx  # 공략 가이드 → 게임 → 결과 공통 셸
components/game-ui.tsx     # HUD·라운드 안내·타이머 등 공용 게임 UI
app/games/<slug>/     # 게임별 page.tsx + game.tsx
lib/house-ad-server.ts     # 하우스 배너 서버 처리 (Request/Response)
functions/api/        # Cloudflare Pages Functions (/api/house-ad·/api/ad-event)
```

새 게임 추가: `lib/games.ts` 에 메타데이터 추가 → `app/games/<slug>/` 에
`page.tsx`(GameShell 래핑) + `game.tsx`(클라이언트 게임, `useGameShell().finish()` 호출) 작성.

## 배포 (Cloudflare Pages)

2026-11 Vercel 차단(402) 뒤 Cloudflare Pages 로 옮겼다 (결정 D-239: 정적은 Pages, 서버가 필요하면 hp-server).
정적 export(`output: "export"` → `out/`) + Pages Functions(`functions/api/*`) 구성이라 서버가 따로 없다
— `/api/*` 두 개는 요청 중계뿐이라 hp-server 까지 갈 필요가 없다. 2026-12-03 첫 배포·도메인 연결.

캐슬 PC 에서는 `wrangler login` 대신 토큰으로 돌린다 (D-241, 토큰은 `~/.secrets/cloudflare.env`):

```bash
npm run build
python C:/GIT/castle/scripts/cf-wrangler.py pages deploy --branch main   # 프로덕션 배포 (wrangler.toml 의 out/ + functions/)
```

토큰이 환경변수에 있으면 npm 스크립트로도 된다:

```bash
npm run preview   # 빌드 후 wrangler pages dev — 정적 + /api/* 를 로컬에서 함께 확인
npm run deploy    # 빌드 후 wrangler pages deploy --branch main (프로덕션)
```

- Pages 프로젝트: `ai-competency-games` (`wrangler.toml`), 프로덕션 브랜치 `main`, 기본 주소 `ai-competency-games.pages.dev`
- 도메인: `www.ai-interview-games.com`·`ai-interview-games.com` 을 프로젝트 Custom domains 에 붙였고,
  클라우드플레어 DNS(존 `ai-interview-games.com`)에 둘 다 `CNAME → ai-competency-games.pages.dev` (프록시 켬, 루트는 CNAME 평탄화).
  DNS 는 `python C:/GIT/castle/scripts/cf-dns.py list|upsert ai-interview-games.com ...` 로 본다·바꾼다
- 인증: `CLOUDFLARE_API_TOKEN`(Account › Cloudflare Pages: Edit) + `CLOUDFLARE_ACCOUNT_ID` 환경변수, 또는 `wrangler login`
- 저장소의 wrangler 는 4.45.0 고정 — 그 뒤 버전은 Node 22.12+ 가 필요하다 (`cf-wrangler.py` 는 포터블 Node 24 로 최신 wrangler 를 쓴다)
- `npm run dev`(next dev)에는 `/api/*` 가 없다 — 배너는 안 뜨고 나머지는 정상. 배너까지 보려면 `npm run preview`

처음 한 번만 (프로젝트 생성은 끝났다 — 새 계정으로 옮길 때만):

```bash
npx wrangler pages project create ai-competency-games --production-branch main
npx wrangler pages secret put PLATFORM_URL --project-name ai-competency-games
npx wrangler pages secret put PLATFORM_KEY --project-name ai-competency-games
```

하우스 배너(결과 화면 광고)용 서버 전용 환경변수(Pages secret) — 비어 있으면 배너가 안 뜰 뿐 사이트는 정상 동작
(2026-12-03 이전 때는 값이 없어 넣지 않았다 — Pages 환경변수는 다음 배포부터 반영되니 넣은 뒤 한 번 다시 배포한다):

| 변수 | 설명 |
|---|---|
| `PLATFORM_URL` | 개인 플랫폼 API 베이스 URL (`/v1/ads/yeokgeom-result`, `/v1/events`) |
| `PLATFORM_KEY` | 플랫폼 서비스 키 (Bearer). 서버 전용 — `NEXT_PUBLIC_` 금지 |

서버 라우트(Pages Functions, 로직은 `lib/house-ad-server.ts`):
`GET /api/house-ad` (캠페인 목록, 엣지 캐시 5분) · `POST /api/ad-event` (노출·클릭 중계).

정적 export 라 `app/` 에서 쓸 수 없는 것: 요청을 읽는 Route Handler·Server Action·rewrites/redirects/headers·ISR.
서버 처리가 필요하면 `functions/` 에 Pages Function 으로 둔다. 헤더는 `public/_headers`.

## 면책

본 사이트는 취업 준비생의 연습을 돕는 비공식 팬메이드 프로젝트로,
마이다스인·잡다(JOBDA)와 무관하다. 상표는 각 소유자의 자산이다.
