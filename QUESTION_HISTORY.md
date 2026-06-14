# 질문 이력 DB

서버로 들어오는 모든 유효한 `/ask` 질문은 SQLite DB에 저장됩니다.

기본 DB 파일:

```text
C:\AI_work_space\project1\data\questions.db
```

저장 항목:

- 요청 시각
- 질문과 답변
- 태블릿 IP 주소
- 성공 또는 실패 상태
- HTTP 상태 코드
- 웹 검색 사용 여부
- 사용 모델
- 처리 시간
- 실패 원인

DB의 요청 시각은 표준 UTC 형식으로 저장되며, 명령줄 조회 화면에서는
한국 시간으로 변환해 표시됩니다.

## 명령줄 조회

PowerShell에서 프로젝트 폴더로 이동한 뒤 실행합니다.

```powershell
cd C:\AI_work_space\project1
node query-questions.js
```

최근 100개:

```powershell
node query-questions.js --limit 100
```

질문 내용 검색:

```powershell
node query-questions.js --search 대통령
```

실패한 질문만 조회:

```powershell
node query-questions.js --status error
```

웹 검색을 사용한 질문만 조회:

```powershell
node query-questions.js --web true
```

`npm run history -- --limit 100` 형식으로도 실행할 수 있습니다.

## 브라우저 조회

보안을 위해 PC 자체에서만 접근할 수 있습니다.

```text
http://127.0.0.1:3000/admin/questions
http://127.0.0.1:3000/admin/questions?limit=100
http://127.0.0.1:3000/admin/questions?search=대통령
http://127.0.0.1:3000/admin/questions?status=error
http://127.0.0.1:3000/admin/questions?web=1
```

결과는 JSON 형식입니다. 태블릿이나 다른 PC에서 이 주소에 접근하면
질문 내용 노출을 막기 위해 `403`으로 거부됩니다.

DB 파일은 `.gitignore`에 포함되어 GitHub에 업로드되지 않습니다.
