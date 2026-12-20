"use strict";

// Section 9 of Complementary correlations on every qutrit plane.
// The plane moves while its two nonzero marginal eigenvalues stay fixed.
(function () {
  const dot = (a, b) => a.reduce((v, x, j) => v + x*b[j], 0);
  const T = [-0.06, 0, 0.08], X = [0.94, 0.01, -0.35], Z = [-0.02, 0, 1];
  const g = t => ((1+t)*Math.log2(1+t) + (1-t)*Math.log2(1-t))/2;
  const F = (x,z) => g(Math.hypot(x,z)) - g(x) - g(z);
  const holevo = d => [-1,1].reduce((sum,j) => {
    const a = 1 + j/4;
    const v = T.map((x,i) => x+j*d[i]/(10*a));
    return sum+a*g(Math.hypot(...v))/2;
  }, -g(0.1));
  // The rank-four joint entropy is constant under this isometry.
  const eigen = [0.13059369197753648, 0.18309208277715455,
                 0.3047646071498053, 0.38154961809550386];
  const total = 2 - g(Math.SQRT1_2/2) - g(0.1) + dot(eigen,eigen.map(Math.log2));
  function measure(projections, axis) {
    let information = -g(0.25);
    let jensen = -F(0.25,0.25);
    for (const [a,b,c] of projections) {
      const r = [2*a*c,-2*b*c,a*a+b*b-c*c];
      const p = (a*a+b*b+c*c+dot(T,r))/2;
      const x = 0.25+dot(X,r)/(20*p), z = 0.25+dot(Z,r)/(20*p);
      information += p*g(axis === "Z" ? z : x);
      jensen += p*F(x,z);
    }
    return { information, jensen };
  }

  function planeExample(step) {
    if (!Number.isInteger(step) || step<0 || step>80) {
      throw new RangeError("Choose a whole number from 0 to 80.");
    }
    const l = step/200, a = (1-l*l)/(1+l*l), b = 2*l/(1+l*l);
    const s = Math.SQRT1_2, u = 1/Math.sqrt(3);
    const q = measure([[a,0,0],[b*s,0,s],[-b*s,0,s]], "Z");
    const r = measure([[a*u,0,Math.SQRT2*u],[a*u,b*s,-s*u],[a*u,-b*s,-s*u]], "X");
    const measured = q.information+r.information;
    const lower = Math.max(holevo(Z)-q.information+r.jensen, holevo(X)-r.information+q.jensen);
    return { l, total, measured, lower, gap: total-measured };
  }

  if (typeof module === "object" && module.exports) module.exports = {planeExample};
  if (typeof document === "undefined") return;
  const el = id => document.getElementById(id);
  const slider = el("plane-turn");
  function refresh() {
    const a = planeExample(Number(slider.value));
    const val = a.l.toFixed(3);
    el("plane-l").value = val;
    slider.setAttribute("aria-valuetext",val);
    for (const key of ["total","measured","lower","gap"]) {
      el("plane-"+key).textContent = a[key].toFixed(9).replace("-","−");
    }
    el("plane-verdict").textContent = a.lower < 0 ?
      "Both simpler estimates are negative. The theorem proves a positive gap for this state." :
      "One simpler estimate already proves the inequality for this orientation.";
  }
  slider.addEventListener("input", refresh);
  for (const [name,n] of [["example",2],["aligned",0],["turning",40]]) {
    el("plane-"+name).addEventListener("click", () => {
      slider.value = String(n);
      slider.focus();
      refresh();
    });
  }
  refresh();
  el("plane-reader").hidden = false;
})();
