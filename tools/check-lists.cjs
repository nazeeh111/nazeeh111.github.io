"use strict";
// Run node tools/check-lists.cjs from the Pages checkout.
const assert = require("node:assert/strict");
const {prices, result, tree, follow} =
  require("../research/decision-tree-learning/test-lists/lists.js");

const pairs = [[4,4],[1,1],[1,1],[-5,3],[1,1],[3,-5],[-1,-1],[-2,-2]];
for (let i = 0; i < pairs.length; i++) {
  const [p, q] = pairs[i];
  const word = i.toString(2).padStart(3, "0").split("").reverse().join("");
  assert.deepEqual(result(i), {p, q, pq: p*q, word});
}

let best = Infinity, scalar = Infinity;
for (let i = 0; i < 27; ++i) {
  const w = [i%3, Math.floor(i/3)%3, Math.floor(i/9)];
  const gaps = prices(w);
  assert.equal(gaps.total, w[0]+w[1]+w[2]);
  const ab = w[0]+w[1], ac = w[0]+w[2], bc = w[1]+w[2];
  const first = ab < 2 ? 3 : ac < 2 ? 5 : 0;
  assert.equal(gaps.product, first);
  assert.equal(gaps.all, first || (bc < 2 ? 6 : 0));
  if (!gaps.all) best = Math.min(best, gaps.total);
  if (!gaps.product) scalar = Math.min(scalar, gaps.total);
}
assert.equal(best, 3);
assert.equal(scalar, 2);
assert.deepEqual(prices([2,0,0]), {total:2, all:6, product:0});

let leaves = 0, depth = 0;
const seen = new Set();
function visit(node, fixed, height) {
  if (!Array.isArray(node)) {
    assert(node === 0 || node === 1);
    leaves++;
    depth = Math.max(depth, height);
    return;
  }
  assert(!seen.has(node));
  seen.add(node);
  const [i, lo, hi] = node;
  assert(node.length === 3 && Number.isInteger(Math.log2(i)) && i >= 1 && i <= 128 && !(fixed & i));
  visit(lo, fixed | i, height + 1);
  visit(hi, fixed | i, height + 1);
}
visit(tree, 0, 0);
assert.equal(leaves, 66);
assert.equal(seen.size, 65);
assert.equal(depth, 8);

// Independently form all minimal positive inputs and use only containment.
const primes = [];
for (const pair of [3,12,48,192]) {
  for (let bit=1; bit<=128; bit*=2) if (!(pair & bit)) primes.push(pair | bit);
}
assert.equal(new Set(primes).size, 24);
const truth = Array.from({length:256}, (_, x) => primes.some(p => (p & x) === p));
const cache = new Map();
function smallest(a, b) {
  if (truth[a] === truth[b]) return 1;
  const key = 256*a + b;
  if (!cache.has(key)) {
    let n = Infinity;
    for (let i=1; i <= 128; i*=2) {
      if ((a^b) & i) n = Math.min(n, smallest(a, b^i) + smallest(a|i, b));
    }
    cache.set(key, n);
  }
  return cache.get(key);
}
assert.equal(smallest(0, 255), 49);
for (let x=0; x<=255; x++) {
  const {lamp, answer, path, skip} = follow(x);
  assert.equal(lamp, truth[x]);
  assert.equal(answer, lamp);
  const all = path.map(([letter]) => letter).concat(skip);
  assert.equal(all.sort().join(""), "abcdefgh");
  let row = tree;
  for (const [letter, high] of path) {
    const bit = 1 << "abcdefgh".indexOf(letter);
    assert.equal(high, !!(x & bit));
    assert.equal(row[0], bit);
    row = row[high ? 2 : 1];
  }
  assert.equal(row, Number(lamp));
}
const relevant = primes.filter(p => (p & 169) === 1);
assert.deepEqual(relevant, [7,19,67]);
assert.equal(relevant.reduce((u,v) => u & v), 3);
console.log({inputs:8, prices:27, best:best/2, product:scalar/2, settings:256, leaves, depth, minimum:smallest(0,255)});

const location = "/research/decision-tree-learning/test-lists/";
module.exports = async function checkLists(page, width, url = location) {
  const text = id => page.locator("#" + id).innerText();
  const fits = async () => assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll("figure")].every(f => f.scrollWidth <= f.clientWidth)),
    "An experiment overflows at width " + width
  );
  await page.goto(url);
  await fits();
  assert.equal(await text("now"), "At 011");
  assert.equal(await text("pq"), "+1");
  await page.getByRole("button", {name: "Reset to 000"}).click();
  await page.getByRole("button", {name: "Flip a", exact: true}).press("Space");
  await page.getByRole("button", {name: "Flip c", exact: true}).click();
  assert.equal(await text("now"), "At 101");
  assert.equal(await text("pq"), "−15");
  await page.locator("#single").click();
  assert.equal(await text("total"), "1");
  assert.match(await text("all"), /Flipping b and c/);
  assert.match(await text("product"), /protected on all/);
  await page.locator("#price-a").press("ArrowLeft");
  assert.equal(await text("total"), "½");
  assert.match(await text("product"), /unprotected/);
  await fits();
  await page.locator("#equal").click();
  assert.equal(await text("total"), "1½");
  await page.locator("#abe").click();
  assert.equal(await text("result"), "Lamp on · Tree on");
  await page.getByRole("button", {name:"Switch a", exact:true}).click();
  assert.equal(await text("result"), "Lamp off · Tree off");
  assert(await page.locator("#trace li").count() > 0);
  await fits();
  console.log(width, "px, signs, prices and lamp trace passed");
};
module.exports.plain = async function checkPlain(page, url = location) {
  await page.goto(url);
  for (const id of ["flips-panel", "cost-panel", "lamp-panel"])
    assert(await page.locator("#" + id).isHidden());
  assert.match(await page.locator("main").innerText(), /counted each bit twice/);
};
