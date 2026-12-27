"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "research", "parallel-stability");
const {point, orbit} = require(path.join(root, "radius.js"));
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const rows = [...html.matchAll(/<tr data-m="(\d+)" data-radius="(\d+)" data-price="([.\d]+)" data-bits="(\d*)"><th scope="row"><a aria-label="[^"]+" href="[^"]*\/rings\/([^"]+)\.proof\.json">([\d,]+)<\/a><\/th><td>[^<]+<\/td><td>([\d,]+)<\/td><td>([\d,]+)<\/td><\/tr>/g)];
assert.equal(rows.length,24);
const choices = [...html.matchAll(/<option value="(\d+)"/g)].map(m => +m[1]);
assert.deepEqual(choices, [4,8,12,16,64,256,1024,4096]);
const source = process.argv[2];
let values, count=0;
if (source) {
  const lines = fs.readFileSync(path.join(source,"rings","certified.csv"),"utf8").trim().split(/\r?\n/);
  const headers = lines.shift().split(",");
  values = lines.map(line => Object.fromEntries(line.split(",").map((s,k) => [headers[k],s])));
  assert.equal(values.length,60);
  assert.deepEqual(fs.readFileSync(path.join(root,"stability.pdf")),fs.readFileSync(path.join(source,"paper","stability.pdf")));
}
const fmt = s => BigInt(s).toLocaleString("en-US");
function rat(s) {
  const [p,q=1] = String(s).split("/");
  return Number(p)/Number(q);
}
for (const [i,fields] of rows.entries()) {
  const [,ms,rs,price,bits,id,degree,trials,signed] = fields, m=+ms,r=+rs;
  assert.equal(id,"u2-k2-m"+m+"-r"+r);
  assert.equal(m,choices[Math.floor(i/3)]);
  assert.equal(r,i%3);
  assert.equal(degree,fmt(4*m+2));
  for(const shape of orbit(m,r)) {
    assert.equal((shape.match(/M/g)||[]).length, r ? m/2 : 1);
    assert(!/NaN|Infinity/.test(shape));
  }
  let groups=[[],[]],log=0;
  const record = source && values.find(q=>q.case===id);
  let c;
  if (source) {
    assert.equal(record.direct_A_hi,price);
    assert.equal(record.perturbation_bits,bits);
    assert.equal(fmt(record.trials),trials);
    assert.equal(fmt(record.word_trials||record.word_trial_bound),signed);
    assert.equal(+record.cap,m+1);
    const input=JSON.parse(fs.readFileSync(path.join(source,"rings",id+".json"),"utf8"));
    assert.deepEqual(input.slice(0,4),[2,2,1,m]);
    c=rat(input[4]);
    assert.equal(rat(input[5]),r*c);
  }
  for(let j=0; j<m; j++) {
    const pt=point(m,j,r);
    const angle=Math.atan2(pt.y,pt.x-1);
    if (r) {
      assert.equal(pt.first,pt.x<1);
      assert(Math.abs(Math.sin(m*angle)-1)<1e-8);
    }
    assert(Math.abs(Math.hypot(pt.x-1,pt.y)-r)<1e-10);
    groups[pt.first ? 0 : 1].push(j);
    if(source && pt.first) {
      const x=c*pt.x,y=c*pt.y;
      log+=Math.log1p(4*x/((1-x)**2+y*y));
    }
    count++;
  }
  assert.equal(groups[0].length,m/2);
  if(source) {
    const proof=JSON.parse(fs.readFileSync(path.join(source,"rings",id+".proof.json"),"utf8"));
    assert.deepEqual(proof.bins,groups);
    assert(Math.abs(Math.max(1,Math.exp(log))-Number(price))<1e-9);
  }
}
console.log(rows.length, "filters and",count,"root assignments checked"+(source ? " against exact certificates, trial bounds and PDF." : "."));
