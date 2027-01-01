"use strict";
(() => {
  const node = id => document.getElementById(id);
  const number = n => n.toLocaleString("en-US");
  const inputBase = node("input").getAttribute("href").replace(/pair-\d+\.json$/, "");
  const price = () => {
    const n = Number(node("size").value);
    const b = Math.pow(n, 1/(n-1));
    const height = Math.pow(b, n/2);
    const paths = {full:[], f:[], g:[]};
    for (let i=0; i<=256; ++i) {
      const x = i/256;
      const z = Math.abs((1+b)*x-b);
      const f = Math.pow(z,n/2);
      const g = x*Math.pow(z,n/2-1);
      for (const [id, y] of [["f",f/height],["g",g/height],["full",f*g]]) {
        paths[id].push((i ? "L" : "M")+(32+216*x).toFixed(3)+","+(130-109*y).toFixed(3));
      }
    }
    for (const id of Object.keys(paths)) node(id).setAttribute("d",paths[id].join(" "));
    node("price").textContent = height.toFixed(4);
    node("root-n").textContent = "√"+n+" ≈ "+Math.sqrt(n).toFixed(4);
    node("ceiling").textContent = height.toFixed(2);
  };
  const experiment = () => {
    const m = Number(node("pairs").value);
    const r = window.ratioCases.find(row => row.m===m);
    if (!r) return;
    node("stats").textContent = (2*m)+" roots · Response degree "+(4*m);
    for (const name of ["alt","cuts","polish","best","mix"]) {
      node(name).textContent = number(r[name]);
      node(name+"-bar").style.width = (r[name]/3200).toFixed(6)+"%";
    }
    node("reading").textContent = "The best direct split saves "+number(r.alt-r.best)+
      " trials over alternating roots. The positive mixture saves another "+number(r.best-r.mix)+".";
    node("lower").textContent = r.lo;
    node("upper").textContent = r.hi;
    node("bias").textContent = r.bias;
    node("classes").textContent = r.classes;
    node("groups").textContent = number(r.groups);
    node("input").setAttribute("href",inputBase+"pair-"+m+".json");
    node("proof").setAttribute("href",inputBase+"pair-"+m+".proof.json");
  };
  node("size").addEventListener("change",price);
  node("pairs").addEventListener("change",experiment);
  window.addEventListener("pageshow",() => { price(); experiment(); });
  price();
  experiment();
})();
