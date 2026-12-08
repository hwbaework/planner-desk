# Planner Desk · 기획 데스크

IT 기획자 / PMO용 프로젝트 관리 화면. 관리자가 만들어 준 이름·비밀번호로 들어와 같이 쓰는 웹사이트.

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
| `src/views/` | 화면 (대시보드·캘린더·타임라인·업무·이슈·산출물·WBS·기능정의서·화면설계서·테스트·메모·요구사항) |
| `src/modals/` | 창 (업무·WBS·산출물·설정·주간보고 …). `opens`에 적은 엔진 함수 이름(예: `editTask`)을 부르면 이 창이 열림 |
| `src/components/` | 상단바·검색·왼쪽 메뉴·창 틀·알림·공통 부품 |
| `src/legacy/engine.js` | 계산·저장 로직(알림·캘린더·타임라인·주간보고·흐름 단계·저장 때 맞추기). 화면·창은 React가 그리고 여기 함수를 부름 |
| `src/lib/store.js` | 상태 `S` 하나. 고친 뒤 바뀐 항목만 서버로 보내고, 끊기면 모아 두었다가 다시 보냄. 보던 탭·필터(`S.ui`)는 이 브라우저에만 |
| `worker/index.js` | 서버: 항목별 저장, 다른 창에 바로 반영, `/api/export` 전체 백업 |

작업 규칙은 `CLAUDE.md`.

## 확인

```bash
node tools/server-test.mjs               # npm run dev 상태에서 서버 저장·순서·내보내기 확인 (로컬 데이터 비움)
```

## 백업 · 되돌리기

- **설정 → 백업 내보내기**로 JSON 파일을 받는다.
- 관리자는 **설정 → 백업 불러오기**(두 번 눌러야 파일 고르기)로 그 파일을 넣는다. 서버 데이터가 통째로 바뀐다.

## 로그인 · 인원 관리 (배포 전에 꼭)

```bash
npx wrangler secret put ADMIN_PASSWORD   # 관리자 처음 비밀번호 · 잊었을 때 예비 비밀번호
```

- 관리자는 이름 칸을 비우거나 관리자 이름을 쓰고 비밀번호를 넣는다. 관리자 이름·비밀번호는 **인원 관리 → 관리자 줄 수정**에서 바꾼다. 바꾼 뒤에도 `ADMIN_PASSWORD`는 예비로 늘 통한다.

- 같이 쓰는 사람은 관리자가 상단바 **접속 N명 → 인원 관리 → 사람 추가**에서 이름·비밀번호를 만들어 준다 (서버엔 비밀번호 해시만 저장).
- 기능은 모두 다 쓴다(프로젝트 추가·삭제, 설정 포함). 관리자는 사람마다 **볼 수 있는 프로젝트**만 하나씩 체크해 준다. 서버가 그 프로젝트와 거기 속한 항목, 프로젝트 없는 항목만 보낸다. 내가 만든 프로젝트는 나한테 자동으로 보이고, 다른 사람은 관리자가 체크해 줘야 보인다. 가져오기(데이터 통째로 바꾸기)만 모든 프로젝트를 보는 사람만 된다.
- **추방**하면 그 사람 창이 바로 끊기고 **다시 허용** 전까지 못 들어온다. 비밀번호를 바꾸면 예전 비밀번호로 열린 창도 끊긴다.
- 맞으면 30일 동안 다시 안 묻고, 같은 이름으로 5번 틀리면 1시간 잠긴다. 관리자 비밀번호를 바꾸면 모두 다시 로그인해야 한다.


## 커밋하지 않는 것

데이터가 든 저장본(`planner-desk_*.html`), 메일 설정과 수신 파일(`mail_config.json`, `.mail_state.json`, `mail_inbox.json`), CSV·주간보고 내보내기는 `.gitignore`로 제외한다.

데이터 구조는 `src/lib/model.js` 의 `emptyState()` 참고.
