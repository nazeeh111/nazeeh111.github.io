/* Run with Node 20+, optionally giving the paper's three-turns/ directory.
   This verifies the two examples, not the exhaustive lower bound in §8. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {triangles, examples, pairs, visit} = require("../research/hamiltonian/apex.js");
const page = fs.readFileSync(path.join(__dirname, "../research/hamiltonian/index.html"), "utf8");
const phaseNames = ["before", "aligned", "after"];
const sorted = xs => [...xs].sort((a, b) => a - b);
const intersection = (a, b) => a.filter(v => b.includes(v));
const base = [
  [1703,8044,-8734], [2574,8527,-11800], [1737,6256,-8772], [2327,9356,-10768],
  [5141,10846,-20000], [838,6769,-5266], [1225,9063,-6485], [0,0,0],
  [1767,10044,-7981], [10000,0,0], [0,10000,0], [1784,10305,-7303],
  [8544,3100,-4506], [2402,10419,-9476], [4413,9468,-11307], [6871,4286,-2997],
  [5288,5358,-1613], [1359,10246,-5392], [2753,10472,-10739], [1207,10173,-4301],
  [5591,6385,-5327], [4136,7018,-2989], [1247,10220,-4803], [1947,10342,-7607],
  [2219,10379,-8558], [3327,8353,-4572]
];
const inputs = [[[0,1],[19,25]], [[11,16],[48,21]]];
const contacts = [[26,7,9],[26,9,10],[26,7,10]];
assert.deepEqual(pairs, [[contacts[1],contacts[2]], [contacts[0],contacts[2]], [contacts[0],contacts[1]]]);
assert.deepEqual(examples.map(r => r.inputs), inputs);
assert.equal(triangles.length, 48);
assert.equal(new Set(triangles.map(String)).size, 48);
assert.deepEqual(triangles[17], [7,9,10]);

// Optional source comparison. Match corners across each directed side and
// number the resulting equivalence classes by their first occurrence.
if (process.argv[2]) {
  const read = name => fs.readFileSync(path.join(process.argv[2], name), "utf8");
  const points = JSON.parse(read("coord-3.txt").replaceAll("(", "[").replaceAll(")", "]"));
  assert.deepEqual(points.slice(0,26), base);
  const rows = read("catalogue.txt").trim().split(/\r?\n/).filter(line => /^36070 48 /.test(line));
  assert.equal(rows.length, 1);
  const data = rows[0].split(/\s+/).slice(2).map(Number);
  assert.equal(data.length, 144);
  const around = i => data.slice(3*i, 3*i+3);
  const corners = data.map((_, i) => i);
  const root = i => corners[i] === i ? i : root(corners[i]);
  for (const [i, j] of data.entries()) {
    const k = around(j).indexOf(Math.floor(i/3));
    assert(k >= 0);
    const a = root(i), b = root(3*j + (k+1)%3);
    corners[Math.max(a,b)] = Math.min(a,b);
  }
  const ids = [...new Set(corners.map(root))];
  assert.equal(ids.length, 26);
  for (const [i, t] of triangles.entries()) {
    assert.deepEqual(t, sorted([0,1,2].map(k => ids.indexOf(root(3*i+k)))));
  }
  const actual = read("example.txt").replace(/#.*/g, "").trim().split(/\s*\n\s*/).map(s => s.split(/\s+/).map(Number));
  const expected = examples.flatMap(r => [...r.inputs, ...r.routes.map((a,k) => [around(17)[k], ...a])]);
  assert.deepEqual(actual, expected);
  console.log("Original catalogue, coordinates, flip inputs, unused faces and all six routes agree.");
}

// Exact arithmetic. Every signed sixfold volume is affine in the parameter.
const at = y => [...base, [1000,y,1]].map(row => row.map(BigInt));
const left = at(1874), right = at(1875);
function det(X, [i,j,k,l]) {
  const [[a,b,c],[d,e,f],[g,h,q]] = [j,k,l].map(v => X[v].map((x,u) => x-X[i][u]));
  return a*(e*q-f*h) + b*(f*g-d*q) + c*(d*h-e*g);
}
const sign = x => x < 0 ? -1 : x > 0 ? 1 : 0;
const abs = x => x < 0 ? -x : x;
const volume = (t, [n,d]) => (d-n)*det(left,t) + n*det(right,t);
const parameters = [[0n,1n],[1634296n,2677179n],[1n,1n]];
const wall = [7,12,15,26];
assert.deepEqual(parameters.map(t => volume(wall,t)), [3268592n,0n,-2085766n]);
const changes = [];
for (let i=0; i<27; i++) for (let j=i+1; j<27; j++) {
  for (let k=j+1; k<27; k++) for (let l=k+1; l<27; l++) {
    const q = [i,j,k,l];
    if (det(left,q)*det(right,q) <= 0n) changes.push(q);
  }
}
assert.deepEqual(changes, [wall]);
for (const [i,t] of triangles.entries()) {
  const test = v => sign(det(left,[...t,v]));
  const others = base.map((_,v) => v).filter(v => !t.includes(v)).map(test);
  assert(others.every(s => s && s === others[0]));
  assert.equal(test(26) !== others[0], i === 17);
}

// Rebuild the strict replacements from the two inputs. The signed dependence
// of the five points must separate the two tips from the old shared triangle.
function rebuild(which, t) {
  const cells = new Map();
  for (const [i,f] of triangles.entries()) if (i !== 17) cells.set(i,[...f,26]);
  const size = () => [...cells.values()].reduce((s,q) => s+abs(volume(q,t)), 0n);
  const original = size();
  for (const [k,[i,j]] of inputs[which].entries()) {
    const a = cells.get(i), b = cells.get(j);
    const five = sorted(new Set([...a,...b]));
    assert.equal(five.length, 5);
    cells.delete(i);
    cells.delete(j);
    let count = 0, side;
    for (const [h,v] of five.entries()) {
      const q = five.filter(w => w !== v);
      const s = sign(volume(q,t)) * (-1)**h;
      assert(s);
      const shared = a.includes(v) && b.includes(v);
      if (shared) cells.set(48 + 3*k + count++, q);
      const orientation = shared ? -s : s;
      side ??= orientation;
      assert.equal(side, orientation);
    }
    assert.equal(count, 3);
    assert.equal(size(), original);
  }
  assert.equal(cells.size, 49);
  assert.equal(new Set([...cells.values()].map(String)).size, 49);
  const kept = [...cells.keys()].filter(i => i < 48);
  assert.equal(47-kept.length, which ? 3 : 4);
  assert.equal(cells.has(48), which === 0);
  assert.equal([...cells.values()].some(q => String(q) === String(wall)), which === 1);
  return cells;
}

for (const [index,phase] of phaseNames.entries()) {
  const which = Number(phase === "after");
  const t = parameters[index];
  const cells = rebuild(which,t);
  const fragment = page.split('id="apex-' + phase + '-view">')[1].split("</figure>")[0];
  assert(fragment.includes(which ? "3 old cells must go" : "4 old cells must go"));
  assert(fragment.includes(which ? "Only one filling attains" : "342 fillings attain"));
  // SVG y increases downwards. Check all ten triple signs against the true
  // projection and both lines against the actual numbered points.
  const points = new Map();
  for (const [,v,x,y] of fragment.matchAll(/data-site="(\d+)" cx="(\d+)" cy="(\d+)"/g)) {
    points.set(+v, [+x, -y]);
  }
  assert.deepEqual(sorted(points.keys()), [4,7,9,12,15]);
  const [x,y] = points.get(12);
  assert.deepEqual([x,-y], [156,[108,90,72][index]]);
  assert(fragment.includes('class="apex-thick" d="M276 240L156 ' + (-y) + '"'));
  assert(fragment.includes('class="apex-dash" d="M36 90H216"'));
  assert.equal(fragment.includes('class="apex-crossing"'), !!which);
  for (const [i,[a,b]] of points) for (const [j,[u,v]] of points) for (const [k,[r,s]] of points) {
    if (i<j && j<k) assert.equal(sign((u-a)*(s-b)-(r-a)*(v-b)), sign(volume([i,j,k,26],t)));
  }

  for (const [pair,[start,end]] of pairs.entries()) {
    const visits = Array.from({length:49}, (_,i) => visit(phase,pair,i+1));
    assert.deepEqual(visits.map(v => v.cell), examples[which].routes[pair]);
    assert.deepEqual(sorted(visits.map(v => v.cell)), sorted(cells.keys()));
    for (const [i,v] of visits.entries()) {
      assert.deepEqual(v.vertices, cells.get(v.cell));
      assert.equal(v.previous, visits[i-1]?.cell);
      assert.equal(v.next, visits[i+1]?.cell);
      assert.deepEqual(v.enter, i === 0 ? start : visits[i-1].leave);
      assert.equal(v.enter.length, 3);
      assert.equal(v.leave.length, 3);
      for (const x of [...v.enter, ...v.leave]) assert(v.vertices.includes(x));
      if (i === 48) assert.deepEqual(v.leave, end);
      else assert.deepEqual(v.leave, intersection(v.vertices,visits[i+1].vertices));
    }
  }
}
console.log("Three apex positions, 30 projected signs, two 49-cell fillings, 441 visits and 432 crossings passed.");
