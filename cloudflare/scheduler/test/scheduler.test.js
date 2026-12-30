import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { DAILY, daysLeft, EXPIRY, MORNING, parseExpiration, run } from "../src/scheduler.js";

const env = { REPOSITORY: "o/r", GITHUB_TOKEN: "dummy" }, now = new Date("2027-01-01T21:17:00Z"), real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });
const mock = (status, expires) => {
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url, body: JSON.parse(init.body), auth: init.headers.Authorization }); return new Response(status === 204 ? null : "no", { status, headers: expires ? { "github-authentication-token-expiration": expires } : {} }); };
  return calls;
};

test("朝は、日報の更新を本番と開発で1回ずつ動かす", async () => {
  const calls = mock(204, "2027-12-01 00:00:00 UTC"); await run(env, now);
  assert.deepEqual(calls, ["master", "develop"].map((ref) => ({ url: `https://api.github.com/repos/o/r/actions/workflows/${DAILY}/dispatches`, body: { ref }, auth: "Bearer dummy" })));
});
test("期限が30日を切ると、知らせるワークフローも動かす", async () => {
  const calls = mock(204, "2027-01-20 00:00:00 +0900"); await run(env, now);
  assert.equal(calls.length, 3); assert.match(calls[2].url, new RegExp(EXPIRY)); assert.equal(calls[2].body.ref, "develop"); assert.deepEqual(calls[2].body.inputs, { days: "17", expires: "2027-01-20 00:00:00 +0900" });
});
test("朝のほかの回は、開発だけを動かし、期限は確かめない", async () => {
  for (const h of ["03", "09", "15"]) { const calls = mock(204, "2027-01-20 00:00:00 +0900"); await run(env, new Date(`2027-01-01T${h}:17:00Z`)); assert.deepEqual(calls.map((c) => c.body), [{ ref: "develop" }]); }
  const cron = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8").match(/crons = \["(.+)"\]/)[1]; assert.equal(cron, "17 3,9,15,21 * * *"); assert.ok(cron.includes(String(MORNING)));
});
test("失敗とトークンの設定漏れは、Worker の失敗として残す", async () => {
  const calls = mock(401); await assert.rejects(run(env, now), /HTTP 401/); assert.equal(calls.length, 2, "片方が失敗しても、もう片方を動かす"); await assert.rejects(run({ REPOSITORY: "o/r" }, now), /GITHUB_TOKEN/);
});
test("期限を読む", () => {
  assert.equal(parseExpiration("2027-01-02 00:00:00 +0900").toISOString(), "2027-01-01T15:00:00.000Z"); assert.equal(parseExpiration("いつか"), null); assert.equal(parseExpiration(null), null);
  assert.equal(daysLeft(new Date("2027-01-01T00:00:00Z"), now), -1);
});
test("動かすワークフローが実際にあり、手動起動を受け付ける", () => {
  for (const f of [DAILY, EXPIRY]) { const p = new URL(`../../../.github/workflows/${f}`, import.meta.url); assert.ok(existsSync(p)); assert.match(readFileSync(p, "utf8"), /workflow_dispatch:/); }
});
