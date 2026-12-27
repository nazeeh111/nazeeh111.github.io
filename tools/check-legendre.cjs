/* Run with Node 20 or later. Pass the problem directory to compare every published sign and lag. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {example, check, read} = require("../research/legendre-333/verify.js");
const dir = process.argv[2];
const get = name => JSON.parse(fs.readFileSync(path.join(dir, "evidence", name + ".json"), "utf8"));
const ledger = dir ? get("lags") : null;
for (const [id, count, left] of [
  ["trivial",172,54], ["id1-axes",160,52], ["id3-axes",186,56], ["id4",144,48], ["id5",150,48]
]) {
  const data = example(id);
  assert.deepEqual(read(JSON.stringify(data)), data);
  const result = check(data);
  assert.equal(result.accepted, false);
  assert.deepEqual(result.sums, [1,1]);
  assert.equal(result.ready, true);
  assert.equal(result.remainingFailed.length, left);
  assert.equal(result.failed_lags.length, count);
  assert.equal(result.correlations.length, 333);
  for (let s=1;s<333;s++) assert.equal(result.correlations[s],result.correlations[333-s]);
  if (dir) {
    assert.deepEqual(data, get("witnesses/" + id));
    assert.deepEqual(result.correlations, ledger[id]);
  }
}
const [a,b] = example("trivial");
assert.deepEqual(check([a,b]).correlations.slice(0,3),[666,-2,14]);
const x=[1,-1,-1,1,1],y=[1,-1,1,-1,1];
assert(check([x,y],5).accepted);
assert(!check([x,y.map(s=>-s)],5).accepted);
assert(!check([x,x],5).accepted);
const negative = check([a.map(s=>-s), b]);
assert.equal(negative.ready,false);
assert.equal(negative.accepted,false);
assert.deepEqual(negative.correlations,check([a,b]).correlations);
assert.throws(()=>read("[[1],[-1]]"), /Row A has 1 entry\. It needs 333\./);
assert.throws(()=>read("[[1,1],[-1]]"), /Row A has 2 entries\. It needs 333\./);
for (const bad of ["", "[[1],[-1]]", "[]", "null", "[", JSON.stringify([a,a.slice(1)]),
  JSON.stringify([a,b]).replace("1","1.0"), JSON.stringify([a,b]).replace("-1","true"),
  JSON.stringify([a,b]).replace("-1","0"), JSON.stringify([a,b]).replace("-1","11")]) {
  assert.throws(()=>read(bad));
}
console.log("Five examples, a positive length-five control and rejection controls passed." +
  (dir ? " All 3,330 signs and 1,665 integer results match the research files." : ""));
