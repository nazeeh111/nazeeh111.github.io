"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.resolve(__dirname, "../research/cqc-2x3");
const data = require(path.join(dir, "cover-data.js"));
const { locate, fraction, provedRows } = require(path.join(dir, "cover.js"));
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");

assert.match(html, /<script src="cover-data\.js" defer><\/script>\s*<script src="cover\.js" defer>/);
assert.match(html, /<h1>Complementary quantum correlations on a qubit and a qutrit<\/h1>/);
assert.doesNotMatch(html, /remains open|sign remain open|leaves open whether/);
assert.equal(Object.keys(data).length, 26);
assert.equal(Object.values(data).flat().length, 1753);

for (const bad of [NaN, Infinity, -1, 0.1, 2001, "100", null]) {
  assert.throws(() => locate(bad, 10), RangeError);
  assert.throws(() => fraction(10, bad), RangeError);
  assert.throws(() => provedRows(bad, 10), RangeError);
}

// Independent rasterization in the other direction. The slider lattice is
// for testing the webpage. The certificate checker covers closed real boxes.
const n = 2000, scale = 50000;
const mask = Array.from({ length: n + 1 }, () => new Uint8Array(n + 1));
const letters = ["plane", "B", "U", "T"];
for (let k = 1; k <= 3; k++) {
  for (const [label, list] of Object.entries(data)) {
    if (label[0] !== letters[k]) continue;
    for (const [l, r, a, b] of list) {
      assert([l, r, a, b].every(Number.isSafeInteger));
      assert(0 <= l && l < r && 20000000 <= a && a < b && b <= 99950000);
      for (let x = Math.ceil(l / scale); x <= r / scale; x++) {
        mask[x].fill(k, Math.ceil(a / scale), Math.floor(b / scale) + 1);
      }
    }
  }
}
const counts = new Map();
const powers = Array.from({ length: 32 }, (_, j) => 10n ** BigInt(j));
let minSecant = Infinity;
let pairs = 0;
for (let z = 0; z <= n; z++) {
  for (let x = 0; x <= z; x++) {
    // Compare all lattice points with the independently joined physical bands.
    const checked = (x <= 320 && 500 <= z && z <= 525) ||
      (x <= 80 && 500 <= z && z <= 800) || (x <= 160 && 700 <= z && z <= 800) ||
      (26218159 <= x*scale && x*scale <= 26615565 && 27666666 <= z*scale && z*scale <= 28333333) ||
      (x*scale <= 3642342 && 92810368 <= z*scale && z*scale <= 93184229);
    const hits = provedRows(x, z);
    assert.equal(hits.length > 0, checked);
    assert.equal(provedRows(z, x).length, hits.length);
    const rr = x ** 2 + z ** 2;
    const expected = rr > n*n ? "outside" : rr === n*n ? "product" :
      !x ? "axis" : z <= 400 ? "small" : z >= 1999 ? "cap" : letters[mask[x][z]];
    const r = locate(x, z);
    assert.equal(r.type, expected);
    assert.equal(locate(z, x), r);
    pairs += x === z ? 1 : 2;
    counts.set(r.type, (counts.get(r.type) || 0) + 1);
    if (r.box) {
      assert.equal(data[r.group][r.row - 1], r.box);
      const [l, h, a, b] = r.box;
      assert(l <= x * scale && x * scale <= h && a <= z * scale && z * scale <= b);
    } else if (r.type === "plane") {
      const X = x/n, Z = z/n, radius = Math.sqrt(rr)/n;
      const D = x === z ? 1/(1 - X*X) : (Math.atanh(Z)-Math.atanh(X))/(Z-X);
      const margin = Math.atanh(radius)/radius - D;
      assert(margin > 0);
      minSecant = Math.min(minSecant, margin);
    }
    const value = fraction(x, z);
    if (rr >= n*n) assert.equal(value, null);
    else if (x === 0) assert.equal(value.mantissa, 0);
    else {
      // Check both directions of the rounding bound against exact integers.
      const b = BigInt(value.mantissa);
      assert(b >= 100n && b < 1000n);
      const num = BigInt(x*x*(n*n-z*z));
      const den = BigInt(n)**4n * powers[14] + num;
      const scaled = num * powers[2-value.exponent];
      assert(b * den <= scaled && scaled < (b+1n) * den);
    }
  }
}
assert.equal(pairs, 4004001);
assert.equal(counts.size, 9);
console.log(pairs, "ordered input pairs checked, least sampled secant margin", minSecant);
console.log("Classifications up to exchange", Object.fromEntries(counts));

const elements = new Map();
for (const [, tag, id] of html.matchAll(/<([^>]*?\bid="(cover-[^"]+)"[^>]*)>/g)) {
  assert(!elements.has(id));
  elements.set(id, {
    value: tag.match(/\bvalue="([^"]*)"/)?.[1],
    get valueAsNumber() { return Number(this.value); },
    hidden: /\bhidden\b/.test(tag), handlers: {},
    setAttribute(key, value) { this[key] = String(value); },
    addEventListener(key, fn) { this.handlers[key] = fn; },
    focus() { this.focused = true; },
  });
}
const node = key => elements.get("cover-" + key);
assert.equal(node("reader").hidden, true);
const context = vm.createContext({ document: { getElementById: id => elements.get(id) } });
for (const name of ["cover-data.js", "cover.js"]) {
  vm.runInContext(fs.readFileSync(path.join(dir, name), "utf8"), context, { filename: name });
}
assert.equal(node("reader").hidden, false);
assert.equal(node("selection").visibility, "visible");
assert.equal(node("verified").hidden, true);
assert.match(node("certificate").textContent, /B05, rectangle 100/);
assert.match(node("rate").textContent, /1\.09 × 10⁻¹⁵/);
for (const [key, expected] of Object.entries({
  fair: /fair readout/, middle: /bounded scores/, tail: /disk estimate/,
  tangent: /Supporting plane/, pure: /Pure qubit/,
})) {
  node(key).handlers.click();
  assert.match(node("title").textContent, expected);
  assert(node("a").focused);
}
node("a").value = 1201;
node("a").handlers.input();
assert.match(node("title").textContent, /No compatible/);
assert.equal(node("rate").textContent, "");
node("a").value = 1;
node("b").value = 1999;
node("b").handlers.input();
assert.match(node("title").textContent, /Nearly certain/);
node("b").value = 400;
node("b").handlers.input();
assert.match(node("title").textContent, /Small means/);
node("corner").handlers.click();
assert.deepEqual(provedRows(80, 700), [1280, 1281, 1297]);
assert.deepEqual(provedRows(700, 80), [1280, 1281, 1297]);
assert.deepEqual(provedRows(530, 560), [72]);
assert.deepEqual(provedRows(40, 1860), [1023]);
assert.deepEqual(provedRows(0, 500), [1273]);
assert.equal(node("verified").hidden, false);
assert.match(node("verified").textContent, /rows 1280, 1281, 1297 here/);
node("b").value = 699;
node("b").handlers.input();
assert.match(node("verified").textContent, /row 1280 here/);
node("a").value = 81;
node("a").handlers.input();
assert.equal(node("verified").hidden, true);
assert.equal(node("verified").textContent, "");
console.log("Shared corner and the five closed sets matched throughout the slider lattice.");
console.log("Proof map controls, boundaries and displayed fraction passed");
