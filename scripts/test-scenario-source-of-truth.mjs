import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";

const completion = readFileSync("basepay-completion.js", "utf8");
const review = readFileSync("basepay-review-fixes.js", "utf8");
const html = readFileSync("index.html", "utf8");
const financialRules = readFileSync("basepay-financial-rules.js", "utf8");

const scenarioBlock = completion.match(/const scenarioData=(\{[\s\S]*?\n\});/);
assert.ok(scenarioBlock, "Completion must own the canonical scenario data.");
const scenarioData = vm.runInNewContext(`(${scenarioBlock[1]})`);

assert.deepEqual(Object.keys(scenarioData.youth).sort(), ["allowance", "parttime"]);
assert.deepEqual(Object.keys(scenarioData.adult).sort(), ["employed", "student"]);
for (const [mode, scenarios] of Object.entries(scenarioData)) {
  for (const [key, scenario] of Object.entries(scenarios)) {
    assert.ok(Number.isFinite(scenario.income) && scenario.income >= 0, `${mode}/${key} must have a valid monthly income.`);
    assert.ok(Number.isFinite(scenario.cash) && scenario.cash >= 0, `${mode}/${key} must have a valid starting balance.`);
    assert.ok(["allowance", "employment", "student"].includes(scenario.kind), `${mode}/${key} must have a supported scenario kind.`);
  }
}

assert.match(completion, /window\.BasePayScenarioOptions=scenarioData;/, "The UI must consume the canonical scenario data.");
assert.match(completion, /card\.onclick=\(\)=>startGame\(mode,select\.value\)/, "Each mode card must pass its selected scenario into the canonical startGame handler.");
assert.match(completion, /save\.startScenario=key;save\.cash=scenario\.cash;save\.monthlyGross=scenario\.income;/, "New saves must initialise from the selected scenario.");
assert.doesNotMatch(review, /window\.BasePayScenarioOptions\s*=/, "Review fixes must not redefine scenario data.");
assert.doesNotMatch(review, /startGame\s*=\s*async\s+function/, "Review fixes must not wrap the scenario start handler a second time.");
assert.doesNotMatch(review, /bp-start-scenario/, "Review fixes must not inject a second, conflicting scenario picker.");
assert.match(review, /function installSharedLinkLanding\(/, "Shared-link landing logic must have an accurate single-purpose name.");
assert.doesNotMatch(review, /installScenarioPicker/, "The removed scenario-picker helper name must not remain.");
assert.doesNotMatch(review, /defaultState\s*=\s*function/, "Review fixes must not wrap defaultState a second time.");
assert.ok(readFileSync("index.html", "utf8").includes("studentLoanPlan:'plan5'"), "The base state must own the default student-loan plan.");
assert.equal((html.match(/src="\/basepay-completion\.js"/g) || []).length, 1, "Completion logic must load exactly once.");
assert.equal((html.match(/src="\/basepay-review-fixes\.js"/g) || []).length, 1, "Review fixes must load exactly once.");

console.log("BasePay scenario data, selection, defaults and script ownership are consistent.");
