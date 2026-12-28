"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "../research/cqc-2x3");
const { workedState } = require(path.join(root, "worked.js"));
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const code = fs.readFileSync(path.join(root, "worked.js"), "utf8");
const sum = list => list.reduce((a,b) => a+b, 0);
const close = (x,y) => assert(Math.abs(x-y) < 1e-13, x + " vs " + y);
const entropy = list => -sum(list.map(p => p === 0 ? 0 : p*Math.log2(p)));
assert.match(html, /<script src="worked.js" defer><\/script>/);
// Each preset must be findable by name alongside the other article controls.
for (const name of ["Figure 1 example", "Paper example", "Pure state", "Classical record"]) {
  assert.equal(html.split(">"+name+"</button>").length, 2, name);
}
const nodes = new Map();
for (const [,tag,id] of html.matchAll(/<([^>]+?\bid="(worked[-\w]*)"[^>]*)>/g)) {
  assert(!nodes.has(id), "duplicate ID "+id);
  nodes.set(id, {
    hidden: /\bhidden\b/.test(tag), value: tag.match(/value="(\d+)"/)?.[1],
    style: { setProperty(key,value) { this[key] = value; } },
    events: {}, addEventListener(ev, handler) { this.events[ev] = handler; },
    setAttribute(key, value) { this[key] = value; },
    focus() { this.focused = true; },
  });
}
const get = id => { assert(nodes.has(id), id); return nodes.get(id); };
const n = id => get("worked-"+id);
assert(n("controls").hidden);
vm.runInNewContext(code, {document: { getElementById: get }});
assert(!n("controls").hidden);
const slider = n("slider");
assert.equal(slider.value, "50");
assert.equal(n("gap").textContent, "0.09544");
assert.deepEqual(workedState(50).cells, ["6/24","3/24","3/24","2/24","5/24","5/24"]);
close(workedState(50).gap, Math.log2(6912/3125)/12);
for (let t = 0; t <= 100; ++t) {
  // Compute the Born probabilities directly from the two occupied amplitudes
  // of a Hadamard/Fourier product vector and the equal diagonal entries.
  const v = workedState(t);
  const eigen = [(100+t)/200, (100-t)/200, 0, 0, 0, 0];
  assert.equal(eigen.filter(x => x === 0).length, t === 100 ? 5 : 4);
  close(sum(eigen),1);
  const a = 1/Math.sqrt(6);
  const table = [1,-1].map(sign => [0,1,2].map(j => {
    const angle = 2*Math.PI*j/3;
    const re = sign*Math.cos(angle)*a;
    const im = sign*Math.sin(angle)*a;
    return (a*a + re*re + im*im)/2 + (t/100)*a*re;
  }));
  const col = [0,1,2].map(j => table[0][j]+table[1][j]);
  col.forEach(x => close(x, 1/3));
  const mutual = entropy(table.map(sum)) + entropy(col) - entropy(table.flat());
  const original = entropy([.5,.5]) + entropy([.5,.5,0]) - entropy(eigen);
  close(v.total, original);
  close(v.second, mutual);
  close(v.gap, original - 1 - mutual);
  assert.equal(v.gap === 0, t === 0);
  assert.equal(v.second === 0, t === 0);
  if (t > 0) assert(v.gap > workedState(t-1).gap);
  slider.value = String(t);
  slider.events.input();
  assert.equal(n("value").value, (t/100).toFixed(2));
  assert.equal(slider["aria-valuetext"], n("value").value);
  table.flat().forEach((p,j) => {
    const cell = n("cell-"+j);
    const [num,den=1] = cell.textContent.split("/").map(Number);
    close(num/den, p);
    assert.equal(cell.textContent, v.cells[j]);
    close(parseFloat(cell.style["--shade"])/100,p);
  });
  close(sum(v.weights), 1200);
  for (const key of ["total","second","gap"]) {
    assert.equal(n(key).textContent, v[key] === 0 ? "0" : v[key].toFixed(5));
  }
  for (const [key,amount] of [["q",1],["r",mutual],["gap",original-1-mutual]]) {
    close(parseFloat(n("bar-"+key).style.width)/100,amount/original);
  }
}
for (const [btn,step,label] of [["record",0,/Equality/],["reference",50,/3\/4/],["pure",100,/five eigenvalues/i]]) {
  slider.focused = false;
  n(btn).events.click();
  assert(slider.focused);
  assert.equal(slider.value,String(step));
  assert.match(n("note").textContent,label);
}
for (const v of [-1,0.01,101,"50",null,NaN]) assert.throws(() => workedState(v),RangeError);
console.log("Checked 101 states against direct Born probabilities, entropies, the zero cases and all three presets.");
