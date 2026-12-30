"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.join(__dirname, "../research/cqc-2x3");
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const js = fs.readFileSync(path.join(dir, "radius.js"), "utf8");
const { readoutProfile } = require(path.join(dir, "radius.js"));
assert.match(html, /<script src="radius\.js" defer><\/script>/);
const view = html.split('<section id="biased-readout">')[1].split("</section>")[0];
for (const p of ["paper/readout.pdf", "paper/arxiv/readout.tar.gz", "lean/Readout.md"]) {
  assert(view.includes("14ffd840f47f30de6d491fc54043f9cc04d4ef61/problems/cqc-2x3/" + p));
}
assert.match(view,/type="range" min="0" max="500" step="1" value="250"/);
const controls = new Map();
for (const m of view.matchAll(/id="limit-([a-z-]+)"([^>]*)>([^<]*)/g)) {
  const [,key,attrs,body] = m;
  assert(!controls.has(key));
  const values = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(k=>[k[1], k[2]]));
  controls.set(key,{
    textContent:body, ...values,
    addEventListener(event, fn) { this[event]=fn; },
    setAttribute(key, val) { this[key]=String(val); },
    focus() { this.focused=true; }
  });
}
const at = key => controls.get(key);
const buttons = [...view.matchAll(/<button type="button" data-level="(\d+)"/g)].map(m=>({
  dataset:{level:m[1]}, addEventListener(event, fn) { this[event]=fn; },
  setAttribute(key, val) { this[key]=String(val); }
}));
assert.deepEqual(buttons.map(b=>b.dataset.level),["6000","8510","9990","9999"]);
at("presets").querySelectorAll = () => buttons;
const labels = () => ["x","z","bits","share-value","now","best","summary"].map(k=>at(k).textContent);
const initial = labels();
vm.runInNewContext(js,{document:{getElementById:id=>at(id.slice(6))}});
assert.deepEqual(labels(),initial);
assert.equal(at("controls").hidden,false);
for (const x of [NaN, 0, 8500, "8510", null, 10000]) assert.throws(()=>readoutProfile(x,1),RangeError);
for (const x of [NaN, 0.5, 530, "40", null, -1]) assert.throws(()=>readoutProfile(8510,x),RangeError);

// Evaluate mutual information from four joint cells. For these states
// the two conditional means have opposite signs and equal magnitude.
function independent(s,k) {
  const a = s*k/1000, b = s-a, r = Math.sqrt(1-a);
  const z = Math.sqrt(b), p = (1+z/r)/2;
  const t = [[p*(1+r)/2,(1-p)*(1-r)/2],[p*(1-r)/2,(1-p)*(1+r)/2]];
  let info = 0;
  for (let i=0;i<2;i++) for (let j=0;j<2;j++) {
    const q = t[i][j];
    const denom = (t[i][0]+t[i][1])*(t[0][j]+t[1][j]);
    if (q>0) info += q*Math.log2(q/denom);
  }
  return {ratio:info/(b*(1-a)),bits:info};
}
let cases=0, peak=0;
for (const button of buttons) {
  button.click();
  const level = +button.dataset.level, s = level/10000;
  assert(at("share").focused && button["aria-pressed"] === "true");
  assert.equal(buttons.filter(b=>b["aria-pressed"]==="true").length,1);
  const coords = at("curve").points.split(" ").map(a=>a.split(",").map(Number));
  assert.equal(coords.length,501);
  const table = Array.from({length:501},(_,k)=>independent(s,k));
  const best = Math.max(...table.map(a=>a.ratio));
  const index = level===9999 ? 0 : 500;
  assert.equal(table[index].ratio,best);
  assert.equal(+at("peak").cx,index===0?8:492);
  for (let i=0;i<=500;i++) {
    const q=readoutProfile(level,i), expected=table[i];
    const e=Math.max(Math.abs(q.ratio-expected.ratio),Math.abs(q.bits-expected.bits));
    assert(e<2e-13 && Math.abs(q.best-best)<2e-13);
    peak=Math.max(peak,e);
    assert(q.fraction>0 && q.fraction<=1);
    if (i>0 && i<500) assert(2*q.ratio <= table[i-1].ratio+table[i+1].ratio+1e-13);
    at("share").value=String(i);
    at("share").input();
    assert.equal(at("share")["aria-valuetext"],(i/10).toFixed(1)+"%");
    assert.equal(at("now").textContent,expected.ratio.toFixed(7));
    assert.equal(at("bits").textContent,expected.bits.toFixed(7));
    assert.equal(at("best").textContent,best.toFixed(7));
    const [x,y]=coords[i];
    assert(Math.abs(x- +at("here").cx)<0.0051 && Math.abs(y- +at("here").cy)<0.0051);
    assert(Math.abs(y-(164-154*expected.ratio/best))<0.0051);
    assert.equal(at("line").y1,at("here").cy);
    cases++;
  }
}
console.log("All",cases.toLocaleString("en-US"),"angular positions match joint tables. Maximum error",peak);
