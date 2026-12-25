import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = [
  "supabase/migrations/20261223174550_secure_basepay_daily_dilemma_votes.sql",
  "supabase/migrations/20261223174703_replace_aggregate_view_with_rls_table.sql",
  "supabase/migrations/20261223175011_maintain_aggregates_on_vote_deletion.sql",
  "supabase/migrations/20261225121507_basepay_dilemma_uk_date_guard.sql",
  "supabase/migrations/20261225122804_basepay_dilemma_reset_lock.sql",
  "supabase/migrations/20261225130000_basepay_dilemma_reset_lock.sql",
  "supabase/migrations/20261225123720_basepay_dilemma_vote_immutable.sql",
  "supabase/migrations/20261225133000_basepay_dilemma_vote_immutable.sql",
].map(path => readFileSync(path, "utf8")).join("\n").toLowerCase();
const voteStart = sql.lastIndexOf("create or replace function public.basepay_dilemma_vote(");
const resultsStart = sql.indexOf("create or replace function public.basepay_dilemma_results(");
const voteEnd = sql.indexOf("$$;", voteStart) + 3;
const resultsEnd = sql.indexOf("$$;", resultsStart) + 3;
const publicVote = voteStart >= 0 && voteEnd >= 3 ? sql.slice(voteStart, voteEnd) : "";
const publicResults = resultsStart >= 0 && resultsEnd >= 3 ? sql.slice(resultsStart, resultsEnd) : "";
const client = readFileSync("basepay-daily-dilemma.js", "utf8");
const ukDateGuard = readFileSync("supabase/migrations/20261225121507_basepay_dilemma_uk_date_guard.sql", "utf8").toLowerCase();
const resetGuard = readFileSync("supabase/migrations/20261225130000_basepay_dilemma_reset_lock.sql", "utf8").toLowerCase();
const immutableGuard = readFileSync("supabase/migrations/20261225133000_basepay_dilemma_vote_immutable.sql", "utf8").toLowerCase();
const index = readFileSync("index.html", "utf8");

assert.ok(sql.includes("alter table public.basepay_dilemma_votes enable row level security"));
assert.ok(sql.includes("revoke all on table public.basepay_dilemma_votes from public, anon, authenticated"));
assert.ok(publicVote.includes("security invoker") && publicVote.includes("authenticated_voter") && publicVote.includes("p_voter_id is distinct from authenticated_voter"));
assert.ok(ukDateGuard.includes("timezone('europe/london', now())") && ukDateGuard.includes("extract(hour from local_now) < 7"), "Server voting must use the active UK dilemma day and 07:00 rollover.");
assert.ok(ukDateGuard.includes("p_dilemma_date is distinct from active_dilemma_date"), "The server must reject every historical or future vote.");
assert.ok(resetGuard.includes("alter table public.basepay_dilemma_vote_locks enable row level security"));
assert.ok(resetGuard.includes("grant insert (dilemma_date, voter_id)"));
assert.ok(resetGuard.includes("grant delete on public.basepay_dilemma_votes to authenticated"));
assert.ok(resetGuard.includes("voters can delete their own current dilemma vote"));
assert.ok(publicVote.includes("basepay_dilemma_vote_locks") && publicVote.includes("not exists"), "Reset must remove a vote without allowing a second vote that day.");
assert.ok(immutableGuard.includes("grant select (choice) on public.basepay_dilemma_votes to authenticated") && publicVote.includes("on conflict (dilemma_date, voter_id) do nothing") && !publicVote.includes("do update set choice"), "The first vote must be immutable for the day.");
assert.ok(publicResults.includes("security invoker"));
assert.ok(sql.includes("revoke all on function public.basepay_dilemma_vote(date, smallint, uuid) from public, anon"));
assert.ok(sql.includes("grant execute on function public.basepay_dilemma_vote(date, smallint, uuid) to authenticated"));
assert.ok(sql.includes("grant execute on function public.basepay_dilemma_results(date) to anon, authenticated"));
assert.ok(sql.includes('create policy "voters can read their own dilemma votes"'));
assert.ok(sql.includes('create policy "public can read dilemma aggregates"'));
assert.ok(sql.includes("security definer") && sql.includes("set search_path = ''"), "The private aggregate trigger must retain a fixed search path.");
assert.ok(!publicVote.includes("security definer") && !publicResults.includes("security definer"));

assert.ok(client.includes("signInAnonymously"), "Shared guest votes must use Supabase anonymous identities.");
assert.ok(client.includes("select('choice')") && client.includes("maybeSingle()"), "The browser must restore its own saved choice after local state is cleared.");
assert.ok(client.includes("p_voter_id:id") && client.includes("async function voterId(db)") && client.includes("data.user?.is_anonymous"), "The vote RPC must receive an ID returned by Supabase anonymous authentication.");
assert.ok(!client.includes("crypto.randomUUID"), "Caller-chosen UUIDs must never be trusted as voter identities.");
assert.ok(client.includes("saved on this device") || client.includes("saved on this browser"), "Local guest voting must remain available.");
assert.ok(client.includes("normalizeBasePayDilemmaDate(requestedDate,activeDate)") && client.includes("const isCurrentDilemma=today===activeDate"), "A shared historical URL must never redefine the active dilemma.");
assert.ok(client.includes("if(!isCurrentDilemma||voteState?.reset||![0,1].includes(choice)"), "Historical dilemmas must be read-only in the client.");
assert.ok(client.includes("async function loadResults()") && client.includes("bp-dilemma-retry"), "Historical results and a visible retry path must be available.");
assert.ok(client.includes("saved?.synced===true") && client.includes("synced:true") && client.includes("await submitVote()"), "Locally saved votes must be retried until the server confirms them.");
assert.ok(client.includes("item.penny") && !client.includes("item.pip") && client.includes("Penny: "), "Daily Dilemma copy must use the single Penny mascot name.");
assert.ok(client.includes("return !isCurrentDilemma") && !client.includes("return readOnly"), "Low-volume historical results must not reference an out-of-scope variable.");
assert.ok(client.includes("today===yesterday") && client.includes("readOnly?activeDate:yesterday"), "Yesterday must be labelled correctly and archived links must offer today's dilemma.");
assert.ok(client.includes("Early votes are coming in") && !client.includes("voted so far"), "Small-sample share cards must not expose vote totals or percentages.");
assert.ok(client.includes("voteState.synced=true") && client.includes("choice,synced:false") && client.includes("choice:voteState.choice,synced:true"), "A vote is only marked counted after the server confirms it.");
assert.ok(client.includes("async function resetTodayVote()") && client.includes("basepay_dilemma_vote_locks") && client.includes("basepay_dilemma_votes") && client.includes("JSON.stringify({reset:true})"), "Reset must clear the shared vote while retaining the daily vote lock.");
assert.ok(index.includes("await window.BasePayDailyDilemma.resetTodayVote()") && index.includes("Your one vote for today remains used until tomorrow."), "The guest reset must wait for the vote reset and explain the one-vote lock.");
assert.ok(client.includes("shared vote split") || client.includes("Community split"), "The UI must explain when shared vote totals are unavailable or how they are sourced.");
assert.ok(!/leaderboard/i.test(client), "Daily Dilemma must not expose a public player leaderboard.");

console.log("BasePay Daily Dilemma identity, RLS and aggregate checks passed.");
