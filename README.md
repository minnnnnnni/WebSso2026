# WebSso

WebSso는 매일 하나의 글감에서 나온 짧은 창작과 일상 기록을 읽고, 내 이야기를 보태는 플랫폼입니다. 같은 첫 문장이나 키워드에서 서로 다른 이야기를 발견하고, 원작자가 허용한 장면에는 나만의 다음 이야기를 붙일 수 있습니다.

**개발 상태** · 오늘의 글감, 로그인 후 보관함, 글 상세, 릴레이 초안, 비공개 초안 자동 저장·미리보기, 화자 전환 편집기, 공개 게시, 좋아요, 인기 웹쏘, 회원가입, 로그인·로그아웃과 마이페이지를 구현했습니다. 신고·운영은 공개 버전에서 구현할 기능입니다.

## 첫 공개 버전

- **오늘의 글감과 보관함** · 운영자가 미리 검수한 대사, 첫 문장, 키워드 중 하루에 하나를 모두에게 보여줍니다. 로그인하면 지난 글감과 참여작을 읽고 참여할 수 있습니다.
- **이 글감으로 쓰기** · 버튼 하나로 글을 시작합니다. 대사 한 줄부터 3,000자짜리 장면까지 쓸 수 있고, 공개할 때 `창작` 또는 `오늘의 기록` 태그를 선택할 수 있습니다. 초안은 브라우저에 비공개로 자동 저장됩니다. 로그인한 작성자가 `저장하기`를 누르면 글이 피드에 올라가고 게시물 상세로 이동합니다.
- **같은 글감의 다른 글** · 오늘의 참여작은 로그인 없이 읽을 수 있습니다. 글감별 피드는 최신순으로 열리고, 전체 글을 보거나 태그로 필터링하고, 좋아요순으로 볼 수 있습니다.
- **인기 웹쏘** · 누구나 최근 7일 동안 받은 좋아요 순으로 공개 게시물 24편까지 보고 해당 글의 상세를 열 수 있습니다. 좋아요는 로그인한 계정당 글 하나에 한 번 남길 수 있습니다.
- **마이페이지** · 내 계정으로 게시한 글과 좋아요한 글을 각각 모아볼 수 있습니다.
- **릴레이 소설** · 작성자가 `창작` 태그를 붙이고 이어 쓰기를 허용한 글에 여러 사람이 각자의 다음 장면을 붙일 수 있습니다.
- **신고와 운영** · 회원이 글을 신고하면 혐오 표현, 괴롭힘, 개인정보 노출 등에서 사유를 선택할 수 있습니다. 운영자는 글의 문맥과 운영 기준에 따라 분류와 조치를 판단합니다.

글쓰기 화면에서 등장인물을 등록할 수 있습니다. `Enter`는 새 블록, `Shift+Enter`는 블록 안 줄바꿈, 빈 블록의 `Tab`·`Shift+Tab`은 화자 전환, `Esc`는 편집 영역 밖으로 이동합니다. 화자 정보는 이 브라우저에서 초안과 함께 복원되며, 독자용 미리보기는 본문과 문단 간격을 보여줍니다.

## 로컬 실행

```sh
npm ci
npm run dev
```

`npm run build`는 타입을 검사하고 `dist/`에 정적 파일을 생성합니다. `npm run preview`로 빌드 결과를 로컬에서 확인할 수 있습니다.

로컬에서 회원 기능을 사용하려면 `npx wrangler d1 migrations apply websso --local`로 데이터베이스를 준비합니다. Worker용 `.dev.vars`에 `API_PROXY_SECRET`, `AUTH_PEPPER`, `LOCAL_AUTH=1`을 설정하고 `npx wrangler dev`를 실행합니다. Vite용 `.env.local`에 `WEBSSO_WORKER_URL=http://127.0.0.1:8787`과 같은 `API_PROXY_SECRET` 값을 설정한 뒤 `npm run dev`를 실행합니다. 두 비밀 값은 서로 다른 충분히 긴 난수로 생성합니다. Worker 없이 Vite만 실행하면 오늘의 샘플 글감을 볼 수 있습니다.

### 데모 글감과 날짜별 배정 확인

로컬 데모의 글감 6개와 글감별 예시 글 4편은 [cloudflare/demo-data.sql](cloudflare/demo-data.sql)에 있습니다. Wrangler 로컬 DB에 아래 명령을 한 번 실행하면 이미 배정된 글감에도 예시가 들어갑니다. 이후 매일 홈에서 새 글감이 배정되면 그 날짜에 예시 4편이 함께 등록됩니다.

로컬 데모의 인기 웹쏘는 예시용 날짜와 좋아요를 사용해 24편을 미리 보여줍니다. 실제 글감 배정은 날짜별로 진행됩니다.

```sh
npx wrangler d1 execute websso --local --file cloudflare/demo-data.sql
```

DB에서 `prompts`는 글감 후보와 승인 여부를, `demo_post_templates`는 로컬 데모 글감을 위한 예시를, `prompt_assignments`는 한국시간 날짜별 배정을 보관합니다. 홈에서는 오늘의 배정 글감, 로그인한 보관함에서는 이전에 배정된 글감을 확인할 수 있습니다. 아래 쿼리로 배정 전 후보와 배정 날짜를 함께 확인할 수 있습니다.

```sql
SELECT p.kind, p.text, p.approved, a.date
FROM prompts AS p
LEFT JOIN prompt_assignments AS a ON a.prompt_id = p.id
ORDER BY a.date DESC, p.id;
```

## Vercel과 Cloudflare 설정

**Cloudflare Worker와 D1** · Wrangler로 D1 데이터베이스 `websso`를 생성하고 생성된 ID를 `wrangler.jsonc`의 `database_id`에 넣습니다. 마이그레이션을 적용한 뒤 Worker를 배포합니다. D1의 `prompts`에 검수한 글감을 `approved = 1`로 등록하면 조회 시 한국시간 기준으로 하루에 한 번 배정합니다.

```sh
npx wrangler d1 create websso
npx wrangler d1 migrations apply websso --remote
npx wrangler secret put API_PROXY_SECRET
npx wrangler secret put AUTH_PEPPER
npx wrangler deploy
```

**Vercel** · GitHub 저장소를 가져오고 Vite 빌드를 사용합니다. 빌드 명령은 `npm run build`, 출력 디렉터리는 `dist`입니다. 서버 환경 변수 `WEBSSO_WORKER_URL`에 Worker 주소를, `API_PROXY_SECRET`에 Worker와 동일한 비밀 값을 설정합니다. 브라우저는 Vercel과 같은 출처에서 API를 호출하고 로그인 상태는 세션 쿠키로 유지합니다.

## 프로젝트 문서

- [제품 요구사항](PRD.md) · 첫 버전의 범위와 기능별 수용 기준
- [디자인 시스템](DESIGN.md) · 화면 구성, 대사 표시, 편집기 스타일
- [서비스 기획서](waterfall/00-기획/서비스기획서.md) · 사용자 여정, MVP 범위, 파일럿 검증 지표
- [비즈니스 정책서](waterfall/00-기획/비즈니스정책서.md) · 글감 배정, 공개 게시, 릴레이와 신고 규칙
