"use strict";

const { getDatabasePath, listQuestions } = require("./question_history");

const options = parseArguments(process.argv.slice(2));
const result = listQuestions(options);

console.log(`DB: ${getDatabasePath()}`);
console.log(`전체 ${result.total}건, 표시 ${result.rows.length}건`);
console.table(
  result.rows.map((row) => ({
    ID: row.id,
    시각: new Date(row.askedAt).toLocaleString("ko-KR", {
      timeZone: "Asia/Seoul",
      hour12: false,
    }),
    질문: row.question,
    상태: row.status,
    웹검색: row.webSearch ? "예" : "아니오",
    처리시간: `${row.elapsedMs}ms`,
    IP: row.clientIp || "",
  })),
);

function parseArguments(argumentsList) {
  const options = {};
  for (let index = 0; index < argumentsList.length; index += 1) {
    const argument = argumentsList[index];
    const value = argumentsList[index + 1];
    if (argument === "--limit") {
      options.limit = value;
      index += 1;
    } else if (argument === "--offset") {
      options.offset = value;
      index += 1;
    } else if (argument === "--search") {
      options.search = value;
      index += 1;
    } else if (argument === "--status") {
      options.status = value;
      index += 1;
    } else if (argument === "--web") {
      options.webSearch = value === "1" || value === "true";
      index += 1;
    }
  }
  return options;
}
