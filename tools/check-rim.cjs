/* Exact integer signs, oriented faces, placement of the cut and all contact steps. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {xy, routes, situation, point, stepText} = require("../research/hamiltonian/rim.js");
const file = path.join(__dirname, "../research/hamiltonian/index.html");
const html = fs.readFileSync(file, "utf8").split('<section id="rim"')[1].split("</section>")[0];
const drawn = [...html.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="5"\/><text [^>]+>(\d)<\/text>/g)];
assert.equal(drawn.length,7);
for (let i=0; i<7; i++) {
  const [x,y] = point(i);
  assert.deepEqual(drawn[i].slice(1), [String(x),String(y),String(i)]);
}
assert(html.includes(situation(2).reason));
assert(html.includes(xy.map((p,i)=>point(i).join(",")).join(" ")));
assert(html.includes('x1="50" y1="121" x2="257" y2="75"'));
const sub = (x,y) => x.map((t,i) => t-y[i]);
function det(a,b,c,d) {
  const [u,v,w] = sub(b,a), [x,y,z] = sub(c,a), [i,j,k] = sub(d,a);
  const r = u*(y*k-z*j) - v*(x*k-z*i) + w*(x*j-y*i);
  assert(Number.isSafeInteger(r));
  return r;
}
const side = i => [i,(i+1)%7];
const keys = Array.from("AB0123456");
const key = t => [...t].sort((i,j) => keys.indexOf(i)-keys.indexOf(j)).join("");
const owns = (t, f) => [...f].every(i => t.includes(i));
function verify(n,order,cycle) {
  const pt = xy.map(([x,y],i) => [x,y,Number(i===n)]);
  pt.A = [0,0,-100];
  pt.B = [0,0,100];
  const vol = t => det(...[...t].map(i=>pt[i]));
  const cells = order.filter(t=>t.length===4);
  assert.equal(order.length, new Set(order).size);
  assert.deepEqual(order.filter(t=>t.length===2).sort(),["01","12","23","34","45","56"]);
  assert.equal(cells.length,cycle ? (n===3 ? 14 : 13) : 10);
  const F = new Map();
  for (const t of cells) {
    assert.equal(key(t),t);
    assert.equal(new Set(t).size,4);
    assert(!t.includes("AB"));
    const s = Math.sign(vol(t));
    assert(s);
    for (let i=0; i<4; i++) {
      const f = t.slice(0,i)+t.slice(i+1);
      if (!F.has(f)) F.set(f, []);
      F.get(f).push(s*(-1)**i);
    }
  }
  // Unique oriented hull facets and a volume check using the pole-edge fan.
  let volume=0;
  for (let i=0;i<7;i++) {
    const edge = side(i).join("");
    volume += vol("AB"+edge);
    assert(vol("AB"+edge)>0);
    for (const p of ["A","B"]) {
      const f = key(p+edge);
      const sign = (i===6 ? 1 : -1)*(p==="A" ? 1 : -1);
      const others = keys.filter(x=>!f.includes(x));
      assert(others.every(x=>Math.sign(vol(f+x))===-sign));
      assert.deepEqual(F.get(f),[sign]);
      F.delete(f);
    }
  }
  for (const v of F.values()) assert.deepEqual(v.sort(),[-1,1]);
  assert.equal(volume,cells.reduce((v,t)=>v+Math.abs(vol(t)),0));
  for (const [i,t] of order.entries()) {
    const prev=i>0||cycle ? order.at(i-1) : null;
    const next=order[i+1]||(cycle ? order[0] : null);
    if (t.length===2) {
      const rows=[prev,next].filter(Boolean);
      assert(rows.every(u=>u.length===4 && owns(u,t) && "AB".includes(u[0])));
      if (rows.length===2) assert.notEqual(prev[0],next[0]);
    }
    if (prev) {
      const face=t.length===2 ? prev[0]+t : prev.length===2 ? t[0]+prev :
        [...t].filter(c=>prev.includes(c)).join("");
      assert.equal(face.length,3);
      assert(stepText(order,i,cycle).endsWith("via face "+face));
    }
  }
  if (cycle && n!==3) {
    const {a,b}=situation(n);
    assert.equal(b-a,4);
    assert([a,b].includes(n));
    for (const p of "AB") assert.equal(cells.filter(t=>owns(t,p+a+b)).length,2);
  }
}
for (let n=0; n<=7; n++) {
  assert.equal(situation(n).total,n===3 ? "14 cells" : n===7 ? "No cycle" : "13 cells");
  verify(n,routes.path.split(" "),false);
  if (n<7) verify(n,routes[n].split(" "),true);
}
assert.equal(routes[7],undefined);
console.log("Eight open and seven closed walks checked on the integer coordinates.");
