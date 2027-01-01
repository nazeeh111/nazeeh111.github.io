"use strict";

require("./check-cover.cjs");
require("./check-worked.cjs");
require("./check-basis-choice.cjs");
require("./check-preparations.cjs");
require("./check-fixed.cjs");
require("./check-near.cjs");
require("./check-columns.cjs");
require("./check-detectors.cjs");
require("./check-radius.cjs");

// Independent Shannon entropy and spectral checks for every slider setting.
const assert = require("node:assert/strict");
const { compareGaps } = require("../research/cqc-2x3/gap.js");
const sum = p => p.reduce((a, b) => a + b, 0);
const S = p => -sum(p.map(x => x === 0 ? 0 : x * Math.log2(x)));
const close = (x, y) => assert(Math.abs(x - y) < 5e-14, x + " versus " + y);
for (let step = 0; step <= 35; step++) {
  const { a, total, measured, first, bound, gap } = compareGaps(step);
  close(a, step / 100);
  const rows = first.map(p => [p, 1/8, 1/8]);
  const u = rows.map(sum);
  const v = rows[0].map((_, i) => rows[0][i] + rows[1][i]);
  assert(rows.flat().every(p => p > 0));
  close(sum(u), 1);
  close(u[0] - u[1], a);
  close(measured, 2 * (S(u) + S(v) - S(rows.flat())));
  const spectrum = [0, 0];
  for (const sign of [-1, 1]) {
    const s = a * Math.sqrt(4 + sign * 4 * Math.sqrt(5) / 3);
    spectrum.push((1 - s) / 4, (1 + s) / 4);
  }
  close(sum(spectrum), 1);
  assert(spectrum.slice(2).every(x => x > 0));
  const p = (1 + Math.sqrt(2 * a * a)) / 2;
  close(total, S([p, 1 - p]) + 1 - S(spectrum));
  close(gap, total - measured);
  assert(total < 0.25 && measured >= 0);
  assert(bound <= gap);
  if (step) assert(gap > 0);
  else assert(gap === 0 && bound === 0);
  if (step === 20) {
    const q = gap * Math.LN2, l = bound * Math.LN2;
    assert(q > .0011856 && q < .0011857);
    assert(l > -.00001429 && l < -.00001428);
  }
}
for (const n of [-1, 1.2, 36, NaN, "20"]) assert.throws(() => compareGaps(n), RangeError);
console.log("Checked all 36 settings, including equality and the certified signs at 0.20.");

// Exercise the event handlers from the served script against the element IDs
// and slider limits in the actual article. This checks the DOM contract only.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const directory = path.join(__dirname, "../research/cqc-2x3");
const markup = fs.readFileSync(path.join(directory, "index.html"), "utf8");
const nodes = new Map();
for (const [, tag, name] of markup.matchAll(/<([^>]*?\bid="([^"]+)"[^>]*)>/g)) {
  assert(!nodes.has(name));
  nodes.set(name, {
    style: {}, listeners: {}, hidden: /\bhidden\b/.test(tag),
    value: tag.match(/\bvalue="([^"]*)"/)?.[1],
    addEventListener(type, handler) { this.listeners[type] = handler; },
    setAttribute(attribute, value) { this[attribute] = value; },
    focus() { this.focused = true; },
  });
}
const element = id => {
  assert(nodes.has(id), "Missing element " + id);
  return nodes.get(id);
};
assert.match(markup, /src="gap\.js" defer/);
assert.match(markup, /id="strength" min="0" max="35" value="20" step="1"/);
assert.equal(element("reader").hidden, true);
vm.runInNewContext(fs.readFileSync(path.join(directory, "gap.js"), "utf8"),
                   {document: {getElementById: element}});
assert.equal(element("reader").hidden, false);
const slider = element("strength");
assert.equal(element("actual").textContent, "0.00171047 bit");
assert.equal(element("bound").textContent, "−0.00002061 bit");
for (let step = 35; step >= 0; step--) {
  slider.value = String(step);
  slider.listeners.input();
  assert.equal(slider["aria-valuetext"], (step / 100).toFixed(2));
  assert.equal(element("chosen").value, slider["aria-valuetext"]);
  close(Number(element("p0").textContent) + Number(element("p1").textContent), 0.5);
  const width = name => parseFloat(element(name + "-bar").style.width);
  assert(width("total") <= 100 && width("total") >= width("measured"));
  assert.doesNotMatch(element("actual").textContent, /NaN/);
}
assert.equal(element("actual").textContent, "0 bit");
element("reset").listeners.click();
assert.equal(slider.value, "20");
assert.equal(slider.focused, true);
assert.equal(element("chosen").value, "0.20");
assert.equal(element("p0").textContent, "0.350");
console.log("Checked initialization, live values, bar extents and reset against the article.");
// Reconstruct the two signal laws from the eigenvector of the actual
// weighted projections. Evaluate mutual information as a KL sum. Using
// log1p here preserves the common signal contribution even for p < 2^-53.
const { exclusion } = require("../research/cqc-2x3/exclusion.js");
for (let weight = 0; weight <= 100; weight++) {
  const a = weight / 100, b = 1 - a;
  const top = (1 + Math.sqrt(1 - 8 * a * b / 3)) / 2;
  const s = top - 2 * b / 3, t = b * Math.SQRT2 / 3;
  const norm = Math.hypot(s, t);
  const v = [s / norm, t / (Math.SQRT2 * norm), t / (Math.SQRT2 * norm)];
  const sumV = sum(v);
  v.forEach((x, k) => close((k ? 0 : a * x) + b * sumV / 3, top * x));
  close(sum(v.map(x => x * x)), 1);
  close(v[1] - v[2], 0);
  const Q = v.map(x => x * x);
  const R = [0, 1, 2].map(j => {
    const w = k => 2 * Math.PI * j * k / 3;
    return (sum(v.map((x,k) => x * Math.cos(w(k)))) ** 2 +
            sum(v.map((x,k) => x * Math.sin(w(k)))) ** 2) / 3;
  });
  close(sum(R), 1);
  close(Q[1], Q[2]);
  close(R[1], R[2]);
  close(a * Q[0] + b * R[0], top);
  let previous = 0;
  for (let e = 1; e <= 128; e++) {
    const p = 2 ** -e;
    const chi = p * e - (1 - p) * Math.log1p(-p) / Math.LN2;
    function readout(law) {
      let info = p * law[0] * e;
      for (const rare of law.slice(1)) {
        const logAverage = Math.log1p(p * (2 * rare - 1));
        info -= (1 - p) / 2 * logAverage / Math.LN2;
        if (rare > 0) info += p * rare * (Math.log(2 * rare) - logAverage) / Math.LN2;
      }
      return info;
    }
    const x = exclusion(weight, e);
    close(x.q, Q[0]);
    close(x.r, R[0]);
    close(x.chi / chi, 1);
    close(x.Q / chi, readout(Q) / chi);
    close(x.R / chi, readout(R) / chi);
    close(x.limit, top);
    close(x.ratio, (a * readout(Q) + b * readout(R)) / chi);
    assert(x.ratio >= previous - 1e-14 && x.ratio <= x.limit + 1e-14);
    if (a * b > 0) assert(x.ratio < x.limit);
    previous = x.ratio;
  }
}
for (const pair of [[-1,2],[1.2,1],[101,1],[1,0],[40,1.1],[20,129],[0,NaN],["0",5]]) {
  assert.throws(() => exclusion(...pair), RangeError);
}
assert.match(markup, /src="exclusion\.js" defer/);
assert.equal(element("trade-reader").hidden, true);
vm.runInNewContext(fs.readFileSync(path.join(directory, "exclusion.js"), "utf8"),
                   {document: {getElementById: element}});
assert.equal(element("trade-reader").hidden, false);
assert.equal(element("trade-ratio").textContent, "0.738524");
const rarity = element("rarity"), weights = element("q-weight");
rarity.value = "128";
rarity.listeners.input();
assert.equal(element("trade-ratio").textContent, "0.785014");
weights.value = "0";
weights.listeners.input();
assert.equal(element("trade-ratio").textContent, "1.000000");
assert.equal(element("r-share-bar").style.width, "100%");
element("restore-signals").listeners.click();
assert.equal(weights.focused, true);
assert.equal(weights.value, "50");
assert.equal(rarity.value, "8");
assert.equal(element("trade-limit").textContent, "0.788675");
console.log("Checked 12,928 qutrit settings from separate spectral and KL calculations and exercised both controls.");

// Check the probability cutoff independently using the more likely outcome.
// For each setting the larger probability is (1 + |mean|) / 2.
const { classifyBias } = require("../research/cqc-2x3/biases.js");
const xChance = element("prob-x"), zChance = element("prob-z");
assert.match(markup, /src="biases\.js" defer/);
for (const name of ["prob-x", "prob-z"]) {
  assert(markup.includes('id="' + name + '" min="0" max="100" value="80" step="1"'));
}
assert.equal(element("bias-reader").hidden, true);
vm.runInNewContext(fs.readFileSync(path.join(directory, "biases.js"), "utf8"),
                   { document: { getElementById: element } });
assert.equal(element("bias-reader").hidden, false);
assert.equal(element("bias-sum").textContent, "1.20");
const categories = new Set();
for (let i = 0; i <= 100; i++) {
  for (let j = 0; j <= 100; j++) {
    const a = Math.max(i, 100-i), b = Math.max(j, 100-j);
    // For the qubit with vanishing unmeasured mean, the determinant
    // scaled by 10,000 is a(100-a) - (b-50)^2.
    const determinant = a * (100-a) - (b-50)**2;
    const outcome = determinant < 0 ? "outside" : !determinant ? "pure" :
      a + b >= 160 ? "threshold" : a === 50 || b === 50 ? "fair" :
      Math.max(a,b) <= 55 ? "central" : Math.max(a,b) <= 60 ? "moments" : "undecided";
    const info = classifyBias(i,j);
    assert.equal(info.result, outcome);
    assert.equal(info.x, 2*(a-50));
    assert.equal(info.z, 2*(b-50));
    assert.equal(info.sum, 2*(a+b-100));
    categories.add(info.result);
    xChance.value = String(i);
    zChance.value = String(j);
    (j % 2 ? xChance : zChance).listeners.input();
    assert.equal(element("bias-note").textContent, info.explanation);
    assert.equal(element("bias-sum").textContent, (info.sum/100).toFixed(2));
    assert.equal(element("abs-x").textContent, (info.x/100).toFixed(2));
    assert.equal(element("abs-z").textContent, (info.z/100).toFixed(2));
    assert.equal(element("bias-point").cx, String(info.x));
    assert.equal(element("bias-point").cy, String(100-info.z));
    assert.equal(element("shown-x").value, i + "%");
    assert.equal(element("shown-z").value, j + "%");
    assert.equal(xChance["aria-valuetext"], i + " percent");
    assert.equal(zChance["aria-valuetext"], j + " percent");
  }
}
assert.equal(categories.size, 7);
assert.match(markup, /d="M0 100V80H20V100Z"/);
assert.match(markup, /d="M0 100V90H10V100Z"/);
for (const a of [45,55]) {
  for (const b of [45,55]) assert.equal(classifyBias(a,b).result, "central");
}
assert.equal(classifyBias(44,55).result, "moments");
assert.equal(classifyBias(45,56).result, "moments");
for (const a of [40,60]) {
  for (const b of [40,60]) assert.equal(classifyBias(a,b).result, "moments");
}
assert.equal(classifyBias(39,60).result, "undecided");
assert.equal(classifyBias(40,61).result, "undecided");
assert.equal(classifyBias(60,50).result, "fair");
element("moment-bias").listeners.click();
assert.equal(xChance.value, "60");
assert.equal(zChance.value, "60");
assert.equal(element("bias-guide").d, "M0 80 H20 V100");
assert.match(element("bias-note").textContent, /40% and 60%/);
assert.equal(classifyBias(50,55).result, "fair");
element("near-bias").listeners.click();
assert.equal(xChance.value, "55");
assert.equal(zChance.value, "55");
assert.equal(element("bias-guide").d, "M0 90 H10 V100");
assert.match(element("bias-note").textContent, /45% and 55%/);
for (const arg of [-1,101,0.1,NaN,Infinity,null,"80"]) {
  assert.throws(() => classifyBias(arg,80), RangeError);
  assert.throws(() => classifyBias(80,arg), RangeError);
}
element("reset-bias").listeners.click();
assert.equal(xChance.value, "80");
assert.equal(zChance.value, "80");
assert.equal(xChance.focused, true);
assert.equal(element("bias-guide").d, "M0 40 H60 V100");
assert.match(element("bias-note").textContent, /1\/40,000/);
console.log("Checked 10,201 pairs of binary probabilities, disk membership, both probability squares and the bias threshold.");

// Check purity by direct multiplication of the two qutrit matrices.
// Entries of each endpoint are represented by a + b*omega.
const { marginalTests } = require("../research/cqc-2x3/marginal.js");
const add = ([a,b], [c,d]) => [a+c,b+d];
const times = ([a,b], [c,d]) => [a*c-b*d,a*d+b*c-b*d];
const scaled = (x, [a,b]) => [x*a,x*b];
const conjugate = ([a,b]) => [a-b,-b];
const omega = i => [[1,0],[0,1],[-1,-1]][(i%3+3)%3];
const indices = [0,1,2];
const vector = [[25,0],[25,0],[1,25]];
const pure4 = (i,j) => add([i === j ? .5 : 0,0],scaled(-.5/1851,times(vector[i],conjugate(vector[j]))));
const pure6 = (i,j) => add([i === j ? (1+.09*(1-i))/3 : 0,0],
  scaled(.01,add([1,0],scaled(-1,omega(2*(i-j))))));
assert.equal(element("marginal-reader").hidden,true);
vm.runInNewContext(fs.readFileSync(path.join(directory, "marginal.js"), "utf8"),
                   {document: {getElementById: element}});
assert.equal(element("marginal-reader").hidden,false);
const mixSlider = element("marginal-weight");
for (let w=0; w<=100; w++) {
  const test = marginalTests(w);
  const entry = (i,j) => add(scaled(1-w/100,pure4(i,j)),scaled(w/100,pure6(i,j)));
  const q = [[0,0],[0,0],[0,0]];
  let purity = [0,0];
  for (const i of indices) {
    close(test.r[i],entry(i,i)[0]);
    for (const j of indices) {
      purity = add(purity,times(entry(i,j),entry(j,i)));
      for (const k of indices) q[k] = add(q[k],scaled(1/3,times(entry(i,j),omega(k*(j-i)))));
    }
  }
  for (const j of indices) {
    close(test.q[j],q[j][0]);
    close(q[j][1],0);
  }
  close(test.purity,purity[0]);
  close(purity[1],0);
  close(sum(test.q),1);
  close(sum(test.r),1);
  const h2 = row => 3*sum(row.map(p => (p-1/3)**2));
  close(test.deviation, Math.max(h2(test.q),h2(test.r)));
  assert.equal(test.result, w <= 50 ? "readouts" : w >= 92 ? "purity" : "neither");
  assert.equal(test.rank, w === 0 ? 4 : 6);
  mixSlider.value = String(w);
  mixSlider.listeners.input();
  assert.equal(element("marginal-answer").textContent,test.explanation);
  assert.equal(element("marginal-percent").value,w+"%");
  assert.equal(element("marginal-deviation").textContent,test.deviation.toFixed(6));
  assert.equal(element("marginal-purity").textContent,test.purity.toFixed(6));
  assert.equal(element("marginal-rank").textContent,String(test.rank));
  for (const key of ["q","r"]) for (const i of indices) {
    assert.equal(element("law-"+key+i).textContent,(100*test[key][i]).toFixed(2)+"%");
  }
}
for (const w of [0,70,100]) {
  element("mix-"+w).listeners.click();
  assert.equal(mixSlider.value,String(w));
  assert.equal(mixSlider.focused,true);
}
for (const w of [-1,101,2.5,null,"0",Infinity,NaN]) assert.throws(() => marginalTests(w),RangeError);
console.log("Checked 101 physical mixtures with both probability laws, exact cutoffs and keyboard controls.");

// Recover the projected contrasts directly in Q coordinates.
// The factor P is I - |1,1,-1><1,1,-1|/3. The arithmetic uses
// a + b*omega as in the independent check of the mixture calculator.
{
  const { conditionalTest } = require("../research/cqc-2x3/balance.js");
  const matrix = fn => indices.map(i => indices.map(j => fn(i, j)));
  const sumComplex = a => a.reduce(add, [0,0]);
  const multiply = (a,b) => matrix((i,j) => sumComplex(indices.map(k => times(a[i][k],b[k][j]))));
  const p = matrix((i,j) => [Number(i === j) - (i === 2 ? -1 : 1)*(j === 2 ? -1 : 1)/3,0]);
  const projected = a => multiply(multiply(p,a),p);
  const d = projected(matrix((i,j) => [i === j ? 1-i : 0,0]));
  const e = projected(matrix((i,j) => scaled(1/3,add(omega(j-i),scaled(-1,omega(2*(j-i)))))));
  const tau = matrix((i,j) => add(scaled(.5,p[i][j]),scaled(3/40,d[i][j])));
  const qlaw = a => indices.map(i => a[i][i][0]);
  const rlaw = a => indices.map(k => sum(indices.map(i => sum(indices.map(j =>
    times(a[i][j],omega(k*(i-j)))[0]/3)))));
  const variance = (a, law) => sum(law(a).map((v,i) => v*v/law(tau)[i]));
  for (let i=0; i<3; i++) {
    close(qlaw(tau)[i],[43/120,1/3,37/120][i]);
    close(rlaw(tau)[i],[37/90,53/180,53/180][i]);
  }
  assert.equal(element("conditional-reader").hidden,true);
  vm.runInNewContext(fs.readFileSync(path.join(directory,"balance.js"),"utf8"),
    {document:{getElementById:element}});
  assert.equal(element("conditional-reader").hidden,false);
  const slider = element("signal-size");
  for (let k=1; k<=80; k++) {
    const contrast = matrix((i,j) => add(scaled(.1,e[i][j]),scaled(k/1e6,d[i][j])));
    const data = conditionalTest(k);
    close(data.q,variance(contrast,qlaw));
    close(data.r,variance(contrast,rlaw));
    close(data.ratio,variance(contrast,qlaw)/variance(contrast,rlaw));
    close(data.cutoff,Math.min(...qlaw(tau))/360**2);
    assert.equal(data.passes,k<=54);
    if (k===40) close(data.ratio,318/248594137);
    slider.value = String(k);
    slider.listeners.input();
    assert.equal(element("signal-k").value,String(k));
    assert.equal(element("signal-ratio").textContent,(1e6*data.ratio).toFixed(5));
    assert.equal(element("signal-cutoff").textContent,(1e6*data.cutoff).toFixed(5));
    assert.equal(element("signal-result").textContent,data.result);
  }
  for (const k of [40,54,55]) {
    element("signal-"+k).listeners.click();
    assert.equal(slider.value,String(k));
    assert.equal(slider.focused,true);
  }
  for (const k of [-1,0,1.2,81,null,"1",Infinity,NaN]) assert.throws(()=>conditionalTest(k),RangeError);
  console.log("Checked all 80 variance ratios by multiplying the projected qutrit matrices.");
}

{
  const { weightedExample } = require("../research/cqc-2x3/weighted.js");
  assert.equal(element("weighted-reader").hidden, true);
  vm.runInNewContext(fs.readFileSync(path.join(directory, "weighted.js"), "utf8"),
                     {document: {getElementById: element}});
  assert.equal(element("weighted-reader").hidden, false);
  const slider = element("third-coordinate");
  // Compute all six joint probability tables from the four product terms.
  for (let k = 0; k <= 100; k++) {
    const state = [
      [.23, [.31, 0, .72], 0, 0], [.23, [.72, 0, .31], 1, 0],
      [.27, [.49, k/1000, .49], 0, 1], [.27, [.49, k/1000, .49], 1, 1]
    ];
    for (const [,v] of state) assert(sum(v.map(x => x*x)) < 1);
    function information(axis, basis) {
      const cells = [1,-1].map(s => [0,1,2].map(i => sum(state.map(([p, v, b, j]) =>
        p * (1+s*v[axis])/2 * (basis === b ? Number(i === j) : 1/3)
      ))));
      const rows = cells.map(sum), cols = cells[0].map((c,i) => c+cells[1][i]);
      close(sum(rows), 1);
      assert(cells.flat().every(x => x > 0));
      return S(rows) + S(cols) - S(cells.flat());
    }
    const m = information(0,1) + information(2,0);
    const c = information(0,0) + information(2,1);
    const yRaw = information(1,0) + information(1,1);
    if (k === 0) close(yRaw, 0);  // Each qubit in the mixture has zero Y mean.
    const y = k === 0 ? 0 : yRaw;
    const bound = Math.max(10861*m/11242 + 23*y/54,
      452*m/525 + 4269*c/22258 + 323*y/718) - m;
    const a = weightedExample(k);
    close(a.matched, m);
    close(a.crossed, c);
    close(a.third, y);
    close(a.lower, bound);
    assert(c/m > .7248223026 && c/m < .7248223027);
    assert.equal(y/m >= .08, k >= 88);
    assert.equal(bound > 0, k >= 3);
    if (k === 88) assert(y/m > .0804437607 && y/m < .0804437608);
    slider.value = String(k);
    slider.listeners.input();
    assert.equal(element("third-value").value, (k/1000).toFixed(3));
    assert.equal(element("third-ratio").textContent, (100*y/m).toFixed(4) + "%");
    assert.equal(element("weighted-gap").textContent, bound.toFixed(9).replace("-", "−"));
    assert.match(element("weighted-result").textContent, k < 3 ? /undecided/ :
      k < 88 ? /combined bound/ : /8% threshold/);
  }
  for (const k of [0,40,88]) {
    element("third-" + k).listeners.click();
    assert.equal(slider.value, String(k));
    assert.equal(slider.focused, true);
  }
  for (const k of [-1,101,null,"88",NaN,87.5,Infinity]) assert.throws(()=>weightedExample(k),RangeError);
  console.log("Checked the weighted bounds on six joint tables at each of 101 settings.");
}

// Recover the measured laws of Section 8 from the three listed rays.
// Test each of 4,501 shares and six small eigenvalues by integer comparisons.
{
  const { spectralTest } = require("../research/cqc-2x3/separation.js");
  const rays = [[2,1,-2],[1,0,1],[1,-4,-1]];
  const norms = rays.map(v => sum(v.map(t => t*t)));
  const q = rays.map((v,i) => v.map(t => t*t/norms[i]));
  const r = rays.map((v,i) => indices.map(j => {
    const w = indices.map(k => scaled(v[k], omega(j*k))).reduce(add, [0,0]);
    return (w[0]**2 - w[0]*w[1] + w[1]**2)/(3*norms[i]);
  }));
  assert.equal(element("spectrum-reader").hidden,true);
  vm.runInNewContext(fs.readFileSync(path.join(directory,"separation.js"),"utf8"),
    {document:{getElementById:element}});
  assert.equal(element("spectrum-reader").hidden,false);
  const left = element("spectrum-share"), right = element("spectrum-tail");
  assert.equal(left.value,"7000");
  assert.equal(right.value,"3");
  for (let k=5000;k<=9500;k++) for (let u=0;u<=5;u++) {
    const a = spectralTest(k,u);
    const eigen = [k*1000, (10000-k)*1000, u];
    assert.deepEqual([a.s,a.t,a.u],eigen);
    const p = eigen.map(x => x/sum(eigen));
    assert.equal(a.first,k>=7000);
    assert.equal(a.second,k<=10000-1000*u);
    for (const [m,law] of [[q,a.q],[r,a.r]]) {
      close(sum(law),1);
      for (const j of indices) close(law[j],sum(indices.map(i => p[i]*m[i][j])));
      assert(Math.min(...law)>p[1]/1e6 && Math.max(...law)<.7);
    }
    left.value = String(k);
    right.value = String(u);
    (k%2 ? left : right).listeners.input();
    assert.equal(element("spectrum-k").value,(k/100).toFixed(2)+"%");
    assert.equal(element("spectrum-u").value,String(u));
    assert.equal(element("spectrum-q").textContent,(100*Math.max(...a.q)).toFixed(4)+"%");
    assert.equal(element("spectrum-r").textContent,(100*Math.max(...a.r)).toFixed(4)+"%");
    assert.equal(element("spectrum-result").textContent.includes("follows"), (a.first && a.second) || u === 0);
  }
  for (const [key, u, test] of [["four",0,/0.008552/],["six",3,/0.008548/],["more",4,/undecided/]]) {
    element("spectrum-"+key).listeners.click();
    assert.equal(left.value,"7000");
    assert.equal(right.value,String(u));
    assert.equal(right.focused,true);
    assert.match(element("spectrum-result").textContent,test);
  }
  for (const x of [1,4999,9501,1.1,"7000",null,Infinity,NaN]) assert.throws(()=>spectralTest(x,1),RangeError);
  for (const x of [-1,6,1.1,"3",null,Infinity,NaN]) assert.throws(()=>spectralTest(7000,x),RangeError);
  console.log("Checked spectral decisions and both measurement laws on 27,006 inputs.");
}

{
  const { squareExample } = require("../research/cqc-2x3/square.js");
  assert.equal(element("square-reader").hidden, true);
  vm.runInNewContext(fs.readFileSync(path.join(directory, "square.js"), "utf8"),
                     {document: {getElementById: element}});
  assert.equal(element("square-reader").hidden, false);
  const level = element("square-signal");
  assert.equal(element("square-unequal").textContent, "0.000121597");
  assert.equal(element("square-actual").textContent, "0.062415385");
  const entropy = p => -sum(p.map(z => z > 0 ? z*Math.log2(z) : 0));
  const binaryEntropy = x => entropy([(1+x)/2,(1-x)/2]);
  const tiny = (a,b) => assert(Math.abs(a-b) < 2e-13, [a,b]);
  const displayed = v => v.toFixed(9).replace("-", "−");
  for (const rank of [4,6]) {
    element(rank === 4 ? "square-four" : "square-six").listeners.click();
    assert(level.focused);
    assert.equal(level.value, "50");
    assert.equal(element("square-rank").textContent, String(rank));
    for (let k=20; k<=80; k++) {
      const s = k/100, t = rank === 4 ? 0 : .02, m = 1-t, eta=.05;
      // Compute the full six eigenvalues and both marginal entropies.
      const split = Math.sqrt(9/8) * s * eta;
      const spectrum = [1,-1].flatMap(a => [1,-1].map(b =>
        m*(1 + b*Math.sqrt(s*s+eta*eta+a*split))/4)).concat([t/2,t/2]);
      assert(spectrum.every(x => x >= 0));
      assert.equal(spectrum.filter(x => x > 0).length, rank);
      tiny(sum(spectrum), 1);
      const tau = [m/2,m/2,t], offset = Math.sqrt(6)/4;
      const laws = [1,-1].map(j => [(1+j*offset)/2,(1-j*offset)/4,(1-j*offset)/4]);
      const p = [0,1,2].map(i => [m*laws[1][i]/2,m*laws[0][i]/2,i===0?0:t/2]);
      const radii = p.map(([a,b,f]) => s*Math.hypot(a,b)/(a+b+f));
      const mass = p.map(sum), avg = s*m/2;
      const chi = binaryEntropy(Math.SQRT2*avg) -
          sum(mass.map((v,j) => v*binaryEntropy(radii[j])));
      function signal(axis) {
        const cells = p.flatMap((row,i) => [1,-1].map(j => (mass[i]+j*s*row[axis])/2));
        tiny(sum(cells),1);
        return entropy(mass) + binaryEntropy(avg) - entropy(cells);
      }
      const exact = binaryEntropy(Math.SQRT2*avg)+entropy(tau)-entropy(spectrum)-2*signal(0);
      const eq = chi-signal(0)-signal(1);
      // Independent 2 x 2 generalized eigenvalue calculation from the root columns.
      function gram([a,b,f]) {
        return [(a+(1+s)*b+f)/2,(a+(1-s)*b+f)/2,(a+Math.sqrt(1-s*s)*b+f)/2];
      }
      const G = gram(tau), H = gram(p[0]);
      const det = ([a,b,c]) => a*b-c*c;
      const tr = (G[0]*H[1]+G[1]*H[0]-2*G[2]*H[2])/det(G);
      const spread = Math.sqrt(tr*tr-4*det(H)/det(G));
      const gamma = (1-Math.hypot(G[0]-G[1],2*G[2]))/2;
      const bound = eq+(2-Math.SQRT2)*gamma*(5+2*spread-Math.sqrt(107/3))/(5*Math.LN2);
      const computed = squareExample(k,rank);
      tiny(computed.actual,exact);
      tiny(computed.equal,eq);
      tiny(computed.reversed,eq);
      tiny(computed.weighted,bound);
      assert(eq < 0 && exact > 0 && exact >= bound && bound > eq);
      assert.equal(bound > 0,k <= (rank===4 ? 55 : 59));
      level.value = String(k);
      level.listeners.input();
      assert.equal(level["aria-valuetext"], s.toFixed(2));
      assert.equal(element("square-equal").textContent, displayed(eq));
      assert.equal(element("square-unequal").textContent, displayed(bound));
      assert.equal(element("square-actual").textContent, displayed(exact));
      assert.match(element("square-result").textContent, bound > 0 ? /positive lower/ : /inconclusive/);
    }
  }
  element("square-control").listeners.click();
  assert.equal(element("square-unequal").textContent, "−0.002051232");
  assert.equal(element("square-actual").textContent, "0.183786136");
  for (const bad of [[19,4],[81,6],[50,5],[50,"4"],[20.1,4],[null,6],[NaN,4],[50,NaN]]) {
    assert.throws(()=>squareExample(...bad),RangeError);
  }
  console.log("Checked all 122 settings of the complex-square example in both ranks.");
}

// Reconstruct both product measurements directly from the four-dimensional
// support and compare their information, the two crossed bounds and the UI.
{
  const {planeExample} = require("../research/cqc-2x3/plane.js");
  assert.equal(element("plane-reader").hidden,true);
  vm.runInNewContext(fs.readFileSync(path.join(directory,"plane.js"),"utf8"),
                     {document:{getElementById:element}});
  const turn = element("plane-turn");
  assert.equal(element("plane-reader").hidden,false);
  assert.equal(turn.value,"2");
  const entropy = t => S([(1+t)/2,(1-t)/2]);
  const H = t => entropy(Math.sqrt(t));
  const mean = entropy(.25);
  // Independently bounded with 280 trace powers in the paper.
  const total = H(1/8)+entropy(.1)-1.8848046760623447;
  const holevo = ([a,b,c]) => entropy(.1)-sum([-1,1].map(j=>{
    const p = (1+j*.25)/2, d = j/(20*p);
    return p*H((-.06+a*d)**2+(b*d)**2+(.08+c*d)**2);
  }));
  const display = x => x.toFixed(9).replace("-","−");
  for (let i=0; i<=80; ++i) {
    const angle = 2*Math.atan(i/200);
    const u = [Math.cos(angle),Math.sin(angle)/Math.SQRT2,-Math.sin(angle)/Math.SQRT2];
    const v = [0,Math.SQRT1_2,Math.SQRT1_2];
    function table(fourier) {
      const laws = [[],[]];
      let mutual = H(1/8);
      for (let j=0; j<3; j++) {
        const phase = k => 2*Math.PI*j*k/3;
        const coeff = a => fourier ?
          [sum(a.map((x,k)=>x*Math.cos(phase(k))))/Math.sqrt(3),
           sum(a.map((x,k)=>x*Math.sin(phase(k))))/Math.sqrt(3)] : [a[j],0];
        const [p,q] = coeff(u), [r,s] = coeff(v);
        const form = (a,b,c,d) => a*(p*p+q*q)+d*(r*r+s*s)+2*(b*(p*r+q*s)+c*(q*r-p*s));
        const m = form(.54,-.03,0,.46);
        const x = .25*m+form(-.35/20,.94/20,-.01/20,.35/20);
        const z = .25*m+form(.05,-.001,0,-.05);
        assert(m>0 && x*x+z*z < m*m);
        mutual -= m*H((x*x+z*z)/(m*m));
        const a = fourier ? x : z, b = fourier ? z : x;
        for (let k=0;k<2;k++) {
          const signal = k === 0 ? a : b;
          laws[k].push((m+signal)/2,(m-signal)/2);
        }
      }
      const info = laws.map(t=>{
        const q = [0,2,4].map(a=>t[a]+t[a+1]);
        close(sum(q),1);
        return mean+S(q)-S(t);
      });
      return [info[0],mutual-info[0]-info[1]];
    }
    const [Q,JQ] = table(false), [R,JR] = table(true);
    const crossed = Math.max(holevo([-.02,0,1])-Q+JR,holevo([.94,.01,-.35])-R+JQ);
    const value = planeExample(i);
    close(value.l,i/200);
    close(value.total,total);
    close(value.measured,Q+R);
    close(value.gap,total-Q-R);
    close(value.lower,crossed);
    assert(value.gap>0 && value.gap>value.lower);
    turn.value=String(i);
    turn.listeners.input();
    assert.equal(element("plane-l").value,(i/200).toFixed(3));
    assert.equal(turn["aria-valuetext"],(i/200).toFixed(3));
    for (const key of ["total","measured","lower","gap"]) {
      assert.equal(element("plane-"+key).textContent,display(value[key]));
    }
    assert.match(element("plane-verdict").textContent,crossed<0?/both simpler/i:/already proves/);
  }
  for (const [s,value] of [["aligned","0"],["turning","40"],["example","2"]]) {
    element("plane-"+s).listeners.click();
    assert.equal(turn.value,value);
    assert(turn.focused);
  }
  const claim = planeExample(2);
  assert(claim.gap>.000255715694 && claim.gap<.000255715695 && claim.lower<0);
  for (const bad of [-1,81,0.5,NaN,Infinity,"2",null]) assert.throws(()=>planeExample(bad),RangeError);
  console.log("Checked all 81 orientations of the qutrit plane with both measurement tables.");
}

// Rebuild both tables from the two joint signs and the three outcome
// weights, and compare entropies using the scaled eigenvalues.
{
  const { traceExample } = require("../research/cqc-2x3/rotation.js");
  for (const [n, rank] of [[579999,4], [667001,6], [593933.5,4], [593933,5], [NaN,6]]) {
    assert.throws(() => traceExample(n, rank), RangeError);
  }
  let count = 0, inside = 0, stronger = 0;
  for (const rank of [4,6]) {
    const s = rank === 4 ? 0 : 1/10, t = (1-s)/2;
    const col = [t,(1-t)/2,(1-t)/2];
    for (let n = 580000; n <= 667000; n++) {
      const example = traceExample(n, rank);
      const m = n/1450000;
      const active = m <= 0.455;
      const strong = (m >= 0.408 && m <= 0.411) || (m >= 0.449 && m <= 0.451);
      const rows = [1,-1].map(sign => col.map((p,j) =>
        (p * (1+sign*m) + sign * (j === 0 ? 5/54 : -5/108)) / 2));
      assert(rows.flat().every(p=>p>0));
      const variance = sum(col.map((p,j) =>
        p * ((rows[0][j]-rows[1][j])/p-m)**2));
      const row = rows.map(sum);
      close(row[0]-row[1], example.m);
      close(sum(row), 1);
      close(2*(S(row)+S(col)-S(rows.flat())), example.measured);
      const alpha = [0.5 + m/Math.sqrt(2), 0.5 - m/Math.sqrt(2)];
      const eigen = alpha.map(x => x*s);
      for (const i of [-1,1]) for (const j of [-1,1]) {
        eigen.push(t/2 + i / Math.sqrt(1944) + j * Math.sqrt((m*t)**2 / 2 + 1/243));
      }
      assert(eigen.every(x=>x>=0));
      assert.equal(eigen.filter(x=>x>0).length, rank);
      close(sum(eigen),1);
      close(S(alpha)+S([s,t,t])-S(eigen), example.total);
      close(example.gap, example.total-example.measured);
      assert.strictEqual(example.strong, strong);
      if (active) {
        close(2*variance/((strong ? 100000 : 500000)*Math.log(2)), example.lower);
        if (strong) stronger++;
        assert(example.gap > example.lower && example.lower > 0);
        inside++;
      } else assert.equal(example.lower, null);
      count++;
    }
  }
  for (const [n,k,gap] of [[593933,4,4896434756],[593933,6,11255448396],
      [652500,4,5519625960],[652500,6,12194390413]]) {
    assert.equal(Math.floor(traceExample(n,k).gap * 1e12), gap);
  }
  assert.equal(count, 174002);
  assert.equal(inside, 159502);
  assert.equal(stronger, 14504);
  console.log(count, "fourth-power examples,", inside, "inside the band,", stronger, "in the two squares");
}

// Section 6. Recover the conditional laws directly in the two bases.
// The plane eigenvalues below come from a separate Hermitian diagonalization.
{
  const { mixingExample }=require("../research/cqc-2x3/mixing.js");
  const entropy=t=>S([(1+t)/2,(1-t)/2]);
  const I0=entropy(Math.sqrt(.2))+entropy(1/3)-S(
      [.078356070894702,.19314278501801,.2522999156181,.476201228469188]);
  const near=(x,y)=>assert(Math.abs(x-y)<2e-11, x+" versus "+y);
  const norm=([x,y])=>x*x+y*y;
  let passes=0, negative=0;
  for(let j=0;j<=30;j++) {
    const phase=2*Math.atan(j/60);
    function conditional(axis,k) {
      const arg=2*k*Math.PI/3;
      const amp=(d,n)=>axis==="Z" ? [+(d===k)*Math.cos(n),+(d===k)*Math.sin(n)] :
        [Math.cos(arg*d-n)/Math.sqrt(3), Math.sin(arg*d-n)/Math.sqrt(3)];
      const e=amp(0,0), b=amp(1,0), f=amp(2,phase);
      const line=b.map((x,i)=>.6*x-.8*f[i]);
      const second=b.map((x,i)=>.8*x+.6*f[i]);
      const r=(norm(e)+2*norm(second))/3, s=norm(line);
      const shift=axis==="X"?2*(second[1]*e[0]-second[0]*e[1]):norm(e)-norm(second);
      return {r,s,shift};
    }
    const qr=["X","Z"].map(ax=>[0,1,2].map(k=>conditional(ax,k)));
    const ratio=a=>Math.min(...a.map(({r,s})=>s/r));
    near(ratio(qr[1]),0);
    for(let i=1;i<100;i++) {
      const q=1-i/100, p=1-q;
      const {test,c,cost,total,measured,lower,gap}=mixingExample(i,j);
      const y=ratio(qr[0]), w=Math.log(p+q*y)/Math.log(p);
      near(y,c);near(cost,w);
      assert.equal(test,w<=.79);
      const gain=(a,b)=>entropy(p*a+q*b)-p*entropy(a)-q*entropy(b);
      const m=entropy(Math.hypot(.4*p+.2*q,.2*p+.6*q))-p*entropy(Math.sqrt(.2))-q*entropy(Math.sqrt(.4));
      near(total,m+p*I0);
      near(lower,m-gain(.2,.6)-w*gain(.4,.2));
      const full=qr.map((a,idx)=>{
        const x=idx ? .2 : .4, z=idx ? .6 : .2;
        const col=a.map(({r,s,shift})=>{
          const mass=r*p+s*q, mean=p*(x*r+shift/25)+q*z*s;
          return [(mass+mean)/2,(mass-mean)/2];
        });
        return S(col.map(sum))+S([0,1].map(t=>sum(col.map(row=>row[t]))))-S(col.flat());
      });
      near(measured,sum(full));near(gap,total-sum(full));
      assert(gap>=lower&&gap>0&&(!test||lower>0));
      passes+=+test;negative+=+(lower<0);
    }
  }
  assert.equal(passes,1160);assert.equal(negative,1178);
  for(const [i,j] of [[0,5],[100,1],[2,31],[.2,1],[3,NaN]])assert.throws(()=>mixingExample(i,j),RangeError);
  console.log("Checked all 3,069 settings of the mixture in the two measurement bases.");
}

// Joint spectral bound. Sum the two complete tables and use independent
// determinants to recover the two active eigenvalue pairs.
{
  const { jointExample } = require("../research/cqc-2x3/tail.js");
  const near = (x,y) => assert(Math.abs(x-y)<8e-14, x+" versus "+y);
  const canon = [[0,0,15771082231,13692666670,2078415560],
                 [0,100,15626841586,13462275864,2164565721],
                 [40,100,15655826630,14100845018,1554981612],
                 [70,100,15675886139,14313927113,1361959025]];
  for (const [i,j,...base] of canon) {
    const {sb,D,gap}=jointExample(i,j);
    [sb,D,gap].forEach((u,n)=>assert(u*1e10>base[n] && u*1e10<base[n]+1));
  }
  let passes=0;
  for(let i=0;i<=200;i++) for(let j=0;j<=100;j++) {
    const {joint,bob,tables,measured,sb,sa,sab,D,gap,threshold,lower}=jointExample(i,j);
    const e=i/1000, d=e/4, p=.675-.075*j/100, w=.5625-.0125*j/100, v=j/5000;
    const a=p*(1-e), b=1-e-a;
    assert(joint.every((x,k)=>k<2 ? x>d : x===d));
    near(sum(joint),1);
    near(joint[0]*joint[1],a*b-5*v*v);
    near(sum(bob),1);
    near(bob[2],2*d+(a-d)*w);
    near(bob[0]*bob[1],(2*d+(a-d)*(1-w))*(b+d)-5*v*v*(1-w));
    near(sb,S(bob));near(sab,S(joint));
    const means=[];
    const total=tables.map(cols=>{
      assert(cols.flat().every(x=>x>0));
      near(sum(cols.flat()),1);
      const rows=[0,1].map(k=>sum(cols.map(c=>c[k])));
      means.push(rows[0]-rows[1]);
      return S(rows)+S(cols.map(sum))-S(cols.flat());
    });
    near(sum(total),measured);
    const radius=Math.hypot(...means);
    near(sa,S([(1+radius)/2,(1-radius)/2]));
    near(gap,sa+sb-sab-measured);
    near(D+gap,sb);
    const penalty=i<=40 ? 2.85*e : i<=70 ? .114+(e-.04)*2.4 : .186-(e-.07);
    near(threshold,1.37+S([1-e,e])-penalty);
    near(lower,sb-threshold);
    assert(gap>0 && gap>lower && Math.abs(lower)>9e-6);
    passes+=+(lower>0);
  }
  assert.equal(passes,7702);
  for (const [i,j] of [[-1,2],[201,1],[NaN,3],[0,1.5],[0,-1],[4,101],["0",0]]) {
    assert.throws(()=>jointExample(i,j), RangeError);
  }
  assert(element("tail-reader").hidden);
  vm.runInNewContext(fs.readFileSync(path.join(directory,"tail.js"),"utf8"),
                     {document:{getElementById:element}});
  assert(!element("tail-reader").hidden);
  assert.equal(element("tail-gap").textContent,"0.2078416");
  for(const [id,mass] of [["four",40],["seven",70],["twelve",120],["reset",0]]) {
    element("tail-"+id).listeners.click();
    assert.equal(element("tail-mass").value,String(mass));
    assert(element("tail-mass").focused);
    assert.equal(element("tail-setting").value,mass ? "100" : "0");
    assert.equal(element("tail-result").textContent.includes("inconclusive"),mass===120);
  }
  element("tail-mass").value="200";
  element("tail-mass").listeners.input();
  assert.equal(element("tail-rank").textContent,"6");
  for (const id of ["bob","score","threshold"]) {
    const width=parseFloat(element("tail-"+id+"-bar").style.width);
    assert(width>0 && width<100);
  }
  console.log("Checked all 20,301 joint spectral settings and all four printed examples.");
}

// Purification family. Use the full real and imaginary measurement
// amplitudes, and compute information from the joint-to-product ratios.
{
  const {purificationExample} = require("../research/cqc-2x3/lift.js");
  const near = (x,y) => assert(Math.abs(x-y)<1e-13,x+" versus "+y);
  const dot = (v,w) => sum(v.map((x,i)=>x*w[i]));
  const f0=[3/Math.sqrt(10),1/Math.sqrt(10)], f1=[-f0[1],f0[0]];
  const h=1/Math.SQRT2;
  const measure = (fourier,a,b,v,n) => {
    const angles=[0,2*Math.PI/3,4*Math.PI/3];
    const axes=fourier ? [[h,h],[h,-h]] : [[1,0],[0,1]];
    return axes.map(f=>angles.map((angle,k)=>{
      const p0=fourier ? 1/Math.sqrt(3) : +(k===0);
      const p1=fourier ? Math.cos(angle)/Math.sqrt(3) : +(k===1);
      const p2=fourier ? Math.sin(angle)/Math.sqrt(3) : 0;
      const r=Math.sqrt(a)*dot(f,f0)*p0 + Math.sqrt(v)*dot(f,f1)*p1;
      const im=Math.sqrt(v)*dot(f,f1)*p2;
      return r*r+im*im+b*(dot(f,f1)*p0)**2+n;
    }));
  };
  const info = t => sum(t.map(r=>sum(r.map((x,i)=>
    x===0 ? 0 : x*Math.log2(x/(sum(r)*(t[0][i]+t[1][i])))))));
  const counts=Array(6).fill(0);
  for(let i=0;i<=120;i++) for(let j=0;j<=100;j++) {
    const w=purificationExample(i,j), d=i/1200, e=i*j/120000;
    const n=e/4, a=.75-3*n, v=(100-j)*i/120000, b=.25-v-3*n;
    assert(a>0 && b>0 && n>=0 && v>=0);
    near(w.d,d);near(w.e,e);near(sum(w.joint),1);near(sum(w.bob),1);
    near(sum(w.joint.slice(2)),e);near(1-Math.max(...w.bob),d);
    near(w.joint[0],a+v+n);near(w.joint[1],b+n);
    const tables=[measure(false,a,b,v,n),measure(true,a,b,v,n)];
    for(const [k,t] of [w.zq,w.xr].entries()) {
      near(sum(t.flat()),1);
      assert(t.flat().every(x=>x>=0));
      t.flat().forEach((x,u)=>near(x,tables[k].flat()[u]));
    }
    near(w.total,S([.25,.75])+S([a+b+2*n,v+2*n,2*n])-S([a+v+n,b+n,n,n,n,n]));
    near(w.measured,sum(tables.map(info)));
    near(w.gap,w.total-w.measured);
    near(w.bound,i ? (d-e)*Math.log2(.25/d)-d*Math.log2(6) : 0);
    assert(0<=w.measured && w.measured<=w.total && w.total<=1);
    if (i===0) assert(w.gap===0 && w.row===0);
    else {
      assert(w.gap>0 && w.gap>w.bound);
      counts[w.row]++;
    }
  }
  assert.deepEqual(counts,[10240,90,300,500,750,240]);
  for(const [i,j] of [[-1,0],[0,101],[121,1],[0,-1],[0,NaN],[7.5,10],["0",0]]) {
    assert.throws(()=>purificationExample(i,j),RangeError);
  }
  const read = id=>element("lift-"+id);
  assert(read("reader").hidden);
  vm.runInNewContext(fs.readFileSync(path.join(directory,"lift.js"),"utf8"),
                     {document:{getElementById:element}});
  assert(!read("reader").hidden);
  const cases=[[90,0,371250915],[60,5,257285184],[50,15,198642051],
               [30,40,94926421],[6,80,9035393]];
  cases.forEach(([i,j,lo],k)=>{
    read("case"+(k+1)).listeners.click();
    const {gap}=purificationExample(i,j);
    assert(lo<gap*1e9 && gap*1e9<lo+1);
    assert.equal(read("gap").textContent,gap.toFixed(9));
    assert.equal(read("size").value,String(i));
    assert.equal(read("share").value,String(j));
    assert.equal(read("rank").textContent,j ? "6" : "2");
    assert.match(read("status").textContent,new RegExp("Row "+(k+1)));
    assert(read("size").focused);
  });
  read("size").value="0";
  read("size").listeners.input();
  assert.equal(read("gap").textContent,"0.000000000");
  assert.match(read("status").textContent,/product state/);
  read("size").value="120";
  read("share").value="100";
  read("share").listeners.input();
  assert.match(read("status").textContent,/inconclusive/);
  console.log("Checked 12,221 purification examples, direct amplitudes, ranks and entropy gaps.");
}

// Independent integer tests in units of 0.025 percentage points of the
// more likely binary outcome. Cover all steps of both absolute means.
{
  const { oddTest } = require("../research/cqc-2x3/odd.js");
  const counts = new Map();
  for (let p = 2000; p <= 4000; ++p) {
    for (let q = 2000; q <= 4000; ++q) {
      const x = p-2000, z = q-2000;
      const slack = (4000-p)*p-z*z;
      const expected = slack < 0 ? "impossible" : !slack ? "pure" :
        p === 2000 || q === 2000 ? "uniform" :
        p <= 2500 && q <= 2500 ? "square" :
        p+q >= 5912 && p+q <= 5924 && Math.abs(p-q) <= 100 ? "band" :
        p === 3999 || q === 3999 ? "large" : p+q >= 6400 ? "sum" : "open";
      const actual = oddTest(x,z);
      assert.equal(actual,expected);
      counts.set(actual,(counts.get(actual) || 0) + 1);
    }
  }
  assert.equal(counts.size,8);
  assert.equal(counts.get("square"),250000);
  assert.equal(counts.get("band"),1307);
  assert.equal(counts.get("large"),126);
  for (const n of [-1, 2001, 1.5, NaN, Infinity, "500", null]) {
    assert.throws(() => oddTest(n,0), RangeError);
    assert.throws(() => oddTest(0,n), RangeError);
  }
  assert(element("odd-reader").hidden);
  vm.runInNewContext(fs.readFileSync(path.join(directory,"odd.js"),"utf8"),
                     {document:{getElementById:element}});
  assert(!element("odd-reader").hidden);
  const first = element("odd-x"), second = element("odd-z");
  for (const [name, status, prob] of [
    ["band", /band test/, "75.150%"], ["large", /99.975%/, "99.975%"],
    ["open", /inconclusive/, "67.500%"], ["square", /small square/, "62.500%"]
  ]) {
    element("odd-"+name).listeners.click();
    assert(first.focused);
    assert.match(element("odd-result").textContent,status);
    assert.equal(element("odd-z-prob").textContent,prob);
  }
  first.value = "2000";
  first.listeners.input();
  assert.match(element("odd-result").textContent,/Impossible/);
  assert.equal(element("odd-z-prob").textContent,"—");
  second.value = "0";
  second.listeners.input();
  assert.match(element("odd-result").textContent,/pure/);
  assert.equal(element("odd-average").textContent,"0.50000");
  console.log("Checked 4,004,001 pairs of qubit means including all closed edges and both orders.");
}
