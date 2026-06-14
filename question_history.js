"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

let database;

function getDatabasePath() {
  const configuredPath =
    process.env.HISTORY_DB_PATH || path.join("data", "questions.db");
  return path.isAbsolute(configuredPath)
    ? configuredPath
    : path.resolve(__dirname, configuredPath);
}

function getDatabase() {
  if (database) {
    return database;
  }

  const databasePath = getDatabasePath();
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  database = new DatabaseSync(databasePath);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS question_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      asked_at TEXT NOT NULL,
      question TEXT NOT NULL,
      answer TEXT,
      client_ip TEXT,
      status TEXT NOT NULL,
      http_status INTEGER NOT NULL,
      web_search INTEGER NOT NULL DEFAULT 0,
      model TEXT NOT NULL,
      elapsed_ms INTEGER NOT NULL,
      error_message TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_question_history_asked_at
      ON question_history (asked_at DESC);
    CREATE INDEX IF NOT EXISTS idx_question_history_status
      ON question_history (status);
  `);
  return database;
}

function recordQuestion(entry) {
  const db = getDatabase();
  const statement = db.prepare(`
    INSERT INTO question_history (
      asked_at,
      question,
      answer,
      client_ip,
      status,
      http_status,
      web_search,
      model,
      elapsed_ms,
      error_message
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = statement.run(
    entry.askedAt || new Date().toISOString(),
    entry.question,
    entry.answer || null,
    entry.clientIp || null,
    entry.status,
    entry.httpStatus,
    entry.webSearch ? 1 : 0,
    entry.model,
    entry.elapsedMs,
    entry.errorMessage || null,
  );
  return Number(result.lastInsertRowid);
}

function listQuestions(options = {}) {
  const db = getDatabase();
  const limit = clampInteger(options.limit, 1, 500, 50);
  const offset = clampInteger(options.offset, 0, 1_000_000, 0);
  const where = [];
  const parameters = [];

  if (options.search) {
    where.push("question LIKE ?");
    parameters.push(`%${String(options.search).trim()}%`);
  }
  if (options.status === "success" || options.status === "error") {
    where.push("status = ?");
    parameters.push(options.status);
  }
  if (options.webSearch === true || options.webSearch === false) {
    where.push("web_search = ?");
    parameters.push(options.webSearch ? 1 : 0);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const rows = db
    .prepare(`
      SELECT
        id,
        asked_at AS askedAt,
        question,
        answer,
        client_ip AS clientIp,
        status,
        http_status AS httpStatus,
        web_search AS webSearch,
        model,
        elapsed_ms AS elapsedMs,
        error_message AS errorMessage
      FROM question_history
      ${whereClause}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `)
    .all(...parameters, limit, offset)
    .map((row) => ({ ...row, webSearch: Boolean(row.webSearch) }));

  const total = Number(
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM question_history
        ${whereClause}
      `)
      .get(...parameters).count,
  );

  return { total, limit, offset, rows };
}

function closeDatabase() {
  if (!database) {
    return;
  }
  database.close();
  database = undefined;
}

function clampInteger(value, minimum, maximum, fallback) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed)) {
    return fallback;
  }
  return Math.min(Math.max(parsed, minimum), maximum);
}

module.exports = {
  closeDatabase,
  getDatabasePath,
  listQuestions,
  recordQuestion,
};
