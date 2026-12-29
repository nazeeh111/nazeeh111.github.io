"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.join(__dirname, "../research/cqc-2x3");
const { nearEquality } = require(path.join(dir, "near.js"));
const source = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const code = fs.readFileSync(path.join(dir, "near.js"), "utf8");
const markup = source.split('<section id="near-equality">')[1].split("</section>")[0];
assert.match(source, /<script src="near\.js" defer><\/script>/);
assert.match(markup, /\/[0-9a-f]{40}\/problems\/cqc-2x3\/paper\/rigidity\.pdf/);

function close(a,b,tol=1e-10) {
  assert(Number.isFinite(a) && Number.isFinite(b) && Math.abs(a-b) <= tol, a+" vs "+b);
}

// Reconstruct the complex 6 by 6 perturbation independently of the
// displayed ratios. Real and imaginary parts act on twelve real coordinates.
// The normalized trace of a power is unchanged under this representation.
const indices = Array.from({length:12},(_,i) => i);
const matrix = fn => indices.map(i => indices.map(j => fn(i,j)));
const mul = (a,b) => matrix((i,j) => indices.reduce((s,k) => s+a[i][k]*b[k][j],0));
const diag = [1,0,-1];
const lift = (i,j) => {
  const p=i%3, q=j%3, a=i%6<3, b=j%6<3;
  if (a===b) return [p===q ? (a?1:-1)*diag[p] : 0, 0];
  // A = F diag(1,0,-1) F*. The correction is XZ times [A,B]/2.
  const u=4*Math.PI*(p-q)/3;
  return [(1-Math.cos(u))/3, -Math.sin(u)/3];
};
const real = (i,j) => {
  const [x,y] = lift(i,j);
  return (i<6)===(j<6) ? x : (i<6 ? -y : y);
};
const H = matrix(real);
const K = matrix((i,j) => (i%6<3)===(j%6<3) ? 0 :
  (i%6<3 ? -1 : 1) * H[i][j] * (diag[j%3]-diag[i%3])/2);
for (const m of [H,K]) {
  for (const i of indices) for (const j of indices) close(m[i][j],m[j][i]);
}

function directRatio(t) {
  const L=matrix((i,j) => t*H[i][j]+t*t*K[i][j]);
  let power=L, g=0;
  for (let n=2; n<=144; n++) {
    power=mul(power,L);
    const trace=indices.reduce((s,k) => s+power[k][k],0)/12;
    const binary=n%2 ? 0 : 4*t**n/3;
    g+=(n%2 ? -1:1)*(trace-binary)/(n*(n-1));
  }
  return g/(4*t**4/9);
}
for (const bad of [65,-1,1.5,NaN,"1",null]) assert.throws(() => nearEquality(bad),RangeError);
const points = Array.from(markup.matchAll(/<polyline[^>]* points="([^"]+)"/gu),m=>m[1].split(" "));
assert.equal(points.length,2);
for (const line of points) assert.equal(line.length,65);
const cells = new Map();
function control(tag) {
  return {
    hidden: /\bhidden\b/.test(tag), value: /\bvalue="(\d+)"/.exec(tag)?.[1],
    get valueAsNumber() {return Number(this.value);},
    dataset:{step:/\bdata-step="(\d+)"/.exec(tag)?.[1]},
    setAttribute(key,value) {this[key]=String(value);},
    addEventListener(key,fn) {this[key]=fn;},
    focus() {this.focused=true;}
  };
}
for (const [,tag,id] of markup.matchAll(/<([^>]+?\bid="(near[-\w]*)"[^>]*)>/g)) {
  assert(!cells.has(id),id);
  cells.set(id,control(tag));
}
const buttons=Array.from(markup.matchAll(/<button ([^>]*data-step=[^>]*)>/g), m=>control(m[1]));
assert.deepEqual(buttons.map(b=>b.dataset.step),["0","16","32","64"]);
const el = name => cells.get("near-"+name);
el("presets").querySelectorAll = name => {assert.equal(name,"button"); return buttons;};
assert(el("controls").hidden);
vm.runInNewContext(code,{document:{getElementById:id=>cells.get(id)}});
assert(!el("controls").hidden);
const slider = el("signal");
assert.equal(el("value").value,"1/6");
for (const id of ["gap","lower","higher","result"]) {
  assert(markup.includes('id="near-'+id+'"'),id);
  assert(markup.includes('>'+el(id).textContent+'<'),"initial "+id);
}
const end=nearEquality(64);
for (let j=0; j<=64; j++) {
  const t=j/192;
  const s=nearEquality(j);
  close(t,s.t);
  if (j>0) {
    close(directRatio(t),s.bits*Math.LN2*9/(4*t**4),5.1e-9);
    assert(s.bits>nearEquality(j-1).bits && s.bits>=-Math.log1p(-(t**4)/54)/Math.LN2);
  } else assert.equal(s.bits,0);
  close(s.low+s.low*s.low,2*t/3);
  close(s.high,2*t/3+t*t/Math.sqrt(3));
  slider.value=String(j);
  slider.input();
  const [num,den] = el("value").value.split("/").map(Number);
  close(num/(den||1),t);
  assert.equal(slider["aria-valuetext"],el("value").value);
  assert.equal(Number(el("gap").textContent),Number((s.bits*1e6).toPrecision(4)));
  const lower=Number(el("lower").textContent), higher=Number(el("higher").textContent);
  assert(lower<=s.low && higher>=s.high && s.low-lower<1e-5 && higher-s.high<1e-5);
  for (const [n,key] of ["low","bits"].entries()) {
    const [x,y]=points[n][j].split(",").map(Number);
    close(x,58+j*344/64);
    close(y,174-148*s[key]/end[key],5.1e-7);
    close(Number(el(key+"-mark").cx),x);
    close(Number(el(key+"-mark").cy),y,5.1e-7);
  }
}
for (const b of buttons) {
  slider.focused=false;
  b.click();
  assert(slider.focused);
  assert.equal(slider.value,b.dataset.step);
}
console.log("Checked the rank-six example at 65 signals, 130 plotted points, both distance bounds and all four presets.");
