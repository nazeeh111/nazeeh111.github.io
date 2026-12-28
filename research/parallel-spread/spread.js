"use strict";
(() => {
  const el = id => document.getElementById(id);
  const filter = el("filter"), remove = el("remove");
  const link = el("proof").href;
  const X = t => 23+397*(t+1)/2;
  function response(x,i) {
    if (i===0) return x**32;
    if (i===2) return Math.cos(16*Math.acos(x))**2;
    let term = 1, sum = 1;
    for (let k=1;k<=8;k++) {
      term *= -16*x*x/(2*k*(2*k-1));
      sum += term;
    }
    return sum*sum;
  }

  function render() {
    const [tag, boxes, pts] = cases[Number(filter.value)];
    const n=pts.length, off=Number(remove.value);
    const xy = x => X(x).toFixed(3)+","+(97-83*response(x,Number(filter.value))).toFixed(3);
    el("curve").setAttribute("d","M"+Array.from({length:1601},(_,j) => xy(-Math.cos(Math.PI*j/1600))).join("L"));
    el("pins").innerHTML = pts.map(([a],j) =>
      j===off ? "" : `<path class="baseline" d="M${X(a)} 9V187"/><rect x="${X(a)-3}" y="188" width="6" height="6"/>`
    ).join("");
    el("witness").innerHTML = pts.map(([,l,r,x],j) => {
      const y=n===1 ? 146 : n===3 ? 120+j*26 : 117+(j%3)*26;
      return `<g class="${j===off ? "miss" : "hit"}"><path d="M${X(l)},${y}H${X(r)}M${X(l)},${y-4}v8M${X(r)},${y-4}v8"/><circle cx="${X(x)}" cy="${y}" r="2.45"/></g>`;
    }).join("");
    el("verdict").textContent = off===-1 ?
      `All ${n} ${n===1?"marker is":"markers are"} in place. The whole interval is covered.` :
      `Marker ${off+1} removed. One required interval is missed.`;
    if (n===1 && off===-1) el("verdict").textContent = "One marker covers the whole interval.";
    el("why").textContent = off===-1 ?
      `The verifier checks ${boxes} ${boxes===1?"segment":"segments"} by subdivision. Try removing ${n===1?"the":"any"} marker.` :
      `The test at x ≈ ${Number(pts[off][3].toFixed(4))} has lost its only marker. Its enclosing segment is highlighted. Restore all markers to recover the cover.`;
    el("chart-desc").textContent = filter.selectedOptions[0].textContent+
       ". The curve shows the response. "+el("verdict").textContent+" "+el("why").textContent;
    el("proof").href=link.replace("cos-16-2-4.",tag+".");
  }
  function choose() {
    const pts=cases[Number(filter.value)][2];
    remove.replaceChildren(new Option("Keep all markers","-1"));
    pts.forEach(([a],i) => remove.add(new Option(`Remove ${i+1} at ${a.toFixed(3).replace("-","−")}`,String(i))));
    remove.value="-1";
    render();
  }
  filter.addEventListener("change",choose);
  remove.addEventListener("change",render);
  choose();
  el("demo").hidden=false;
})();
