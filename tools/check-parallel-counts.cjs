"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {passband, passbands, peak, response} = require("../research/parallel-counts/bands.js");

const dir = path.join(__dirname, "..", "research", "parallel-counts");
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const data = [...html.matchAll(/<th scope="row">.*?<\/th><td>([\d,]+)<\/td><td>([\d,]+)<\/td>/g)];
assert.equal(data.length,6);
const input = process.argv[2];
function read(name) {
  return fs.readFileSync(path.join(input,"countcuts",name),"utf8");
}
function table(name) {
  // The benchmark exports use unquoted integer fields.
  const [header,...records] = read(name).trim().split(/\r?\n/);
  const keys = header.split(",");
  return records.map(line => Object.fromEntries(line.split(",").map((v,i) => [keys[i],v])));
}
const bands = input && table("bands.csv");
const proofs = input && table("proofs.csv");
assert.throws(() => passband(-1), RangeError);
assert.throws(() => passband(6), RangeError);
assert.equal(passbands.length,6);
let previous = 1;
for (let i=0; i<6; ++i) {
  const {m,trials,bytes,left,right,width,columns,degree,a} = passband(i);
  assert.equal(data[i][1],trials.toLocaleString("en-US"));
  assert.equal(data[i][2],bytes.toLocaleString("en-US"));
  assert(width>0 && width<previous);
  previous=width;
  assert.equal(response(0,m),1);
  for (const h of [-left,right]) assert(Math.abs(response(h,m)-.5)<1e-12);
  for (const h of [-peak,1-peak]) assert(response(h,m)<1e-28);
  assert.equal(2n*a+1n,m);
  assert.equal(degree,6n*m);
  assert.equal(3n*a+1n,degree/4n);
  if (!input) continue;
  const row = bands.find(r => r.m===String(m));
  const proof = proofs.find(r => r.case==="band-"+m);
  assert.equal(BigInt(row.degree),degree);
  assert.equal(BigInt(row.direct_depth),3n*a+2n);
  assert.equal(+row.direct_trials,trials);
  assert.equal(+row.word_trials_floor,92216);
  assert.equal(BigInt(proof.first_columns),columns);
  assert.equal(+proof.steps,11);
  const json = read("band-"+m+".json");
  assert.equal(Buffer.byteLength(json),bytes);
  // Use strings so counts beyond the safe Number range stay exact.
  const chosen = json.match(/"best":\[(\d+),(\d+),(\d+)\]/);
  assert.deepEqual(chosen.slice(1).map(BigInt),[a,a,a+1n]);
}
if (input) assert.deepEqual(fs.readFileSync(path.join(dir,"quantitative.pdf")),
                           fs.readFileSync(path.join(input,"paper","quantitative.pdf")));
console.log("Six passbands, peak widths, integer counts, trials and proof sizes passed.");
