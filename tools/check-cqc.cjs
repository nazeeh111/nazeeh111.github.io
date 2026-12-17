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
