"use strict";
// node tools/check-pivots.cjs [path to "verify_pivot_order.py browser" output]
const assert=require("node:assert/strict");
const {names,orders,words,rule,tree,trace,preorder,profile,digits}=
  require("../research/decision-tree-learning/pivots/pivots.js");
const oracle=process.argv[2] ? JSON.parse(require("node:fs").readFileSync(process.argv[2],"utf8")) : null;
assert.equal(orders.length,120);
assert.equal(new Set(orders).size,120);
assert.equal(words.length,32);
assert.equal(new Set(words).size,32);
assert.equal(preorder(tree(null,0)),"BC0DA0E011ED0AC0111");
assert.equal(preorder(tree("ABCDE",0)),"DE0BC0A011BC01ACE0111");
assert.deepEqual(profile(0).counts,{11:88,12:16,13:8,14:8});
const lower=[10,8,6,6,5,5,4,4,3,3,2,2,2,2,2,2,1];
const truth=4243388416;
const label=x=>(truth>>>x)&1;
for (const x of words) {
  assert.equal(rule(x),label(x));
  assert.equal(digits(x),[0,1,2,3,4].map(i=>x>>i&1).join(""));
}
let trials=0;
for (let allowed=0;allowed<=16;allowed++) {
  const measured={};
  for (const p of [null,...orders]) {
    const t=tree(p,allowed);
    if (oracle) assert.equal(preorder(t),oracle[p||"ordinary"][allowed]);
    if (p) {
      assert.equal([...p].sort().join(""),names);
      measured[t.size]=(measured[t.size]||0)+1;
      assert.ok(t.size>=lower[allowed]);
    } else assert.equal(t.size,lower[allowed]);
    const groups=new Map();
    let errors=0;
    for (const x of words) {
      const path=trace(p,allowed,x);
      let key="", node=t, base=0, free=p||names;
      for (const {test,answer,virtual} of path.steps) {
        assert.ok(free.includes(test));
        assert.equal(node.test,test);
        assert.equal(answer,x>>names.indexOf(test)&1);
        const expected=[{word:base,changed:null,answer:label(base)}];
        let previous=base;
        for (const name of free) {
          previous |= 1<<names.indexOf(name);
          expected.push({word:previous,changed:name,answer:label(previous)});
        }
        assert.deepEqual(virtual,expected);
        if(p) assert.equal(test,expected.find(s=>s.answer===1).changed);
        base |= answer<<names.indexOf(test);
        free=free.replace(test,"");
        key+=test+answer;
        node=answer?node.high:node.low;
      }
      assert.equal(path.label,node.label);
      assert.equal(node.size,1);
      assert.equal(path.volume,2**free.length);
      if (!groups.has(key)) groups.set(key,{count:0,wrong:0,path});
      const group=groups.get(key);
      group.count++;
      group.wrong+=Number(path.label!==label(x));
      errors+=Number(path.label!==label(x));
      trials++;
    }
    for (const {count,wrong,path} of groups.values()) {
      assert.equal(count,path.volume);
      assert.equal(wrong,path.wrong);
    }
    assert.equal(groups.size,t.size);
    assert.equal(errors,t.wrong);
    assert.ok(errors<=allowed);
  }
  const info=profile(allowed);
  assert.deepEqual(info.counts,measured);
  assert.equal(info.ordinary,lower[allowed]);
  assert.equal(info.best.size,Math.min(...Object.keys(measured).map(Number)));
  assert.equal(info.worst.size,Math.max(...Object.keys(measured).map(Number)));
}
for (const p of [false,"","BAC","ABCDEE","ABDEE"]) assert.throws(()=>tree(p,0),RangeError);
for (const d of [-1,17,"2",1.2,NaN]) assert.throws(()=>tree("ABCDE",d),RangeError);
for (const x of [-1,32,"0",1.2,NaN]) assert.throws(()=>trace("ABCDE",1,x),RangeError);
console.log(trials,"input traces passed for every order, the unrestricted tree and 17 error allowances.");
if (oracle) {
  assert.equal(Object.keys(oracle).length,121);
  console.log("All 2,057 ordinary trees match the independent Python output exactly.");
}
