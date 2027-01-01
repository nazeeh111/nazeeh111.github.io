"use strict";
const assert = require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const local=join(__dirname,"..","research","decision-tree-learning","skipped-votes");
const {runPath,catalogue}=require(join(local,"vote.js"));
const source=readFileSync(join(local,"learned.js"),"utf8");
assert(source.startsWith("const LEARNED = ") && source.endsWith(";\n"));
const runs=JSON.parse(source.slice(16,-2));
const data=process.argv[2] ? JSON.parse(readFileSync(process.argv[2],"utf8")) : null;
if(data) assert.deepEqual(runs,data);
let examined=0;
function count(t) {
  if (!Array.isArray(t)) {assert(t===0||t===1);return 1;}
  assert.equal(t.length,3);
  return count(t[1])+count(t[2]);
}
assert.equal(runs.length,3);
for(let j=0;j<runs.length;j++) {
  const run=runs[j];
  assert.equal(count(run.tree),[126,110,78][j]);
  const map=catalogue(run);
  assert.equal(map.cells.length,4096);
  assert.equal(map.errors.length,[0,128,512][j]);
  let missed=0, depth=0;
  const groups={};
  for(let x=0;x<4096;x++) {
    const path=runPath(run.tree,x);
    const truth=[0,1,2,3].map(k=>[0,1,2].reduce((a,b)=>a+((x>>(3*k+b))&1),0)>=2);
    const label=+(truth[0]&&truth[1] || truth[1]&&truth[2] || truth[2]&&truth[3]);
    assert.equal(path.truth,label);
    assert(path.skip.length>0);
    assert.equal(path.asked[0],3);
    assert(path.skip.includes(truth[1]?"D":"A"));
    assert.equal(path.asked.length,new Set(path.asked).size);
    assert.equal(map.cells[x],path.result===label?label:2);
    assert(path.result<=label);
    missed+=+(path.result!==label);
    depth=Math.max(depth,path.asked.length);
    const key=[..."ABCD"].filter(t=>!path.skip.includes(t)).join("");
    groups[key]=(groups[key]||0)+1;
    examined++;
  }
  assert.equal(depth,run.depth);
  assert.equal(missed,run.errors);
  assert.deepEqual(groups,run.paths);
}
console.log(JSON.stringify({trees:runs.length,predictions:examined,compared:Boolean(data)}));
