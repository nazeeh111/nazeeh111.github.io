/* Check the radius-two drawing, the twelve transitions, and the original edges.
   Run node tools/check-tetra-radius.cjs at the repository root. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("research/hamiltonian/index.html", "utf8");
const section = html.split('<section id="radius"')[1].split("</section>")[0];
// Section 10 of the preprint, before any triangulation of pbat.
const point = {
  p:[1,0,0,1], a:[0,1,0,1], c:[0,0,1,1],
  t:[0,0,-1,1], q:[-1,0,0,1], g:[1,1,1,2], v:[11,-2,0,20],
  b:[2,7,1,8], r:[9,30,10,39], y:[30,9,10,39],
};
const keys = Object.keys(point).sort();
const canonical = word => Array.from(word).sort().join("");
function subsets(s, k) {
  if (k === 0) return [""];
  return Array.from(s).flatMap((x,i) => subsets(s.slice(i+1), k-1).map(v => x+v));
}
function det(rows) {
  if (rows.length === 1) return rows[0][0];
  return rows[0].reduce((v,x,i) =>
    v + (i%2 ? -x : x)*det(rows.slice(1).map(row => row.filter((_,j) => i !== j))), 0);
}
const signVolume = letters => det(Array.from(letters, c => point[c]));
const facets = new Set();
for (const t of subsets(keys, 3)) {
  const signs = keys.map(x => Math.sign(signVolume(t+x)));
  if (signs.includes(1) && signs.includes(-1)) continue;
  facets.add(keys.filter((x,i) => !signs[i]).join(""));
}
assert.equal(facets.size, 15);
assert.deepEqual([...facets].filter(f => f.length > 3), ["abpt"]);
const edges = subsets(keys,2).filter(([a,b]) =>
  [...facets].filter(t => t.includes(a) && t.includes(b)).length === 2);
assert.equal(edges.length, 23);
assert(!edges.includes("ap"));
const xy = {}, initial = {};
for (const [,v,n,x,y] of section.matchAll(/data-corner="(\w)" data-step="(\d)" transform="translate\((\d+) (\d+)\)"/g)) {
  xy[v] = [Number(x), Number(y)];
  initial[v] = Number(n);
}
assert.deepEqual(Object.keys(xy).sort(), keys);
const drawn = [];
for (const [,e,x,y,u,v] of section.matchAll(/data-edge="(\w\w)" d="M(\d+) (\d+)L(\d+) (\d+)"/g)) {
  assert.deepEqual([x,y,u,v].map(Number), [...xy[e[0]],...xy[e[1]]]);
  drawn.push(canonical(e));
}
assert.deepEqual(drawn.sort(), edges);
const side = (i,j,k) => Math.sign(det([i,j,k].map(t => xy[t].concat(1))));
for (const [i,j] of edges) {
  for (const [k,l] of edges) {
    if (new Set([i,j,k,l]).size !== 4) continue;
    assert(side(i,j,k)*side(i,j,l) > 0 || side(k,l,i)*side(k,l,j) > 0);
  }
}
const d = Object.fromEntries(keys.map(x => [x, Object.fromEntries(keys.map(y =>
  [y, x===y ? 0 : edges.includes(canonical(x+y)) ? 1 : 100]))]));
for (const k of keys) for (const j of keys) for (const i of keys)
  d[i][j] = Math.min(d[i][j],d[i][k]+d[k][j]);
assert.deepEqual(d.p, initial);
const centers = keys.filter(x => Math.max(...Object.values(d[x])) <= 2);
assert.equal(centers.join(""), "abcpqrvy");
assert.equal(d.g.t, 3);
const order = [...section.matchAll(/<li><code>(\w{4})<\/code><\/li>/g)].map(m => m[1]);
assert.equal(order.join(" "), "cgpy bgpy bgpv cgpv cgqv acgq agqv aqtv aptv abpv abgv abgr acgr");
assert.equal(new Set(order.map(canonical)).size, 13);
const owners = {};
for (const [index, t] of order.entries()) {
  assert(signVolume(t));
  if (index) assert.equal([...t].filter(v => order[index-1].includes(v)).length, 3);
  for (const f of subsets(t,3)) {
    const v = [...t].find(a => !f.includes(a));
    (owners[canonical(f)] ||= []).push(Math.sign(signVolume(canonical(f)+v)));
  }
}
const outside = Object.keys(owners).filter(f => owners[f].length === 1);
assert.deepEqual(outside.sort(), [...facets].filter(t => t.length === 3).concat(["abp","apt"]).sort());
for (const a of Object.values(owners)) if (a.length > 1) {
  assert.deepEqual(a.sort(), [-1,1]);
}
console.log("Radius two: 15 supporting facets, 23 edges, 8 centers, a plane drawing and 13 cells verified.");
