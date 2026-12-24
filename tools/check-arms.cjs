"use strict";
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {execFileSync} = require("node:child_process");
const {join} = require("node:path");
const root = join(__dirname, "..", "research", "pallet-loading");
const {armProfile, armAt} = require(join(root, "arms.js"));
const html = readFileSync(join(root, "index.html"), "utf8");
const at = html.indexOf('<svg id="arm-board"');
assert.ok(at > 0);
const svg = html.slice(at, html.indexOf("</svg>", at));
assert.match(svg,/viewBox="0 0 118 97"/);
assert.match(svg,/transform="translate\(0 97\) scale\(1 -1\)"/);
const groups = [...svg.matchAll(/<g class="(wide|tall)" transform="translate\((\d+) (\d+)\)">\s*<rect width="(\d+)" height="(\d+)"\/>\s*<path d="([^"]*)"\/>/g)];
assert.equal(groups.length,4);
const cells = Array.from({length:118},()=>Array(97).fill(-1));
const grids = [];
let total = 0;
for (const [,type,left,bottom,width,height,path] of groups) {
  const [w,h] = type==="wide" ? [15,11] : [11,15];
  const c = width/w, r = height/h;
  assert.ok(Number.isInteger(c) && Number.isInteger(r) && c*r>0);
  const cuts = [];
  for (let x=w;x<+width;x+=w) cuts.push("M"+x+" 0v"+height);
  for (let y=h;y<+height;y+=h) cuts.push("M0 "+y+"h"+width);
  assert.equal(path,cuts.join(" "));
  for (let i=0;i<c;i++) for (let j=0;j<r;j++) {
    total++;
    for (let x=+left+i*w;x<+left+(i+1)*w;x++) {
      for (let y=+bottom+j*h;y<+bottom+(j+1)*h;y++) {
        assert.ok(0<=x && x<118 && 0<=y && y<97);
        assert.equal(cells[x][y],-1);
        cells[x][y]=grids.length;
      }
    }
  }
  grids.push([+left,+bottom,w,h,c,r]);
}
assert.equal(total,68);
const labels=[...html.matchAll(/data-arm="(\d+)" aria-pressed="(?:true|false)">[^<]+<b>(\d+)<\/b>/g)];
assert.deepEqual(labels.map(([,i,n])=>[+i,+n]),grids.map((g,i)=>[i,g[4]*g[5]]));
let missing=0;
for (let x=0;x<118;x++) for (let y=0;y<97;y++) {
  const gap = (x>=112 && y<30) || (88<=x && x<90 && 22<=y && y<30)
    || (x>=88 && y===96);
  assert.equal(cells[x][y]===-1,gap);
  if (gap) missing++;
  assert.equal(armAt(grids,x+.5,y+.5),cells[x][y]);
}
assert.equal(missing,226);
assert.equal(missing-11*15,61);

// Use literal coverage of 15 columns on a cycle of length 11.
// Check the total excess bound for p=0..3 before isolating p=3.
for (let p=0;p<=3;p++) {
  const vertical=53-4*p;
  assert.equal(16+4*p+vertical,69);
  assert.equal(threeTails(p,vertical)<=3-p,p===3);
}
function threeTails(p,vertical) {
  return 3*Math.max(0,vertical+3*p-5*10);
}
let tested=0;
const feasible=[];
function enumerate(starts) {
  if (starts.length<9) {
    for (let k=starts.at(-1)??0;k<11;k++) enumerate([...starts,k]);
    return;
  }
  tested++;
  const visits=Array(11).fill(41);
  for (const start of starts) for (let i=start;i<start+15;i++) visits[i%11]++;
  if (visits.some((v,i)=>v>5*(i<8?11:10))) return;
  feasible.push({starts,visits:visits.map(v=>v-50)});
}
enumerate([]);
assert.equal(tested,92378);
assert.equal(feasible.length,5);
assert.deepEqual(feasible,[0,1,2,3,4].map(armProfile));
for (const bad of [-1,5,.25,NaN,"2"]) assert.throws(()=>armProfile(bad),RangeError);
function canGroup(starts) {
  if (starts.length===0) return true;
  for (let i=1;i<starts.length;i++) for (let j=i+1;j<starts.length;j++) {
    const triple=[starts[0],starts[i],starts[j]];
    // A triple spanning two columns must fit some three consecutive residues.
    if (triple.some(x=>triple.every(y=>(y-x+11)%11<=2))
        && canGroup(starts.filter((_,k)=>k>0 && k!==i && k!==j))) return true;
  }
  return false;
}
assert.ok(canGroup([0,0,1,4,5,6,9,10,0]));
for (const p of feasible) assert.equal(canGroup(p.starts),false);
console.log("68 tiles, 3 gaps, 11446 cells and 92378 multisets checked. Five profiles, no grouping.");
if (process.argv[2]) {
  const result=execFileSync("python3",["-c",`
import json, sys
from classify import classify
from cyclic import verify_grids
from packet_bounds import four_grids, bounds
from audit_turns import check
args = (118,97,11,15)
gs = four_grids(*args)
assert classify(*args,68).result == "YES"
assert classify(*args,69).result == "NO"
assert bounds(*args)[0] == 68
assert verify_grids(*args,68,gs)
check(*args,68,gs)
print(json.dumps([[g.x,g.y,g.w,g.h,g.columns,g.rows] for g in gs]))
`],{cwd:process.argv[2], encoding:"utf8"});
  assert.deepEqual(grids,JSON.parse(result));
  console.log("Displayed grids match the original-input verifier.");
}
