"use strict";
// Optional argument is the gate-rank/code/evidence directory from open-mathematics.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {cases, analyze, walk} = require("../research/decision-tree-learning/split-lab.js");

const delta = [[9, 3, 3, 0, 0, 0], [5, 3, 3, 2, 1, 2], [3, 5, 3, 3, 3, 1, 1]];
const prices = [[21, 15, 15, 13, 12, 12], [25, 21, 21, 21, 21, 20], [31, 33, 31, 31, 33, 30, 28]];
assert.equal(cases.length, prices.length);
if (process.argv[2]) {
  const read = name => fs.readFileSync(path.join(process.argv[2], name + ".jsonl"), "utf8")
    .trim().split("\n").map(line => JSON.parse(line));
  const records = [...read("splits"), ...read("dominance")];
  assert.deepEqual(cases.map(e => e.terms), records.map(r => r.positive));
  assert.deepEqual(prices, records.map(r => r.prices || r.excess_and_size.map(pair => pair[1])));
  assert.deepEqual(delta.slice(0, 2), records.slice(0, 2).map(r => r.excess_and_size.map(pair => pair[0])));
  assert.deepEqual(records[2].strictly_dominated_by[6], [5]);
}

let paths = 0;
for (const [j, example] of cases.entries()) {
  const r = analyze(example);
  const words = Array.from({length: 1 << example.n}, (_, x) => x);
  const oracle = x => +example.terms.some(t => (x | t) === x);
  // Count boundary points by *all* comparable assignments in each subcube.
  const extremal = xs => xs.filter(x => !xs.some(y => x !== y && oracle(x) === oracle(y)
    && ((x & y) === (oracle(x) ? y : x)))).length;
  assert.equal(r.count, extremal(words));
  assert.equal(r.cost, Math.min(...prices[j]));
  assert.deepEqual(r.choices.map(c => c.cost), prices[j]);
  assert.deepEqual(r.choices.map(c => c.delta), delta[j]);
  for (const c of r.choices) {
    const count = [0, 1].map(b => extremal(words.filter(x => (x >> c.i & 1) === b)));
    assert.deepEqual(count, [c.low.count, c.high.count]);
    const occurrences = [new Set(), new Set()];
    for (const word of words) {
      const {steps, label} = walk(c, word);
      const seen = new Set();
      assert.equal(steps[0][0], c.i);
      for (const [i, b] of steps) {
        assert(i >= 0 && i < example.n && !seen.has(i));
        seen.add(i);
        assert.equal(b, word >> i & 1);
      }
      assert.equal(label, oracle(word));
      occurrences[steps[0][1]].add(steps.map(step => step[1]).join(""));
      ++paths;
    }
    assert.deepEqual(occurrences.map(s => s.size), [c.low.cost, c.high.cost]);
    assert.equal(c.cost, c.low.cost + c.high.cost);
  }
  if (j === 2) {
    const differences = words.filter(x => x < 32).map(x => oracle(x | 32) - oracle(x | 64));
    assert(differences.every(d => d >= 0) && differences.includes(1));
  }
}
assert.equal(paths, 1664);
console.log("Passed all", paths, "root and input pairs, both branch counts and all boundary counts.");

// Run inside the site's regular multi-width browser check.
module.exports = async function checkFirstTest(page, width, noOverflow) {
  await page.goto(width === 390 ? "/research/" : "/");
  await page.locator("#decision-tree-learning").getByRole("link", {name: "Try a first test"}).click();
  await page.waitForURL("**/research/decision-tree-learning/#split-experiment");
  const lab = page.locator("#split-lab");
  await lab.waitFor({state: "visible"});
  await noOverflow();
  for (const [j, example] of cases.entries()) {
    const root = example.root;
    await page.selectOption("#split-choice", String(j));
    const trial = lab.getByRole("radio", {name: "Bit " + root + " first"});
    const total = page.locator("#split-total");
    assert(await trial.isChecked());
    assert.equal(await lab.getByRole("radio").count(), example.n);
    assert.equal(await total.innerText(), String(prices[j][root]));
    await trial.focus();
    await page.keyboard.press("ArrowDown");
    assert(await lab.getByRole("radio", {name: "Bit " + (root + 1) + " first"}).isChecked());
    assert.equal(await total.innerText(), String(Math.min(...prices[j])));
    assert.equal(await page.locator("#split-verdict").innerText(), "Optimal first test");
    const trail = page.locator("#split-path");
    const before = await trail.innerText();
    await lab.getByRole("checkbox", {name: "Input bit " + (root + 1)}).click();
    assert.notEqual(await trail.innerText(), before);
    if (j === 2) await lab.locator("summary").click();
    await noOverflow();
    if (process.env.PAPER_SCREENS && j === ({320:1, 390:2, 768:0, 1440:2})[width]) {
      if (j > 0) await trial.click();
      await lab.screenshot({path: path.join(process.env.PAPER_SCREENS, "split-" + width + ".png")});
    }
  }
  console.log(width, "px, all first tests, keyboard navigation and input paths passed");
};
