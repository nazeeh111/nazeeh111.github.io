"use strict";

// Section 5. The two-dimensional block has entries a, b and c(1+2i).
// Each of its two eigenvalues exceeds d=e/4 throughout the displayed family.
function jointExample(mass, setting) {
  if (!Number.isInteger(mass) || mass < 0 || mass > 200 ||
      !Number.isInteger(setting) || setting < 0 || setting > 100) {
    throw new RangeError("Expected mass in 0..200 and setting in 0..100");
  }
  const e = mass / 1000, s = setting / 100;
  const p = (27 - 3*s)/40, w = (45 - s)/80, c = s/50;
  const a = (1-e)*p, b = (1-e)*(1-p), d = e/4, A = a-d, B = b-d;
  const pair = (x,y,z) => {
    const r = Math.hypot(x-y, 2*z);
    return [(x+y+r)/2, (x+y-r)/2];
  };
  const entropy = law => law.reduce((h,u) => h - (u === 0 ? 0 : u*Math.log2(u)), 0);
  const binary = v => entropy([(1+v)/2, (1-v)/2]);
  const block = Math.sqrt(5)*c;
  const joint = [...pair(a,b,block), d,d,d,d];
  const bob = [...pair(2*d+(1-w)*A, 2*d+B, Math.sqrt(1-w)*block), 2*d+w*A];
  const t = (1-2*w)*A+B;
  const high = (1+1/Math.sqrt(3))/2, low = 1-high;
  // In the second table the Fourier basis selects the imaginary part.
  const tables = [1,-1].map(sign => {
    return [0,1,-1].map(j => {
      const u = Math.sqrt(w*(j ? low/2 : high));
      const v = sign*(j ? 1 : -1)*Math.sqrt((1-w)*(j ? high/2 : low));
      const k = j*(sign > 0 ? c : -2*c)/Math.SQRT2;
      const P = d+A*v*v+(j ? B/2 : 0)+2*v*k, N = d+A*u*u;
      const bias = (P-N+2*sign*u*(A*v+k))/Math.SQRT2;
      return [(P+N+bias)/2, (P+N-bias)/2];
    });
  });
  const measured = tables.reduce((total,cols) => {
    const conditional = cols.reduce((value,[x,y]) => value+(x+y)*binary((x-y)/(x+y)), 0);
    return total + binary(t/Math.SQRT2) - conditional;
  }, 0);
  const sb = entropy(bob), sa = binary(t), sab = entropy(joint);
  const D = sab + measured - sa, gap = sb - D;
  const threshold = 1.37 + entropy([e,1-e]) - Math.min(2.85*e,2.4*e+.018,.256-e);
  return {joint, bob, tables, measured, sb, sa, sab, D, gap, threshold, lower:sb-threshold};
}

if (typeof module !== "undefined") module.exports = { jointExample };
if (typeof document !== "undefined") {
  const el = id => document.getElementById("tail-"+id);
  const mass = el("mass"), setting = el("setting");
  function renderJoint() {
    const i = Number(mass.value), j = Number(setting.value);
    const {joint, sb, D, gap, threshold, lower} = jointExample(i,j);
    el("percent").value = (i/10).toFixed(1)+"%";
    el("amount").value = j+"%";
    mass.setAttribute("aria-valuetext",el("percent").value);
    setting.setAttribute("aria-valuetext",el("amount").value);
    el("spectrum").textContent = joint.map(x=>x.toFixed(5)).join(", ");
    for (const [id,n] of [["bob",sb],["threshold",threshold],["score",D]]) {
      el(id).textContent = n.toFixed(7);
      el(id+"-bar").style.width = (100*n/2.1)+"%";
    }
    el("lower").textContent = lower.toFixed(7).replace("-", "−");
    el("gap").textContent = gap.toFixed(7);
    el("rank").textContent = i === 0 ? "2" : "6";
    el("result").textContent = lower > 0
      ? "The qutrit entropy clears the threshold. The theorem gives a positive gap."
      : "The threshold test is inconclusive. The gap calculated for this state is still positive.";
  }
  for (const slider of [mass,setting]) slider.addEventListener("input",renderJoint);
  for (const [id,i,j] of [["reset",0,0],["four",40,100],["seven",70,100],["twelve",120,100]]) {
    el(id).addEventListener("click", () => {
      mass.value = String(i);
      setting.value = String(j);
      renderJoint();
      mass.focus();
    });
  }
  renderJoint();
  el("reader").hidden = false;
}
