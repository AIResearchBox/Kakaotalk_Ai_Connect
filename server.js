"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const {
  getDatabasePath,
  listQuestions,
  recordQuestion,
} = require("./question_history");

loadEnvFile(path.join(__dirname, ".env"));

const config = {
  host: process.env.HOST || "0.0.0.0",
  port: toPositiveInteger(process.env.PORT, 3000),
  provider: (process.env.AI_PROVIDER || "openai").toLowerCase(),
  baseUrl: stripTrailingSlash(
    process.env.AI_BASE_URL || "http://127.0.0.1:1234/v1",
  ),
  model: process.env.AI_MODEL || "local-model",
  apiKey: process.env.AI_API_KEY || "",
  systemPrompt:
    process.env.SYSTEM_PROMPT ||
    "You are a helpful offline assistant. You have no internet or real-time data access. Answer clearly and concisely.",
  timeoutMs: toPositiveInteger(process.env.AI_TIMEOUT_MS, 120000),
  maxOutputTokens: toPositiveInteger(process.env.AI_MAX_OUTPUT_TOKENS, 512),
  maxAnswerLength: toPositiveInteger(process.env.MAX_ANSWER_LENGTH, 300),
  keepAlive: process.env.AI_KEEP_ALIVE || "30m",
  maxQuestionLength: toPositiveInteger(
    process.env.MAX_QUESTION_LENGTH,
    4000,
  ),
};

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separator = trimmed.indexOf("=");
    if (separator < 1) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function toPositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function stripTrailingSlash(value) {
  return value.replace(/\/+$/, "");
}

function decodeHtmlEntities(text) {
  const namedEntities = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
  };

  return text.replace(
    /&(#x[\da-f]+|#\d+|amp|apos|gt|lt|nbsp|quot);/gi,
    (match, entity) => {
      const normalized = entity.toLowerCase();
      if (normalized.startsWith("#x")) {
        return String.fromCodePoint(Number.parseInt(normalized.slice(2), 16));
      }
      if (normalized.startsWith("#")) {
        return String.fromCodePoint(Number.parseInt(normalized.slice(1), 10));
      }
      return namedEntities[normalized] ?? match;
    },
  );
}

function toPlainText(value) {
  return decodeHtmlEntities(String(value))
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/```[\w-]*\s*/g, "")
    .replace(/```/g, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function limitAnswerLength(answer) {
  if (answer.length <= config.maxAnswerLength) {
    return answer;
  }
  return answer.slice(0, config.maxAnswerLength).trimEnd();
}

function sendJson(response, statusCode, body) {
  const data = JSON.stringify(body);
  response.writeHead(statusCode, {
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(data),
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(data);
}

function sendText(response, statusCode, text) {
  response.writeHead(statusCode, {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(text),
    "Content-Type": "text/plain; charset=utf-8",
  });
  response.end(text);
}

function getQuestion(searchParams) {
  return (
    searchParams.get("question") ||
    searchParams.get("q") ||
    searchParams.get("prompt") ||
    searchParams.get("message") ||
    ""
  ).trim();
}

function getClientIp(request) {
  return String(request.socket.remoteAddress || "").replace(/^::ffff:/, "");
}

function isLoopbackRequest(request) {
  const address = getClientIp(request);
  return address === "127.0.0.1" || address === "::1";
}

function safeRecordQuestion(entry) {
  try {
    return recordQuestion(entry);
  } catch (error) {
    console.error(`[history error] ${error.message}`);
    return null;
  }
}

async function queryOpenAi(question) {
  const headers = { "Content-Type": "application/json" };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  const data = await fetchJson(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: "system", content: config.systemPrompt },
        { role: "user", content: question },
      ],
      stream: false,
      max_tokens: config.maxOutputTokens,
    }),
    signal: AbortSignal.timeout(config.timeoutMs),
  });

  const answer = data?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("The local model returned an invalid OpenAI response.");
  }
  return answer.trim();
}

async function queryOllama(question) {
  const data = await fetchJson(`${config.baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: "system", content: config.systemPrompt },
        { role: "user", content: question },
      ],
      think: false,
      stream: false,
      keep_alive: config.keepAlive,
      options: {
        num_predict: config.maxOutputTokens,
      },
    }),
    signal: AbortSignal.timeout(config.timeoutMs),
  });

  const answer = data?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("The local model returned an invalid Ollama response.");
  }
  return answer.trim();
}

async function fetchJson(url, options, errorLabel = "Local model API") {
  const response = await fetch(url, options);
  const rawBody = await response.text();

  if (!response.ok) {
    throw new Error(
      `${errorLabel} error (${response.status}): ${rawBody.slice(0, 500)}`,
    );
  }

  try {
    return JSON.parse(rawBody);
  } catch {
    throw new Error("The local model API did not return valid JSON.");
  }
}

async function queryLocalModel(question) {
  if (config.provider === "openai") {
    return queryOpenAi(question);
  }
  if (config.provider === "ollama") {
    return queryOllama(question);
  }
  throw new Error('AI_PROVIDER must be either "openai" or "ollama".');
}

function createServer() {
  return http.createServer(async (request, response) => {
    const requestUrl = new URL(
      request.url,
      `http://${request.headers.host || "localhost"}`,
    );

    if (request.method === "OPTIONS") {
      response.writeHead(204, {
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Origin": "*",
      });
      response.end();
      return;
    }

    if (request.method !== "GET") {
      sendJson(response, 405, { error: "Only GET requests are supported." });
      return;
    }

    if (requestUrl.pathname === "/health") {
      sendJson(response, 200, {
        status: "ok",
        provider: config.provider,
        model: config.model,
        mode: "local-llm-only",
        historyDatabase: getDatabasePath(),
      });
      return;
    }

    if (requestUrl.pathname === "/ping") {
      sendText(response, 200, `OK|${config.model}|local-llm-only`);
      return;
    }

    if (requestUrl.pathname === "/admin/questions") {
      if (!isLoopbackRequest(request)) {
        sendJson(response, 403, {
          error: "Question history can only be viewed from this PC.",
        });
        return;
      }
      const webParameter = requestUrl.searchParams.get("web");
      const result = listQuestions({
        limit: requestUrl.searchParams.get("limit"),
        offset: requestUrl.searchParams.get("offset"),
        search: requestUrl.searchParams.get("search"),
        status: requestUrl.searchParams.get("status"),
        webSearch:
          webParameter === "1"
            ? true
            : webParameter === "0"
              ? false
              : undefined,
      });
      sendJson(response, 200, result);
      return;
    }

    if (requestUrl.pathname !== "/ask") {
      sendJson(response, 404, {
        error: "Not found. Use GET /ask?question=your_question",
      });
      return;
    }

    const question = getQuestion(requestUrl.searchParams);
    if (!question) {
      sendJson(response, 400, {
        error: 'A question is required. Example: /ask?question="Hello"',
      });
      return;
    }
    if (question.length > config.maxQuestionLength) {
      safeRecordQuestion({
        question,
        clientIp: getClientIp(request),
        status: "error",
        httpStatus: 400,
        webSearch: false,
        model: config.model,
        elapsedMs: 0,
        errorMessage: "Question exceeds the maximum length.",
      });
      sendJson(response, 400, {
        error: `The question must be ${config.maxQuestionLength} characters or fewer.`,
      });
      return;
    }

    const startedAt = Date.now();
    try {
      const answer = limitAnswerLength(
        toPlainText(await queryLocalModel(question)),
      );
      const elapsedMs = Date.now() - startedAt;
      safeRecordQuestion({
        question,
        answer,
        clientIp: getClientIp(request),
        status: "success",
        httpStatus: 200,
        webSearch: false,
        model: config.model,
        elapsedMs,
      });
      if (requestUrl.searchParams.get("format") === "text") {
        sendText(response, 200, `[AI 모델: ${config.model}]\n${answer}`);
        return;
      }
      sendJson(response, 200, {
        answer,
        model: config.model,
        agent: null,
        webSearch: false,
        sources: [],
        elapsedMs,
      });
    } catch (error) {
      console.error(`[AI error] ${error.message}`);
      const isTimeout =
        error.name === "TimeoutError" || error.name === "AbortError";
      const httpStatus = isTimeout ? 504 : 502;
      safeRecordQuestion({
        question,
        clientIp: getClientIp(request),
        status: "error",
        httpStatus,
        webSearch: false,
        model: config.model,
        elapsedMs: Date.now() - startedAt,
        errorMessage: error.message,
      });
      if (requestUrl.searchParams.get("format") === "text") {
        sendText(
          response,
          httpStatus,
          isTimeout
            ? "로컬 AI 모델의 응답 시간이 초과되었습니다."
            : "로컬 AI 모델에서 답변을 가져오지 못했습니다.",
        );
        return;
      }
      sendJson(response, httpStatus, {
        error: isTimeout
          ? "The local model response timed out."
          : "Failed to get a response from the local model.",
        detail: error.message,
      });
    }
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(config.port, config.host, () => {
    console.log(`Tablet AI server: http://${config.host}:${config.port}`);
    console.log(`Provider: ${config.provider}, model: ${config.model}`);
  });
}

module.exports = {
  config,
  createServer,
  queryLocalModel,
  toPlainText,
};
