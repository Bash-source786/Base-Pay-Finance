import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const chat = readFileSync("penny-chat.js", "utf8");
const edge = readFileSync("supabase/functions/penny-chat/index.ts", "utf8");
const config = readFileSync("supabase/config.toml", "utf8");
const rateLimitMigration = readFileSync("supabase/migrations/20261221161912_penny_chat_durable_rate_limits.sql", "utf8");
const auth = readFileSync("basepay-auth.js", "utf8");
const html = readFileSync("index.html", "utf8");

const helper = chat.match(/function requestHistoryForApi\(\)\s*\{[\s\S]*?\n  \}/);
assert.ok(helper, "Penny must trim history without breaking user-first message order.");

function checkHistory(history) {
  const originalLength = history.length;
  const requestHistoryForApi = runInNewContext("(" + helper[0] + ")", { history });
  const result = requestHistoryForApi();
  assert.ok(result.length >= 1 && result.length <= 12);
  assert.equal(result[0].role, "user");
  assert.equal(result[result.length - 1].role, "user");
  for (let i = 0; i < result.length; i++) {
    assert.equal(result[i].role, i % 2 === 0 ? "user" : "assistant");
  }
  assert.equal(history.length, originalLength, "History must not be mutated.");
}

const longHistory = [];
for (let i = 0; i < 7; i++) {
  longHistory.push({ role: "user", content: "Question " + i });
  longHistory.push({ role: "assistant", content: "Answer " + i });
}
longHistory.push({ role: "user", content: "Next question" });
checkHistory(longHistory);
checkHistory([{ role: "user", content: "First question" }]);

assert.ok(chat.includes("body:{messages:requestHistoryForApi()"), "Penny must send validated history.");
assert.ok(chat.includes("if(!signedIn())"), "Penny chat remains sign-in-only in the interface.");
assert.ok(chat.includes("let historyUserId = null;"), "Penny must track which account owns the in-memory conversation.");
assert.ok(chat.includes("if(historyUserId!==currentUserId){history=[];pendingQuestion='';historyUserId=currentUserId;}"), "Penny must clear conversation history when the account changes.");
assert.ok(chat.includes("if(!signedIn()){history=[];pendingQuestion='';renderPennyChat();return;}"), "Penny must stop sending and clear history immediately after sign-out.");
assert.ok(config.includes("[functions.penny-chat]") && config.includes("verify_jwt = true"));
assert.ok(edge.includes("/auth/v1/user") && edge.includes("verifiedUserId"), "Penny must verify the bearer token with Supabase Auth.");
assert.ok(edge.includes('if (!userId) return json({ error: "Sign in to use Penny chat." }, 401);'));
assert.ok(edge.includes('const expectedRole = index % 2 === 0 ? "user" : "assistant";'));
assert.ok(edge.includes('request.headers.get("content-type")?.split(";")[0] !== "application/json"'));
assert.ok(edge.includes('!["adult", "youth"].includes(body?.mode)'));
assert.ok(edge.includes("MAX_BODY_BYTES") && edge.includes("readLimitedBody"));
assert.ok(edge.includes('request.headers.get("cf-connecting-ip")'));
assert.ok(!edge.includes('request.headers.get("x-forwarded-for")'));
assert.ok(!edge.includes('request.headers.get("x-real-ip")'));
assert.ok(edge.includes('hashRateKey("user:" + userId), 8'));
assert.ok(edge.includes('hashRateKey("ip:" + edgeIp), 12'));
assert.ok(edge.includes("penny_chat_consume_limit") && edge.includes("SUPABASE_SECRET_KEYS"));
assert.ok(rateLimitMigration.includes("least(existing_window.request_count + 1, p_limit + 1)"));
assert.ok(rateLimitMigration.includes("window_started_at < v_now - interval '1 day'"));
assert.ok(rateLimitMigration.includes("penny_chat_rate_limits_window_started_at_idx"));

assert.ok(auth.includes("window.renderPennyChat?.();"), "BasePay must clear the chat panel during sign-out cleanup.");
assert.ok(html.includes("label:'Penny AI'") && html.includes("id=\"tab-penny\"") && html.includes("else if(id==='penny') window.renderPennyChat?.();"), "Penny AI must be reachable through the app navigation and rendered in its own tab.");
assert.ok(html.includes("dataset.basepayMode = state.mode"), "Penny must receive the active Youth/Adult mode rather than an invalid guest mode.");
assert.ok(html.includes("openPennyFromLanding()") && html.includes("aria-label=\"Open Penny AI chat\""), "The landing Penny call to action must open Penny AI.");

process.stdout.write("Penny chat security and conversation-history tests passed.\n");
