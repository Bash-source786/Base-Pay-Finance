import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = [
  "supabase/migrations/20261223174550_secure_basepay_daily_dilemma_votes.sql",
  "supabase/migrations/20261223174703_replace_aggregate_view_with_rls_table.sql",
  "supabase/migrations/20261223175011_maintain_aggregates_on_vote_deletion.sql",
].map(path => readFileSync(path, "utf8")).join("\n").toLowerCase();
const voteStart = sql.indexOf("create or replace function public.basepay_dilemma_vote(");
const resultsStart = sql.indexOf("create or replace function public.basepay_dilemma_results(");
const voteEnd = sql.indexOf("$$;", voteStart) + 3;
const resultsEnd = sql.indexOf("$$;", resultsStart) + 3;
const publicVote = voteStart >= 0 && voteEnd >= 3 ? sql.slice(voteStart, voteEnd) : "";
const publicResults = resultsStart >= 0 && resultsEnd >= 3 ? sql.slice(resultsStart, resultsEnd) : "";
const client = readFileSync("basepay-daily-dilemma.js", "utf8");

assert.ok(sql.includes("alter table public.basepay_dilemma_votes enable row level security"));
assert.ok(sql.includes("revoke all on table public.basepay_dilemma_votes from public, anon, authenticated"));
assert.ok(publicVote.includes("security invoker") && publicVote.includes("authenticated_voter") && publicVote.includes("p_voter_id is distinct from authenticated_voter"));
assert.ok(publicResults.includes("security invoker"));
assert.ok(sql.includes("revoke all on function public.basepay_dilemma_vote(date, smallint, uuid) from public, anon"));
assert.ok(sql.includes("grant execute on function public.basepay_dilemma_vote(date, smallint, uuid) to authenticated"));
assert.ok(sql.includes("grant execute on function public.basepay_dilemma_results(date) to anon, authenticated"));
assert.ok(sql.includes('create policy "voters can read their own dilemma votes"'));
assert.ok(sql.includes('create policy "public can read dilemma aggregates"'));
assert.ok(sql.includes("security definer") && sql.includes("set search_path = ''"), "The private aggregate trigger must retain a fixed search path.");
assert.ok(!publicVote.includes("security definer") && !publicResults.includes("security definer"));

assert.ok(client.includes("signInAnonymously"), "Shared guest votes must use Supabase anonymous identities.");
assert.ok(client.includes("p_voter_id:id") && client.includes("async function voterId(db)") && client.includes("data.user?.is_anonymous"), "The vote RPC must receive an ID returned by Supabase anonymous authentication.");
assert.ok(!client.includes("crypto.randomUUID"), "Caller-chosen UUIDs must never be trusted as voter identities.");
assert.ok(client.includes("Saved on this device") || client.includes("saved on this device"), "Local guest voting must remain available.");
assert.ok(client.includes("shared vote split") || client.includes("Community split"), "The UI must explain when shared vote totals are unavailable or how they are sourced.");
assert.ok(!/leaderboard/i.test(client), "Daily Dilemma must not expose a public player leaderboard.");

console.log("BasePay Daily Dilemma identity, RLS and aggregate checks passed.");
