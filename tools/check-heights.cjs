"use strict";
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {adjacentHeights} = require("../research/pallet-loading/heights.js");

for (const v of ["", "-148", "1.0", "1e4", "1".repeat(161), "147", "0"])
  assert.equal(adjacentHeights(v), null);
assert.deepEqual(adjacentHeights(" 0898 "),{
  width:49512n,lowCap:111627n,low:111626n,high:112527n
});

const cases=[];
for(const i of [148n,149n,898n,1n<<128n,10n**159n,10n**160n-1n]) {
  const {width,lowCap,low,high}=adjacentHeights(i.toString());
  assert.equal(width,122n+55n*i);
  assert.equal(lowCap-low,1n);
  assert.equal(width*124n-55n*low,58n);
  assert.equal(width*125n-55n*high,15n);
  cases.push([width,lowCap,low,high].map(String));
}
if(process.argv[2]) {
  const verify = [
    "import sys,json",
    "from coordinated import paired_strip,verify_paired,reconstruct",
    "from three_cells import sharp_grids,sharp_maximum",
    "from cyclic import verify_grids",
    "for line in json.load(sys.stdin):",
    "    w,bound,low,high=map(int,line)",
    "    a=(w,124,5,11)",
    "    b=(w,125,5,11)",
    "    assert sharp_maximum(*a)==low and bound==low+1",
    "    layout=sharp_grids(*a)",
    "    assert verify_grids(*a,low,layout)",
    "    assert not verify_grids(*a,bound,layout)",
    "    t=paired_strip(*b)",
    "    assert t.count==high and t.waste==15",
    "    assert verify_paired(*b,high,t)",
    "    assert not verify_paired(*b,high+1,t)",
    "    grids,gaps=reconstruct(*b)",
    "    assert verify_grids(*b,high,grids)",
    "print('Both heights agree with the original packing certificates.')",
  ].join("\n");
  process.stdout.write(execFileSync("python3",["-c",verify],{
    cwd:process.argv[2],input:JSON.stringify(cases),encoding:"utf8"
  }));
}
console.log("Checked "+cases.length+" widths, including a 160-digit input.");
