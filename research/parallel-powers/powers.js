"use strict";
(() => {
  const el = id => document.getElementById(id);
  const slider = el("power");
  const fixed = 3 + 2 * Math.SQRT2;
  const num = value => value.toLocaleString("en-US");
  const proof = el("proof").href;
  const a = Math.sqrt(2 + Math.SQRT2) / 2, b = Math.sqrt(2 - Math.SQRT2) / 2;

  function render() {
    const p = Number(slider.value);
    const [, xPeak, cost, trials] = cases[(p - 3) / 2];
    const peak = Math.max(cost, fixed);
    const tick = peak <= 6.3 ? 2 : peak <= 9 ? 3 : 5;
    const X = t => 32 + 392 * (t + 1) / 2;
    const Y = t => 171 - t * 141 / Math.max(peak, 3 * tick);
    const f = x => 2 ** (3 * p) *
      Math.abs(x-a)**(p+1) * Math.abs(x-b)**(p-3) *
      Math.abs(x+b)**(p+3) * Math.abs(x+a)**(p-1);
    const pt = (x, y) => X(x).toFixed(2)+","+Y(y).toFixed(2);
    el("p").textContent = p;
    el("prev").disabled = p === 3;
    el("next").disabled = p === 31;
    el("axes").innerHTML = [0, tick, 2*tick, 3*tick].map(t =>
      `<path d="M32 ${Y(t)}H424"/><text x="22" y="${Y(t)+4}" text-anchor="end">${t}</text>`
    ).join("") + [-1, -.5, 0, .5, 1].map(t =>
      `<text x="${X(t)}" y="192" text-anchor="middle">${String(t).replace("-","−")}</text>`
    ).join("");
    el("balance").setAttribute("d", "M32 "+Y(fixed)+"H424");
    const nodes = Array.from({length:1601},(_, i) => -1+i/800);
    nodes.push(xPeak, -a, -b, b, a);
    nodes.sort((x,y) => x-y);
    el("curve").setAttribute("d", "M"+nodes.map(x => pt(x,f(x))).join("L"));
    el("samples").innerHTML = [-1,-Math.SQRT1_2,0,Math.SQRT1_2,1].map(x =>
      `<circle cx="${X(x)}" cy="${Y(f(x))}" r="3.2"/>`
    ).join("");
    const peakX = X(xPeak), peakY = Y(cost);
    el("peak").innerHTML =
      `<path d="M${peakX},${peakY}l-15,-17h-20"/><circle cx="${peakX}" cy="${peakY}" r="3.7"/>`+
      `<text x="${peakX-41}" y="${peakY-12}" text-anchor="end">Peak ${cost.toFixed(3)}</text>`;
    const best = cost < fixed ? "Triangular" : "Balanced";
    el("tk").textContent = cost.toFixed(6);
    el("tr").textContent = num(trials)+" trials";
    el("verdict").textContent = best+" wins at power "+p+" by "+num(Math.abs(trials-85142057))+" trials.";
    el("counts").textContent = "Copies in the winning first factor, from the rightmost root to the leftmost, are "+
      (cost < fixed ? [1,-3,3,-1] : [1,-1,-1,1]).map(v => (p+v)/2).join(", ")+
      ". The second factor gets the rest. Each has degree "+2*p+".";
    el("chart-desc").textContent = "The triangular peak is "+cost.toFixed(6)+" near x = "+xPeak.toFixed(4)+
      ". The five original samples see only 5.038. The balanced cost is 5.828427.";
    el("proof").href = proof.replace("t4-15.", "t4-"+p+".");
  }

  slider.addEventListener("input",render);
  el("prev").addEventListener("click",() => { slider.stepDown(); render(); });
  el("next").addEventListener("click",() => { slider.stepUp(); render(); });
  render();
  el("demo").hidden = false;
})();
