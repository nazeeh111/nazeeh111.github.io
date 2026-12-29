/* Derive the graph from the six cells and test every displayed walk. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {routes, links} = require("../research/hamiltonian/contacts.js");
const page = fs.readFileSync(path.join(__dirname, "../research/hamiltonian/index.html"), "utf8");
const graph = page.split('<section id="contacts"')[1].split("</section>")[0];
const cells = {u:"ABCb",v:"ABDb",w:"BCDb",U:"ABCd",V:"ABDc",W:"BCDa"};
const pairs = ["AC","AD","CD","AB","BD","BC"];
const vertices = Object.keys(cells);
const nodes = [...vertices, ..."123456"];
const norm = edge => [...edge].sort().join("");
const edges = new Set();
for (const i of vertices) for (const j of vertices) {
  if ([...cells[i]].filter(c => cells[j].includes(c)).length === 3) edges.add(norm(i+j));
}
for (const [k,p] of pairs.entries()) {
  for (const a of "ABCD") {
    if (p.includes(a)) continue;
    const tri = [...p,a.toLowerCase()];
    const owners = vertices.filter(v => tri.every(t => cells[v].includes(t)));
    assert.equal(owners.length, 1);
    edges.add(norm(String(k+1)+owners[0]));
  }
}
const drawn = new Map();
for (const [,key,x,y,label] of graph.matchAll(/data-site="(.)" transform="translate\(([\d.]+) ([\d.]+)\)">.*?<text y="7">(.)<\/text>/g)) {
  assert.equal(key,label);
  drawn.set(key,[Number(x),Number(y)]);
}
assert.deepEqual([...drawn.keys()].sort(), [...nodes].sort());
const segments = [];
for (const [,edge,...coords] of graph.matchAll(/data-link="(..)" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)) {
  assert.deepEqual(coords.map(Number), [...drawn.get(edge[0]), ...drawn.get(edge[1])]);
  segments.push(norm(edge));
}
assert.deepEqual(segments.sort(), [...edges].sort());
const capacity = vertices.reduce((sum, v) => sum + Math.min(2,
  [..."123456"].filter(i => edges.has(norm(i+v))).length), 0);
assert.equal(capacity, 9);
function count(last, left) {
  if (!left.length) return 1;
  let sum = 0;
  for (const v of left) {
    if (last && !edges.has(norm(last+v))) continue;
    sum += count(v, left.filter(w => w !== v));
  }
  return sum;
}
assert.equal(routes.length, 7);
for (const [i,order] of routes.entries()) {
  const active = nodes.filter(n => n !== String(i));
  assert.equal(count("", active),[0,12,12,12,36,36,36][i]);
  if (!i) { assert.equal(order,""); continue; }
  assert.deepEqual([...order].sort(), active.sort());
  assert.equal(links(order).length,10);
  for (const edge of links(order)) assert(edges.has(norm(edge)));
}
assert(graph.includes([...routes[3]].join(", ")));
console.log("Graph derived from the six tetrahedra. All six omissions and the full obstruction verified.");
