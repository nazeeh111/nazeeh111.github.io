"use strict";

// Keep the examples local to this article, which also has other tree demos.
(() => {

// All words have position 1 at the left and in the least significant bit.
// The no cells are indexed by their two endpoints, in paper order.
const bitNumber = i => 1 << (i - 1);
const includeBits = names => Array.from(names).reduce((x,n) => x | bitNumber(+n),0);
const noCells = ["123","124","135","146","156","236","245","256","345","346"]
  .map((s,i) => [includeBits(["","4","5","6","56","36","25","26","45","34"][i]),includeBits(s)]);
const costBits = [1,2,3,4,5,6];

function compareCell(word) {
  if (!Number.isInteger(word) || word < 0 || word > 63) throw new RangeError("Use a six-bit input");
  const match = x => noCells.find(([lo,hi]) => (x & lo) === lo && (x | hi) === hi);
  const cell = match(word);
  const yes = !cell;
  const [lo,hi] = cell || match(word ^ 63);
  const visible = 63 ^ lo ^ hi;
  const path = [];
  const read = i => {
    path.push(i);
    return Boolean(word & bitNumber(i));
  };
  const a = read(1), b = read(2);
  let outcome;
  if (!a && !b) outcome = read(5) && read(6) && (read(3) || read(4));
  else if (a && b) outcome = read(5) || read(6) || (read(3) && read(4));
  else if (a) outcome = read(3) ? (read(4) || read(6)) : (read(4) && read(5));
  else outcome = read(3) ? (read(4) || read(5)) : (read(4) && read(6));
  const render = keep => costBits.map(i =>
    keep & bitNumber(i) ? Number(Boolean(word & bitNumber(i))) : "–").join("");
  const card = render(visible);
  const tree = render(path.reduce((x,i) => x | bitNumber(i),0));
  return { word:render(63), card, tree, marked:card.replaceAll("–","").length,
    asked:path.length, yes, outcome, path };
}

function averageBits(p) {
  if (!Number.isFinite(p) || p <= 0 || p >= 1) throw new RangeError("Choose a probability strictly between zero and one");
  const z = p*(1-p);
  const card = 3+3*z+6*z*z;
  return { card, tree:card+z*z, difference:z*z };
}

// The edges of the ordinary cube, generated in the same order as the
// demonstration in hidden-controls/code. A lit vertex has three live edges.
const wireEdges = [];
for (let u=0;u<8;++u) for (const step of [1,2,4]) if (!(u & step)) wireEdges.push([u,u+step]);
function checkLights(word) {
  if (!Number.isInteger(word) || word < 0 || word > 4095) throw new RangeError("Use a twelve-bit input");
  const count = Array(8).fill(0);
  let on = 0;
  wireEdges.forEach(([a,b],index) => {
    if (word & (1 << index)) { count[a]++; count[b]++; on++; }
  });
  const lit = count.map(v => v === 3);
  return {lit, lights:lit.filter(Boolean).length, on};
}

if (typeof module !== "undefined") module.exports = {compareCell,averageBits,wireEdges,checkLights};

if (typeof document !== "undefined") {
  const chart = document.getElementById("partition-comparison");
  if (chart) {
    const bits = chart.querySelectorAll("[data-which]");
    const slider = chart.querySelector("input");
    const view = (key,value) => { chart.querySelector("[data-" + key + "]").textContent = value; };
    let word = 48;
    const redrawBits = () => {
      const data = compareCell(word);
      bits.forEach((button,i) => {
        button.setAttribute("aria-pressed", String(data.word[i]==="1"));
        button.textContent = data.word[i];
      });
      for (const part of ["card","tree"]) {
        const targets = chart.querySelectorAll("[data-band='" + part + "'] > span");
        targets.forEach((cell,i) => {
          cell.textContent = data[part][i];
          cell.classList.toggle("omitted", data[part][i]==="–");
        });
      }
      view("card-count",data.marked);
      view("tree-count",data.asked);
      const sign = data.yes ? "yes" : "no";
      const gap = data.asked - data.marked;
      const comparison = gap===0 ? "They use the same number of bits here."
        : (gap>0 ? "The tree reads " : "The card fixes ") + Math.abs(gap)
          + " extra " + (Math.abs(gap)===1 ? "bit." : "bits.");
      view("cost-summary", "Both say " + sign + " on " + data.word + ". " + comparison);
      view("cost-path",data.path.join(" → "));
    };
    const redrawBias = () => {
      const p = Number(slider.value)/100;
      const a = averageBits(p);
      const fmt = x => x.toFixed(6).replace(/0+$/,"").replace(/\.$/,"");
      view("bias",slider.value+"%");
      view("cost-card",fmt(a.card));
      view("cost-tree",fmt(a.tree));
      view("gap",fmt(a.difference));
      const x = 28+294*p, y = 117-88*a.difference*16;
      const dot = chart.querySelector("circle");
      dot.setAttribute("cx",x);
      dot.setAttribute("cy",y);
      const line = chart.querySelector("[data-bar]");
      line.setAttribute("x1",x);
      line.setAttribute("x2",x);
      line.setAttribute("y1",y);
    };
    bits.forEach(b => b.addEventListener("click", () => {
      word ^= bitNumber(+b.dataset.which);
      redrawBits();
    }));
    chart.querySelector("[data-cost-start]").addEventListener("click",() => {
      word=48;
      slider.value=50;
      redrawBits();
      redrawBias();
    });
    slider.addEventListener("input",redrawBias);
    redrawBits();
    redrawBias();
    chart.querySelectorAll("[data-live-controls]").forEach(p => { p.hidden = false; });
  }

  const cube = document.getElementById("control-cube");
  if (cube) {
    const wires = cube.querySelectorAll("[data-wire]");
    const buttons = cube.querySelectorAll("button[data-switch]");
    const corners = cube.querySelectorAll("[data-corner]");
    const adjacent = 7 | 25, opposite = 7 | 3200;
    let word = adjacent;
    const update = () => {
      const data = checkLights(word);
      wires.forEach((e,i) => e.classList.toggle("conducting",Boolean(word & (1<<i))));
      buttons.forEach((b,i) => b.setAttribute("aria-pressed",String(Boolean(word & (1<<i)))));
      corners.forEach((c,i) => c.classList.toggle("bright",data.lit[i]));
      const names = data.lit.map((v,i) => v ? "ABCDEFGH"[i] : "").filter(Boolean);
      cube.querySelector("[data-cube-answer]").textContent = data.lights>=2 ? "Yes" : "No";
      cube.querySelector("[data-cube-details]").textContent = data.on + " of 12 switches on. "
        + (data.lights===0 ? "No corners lit." :
        data.lights+(data.lights===1 ? " corner lit" : " corners lit")+" ("+names.join(", ")+").");
    };
    const flip = i => { word ^= 1<<i; update(); };
    buttons.forEach((b,i) => b.addEventListener("click",() => flip(i)));
    wires.forEach((e,i) => e.addEventListener("click",() => flip(i)));
    cube.querySelector("[data-adjacent]").addEventListener("click",() => { word=adjacent; update(); });
    cube.querySelector("[data-opposite]").addEventListener("click",() => { word=opposite; update(); });
    update();
    cube.querySelector("[data-switches]").hidden = false;
  }
}

})();
