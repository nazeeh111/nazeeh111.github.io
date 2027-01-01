"use strict";
// Independent check via the coefficients of the degree-four characteristic
// polynomial (paper, Lemma 3.1), without the Jacobi method used on the page.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.join(__dirname, "../research/cqc-2x3");
const { read } = require(path.join(dir, "preparations.js"));
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const entropy = p => p.reduce((s,x) => x > 0 ? s-x*Math.log2(x) : s, 0);
const bit = u => entropy([u, 1-u]);
function roots(p) {
  if (p.length === 2) return [-p[1]/p[0]];
  const deriv = p.slice(0, -1).map((c,i) => (p.length-1-i)*c);
  const cuts = [0, ...roots(deriv), 1];
  const values = [];
  for (let i = 1; i < cuts.length; i++) {
    let lo = cuts[i-1], hi = cuts[i];
    const increasing = (cuts.length-i)%2 === 1;
    for (let j = 0; j < 52; j++) {
      const t = (lo+hi)/2;
      let z = 0;
      for (const a of p) z = z*t+a;
      if ((z < 0) === increasing) lo = t;
      else hi = t;
    }
    values.push((lo+hi)/2);
  }
  return values;
}
let maxError = 0;
for (let i = -100; i <= 100; ++i) for (let j = -100; j <= 100; ++j) {
  const x = i/100, y = j/100;
  const {rank, iq, gap, q, r} = read(x,y);
  const C = .2439*(1-x*x)/16, D = .8679*(1-y*y)/16;
  const w = (.8041+x*y*Math.sqrt(.2439*.8679))/8;
  const poly = [1, -1, C+D+.25-w/3, -(C+D)/3, 4*C*D/9];
  while (poly.at(-1) === 0) poly.pop();
  const spectrum = roots(poly);
  assert.equal(rank, spectrum.length);
  assert(spectrum.every(t => t>0 && t<1));
  assert(Math.abs(spectrum.reduce((s,a) => s+a)-1) < 2e-12);
  const alice = bit(.5+Math.sqrt(.25-(C+D+.25-w)));
  const info = alice + bit(.5+1/Math.sqrt(12)) - entropy(spectrum);
  maxError = Math.max(maxError, Math.abs(info-iq));
  assert(Math.abs(gap-iq+q+r)<5e-15 && gap>=.090934303175 && gap<.534266076174);
  assert(Math.abs(q-.064208943508)<1e-12 && Math.abs(r-.059392669119)<1e-12);
}
assert(maxError < 1e-10, String(maxError));
for (const bad of [-1.01, 1.01, Infinity, NaN, null, "1"]) {
  assert.throws(()=>read(bad,0),RangeError);
  assert.throws(()=>read(0,bad),RangeError);
}
const find = id => {
  const m = html.match(new RegExp('<[^>]*id="signal-'+id+'"[^>]*>'));
  assert(m, "signal-"+id);
  return {value: m[0].match(/\bvalue="([^"]*)"/)?.[1], hidden:/\bhidden\b/.test(m[0]),
    setAttribute(k,v) { this[k]=String(v); }, addEventListener(k,f) { this[k]=f; },
    focus() { this.active=true; }};
};
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) nodes.set(id,find(id));
  return nodes.get(id);
}
assert(node("reader").hidden);
const document = {getElementById: name=>node(name.slice(7))};
vm.runInNewContext(fs.readFileSync(path.join(dir,"preparations.js"),"utf8"), {document});
assert(!node("reader").hidden);
for (const [id,gap,rank,cy] of [["same","0.25504","2","30"],["center","0.09093","4","180"],
                                ["opposite","0.53427","2","330"]]) {
  node(id).click();
  assert.equal(node("gap").textContent,gap);
  assert.equal(node("rank").textContent,rank);
  assert.equal(node("point").cy,cy);
  assert(node("a").active);
}
node("b").value = "-99";
node("b").input();
assert.equal(node("rank").textContent,"3");
assert.equal(node("b")["aria-valuetext"],"−99%");
assert(html.includes('href="signal-levels.svg"'));
assert.equal(fs.readFileSync(path.join(dir,"signal-levels.svg"),"utf8").match(/<polygon /g).length,7);
console.log("Checked all 40,401 signal pairs with independent quartics, plus controls. Max error",maxError);
