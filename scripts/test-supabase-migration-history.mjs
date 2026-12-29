import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = path => readFileSync(path, "utf8");
const config = read("supabase/config.toml");
const migrationDir = "supabase/migrations";
const migrationFiles = readdirSync(migrationDir).filter(file => file.endsWith(".sql")).sort();
const expectedMigrations = [
  "20261114095439_create_basepay_account_saves.sql",
  "20261216224253_basepay_daily_dilemma_v1.sql",
  "20261218131909_skysource_private_cloud_snapshot_store.sql",
  "20261218131945_skysource_cloud_snapshot_storage.sql",
  "20261218140837_skysource_multitenant.sql",
  "20261218141051_skysource_restrict_client_grants.sql",
  "20261218171316_skysource_railway_runtime.sql",
  "20261218171524_skysource_runtime_fk_indexes.sql",
  "20261218171547_skysource_runtime_owner_index.sql",
  "20261218171815_skysource_runtime_identity_sequences.sql",
  "20261218171941_skysource_server_only_rls.sql",
  "20261220072145_skysource_automations_v1.sql",
  "20261220074216_skysource_sports_favourites.sql",
  "20261221161515_restrict_public_rls_auto_enable.sql",
  "20261221161547_basepay_save_payload_limits.sql",
  "20261221161912_penny_chat_durable_rate_limits.sql",
  "20261221162313_penny_chat_rate_limit_least_privilege.sql",
  "20261223173646_skysource_invites.sql",
  "20261223174550_secure_basepay_daily_dilemma_votes.sql",
  "20261223174703_replace_aggregate_view_with_rls_table.sql",
  "20261223174725_grant_rls_scoped_vote_reads.sql",
  "20261223175011_maintain_aggregates_on_vote_deletion.sql",
  "20261225001901_basepay_least_privilege_account_tables.sql",
  "20261226132021_basepay_signup_consent_and_age_gate.sql",
  "20261226132208_basepay_signup_consent_current_terms_version.sql",
  "20261225121507_basepay_dilemma_uk_date_guard.sql",
  "20261225122804_basepay_dilemma_reset_lock.sql",
  "20261225130000_basepay_dilemma_reset_lock.sql",
  "20261225123720_basepay_dilemma_vote_immutable.sql",
  "20261225133000_basepay_dilemma_vote_immutable.sql",
  "20261225124419_remove_retired_penny_chat_storage.sql",
  "20261226140000_basepay_signup_consent_and_age_gate.sql",
  "20261226141500_basepay_signup_consent_current_terms_version.sql",
].sort();

const accountSaves = read(`${migrationDir}/20261114095439_create_basepay_account_saves.sql`);
const saveLimits = read(`${migrationDir}/20261221161547_basepay_save_payload_limits.sql`);
const rls = read(`${migrationDir}/20261221161515_restrict_public_rls_auto_enable.sql`);
const rateLimit = read(`${migrationDir}/20261221161912_penny_chat_durable_rate_limits.sql`);
const leastPrivilege = read(`${migrationDir}/20261221162313_penny_chat_rate_limit_least_privilege.sql`);
const dilemmaV1 = read(`${migrationDir}/20261216224253_basepay_daily_dilemma_v1.sql`);
const secureVotes = read(`${migrationDir}/20261223174550_secure_basepay_daily_dilemma_votes.sql`);
const aggregateTable = read(`${migrationDir}/20261223174703_replace_aggregate_view_with_rls_table.sql`);
const aggregateDeletion = read(`${migrationDir}/20261223175011_maintain_aggregates_on_vote_deletion.sql`);
const penny = read("supabase/functions/penny-chat/index.ts");
const leastPrivilegeAccountTables = read(`${migrationDir}/20261225001901_basepay_least_privilege_account_tables.sql`);
const dilemmaUkDateGuard = read(`${migrationDir}/20261225121507_basepay_dilemma_uk_date_guard.sql`);
const dilemmaResetLock = read(`${migrationDir}/20261225130000_basepay_dilemma_reset_lock.sql`);
const dilemmaVoteImmutable = read(`${migrationDir}/20261225133000_basepay_dilemma_vote_immutable.sql`);
const retiredPennyChat = read(`${migrationDir}/20261225124419_remove_retired_penny_chat_storage.sql`);
const signupConsent = read(`${migrationDir}/20261226140000_basepay_signup_consent_and_age_gate.sql`);
const currentConsentVersion = read(`${migrationDir}/20261226141500_basepay_signup_consent_current_terms_version.sql`);
const auth = read("basepay-auth.js");
const terms = read("terms.html");
const privacy = read("privacy.html");

assert.ok(config.includes('project_id = "vemddzmdagamlvbiorvq"'), "Supabase config must point to the shared BasePay/SkySource project.");
assert.ok(config.includes("[functions.penny-chat]") && config.includes("verify_jwt = true"), "Penny's disabled endpoint must retain JWT gateway verification.");
assert.deepEqual(migrationFiles, expectedMigrations, "Local migration files must exactly match all 31 migrations applied to the shared remote project.");
assert.ok(accountSaves.includes("create table if not exists public.basepay_saves") && accountSaves.includes("enable row level security"), "Account-save creation and RLS must remain in the original migration.");
assert.ok(saveLimits.includes("jsonb_typeof(save_data) = 'object'") && saveLimits.includes("octet_length(save_data::text) <= 2000000"), "Account save payloads must remain bounded at the database boundary.");
assert.ok(rls.includes("revoke all on function public.rls_auto_enable() from public, anon, authenticated"), "The exposed RLS helper must remain inaccessible to browser roles.");
assert.ok(rateLimit.includes("security definer") && rateLimit.includes("penny_chat_consume_limit"), "The original rate-limit migration must remain intact in migration order.");
assert.ok(leastPrivilege.includes("alter function public.penny_chat_consume_limit(text, integer) security invoker") && leastPrivilege.includes("to service_role"), "The later migration must harden the rate-limit RPC and grant only the service role.");
assert.ok(dilemmaV1.includes("basepay_dilemma_vote") && dilemmaV1.includes("revoke all on function"), "The original Daily Dilemma vote RPC migration must remain present.");
assert.ok(secureVotes.includes("auth.uid()") && secureVotes.includes("security invoker"), "Daily Dilemma votes must use verified Supabase identities and invoker security.");
assert.ok(aggregateTable.includes("basepay_dilemma_aggregates") && aggregateTable.includes("enable row level security"), "Daily Dilemma aggregate storage must remain RLS-protected.");
assert.ok(aggregateDeletion.includes("after insert or update or delete") && aggregateDeletion.includes("return old"), "Aggregate counts must remain correct when votes are deleted.");
assert.ok(dilemmaUkDateGuard.includes("timezone('Europe/London', now())") && dilemmaUkDateGuard.includes("p_dilemma_date is distinct from active_dilemma_date"), "Daily Dilemma voting must be restricted to the current UK date.");
assert.ok(dilemmaResetLock.includes("basepay_dilemma_vote_locks") && dilemmaResetLock.includes("grant delete on public.basepay_dilemma_votes to authenticated") && dilemmaResetLock.includes("not exists"), "Daily Dilemma reset must clear the visible vote while retaining the one-vote-per-day lock.");
assert.ok(dilemmaVoteImmutable.includes("grant select (choice) on public.basepay_dilemma_votes to authenticated") && dilemmaVoteImmutable.includes("on conflict (dilemma_date, voter_id) do nothing"), "Daily Dilemma votes must be immutable and the guest may read only their own choice.");
assert.ok(retiredPennyChat.includes("drop function if exists public.penny_chat_consume_limit") && retiredPennyChat.includes("drop table if exists private.penny_chat_rate_limits"), "The retired chat rate-limit storage and RPC must be removed.");
assert.ok(signupConsent.includes("create table if not exists public.basepay_signup_consents") && signupConsent.includes("enable row level security") && signupConsent.includes("basepay_record_signup_consent"), "BasePay signup consent must be recorded by a database trigger in a private RLS-protected table.");
assert.ok(signupConsent.includes("basepay_age_13_confirmed") && signupConsent.includes("basepay_terms_accepted"), "BasePay account creation must require both age confirmation and Terms acceptance.");
assert.ok(currentConsentVersion.includes("basepay_terms_version") && currentConsentVersion.includes("'2026-12-26'"), "The database consent record must match the current Terms version.");
assert.ok(auth.includes('id="bp-age-confirm"') && auth.includes('id="bp-terms-confirm"'), "Signup must show separate minimum-age and Terms confirmations.");
assert.ok(auth.includes("ageConfirm.required = next === 'signup'") && auth.includes("termsConfirm.required = next === 'signup'"), "Age and Terms confirmations must be mandatory only during signup.");
assert.ok(auth.includes("basepay_terms_accepted:true") && auth.includes("basepay_age_13_confirmed:true") && auth.includes("basepay_terms_version:'2026-12-26'"), "Signup must submit the current version and both attestations to the database trigger.");
assert.ok(terms.includes("people aged 13 and over") && terms.includes("Last updated: 26 December 2026"), "BasePay Terms must state the 13+ eligibility and current version date.");
assert.ok(privacy.includes("version of the Terms you accepted") && privacy.includes("at least 13"), "BasePay Privacy Notice must explain the consent record.");
assert.ok(leastPrivilegeAccountTables.includes("revoke all on table public.profiles, public.user_progress from anon") && leastPrivilegeAccountTables.includes("revoke truncate, references, trigger") && leastPrivilegeAccountTables.includes("alter default privileges"), "Account tables must deny anonymous access and dangerous table privileges.");
assert.ok(penny.includes("PENNY_AI_DISABLED") && penny.includes("status: 410") && !penny.includes("OPENAI_API_KEY") && !penny.includes("api.openai.com"), "Penny AI must remain intentionally unavailable without a configured, tested production secret.");

console.log("BasePay shared Supabase migration parity, account-table privileges, database limits and disabled-AI safeguards passed.");
