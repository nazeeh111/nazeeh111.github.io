"use strict";

// Standalone arithmetic replay, optionally compared to the paper's Python
// implementation. All samples of the very large layouts are accessed by index.
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {boardFor, position, neighbourhood, parseIndex} = require("../research/pallet-loading/tiles.js");

const seen = [];
for (const choice of ["figure", "3", "16", "64", "256"]) {
  const board = boardFor(choice);
  const {a,b,side,n,width,height,waste} = board;
  const direct = choice === "figure";
  assert.equal(n,side**2n);
  assert.equal(width*height-n*a*b,waste);
  assert.equal(waste,direct ? 6n : b-2n);
  assert.equal(width,direct ? 38n : b*side+1n);
  assert.equal(height,direct ? 37n : a*side-1n);
  const points = new Set();
  const add = (i,j) => { points.add(i+","+j); };
  const all = side<10n;
  if (all) {
    for(let i=0n;i<side;i++) for(let j=0n;j<side;j++) add(i,j);
  }
  for(const i of [0n,1n,side/2n,side-2n,side-1n]) {
    for(const j of [0n,1n,side/2n,side-2n,side-1n]) {
      const block = neighbourhood(board,i,j);
      assert.equal(block.length,25);
      assert(block.some(g => g.i===i && g.j===j));
      block.forEach(g => add(g.i,g.j));
    }
  }
  if (!all) {
    let v = 7n;
    for(let l=0;l<1000;l++) {
      v = (v*1327217885n+271n)%side;
      add(v,(v*1009n+127n)%side);
    }
  }
  const taken = new Set();
  for (const key of points) {
    const [i,j] = key.split(",").map(BigInt);
    const z = position(board,i,j);
    assert(z.x>=0n && z.y>=0n && z.x+z.w<=width && z.y+z.h<=height);
    assert((z.w===a && z.h===b) || (z.w===b && z.h===a));
    if (i+1n<side) assert.equal(z.x+z.w,position(board,i+1n,j).x);
    if (j+1n<side) assert.equal(z.y+z.h,position(board,i,j+1n).y);
    if (all) {
      for (let x=z.x;x<z.x+z.w;x++) for (let y=z.y;y<z.y+z.h;y++) {
        const k=x+","+y;
        assert(!taken.has(k)); taken.add(k);
      }
    }
    seen.push([width,height,a,b,n,i,j,z.x,z.y,z.w,z.h].map(String));
  }
  if (all) assert.equal(BigInt(taken.size),width*height-waste);
  assert.throws(() => position(board,-1n,1n));
  assert.throws(() => position(board,side,0n));
  assert.equal(parseIndex(String(side-1n),side),side-1n);
  for(const bad of ["", "1.25", "3e1", "-1", "0x2", "0".repeat(81), String(side)]) {
    assert.equal(parseIndex(bad,side),null);
  }
}
assert.throws(() => boardFor("other"));
console.log("Replayed "+seen.length+" indices across five layouts.");
if (process.argv[2]) {
  const program = [
    "import sys,json",
    "from cyclic import decide,verify_array",
    "examples = {}",
    "for data in json.load(sys.stdin):",
    "    W,H,a,b,n,i,j,x,y,w,h=map(int,data)",
    "    args = W,H,a,b,n",
    "    if args not in examples:",
    "        z = decide(*args)",
    "        if not verify_array(*args,z): raise ValueError(args)",
    "        examples[args]=z",
    "    tile = examples[args].grid_at(i,j,a,b)",
    "    if (tile.x,tile.y,tile.w,tile.h,tile.rows,tile.columns)!=(x,y,w,h,1,1):",
    "        raise ValueError((args,tile,x,y))",
    "print('All positions agree with cyclic.py.')",
  ].join("\n");
  process.stdout.write(execFileSync("python3",["-c",program],{
    cwd:process.argv[2], input:JSON.stringify(seen), encoding:"utf8"
  }));
}
