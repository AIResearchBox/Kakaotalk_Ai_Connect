"use strict";

const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");

process.env.AI_PROVIDER = "openai";
process.env.AI_MODEL = "test-model";
process.env.AGENT_ENABLED = "false";
process.env.AI_MAX_OUTPUT_TOKENS = "512";
process.env.MAX_ANSWER_LENGTH = "300";

let modelServer;
let appServer;
let baseUrl;
let lastModelPayload;

test.before(async () => {
  modelServer = http.createServer((request, response) => {
    if (request.url !== "/v1/chat/completions") {
      response.writeHead(404).end();
      return;
    }

    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      const payload = JSON.parse(body);
      lastModelPayload = payload;
      const question = payload.messages.at(-1).content;
      if (question === "force-error") {
        response.writeHead(500, { "Content-Type": "text/plain" });
        response.end("forced model error");
        return;
      }
      const content =
        question === "html"
          ? "<html><body><p>답은 <strong>서울</strong>입니다.</p></body></html>"
          : question === "long"
            ? "가".repeat(350)
          : `reply: ${question}`;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          choices: [{ message: { content } }],
        }),
      );
    });
  });
  await listen(modelServer);

  const modelAddress = modelServer.address();
  process.env.AI_BASE_URL = `http://127.0.0.1:${modelAddress.port}/v1`;

  delete require.cache[require.resolve("./server")];
  const { createServer } = require("./server");
  appServer = createServer();
  await listen(appServer);

  const appAddress = appServer.address();
  baseUrl = `http://127.0.0.1:${appAddress.port}`;
});

test.after(async () => {
  await Promise.all([close(appServer), close(modelServer)]);
});

test("health endpoint returns server information", async () => {
  const response = await fetch(`${baseUrl}/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, "ok");
  assert.equal(body.provider, "openai");
  assert.equal(body.model, "test-model");
});

test("ask endpoint sends a question to the model", async () => {
  const response = await fetch(
    `${baseUrl}/ask?question=${encodeURIComponent("안녕하세요")}`,
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.answer, "reply: 안녕하세요");
  assert.equal(body.model, "test-model");
  assert.equal(typeof body.elapsedMs, "number");
  assert.equal(lastModelPayload.max_tokens, 512);
});

test("ask endpoint supports plain text responses", async () => {
  const response = await fetch(
    `${baseUrl}/ask?q=${encodeURIComponent("hello")}&format=text`,
  );

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "[AI 모델: test-model]\nreply: hello");
  assert.match(response.headers.get("content-type"), /^text\/plain/);
});

test("plain text mode removes HTML and displays the model name", async () => {
  const response = await fetch(
    `${baseUrl}/ask?q=${encodeURIComponent("html")}&format=text`,
  );

  assert.equal(response.status, 200);
  assert.equal(
    await response.text(),
    "[AI 모델: test-model]\n답은 서울입니다.",
  );
});

test("plain text mode limits the answer body to 300 characters", async () => {
  const response = await fetch(
    `${baseUrl}/ask?q=${encodeURIComponent("long")}&format=text`,
  );
  const body = await response.text();
  const answer = body.split("\n").slice(1).join("\n");

  assert.equal(response.status, 200);
  assert.equal(answer.length, 300);
  assert.equal(answer, "가".repeat(300));
});

test("plain text mode returns a simple message when the model fails", async () => {
  const response = await fetch(
    `${baseUrl}/ask?q=${encodeURIComponent("force-error")}&format=text`,
  );

  assert.equal(response.status, 502);
  assert.equal(
    await response.text(),
    "로컬 AI 모델에서 답변을 가져오지 못했습니다.",
  );
  assert.match(response.headers.get("content-type"), /^text\/plain/);
});

test("ask endpoint rejects an empty question", async () => {
  const response = await fetch(`${baseUrl}/ask`);
  assert.equal(response.status, 400);
});

test("latest questions are routed to the web agent", () => {
  const { shouldUseWebAgent } = require("./server");

  assert.equal(
    shouldUseWebAgent("현재 대한민국 대통령은 누구인가?", new URLSearchParams()),
    true,
  );
  assert.equal(
    shouldUseWebAgent("대한민국의 수도는?", new URLSearchParams()),
    false,
  );
  assert.equal(
    shouldUseWebAgent("두 기술의 장단점을 비교 분석해줘", new URLSearchParams()),
    true,
  );
  assert.equal(
    shouldUseWebAgent(
      "대한민국의 수도는?",
      new URLSearchParams("agent=1"),
    ),
    true,
  );
});

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
}

function close(server) {
  return new Promise((resolve, reject) => {
    if (!server) {
      resolve();
      return;
    }
    server.close((error) => (error ? reject(error) : resolve()));
  });
}
