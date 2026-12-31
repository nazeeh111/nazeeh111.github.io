"use strict";

/* Run with node tools/check-tournament.cjs. This witness table is in
   problems/adams-tournaments/interval-choice.txt at 81f44d41.
   Each entry is the total after reversing one result. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "../research/adams-tournaments");
const t = require(path.join(root,"flip.js"));
const page = fs.readFileSync(path.join(root,"index.html"),"utf8");
const witness = [
  322,206,235,256,213,96,286,148,211,232,184,326,238,258,234,
  240,182,158,177,175,151,124,267,165,291,186,152,210
];
const key = c=>c.join(".");
const sum = v=>v.reduce((x,y)=>x+y,0);
function counts(rows,base,expected) {
  assert.equal(t.cycles(rows).length,base);
  const arcs=t.arcs(rows);
  assert.equal(arcs.length,rows.length*(rows.length-1)/2);
  for (const [p,[i,j]] of arcs.entries()) {
    const data=t.compare(rows,i,j);
    const reverse=t.reverse(rows,i,j);
    assert.deepEqual(t.reverse(reverse,j,i),rows);
    assert.equal(data.after.length,expected[p]);
    assert.equal(data.before.length,base);
    assert.equal(data.change,expected[p]-base);
    assert.equal(data.change,data.gained.length-data.lost.length);
    assert.equal(data.before.length,sum(data.oldCounts));
    assert.equal(data.after.length,sum(data.newCounts));
    assert.deepEqual(data.kept.concat(data.lost).map(key).sort(),data.before.map(key).sort());
    assert.deepEqual(data.kept.concat(data.gained).map(key).sort(),data.after.map(key).sort());
    assert.equal(new Set(data.after.map(key)).size,data.after.length);
    for(const c of data.after) {
      assert(c.length>=3 && new Set(c).size===c.length && c[0]===Math.min(...c));
      for(const [k,v] of c.entries()) assert((reverse[v]>>c[(k+1)%c.length])&1);
    }
  }
}
counts(t.matches.four,3,[1,0,3,1,3,3]);
counts(t.matches.eight,210,witness);
for(const html of [t.smallView(1,2),t.eightView(2,4),t.smallMessage(1,2)]) assert(page.includes(html));
const r=t.compare(t.matches.eight,2,4);
assert.deepEqual(r.oldCounts,[15,26,45,55,48,21]);
assert.deepEqual(r.newCounts,[15,27,44,56,47,22]);
assert.deepEqual([r.lost.length,r.gained.length],[30,31]);
assert.equal(2406282-418379+290943,2278846);
console.log("Matched all 34 game choices, their cycle sets, and the script-free examples.");
