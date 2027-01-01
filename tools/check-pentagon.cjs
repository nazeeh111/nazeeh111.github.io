/* Run node tools/check-pentagon.cjs at the site root.
   Check the short-loop rule independently by joining actual paths.
   E adds two triangles. B restores one triangle and leaves four ports. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const dir = "research/hamiltonian/";
const test = require(process.cwd() + "/" + dir + "pentagon.js");
const html = fs.readFileSync(dir + "index.html", "utf8").split('<section id="pentagon"')[1].split("</section>")[0];
const ports = [..."01234"];
const singles = ports.flatMap((x, i) => ports.slice(i + 1).map(y => x + y));
const doubles = ports.flatMap(x => {
  const [a,b,c,d] = ports.filter(y => y !== x);
  return [[a+b,c+d], [a+d,b+c]];
});
const triangle = (x,y,z) => [x+y, y+z, z+x];
function join(arcs, internal) {
  const edges = arcs.slice();
  for (const v of internal) {
    const incident = edges.filter(e => e.includes(v));
    if (!incident.length) continue;
    if (incident.length !== 2) return;
    const [a,b] = incident.map(e => e.replace(v, ""));
    if (a === b) return; // closed circuit, including two parallel edges
    for (const e of incident) edges.splice(edges.indexOf(e), 1);
    edges.push(a + b);
  }
  return edges;
}
function extend(m, i) {
  const a = ports[i], b = ports[(i + 1) % 5];
  const result = [];
  for (const left of triangle(a,"x","u")) for (const right of triangle(b,"y","u")) {
    const arcs = join([...m, left, right], [a,b,"u"]);
    if (arcs) result.push(arcs.map(e => e.replace("x",a).replace("y",b)));
  }
  return result;
}
function close(m, i) {
  const a = ports[i], b = ports[(i + 1) % 5];
  const result = [];
  for (const e of triangle(a,b,"z")) {
    const arcs = join([...m,e], [a,b]);
    if (arcs) result.push(arcs.map(p => [...p].sort().join("")).sort().join("|"));
  }
  return result;
}
// Precompute all five B positions, directly and after each of the five E positions.
const choices = singles.map(p => [p]).concat(doubles);
const images = choices.map(m => [[m], ...ports.map((_,i) => extend(m,i))]
  .flatMap(row => ports.map((_,i) => row.flatMap(n => close(n,i)))));
function fails(mask) {
  const misses = [];
  for (let j = 0; j < 30; j++) {
    const covered = new Set();
    for (let i = 0; i < images.length; i++) if (!(mask & (1 << i)))
      for (const w of images[i][j]) covered.add(w);
    if (covered.size < 8) misses.push(j);
    assert(covered.size <= 8);
  }
  return misses;
}
for (let k = 10; k < 20; k++) assert(fails(1 << k).some(j => j < 5));
const passing = [];
for (let mask = 0; mask < 1024; mask++) {
  const missing = new Set(singles.filter((_,i) => mask & (1 << i)));
  const {x, ring, out, conflict} = test(missing);
  assert.deepEqual(ring, ports.filter(p => p !== x));
  assert.deepEqual(out, ring.filter(p => missing.has([p,x].sort().join(""))));
  assert.equal(Boolean(conflict), fails(mask).length > 0);
  if (conflict) {
    const [a,b] = conflict;
    assert(out.includes(a) && out.includes(b) && ring[(ring.indexOf(a)+1)%4] === b);
  } else passing.push(mask);
}
const minimal = passing.filter(m => !passing.some(n => m !== n && (m & n) === m));
assert.equal(passing.length, 51);
assert.equal(minimal.length, 15);
for (const m of minimal) assert.equal(singles.filter((_,i) => m & (1 << i)).length, 3);

const points = {};
for (const [,i,x,y] of html.matchAll(/data-port="(\d)"[^>]*translate\((\d+) (\d+)\)/g)) points[i] = [x,y];
assert.deepEqual(Object.keys(points), ports);
const drawn = [], initial = [], inputs = [], checked = [];
for (const [,pair,x,y,u,v,rest] of html.matchAll(/data-gap="(\d\d)" d="M(\d+) (\d+)L(\d+) (\d+)"([^>]*)/g)) {
  assert.deepEqual([x,y,u,v], [...points[pair[0]], ...points[pair[1]]]);
  drawn.push(pair);
  if (!rest.includes('display="none"')) initial.push(pair);
}
for (const [,pair,rest] of html.matchAll(/type="checkbox" value="(\d\d)"([^>]*)/g)) {
  inputs.push(pair);
  if (rest.includes("checked")) checked.push(pair);
}
assert.deepEqual(drawn, singles);
assert.deepEqual(inputs, singles);
assert.deepEqual(checked, initial);
assert.deepEqual(initial, ["01","03","23"]);
assert.deepEqual([...html.matchAll(/data-example="(\d\d)"/g)].map(m => m[1]), ["03","04"]);
assert.equal(test(new Set(initial)).conflict, undefined);
assert.deepEqual(test(new Set(["01","04","23"])).conflict, ["4","1"]);
const hidden = fails((1 << singles.indexOf("01")) | (1 << singles.indexOf("04")));
assert(hidden.length && hidden.every(j => j >= 5)); // The paper's delayed obstruction.
console.log("Pentagon: all 1,024 single-pair subsets matched 30 joins each. 51 sufficient, 15 minimal, each of size 17.");
