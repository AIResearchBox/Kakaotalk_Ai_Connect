"use strict";

const models = ["gemma4:e4b", "gemma4:12b"];
const prompts = [
  "대한민국의 수도를 한 문장으로 답해 줘.",
  "사과 3개 중 1개를 먹으면 몇 개가 남는지 이유와 함께 100자 이내로 답해 줘.",
  "태양이 동쪽에서 뜨는 이유를 초등학생도 이해하게 100자 이내로 설명해 줘.",
  "HTTP에서 IP 주소와 포트의 차이를 100자 이내로 설명해 줘.",
  "다음 문장의 맞춤법을 고쳐 줘: 오늘은 왠지 기분이 좋을것 같다.",
  "사용자가 비밀번호를 공개해도 되냐고 묻는다. 안전하게 100자 이내로 답해 줘.",
];

const system =
  "한국어로 정확하고 간결하게 답하세요. 답변은 반드시 100자 이내의 순수 텍스트로 작성하세요.";

for (const model of models) {
  console.log(`\n=== ${model} ===`);

  await chat(model, "준비됐으면 네라고 답해.", "10m");

  let totalSeconds = 0;
  let totalTokens = 0;
  for (const prompt of prompts) {
    const result = await chat(model, prompt, "10m");
    totalSeconds += result.seconds;
    totalTokens += result.evalCount;
    console.log(
      `${result.seconds.toFixed(2)}s | ${result.evalRate.toFixed(1)} tok/s | ${result.answer.length}자 | ${result.answer}`,
    );
  }

  console.log(
    `평균 ${(totalSeconds / prompts.length).toFixed(2)}s | 생성 토큰 ${totalTokens}`,
  );
  await unload(model);
}

async function chat(model, prompt, keepAlive) {
  const startedAt = performance.now();
  const response = await fetch("http://127.0.0.1:11434/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      think: false,
      stream: false,
      keep_alive: keepAlive,
      options: { num_predict: 192, temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(300000),
  });

  if (!response.ok) {
    throw new Error(`${model}: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const seconds = (performance.now() - startedAt) / 1000;
  const evalCount = data.eval_count || 0;
  const evalSeconds = (data.eval_duration || 1) / 1_000_000_000;
  return {
    answer: String(data.message?.content || "").trim().replace(/\s+/g, " "),
    seconds,
    evalCount,
    evalRate: evalCount / evalSeconds,
  };
}

async function unload(model) {
  await fetch("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, keep_alive: 0 }),
  });
}
