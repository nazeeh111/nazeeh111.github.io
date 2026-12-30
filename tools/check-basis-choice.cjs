"use strict";

// Recompute both displays from signal amplitudes. Use the two nonzero
// eigenvalues of the joint state and count all empty rows and columns as zero.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../research/cqc-2x3/index.html"), "utf8");
const block = source.match(/<section id="basis-choice">([\s\S]*?)<\/section>/)[1];
const sum = xs => xs.reduce((a,b) => a+b, 0);
const entropy = p => -sum(p.map(x => x ? x * Math.log2(x) : 0));
const information = rows => {
  const p = rows.map(sum);
  const q = rows[0].map((_,j) => sum(rows.map(row => row[j])));
  return entropy(p) + entropy(q) - entropy(rows.flat());
};
assert.match(block, /name="tilt-basis" id="tilt-off" checked/);
assert.match(block, /name="tilt-basis" id="tilt-on"/);
const total = entropy([2/3, 1/3, 0, 0, 0, 0]);
const displays = [...block.matchAll(/<div class="tilt-view" id="(tilt-[a-z]+)">([\s\S]*?)<\/dl>/g)];
assert.deepEqual(displays.map(m => m[1]), ["tilt-rotated", "tilt-aligned"]);
for (const [,name,html] of displays) {
  const tilted = name === "tilt-rotated";
  const [c, s] = tilted ? [20, 1] : [1, 0];
  const scale = c*c+s*s;
  const columns = [[c, s], [-s, c]];
  const weights = [2/3, 1/3];
  const Q = [0,1].map(i => [...columns.map((col,j) => weights[j]*col[i]**2/scale), 0]);
  const R = [1,-1].map(sign => {
    const p = sum(columns.map(([a,b],j) => weights[j]*(a+sign*b)**2/(2*scale)));
    return [p/3, p/3, p/3];
  });
  const data = [...html.matchAll(/<td[^>]*>(\d+)<\/td>/g)].map(m => Number(m[1]));
  assert.equal(sum(data), 1203);
  assert.deepEqual(data, Q.flat().map(x => Math.round(x*1203)));
  const first = information(Q), second = information(R), gap = total-first-second;
  assert(Math.abs(second) < 1e-14);
  if (tilted) assert(gap > 23/1203 && Math.abs(gap-.0243289746331145) < 2e-15);
  else assert(Math.abs(gap) < 1e-14);
  const text = [...html.matchAll(/<dd>([\d.]+) bits<\/dd>/g)].map(m => m[1]);
  assert.deepEqual(text, [first.toFixed(5), "0", tilted ? gap.toFixed(5) : "0"]);
}
console.log("Checked both qubit basis choices and gaps for the same rank-two state.");
