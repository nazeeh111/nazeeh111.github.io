"use strict";
// Compare both highlighted inputs and the mass of every branch. The
// reference expands the two families from switch names alone.
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const here = join(__dirname, '..', 'research', 'decision-tree-learning', 'saved-question');
const {describe, nameOf, lane} = require(join(here, "trace.js"));
const raw = readFileSync(join(here, "examples.js"), "utf8");
const prefix = "const TRACES = ";
assert(raw.startsWith(prefix) && raw.endsWith(";\n"));
const data = JSON.parse(raw.slice(prefix.length, -2));
if (process.argv[2]) {
  const saved = readFileSync(process.argv[2], "utf8").trim().split("\n").map(x => JSON.parse(x));
  assert.deepEqual(data, saved);
}
assert.equal(data.length, 12);
const seen = new Set();

function policy(width, pair, bit) {
  function long(k) {
    if (!bit(k + "x")) return false;
    for (let j = 0; j < width - 1; ++j) if (!bit(k + j)) return false;
    return true;
  }
  if (!bit("Az") && !bit("Bz")) {
    long("A");
    long("B");
    if (bit(pair + "1") && bit(pair + "b1")) return true;
  }
  for (const k of ["A","B"]) {
    if (long(k)) return true;
    for (let j = 0; j < width - 1; ++j) {
      if (j === 0 || j === 2) {
        if (bit(k + "z") && bit(k + j)) return true;
      } else if (bit(k + j) && bit(k + "b" + j)) return true;
    }
  }
  return false;
}

let examined = 0;
for (const ex of data) {
  const {width, limit, pair, paths} = ex;
  assert([4,288].includes(width) && [8,9,10].includes(limit) && ["A","B"].includes(pair));
  seen.add([width, limit, pair].join("/"));
  assert.equal(ex.bits, 4*width-4);
  assert.equal(ex.initial, 2*width);
  assert.equal(ex.left, ex.initial-6);

  // Ten independent replies model 1,024 equally likely uniform events.
  const totals = [0,0,0];
  const leaves = new Set();
  for (let word = 0; word < 1024; ++word) {
    const memo = new Map();
    let code = "";
    const interrupted = Symbol();
    function bit(id) {
      if (!memo.has(id)) {
        if (memo.size === limit) throw interrupted;
        const v = word >> memo.size & 1;
        memo.set(id, v);
        code += v;
      }
      return memo.get(id);
    }
    let label;
    try { label = +policy(width, pair, bit); }
    catch (e) { if (e !== interrupted) throw e; label = 2; }
    totals[label]++;
    leaves.add(code);
    examined++;
  }
  assert.deepEqual(ex.units, totals);
  assert.equal(ex.leaves, leaves.size);
  const result = describe(ex);
  assert.equal(paths.length, 2);
  for (const [i,p] of paths.entries()) {
    const early = i ? "B" : "A", late = i ? "A" : "B";
    const ones = new Set(["Ax","Bx","A1","B1","Ab1","Bb1",late+"0"]);
    const memo = new Map();
    assert.equal(policy(width, pair, id => {
      const v = +ones.has(id);
      memo.set(id, v);
      return v;
    }), true);
    assert.equal(memo.size, 9 + (early === pair));
    assert.equal(p.answer, memo.size > limit ? null : 1);
    assert.deepEqual(p.raw, Array.from(memo).slice(0, limit));
    assert.equal(p.saved, late);
    assert.equal(p.early, early);
    const route = result.paths[i];
    assert.equal(route.done, p.answer === 1);
    assert.equal(route.cached, p.saved === pair);
    assert.equal(route.known, i ? "b" : "b′");
    if (route.cached) assert(route.one.startsWith("Reuse "));
    if (route.done) assert(route.two.startsWith(p.raw.length + " · Ask "));
    assert.equal(nameOf(pair+"b1"), pair === "A" ? "d" : "d′");
    const svg = lane(route, i);
    assert(svg.includes('role="img"') && svg.includes(route.verdict));
    assert(!svg.includes("undefined"));
  }
}
assert.equal(seen.size, 12);
console.log("Verified", seen.size, "settings,", 2*seen.size, "paths and", examined, "uniform reply sequences.");

// The reset event fires while the old controls are still selected. The
// browser can run a microtask checkpoint before restoring their defaults.
function testReset() {
  const defaults = {width:"4", limit:"9", pair:"A"};
  let selected = defaults;
  const controls = {};
  const listeners = {};
  const later = [];
  const document = {getElementById(id) {return controls[id] ??= {};}};
  document.getElementById("choices").addEventListener = (event, fn) => {listeners[event] = fn;};
  document.getElementById("bar").children = [{style:{}}, {style:{}}, {style:{}}];
  require("node:vm").runInNewContext(readFileSync(join(here, "trace.js"), "utf8"), {
    TRACES:data, document, FormData:class {get(name) {return selected[name];}},
    queueMicrotask:fn => fn(), setTimeout:fn => later.push(fn)
  });
  const view = () => [controls.which.textContent, controls.measure.textContent,
    controls.paths.innerHTML, controls.legend.innerHTML, controls.strips.innerHTML];
  const initial = view();
  assert.match(initial[1], /185 paths/);
  for (const ex of data) {
    selected = {width:String(ex.width), limit:String(ex.limit), pair:ex.pair};
    listeners.change();
    assert(controls.measure.textContent.includes("has " + ex.leaves + " paths"));
    listeners.reset();
    selected = defaults;
    for (const fn of later.splice(0)) fn();
    assert.deepEqual(view(), initial, "Reset left the previous results visible");
  }
}
testReset();
