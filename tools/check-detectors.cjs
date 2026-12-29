"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.join(__dirname, "../research/cqc-2x3");
const { detectorSample } = require(path.join(dir, "detectors.js"));
const source = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const code = fs.readFileSync(path.join(dir, "detectors.js"), "utf8");
const view = source.split('<section id="qubit-detectors">')[1].split("</section>")[0];
assert.match(source, /<script src="detectors\.js" defer><\/script>/);
for (const path of ["lean/POVM.md","paper/measurement.pdf","paper/arxiv/measurement.tar.gz"]) {
  assert(view.includes("857b780d8195cdf7e851efc2903c8c57dda42cad/problems/cqc-2x3/" + path));
}
assert.match(view, /min="0" max="100" value="50" step="1"/);
assert.match(view, /min="1" max="19" value="5" step="1"/);
const fields = new Map();
for (const match of view.matchAll(/id="detector-([a-z-]+)"([^>]*)>([^<]*)/g)) {
  const [, key, attrs, body] = match;
  assert(!fields.has(key));
  const fieldsAtStart = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1],m[2]]));
  fields.set(key, {
    textContent: body, ...fieldsAtStart,
    addEventListener(event, fn) { this[event] = fn; },
    setAttribute(attr, value) { this[attr] = String(value); },
    focus() { this.focused = true; }
  });
}
const item = key => fields.get(key);
const buttons = [...view.matchAll(/<button type="button" data-step="(-?\d+)">/g)].map(m => ({
  dataset:{step:m[1]},addEventListener(event, fn){ this[event] = fn; }
}));
assert.deepEqual(buttons.map(b=>b.dataset.step), ["1","5","19"]);
item("presets").querySelectorAll = () => buttons;
const snapshot = () => ["retained","other","ceiling","signal","symmetric","limit","summary",
  "value","prior","errors"].map(x => [item(x).textContent,item(x).value]);
const fallback = snapshot();
vm.runInNewContext(code, {document: {getElementById(id) {return item(id.replace(/^detector-/, ""));}}});
assert.equal(item("controls").hidden, false);
assert.deepEqual(snapshot(), fallback);
for (const x of [NaN, 2.5, "30", null, -1, 101]) assert.throws(() => detectorSample(x,1), RangeError);
for (const x of [NaN, 2.5, "10", null, -1, 0, 20]) assert.throws(() => detectorSample(1,x), RangeError);

// Read the two marginal sums and all four cells of each joint table.
// This computation uses neither binary entropy differences nor the display code.
function independent(p, falsePositive, truePositive) {
  const t = [[(1-p)*(1-falsePositive),(1-p)*falsePositive],
             [p*(1-truePositive),p*truePositive]];
  const rows = [t[0][0]+t[0][1],t[1][0]+t[1][1]];
  const cols = [t[0][0]+t[1][0],t[0][1]+t[1][1]];
  let info=0, entropy=0;
  for (const j of [0,1]) {
    entropy-=rows[j]*Math.log2(rows[j]);
    for (const i of [0,1]) if (t[j][i]>0) {
      info+=t[j][i]*Math.log2(t[j][i]/(rows[j]*cols[i]));
    }
  }
  return info/entropy;
}
let max=0;
for (let d=0;d<=100;d++) for (let r=1;r<=19;r++) {
  item("level").value=String(d);
  item("exponent").value=String(r);
  item(r%2?"level":"exponent").input();
  const bound = 2*d/(100+d);
  const flip = (10-Math.sqrt(d))/20;
  const p=1/(2**r), q=independent(p,0,bound), s=independent(p,flip,1-flip);
  const a=+item("signal").value, b=+item("symmetric").value;
  max=Math.max(max,Math.abs(a-q),Math.abs(b-s));
  assert(max<1e-8);
  assert(a>=0 && b>=0 && a<=bound+1e-10 && b<=d/100+1e-10);
  assert(Math.abs(+item("limit").value-bound)<1e-14);
  assert.equal(item("retained").textContent,(100*q).toFixed(1)+"%");
  assert.equal(item("other").textContent,(100*s).toFixed(1)+"%");
  assert.equal(item("value").textContent,(d/100).toFixed(2));
  assert.equal(item("exponent")["aria-valuetext"],"1 in " + (2**r).toLocaleString("en-US"));
}
for (const button of buttons) {
  button.click();
  assert(item("exponent").focused);
  assert.equal(+item("exponent").value,+button.dataset.step);
  assert.equal(+item("level").value,50);
}
console.log("All 1,919 detector settings passed independent joint-table comparisons. Largest error",max);
