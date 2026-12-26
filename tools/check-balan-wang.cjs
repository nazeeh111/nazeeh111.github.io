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
assert.equal(proof.display(369049630,2000000000),"369049630/2000000000");
assert.equal(proof.display(2153824900,200000000),"2153824900/200000000");
assert.equal(proof.display(1,1),"1");
assert.equal(proof.display(1,1000),"0.001");
assert.throws(()=>proof.display(1,0), /fraction/);
assert.throws(()=>proof.display(2**53,10), /fraction/);


assert.deepEqual(Object.keys(data),["4","5","6","7","8","9","10","4k"]);
const separated = [];
for (const [key, row] of Object.entries(data)) {
  const {file, frame, cyclic, gain} = row;
  const m = key === "4k" ? 4 : Number(key);
  const digits = Math.max(10, String(frame.den).length-1);
  assert.equal(proof.shape(frame),m);
  const expected = [35,126,462,1716,6435,24310,92378][m-4];
  const witness = proof.interval(frame,frame.witness,digits);
  const first = proof.interval(frame,Array.from({length:m},(_,i)=>i),digits);
  const grid = witness.map(z=>BigInt(z.replace(".","")));
  assert.equal(grid[1]-grid[0],1n);
  assert(grid[0]*BigInt(frame.den)>=BigInt(frame.lo)*10n**BigInt(digits));
  assert(grid[1]*BigInt(frame.den)<=BigInt(frame.hi)*10n**BigInt(digits));
  assert(BigInt(first[0].replace(".",""))>grid[1]);
  if (BigInt(frame.lo)*BigInt(cyclic[2])>BigInt(cyclic[1])*BigInt(frame.den)) separated.push(key);
  if (source) {
    const root = path.join(source,"certificates");
    const c = read(root,"cyclic","cyclic-"+m+".json");
    const k = key === "4k" ? read(source,"criteria","row-k-gain.json") : read(root,"amplification",file);
    assert.deepEqual(frame,key === "4k" ? read(source,"criteria",file) : read(root,"frames",file));
    assert.deepEqual(cyclic,[c.lo,c.hi,c.den]);
    assert.deepEqual({...gain,rows:frame.rows},k);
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
  assert.equal(proof.verifyGain(frame, gain),expected);
  const pair = row.pair;
  const alt = pair.alternative;
  assert.equal(proof.comparison(frame,pair),m===9?0:-1);
  const [orig,newScore] = [proof.verifyChannel(frame,pair.initial), proof.verifyChannel(alt,pair.channel)];
  assert.equal(proof.verify(alt),expected);
  assert.equal(orig.blocks,expected);
  assert.equal(newScore.blocks,expected);
  assert.equal(orig.tested,[11,25,72,273,462,1598,9232][m-4]);
  assert.equal(orig.tested,newScore.tested);
  if (source) {
    if (m===4) assert.deepEqual(alt,read(source,"radius","unit-direction.json"));
    else {
      const {search,channel,...stored}=read(source,"radius","refined","m"+m+".json");
      const initial=read(source,"radius","sources.json")[key];
      assert.deepEqual(alt,stored);
      assert.deepEqual(channel,pair.channel);
      assert.deepEqual(pair.initial,initial.channel);
      assert.deepEqual(search.start_rows,frame.rows);
      assert.equal(initial.path,"certificates/frames/"+file);
    }
  }
  total += count;
  console.log("m",m,"witness",witness.join(" .. "),"first",first.join(" .. "),"blocks",count);
}
assert.deepEqual(separated,["4","5","6","8","10","4k"]);
assert.equal(total,125497);
if (source) {
  assert.deepEqual(fs.readFileSync(path.join(base,"paper.pdf")),fs.readFileSync(path.join(source,"paper.pdf")));
}
const a = data[4].frame;
const c4=data[4].pair.initial;
assert.throws(()=>proof.verifyChannel(a,{...c4,lo:c4.hi,hi:c4.hi+1}),/lower bound/);
assert.throws(()=>proof.verifyChannel(a,{...c4,lo:c4.lo-1,hi:c4.lo}),/witness/);
assert.throws(()=>proof.verifyChannel(a,{...c4,signs:[1,1,false,1]}),/corner/);
assert.throws(()=>proof.verifyChannel(a,{...c4,signs:Array(4)}),/corner/);
assert.throws(()=>proof.verifyChannel(a,{...c4,tested_corners:10}),/count/);
assert.throws(()=>proof.comparison(a,{...data[4].pair,channel:c4}),/increase/);
const gain = data[4].gain;
assert.throws(()=>proof.verifyGain(a,{...gain,lo:gain.hi,hi:gain.hi+1}),/lower witness/);
assert.throws(()=>proof.verifyGain(a,{...gain,lo:gain.lo-2,hi:gain.lo-1}),/upper endpoint/);
assert.throws(()=>proof.verifyGain(a,{...gain,den:2**53}),/bracket/);
assert.throws(()=>proof.verifyGain(a,{...gain,witness:[1,2,3,3]}),/row set/);
assert.throws(()=>proof.verifyGain(a,{...gain,rows:data["4k"].frame.rows}),/different rows/);
assert.throws(()=>proof.verifyGain({...a,rows:Array(7).fill(a.rows[0])},gain),/Rank-deficient/);
assert.throws(()=>proof.verifyGain(a,{...gain,rows:Array(7)}),/different rows/);
assert.throws(()=>proof.verifyGain(a,{...gain,rows:Array.from({length:7},()=>Array(4))}),/different rows/);
assert.throws(()=>proof.verifyGain(a,{...gain,witness:Array(4)}),/row set/);
assert.throws(()=>proof.verify({...a,witness:Array(4)}),/row set/);
assert.throws(()=>proof.verify({...a,rows:a.rows.map(()=>[1,2,,4])}),/row/);
const k = data["4k"];
assert(BigInt(a.lo)*BigInt(k.frame.den)>BigInt(k.frame.hi)*BigInt(a.den));
assert(BigInt(gain.lo)*BigInt(k.gain.den)>BigInt(k.gain.hi)*BigInt(gain.den));
const tight={format:"bw-direction-v1",rows:[[1,0],[0,1],[1,1]],lo:5,hi:6,den:10,witness:[0,2]};
// A separate nonsymmetric design, with total Gram eigenvalues 1 and 2.
assert.equal(proof.verify(tight),3);
// Unequally scaled directions force the exact fallback even at 128 bits.
// For this array K^2 = (23+5 sqrt(17))/4.
const uneven={...tight,rows:[[4000000000000000,0],[0,1],[1,1]]};
const precise={format:"bw-amplification-v1",lo:330210266830425,hi:330210266830426,
               den:100000000000000,witness:[1,2]};
assert.equal(proof.verify(uneven),3);
assert.equal(proof.verifyGain(uneven,precise),3);
assert.throws(()=>proof.verifyGain(uneven,{...precise,hi:precise.lo,lo:precise.lo-1}),/upper endpoint/);
assert.throws(()=>proof.verifyGain(uneven,{...precise,lo:precise.hi,hi:precise.hi+1}),/lower witness/);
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
console.log("Passed",total,"blocks per design for ω and τ, original K, endpoint orientation and rejection tests"+(source?", source records and PDF":""));
