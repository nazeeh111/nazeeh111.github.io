"use strict";
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {execFileSync} = require("node:child_process");
const {join} = require("node:path");
const root = join(__dirname, "..", "research", "pallet-loading");
const {lineCapacity} = require(join(root, "half-turn.js"));
const html = readFileSync(join(root, "index.html"), "utf8");
const start = html.indexOf('<svg id="turn-board"');
assert.ok(start > 0);
const svg = html.slice(start, html.indexOf("</svg>", start));
assert.match(svg, /viewBox="0 0 1007 381"/);
assert.match(svg, /transform="translate\(0 381\) scale\(1 -1\)"/);
assert.match(svg, /<use id="turn-copy" href="#turn-base" transform="translate\(1007 327\) rotate\(180\)"\/>/);
function parse(id, end) {
  const content = svg.split('<g id="' + id + '">')[1].split(end)[0];
  return [...content.matchAll(/<g class="(wide|tall)" transform="translate\((\d+) (\d+)\)">\s*<rect fill="(#[0-9a-f]+)" stroke="#142b40" stroke-width="1.7" width="(\d+)" height="(\d+)"\/>\s*<path fill="none" stroke="#fff" stroke-width="1.45" d="([^"]*)"\/>/g)]
    .map(([,type,x,y,fill,width,height,path]) => {
      // WebKit can omit ancestor selector rules in a rotated SVG use.
      assert.equal(fill, type === "wide" ? "#246492" : "#99d2df");
      const [w,h] = type === "wide" ? [37,18] : [18,37];
      const c = width/w, r = height/h;
      assert.ok(Number.isInteger(c) && Number.isInteger(r) && c*r > 0);
      const cuts = [];
      for (let i=w;i<+width;i+=w) cuts.push("M"+i+" 0v"+height);
      for (let i=h;i<+height;i+=h) cuts.push("M0 "+i+"h"+width);
      assert.equal(path, cuts.join(" "));
      return [+x,+y,w,h,c,r];
    });
}
const base = parse("turn-base", "<use");
assert.equal(base.length, 8);
const copy = base.map(([x,y,w,h,c,r]) => [1007-x-w*c,327-y-h*r,w,h,c,r]);
const cap = parse("turn-cap", "</svg>");
assert.deepEqual(cap, [[0,327,37,18,27,3]]);
const cells = new Uint8Array(1007*381);
const counts = [];
let count = 0;
for (const stage of [base,copy,cap]) {
  for (const [x,y,w,h,c,r] of stage) {
    assert.ok(x >= 0 && y >= 0 && x+w*c <= 1007 && y+h*r <= (stage === cap ? 381 : 327));
    for (let i=x;i<x+w*c;i++) for (let j=y;j<y+h*r;j++) {
      assert.equal(cells[1007*j+i]++, 0);
    }
    count += c*r;
  }
  counts.push(count);
}
assert.deepEqual(counts, [247,494,575]);
const labels = [...html.matchAll(/data-stage="(\d+)" aria-pressed="(true|false)">[^<]*<b>(\d+)<\/b>/g)];
assert.deepEqual(labels.map(([,i,p,n]) => [+i,p,+n]), counts.map((n,i) => [i,String(i===2),n]));
assert.equal(cells.filter(x => x === 0).length, 717);
assert.equal(1007*381-576*18*37, 51);
assert.equal(567*213, 120771);
assert.equal(576*10*21, 120960);
for (const [axis,wall,changed] of [[0,1007,567],[1,381,213]]) {
  const max = Math.floor(wall/37);
  for (let i=0;i<=max;i++) {
    const long = max-i;
    let short = 0;
    while (long*37+(short+1)*18 <= wall) short++;
    let after = 0;
    while (long*21+(after+1)*10 <= changed) after++;
    assert.ok(after >= short);
    assert.equal(short, 2*i + Number(i >= (axis === 0 ? 10 : 7)));
    assert.equal(after, short + Number(axis === 0 && i >= 20));
    assert.deepEqual(lineCapacity(axis,i), {length:wall,changed,long,before:short,after});
  }
  for (const i of [-1,max+1,0.5,"2",NaN]) assert.throws(() => lineCapacity(axis,i),RangeError);
}
assert.throws(() => lineCapacity(2,1),RangeError);
console.log("17 grids, 575 tiles, all cells and 39 line capacities checked");
if (process.argv[2]) {
  const proof = [
    "import json,sys",
    "from one_change import split_grids,bounds",
    "from cyclic import Grid,verify_grids",
    "a=(1007,381,18,37)",
    "grids=[Grid(*g) for g in json.load(sys.stdin)]",
    "assert tuple(grids)==split_grids(*a)",
    "assert verify_grids(*a,575,grids) and not verify_grids(*a,576,grids)",
    "assert bounds(*a)[0]==575",
  ];
  execFileSync("python3", ["-c", proof.join("\n")],
    {cwd:process.argv[2],input:JSON.stringify([...base,...copy,...cap])});
  console.log("All displayed grids match split_grids and pass the original-input verifier");
}
