# Planner Desk · 기획 데스크

IT 기획자 / PMO용 프로젝트 관리 화면. 관리자가 만들어 준 아이디·비밀번호로 들어와 같이 쓰는 웹사이트.

- 주소: https://planner-desk.pairworks.net
- 화면: React 19 + Vite + Tailwind CSS 4
- 서버: Cloudflare Workers + Durable Object(SQLite) + WebSocket (`worker/index.js`)
- 예전 오프라인판(HTML 한 파일)은 없앴다. 백업은 설정 → **백업 내보내기**(JSON).

## 개발 · 배포

```bash
npm install
npm run dev        # http://localhost:5181 (화면과 서버가 같이 뜸)
npm run deploy     # 빌드 후 planner-desk.pairworks.net 으로 배포
```

## 구조

| 위치 | 내용 |
|---|---|
| `src/views/` | 화면 (대시보드·캘린더·타임라인·업무·이슈·산출물·메모·요구사항) |
| `src/modals/` | 창 (업무·WBS·산출물·설정·주간보고 …). `opens`에 적은 엔진 함수 이름(예: `editTask`)을 부르면 이 창이 열림 |
| `src/components/` | 상단바·검색·왼쪽 메뉴·창 틀·알림·공통 부품 |
| `src/legacy/engine.js` | 계산·저장 로직(알림·캘린더·타임라인·흐름 단계·저장 때 맞추기). 화면·창은 React가 그리고 여기 함수를 부름 |
| `src/lib/report.js` · `phases.js` · `holidays.js` · `date.js` | 엔진에서 떼어 낸 것: 주간보고 글·인쇄, 방법론 단계(산출물 목록), 공휴일, 날짜 함수 |
| `src/lib/store.js` | 상태 `S` 하나. 고친 뒤 바뀐 항목만 서버로 보내고, 끊기면 모아 두었다가 다시 보냄. 보던 탭·필터(`S.ui`)는 이 브라우저에만 |
| `worker/index.js` | 서버: 항목별 저장, 다른 창에 바로 반영, `/api/export` 전체 백업 |

작업 규칙은 `CLAUDE.md`.

## 확인

```bash
node tools/server-test.mjs               # npm run dev 상태에서 서버 저장·순서·내보내기 확인 (로컬 데이터 비움)
```

## 백업 · 되돌리기

- **설정 → 백업 내보내기**로 JSON 파일을 받는다.
- 최고 관리자만 **설정 → 백업 불러오기**(두 번 눌러야 파일 고르기)로 그 파일을 넣는다. 서버 데이터가 통째로 바뀐다.

## 로그인 · 인원 관리 (배포 전에 꼭)

```bash
npx wrangler secret put SESSION_SECRET   # 로그인 쿠키 서명 키 (길고 무작위, 외울 필요 없음)
npx wrangler secret put ADMIN_PASSWORD   # 비상 비밀번호 (최고 관리자 아이디와 같이 넣으면 들어옴, 12자 이상)
```

- 모두 **아이디 + 비밀번호**로 들어온다. 계정은 관리자가 왼쪽 메뉴 맨 아래 **인원 관리 → 사람 추가**에서 만든다(처음 비밀번호 a123456789, 서버엔 해시만 저장).
- 역할은 **최고 관리자 · 관리자 · 회원** 셋. 최고 관리자는 여러 명 둘 수 있고, 최고 관리자에게만 왕관과 "최고 관리자"로 보인다(다른 사람에게는 관리자).
- 고치는 규칙은 하나: 최고 관리자는 모두, 관리자는 회원만 고친다(같은 역할 이상은 보기만). 역할 바꾸기·관리자 만들기·백업 불러오기는 최고 관리자만. 최고 관리자는 늘 한 명 이상.
- 회원은 사람마다 **기능 권한**(프로젝트 만들기 · 팀 만들기)과 **보기 권한**(볼 프로젝트 · 팀)을 받는다. 서버가 그 프로젝트와 거기 속한 항목만 보내고, 켜 준 것만 새로 만들게 한다.
- 비밀번호를 잊으면 최고 관리자 아이디 + 비상 비밀번호(`ADMIN_PASSWORD`)로 들어와 인원 관리에서 새 비밀번호를 정한다.
- **추방**하면 그 사람 창이 바로 끊기고 **다시 허용** 전까지 못 들어온다. 비밀번호를 바꾸면 예전 비밀번호로 열린 창도 끊긴다.
- 맞으면 30일 동안 다시 안 묻는다. 틀려도 잠그지 않고 틀릴 때마다 1초 늦춘다.

## 커밋하지 않는 것

데이터가 든 저장본(`planner-desk_*.html`), 메일 설정과 수신 파일(`mail_config.json`, `.mail_state.json`, `mail_inbox.json`), CSV·주간보고 내보내기는 `.gitignore`로 제외한다.

데이터 구조는 `src/lib/model.js` 의 `emptyState()` 참고.
