"use strict";
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const here = join(__dirname, "..", "research", "decision-tree-learning", "hidden-scan");
const {all, observe, recover} = require(join(here,"scan.js"));

// Check against a literal scan. This procedure does not know the rank
// formula, and filters orders by the raw answers without using totals.
function runLimit(line,limit) {
  return Array.from("ABCD", off => {
    let visits = 0;
    for (const bit of line) {
      visits++;
      if (bit === off) break;
    }
    return visits > limit;
  });
}
assert.equal(new Set(all).size,24);
let tested = 0, answers = 0;
for (const line of all) {
  assert.equal([...line].sort().join(""),"ABCD");
  for (let mask = 0; mask < 8; mask++) {
    const limits = [1,2,3].filter(n => mask & (1 << (n-1)));
    const rows = limits.map(n => runLimit(line,n));
    assert.deepEqual(rows,limits.map(n => observe(line,n)));
    const result = recover(rows);
    const truth = all.filter(t => limits.every((n,j) =>
      runLimit(t,n).every((v,i) => rows[j][i] === v)));
    assert.deepEqual(result.surviving,truth);
    if (mask === 7) assert.equal(result.groups.join(""),line);
    answers += 4*limits.length;
    tested++;
  }
}

// Drive the actual event handlers, including all 24 new boxes and
// clearing a finished table, even on builds with no browser installed.
const nodes = {};
function node(key) {
  return nodes[key] ??= {
    attrs:{}, handlers:{}, dataset:{},
    addEventListener(tag,fn) {this.handlers[tag] = fn;},
    setAttribute(tag,s) {this.attrs[tag] = s;},
    click() {this.handlers.click();}
  };
}
const controls = [1,2,3].map(k => {node(k).dataset.limit = String(k);return node(k);});
const document = {getElementById:node,querySelectorAll: () => controls};
require("node:vm").runInNewContext(readFileSync(join(here,"scan.js"),"utf8"),{document});
assert.equal(node("remaining").textContent,"4 possible orders");
assert.equal(node("count").textContent,"4 tests");
assert.match(node("sequence").innerHTML,/A · C/);
assert.match(node("sequence").innerHTML,/B · D/);
const seen = new Set();
for (let trial = 0; trial < 24; trial++) {
  node("reset").click();
  assert.equal(node("count").textContent,"0 tests");
  assert.equal(node("remaining").textContent,"24 possible orders");
  for (const n of [2,1,3]) node(n).click();
  assert.equal(node("remaining").textContent,"Only one order fits");
  assert.equal(node("count").textContent,"12 tests");
  const solution = node("list").innerHTML.match(/<li>([ABCD]{4})<\/li>/)[1];
  if (trial === 0) assert.equal(solution,"CADB");
  assert.equal(node("sequence").attrs["aria-label"],[...solution].join(", then "));
  seen.add(solution);
  node(3).click();
  assert.equal(node("remaining").textContent,"2 possible orders");
  node("shuffle").click();
  assert.equal(node("count").textContent,"0 tests");
}
assert.equal(seen.size,24);
console.log("Verified",tested,"tables,",answers,"answers and",seen.size,"orders.");
