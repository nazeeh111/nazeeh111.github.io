/* Run with Node 20 or later. Pass the problem directory to compare every published sign and lag. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {example, check, read, cycle, align} = require("../research/legendre-333/verify.js");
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

const initial = cycle();
const reference = check(initial.rows);
assert.deepEqual(initial.rows,example("triples"));
assert.deepEqual(initial.positions,[1,2,0]);
assert.deepEqual(initial.sums,[-1,-1,-1]);
assert.equal(reference.accepted,false);
assert.deepEqual(reference.sums,[1,1]);
assert.equal(reference.failed_lags.length,292);
assert.equal(reference.ready,false);
assert(reference.projections.every(r => r.pass));
assert.deepEqual(Array.from({length:18},(_,i) => reference.correlations[9*(i+1)] + 2),
  [-12,0,0,0,4,-36,0,0,4,-12,24,4,28,0,0,4,0,-8]);
if (dir) {
  const article = fs.readFileSync(path.join(dir,"rotate","paper.tex"), "utf8");
  const rows = [...article.matchAll(/^(\d+)&([+-]{37})&([+-]{37})/gm)];
  assert.deepEqual(rows.map(r=>+r[1]),Array.from({length:9},(_,i)=>37*i));
  assert.deepEqual([2,3].map(i=>rows.map(r=>r[i]).join("").split("").map(v=>v==="+"?1:-1)),initial.rows);
}
let regular=0,stationary=0;
const covered = new Set();
for (let j=0;j<27;j++) {
  const pos = [j%3,Math.floor(j/3)%3,Math.floor(j/9)];
  const choice = cycle(pos);
  const report = check(choice.rows);
  assert(!report.accepted);
  covered.add(choice.rows[0].join(""));
  assert.deepEqual(report.sums,[1,1]);
  assert.deepEqual(choice.sums,[-1,-1,-1]);
  assert.equal(choice.regular,(pos[0]+pos[1]+pos[2])%3===0);
  if (choice.regular) { regular++; stationary+=Number(!choice.step); }
  for (let k=0;k<111;k++) {
    const at = x=>x[k]+x[k+111]+x[k+222];
    assert.equal(at(choice.rows[0]),at(initial.rows[0]));
  }
  assert.deepEqual(choice.rows[1],initial.rows[1]);
  for (const [s,col] of choice.indices.entries()) for (const [r,index] of col.entries()) {
    assert.equal(index%37,[1,10,26][s]);
    assert.equal(index%9,3*r);
    assert.equal(choice.rows[0][index],pos[s]===r?1:-1);
  }
  const n = report.correlations.filter((v,s)=>v!==reference.correlations[s]).length;
  assert.equal(n===0,j===7);
  if (j===6) {
    assert.equal(n,214);
    assert.equal(report.correlations[9],-10);
  }
}
assert.equal(covered.size,27);
assert.deepEqual([regular,stationary],[9,3]);
for (const bad of [[0,0,3],[1,1.5,0],[1],null]) assert.throws(()=>cycle(bad));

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
// Independent cross-products in both directions for every alignment.
const expected = {"trivial":[[[],[]],140,194,220,222,[8,324]],"id1-axes":[[[73],[73]],142,208,519,148,[12,322]],"id3-axes":[[[10,100],[10,100]],148,214,5,518,[12,322]],"id4":[[[121,322],[121,322]],146,200,159,222,[12,322]],"id5":[[[211,232],[211,232]],148,218,93,444,[12,322]],"triples":[[[],[]],138,206,5,148,[8,324]]};
for (const [name,want] of Object.entries(expected)) {
  const pair = example(name);
  const d = align(pair);
  const values = [];
  for (const sgn of [1,-1]) for (let i=0;i<333;i++) {
    const product = pair[0].reduce((s,v,k) => s+v*pair[1][(333+sgn*k+i)%333],0);
    values.push((333-product)/2);
  }
  assert.deepEqual(d.series.flat(),values);
  assert.deepEqual([d.multipliers,d.low,d.high,values.indexOf(d.low),values.indexOf(d.high),d.bounds],want);
  assert.equal(d.outside,false);
}
const row = Array.from({length:333},(_,i) => i<167 ? 1 : -1);
const near = row.slice();
for (const i of [2,11,39,60,94]) [near[i],near[i+189]]=[near[i+189],near[i]];
const diagnostic = align([row,near]);
assert.equal(diagnostic.series[0][0],10);
assert.equal(diagnostic.outside,true);
assert.deepEqual(diagnostic.multipliers,[[332],[]]);
assert.deepEqual(diagnostic.bounds,[12,322]);
assert.equal(check([row,near]).accepted,false);
const shift = k => row.map((_,i) => row[(i+k)%333]);
assert.deepEqual(align([shift(29),near]).multipliers,[[332],[]]);
assert.equal(align([row,shift(17)]).low,0);
assert.equal(align([row,row.map(x=>-x)]).bounds,null);
console.log("Verified every distance, both orientations and the first six examples, plus a one-word symmetry rejection.");
console.log("The first six examples, all 27 motions, a positive length-five control and rejection controls passed." +
  (dir ? " All 3,996 signs, the first five lag tables and the worked figure match the research files." : ""));

const {eight} = require("../research/legendre-333/verify.js");
const signatures = new Set();
for (let k=0;k<3;k++) {
  const {marks,first,second,residue,triple} = eight(k);
  assert.equal(marks.length,333);
  assert.equal(marks.filter(t=>t!==0).length,8);
  const c = Array(333).fill(0);
  const cells = new Set();
  for (let i=0;i<333;i++) {
    cells.add([i%9,i%37].join(","));
    for (let j=0;j<333;j++) c[(333+j-i)%333]+=marks[i]*marks[j];
  }
  assert.equal(cells.size,333);
  assert.deepEqual([first,second,residue],[c[1],c[297],2-k]);
  assert.deepEqual(triple,[37*k,111+37*k,222+37*k]);
  const columns = sign => marks.flatMap((x,i)=>x===sign?[i%37]:[]).sort((a,b)=>a-b);
  assert.deepEqual(columns(1),[0,0,0,1]);
  assert.deepEqual(columns(-1),[17,18,19,20]);
  if (dir) {
    const row = JSON.parse(fs.readFileSync(path.join(dir,"eight","anc","pairs.json"),"utf8"))[0][0];
    assert.deepEqual([...columns(1),...columns(-1)],row);
  }
  // Reduce by 1+x^3+x^6 in the row coordinate, leaving all columns.
  const at=(r,j)=>c[(37*r+297*j)%333];
  signatures.add(Array.from({length:6*37},(_,i)=>at(i%6,Math.floor(i/6))-at(6+i%3,Math.floor(i/6))).join(","));
}
assert.equal(signatures.size,1);
assert.throws(()=>eight(-1));
console.log("All three placements have the same primitive power and three distinct extra residues.");

const {skewTrial} = require("../research/legendre-333/verify.js");
const boundaries = dir ? JSON.parse(fs.readFileSync(path.join(dir,"third","anc","boundary.json"),"utf8")) : null;
const sums = dir ? fs.readFileSync(path.join(dir,"third","anc","pairs.txt"),"utf8").trim().split("\n").slice(-2) : null;
for (const i of [0,1]) {
  const {u,rows,mask,changes,neighbors,lag} = skewTrial(i);
  const test = check(rows);
  assert.deepEqual(test.sums,[1,1]);
  assert.equal(test.accepted,false);
  assert.equal(test.failed_lags.length,[308,310][i]);
  assert.deepEqual(changes,[[16,66],[20,62]][i]);
  assert.deepEqual(neighbors,[[184,158],[148,168]][i]);
  assert.equal(lag,[-18,34][i]);
  assert.equal(lag,test.correlations[1]);
  assert.equal(rows[0][0],1);
  for (let k=1;k<333;k++) assert.equal(rows[0][k],-rows[0][333-k]);
  for (let k=0;k<2;k++) {
    const word=rows[k];
    for (let j=0;j<333;j++) assert.equal(mask[k][j],(1-word[j]*word[j*u%333])/2);
    assert.equal(mask[k].filter(Boolean).length,changes[k]);
    if (dir) {
      assert.equal(word.map(x=>x>0?"+":"-").join(""),boundaries[i][k?"b":"a"]);
      for(let j=0;j<111;j++) assert.equal(word[j]+word[j+111]+word[j+222],2*Number(sums[k][j])-3);
    }
  }
  if (dir) {
    assert.equal(u,boundaries[i].multiplier);
    assert.deepEqual(test.correlations,boundaries[i].correlations);
  }
}
assert.throws(()=>skewTrial(2));
console.log("Checked the 1,332 signs and all 666 lag sums of the two skew trials.");

const {reflections} = require("../research/legendre-333/verify.js");
for(const id of ["trivial","id1-axes","id3-axes","id4","id5","triples","trial0","trial1","uniform"]) {
  const rows=id==="uniform"?[Array(333).fill(1),Array(333).fill(-1)]:example(id);
  const data=reflections(rows);
  for(const [i,row] of rows.entries()) {
    // Count ordered differences at reflected positions, including the fixed point.
    const expected=Array.from({length:333},(_,c)=>{
      const diff=row.reduce((s,u,j)=>s+Number(u!==row[(2*c+333-j)%333]),0);
      return [diff/2,(332-diff)/2];
    });
    const {counts,centers,rule,minimum}=data[i];
    assert.deepEqual(counts,expected);
    for(const k of [0,1]) {
      const slice=expected.map(x=>x[k]);
      assert.equal(centers[k],slice.indexOf(Math.min(...slice)));
    }
    assert.equal(minimum,Math.min(...expected.flat()));
    assert.equal(counts[centers[rule]][rule],minimum);
  }
}
assert.throws(()=>reflections([[],[]]));
console.log("Both mirror rules verified at every center for nine pairs.");

// Direct independent characterization of all admissible affine comparisons.
const {triples} = require("../research/legendre-333/verify.js");
const hs = [1,10,112,121,211];
const roots = Array.from({length:333},(_,j)=>j).filter(j=>j**3%333===1);
assert.deepEqual(new Set(roots), new Set(hs.flatMap(h=>[h,h*h%333])));
for(const id of ["trivial","id1-axes","id3-axes","id4","id5","triples","trial0","trial1"]) {
  const rows=example(id);
  for(const h of hs) {
    let tested=0;
    for(let c=0;c<333;c++) {
      const move=j=>(h*j+c)%333;
      if(move(move(move(0)))!==0) continue;
      const offsets=[c,(333-c)%333];
      const reading=triples(rows,h,offsets);
      for(const [w,row] of rows.entries()) {
        const {cycles,fixed,changes,mixed}=reading[w];
        const T=j=>(h*j+offsets[w])%333;
        const coverage=Array(333).fill(0);
        for(const {indices:[u,v,t],different} of cycles) {
          assert(u<v && u<t && T(u)===v && T(v)===t && T(t)===u);
          assert.equal(different,Math.abs(row[u]+row[v]+row[t])===1);
          coverage[u]++;coverage[v]++;coverage[t]++;
        }
        const count=row.reduce((s,x,i)=>s+x*row[T(i)],0);
        assert.equal(changes,(333-count)/2);
        assert.equal(changes,mixed*2);
        assert.equal(fixed,coverage.filter(n=>n===0).length);
        assert(coverage.every((n,i)=>n===Number(T(i)!==i)));
        assert.equal(333-row.reduce((s,x,i)=>s+x*row[T(T(i))],0),2*changes);
      }
      tested++;
    }
    assert.equal(tested, h===112||h===1 ? 3 : 111);
  }
}
for(const [h,c] of [[10,[0,2]],[1,[3,0]],[3,[0,0]],[112,[111,111.5]],[10,[333,0]],[10,[0]]]) {
  assert.throws(()=>triples([a,b],h,c));
}
const demonstration=example("id3-axes").map(r=>r.slice());
assert.deepEqual(triples(demonstration,10,[0,0]).map(r=>r.mixed),[0,0]);
[demonstration[0][1],demonstration[0][2]]=[demonstration[0][2],demonstration[0][1]];
const flipped=triples(demonstration,10,[0,0]);
assert.deepEqual(flipped.map(r=>r.changes),[4,0]);
assert.deepEqual(flipped[0].cycles.filter(c=>c.different).map(c=>c.indices),[[1,10,100],[2,20,200]]);
assert.deepEqual(check(demonstration).sums,[1,1]);
assert(!check(demonstration).accepted);
console.log("Verified every three-cycle and inverse on eight pairs and both states of the swap.");
