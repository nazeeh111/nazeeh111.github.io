/* Use Node 20+ at the site root. No external packages or network required. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("research/hamiltonian/index.html", "utf8");
const points = [[0,3],[2,2],[3,0],[2,-2],[0,-3],[-2,-2],[-3,0],[-2,2]]
  .map(([x,y]) => [x,y,0]).concat([[0,0,3],[0,0,-3]]);
const key = a => a.slice().sort((i,j) => i-j).join(" ");
function volume(t) {
  const [p,a,b,c] = t.map(i => points[i]);
  const [[x,y,z],[u,v,w],[r,s,h]] = [a,b,c].map(q => q.map((t,k) => t-p[k]));
  return x*(v*h-w*s) - y*(u*h-w*r) + z*(u*s-v*r);
}
const boundary = new Set();
for (let i=0;i<8;++i) for (const p of [8,9]) {
  const face = [p,i,(i+1)%8];
  const signs = points.map((_,j) => Math.sign(volume([...face,j])));
  assert.equal(signs.filter(s => !s).length,3);
  assert.equal(new Set(signs.filter(Boolean)).size,1);
  boundary.add(key(face));
}
assert.equal(boundary.size,16);
function fill(mask) {
  const core = [], outside = [];
  for (let i=0;i<8;i+=2) {
    const j=i+1, k=(i+2)%8;
    const left=[8,9,i,j], right=[8,9,j,k];
    const base=[8,9,i,k], up=[8,i,j,k], down=[9,i,j,k];
    const measure = cells => cells.reduce((s,c) => s+Math.abs(volume(c)),0);
    assert.equal(measure([left,right]),measure([base,up,down]));
    // The old diagonal pierces the triangle through the two tips and
    // the odd rim site. The equality uses positive weights on both sides.
    for (let u=0;u<3;++u) {
      assert.equal(4*(points[i][u]+points[k][u]),
        points[8][u]+points[9][u]+6*points[j][u]);
    }
    if (mask & (1<<(i/2))) core.push(left,right);
    else { core.push(base); outside.push(up,down); }
  }
  return core.concat(outside);
}
function check(cells) {
  const faces = new Map(), graph = cells.map(() => []);
  let sum=0;
  cells.forEach((t,i) => {
    assert.equal(new Set(t).size,4);
    assert.notEqual(volume(t),0);
    sum+=Math.abs(volume(t));
    t.forEach(v => {
      const f=t.filter(w => w!==v), s=key(f);
      if (!faces.has(s)) faces.set(s,[]);
      faces.get(s).push([i,Math.sign(volume(s.split(" ").map(Number).concat(v)))]);
    });
  });
  assert.equal(sum,288);
  const outer=new Set();
  for (const [face, owners] of faces) {
    if (owners.length===1) { outer.add(face); continue; }
    assert.equal(owners.length,2);
    const [[i,s],[j,t]]=owners;
    assert.equal(s,-t);
    graph[i].push(j); graph[j].push(i);
  }
  assert.deepEqual(outer,boundary);
  // Exact search with cached pairs of last cell and visited set.
  const memo = new Map();
  function search(v,used) {
    if (used===(1<<graph.length)-1) return true;
    const id = v+16*used;
    if (!memo.has(id)) memo.set(id,graph[v].some(w => !(used&(1<<w)) && search(w,used|(1<<w))));
    return memo.get(id);
  }
  return {graph, path:graph.some((_,i) => search(i,1<<i))};
}
function diagram(id,cells,graph) {
  const [chunk,rest]=html.split('id="'+id+'-title">');
  assert(chunk && rest);
  const svg=rest.split("</svg>")[0];
  const lists=which=>Array.from(svg.matchAll(new RegExp('data-'+which+'="([0-9 ]+)"','g')),m=>m[1].split(" ").map(Number));
  assert.deepEqual(lists("rim-site").flat(),Array.from({length:8},(_,i)=>i));
  assert.deepEqual(lists("dual-site").flat(),graph.map((_,i)=>i));
  const tagged = lists("sector").map(f=>[8,9,...f]);
  lists("ear").forEach(f=>tagged.push([8,...f],[9,...f]));
  assert.deepEqual(tagged.map(key),cells.map(key));
  const edges=graph.flatMap((ns,i)=>ns.filter(j=>i<j).map(j=>key([i,j])));
  assert.deepEqual(lists("join").map(key).sort(),edges.sort());
}
for(let mask=0;mask<16;++mask) {
  const cells=fill(mask), {graph,path}=check(cells);
  // With two unswitched corners, their attachment vertices must be consecutive.
  assert.equal(path, cells.length<10 || (cells.length===10 && mask!==5 && mask!==10));
  if (mask===0) diagram("oct-branch",cells,graph);
  if (mask===15) {
    diagram("oct-cycle",cells,graph);
    graph.forEach((row,i)=>assert(row.includes((i+1)%8)));
  }
}
console.log("Octagonal bipyramid: 16 fillings, integer volumes and faces, two drawn duals, all path tests and the eight-cell cycle verified.");
