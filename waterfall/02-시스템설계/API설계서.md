# WebSso API 설계서

| 항목 | 내용 |
| --- | --- |
| 문서 ID | API-WEBSSO-v0.1 |
| 작성일 | 2026-11-25 |
| 상태 | 설계 초안 · G2 검토 대기 |
| 기준 | [SRS](../01-요구사항분석/요구사항명세서-SRS.md) · [SAD](시스템아키텍처설계서-SAD.md) · [DB 설계](데이터베이스설계서.md) |

## 1. 공통 규격

- 기본 경로는 `/api/v1`이다. 요청·응답은 UTF-8 JSON을 사용한다. 성공은 `{data: …}`, 오류는 `{error:{code,message,details?},requestId}`로 반환한다. 204는 본문이 없다. 날짜는 한국시간 날짜 문자열 `YYYY-MM-DD`, 그 외 시각은 UTC ISO 8601이다.
- 공개 조회는 비회원도 수행한다. 세션 쿠키는 `HttpOnly`, `Secure`, `SameSite=Lax`로 발급한다. 상태 변경 요청은 서버에서 세션·소유권·역할을 검사하고 신뢰된 동일 출처를 확인한다. 공급자 로그인 시작·콜백의 세부 경로, 로그인 연동 및 계정 해지는 DEC-002 이후 확정한다. 로그인 복귀는 앱 내부 경로만 허용한다.
- 목록은 `limit` 기본 20, 최대 100과 `offset` 기본 0을 사용한다. `data`는 `{items,nextOffset}`이며 다음 결과가 없으면 `nextOffset=null`이다. 현재 조건으로 정렬한 결과가 기준이며 새 글이나 좋아요가 들어오면 다음 페이지의 순서가 바뀔 수 있다.
- 사용자 상태가 포함되거나 공개 가시성에 영향을 받는 API 응답은 `Cache-Control: no-store`를 보낸다. 공개 조회에 없는 글과 숨겨지거나 내려간 글은 동일한 404를 반환한다. 세션 없이 공개가 제한된 작업을 요청하면 401을 반환한다.

## 2. 엔드포인트

표의 경로는 기본 경로에 붙인다. 공개는 비회원과 회원 모두, 회원·운영은 각각 유효한 역할이 필요하다.

| ID | 메서드와 경로 | 권한 | 요청과 응답 | 추적 |
| --- | --- | --- | --- | --- |
| API-01 | `GET /session` | 공개 | `{viewer:null}` 또는 `{viewer:{id,displayName,role}}` | FR-003 |
| API-02 | `POST /session/logout` | 회원 | 현재 세션 폐기, 204 | FR-003 |
| API-03 | `GET /prompts/today` | 공개 | `{date,prompt}`. 승인 후보가 없으면 `prompt:null` | FR-001 |
| API-04 | `GET /prompts/archive` | 공개 | 오늘 이전의 배정 글감 목록, 날짜 내림차순 | FR-002 |
| API-05 | `GET /prompts/{date}` | 공개 | 이미 배정된 글감, 없으면 404 | FR-002 |
| API-06 | `GET /prompts/{date}/posts` | 공개 | `sort=latest/likes`, `tag=all/fiction/daily`, 선택 `excludePostId`. 게시물 요약 목록 | FR-006, FR-007 |
| API-07 | `GET /posts/{id}` | 공개 | 게시물 상세, 원작 표시와 현재 사용자 좋아요 상태 | FR-006, FR-008, FR-009 |
| API-08 | `GET /posts/{id}/relays` | 공개 | 공개 원작에 연결된 공개 후속 글 목록, 최신순 | FR-008, FR-009 |
| API-09 | `POST /posts` | 회원 | `Idempotency-Key` 헤더와 게시 입력. 최초 201, 동일 요청 재시도 200. `{postId}` | FR-004, FR-005, FR-008 |
| API-10 | `PATCH /posts/{id}` | 작성자 | `{blocks?,tag?,relayAllowed?}`. 변경 반영 후 `{postId,visibility,relayAllowed}` | FR-003, FR-005, FR-008, FR-009 |
| API-11 | `DELETE /posts/{id}` | 작성자 | 글 내리기, 204. 같은 작성자의 반복 호출도 204 | FR-003, FR-005, FR-009 |
| API-12 | `PUT /posts/{id}/like` | 회원 | 좋아요 등록, `{liked:true,likeCount}`. 중복 호출은 같은 상태 | FR-007 |
| API-13 | `DELETE /posts/{id}/like` | 회원 | 좋아요 취소, `{liked:false,likeCount}`. 반복 호출은 같은 상태 | FR-007 |
| API-14 | `POST /posts/{id}/reports` | 회원 | `{reasonCode,detail?}`, 201 `{reportId}` | FR-011 |
| API-15 | `GET /admin/prompts` | 운영 | 상태로 선별한 검수 대기·승인 글감 목록 | FR-010 |
| API-16 | `POST /admin/prompts` | 운영 | `{text,kind,tags,reflectionQuestion}`, 201 후보 ID. 초기 상태 `draft` | FR-010 |
| API-17 | `PATCH /admin/prompts/{id}` | 운영 | 미승인 후보의 내용 수정 또는 `{status:"approved"}`로 승인. 승인 후 공개에 사용될 내용 고정 | FR-001, FR-010 |
| API-18 | `GET /admin/reports` | 운영 | `status=pending/reviewed` 목록. 상세 사유와 게시물 ID 포함 | FR-011 |
| API-19 | `GET /admin/posts/{id}` | 운영 | 검토할 글 본문과 현재 상태, 신고 및 조치 내역 | FR-011 |
| API-20 | `POST /admin/posts/{id}/moderation-actions` | 운영 | `{action,reason,reportId?,decisionCode?}`, 201 `{actionId,visibility}`. 글 상태와 이력, 관련 신고 상태를 함께 변경 | FR-011 |
| API-21 | `POST /pilot/events` | 공개 | 동의 범위의 허용 이벤트, 수신 시 204 | NFR-004 |

## 3. 요청·응답 상세

**글감과 공개 조회.** 글감은 `{date,id,text,kind,tags,reflectionQuestion}`으로 표현한다. 게시 요약은 `{id,promptDate,author:{displayName},tag,excerpt,publishedAt,likeCount,viewerLiked}`를 포함한다. 상세는 요약 필드와 `blocks`, `relayAllowed`, `original`, `viewerCanManage`를 반환한다. `original`은 원작이 없는 글에서 `null`, 공개 원작이면 `{state:"available",postId,author:{displayName}}`, 원작이 숨겨졌거나 내려갔으면 `{state:"unavailable"}`이다. 원작이 보이지 않을 때는 식별자와 작성자 정보도 공개 응답에서 뺀다. 좋아요순은 같은 글감과 필터에서 좋아요 내림차순, 동률 게시 시각 오름차순, 같은 시각 ID 오름차순이다. 최신순은 게시 시각과 ID 내림차순이다.

**게시와 릴레이.** 요청은 `{promptDate,blocks,tag?,parentId?}`다. `tag` 생략·null은 태그 미선택이며 `fiction`과 `daily`만 허용한다. `blocks`는 `{kind:"paragraph",text}` 또는 P2의 `{kind:"dialogue",text,speakerName}` 배열이다. HTML을 원고 형식으로 받지 않는다. 서버가 본문을 다시 세어 공백 외 문자가 있고 3,000자 이하인 경우 공개한다. 공백과 블록 내부 줄바꿈을 포함하고 자동 블록 구분·화자 이름은 제외한다. Unicode 글자 묶음의 계산은 화면과 서버에서 같은 규칙을 사용한다.

클라이언트는 공개 시도마다 UUID 키를 생성하고, 응답이 불확실하면 같은 키와 같은 입력을 재전송한다. 서버는 문서화된 형식으로 정규화한 입력의 해시를 작성자와 키에 연결한다. 기존 성공 건은 게시물 ID만 다시 반환하고, 같은 키에 다른 입력을 보내면 409다. 새 릴레이 등록에서만 원작 자격을 다시 확인하며 자격이 사라지면 409로 안내하고 초안을 유지한다.

**게시 수정.** PATCH는 전달된 필드만 바꾼다. `tag:null`은 태그 제거다. 유효한 공개 원작에만 이어 쓰기를 켤 수 있고, `fiction` 태그가 제거되면 같은 변경에서 허용을 끈다. 동시에 부적격 태그와 `relayAllowed:true`를 보내면 422다. 운영상 숨긴 게시물의 수정은 숨김을 해제하지 않는다. 글의 작성자, 소속 글감, 원작, 최초 게시 시각은 게시 후 고정한다.

**신고와 파일럿 기록.** 신고 사유는 `hate_speech`, `harassment`, `personal_info`, `violence_threat`, `sexual_content`, `spam_scam`, `rights_violation`, `other` 중 하나다. 표시명은 [비즈니스 정책서 BP-MOD-001](../00-기획/비즈니스정책서.md#6-신고와-운영)을 따른다. 운영 조치는 `hide/restore/dismiss`로 받고 모든 조치에 `reason`이 필요하다. `hide`에는 최종 분류 `decisionCode`를 요구하며 원래 신고 `reasonCode`는 수정하지 않는다. `hide/restore`는 신고 없이도 가능하고 `dismiss`는 같은 글의 `reportId`가 필요하며 공개 상태를 바꾸지 않는다. 파일럿 이벤트는 `{eventId,sessionId,type,promptDate?,postId?}`의 허용 필드만 받는다. 유형은 `prompt_open/post_open/write_start/post_publish/relay_start/relay_publish`다. 분석 요청은 본문, 초안, 자유 입력, 인증 토큰을 받거나 기록하지 않는다.

## 4. 오류와 확인 항목

| 상태 / 코드 | 조건 | 화면 처리 |
| --- | --- | --- |
| 400 `INVALID_REQUEST` | JSON·경로·쿼리 형식 오류 | 입력을 유지하고 다시 시도할 수 있게 함 |
| 401 `AUTH_REQUIRED` | 회원·운영 작업의 미인증 | 로그인 안내 및 안전한 작성 화면 복귀 |
| 403 `FORBIDDEN` | 소유권·운영 권한·출처 검사 실패 | 상태 변경 없이 권한 안내 |
| 404 `NOT_FOUND` | 공개 글감·게시물을 찾을 수 없음 | 읽을 다른 글 또는 보관함 안내 |
| 409 `RELAY_UNAVAILABLE` / `IDEMPOTENCY_CONFLICT` | 원작이 부적격이 됐거나 요청 키에 다른 입력을 연결함 | 초안을 보존하고 원인을 안내 |
| 422 `INVALID_POST` / `INVALID_RELAY_SETTING` | 본문 한도·태그·이어 쓰기 조건 위반 | 오류 필드·현재 글자 수 또는 필요한 태그 안내 |
| 503 `TEMPORARILY_UNAVAILABLE` | 공유 서비스 일시 장애 | 요청 결과가 불확실하면 같은 키로 재시도 |

계정 정책, 구체적인 차단 한도와 운영 경보 기준은 파일럿 승인에서 정한다. 설계 검증 시 로그인 없는 읽기·쓰기 권한, 동시 좋아요와 날짜 배정, 같은 키 재시도, 숨긴 글 직접 조회, 릴레이 자격 변경, 분석 로그의 본문 제외를 확인한다. [화면 설계](화면설계서.md)
