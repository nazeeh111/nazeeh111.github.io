"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {sampleRows} = require("../research/pallet-loading/words.js");
const html = fs.readFileSync(path.join(__dirname,"../research/pallet-loading/index.html"),"utf8");
const svg = html.match(/<svg id="word-board"[^>]*>[\s\S]*?<\/svg>/)[0];
assert.match(svg, /viewBox="0 0 50 31"/);
assert.match(svg, /transform="translate\(0 31\) scale\(1 -1\)"/);
assert.match(svg, /d="M10.5 0V31" class="reference"/);
function rects(name) {
  const group = svg.split('<g id="word-'+name+'">')[1].split("</g>")[0];
  return Array.from(group.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" class="(\w+)"\/>/g),
    m=>[...m.slice(1,5).map(Number), m[5]]);
}
const tiles = rects("tiles"), gaps = rects("gaps"), outlines = rects("frames");
assert.equal(tiles.length,55);
assert.equal(outlines.length,7);
assert.equal(gaps.length,2);
const cells = Array.from({length:31},()=>Array(50).fill(null));
for (const [x,y,w,h,kind] of tiles.concat(gaps)) {
  if (kind!=="gap") assert.deepEqual([w,h],kind==="wide"?[7,4]:[4,7]);
  for (let i=x;i<x+w;i++) for (let j=y;j<y+h;j++) {
    assert.equal(cells[j][i],null);
    cells[j][i]=kind;
  }
}
assert.ok(cells.every(row=>row.every(Boolean)));
assert.equal(cells.flat().filter(v=>v==="gap").length,10);
assert.equal(Math.floor(50*31/28),55);
const inputs = Array.from(html.matchAll(/name="word-start" value="(\d)"( checked)?/g));
assert.deepEqual(inputs.map(m=>+m[1]),[0,1,2,3,4,5,6]);
assert.deepEqual(inputs.filter(m=>m[2]).map(m=>+m[1]),[3]);
for (const t of [-1,7,1.5,NaN,"3",null]) assert.equal(sampleRows(t),null);
for (let t=0;t<7;t++) {
  const {rows,gaps:holes,message} = sampleRows(t);
  const actual = [];
  for (let j=t;j<31;j+=7) {
    for (let i=0;i<50;i++) if (cells[j][i]==="gap") actual.push([i,j]);
  }
  assert.deepEqual(holes,actual);
  assert.equal(holes.length,t<3?2:1);
  assert.deepEqual(rows,Array.from(cells.keys()).filter(y=>y%7===t));
  for (const [,y,,h,kind] of tiles) if (kind==="tall")
    assert.equal(rows.filter(j=>j>=y && j<y+h).length,1);
  assert.match(message,t===0?/Both sides/:/right side is clear/);
}
assert.deepEqual(rects("rows").map(r=>r[1]),sampleRows(3).rows);
console.log("55 tiles, ten vacancies, seven row samples checked.");
if (process.argv[2]) {
  const code=[
    "import json",
    "from wall_words import two_turns",
    "from cyclic import verify_grids",
    "from effective import decide, six_maximum",
    "assert six_maximum(50,31,4,7,exhaustive=True)==55",
    "assert not decide(50,31,4,7,56)",
    "for j in (0,1,2,2**200):",
    "    board=22+28*j,31,4,7",
    "    assert verify_grids(*board,24+31*j,two_turns(*board))",
    "gs=two_turns(50,31,4,7)",
    "print(json.dumps([[g.x,g.y,g.w,g.h,g.columns,g.rows] for g in gs]))"
  ].join("\n");
  const grids = JSON.parse(execFileSync("python3",["-c",code],{cwd:process.argv[2],encoding:"utf8"}));
  const built=[];
  grids.forEach(([x,y,w,h,c,r],i)=>{
    assert.deepEqual(outlines[i],[x,y,w*c,h*r,"outline"]);
    for(let u=0;u<c;u++) for(let v=0;v<r;v++) built.push([x+u*w,y+v*h,w,h,w===7?"wide":"tall"]);
  });
  assert.deepEqual(built,tiles);
  console.log("Seven frames and 55 positions agree with the certificate. Four widths passed.");
}
