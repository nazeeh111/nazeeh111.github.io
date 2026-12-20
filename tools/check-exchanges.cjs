"use strict";
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {execFileSync} = require("node:child_process");
const root = join(__dirname,"..","research","pallet-loading");
const {exchangeCase,exchangeGrid,compactDigits} = require(join(root,"exchanges.js"));
const html = readFileSync(join(root,"index.html"),"utf8");
const picture = html.slice(html.indexOf('<svg id="exchange-board"'),html.indexOf("</svg>",html.indexOf('<svg id="exchange-board"')));
const groups = [...picture.matchAll(/translate\((\d+) (\d+)\)" class="(wide|tall)( chosen)?">\s*<rect width="(\d+)" height="(\d+)"\/>\s*<path d="([^"]+)"\/>/g)];
assert.equal(groups.length,9);
assert.equal(groups.filter(g=>g[4]).length,1);
assert.ok(groups[0][4]);
const grid = Array.from({length:115},()=>Array(164).fill(0));
let count = 0;
const records = [];
groups.forEach((g,i)=>{
  const a = exchangeGrid(false,String(i+1));
  records.push(a.map(String));
  const [x,y,w,h,c,r] = a.map(Number);
  assert.deepEqual([x,y,w*c,h*r],[+g[1],+g[2],+g[5],+g[6]]);
  assert.deepEqual([w,h],g[3]==="wide"?[17,7]:[7,17]);
  const lines = [];
  for(let j=1;j<c;j++)lines.push(`M${w*j} 0v${r*h}`);
  for(let j=1;j<r;j++)lines.push(`M0 ${h*j}h${c*w}`);
  assert.equal(lines.join(" "),g[7]);
  for(let l=x;l<x+w*c;l++) for(let t=y;t<y+h*r;t++) {
    assert.equal(grid[t][l],0);
    grid[t][l]=i+1;
  }
  count+=c*r;
});
assert.equal(count,157);
assert.equal(grid.flat().filter(v=>v===0).length,177);
assert.equal(exchangeCase(false).total,157n);
for(const v of [0,1,null,"0","10","3.5","-1","1e8","9\n","1".repeat(366)]) {
  assert.equal(exchangeGrid(false,v),null);
}
const upper = [];
for (let x=0;x<=158;x++) {
  function cap(n) {return Math.min(Math.floor((33*n-2*x)/5),Math.floor((16*n-x)/2));}
  if (11*cap(10)+6*cap(9)>=7*(158-x))upper.push([x,cap(10),cap(9)]);
}
assert.deepEqual(upper,[[130,14,7]]);
for(let x=-6;x<=7;x++) {
  const hit = t=>+(x<=t && t<x+7);
  assert.ok(hit(0)+hit(7)<=hit(-1)+hit(4)+hit(11));
}
for(let m=0;m<=16;m++)for(let n=0;n<=6;n++)if(7*m+17*n<=115) {
  assert.ok(2*m+5*n<=33 && m+2*n<=16);
  if(2*m+5*n===33)assert.equal(n%2,1);
  if(m+2*n===16)assert.ok(n<=1);
}
const {h,a,b,W,H,last,total}=exchangeCase(true);
assert.equal(last,3n*2n**1200n+3n);
assert.equal(String(last).length,362);
assert.ok(compactDigits(last).includes("362 digits"));
assert.equal(exchangeGrid(true,String(last+1n)),null);
const indices=[1n,2n,3n,h,h+1n,(last+1n)/2n,3n*h-1n,3n*h,last-2n,last-1n,last];
const picks = indices.map(i=>{
  const values = exchangeGrid(true,String(i));
  const [x,y,w,l,c,r] = values;
  assert.ok(x>=0n && y>=0n && c>0n && r>0n && x+w*c<=W && y+l*r<=H);
  assert.equal(w*l,a*b);
  return values.map(String);
});
assert.equal((W*H-4n*h*h*(2n*h-1n)-2n*h*b)/(a*b), total);
console.log("157 positions and every grid boundary checked. All 159 splits of 158 excluded.");
if(process.argv[2]) {
  const code=[
    "import json",
    "from gap_ladder import ladder",
    "from gap_return import gap_upper",
    "def pack(p, i):",
    "    g=p.grid_at(i-1)",
    "    return [str(z) for z in (g.x,g.y,g.w,g.h,g.columns,g.rows)]",
    "seed=ladder(164,115,7,17)",
    "assert seed.lower==seed.upper==157",
    "h=2**1200",
    "a=4*h+1",
    "b=a*(h+2)+2*h",
    "args=(2*h+1)*b-4*h,(3*h+1)*b-h*(2*h-1),a,b",
    "p=ladder(*args)",
    "assert p.lower==gap_upper(*args)==p.upper",
    "out=[[pack(seed,i) for i in range(1,10)],[str(x) for x in (*args,p.lower)],",
    "     [pack(p,i) for i in ("+indices.join(",")+")]]",
    "print(json.dumps(out))"
  ].join("\n");
  const got=JSON.parse(execFileSync("python3",["-c",code],{cwd:process.argv[2],encoding:"utf8"}));
  assert.deepEqual(got,[records,[W,H,a,b,total].map(String),picks]);
  console.log("Nine small grids and eleven large indices agree with the Python certificates.");
}
