(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const fmt = n => n.toLocaleString("en-US");
  const {rows, copies, changes} = signedCounts;
  const control = byId("power");
  const ns = "http://www.w3.org/2000/svg";

  function shape(tag, attributes, parent, text) {
    const item = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attributes)) item.setAttribute(name, value);
    if (text != null) item.textContent = text;
    parent.appendChild(item);
    return item;
  }

  function showList(id, counts, label) {
    const parent = byId(id);
    parent.replaceChildren();
    if (label) {
      parent.classList.add(label.toLowerCase());
      const title = document.createElement("b");
      title.textContent = label;
      parent.appendChild(title);
    }
    for (const n of counts) {
      const entry = document.createElement("span");
      entry.textContent = (n < 0 ? "−" : "+") + Math.abs(n);
      if (Math.abs(n) === 3) entry.className = "strong";
      parent.appendChild(entry);
    }
  }

  function plot(p) {
    const graph = byId("bars");
    graph.replaceChildren();
    rows.forEach(([power, a, b], i) => {
      const x = 61 + 59 * i;
      const d = (b - a) / 1e6;
      const y = 96 - 25 * d;
      const selected = p === power;
      const g = shape("g", {class: (d > 0 ? "a" : "b") + (selected ? " current" : "")}, graph);
      if (selected) shape("rect", {class: "focus", x: x-25, y: 5, width: 50, height: 195, rx: 3}, g);
      shape("line", {x1:x, x2:x, y1: 96, y2:y}, g);
      if (d > 0) shape("circle", {class:"tip", cx:x, cy:y, r:5}, g);
      else shape("rect", {class:"tip", x:x-5, y:y-5, width:10, height:10}, g);
      if (selected) shape("path", {d:"M "+(x-13)+" 96 h 26", stroke:"currentColor", fill:"none"},g);
      shape("text", {class:i%2 ? "minor-tick" : "", x, y:193, "text-anchor":"middle"}, g, power);
    });
  }

  function update() {
    const p = Number(control.value);
    const [,a,b,n,m] = rows[(p-2977)/2];
    const pickA = a < b, winner = pickA ? "A" : "B";
    byId("readout").textContent = p;
    byId("prev").disabled = p === 2977;
    byId("next").disabled = p === 2993;
    byId("cost-a").textContent = (a/1e12).toFixed(9);
    byId("cost-b").textContent = (b/1e12).toFixed(9);
    byId("trials-a").textContent = fmt(n)+" trials";
    byId("trials-b").textContent = fmt(m)+" trials";
    byId("verdict").textContent = "Split "+winner+" wins at "+p+". The cost gap is "+
      (Math.abs(a-b)/1e6).toFixed(3)+" millionths, worth "+Math.abs(n-m)+" trials under the same rule.";
    const top = (9*p+1)/2;
    const r = (p + copies[Number(!pickA)][1])/2;
    byId("count").textContent = "For example, split "+winner+" puts "+fmt(r)+" copies of the second root in the first circuit and "+fmt(p-r)+" in the second. Both splits give degrees "+fmt(top)+" and "+fmt(top-1)+".";
    plot(p);
  }

  function setLoad(i) {
    const [d,cost,n,counts]=changes[i];
    byId("tight").setAttribute("aria-pressed",String(i===0));
    byId("loose").setAttribute("aria-pressed",String(i===1));
    byId("load-cost").textContent = "K = "+(cost/1e9).toFixed(6);
    byId("load-runs").textContent = fmt(n)+" trials";
    byId("change").textContent = i===0 ?
      "The two degrees differ by one. The counts alternate at every root." :
      "The two degrees differ by "+d+". This allocation saves "+fmt(changes[0][2]-n)+" trials under the same rule.";
    document.querySelector(".gauge span").style.width = (100*n/changes[0][2])+"%";
    showList("load-positions",counts);
  }

  showList("list-a",copies[0],"A");
  showList("list-b",copies[1],"B");
  byId("prev").addEventListener("click", () => {control.stepDown(); update();});
  byId("next").addEventListener("click", () => {control.stepUp(); update();});
  control.addEventListener("input",update);
  byId("tight").addEventListener("click", () => setLoad(0));
  byId("loose").addEventListener("click", () => setLoad(1));
  update();
  setLoad(0);
  byId("interactive").hidden = false;
  byId("load-control").hidden = false;
})();
