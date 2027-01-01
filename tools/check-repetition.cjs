"use strict";

// node check.cjs in the standalone demo. On Pages run node tools/check-repetition.cjs.
const assert = require("node:assert/strict");
const {fits, ballot, start} = require("../research/decision-tree-learning/repetition/votes.js");

function inspect(tree, past = 0, seen = new Set()) {
  if (!Array.isArray(tree)) {
    assert(tree === 0 || tree === 1);
    return 1;
  }
  assert.equal(tree.length, 3);
  const [i, low, high] = tree;
  assert(!seen.has(tree));
  seen.add(tree);
  assert([1, 2, 4, 8, 16].includes(i));
  assert(!(i & past));
  return inspect(low, past | i, seen) + inspect(high, past | i, seen);
}

let num = 0, local = 0;
for (const [j, fit] of fits.entries()) {
  const wrong = [];
  const stats = [[51,45,2,10],[111,105,6,6],[221,315,20,0],[221,315,20,0]][j];
  assert.deepEqual([fit.states, fit.splits, inspect(fit.tree), fit.wrong.length], stats);
  assert.equal(fit.leaves, stats[2]);
  for (let x = 0; x < 32; ++x) {
    const out = ballot(x, j);
    const bits = [1,2,4,8,16].map(k => Number(Boolean(k & x)));
    assert.equal(out.digits, bits.join(""));
    const pop = bits.reduce((a,b) => a + b);
    const y = Number(pop >= 3);
    const predicted = j === 0 ? bits[0] : j === 1 ? Number(bits[0]+bits[1]+bits[2] >= 2) : y;
    assert.deepEqual([out.approvals, out.actual, out.prediction, out.correct],
                     [pop, y, predicted, predicted === y]);
    if (predicted !== y) wrong.push(x);
    let ptr = fit.tree;
    for (const [name, value] of out.steps) {
      const i = "ABCDE".indexOf(name);
      assert.equal(ptr[0], 1 << i);
      assert.equal(value, bits[i]);
      ptr = ptr[1+value];
    }
    assert.equal(ptr, predicted);
    if (j === 0 && pop - bits[3] === 2) {
      ++num;
      if (x % 8 === 1) ++local;
    }
  }
  assert.deepEqual(wrong, fit.wrong);
}
assert.deepEqual([num,local], [12,2]);
assert.deepEqual(fits[2], fits[3]);

// Exhaust the public controls, including every highlighted path.
class Element {
  constructor() { this.handlers = {}; this.children = []; this.hidden = true; }
  addEventListener(name, h) { this.handlers[name] = h; }
  append(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  setAttribute(name, value) { this[name] = value; }
  querySelector(sel) { assert.equal(sel, "span"); return this.span ||= {}; }
}
const elements = {}, radios = fits.map((_, i) => Object.assign(new Element(), {value: String(i)}));
const get = id => elements[id] ||= new Element();
start({getElementById:get, createElement:() => new Element(), querySelectorAll:() => radios});
assert(!get("lab").hidden);
assert.equal(get("verdict").textContent, "Majority Yes · Tree No");
for (let i = 0; i < radios.length; ++i) {
  radios.forEach((r,j) => { r.checked = i === j; });
  radios[i].handlers.change();
  const boxes = get("grid").children;
  assert.equal(boxes.length, 32);
  for (const [k, b] of boxes.entries()) {
    b.handlers.click();
    const digits = k.toString(2).padStart(5, "0");
    const out = ballot(parseInt([...digits].reverse().join(""), 2), i);
    assert.equal(b.textContent, digits + (out.correct ? " ✓" : " ×"));
    assert.equal(boxes.filter(btn => btn["aria-pressed"] === "true").length, 1);
    assert.equal(b["aria-pressed"], "true");
    assert.deepEqual(get("path").children.map(c => c.textContent),
      out.steps.map(([person, v]) => person + (v ? " Yes" : " No")));
    for (let j = 0; j < 5; ++j) {
      const control = get("vote-" + j);
      assert.equal(control.span.textContent, digits[j] === "1" ? "Yes" : "No");
      control.handlers.click();
      assert.equal(boxes[k ^ (16 >> j)]["aria-pressed"], "true");
      control.handlers.click();
    }
  }
  get("reset").handlers.click();
  assert.equal(boxes[19]["aria-pressed"], "true");
}
console.log("Four learned trees, 128 paths, 640 single flips, 12 deciding ballots and 2 in the selected row.");

const location = "/research/decision-tree-learning/repetition/";
module.exports = async function check(page, width, url = location) {
  const text = id => page.locator("#" + id).innerText();
  const fitsViewport = async () => assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll("figure, fieldset, table")].every(f => f.scrollWidth <= f.clientWidth + 1)),
    "Overflow at width " + width
  );
  await page.goto(url);
  await fitsViewport();
  assert.equal(await text("verdict"), "Majority Yes · Tree No");
  assert.equal(await page.locator("#grid button").count(), 32);
  assert.equal(await page.locator("#grid .miss").count(), 6);
  await page.getByRole("button", {name:"Vote D", exact:true}).press("Space");
  assert.equal(await text("verdict"), "Majority No · Tree No");
  await page.locator("#reset").click();
  await page.locator('input[value="2"][name="share"]').check();
  assert.equal(await text("verdict"), "Majority Yes · Tree Yes");
  assert.equal(await page.locator("#path li").count(), 5);
  assert.equal(await page.locator("#grid .miss").count(), 0);
  await page.locator("#grid button").first().click();
  assert.equal(await text("verdict"), "Majority No · Tree No");
  await page.locator('input[value="0"][name="share"]').check();
  assert.equal(await page.locator("#grid .miss").count(), 10);
  assert.equal(await page.locator("#path li").count(), 1);
  await page.locator('input[value="3"][name="share"]').check();
  assert.equal(await text("score"), "20 leaves · 0 errors in 32 ballots");
  await page.locator("details summary").click();
  assert(await page.locator("details a").isVisible());
  await fitsViewport();
  console.log(width, "px, voting controls and full ballot map passed");
};
module.exports.plain = async function plain(page, url = location) {
  await page.goto(url);
  assert(await page.locator("#lab").isHidden());
  assert.equal(await page.locator("tbody tr").count(), 4);
  assert.match(await page.locator("main").innerText(), /one sixth/);
};
