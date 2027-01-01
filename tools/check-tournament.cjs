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

// Count simple cycles by largest label, extending paths in decreasing
// order of unused sets. All intermediate integer counts are below 3·16! < 2^53.
function profileByLength(rows) {
  const n=rows.length, a=Array(n-2).fill(0), pop=new Uint8Array(1<<n);
  for(let i=1;i<pop.length;i++) pop[i]=pop[i>>1]+(i&1);
  const dp=new Float64Array(n*(1<<(n-1)));
  for(let v=2;v<n;v++){
    const full=(1<<v)-1;
    dp.fill(0,0,(full+1)*n);
    dp[full*n+v]=1;
    for(let m=full;m>=0;m--){
      for(let i=0;i<=v;i++){
        const ways=dp[m*n+i];
        if(!ways)continue;
        if(rows[i]&(1<<v))a[v-2-pop[m]]+=ways;
        for(let z=m&rows[i];z;z&=z-1){
          const b=z&-z;
          dp[(m^b)*n+31-Math.clz32(b)]+=ways;
        }
      }
    }
  }
  return a;
}
const p=require(path.join(root,"profiles.js"));
if (require.main===module && process.argv[2]) {
  assert.equal(p.reversalCertificate, fs.readFileSync(process.argv[2],"utf8").trimEnd());
}
for (const n of [11,15]) {
  const group=p.profiles[n], g=group.masks;
  assert.equal(group.players,n);
  assert.deepEqual(profileByLength(g),group.counts);
  assert.equal(sum(group.counts),group.total);
  assert.deepEqual(t.arcs(g),group.games.map(a=>[a.winner,a.loser]));
  assert.equal(group.games.length,n*(n-1)/2);
  for (const game of group.games) {
    const i=game.winner,j=game.loser;
    assert.equal(g.filter((mask,k)=>(g[j]&(1<<k)) && (mask&(1<<i))).length, game.triangles);
    assert.deepEqual(profileByLength(t.reverse(g,i,j)), game.after);
    assert.equal(sum(game.after),game.total);
    assert.equal(sum(p.profileDifference(group,game)),game.total-group.total);
    assert(!/undefined|NaN|Infinity/.test(p.certificateReading(group,game)));
  }
  const peak=group.games[0];
  assert(group.games.slice(1).every(game=>game.triangles<peak.triangles));
  assert.equal(group.games.filter(game=>game.total<group.total).length,n===11?20:90);
  if (n===11) {
    assert.deepEqual(p.profileDifference(group,peak),[-1,-4,-12,-24,-29,-24,14,54,42]);
    assert(page.includes(p.certificateReading(group,peak)));
    assert(page.includes(p.profileCounts(group,peak)));
  } else assert(p.profileDifference(group,peak).every(a=>a>0));
}
console.log("Recounted every length for all 55 + 105 published reversals.");

// A separate recount of the whole 16-player example, one reversal at a time.
const board=require(path.join(root,"records.js")).R16;
const rows=board.rows.map(Number), series=board.base.split(" ").map(Number);
assert.deepEqual(profileByLength(rows),series);
assert.deepEqual(t.arcs(rows),board.games.map(([i,j])=>[i,j]));
for (const [i,j,k] of board.games) {
  const [loss,gain]=board.profiles[k].map(s=>s.split(" ").map(Number));
  const after=profileByLength(t.reverse(rows,i,j));
  assert.deepEqual(after,series.map((count,h)=>count-loss[h]+gain[h]));
}
console.log("Recounted all 120 reversals of the 16-player example at each length.");
