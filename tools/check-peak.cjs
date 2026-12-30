"use strict";

// node tools/check-peak.cjs [path to problems/14-pallet-loading]
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {readFileSync} = require("node:fs");
const {resolve} = require("node:path");
const page = resolve(__dirname, "../research/pallet-loading");
const {read, locate, display} = require(resolve(page, "peak.js"));
const html = readFileSync(resolve(page, "index.html"), "utf8")
  .match(/<section aria-labelledby="peak">[\s\S]*?<\/section>/)[0];
const bits = html.match(/id="peak-stream" type="text\/plain">([01]+)<\/script>/)[1];
const {grids, total, pairs, waste} = read(bits);
assert.equal(bits.length, 3177);
assert.equal(grids.length, 26);
assert.equal(pairs, 325);
assert.equal(total, 2258328796832n);
assert.equal(waste, 658722n);
const W = 2860598462502n, H = 411563n, a = 19n, b = 27438n;
assert.equal(W * H / (a*b), total + 1n);

const rec = bits.slice(5, 127);
for (const bad of ["", bits + "\n", bits.slice(1), bits + "0", "11111" + bits.slice(5),
                   "00010" + rec + rec, "00001" + "1".repeat(122),
                   "00001" + rec.slice(0, 121) + "1", "01010f", null])
  assert.throws(() => read(bad));
for (const bad of [0, 0n, -1n, total + 1n, "1", null]) assert.throws(() => locate(grids, bad));

const shapes = [...html.matchAll(/<g id="peak-box-(\d+)" class="([^"]+)"><rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"\/><text x="([\d.]+)" y="([\d.]+)">(\d+)<\/text>/g)];
assert.equal(shapes.length, 26);
const X = x => x <= 3292560n ? 432*Number(x)/3292560 :
  600 - 168*Number(W-x)/Number(W-3292560n);
const Y = y => 450*(1 - Number(y)/Number(H));
const close = (x,y) => assert.ok(Math.abs(x-y) <= 0.0011, x + " vs " + y);
let running = 0n, area = 0n;
for (const g of grids) {
  const [,index,style,...geom] = shapes[g.i-1];
  const [x,y,w,h,tx,ty,num] = geom.map(Number);
  assert.equal(String(g.i), index);
  assert.equal(num, g.i);
  assert.equal(style, (g.u === a ? "upright" : "across") + (num === 3 ? " selected" : ""));
  close(x, X(g.x)); close(x+w, X(g.x+g.w));
  close(y, Y(g.y+g.h)); close(y+h, Y(g.y));
  assert.ok(tx > x && tx < x+w && ty > y && ty < y+h);
  assert.equal(g.first, running + 1n);
  assert.equal(g.cols * g.u, g.w);
  assert.equal(g.rows * g.v, g.h);
  assert.equal(g.u*g.v, a*b);
  assert.ok(g.x >= 0n && g.y >= 0n && g.x+g.w <= W && g.y+g.h <= H);
  for (const t of grids.slice(0, g.i-1)) {
    const xOverlap = g.x < t.x+t.w && t.x < g.x+g.w;
    const yOverlap = g.y < t.y+t.h && t.y < g.y+g.h;
    assert.ok(!xOverlap || !yOverlap);
  }
  area += g.w * g.h;
  for (const row of [0n, g.rows/2n, g.rows-1n]) {
    for (const col of [0n, g.cols/2n, g.cols-1n]) {
      const addr = locate(grids, running + 1n + row*g.cols + col);
      assert.equal(addr.g.i, num);
      assert.equal(addr.left, g.x + g.u * col);
      assert.equal(addr.bottom, g.y + g.v * row);
    }
  }
  running += g.cols * g.rows;
  assert.equal(g.last, running);
}
assert.equal(area, total * a * b);
assert.equal(running, total);

const elements = new Map();
for (const [,id] of html.matchAll(/id="(peak-[^"]+)"/g)) {
  const handlers = {}, attrs = new Map(), classes = new Set();
  const el = {
    addEventListener: (key,f) => { handlers[key] = f; },
    fire: key => handlers[key]({preventDefault() {}}),
    setAttribute: (key,value) => attrs.set(key,value),
    removeAttribute: key => attrs.delete(key),
    attrs, classes, focus() {},
    classList: {toggle: (key,on) => on ? classes.add(key) : classes.delete(key),
                add: key => classes.add(key)}
  };
  elements.set(id,el);
}
const el = id => elements.get("peak-" + id);
el("stream").textContent = bits;
display({getElementById: id => elements.get(id)});
assert.equal(el("number").textContent, 3);
assert.equal(el("tile").value, "83767");
for (const g of grids) {
  for (const choose of ["slider", "figure", "form"]) {
    if (choose === "slider") { el("grid").value = String(g.i); el("grid").fire("input"); }
    if (choose === "figure") el("box-" + g.i).fire("click");
    if (choose === "form") { el("tile").value = String(g.last); el("lookup").fire("submit"); }
    assert.equal(el("tile").value, String(choose === "form" ? g.last : g.first));
    assert.equal(el("number").textContent, g.i);
    assert.equal(el("grid").value, String(g.i));
    assert.equal(el("interval").textContent, "Bits " + (6+(g.i-1)*122) + "–" + (5+g.i*122));
    assert.equal([0,1,2,3].map(i => el("bits-"+i).textContent).join(""), bits.slice(g.start-1, g.end));
    for (const u of grids) assert.equal(el("box-"+u.i).classes.has("selected"), u.i === g.i);
  }
}
for (const bad of ["0", "-1", String(total + 1n), "", "6.5", "123,456", "000000000000001", "1e3"]) {
  el("tile").value = bad; el("lookup").fire("submit");
  assert.equal(el("tile").attrs.get("aria-invalid"), "true");
}
el("first").fire("click");
assert.equal(el("tile").value, "1");
assert.equal(el("tile").attrs.has("aria-invalid"), false);
el("last").fire("click");
assert.equal(el("tile").value, String(total));
assert.match(el("address").textContent, /2,860,598,462,476, 384,125/);

if (process.argv[2]) {
  const dir = resolve(process.argv[2]);
  assert.equal(bits, readFileSync(resolve(dir, "peak-26.bits"), "utf8"));
  const ref = JSON.parse(readFileSync(resolve(dir, "board-26.json"), "utf8"));
  assert.deepEqual(ref.board.map(BigInt), [W,H,a,b,total+1n]);
  assert.deepEqual(ref.grids.map(row => row.map(BigInt)),
    grids.map(g => [g.x,g.y,g.u,g.v,g.cols,g.rows]));
  execFileSync("python3", ["-B", "-c", [
    "import json, sys, pathlib, peak_binary as p",
    "w, h, a, b, n = json.loads(pathlib.Path('board-26.json').read_text())['board']",
    "bits = sys.stdin.read()",
    "assert p.witness(w,h,a,b,n-1) == bits",
    "assert p.verify(w,h,a,b,n-1,bits) and not p.verify(w,h,a,b,n,bits)",
    "assert p.decide(w,h,a,b,n-1) is True and p.decide(w,h,a,b,n) is False"
  ].join("\n")], {cwd:dir, input:bits});
  console.log("Bit stream, physical grids and both decisions match the mathematics checkout.");
}
console.log("Read 3,177 bits, 26 grids and 325 pairs. Checked the picture, addresses and controls.");
