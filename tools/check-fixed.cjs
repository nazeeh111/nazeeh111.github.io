"use strict";

// Reconstruct the two vectors in ordinary qubit x qutrit order and take
// partial traces. This calculation is separate from the slider formulas.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { fixedTableState } = require("../research/cqc-2x3/fixed.js");
function near(x, y, eps = 1e-12) {
  assert(Number.isFinite(x) && Math.abs(x-y) <= eps, x+" vs "+y);
}
const sum = items => items.reduce((s,x) => [s[0]+x[0],s[1]+x[1]], [0,0]);
const mul = ([a,b],[c,d]) => [a*c-b*d, a*d+b*c];
const conj = ([a,b]) => [a,-b];
const scale = (v,x) => v.map(t => t*x);
const abs2 = v => mul(v,conj(v))[0];
const phase = j => [Math.cos(2*Math.PI*j/3), Math.sin(2*Math.PI*j/3)];
const one = [1,0], i = [0,1];
const d = [(1-Math.sqrt(3))/2, Math.sqrt(Math.sqrt(3)/2)];
const b = phase(1);
const states = [
  [one,b,b,i,mul(i,b),mul(i,b)],
  [one,scale(conj(d),-1),scale(d,-1),scale(i,-1),mul(i,d),mul(i,conj(d))],
].map(v => v.map(z => scale(z,1/Math.sqrt(6))));
near(abs2(sum(states[0].map((v,k) => mul(v,conj(states[1][k]))))),0);
for (const v of states) for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
  near(abs2(v[3*row+col]),1/6);
  const fourier = sum(v.map((z,k) => scale(mul(z,phase(k%3*col)), k>=3 && row ? -1 : 1)));
  near(abs2(fourier)/6,1/6);
}
function partials(t, n) {
  return Array.from({length:n}, (_,j) => Array.from({length:n}, (_,k) =>
    sum(states.map((v,h) => {
      const pos = (a,z) => n===2 ? 3*a+z : a+3*z;
      const terms = Array.from({length:6/n}, (_,z) => mul(v[pos(j,z)],conj(v[pos(k,z)])));
      return scale(sum(terms), h ? t : 1-t);
    }))));
}
function entropy(ps) {
  return -ps.reduce((s,x) => s+(x===0 ? 0 : x*Math.log2(x)),0);
}
function moments(m) {
  const n = m.length;
  const cube = [];
  for (let j=0; j<n; j++) for (let k=0; k<n; k++) for (let l=0; l<n; l++) {
    cube.push(mul(mul(m[j][k],m[k][l]),m[l][j]));
  }
  return [m.flat().map(abs2).reduce((s,x)=>s+x),sum(cube)[0]];
}
for (let step=0;step<=100;step++) {
  const t=step/100, p=t/Math.sqrt(3), q=t-p;
  const state=fixedTableState(step);
  const c=1-p;
  const e=Math.sqrt(c*c-4*t*(1-t)/3);
  const lists=[[q,1-q],[p,(c-e)/2,(c+e)/2]];
  for (let j=0;j<2;j++) {
    const actual=moments(partials(t,j+2));
    for (const exp of [2,3]) {
      near(actual[exp-2],lists[j].reduce((s,v)=>s+v**exp,0));
    }
  }
  near(state.alice,entropy(lists[0]));
  near(state.bob,entropy(lists[1]));
  near(state.joint,entropy([1-t,t]));
  near(state.gap,state.alice+state.bob-state.joint);
  assert.equal(state.rank,t===0 || t===1 ? 1 : 2);
}
for (const v of [101,-1,0.5,NaN,"1",null]) assert.throws(() => fixedTableState(v),RangeError);
const source=fs.readFileSync(path.join(__dirname,"../research/cqc-2x3/index.html"),"utf8");
const plots=Array.from(source.split('id="fixed-tables"')[1].split("</section>")[0]
  .matchAll(/<polyline[^>]* points="([^"]+)"/gu), m=>m[1].split(" "));
assert.equal(plots.length,2);
for (const curve of plots) assert.equal(curve.length,65);
for (let j=0;j<=64;j++) {
  const t=j/64, p=t/Math.sqrt(3), c=1-p;
  const e=Math.sqrt(c*c-4*t*(1-t)/3), joint=entropy([1-t,t]);
  const gap=entropy([t-p,1-t+p])+entropy([p,(c-e)/2,(c+e)/2])-joint;
  for (const k of [0,1]) {
    const [x,y]=plots[k][j].split(",").map(Number);
    near(x,36+370*t);
    near(y,180-77*(k ? gap : joint),.000039);
  }
}
console.log("Verified both flat tables, 101 mixtures, 130 chart points and six invalid weights.");

// Exercise every public control using the IDs and buttons in the deployed HTML.
const vm = require("node:vm");
const code = fs.readFileSync(path.join(__dirname,"../research/cqc-2x3/fixed.js"),"utf8");
assert.match(source, /<script src="fixed\.js" defer><\/script>/);
const elements = new Map();
function element(tag) {
  return {
    hidden: /\bhidden\b/.test(tag), value: /\bvalue="(\d+)"/.exec(tag)?.[1],
    get valueAsNumber() { return Number(this.value); },
    dataset: {weight: /\bdata-weight="(\d+)"/.exec(tag)?.[1]},
    setAttribute(name,v) { this[name] = String(v); },
    addEventListener(name,f) { this[name] = f; },
    focus() { this.focused = true; },
  };
}
const markup = source.split('<section id="fixed-tables">')[1].split("</section>")[0];
for (const [,tag,id] of markup.matchAll(/<([^>]+?\bid="(fixed[-\w]*)"[^>]*)>/g)) {
  assert(!elements.has(id), "duplicate fixed-table ID "+id);
  elements.set(id, element(tag));
}
const buttons = Array.from(markup.matchAll(/<button ([^>]*data-weight=[^>]*)>/g), m=>element(m[1]));
assert.deepEqual(buttons.map(button=>button.dataset.weight),["0","50","100"]);
const el = id => elements.get("fixed-"+id);
el("presets").querySelectorAll = what => { assert.equal(what,"button"); return buttons; };
assert(el("controls").hidden);
vm.runInNewContext(code,{ document: { getElementById: id => elements.get(id) } });
assert(!el("controls").hidden);
const slider = el("slider");
assert.equal(el("gap").textContent,"1.13562");
for (let j=0;j<=100;j++) {
  slider.value=String(j);
  slider.input();
  const state = fixedTableState(j);
  assert.equal(el("value").value,j+"%");
  assert.equal(slider["aria-valuetext"],j+"%");
  assert.equal(el("rank").textContent,state.rank);
  near(Number(el("gap").textContent),state.gap,.00000501);
  near(Number(el("joint").textContent),state.joint,.00000501);
  near(Number(el("gap-point").cx),36+370*state.t);
  near(Number(el("gap-point").cy),180-77*state.gap);
  near(Number(el("joint-point").cy),180-77*state.joint);
}
for (const button of buttons) {
  slider.focused=false;
  button.click();
  assert(slider.focused);
  assert.equal(slider.value,button.dataset.weight);
}
console.log("Checked all slider updates, curve markers, three buttons and focus.");
