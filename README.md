# Tablet Local AI Server

같은 네트워크에 있는 태블릿의 GET 요청을 받아 로컬 AI 모델에 전달하고,
모델의 답변을 HTTP 응답으로 반환하는 Node.js 서버입니다.

모든 질문은 인터넷 검색이나 외부 에이전트 없이 PC의 로컬 LLM으로만 처리됩니다.
따라서 최신 뉴스, 실시간 가격, 현직자 정보는 검증할 수 없으며 모델이 이 제한을
답변에 표시하도록 설정되어 있습니다.

## 1. 로컬 AI 설정

`.env.example`을 `.env`로 복사한 후 사용하는 프로그램에 맞게 수정합니다.

### LM Studio

1. LM Studio에서 모델을 로드합니다.
2. `Developer` 화면에서 Local Server를 포트 `1234`로 실행합니다.
3. `.env` 설정:

```env
AI_PROVIDER=openai
AI_BASE_URL=http://127.0.0.1:1234/v1
AI_MODEL=local-model
```

LM Studio가 특정 모델 ID를 요구하면 `AI_MODEL`에 해당 ID를 입력합니다.

### Ollama

Ollama가 설치되어 있다면 모델을 실행하고 다음과 같이 설정합니다.

```env
AI_PROVIDER=ollama
AI_BASE_URL=http://127.0.0.1:11434
AI_MODEL=gemma4:12b
```

## 2. 서버 실행

탐색기에서 `start-server.cmd`를 실행하거나 터미널에서 다음 명령을 사용합니다.

```powershell
Copy-Item .env.example .env
node server.js
```

이 PC의 현재 Wi-Fi IP가 `192.168.0.8`이라면 태블릿 요청 주소는 다음과 같습니다.

```text
http://192.168.0.8:3000/ask?question=안녕하세요
```

질문 값은 URL 인코딩해서 전송하는 것을 권장합니다.

```javascript
const url =
  "http://192.168.0.8:3000/ask?question=" + encodeURIComponent(question);
```

JSON 응답:

```json
{
  "answer": "안녕하세요. 무엇을 도와드릴까요?",
  "model": "local-model",
  "elapsedMs": 1234
}
```

본문만 필요한 경우 `format=text`를 추가합니다.

```text
http://192.168.0.8:3000/ask?question=안녕하세요&format=text
```

서버 상태 확인:

```text
http://192.168.0.8:3000/health
http://192.168.0.8:3000/ping
```

## 태블릿 명령어

`request_code.js`에는 다음 형식의 명령어가 추가되어 있습니다.

```text
ai 질문내용
```

사용 예:

```text
ai 비트코인이 무엇인지 쉽게 설명해 줘
```

태블릿 스크립트 적용 및 서버 연결 확인:

```text
ai 버전
ai 연결확인
```

태블릿에서 실행되는 핵심 GET 요청 코드는 다음과 같습니다.

```javascript
var url = "http://192.168.0.8:3000/ask?format=text&question="
  + encodeURIComponent(question);
var answer = Utils.getWebText(url);
```

`format=text`를 사용하므로 JSON 파서가 필요하지 않으며, 반환된 문자열을 그대로
`replier.reply(answer)`에 전달할 수 있습니다.

## Windows 방화벽

태블릿에서 접속되지 않으면 관리자 PowerShell에서 포트 3000 인바운드 규칙을
한 번 추가합니다.

```powershell
New-NetFirewallRule -DisplayName "Tablet Local AI Server" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
```

공용 네트워크에는 서버를 노출하지 않는 것을 권장합니다.

## 질문 이력 DB

모든 유효한 AI 질문과 처리 결과는 로컬 SQLite DB
`data/questions.db`에 저장됩니다.

최근 질문 조회:

```powershell
node query-questions.js --limit 50
```

PC 브라우저 조회:

```text
http://127.0.0.1:3000/admin/questions
```

검색 조건과 저장 항목은 `QUESTION_HISTORY.md`를 참고합니다.
