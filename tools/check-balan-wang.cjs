// Run with Node 20+. Optionally pass a checkout of problems/balan-wang.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "../research/balan-wang");
const proof = require(path.join(base, "proof.js"));
const data = require(path.join(base, "records.js"));
const read = (...parts) => JSON.parse(fs.readFileSync(path.join(...parts), "utf8"));
const source = process.argv[2];
let total = 0;

assert.deepEqual(Object.keys(data),["4","5","6","7","8","9","10"]);
const separated = [];
for (const [key, row] of Object.entries(data)) {
  const m = Number(key), {file, frame, cyclic, amplification} = row;
  assert.equal(proof.shape(frame),m);
  const expected = [35,126,462,1716,6435,24310,92378][m-4];
  const witness = proof.interval(frame,frame.witness);
  const first = proof.interval(frame,Array.from({length:m},(_,i)=>i));
  const grid = witness.map(z=>BigInt(z.replace(".","")));
  assert.equal(grid[1]-grid[0],1n);
  assert(grid[0]*BigInt(frame.den)>=BigInt(frame.lo)*10n**10n);
  assert(grid[1]*BigInt(frame.den)<=BigInt(frame.hi)*10n**10n);
  assert(BigInt(first[0].replace(".",""))>grid[1]);
  if (BigInt(frame.lo)*BigInt(cyclic[2])>BigInt(cyclic[1])*BigInt(frame.den)) separated.push(m);
  if (source) {
    const root = path.join(source,"certificates");
    const c = read(root,"cyclic","cyclic-"+m+".json");
    const k = read(root,"amplification",file);
    assert.deepEqual(frame,read(root,"frames",file));
    assert.deepEqual(cyclic,[c.lo,c.hi,c.den]);
    assert.deepEqual(amplification,[k.lo,k.hi,k.den]);
    assert.deepEqual(k.rows,frame.rows);
    assert.equal(c.m,m);
  }
  let last = 0;
  const count = proof.verify(frame, done => {
    assert.equal(done-last,1024);
    assert(done<=expected);
    last=done;
  });
  assert.equal(count,expected);
  total += count;
  console.log("m",m,"witness",witness.join(" .. "),"first",first.join(" .. "),"blocks",count);
}
assert.deepEqual(separated,[4,5,6,8,10]);
assert.equal(total,125462);
if (source) {
  assert.deepEqual(fs.readFileSync(path.join(base,"paper.pdf")),fs.readFileSync(path.join(source,"paper.pdf")));
}
const a = data[4].frame;
assert.throws(()=>proof.verify({...a,hi:a.lo,lo:a.lo-1}),/upper endpoint/);
assert.throws(()=>proof.verify({...a,lo:a.hi,hi:a.hi+1}),/lower bound/);
assert.throws(()=>proof.verify({...a,rows:[a.rows[1],...a.rows.slice(1)]}),/lower bound/);
assert.throws(()=>proof.interval(a,[0,0,2,3]),/row set/);
assert.throws(()=>proof.interval(a,[1,2,3,7]),/row set/);
assert.throws(()=>proof.verify({...a,witness:[1,2,true,6]}),/row set/);
assert.throws(()=>proof.verify({...a,den:2**53}),/interval/);
const edge = {format:"bw-direction-v1",rows:[[1,0],[24,7],[24,-7]],lo:1,hi:2,den:10,witness:[0,1]};
assert.equal(proof.verify(edge),3);
assert.deepEqual(proof.interval(edge,edge.witness),["0.1999999999","0.2000000000"]);
assert.throws(()=>proof.verify({...edge,lo:2,hi:3}),/lower bound/);
console.log("Passed",total,"blocks, endpoint orientation and rejection tests"+(source?", source records and PDF":""));
