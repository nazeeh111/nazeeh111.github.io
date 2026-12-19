"use strict";

// Independent Shannon entropy and spectral checks for every slider setting.
const assert = require("node:assert/strict");
const { compareGaps } = require("../research/cqc-2x3/gap.js");
const sum = p => p.reduce((a, b) => a + b, 0);
const S = p => -sum(p.map(x => x === 0 ? 0 : x * Math.log2(x)));
const close = (x, y) => assert(Math.abs(x - y) < 5e-14, x + " versus " + y);
for (let step = 0; step <= 35; step++) {
  const { a, total, measured, first, bound, gap } = compareGaps(step);
  close(a, step / 100);
  const rows = first.map(p => [p, 1/8, 1/8]);
  const u = rows.map(sum);
  const v = rows[0].map((_, i) => rows[0][i] + rows[1][i]);
  assert(rows.flat().every(p => p > 0));
  close(sum(u), 1);
  close(u[0] - u[1], a);
  close(measured, 2 * (S(u) + S(v) - S(rows.flat())));
  const spectrum = [0, 0];
  for (const sign of [-1, 1]) {
    const s = a * Math.sqrt(4 + sign * 4 * Math.sqrt(5) / 3);
    spectrum.push((1 - s) / 4, (1 + s) / 4);
  }
  close(sum(spectrum), 1);
  assert(spectrum.slice(2).every(x => x > 0));
  const p = (1 + Math.sqrt(2 * a * a)) / 2;
  close(total, S([p, 1 - p]) + 1 - S(spectrum));
  close(gap, total - measured);
  assert(total < 0.25 && measured >= 0);
  assert(bound <= gap);
  if (step) assert(gap > 0);
  else assert(gap === 0 && bound === 0);
  if (step === 20) {
    const q = gap * Math.LN2, l = bound * Math.LN2;
    assert(q > .0011856 && q < .0011857);
    assert(l > -.00001429 && l < -.00001428);
  }
}
for (const n of [-1, 1.2, 36, NaN, "20"]) assert.throws(() => compareGaps(n), RangeError);
console.log("Checked all 36 settings, including equality and the certified signs at 0.20.");

// Exercise the event handlers from the served script against the element IDs
// and slider limits in the actual article. This checks the DOM contract only.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const directory = path.join(__dirname, "../research/cqc-2x3");
const markup = fs.readFileSync(path.join(directory, "index.html"), "utf8");
const nodes = new Map();
for (const [, tag, name] of markup.matchAll(/<([^>]*?\bid="([^"]+)"[^>]*)>/g)) {
  assert(!nodes.has(name));
  nodes.set(name, {
    style: {}, listeners: {}, hidden: /\bhidden\b/.test(tag),
    value: tag.match(/\bvalue="([^"]*)"/)?.[1],
    addEventListener(type, handler) { this.listeners[type] = handler; },
    setAttribute(attribute, value) { this[attribute] = value; },
    focus() { this.focused = true; },
  });
}
const element = id => {
  assert(nodes.has(id), "Missing element " + id);
  return nodes.get(id);
};
assert.match(markup, /src="gap\.js" defer/);
assert.match(markup, /id="strength" min="0" max="35" value="20" step="1"/);
assert.equal(element("reader").hidden, true);
vm.runInNewContext(fs.readFileSync(path.join(directory, "gap.js"), "utf8"),
                   {document: {getElementById: element}});
assert.equal(element("reader").hidden, false);
const slider = element("strength");
assert.equal(element("actual").textContent, "0.00171047 bit");
assert.equal(element("bound").textContent, "−0.00002061 bit");
for (let step = 35; step >= 0; step--) {
  slider.value = String(step);
  slider.listeners.input();
  assert.equal(slider["aria-valuetext"], (step / 100).toFixed(2));
  assert.equal(element("chosen").value, slider["aria-valuetext"]);
  close(Number(element("p0").textContent) + Number(element("p1").textContent), 0.5);
  const width = name => parseFloat(element(name + "-bar").style.width);
  assert(width("total") <= 100 && width("total") >= width("measured"));
  assert.doesNotMatch(element("actual").textContent, /NaN/);
}
assert.equal(element("actual").textContent, "0 bit");
element("reset").listeners.click();
assert.equal(slider.value, "20");
assert.equal(slider.focused, true);
assert.equal(element("chosen").value, "0.20");
assert.equal(element("p0").textContent, "0.350");
console.log("Checked initialization, live values, bar extents and reset against the article.");
// Reconstruct the two signal laws from the eigenvector of the actual
// weighted projections. Evaluate mutual information as a KL sum. Using
// log1p here preserves the common signal contribution even for p < 2^-53.
const { exclusion } = require("../research/cqc-2x3/exclusion.js");
for (let weight = 0; weight <= 100; weight++) {
  const a = weight / 100, b = 1 - a;
  const top = (1 + Math.sqrt(1 - 8 * a * b / 3)) / 2;
  const s = top - 2 * b / 3, t = b * Math.SQRT2 / 3;
  const norm = Math.hypot(s, t);
  const v = [s / norm, t / (Math.SQRT2 * norm), t / (Math.SQRT2 * norm)];
  const sumV = sum(v);
  v.forEach((x, k) => close((k ? 0 : a * x) + b * sumV / 3, top * x));
  close(sum(v.map(x => x * x)), 1);
  close(v[1] - v[2], 0);
  const Q = v.map(x => x * x);
  const R = [0, 1, 2].map(j => {
    const w = k => 2 * Math.PI * j * k / 3;
    return (sum(v.map((x,k) => x * Math.cos(w(k)))) ** 2 +
            sum(v.map((x,k) => x * Math.sin(w(k)))) ** 2) / 3;
  });
  close(sum(R), 1);
  close(Q[1], Q[2]);
  close(R[1], R[2]);
  close(a * Q[0] + b * R[0], top);
  let previous = 0;
  for (let e = 1; e <= 128; e++) {
    const p = 2 ** -e;
    const chi = p * e - (1 - p) * Math.log1p(-p) / Math.LN2;
    function readout(law) {
      let info = p * law[0] * e;
      for (const rare of law.slice(1)) {
        const logAverage = Math.log1p(p * (2 * rare - 1));
        info -= (1 - p) / 2 * logAverage / Math.LN2;
        if (rare > 0) info += p * rare * (Math.log(2 * rare) - logAverage) / Math.LN2;
      }
      return info;
    }
    const x = exclusion(weight, e);
    close(x.q, Q[0]);
    close(x.r, R[0]);
    close(x.chi / chi, 1);
    close(x.Q / chi, readout(Q) / chi);
    close(x.R / chi, readout(R) / chi);
    close(x.limit, top);
    close(x.ratio, (a * readout(Q) + b * readout(R)) / chi);
    assert(x.ratio >= previous - 1e-14 && x.ratio <= x.limit + 1e-14);
    if (a * b > 0) assert(x.ratio < x.limit);
    previous = x.ratio;
  }
}
for (const pair of [[-1,2],[1.2,1],[101,1],[1,0],[40,1.1],[20,129],[0,NaN],["0",5]]) {
  assert.throws(() => exclusion(...pair), RangeError);
}
assert.match(markup, /src="exclusion\.js" defer/);
assert.equal(element("trade-reader").hidden, true);
vm.runInNewContext(fs.readFileSync(path.join(directory, "exclusion.js"), "utf8"),
                   {document: {getElementById: element}});
assert.equal(element("trade-reader").hidden, false);
assert.equal(element("trade-ratio").textContent, "0.738524");
const rarity = element("rarity"), weights = element("q-weight");
rarity.value = "128";
rarity.listeners.input();
assert.equal(element("trade-ratio").textContent, "0.785014");
weights.value = "0";
weights.listeners.input();
assert.equal(element("trade-ratio").textContent, "1.000000");
assert.equal(element("r-share-bar").style.width, "100%");
element("restore-signals").listeners.click();
assert.equal(weights.focused, true);
assert.equal(weights.value, "50");
assert.equal(rarity.value, "8");
assert.equal(element("trade-limit").textContent, "0.788675");
console.log("Checked 12,928 qutrit settings from separate spectral and KL calculations and exercised both controls.");

// Check the probability cutoff independently using the more likely outcome.
// For each setting the larger probability is (1 + |mean|) / 2.
const { classifyBias } = require("../research/cqc-2x3/biases.js");
const xChance = element("prob-x"), zChance = element("prob-z");
assert.match(markup, /src="biases\.js" defer/);
for (const name of ["prob-x", "prob-z"]) {
  assert(markup.includes('id="' + name + '" min="0" max="100" value="80" step="1"'));
}
assert.equal(element("bias-reader").hidden, true);
vm.runInNewContext(fs.readFileSync(path.join(directory, "biases.js"), "utf8"),
                   { document: { getElementById: element } });
assert.equal(element("bias-reader").hidden, false);
assert.equal(element("bias-sum").textContent, "1.20");
const categories = new Set();
for (let i = 0; i <= 100; i++) {
  for (let j = 0; j <= 100; j++) {
    const a = Math.max(i, 100-i), b = Math.max(j, 100-j);
    // For the qubit with vanishing unmeasured mean, the determinant
    // scaled by 10,000 is a(100-a) - (b-50)^2.
    const determinant = a * (100-a) - (b-50)**2;
    const outcome = determinant < 0 ? "outside" : !determinant ? "pure" :
      a + b >= 160 ? "threshold" : a === 50 || b === 50 ? "fair" :
      Math.max(a,b) <= 55 ? "central" : Math.max(a,b) <= 60 ? "moments" : "undecided";
    const info = classifyBias(i,j);
    assert.equal(info.result, outcome);
    assert.equal(info.x, 2*(a-50));
    assert.equal(info.z, 2*(b-50));
    assert.equal(info.sum, 2*(a+b-100));
    categories.add(info.result);
    xChance.value = String(i);
    zChance.value = String(j);
    (j % 2 ? xChance : zChance).listeners.input();
    assert.equal(element("bias-note").textContent, info.explanation);
    assert.equal(element("bias-sum").textContent, (info.sum/100).toFixed(2));
    assert.equal(element("abs-x").textContent, (info.x/100).toFixed(2));
    assert.equal(element("abs-z").textContent, (info.z/100).toFixed(2));
    assert.equal(element("bias-point").cx, String(info.x));
    assert.equal(element("bias-point").cy, String(100-info.z));
    assert.equal(element("shown-x").value, i + "%");
    assert.equal(element("shown-z").value, j + "%");
    assert.equal(xChance["aria-valuetext"], i + " percent");
    assert.equal(zChance["aria-valuetext"], j + " percent");
  }
}
assert.equal(categories.size, 7);
assert.match(markup, /d="M0 100V80H20V100Z"/);
assert.match(markup, /d="M0 100V90H10V100Z"/);
for (const a of [45,55]) {
  for (const b of [45,55]) assert.equal(classifyBias(a,b).result, "central");
}
assert.equal(classifyBias(44,55).result, "moments");
assert.equal(classifyBias(45,56).result, "moments");
for (const a of [40,60]) {
  for (const b of [40,60]) assert.equal(classifyBias(a,b).result, "moments");
}
assert.equal(classifyBias(39,60).result, "undecided");
assert.equal(classifyBias(40,61).result, "undecided");
assert.equal(classifyBias(60,50).result, "fair");
element("moment-bias").listeners.click();
assert.equal(xChance.value, "60");
assert.equal(zChance.value, "60");
assert.equal(element("bias-guide").d, "M0 80 H20 V100");
assert.match(element("bias-note").textContent, /40% and 60%/);
assert.equal(classifyBias(50,55).result, "fair");
element("near-bias").listeners.click();
assert.equal(xChance.value, "55");
assert.equal(zChance.value, "55");
assert.equal(element("bias-guide").d, "M0 90 H10 V100");
assert.match(element("bias-note").textContent, /45% and 55%/);
for (const arg of [-1,101,0.1,NaN,Infinity,null,"80"]) {
  assert.throws(() => classifyBias(arg,80), RangeError);
  assert.throws(() => classifyBias(80,arg), RangeError);
}
element("reset-bias").listeners.click();
assert.equal(xChance.value, "80");
assert.equal(zChance.value, "80");
assert.equal(xChance.focused, true);
assert.equal(element("bias-guide").d, "M0 40 H60 V100");
assert.match(element("bias-note").textContent, /1\/40,000/);
console.log("Checked 10,201 pairs of binary probabilities, disk membership, both probability squares and the bias threshold.");
