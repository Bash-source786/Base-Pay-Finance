import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const values = new Map();
const localStorage = {
  getItem: key => values.has(key) ? values.get(key) : null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: key => values.delete(key),
};
const sessionValues = new Map();
const sessionStorage = {
  getItem: key => sessionValues.has(key) ? sessionValues.get(key) : null,
  setItem: (key, value) => sessionValues.set(key, String(value)),
  removeItem: key => sessionValues.delete(key),
};
const window = {
  basepayIsGuestSave: save => !!save && ["adult", "youth"].includes(save.mode) && Number.isFinite(Number(save.day)),
};
const document = {
  addEventListener() {},
  getElementById() { return null; },
};
const context = { window, document, localStorage, sessionStorage, structuredClone, setTimeout, clearTimeout };
vm.runInNewContext(readFileSync("basepay-cloud.js", "utf8"), context);

const youth = { mode: "youth", day: 4, cash: 210 };
const adult = { mode: "adult", day: 7, cash: 1450 };
const cloud = window.BasePayCloud;

assert.equal(Object.keys(cloud.activateGuest("youth")).length, 0);
cloud.enqueue(youth);
assert.equal(Object.keys(cloud.activateGuest("adult")).length, 0);
cloud.enqueue(adult);
assert.equal(cloud.activateGuest("youth").save.cash, 210);
assert.equal(cloud.activateGuest("adult").save.cash, 1450);
assert.notEqual(values.get("basepayGuestSave:youth:v1"), values.get("basepayGuestSave:adult:v1"));

cloud.resetGuest();
assert.equal(values.has("basepayGuestSave:youth:v1"), false);
assert.equal(values.has("basepayGuestSave:adult:v1"), false);

values.set("basepayGuestSave:v1", JSON.stringify(youth));
assert.equal(Object.keys(cloud.activateGuest("adult")).length, 0);
assert.equal(cloud.activateGuest("youth").save.cash, 210);
assert.equal(values.has("basepayGuestSave:v1"), false);
assert.equal(values.has("basepayGuestSave:youth:v1"), true);

console.log("Youth and Adult guest saves remain separate, legacy saves migrate safely, and reset clears both.");
