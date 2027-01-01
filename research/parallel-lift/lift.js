"use strict";
(() => {
  const node = name => document.getElementById(name);
  const integer = n => n.toLocaleString("en-US");
  const source = node("case").getAttribute("href").replace(/heat-1023-28\.json$/, "");
  function render() {
    const degree = Number(node("degree").value);
    const drift = Number(node("spread").value);
    const item = window.heatCases.find(r => r.m === degree && r.drift === drift);
    if (!item) throw new Error("Unknown paired filter");
    node("stats").textContent = integer(2*degree)+" roots · Degree "+integer(4*degree)+" response";
    for (const [key, v] of [["cyclic", item.na], ["optimal", item.nb], ["mixed", item.nc]]) {
      node(key).textContent = integer(v);
      node(key+"-bar").style.width = (v/2200).toFixed(6)+"%";
    }
    node("reading").textContent = "The optimal split saves "+integer(item.na-item.nb)+
      " trials over alternating roots. The positive mixture saves another "+integer(item.nb-item.nc)+".";
    node("tau").textContent = item.time;
    node("bias").textContent = item.error;
    node("lower").textContent = item.lo;
    node("upper").textContent = item.hi;
    node("allocation").textContent = "All balanced splits of "+integer(2*degree)+" roots";
    const filename = source+"heat-"+degree+"-"+drift;
    node("case").setAttribute("href", filename+".json");
    node("witness").setAttribute("href", filename+".proof.json");
  }
  for (const id of ["degree","spread"]) node(id).addEventListener("change", render);
  window.addEventListener("pageshow", render);
  render();
})();
