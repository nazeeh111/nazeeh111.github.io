"use strict";
// Optional argument is the JSON from three-inputs/example.py.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {tree, rows} = require("../research/decision-tree-learning/depth-lab.js");

if (process.argv[2]) {
  const fixture = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  assert.equal(tree, fixture.tree);
  assert.deepEqual(rows, fixture.rows);
}

function oracle(x) {
  if ((x & 15) === 15) return true;
  for (let i = 0; i < 4; ++i) {
    const triple = (x >> (4 + i*3)) & 7;
    if (x & (1 << i) && [3, 5, 6, 7].includes(triple)) return true;
  }
  return false;
}

let cursor = 0;
function parse(mask) {
  const c = tree[cursor++];
  if ("01".includes(c)) return Number(c);
  assert.match(c, /^[a-p]$/);
  const bit = 1 << (c.charCodeAt(0) - 97);
  assert.equal(mask & bit, 0);
  return [bit, parse(mask | bit), parse(mask | bit)];
}
const root = parse(0);
assert.equal(cursor, tree.length);
const reference = Array.from({length: 14}, (_, depth) =>
  ({depth, leaves: new Set(), wrong: 0, open: 0}));
for (let x = 0; x < 65536; ++x) {
  const label = oracle(x);
  let t = root, code = 1;
  for (const row of reference) {
    row.leaves.add(code);
    if (Array.isArray(t)) {
      ++row.open;
      if (label) ++row.wrong;
      const edge = Number(Boolean(x & t[0]));
      code = 2 * code + edge;
      t = t[1 + edge];
    } else {
      assert.equal(t, +label);
    }
  }
}
assert.deepEqual(rows, reference.map(r => [r.depth, r.leaves.size, r.wrong, r.open]));
assert.equal(rows.find(r => r[3] <= 4096)[0], 10);
assert.deepEqual(rows[10], [10, 264, 1792, 3584]);
assert.deepEqual(rows[13], [13, 416, 0, 0]);
console.log("All 65,536 labels, leaf counts and early stops checked at all 14 depths.");

module.exports = async function checkDepth(page, width, noOverflow) {
  await page.goto(width === 390 ? "/research/" : "/");
  await page.locator("#decision-tree-learning").getByRole("link", {name: "Try stopping early"}).click();
  await page.waitForURL("**/research/decision-tree-learning/#signed-subcubes");
  const lab = page.locator("#depth-lab");
  await lab.waitFor({state: "visible"});
  const slider = lab.getByRole("slider", {name: /Maximum tests/});
  assert.equal(await slider.inputValue(), "10");
  const pct = a => +(a / 655.36).toFixed(2) + "%";
  async function check(d) {
    const [ , leaves, errors, open] = rows[d];
    assert.equal(await slider.inputValue(), String(d));
    assert.equal(await page.locator("#depth-bars .chosen span").innerText(), String(d));
    assert.equal(await page.locator("#depth-leaves").innerText(), String(leaves));
    assert.equal(await page.locator("#depth-errors").innerText(), pct(errors));
    assert.equal(await page.locator("#depth-open").innerText(), pct(open));
    const text = await page.locator("#depth-result").innerText();
    assert(text.includes(errors.toLocaleString("en-US") + " of the 65,536"));
    assert(text.includes(open.toLocaleString("en-US") + " stop early."));
    assert(text.endsWith(d === 13 ? "Every path finishes." :
      d < 10 ? "Above the early stopping budget." : "Within the early stopping budget."));
    await noOverflow();
  }
  await check(10);
  await slider.focus();
  await page.keyboard.press("Home");
  await check(0);
  for (let d = 1; d <= 13; ++d) {
    await page.keyboard.press("ArrowRight");
    await check(d);
    if (process.env.PAPER_SCREENS && d === ({320: 9, 390: 13, 768: 6, 1440: 10})[width]) {
      await lab.screenshot({path: path.join(process.env.PAPER_SCREENS, "depth-" + width + ".png")});
    }
  }
  await page.locator("#depth-bars > div").nth(10).click();
  await check(10);
  console.log(width, "px, depth slider, keyboard, bar choice and counts passed");
};
