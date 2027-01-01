"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const folder = path.resolve(__dirname,"../research/adams-tournaments");
const api = require(path.join(folder,"ranking.js"));
const data = require(path.join(folder,"records.js"));
const earlier = require(path.join(folder,"profiles.js")).profiles;
const page = fs.readFileSync(path.join(folder,"index.html"),"utf8");
const count = x=>x.reduce((a,b)=>a+b,0n);
const bits = x=>x.toString(2).replaceAll("0","").length;
const legacy = [];
let tested=0, lengths=0;

for (const [key,record] of Object.entries(data)) {
  const raw = key==="R16" ? [] : legacy;
  const masks=record.rows.map(BigInt), n=masks.length;
  const group=api.openCase(key);
  const individual=record.base.split(" ").map(BigInt);
  const sums=Array(n-2).fill(0n), winners=new Map();
  const seen=new Set();
  const gameCount=n*(n-1)/2;
  assert.equal(record.games.length,gameCount);
  assert.equal(individual.length,n-2);
  for (const [i,row] of masks.entries()) {
    assert(!(row>>BigInt(n)) && !(row & (1n<<BigInt(i))));
    for (let j=0;j<i;j++) assert.notEqual((row>>BigInt(j))&1n,(masks[j]>>BigInt(i))&1n);
  }
  const full=api.range(group,"through",n);
  const base=count(individual);
  assert.equal(base,full.base);
  raw.push([key,n,...record.rows],["base",base,...individual],
           ["tail","head","triangles","shortcuts","destroyed","created","total"]);
  let tied=0;
  for(const [id,[i,j,k]] of record.games.entries()) {
    assert.ok(!seen.has(i*n+j));
    seen.add(i*n+j);
    assert.ok(masks[i]>>BigInt(j)&1n);
    const [a,b]=record.profiles[k].map(z=>z.split(" ").map(BigInt));
    assert.equal(a.length,n-2);
    assert.equal(b.length,n-2);
    assert.equal(Number(a[0]),bits((masks[j]&~masks[i])&~(1n<<BigInt(i))));
    assert.equal(Number(b[0]),bits((masks[i]&~masks[j])&~(1n<<BigInt(j))));
    for(let h=0;h<a.length;h++){
      assert(a[h]>=0n && a[h]<=individual[h] && b[h]>=0n);
      sums[h]+=a[h];
    }
    const lost=count(a),made=count(b),change=made-lost;
    assert.equal(full.scores[id].delta,change);
    assert.equal(full.scores[id].after,base+change);
    assert.equal(full.scores[id].lost,lost);
    assert.equal(full.scores[id].made,made);
    if(change===0n)tied++;
    if(n===11||n===15) {
      const control=earlier[n].games[id];
      assert.deepEqual([i,j],[control.winner,control.loser]);
      assert.deepEqual(individual.map((x,h)=>x+b[h]-a[h]),control.after.map(BigInt));
    }
    raw.push([i,j,a[0],b[0],lost,made,base+change]);
    tested++;
    lengths+=2*a.length;
  }
  assert.deepEqual(sums,individual.map((z,i)=>z*BigInt(i+3)));
  raw.push(["decreasing",full.better,"tied",tied,"increasing",gameCount-full.better-tied]);
  for(let j=3;j<=n;j++) {
    const above=api.range(group,"from",j), below=api.range(group,"through",j);
    const exact=api.range(group,"exact",j);
    const overlap=individual[j-3];
    assert.equal(exact.base,overlap);
    assert.equal(above.base+below.base,base+overlap);
    for (const id of group.games.keys()) {
      const selected=exact.scores[id];
      for(const name of ["lost","made","delta","after"])
        assert.equal(above.scores[id][name]+below.scores[id][name],full.scores[id][name]+selected[name]);
    }
    for(const choice of [above,below,exact]) {
      assert.ok(choice.scores.every(x=>x.delta>=choice.scores[choice.best].delta));
      assert.ok(choice.scores.every(x=>x.lost<=choice.scores[choice.most].lost));
      const output=api.review(group,choice,choice.best);
      assert.ok(!/undefined|NaN|Infinity/.test(output.markup));
      assert.equal(api.review(group,choice,choice.most).rank,1);
    }
    const leads=group.games.filter(g=>above.scores[g.id].lost===above.scores[above.most].lost);
    const parts=leads.map(g=>{
      const delta=above.scores[g.id].delta;
      return g.x+">"+g.y+":"+(delta<0n?"-1":delta===0n?"+0":"+1");
    }).join(" ");
    if(!winners.has(parts)) winners.set(parts,[]);
    winners.get(parts).push(j);
    if(key.startsWith("P43")) {
      assert.deepEqual(leads.map(g=>g.id),[0]);
      assert.equal(above.scores[0].delta>0n,key==="P43+");
      assert.equal(exact.scores[0].delta>0n,j>31 && key==="P43+");
      assert.equal(below.scores[0].delta>0n,j>31 && key==="P43+");
      assert(exact.scores[0].delta && below.scores[0].delta);
    }
  }
  if (key==="R16") {
    const chosen=group.games.find(g=>g.x===8 && g.y===9);
    const s=full.scores[chosen.id];
    assert.deepEqual([full.better,base,s.lost,s.made,s.after],
                     [57,184177626n,28510613n,10009815n,165676828n]);
    assert(chosen.lost.every((v,i)=>v>chosen.made[i]));
    assert(page.includes('href="#rank-controls"') && page.includes("165,676,828"));
    continue;
  }
  for (const [w,stops] of winners) {
    assert.equal(stops.length,stops.at(-1)-stops[0]+1);
    raw.push(["cutoffs",stops[0],stops.at(-1),"leaders",w]);
  }
  if (key==="P43+") assert(page.includes(api.review(group,full,0).markup));
}
assert.deepEqual([tested,lengths],[2862,185778]);
assert.equal((page.match(/<i class="rise"><\/i>/g)||[]).length,12);
assert.equal((page.match(/<i class="fall"><\/i>/g)||[]).length,70);
const lines=legacy.map(a=>a.join(" ")).join("\n")+"\n";
if(require.main===module && process.argv[2])
  assert.equal(lines,fs.readFileSync(process.argv[2],"utf8"));
if(require.main===module && process.argv[3])
  assert.deepEqual(Object.fromEntries(Object.entries(data).filter(([key])=>key!=="R16")),
                   JSON.parse(fs.readFileSync(process.argv[3],"utf8")));
if(require.main===module && process.argv[4])
  assert.deepEqual(data.R16,JSON.parse(fs.readFileSync(process.argv[4],"utf8")));
console.log("Checked",tested,"game choices,",lengths,"exact counts and all three length controls.");
