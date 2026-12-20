"use strict";

(function () {
  // The top two eigenvalues carry ten million parts in total.
  // The three orthogonal eigenvectors are those of Section 8.
  function spectralTest(k, u) {
    if (!Number.isInteger(k) || k < 5000 || k > 9500 ||
        !Number.isInteger(u) || u < 0 || u > 5) {
      throw new RangeError("Choose whole numbers in the two slider ranges.");
    }
    const s = 1000 * k;
    const t = 10000000 - s;
    const total = s + t + u;
    // Diagonal entries after rotating each eigenprojection to Q and R.
    const q = [8*s + 9*t + u, 2*s + 16*u, 8*s + 9*t + u].map(v => v / (18 * total));
    const r = [2*s + 36*t + 16*u, 26*s + 9*t + 19*u, 26*s + 9*t + 19*u]
      .map(v => v / (54 * total));
    const first = 3*s >= 7*t;
    const second = t >= 1000000*u;
    let result;
    if (first && second) {
      result = "Both conditions hold. The inequality follows for every state with these eigenvalues.";
      if (k === 7000 && (u === 0 || u === 3)) {
        result += u === 0 ? " The rank-four example has a gap of about 0.008552 bits." :
          " The rank-six example has a gap of about 0.008548 bits.";
      }
    } else if (u === 0) {
      result = "The larger share is below 70%, but Bob’s marginal has rank two. The inequality follows from the plane theorem.";
    } else if (!first && !second) {
      result = "Both conditions fail. The spectral test leaves the sign undecided.";
    } else {
      result = (first ? "The third eigenvalue is too large." : "The leading share is below 70%.") +
        " The spectral test leaves the sign undecided.";
    }
    return { s, t, u, total, q, r, first, second, result };
  }

  if (typeof module === "object" && module.exports) module.exports = { spectralTest };
  if (typeof document === "undefined") return;
  const el = id => document.getElementById(id);
  const share = el("spectrum-share");
  const tail = el("spectrum-tail");
  function show() {
    const k = Number(share.value);
    const a = spectralTest(k, Number(tail.value));
    const label = (k/100).toFixed(2) + "%";
    el("spectrum-k").value = label;
    share.setAttribute("aria-valuetext", label);
    el("spectrum-u").value = String(a.u);
    el("spectrum-q").textContent = (100*Math.max(...a.q)).toFixed(4) + "%";
    el("spectrum-r").textContent = (100*Math.max(...a.r)).toFixed(4) + "%";
    el("spectrum-result").textContent = a.result;
  }
  for (const input of [share, tail]) input.addEventListener("input", show);
  for (const [id, k, u] of [["four",7000,0],["six",7000,3],["more",7000,4]]) {
    el("spectrum-"+id).addEventListener("click", () => {
      share.value = String(k);
      tail.value = String(u);
      show();
      tail.focus();
    });
  }
  show();
  el("spectrum-reader").hidden = false;
})();
