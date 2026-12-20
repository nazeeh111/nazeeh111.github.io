"use strict";

// Equation (30) with q = 1/4. The sliders give d/q in steps of 1/300
// and e/d in steps of 1/100. All threshold tests use integer comparisons.
function purificationExample(i, j) {
  if (!Number.isInteger(i) || !Number.isInteger(j) ||
      i < 0 || i > 120 || j < 0 || j > 100) {
    throw new RangeError("Expected integers in 0..120 and 0..100");
  }
  const q = 1/4, d = i/1200, e = d*(j/100), u = 3*e/2, v = d-e;
  const a = 1-q-u/2, b = q-u/2-v, n = u/6;
  const joint = [a+v+n,b+n,n,n,n,n], bob = [1-d,v+u/3,u/3];
  const zq = [[(9*a+b)/10+n,v/10+n,n],[(a+9*b)/10+n,9*v/10+n,n]];
  const xr = [1,-1].map(s => [1,-.5,-.5].map(
    t => (.5+s*(.15+.8*Math.sqrt(a*v)*t))/3));
  const sum = row => row.reduce((x,y) => x+y,0);
  const entropy = row => -sum(row.map(x => x === 0 ? 0 : x*Math.log2(x)));
  const info = rows => entropy(rows.map(sum)) +
    entropy(rows[0].map((x,k) => x+rows[1][k])) - entropy(rows.flat());
  const total = entropy([1-q,q])+entropy(bob)-entropy(joint);
  const measured = i ? info(zq)+info(xr) : 0;
  const gap = i ? total-measured : 0;
  const bound = i ? (d-e)*Math.log2(q/d)-d*Math.log2(6) : 0;
  const limits = [[90,0],[60,5],[50,15],[30,40],[6,80]];
  const row = i ? limits.findIndex(([r,t]) => i<=r && j<=t)+1 : 0;
  return {q,d,e,joint,bob,zq,xr,measured,total,gap,bound,row};
}

if (typeof module !== "undefined") module.exports = {purificationExample};
if (typeof document !== "undefined") {
  const el = name => document.getElementById("lift-"+name);
  const size = el("size"), share = el("share");
  const percent = n => (100*n).toFixed(3).replace(/\.?0+$/,"")+"%";
  const bits = n => (Math.abs(n)<5e-10 ? 0 : n).toFixed(9).replace("-", "−");
  function show() {
    const i = Number(size.value), j = Number(share.value);
    const data = purificationExample(i,j);
    el("ratio").value = percent(i/300);
    el("fraction").value = j+"%";
    size.setAttribute("aria-valuetext",el("ratio").value);
    share.setAttribute("aria-valuetext",el("fraction").value);
    el("masses").textContent = "d = "+percent(data.d)+", e = "+percent(data.e);
    el("rank").textContent = data.e > 0 ? "6" : "2";
    for (const id of ["bound","gap","total","measured"]) el(id).textContent = bits(data[id]);
    for (const id of ["total","measured"]) {
      el(id+"-bar").style.width = (100*data[id])+"%";
    }
    let result;
    if (!i) result = "Bob’s marginal is pure. This is a product state and the gap is zero.";
    else if (data.row) result = "Row "+data.row+" of Table 1 proves a strictly positive gap.";
    else if (data.bound > 1e-12) result = "The logarithmic bound alone gives a positive gap.";
    else result = "The two displayed tests are inconclusive here. The calculated gap is positive.";
    el("status").textContent = result;
  }
  for (const slider of [size,share]) slider.addEventListener("input",show);
  for (const [index,[i,j]] of [[90,0],[60,5],[50,15],[30,40],[6,80]].entries()) {
    el("case"+(index+1)).addEventListener("click", () => {
      size.value=String(i);
      share.value=String(j);
      show();
      size.focus();
    });
  }
  show();
  el("reader").hidden = false;
}
