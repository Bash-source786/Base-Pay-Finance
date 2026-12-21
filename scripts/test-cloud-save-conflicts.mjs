import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync("basepay-cloud.js", "utf8");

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
  return { cloud: window.BasePayCloud, db, statusElement };
}

const user = { id: "11111111-1111-4111-8111-111111111111" };
const original = { mode: "adult", day: 1, cash: 100 };
const localChange = { mode: "adult", day: 2, cash: 150 };
const remoteChange = { mode: "adult", day: 2, cash: 200 };

const conflict = makeCloud({
  save_data: { version: 2, slots: [original, null, null] },
  updated_at: "2026-12-21T00:00:00.000Z",
});
await conflict.cloud.activate(user, conflict.cloud ? conflict : null).catch(() => {});
