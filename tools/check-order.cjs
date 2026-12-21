"use strict";
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {execFileSync} = require("node:child_process");
const {join} = require("node:path");
const root = join(__dirname, "..", "research", "pallet-loading");
const {orderBounds,orderGrid} = require(join(root, "order.js"));
const html = readFileSync(join(root, "index.html"), "utf8");
const at = html.indexOf('<svg id="order-board"');
assert.ok(at > 0);
const svg = html.slice(at,html.indexOf("</svg>",at));
const records = [];
const groups = [...svg.matchAll(/<g class="(wide|tall)" transform="translate\((\d+) (\d+)\)">\s*<rect width="(\d+)" height="(\d+)"\/>\s*<path d="([^"]*)"\/>/g)];
assert.equal(groups.length,6);
const cells = Array.from({length:435},()=>Array(272).fill(-1));
let count = 0;
for (const [,type,left,bottom,width,height,path] of groups) {
  const [w,h] = type === "wide" ? [31,9] : [9,31];
  const c = width/w, r = height/h;
  assert.ok(Number.isInteger(c) && c>0 && Number.isInteger(r) && r>0);
  const lines = [];
  for (let i=1;i<c;i++) lines.push("M"+i*w+" 0v"+height);
  for (let i=1;i<r;i++) lines.push("M0 "+i*h+"h"+width);
  assert.equal(lines.join(" "),path);
  for(let i=0;i<c;i++) for(let j=0;j<r;j++) {
    count++;
    for(let x=+left+i*w;x<+left+(i+1)*w;x++) {
      for(let y=+bottom+j*h;y<+bottom+(j+1)*h;y++) {
        assert.ok(x<435 && y<272);
        assert.equal(cells[x][y],-1);
        cells[x][y]=records.length;
      }
    }
  }
  records.push([+left,+bottom,w,h,c,r]);
}
assert.equal(count,423);
const empty=[0,0,0];
for (let x=0;x<435;x++) for (let y=0;y<272;y++) {
  assert.equal(orderGrid(records,x+.5,y+.5),cells[x][y]);
  if (cells[x][y]===-1) {
    if (x===155 && y<99) empty[0]++;
    else if (x<93 && y>=252 && y<254) empty[1]++;
    else if (x===155 && y>=254) empty[2]++;
    else assert.fail("unexpected gap");
  }
}
assert.deepEqual(empty,[99,186,18]);
const loss=435*272-424*9*31;
assert.equal(loss,24);
assert.equal(435%31,1);
assert.equal(272%31,loss);
const fillings=[];
for(let v=0;v*31<=272;v++) for(let h=0;h*9<=272;h++)
  if(31*v+9*h===272)fillings.push([h,v]);
assert.deepEqual(fillings,[[13,5]]);
const V=424-14*13;
assert.equal(V,242);
assert.equal(3*(5*49-V),9);

// A dynamic program considers every earlier total. When the old score
// is not a multiple of three, the gain is at most two.
const states=[];
for(let total=0;total<=loss;total++)for(let level=0;level<=3;level++){
  if((31*level+total)%9!==0)continue;
  let limit=0;
  for(const prior of states)for(let start=0;start<=prior.limit;start++){
    const gain=Math.max(0,prior.level-level);
    if(total-prior.total>=0)
      limit=Math.max(limit,start+Math.min(gain,start%3===0?3:2));
  }
  states.push({total,level,limit});
}
assert.deepEqual(orderBounds(),states);
assert.equal(states.length,12);
assert.deepEqual(states.at(-1),{total:24,level:3,limit:7});
if(process.argv[2]){
  const code=[
    "from pass_bounds import upper, optimum_plan, grids",
    "import json",
    "args=(435,272,9,31)",
    "assert upper(*args)==optimum_plan(*args).count==423",
    "print(json.dumps([[g.x,g.y,g.w,g.h,g.columns,g.rows] for g in grids(*args)]))"
  ].join("\n");
  const data=execFileSync("python3",["-B","-c",code],{cwd:process.argv[2],encoding:"utf8"});
  assert.deepEqual(records,JSON.parse(data));
}
console.log("Checked all 423 placements, 303 empty squares, grid selections and 12 score limits.");
