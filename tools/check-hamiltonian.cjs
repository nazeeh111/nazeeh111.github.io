/* Run with Node 20+ from the site root. No dependencies or network required. */
"use strict";
const assert = require("node:assert/strict");
const {points, project, center, two, three, trace} = require("../research/hamiltonian/bipyramid.js");

assert.deepEqual(points, {p:[0,2,0], a:[-2,-1,0], b:[2,-1,0], c:[0,0,2], d:[0,0,-2]});
const vertices = Object.keys(points);
const mean = name => [0, 1, 2].map(i => [...name].reduce((s, v) => s + points[v][i], 0) / name.length);
assert.deepEqual(mean("pab"), [0,0,0]);
assert.deepEqual(mean("cd"), mean("pab"));
assert.deepEqual(vertices.map(project), [[213,146], [54,119], [282,119], [183,32], [183,224]]);

// Signed sixfold volume. Each determinant is a small integer.
function det(name) {
  const [a, b, c, d] = [...name].map(v => points[v]);
  const [[x,y,z], [u,v,w], [r,s,t]] = [b,c,d].map(p => p.map((q,i) => q - a[i]));
  return x*(v*t-w*s) - y*(u*t-w*r) + z*(u*s-v*r);
}
const subset = (face, cell) => [...face].every(v => cell.includes(v));
const triples = [];
for (let i=0;i<5;i++) for (let j=i+1;j<5;j++) for (let k=j+1;k<5;k++) {
  triples.push(vertices[i] + vertices[j] + vertices[k]);
}
// A supporting triangle has the other two points strictly on the same side.
const boundary = triples.filter(f => {
  const [u,v] = vertices.filter(w => !f.includes(w));
  return det(f+u)*det(f+v) > 0;
});
assert.deepEqual(boundary, ["pac","pad","pbc","pbd","abc","abd"]);
for (const f of boundary) {
  const [x,y,z] = mean(f);
  assert.deepEqual(center(f), [183 + 57*x + 15*y, 128 + 9*y - 48*z]);
}

// Test every subset of the five possible cells. Only two have the required volume.
const cells = vertices.map(v => vertices.filter(w => w !== v).join(""));
const volume = cell => Math.abs(det(cell));
assert.deepEqual(cells.map(volume), [16,16,16,24,24]);
const candidates = [];
for (let mask=0;mask<32;mask++) {
  const chosen = cells.filter((_,i) => mask & (1 << i));
  if (chosen.reduce((n,c) => n + volume(c), 0) === 48) candidates.push(chosen.sort());
}
assert.deepEqual(candidates.sort(), [[...three.cells].sort(), [...two.cells].sort()].sort());
for (const mesh of [two,three]) {
  assert.equal(mesh.outside.size, 6);
  assert.equal(mesh.joints.size, mesh.cells.length === 2 ? 1 : 3);
  for (const f of triples) {
    const owners = mesh.cells.filter(cell => subset(f, cell));
    if (boundary.includes(f)) {
      assert.deepEqual(owners, [mesh.outside.get(f)]);
    } else if (owners.length) {
      assert.equal(owners.length, 2);
      assert.deepEqual(mesh.joints.get(f), owners);
      const [u,v] = owners.map(c => [...c].find(w => !f.includes(w)));
      assert(det(f+u)*det(f+v) < 0);
    }
  }
}

// Find admissible walks by trying all cell permutations, independently of trace().
function permutations(items) {
  if (!items.length) return [[]];
  return items.flatMap(c => permutations(items.filter(d => c !== d)).map(tail => [c, ...tail]));
}
function check(mesh, a, b) {
  const joint = (u,v) => triples.find(f => subset(f,u) && subset(f,v));
  const valid = permutations(mesh.cells).filter(order =>
    subset(a,order[0]) && subset(b,order.at(-1)) &&
    order.slice(1).every((v,i) => joint(order[i],v)));
  const {first, last, path, crossings} = trace(mesh,a,b);
  assert.deepEqual(mesh.cells.filter(c => subset(a,c)), [first]);
  assert.deepEqual(mesh.cells.filter(c => subset(b,c)), [last]);
  assert.deepEqual(valid, path.length ? [path] : []);
  assert.deepEqual(crossings, path.slice(1).map((v,i) =>
    ({face:joint(path[i],v), forward:mesh.cells.indexOf(path[i]) < mesh.cells.indexOf(v)})));
  assert.deepEqual(trace(mesh,b,a).path, [...path].reverse());
  return path.length > 0;
}

const counts = {twoOnly:0, threeOnly:0, both:0};
for (const [i,a] of boundary.entries()) for (const [j,b] of boundary.entries()) {
  if (a === b) {
    for (const mesh of [two,three]) assert.throws(() => trace(mesh,a,b));
    continue;
  }
  const left = check(two,a,b), right = check(three,a,b);
  assert.equal(left, a[2] !== b[2]);
  assert.equal(right, a.slice(0,2) !== b.slice(0,2));
  assert(left || right);
  if (i < j) counts[left && right ? "both" : left ? "twoOnly" : "threeOnly"]++;
}
assert.deepEqual(counts,{twoOnly:3, threeOnly:6, both:6});
assert.deepEqual(trace(three,"pac","pbc").path, ["pacd","abcd","pbcd"]);
assert.deepEqual(trace(three,"pac","pbc").crossings.map(s => s.face), ["acd","bcd"]);
for (const mesh of [two,three]) {
  for (const bad of ["", "pab", "pcd", "pacd", "cpa", null]) assert.throws(() => trace(mesh,bad,"pac"));
}
console.log("Both fillings, six boundary faces, all 15 pairs and their reverses passed. Two cells only 3, three cells only 6, both 6.");
