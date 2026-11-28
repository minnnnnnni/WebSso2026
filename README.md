# WebSso

**같은 글감, 다른 이야기**

WebSso는 매일 무작위로 공개되는 하나의 글감으로 이야기를 쓰고, 다른 사람의 글을 읽거나 이어 쓰는 창작 커뮤니티입니다. 소설부터 일상 기록까지, 같은 글감으로 나만의 이야기를 써볼 수 있습니다.

[서비스 바로가기](https://web-sso2026.vercel.app/) · [데모 로그인](https://web-sso2026.vercel.app/login) · [인기 웹쏘](https://web-sso2026.vercel.app/popular)

로그인 화면에서 **데모로 로그인**을 누르면 아이디와 비밀번호를 입력하지 않고 글쓰기, 글감 보관함, 마이페이지를 체험할 수 있습니다.

## 기획 배경

글을 써보고 싶어도 첫 문장을 정하는 데서 막히기 쉽습니다. WebSso는 매일 같은 출발점을 주고, 한 문장이나 짧은 장면부터 부담 없이 써볼 수 있도록 기획했습니다. 같은 글감을 받은 사람들이 얼마나 다른 이야기를 만드는지 읽는 재미도 함께 담았습니다.

글감은 대사 한 줄, 첫 문장, 키워드, 인물 관계나 상황 등으로 구성합니다. 글감에 붙은 질문을 따라 하루를 돌아볼 수도 있고, 전혀 다른 장면을 상상해도 좋습니다. 운영자가 미리 검수해 저장한 후보에서 한국시간 기준 하루에 하나를 배정합니다.

## 주요 기능

| 기능 | 이용 방식 |
| --- | --- |
| 오늘의 글감 | 로그인 없이 오늘의 글감과 참여작을 읽습니다. 참여작은 최신순이나 좋아요순으로 정렬하고, 태그별로 볼 수 있습니다. |
| 글쓰기 | 글감 화면에서 바로 쓰고, 본문 3,000자까지 게시합니다. 새 글을 게시하거나 수정할 때 `창작` 또는 `오늘의 기록` 태그를 선택합니다. |
| 대사 편집과 미리보기 | 등장인물을 등록해 본문과 대사를 구분합니다. 초안은 같은 브라우저에서 자동 저장되고, 원고는 미리보기로 확인할 수 있습니다. |
| 이어 쓰기 | 이어 쓰기가 허용된 원작에 다음 장면을 붙입니다. 데모에서는 허용된 예시 글로 체험할 수 있습니다. |
| 인기 웹쏘 | 최근 7일 동안 받은 좋아요를 기준으로 공개 글을 최대 24편까지 모아봅니다. 데모에는 예시 글과 예시 좋아요가 함께 표시됩니다. |
| 글감 보관함과 마이페이지 | 로그인하면 지난 글감에 참여하고, 내가 쓴 글과 좋아요한 글을 모아볼 수 있습니다. 내가 게시한 글은 상세 화면에서 수정하거나 삭제할 수 있습니다. |

작성한 글은 글감 ID에 자동으로 연결됩니다. 같은 글감에 참여한 글끼리 묶이므로 글감별 피드와 글 상세에서 다른 참여작을 이어서 읽을 수 있습니다.

### 편집기 단축키

| 키 | 동작 |
| --- | --- |
| `Enter` | 새 블록을 추가합니다. 한글 조합 중에는 입력 중인 글자만 확정합니다. |
| `Shift+Enter` | 현재 블록 안에서 줄을 바꿉니다. |
| `Tab` / `Shift+Tab` | 빈 블록에서 본문과 등록된 화자를 순서대로 또는 역순으로 전환합니다. |
| `Esc` | 편집 영역에서 나옵니다. |

## 기술 스택과 아키텍처

- **프론트엔드** · React 19, TypeScript, Vite, CSS
- **API 및 운영 데이터** · Vercel Functions, Cloudflare Workers, Cloudflare D1(SQLite)
- **로컬 초안** · 브라우저 IndexedDB
- **배포** · GitHub의 `main` 브랜치를 Vercel에 연결하고, Worker는 Wrangler로 배포합니다.

```mermaid
flowchart LR
    Browser["브라우저 · React"]
    Drafts["IndexedDB · 비공개 초안"]
    Vercel["Vercel · 정적 화면과 API 프록시"]
    Worker["Cloudflare Worker · 인증과 게시글 API"]
    D1["Cloudflare D1 · 글감·게시글·좋아요·세션"]

    Browser <-->|"초안 읽기·쓰기"| Drafts
    Browser -->|"화면과 같은 출처의 /api/v1 요청"| Vercel
    Vercel -->|"서버 간 인증으로 API 전달"| Worker
    Worker <-->|"쿼리와 데이터 저장"| D1
```

날짜별 글감 배정은 `prompt_assignments`에 저장합니다. 게시글은 `posts.prompt_id`로 글감을, `posts.parent_id`로 이어 쓴 원작을 참조합니다. Worker가 게시 권한과 작성자 소유권을 확인하고, 로그인 세션은 HttpOnly 쿠키로 유지합니다.

## 로컬 실행

**준비물** · Node.js 22.12 이상, npm

```sh
npm ci
npm run dev
```

터미널에 표시된 로컬 주소에서 샘플 글감과 편집기를 확인할 수 있습니다. 회원가입, 게시, 좋아요까지 테스트하려면 로컬 Worker와 D1을 함께 실행합니다.

### Worker와 데이터베이스 실행

1. 아래 명령으로 로컬 D1에 스키마와 [예시 데이터](cloudflare/demo-data.sql)를 적용합니다.

   ```sh
   npx wrangler@4.168.0 d1 migrations apply websso --local
   npx wrangler@4.168.0 d1 execute websso --local --file cloudflare/demo-data.sql
   ```

2. 프로젝트 루트에 아래 파일 두 개를 만듭니다. 두 파일의 `API_PROXY_SECRET`은 같은 값으로 설정하고, `AUTH_PEPPER`에는 별도의 난수를 사용합니다.

   **`.dev.vars`**

   ```dotenv
   API_PROXY_SECRET=replace-with-a-random-value
   AUTH_PEPPER=replace-with-another-random-value
   LOCAL_AUTH=1
   ```

   **`.env.local`**

   ```dotenv
   WEBSSO_WORKER_URL=http://127.0.0.1:8787
   API_PROXY_SECRET=replace-with-a-random-value
   ```

3. 터미널 두 개에서 각각 실행합니다. 먼저 Worker를 실행한 뒤 Vite를 시작합니다.

   ```sh
   npx wrangler@4.168.0 dev
   ```

   ```sh
   npm run dev
   ```

### 빌드 및 테스트

```sh
npm run build
node --test test/*.test.mjs
```

빌드 결과는 `dist/`에 생성됩니다. 테스트는 게시글과 글감 연결, 작성자 전용 수정·삭제, 태그 필수 검증, 데모 로그인 및 Vercel 프록시 응답을 확인합니다.

## 새 환경에 배포하기

1. Cloudflare에서 D1 데이터베이스를 생성하고 `wrangler.jsonc`에 데이터베이스 ID를 설정합니다. 새 데이터베이스에 `npx wrangler@4.168.0 d1 migrations apply websso --remote`로 마이그레이션을 적용합니다.
2. `npx wrangler@4.168.0 deploy`로 Worker를 배포하고, `npx wrangler@4.168.0 secret put`으로 `API_PROXY_SECRET`과 `AUTH_PEPPER`를 각각 등록합니다. 승인한 글감 후보는 D1의 `prompts`에 등록합니다.
3. Vercel에서 저장소를 가져옵니다. 프레임워크는 Vite, 빌드 명령은 `npm run build`, 출력 디렉터리는 `dist`를 사용합니다. 서버 환경 변수 `WEBSSO_WORKER_URL`에 배포한 Worker 주소를, `API_PROXY_SECRET`에 Worker와 동일한 값을 설정합니다.
4. 데모 로그인을 제공하려면 해당 환경에서 `demo` 계정을 만들고, 계정의 비밀번호를 Worker의 `DEMO_LOGIN_PASSWORD` 비밀 변수에 저장합니다.

## 프로젝트 구조

| 경로 | 역할 |
| --- | --- |
| [`src/`](src/) | 화면과 편집기, 브라우저 초안 저장, API 클라이언트 |
| [`api/`](api/) | Vercel에서 Worker로 요청을 전달하는 프록시 |
| [`cloudflare/`](cloudflare/) | Worker API, D1 마이그레이션, 예시 데이터 |
| [`test/`](test/) | Worker와 API 프록시 테스트 |
| [`waterfall/`](waterfall/) | 기획, 요구사항, 설계, 구현, 테스트, 배포 문서 |

## 구현 예정

회원이 직접 이어 쓰기 허용 여부를 바꾸는 설정, 게시글 신고, 운영자 검토 화면은 후속 개발 범위입니다.

## 기획 및 설계 문서

- [제품 요구사항](PRD.md)
- [디자인 시스템](DESIGN.md)
- [서비스 기획서](waterfall/00-기획/서비스기획서.md)
- [비즈니스 정책서](waterfall/00-기획/비즈니스정책서.md)
