"use strict";
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {execFileSync} = require("node:child_process");
const assert = require("node:assert/strict");
const folder = join(__dirname,"..","research","pallet-loading");
const {vacancyExample} = require(join(folder,"vacancies.js"));
const html = readFileSync(join(folder,"index.html"),"utf8");
assert.deepEqual([...html.matchAll(/data-vacancy="(\d)" aria-pressed="(true|false)"/g)]
  .map(m=>[Number(m[1]),m[2]]), [[0,"false"],[1,"false"],[2,"true"],[3,"false"]]);
assert.match(html,/id="vacancy-number" type="range" min="1" max="2353" value="2353"/);
const expected = [
  [1012,874,13,46,1478,[206,219,219]],
  [1610,874,13,46,2352,[206,219,219]],
  [1610,874,13,46,2353,[11,11,24]],
  [1760,992,21,32,2598,[32,32]]
];
const cases = expected.map(([W,H,a,b,n,holes],k)=>{
  const p = vacancyExample(k);
  assert.deepEqual([p.W,p.H,p.a,p.b,p.count],[W,H,a,b,n]);
  assert.deepEqual(p.gaps.map(([x,y,w,h])=>w*h),holes);
  assert.throws(()=>p.at(-1),RangeError);
  assert.throws(()=>p.at(n),RangeError);
  assert.equal(p.hit(W,H),-1);
  const occupied = new Uint8Array(W*H);
  function fill(x,y,w,h) {
    assert.ok([x,y,w,h].every(Number.isInteger));
    assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=W && y+h<=H);
    for (let i=y;i<y+h;i++) for (let j=x;j<x+w;j++) {
      const t=i*W+j;
      if (occupied[t]) throw Error("Overlap at "+j+","+i);
      occupied[t]=1;
    }
  }
  const tiles = Array.from({length:n},(_,i)=>{
    const tile=p.at(i), [x,y,w,h]=tile;
    assert.ok(w===a && h===b || w===b && h===a);
    assert.equal(p.hit(x,y),i);
    assert.equal(p.hit(x+w-0.25,y+h-0.25),i);
    fill(x,y,w,h);
    return tile;
  });
  for (const gap of p.gaps) {
    assert.equal(p.hit(gap[0],gap[1]),-1);
    fill(...gap);
  }
  assert.equal(occupied.indexOf(0),-1);
  return {W,H,a,b,n,tiles};
});
assert.deepEqual(cases[0].tiles,cases[1].tiles.slice(0,1478));
assert.ok(cases[1].tiles.slice(1478).every(([x])=>x>=1012));
assert.equal(cases[2].n-cases[1].n,1);
console.log("Four layouts, 8,781 tile positions, all vacancy cells and both ends of every tile checked");
if (process.argv[2]) {
  const code = [
    "import sys,json,inverse_stacks,reverse_steps",
    "from classify import classify",
    "for i,obj in enumerate(json.load(sys.stdin)):",
    "    args=tuple(obj[k] for k in ('W','H','a','b'))",
    "    n=obj['n']",
    "    if i==1:",
    "        assert n==1478+874",
    "        continue",
    "    api=reverse_steps if i==3 else inverse_stacks",
    "    p=api.find(*args) if i==3 else api.bounds(*args)[1]",
    "    assert n==p.count and api.verify(*args,n,p) and not api.verify(*args,n+1,p)",
    "    assert classify(*args,n).result=='YES' and classify(*args,n+1).result=='NO'",
    "    for j,box in enumerate(obj['tiles']):",
    "        g=p.tile_at(j)",
    "        assert box==[g.x,g.y,g.w,g.h] and g.rows==g.columns==1,(i,j,box,g)",
  ];
  execFileSync("python3",["-B","-c",code.join("\n")],{cwd:process.argv[2],input:JSON.stringify(cases)});
  console.log("All 6,429 positions in the three optimal packings match the Python readers");
}
