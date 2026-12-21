import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261221170000_secure_dilemma_voting.sql", "utf8").toLowerCase();
const client = readFileSync("basepay-daily-dilemma.js", "utf8");

assert.match(migration, /security invoker[\s\S]*?set search_path = ''[\s\S]*?p_voter_id is distinct from \(select auth\.uid\(\)\)/);
assert.match(migration, /revoke all on function public\.basepay_dilemma_vote\(date, smallint, uuid\) from public, anon/);
assert.match(migration, /grant execute on function public\.basepay_dilemma_vote\(date, smallint, uuid\) to authenticated/);
assert.match(migration, /grant execute on function public\.basepay_dilemma_results\(date\) to anon, authenticated/);
assert.match(migration, /create table if not exists public\.basepay_dilemma_counts/);
assert.match(migration, /after insert or update or delete on public\.basepay_dilemma_votes/);
assert.match(migration, /create policy "dilemma users read own vote"/);
assert.match(migration, /create policy "daily dilemma totals are public"/);
assert.match(migration, /security definer/);
assert.ok(!/create or replace function public\.basepay_dilemma_(?:vote|results)[\s\S]*?security definer/.test(migration));

assert.ok(!client.includes("function voterId("), "Client-generated anonymous IDs must not be trusted as voter identities.");
assert.ok(client.includes("const {data:{user}}=await db.auth.getUser()"), "Shared votes must use a verified Supabase session.");
assert.ok(client.includes("p_voter_id:user.id"), "The vote RPC must receive the verified account ID.");
assert.ok(client.includes("Saved on this device"), "Guest voting must remain local.");
assert.ok(client.includes("Community split from signed-in votes"), "The aggregate must be described as signed-in votes only.");
assert.ok(client.includes("Penny: “"), "Daily Dilemma mascot label must match Penny branding.");

process.stdout.write("BasePay Daily Dilemma security tests passed.\n");
