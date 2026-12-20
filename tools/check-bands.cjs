"use strict";
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {execFileSync} = require("node:child_process");
const {join} = require("node:path");
const root = join(__dirname, "..", "research", "pallet-loading");
const {bandColumn} = require(join(root, "bands.js"));
const html = readFileSync(join(root, "index.html"), "utf8");
const at = html.indexOf('<svg id="band-board"');
assert.ok(at > 0);
const svg = html.slice(at,html.indexOf("</svg>",at));
const records = [];
const groups = [...svg.matchAll(/<g class="(wide|tall)" transform="translate\((\d+) (\d+)\)">\s*<rect width="(\d+)" height="(\d+)"\/>\s*<path d="([^"]*)"\/>/g)];
assert.equal(groups.length,10);
assert.ok(groups[7].index < svg.indexOf('id="band-extra"') && groups[8].index > svg.indexOf('id="band-extra"'));
for (const [,type,left,bottom,width,height,path] of groups) {
  const [w,h] = type === "wide" ? [10,7] : [7,10];
  const u = width/w, v = height/h;
  assert.ok(Number.isInteger(u) && u>0 && Number.isInteger(v) && v>0);
  const dividers = [];
  for (let i=1;i<u;i++) dividers.push("M"+i*w+" 0v"+height);
  for (let i=1;i<v;i++) dividers.push("M0 "+i*h+"h"+width);
  assert.equal(dividers.join(" "),path);
  records.push([+left,+bottom,w,h,u,v]);
}
for (const width of [126,196]) {
  const columns = Array.from({length:width},()=>Array(79).fill(0));
  const n = width === 126 ? 141 : 220;
  const boxes = records.slice(0,width===126?8:10);
  let id = 0;
  for (const [x,y,w,h,c,r] of boxes) {
    assert.ok(x+c*w<=width && y+r*h<=79);
    for (let i=0;i<c;i++) for (let j=0;j<r;j++) {
      id++;
      for (let u=x+i*w;u<x+(i+1)*w;u++) for(let v=y+j*h;v<y+(j+1)*h;v++) {
        assert.equal(columns[u][v],0);
        columns[u][v] = w===10 ? id : -id;
      }
    }
  }
  assert.equal(id,n);
  assert.equal(columns.flat().filter(z=>z===0).length,84);
  for (let x=0;x<width;x++) {
    const col = columns[x];
    const horizontal = new Set(col.filter(z=>z>0)).size;
    const vertical = new Set(col.filter(z=>z<0)).size;
    assert.deepEqual(bandColumn(records,width,x),
      {total:n,horizontal,vertical,empty:col.filter(z=>z===0).length});
  }
  for (const x of [-1,width,0.5,"1"]) assert.equal(bandColumn(records,width,x),null);
  const q = Math.floor(width/10);
  const possible = [];
  for (let X=0;X<=n+1;X++) {
    const Y=n+1-X;
    for (let l=0;l<=2;l++)for (let t=0;t<=3;t++) {
      if (6*l+4*t>14) continue;
      const u=((q+1)*79-7*X-l)/10, v=(q*79-7*X-t)/10;
      if (Number.isInteger(u)&&Number.isInteger(v)&&u>=0&&v>=0&&
          u<=3*(q+1)+2*l&&2*v+3*t>=6*q&&7*Y<=6*u+4*v) possible.push([l,t,u,v]);
    }
  }
  assert.deepEqual(possible,[[1,2,3*q+5,3*q-3]]);
  assert.equal((width-4)%7,3);
  if (process.argv[2]) {
    const code=[
      "from phase_bounds import eight_grids, upper",
      "import json",
      "args=("+width+",79,7,10)",
      "gs=eight_grids(*args)",
      "assert upper(*args)=="+n,
      "print(json.dumps([[g.x,g.y,g.w,g.h,g.columns,g.rows] for g in gs]))"
    ].join("\n");
    const reply = execFileSync("python3",["-B","-c",code],{cwd:process.argv[2],encoding:"utf8"});
    assert.deepEqual(JSON.parse(reply),boxes);
  }
}
console.log("Verified all 322 columns, the 141 and 220 placements, and both hypothetical extra counts.");
