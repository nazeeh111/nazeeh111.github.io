"use strict";
(() => {
  const el = id => document.getElementById(id);
  const box = el("family");
  const proof = el("chain-proof").href;
  const rows = [
    [1, Math.E, "372/439", "chebyshev", "The two factors reach their peaks at different inputs. The minimum cost is 3 + 2√2."],
    [2, Math.sqrt(Math.E), "1", "one", "Every root needs its own marker, yet the two identical factors give the smallest possible cost."],
    [2, Math.E, "372/439", "chebyshev", "Lifting the troughs restores the original limiting fraction. The two identical factors still cost one."],
    [1, 3.3, "3/4", "three-quarters", "Compare the two squared responses with a floor. The fraction stays at three quarters while the cost changes."],
    [1, 3.45, "3/4", "three-quarters", "The troughs are higher and the direct cost falls. The limiting fraction stays at three quarters."]
  ];
  function show() {
    const [p, A, label, key, text] = rows[Number(box.value)];
    const b = Math.max(1, A / Math.exp(1/p));
    const lower = 1-1/(b*b);
    const score = p === 1 ? 1+2*(1+Math.sqrt(b+1))/b : 1;
    const y = u => (lower+(1-lower)*u*u)**p;
    const u = lower < 1e-10 ? "T₁₆(x)²" :
      "("+lower.toFixed(4)+" + "+(1-lower).toFixed(4)+" T₁₆(x)²)";
    el("formula").textContent = (p === 1 ? u : lower < 1e-10 ? "T₁₆(x)⁴" : u+"²")
      + (lower < 1e-10 ? "" : "  (rounded)");
    const points = Array.from({length:1601},(_,i)=>{
      const angle = Math.PI*i/1600;
      return (221.5-198.5*Math.cos(angle)).toFixed(3)+","+(99-87*y(Math.cos(16*angle))).toFixed(3);
    });
    el("response-line").setAttribute("d","M"+points.join("L"));
    el("fraction-value").textContent = label;
    el("direct-cost").textContent = score === 1 ? "1" : score.toFixed(6);
    el("contrast").textContent = text;
    el("response-desc").textContent = "The filter oscillates between "+y(0).toFixed(3)+" and 1 across the interval. "+text;
    el("chain-proof").href = proof.replace("chebyshev.json",key+".json");
  }
  box.addEventListener("change",show);
  show();
  el("limits").hidden=false;
})();
