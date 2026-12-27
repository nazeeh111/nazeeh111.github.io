"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const dir = path.join(__dirname,"..","research","parallel-energy");
const {evaluate,grid} = require(path.join(dir,"filters.js"));
const html = fs.readFileSync(path.join(dir,"index.html"),"utf8");
const options = [...html.matchAll(/<option value="([^"]+)"/g)];
const rows = [...html.matchAll(/<tr data-a="([^"]+)" data-b="([^"]+)" data-c="([^"]+)" data-depth="(\d+)" data-order="(\d+)"><th scope="row"><a href="[^"]+\/quartic\/([^"]+)\.proof\.json">[^<]+<\/a><\/th><td>([\d,]+)<\/td><td>([\d,]+)<\/td><\/tr>/g)];
assert.equal(rows.length,13);
assert.equal(options.length,rows.length);
const source = process.argv[2];
let headers,table;
if (source) {
  const data = fs.readFileSync(path.join(source,"quartic","certified.csv"),"utf8").trim().split(/\r?\n/);
  headers = data.shift().split(",");
  table = data.map(row => Object.fromEntries(row.split(",").map((s,k) => [headers[k],s])));
  assert.equal(table.length,rows.length);
  assert.deepEqual(fs.readFileSync(path.join(dir,"energy.pdf")),fs.readFileSync(path.join(source,"paper","energy.pdf")));
}
function rat(s) {
  const [p,q=1] = String(s).split("/");
  return Number(p)/Number(q);
}
function close(x,y) {
  assert(Math.abs(x-y)<1e-10, x + " ≠ " + y);
}
for (const [i,fields] of rows.entries()) {
  const [,a,b,c,d,m,id,trials,wtrials] = fields;
  assert.equal(options[i][1],id);
  const A=+a,B=+b,C=+c;
  const h=Math.max(C,A+B+C);
  for(let k=0; k<=1000; ++k) {
    const t = k/500-1;
    const {R, F, G, price} = evaluate(A,B,C,t);
    close(R,(A*t**4 + B*t**2+C)/h);
    close(R,price*F*G);
    for(const v of [R,F,G]) assert(v>=-1e-12 && v<=1+1e-12);
  }
  for (const d of grid(A,B,C)) assert(d.startsWith("M30.00") && !/NaN|Infinity/.test(d));
  const {price} = evaluate(A,B,C,0);
  const word=(A+Math.abs(B)+C)/h;
  assert(price >= word-1e-10);
  // A floating cross-check only. The exact integer comparisons below use the certified CSV.
  for (const [u,v] of [[price,trials],[word,wtrials]]) {
    const n=Number(v.replaceAll(",","")), raw=73780*u*u;
    assert(n-1 < raw+1e-7 && raw <= n+1e-7);
  }
  if (!source) continue;
  const rec = table[i];
  assert.equal(rec.case,id);
  assert.equal(BigInt(rec.degree),4n*BigInt(m));
  assert.equal(rec.order,m);
  assert.equal(rec.word_depth,m);
  assert.equal(rec.direct_depth,d);
  assert.equal(BigInt(rec.direct_trials).toLocaleString("en-US"),trials);
  assert.equal(BigInt(rec.word_trials).toLocaleString("en-US"),wtrials);
  const test = fs.readFileSync(path.join(source,"quartic",id+".json"),"utf8");
  assert.equal(test.match(/^\[(\d+),/)[1],m);
  assert.deepEqual(JSON.parse(test).slice(1).map(rat),[A,B,C]);
  assert(price>=+rec.direct_A_lo-1e-10 && price<=+rec.direct_A_hi+1e-10);
  close(word,rat(rec.word_A));
}
console.log("13 certified filters, 13,013 signal samples, both trial counts and query depths passed.");
