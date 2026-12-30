"use strict";

// node tools/check-ten-gaps.cjs [path to problems/14-pallet-loading]
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {readFileSync} = require("node:fs");
const {resolve} = require("node:path");
const page = resolve(__dirname, "../research/pallet-loading");
const html = readFileSync(resolve(page, "index.html"), "utf8")
  .match(/<section aria-labelledby="ten-gaps">[\s\S]*?<\/section>/)[0];
const {layout, display} = require(resolve(page, "ten-gaps.js"));
const {tiles, holes} = layout();
assert.equal(tiles.length, 1634);
assert.equal(tiles.filter(t => t[2] === 15).length, 574);
assert.deepEqual(holes, [
  [104,359], [208,119], [221,224], [234,464], [312,104],
  [325,329], [338,449], [351,209], [442,344], [455,239]
]);
const W=560, H=569;
for (const [x,y] of holes) {
  assert.equal(x%13, 0);
  assert.equal((y+1)%15, 0);
  assert.ok(17<=x && x+17<W && 17<=y && y+17<H);
  for (const [u,v] of holes)
    if (x!==u || y!==v) assert.ok(Math.hypot(x-u,y-v)>35);
}
const nodes = new Map();
function node() {
  return {
    attrs:{}, children:[], handlers:{}, hidden:true,
    setAttribute(k,v) { this.attrs[k]=String(v); },
    addEventListener(k,f) { this.handlers[k]=f; },
    appendChild(v) { this.children.push(v); },
    classList:{toggle(k,v) { this[k]=v; }}
  };
}
for (const [,id] of html.matchAll(/id="(ten-[^"]+)"/g)) nodes.set(id,node());
const el = k => nodes.get("ten-"+k);
display({getElementById:id=>nodes.get(id),createElementNS:node});
assert.match(html,/<use href="#ten-tiles"/);
assert.equal(el("reader").hidden,false);
const pins=el("pins").children;
assert.equal(pins.length,10);
function check(i) {
  const [x,y]=holes[i];
  assert.equal(el("position").textContent,"Gap "+(i+1)+" of 10");
  assert.equal(el("xy").textContent,"Lower left corner ("+x+", "+y+")");
  assert.equal(el("detail").attrs.viewBox,[x-17,H-y-18,35,35].join(" "));
  assert.equal(+el("square").attrs.x,x-17);
  assert.equal(+el("square").attrs.y,H-y-18);
  assert.equal(+el("gap").attrs.x,x);
  assert.equal(+el("gap").attrs.y,H-y-1);
  assert.equal(+pins[i].attrs.cx,x+.5);
  assert.equal(+pins[i].attrs.cy,H-y-.5);
  for (const [j,p] of pins.entries()) assert.equal(p.classList.selected,j===i);
}
check(2);
for (let i=0; i<10; ++i) {
  pins[i].handlers.click(); check(i);
  el("next").handlers.click(); check((i+1)%10);
  el("prev").handlers.click(); check(i);
}
pins[0].handlers.click(); el("prev").handlers.click(); check(9);

// Read the actual two SVG paths back into Cartesian coordinates.
const fromSVG = ["across","up"].flatMap(id => {
  const d=el(id).attrs.d;
  const matches=[...d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-(\d+)Z/g)];
  assert.equal(matches.map(m=>m[0]).join(""),d);
  return matches.map(m => {
    const [x,k,u,v,back]=m.slice(1).map(Number);
    assert.equal(u,back);
    assert.equal(u,id==="across" ? 15 : 13);
    assert.equal(u*v,195);
    return [x,H-k-v,u,v];
  });
});
assert.deepEqual(fromSVG,tiles);
const rows=Array.from({length:H},()=>[]);
for (const [x,y,u,v] of [...fromSVG,...holes.map(([x,y])=>[x,y,1,1])]) {
  assert.ok(x>=0 && y>=0 && x+u<=W && y+v<=H);
  for (let j=y; j<y+v; ++j) rows[j].push([x,x+u]);
}
for (const row of rows) {
  let r=0;
  for (const [lo,hi] of row.sort((x,y)=>x[0]-y[0])) {
    assert.equal(lo,r);
    r=hi;
  }
  assert.equal(r,W);
}
const ways = n => {
  const pairs=[];
  for (let i=Math.floor(n/13); i>=0; --i)
    if ((n-13*i)%15===0) pairs.push([i,(n-13*i)/15]);
  return pairs;
};
assert.deepEqual(ways(W),[[35,7],[20,20],[5,33]]);
for (const [h,n,score] of [[569,1634,6],[374,1073,2]]) {
  const p=ways(W).length-1, q=ways(h).length-1;
  assert.equal(2*p*q+2-p-q-(p+q)%2,score);
  assert.equal(W*h%195,10);
  assert.equal(Math.floor(W*h/195)-(score<5?1:0),n);
}
if (process.argv[2]) {
  const code=[
    "import json, sys",
    "from diagonal_arrays import Pallet",
    "p=Pallet(560,569,13,15)",
    "assert p.fits(1634) and not p.fits(1635)",
    "assert [list(p.tile(i)) for i in range(1634)]==json.load(sys.stdin)",
    "q=Pallet(560,374,13,15)",
    "assert q.fits(1073) and not q.fits(1074)",
    "cells=set()",
    "for i in range(1073):",
    "    x,y,u,v=q.tile(i)",
    "    assert sorted([u,v])==[13,15] and 0<=x<=560-u and 0<=y<=374-v",
    "    cells.update((i,j) for i in range(x,x+u) for j in range(y,y+v))",
    "assert len(cells)==1073*195"
  ].join("\n");
  execFileSync("python3",["-B","-c",code],{cwd:resolve(process.argv[2]),input:JSON.stringify(tiles)});
  console.log("The mathematical reader agrees on all positions and both capacity tests.");
}
console.log("Checked 1,634 drawn tiles, all ten unit gaps, magnified views and controls.");
