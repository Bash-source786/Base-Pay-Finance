import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(path, "utf8");
const config = read("supabase/config.toml");
const rls = read("supabase/migrations/20261221161515_restrict_public_rls_auto_enable.sql");
const saves = read("supabase/migrations/20261221161547_basepay_save_payload_limits.sql");
const rateLimit = read("supabase/migrations/20261221161912_penny_chat_durable_rate_limits.sql");
const leastPrivilege = read("supabase/migrations/20261221162313_penny_chat_rate_limit_least_privilege.sql");
const accountSaves = read("supabase/basepay_saves.sql");
const dilemma = read("supabase/basepay_daily_dilemma.sql");
const penny = read("supabase/functions/penny-chat/index.ts");

assert.ok(config.includes('project_id = "vemddzmdagamlvbiorvq"'), "Supabase config must point to the BasePay project.");
assert.ok(config.includes("[functions.penny-chat]") && config.includes("verify_jwt = true"), "Penny's disabled endpoint must retain JWT gateway verification.");
assert.ok(rls.includes("revoke all on function public.rls_auto_enable() from public, anon, authenticated"), "The exposed RLS helper must remain inaccessible to browser roles.");
assert.ok(saves.includes("jsonb_typeof(save_data) = 'object'") && saves.includes("octet_length(save_data::text) <= 2000000"), "Account save payloads must remain bounded at the database boundary.");
assert.ok(rateLimit.includes("create schema if not exists private") && rateLimit.includes("penny_chat_consume_limit") && rateLimit.includes("security invoker"), "Penny rate limits must use the private atomic RPC.");
assert.ok(rateLimit.includes("least(existing_window.request_count + 1, p_limit + 1)") && rateLimit.includes("window_started_at < v_now - interval '1 day'"), "Penny rate limits must cap counts and prune old windows.");
assert.ok(leastPrivilege.includes("revoke all on function public.penny_chat_consume_limit(text, integer) from public, anon, authenticated") && leastPrivilege.includes("to service_role"), "Only the service role may consume Penny rate-limit tokens.");
assert.ok(accountSaves.includes("basepay_saves") && accountSaves.includes("enable row level security"), "Account-save SQL source must remain tracked with RLS enabled.");
assert.ok(dilemma.includes("security invoker") && dilemma.includes("auth.uid()") && !dilemma.includes("crypto.randomUUID"), "Daily Dilemma voting must use verified Supabase identities.");
assert.ok(penny.includes("PENNY_AI_DISABLED") && penny.includes("status: 410") && !penny.includes("OPENAI_API_KEY") && !penny.includes("api.openai.com"), "Penny AI must remain intentionally unavailable without a configured, tested production secret.");

console.log("BasePay Supabase migration history, database limits and disabled-AI safeguards passed.");
