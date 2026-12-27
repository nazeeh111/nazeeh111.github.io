"use strict";
// Numeric plots use t directly. Orders and certified counts stay as decimal strings.
function evaluate(A, B, C, t) {
  const r = Math.sqrt(C / A);
  const s = B / (2 * A);
  const norm = Math.max(C, A + B + C);
  const y = t*t;
  const R = ((A*y+B)*y+C)/norm;
  if (s > r) {
    const hi = s + Math.sqrt(s*s-r*r);
    const lo = r*r/hi;
    return {R, F: (y+lo)/(1+lo), G: (y+hi)/(1+hi), price: 1};
  }
  const shift = Math.sqrt(Math.max(0, (r-s)/2));
  const scale = 1+r+2*shift;
  return {R, F: (y-2*shift*t+r)/scale, G: (y+2*shift*t+r)/scale, price: A*scale*scale/norm};
}
function grid(A,B,C) {
  const values = Array.from({length: 401}, (_, i) => evaluate(A, B, C, i/200-1));
  const curve = fn => values.map((v,i) =>
    (i ? "L" : "M") + (30+i*.8).toFixed(2) + " " + (151-135*fn(v)).toFixed(3)).join("");
  return [curve(v => v.R), curve(v => v.F*v.G), curve(v => v.F), curve(v => v.G)];
}
if (typeof module === "object") module.exports = {evaluate, grid};
if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  const picker = get("selection");
  const point = get("signal");
  const show = get("show-factors");
  const rows = Array.from(get("filters").querySelectorAll("tbody tr"));
  const format = x => x.toLocaleString("en-US", {maximumFractionDigits: 4});
  const whole = s => BigInt(s).toLocaleString("en-US");
  function update() {
    const chosen = rows[picker.selectedIndex];
    const {a,b,c,depth,order} = chosen.dataset;
    const A = Number(a), B = Number(b), C = Number(c);
    const t = Number(point.value)/100;
    const {R, F, G, price} = evaluate(A,B,C,t);
    const [name,direct,word] = Array.from(chosen.cells, c => c.innerText || c.textContent);
    get("formula").textContent = "(A, B, C) = (" + [a,b,c].join(", ") + ")";
    get("trial-d").textContent = direct;
    get("trial-w").textContent = word;
    get("depth-d").textContent = whole(depth);
    get("depth-w").textContent = whole(order);
    get("degree").textContent = whole(4n * BigInt(order));
    get("price").textContent = format(price);
    get("proof").href = chosen.querySelector("a").href;
    get("proof").textContent = "Certificate for " + name;
    const value = (id,n) => get(id).textContent = Math.max(0,n).toFixed(4);
    value("rval",R);
    value("pval",F*G);
    get("tval").textContent = t.toFixed(2);
    const x = 190+160*t;
    get("probe").setAttribute("x1",x);
    get("probe").setAttribute("x2",x);
    for (const [id,z] of [["rt",R],["pt",F*G]]) {
      get(id).setAttribute("cx",x);
      get(id).setAttribute("cy",151-135*z);
    }
    const paths = grid(A,B,C);
    for (const [j,id] of ["target","product","fcurve","gcurve"].entries()) {
      get(id).setAttribute("d",paths[j]);
    }
    get("pair").style.display = show.checked ? "" : "none";
    get("pair-key").hidden = !show.checked;
    get("label").textContent = direct === word
      ? "The trial bounds tie. The normalized product reaches the same peak as the target."
      : "The signed sum has the smaller trial bound. The optimal factors peak at different signal values.";
  }
  if (rows.length === picker.options.length && rows.length > 0) {
    picker.addEventListener("change",update);
    point.addEventListener("input",update);
    show.addEventListener("change",update);
    update();
    get("explorer").hidden = false;
  }
}
