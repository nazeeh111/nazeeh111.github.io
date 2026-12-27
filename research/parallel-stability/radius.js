"use strict";

function point(m, j, r) {
  const angle = 2 * Math.PI * (j + 0.25) / m;
  const x = 1 + r * Math.cos(angle);
  const y = r * Math.sin(angle);
  return { x, y, first: j >= m/4 && j < 3*m/4 };
}

function orbit(m, r) {
  // One path for each factor. The two shapes distinguish coincident colors.
  const paths = ["", ""];
  const count = r === 0 ? 1 : m;
  const d = m > 128 ? 1 : m > 32 ? 1.4 : 2.25;
  for (let j=0; j<count; j++) {
    const {x,y,first} = point(m,j,r);
    const a = (120 + 42*(x-1)).toFixed(3);
    const b = (100 - 42*y).toFixed(3);
    if (first || r === 0) paths[0] += "M"+a+" "+b+"m-"+d+" 0l"+d+" -"+d+" "+d+" "+d+" -"+d+" "+d+"z";
    if (!first) paths[1] += "M"+a+" "+b+"m-"+d+" -"+d+"h"+(2*d)+"v"+(2*d)+"h-"+(2*d)+"z";
  }
  return paths;
}

function display() {
  const el = id => document.getElementById(id);
  const rows = [...document.querySelectorAll("#records tbody tr")];
  const order = el("order");
  const index = el("index");
  const fmt = x => x.toLocaleString("en-US");
  let m, r;
  function inspect() {
    const j = +index.value - 1;
    const p = point(m,j,r);
    const a = p.x.toFixed(4).replace("-","−");
    const b = Math.abs(p.y).toFixed(4);
    el("mark").setAttribute("cx", 120+42*(p.x-1));
    el("mark").setAttribute("cy", 100-42*p.y);
    el("num").textContent = fmt(j+1);
    el("point").textContent = "z / c = "+a+(p.y < 0 ? " − " : " + ")+b+"i";
    el("assignment").textContent = (p.first ? "First" : "Second")+
      " factor · index "+fmt(j)+" in the proof. "+
      (r === 0 ? "All roots coincide at c." : "The coordinates are rounded.");
    index.setAttribute("aria-valuetext", "Root "+fmt(j+1)+" of "+fmt(m)+
      (p.first ? ", first factor" : ", second factor"));
  }
  function render() {
    const prev = m;
    m = +order.value;
    r = +document.querySelector('input[name="radius"]:checked').value;
    const row = rows.find(t => +t.dataset.m === m && +t.dataset.radius === r);
    if (!row) throw new Error("missing certified row");
    const {price, bits} = row.dataset;
    const paths = orbit(m,r);
    el("dots").replaceChildren();
    for (const [i, path] of paths.entries()) {
      const trace = document.createElementNS("http://www.w3.org/2000/svg", "path");
      trace.setAttribute("d", path);
      trace.setAttribute("class", i ? "second" : "first");
      el("dots").appendChild(trace);
    }
    el("amplitude").textContent = price === "1" ? "1" : "≈ "+(+price).toFixed(6);
    el("direct").textContent = row.cells[2].textContent;
    el("signed").textContent = row.cells[3].textContent;
    el("word-label").textContent = m <= 16 ? "Optimized signed trials" : "Signed trial bound";
    el("evidence").href = row.querySelector("a").href;
    el("change").replaceChildren();
    if (bits) {
      const sup = document.createElement("sup");
      sup.textContent = "−"+fmt(+bits);
      el("change").append("Change from radius 0 ≤ 2",sup);
    } else {
      el("change").textContent = "Original filter at radius 0";
    }
    el("center").textContent = "Center c = "+order.selectedOptions[0].dataset.c;
    el("count").textContent = fmt(m);
    index.max = m;
    if (prev !== m) index.value = m/2;
    inspect();
  }
  for (const f of document.querySelectorAll('input[name="radius"], #order')) {
    f.addEventListener("change", render);
  }
  index.addEventListener("input", inspect);
  render();
  el("explore").hidden = false;
}

if (typeof module !== "undefined") module.exports = { point, orbit };
if (typeof document !== "undefined") display();
