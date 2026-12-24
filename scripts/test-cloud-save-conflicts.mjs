import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync("basepay-cloud.js", "utf8");
const html = readFileSync("index.html", "utf8");

function makeCloud(initialRow) {
  const db = { row: structuredClone(initialRow) };
  const statusElement = { textContent: "", style: {} };
  const localStore = new Map();
  const client = {
    from() {
      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle: async () => ({ data: db.row ? structuredClone(db.row) : null, error: null }),
              };
            },
          };
        },
        insert: async payload => {
          if (db.row) return { error: { code: "23505" } };
          db.row = { save_data: structuredClone(payload.save_data), updated_at: "2026-12-21T00:00:00.000Z" };
          return { error: null };
        },
        update(payload) {
          return {
            eq() {
              return {
                eq(_column, expectedUpdatedAt) {
                  return {
                    select: async () => {
                      if (!db.row || db.row.updated_at !== expectedUpdatedAt) return { data: [], error: null };
                      db.row = { ...db.row, ...structuredClone(payload) };
                      return { data: [{ updated_at: payload.updated_at }], error: null };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  };
  const window = {};
  runInNewContext(source, {
    window,
    document: {
      addEventListener() {},
      getElementById: id => id === "bp-save-status" ? statusElement : null,
    },
    localStorage: {
      getItem: key => localStore.get(key) ?? null,
      setItem: (key, value) => localStore.set(key, value),
      removeItem: key => localStore.delete(key),
    },
    sessionStorage: {
      getItem: () => null,
      setItem() {},
      removeItem() {},
    },
    structuredClone,
    setTimeout: () => 1,
    clearTimeout() {},
  });
  return { cloud: window.BasePayCloud, db, statusElement, client, localStore };
}

const user = { id: "11111111-1111-4111-8111-111111111111" };
const original = { mode: "adult", day: 1, cash: 100 };
const localChange = { mode: "adult", day: 2, cash: 150 };
const remoteChange = { mode: "adult", day: 2, cash: 200 };

const conflict = makeCloud({
  save_data: { version: 2, slots: [original, null, null] },
  updated_at: "2026-12-21T00:00:00.000Z",
});
await conflict.cloud.activate(user, conflict.client);
conflict.cloud.selectFile(0);
conflict.db.row.save_data.slots[0] = remoteChange;
conflict.db.row.updated_at = "2026-12-21T00:01:00.000Z";
conflict.cloud.enqueue(localChange);
await conflict.cloud.flush();
assert.equal(conflict.db.row.save_data.slots[0].cash, 200, "A concurrent same-slot update must not be overwritten.");
assert.match(conflict.statusElement.textContent, /changed on another device/i, "The user must be told how to resolve a same-slot conflict.");

const recovery = conflict.cloud.getConflictBackup();
assert.equal(recovery.sourceSlot, 0);
assert.equal(recovery.mode, "adult");
assert.equal(recovery.day, 2);
await conflict.cloud.beforeSignOut();
conflict.cloud.logout();
await conflict.cloud.activate(user, conflict.client);
assert.ok(conflict.cloud.getConflictBackup(), "The local recovery copy must survive sign-out and sign-in.");
await conflict.cloud.keepConflictBackup();
assert.equal(conflict.db.row.save_data.slots[0].cash, 150, "Explicit recovery restores the local version to cloud.");
assert.equal(conflict.cloud.getConflictBackup(), null, "Successful recovery clears the local conflict copy.");

const newFileConflict = makeCloud({
  save_data: { version: 2, slots: [original, null, null] },
  updated_at: "2026-12-21T00:00:00.000Z",
});
await newFileConflict.cloud.activate(user, newFileConflict.client);
newFileConflict.cloud.selectFile(1);
newFileConflict.db.row.save_data.slots[1] = { mode: "youth", day: 1, cash: 25 };
newFileConflict.db.row.updated_at = "2026-12-21T00:01:00.000Z";
await assert.rejects(newFileConflict.cloud.createFile(localChange), /started on another device/i);
assert.equal(newFileConflict.cloud.getConflictBackup().sourceSlot, 1, "A concurrently-created save must preserve the local new file.");
assert.equal(newFileConflict.db.row.save_data.slots[1].cash, 25, "A concurrent new cloud file must not be overwritten.");
await newFileConflict.cloud.beforeSignOut();
newFileConflict.cloud.logout();
await newFileConflict.cloud.activate(user, newFileConflict.client);
await newFileConflict.cloud.keepConflictBackup();
assert.equal(newFileConflict.db.row.save_data.slots[1].cash, 150, "Explicit recovery should restore the preserved new file.");

const discard = makeCloud({
  save_data: { version: 2, slots: [original, null, null] },
  updated_at: "2026-12-21T00:00:00.000Z",
});
await discard.cloud.activate(user, discard.client);
discard.cloud.selectFile(0);
discard.db.row.save_data.slots[0] = remoteChange;
discard.db.row.updated_at = "2026-12-21T00:01:00.000Z";
discard.cloud.enqueue(localChange);
await discard.cloud.flush();
assert.ok(discard.cloud.getConflictBackup(), "The local version must be preserved before the user chooses the cloud copy.");
await discard.cloud.discardConflictBackup();
assert.equal(discard.cloud.getConflictBackup(), null);
assert.equal(discard.cloud.selectFile(0).cash, 200, "Choosing the cloud copy must reload the latest remote state.");

const reorderedKeys = makeCloud({
  save_data: { version: 2, slots: [original, null, null] },
  updated_at: "2026-12-21T00:00:00.000Z",
});
await reorderedKeys.cloud.activate(user, reorderedKeys.client);
reorderedKeys.cloud.selectFile(0);
reorderedKeys.db.row.save_data.slots[0] = { cash: 100, day: 1, mode: "adult" };
reorderedKeys.db.row.updated_at = "2026-12-21T00:01:00.000Z";
reorderedKeys.cloud.enqueue(localChange);
await reorderedKeys.cloud.flush();
assert.equal(reorderedKeys.db.row.save_data.slots[0].cash, 150, "JSONB key ordering alone must not trigger a false conflict.");

const merged = makeCloud({
  save_data: { version: 2, slots: [original, null, null] },
  updated_at: "2026-12-21T00:00:00.000Z",
});
await merged.cloud.activate(user, merged.client);
merged.cloud.selectFile(0);
merged.db.row.save_data.slots[1] = { mode: "youth", day: 5, cash: 40 };
merged.db.row.updated_at = "2026-12-21T00:01:00.000Z";
merged.cloud.enqueue(localChange);
await merged.cloud.flush();
assert.equal(merged.db.row.save_data.slots[0].cash, 150, "The current slot should save when only another slot changed.");
assert.equal(merged.db.row.save_data.slots[1].cash, 40, "Changes to other save slots must be preserved.");
assert.equal(merged.statusElement.textContent, "Saved to cloud ✓");

assert.ok(html.includes('id="save-files-recovery"'), "The account save screen must provide a recovery area.");
assert.ok(html.includes("renderCloudSaveRecovery();"), "Account save files must show any preserved local recovery copy.");
assert.ok(html.includes("keepConflictBackup()") && html.includes("discardConflictBackup()"), "Users must be able to choose local recovery or the cloud copy.");

process.stdout.write("BasePay cloud save conflict tests passed.\\n");
