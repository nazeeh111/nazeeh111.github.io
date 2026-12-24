"use strict";

// Sorted zeros of T4. Choosing the partner of the leftmost zero lists
// all unordered two-by-two allocations without duplicates.
const positive = [Math.cos(Math.PI / 8), Math.cos(3 * Math.PI / 8)];
const roots = [-positive[0], -positive[1], positive[1], positive[0]];
const describe = [
  "Both negative roots go to A. Its peak is at 1. B peaks at −1.",
  "The roots alternate along the interval. The two largest values still occur at opposite ends.",
  "Each pair is symmetric about zero. A peaks at zero. B peaks at both ends, and each polynomial needs only two queries."
];

// Width, compiled direct depth, direct trials, selected basis depth,
// basis trials. These integers are reproduced from the certified CSV.
const moments = {
  2: [6, 9986, 11, 11254],
  4: [3, 10810, 6, 12979],
  6: [2, 104871, 4, 27143],
  8: [2, 10854536640, 2, 196536]
};

function split(i) {
  if (!Number.isInteger(i) || i < 0 || i > 2) throw new RangeError("Unknown pairing");
  const assigned = [0, i + 1];
  function pair([first, second]) {
    const a = roots[first];
    const b = roots[second];
    const at = x => Math.abs((x - a) * (x - b));
    // The quadratic has its only stationary point between its roots.
    const max = Math.max(at(-1), at(1), at((a + b) / 2));
    return { at, max };
  }
  const f = pair(assigned);
  const g = pair([1, 2, 3].filter(n => !assigned.includes(n)));
  const cost = 8 * f.max * g.max;
  return { f, g, cost, assigned, depth: i === 2 ? 2 : 4 };
}

function moment(k) {
  if (!Number.isInteger(k) || !Object.hasOwn(moments, k)) throw new RangeError("Unknown width");
  const [directDepth, directRuns, basisDepth, basisRuns] = moments[k];
  return { directDepth, directRuns, basisDepth, basisRuns, copies: directRuns * k };
}

function display() {
  const get = id => document.getElementById(id);
  const fmt = n => n.toLocaleString("en-US");
  const X = x => 315 + 279 * x;
  function graph(f) {
    const xx = roots.concat(Array.from({ length: 321 }, (_, i) => i / 160 - 1));
    return xx.sort((a, b) => a - b).map((x, i) =>
      (i ? "L" : "M") + X(x).toFixed(2) + " " + (224 - 198 * f.at(x) / f.max).toFixed(2)).join(" ");
  }
  function pairing() {
    const i = Number(document.querySelector("input[name=split]:checked").value);
    const { f, g, cost, assigned, depth } = split(i);
    get("curve-a").setAttribute("d", graph(f));
    get("curve-b").setAttribute("d", graph(g));
    get("locations").replaceChildren(...roots.map((root, index) => {
      const first = assigned.includes(index);
      const mark = document.createElementNS("http://www.w3.org/2000/svg", first ? "circle" : "rect");
      const attrs = first ? { cx: X(root), cy: 224, r: 7 } :
        { x: X(root) - 6.5, y: 217.5, width: 13, height: 13 };
      for (const [k, v] of Object.entries(attrs)) mark.setAttribute(k, v);
      mark.setAttribute("class", first ? "first" : "second");
      return mark;
    }));
    get("factor").textContent = cost.toFixed(4);
    get("multiplier").textContent = "≈ " + fmt(Math.round(cost ** 4));
    get("split-depth").textContent = String(depth);
    get("explanation").textContent = describe[i];
    get("plot-desc").textContent = describe[i] + " From left to right the roots go to " +
      roots.map((_, j) => assigned.includes(j) ? "A" : "B").join(", ") + ".";
  }
  function width() {
    const k = Number(document.querySelector("input[name=width]:checked").value);
    const r = moment(k);
    get("direct-depth").textContent = String(r.directDepth);
    get("direct-runs").textContent = fmt(r.directRuns);
    get("basis-depth").textContent = String(r.basisDepth);
    get("basis-runs").textContent = fmt(r.basisRuns);
    const relative = r.directRuns / r.basisRuns;
    get("comparison").textContent = "Direct uses " + fmt(r.copies) + " supplied copies. " +
      (relative < 1 ?
        "Its run bound is " + ((1 - relative) * 100).toFixed(1) + "% below the signed bound." :
        "Its run bound is " + fmt(Number(relative.toPrecision(4))) + " times the signed bound.");
  }
  for (const [name, update] of [["root-panel", pairing], ["moment-panel", width]]) {
    update();
    get(name).addEventListener("change", update);
    get(name).hidden = false;
  }
  window.addEventListener("pageshow", () => { pairing(); width(); });
}

if (typeof module !== "undefined" && module.exports) module.exports = { split, moment, roots };
else display();
