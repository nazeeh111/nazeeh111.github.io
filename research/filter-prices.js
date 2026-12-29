/* Local certified data only. Both pages have a complete static example. */
(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const number = x => x.toLocaleString("en-US");
  const gaussian = !!byId("roots");
  const select = byId("case");
  const modes = Array.from(document.querySelectorAll("#settings input"));
  const rows = Array.from(byId("measurements").children);
  for (const entry of filterData.rows) {
    const [m,p] = entry.key.split("-");
    const label = gaussian ? "m = " + m + " · p = " + p : "ω = " + number(Number(m));
    select.add(new Option(label,entry.key));
  }
  select.value = gaussian ? "64-256" : "4096";

  function show() {
    const x = filterData.rows.find(row => row.key === select.value);
    const mode = modes[1].checked ? 1 : 0;
    const v = x.results[mode];
    const decades = Math.ceil(Math.log10(Math.max(...v)));
    byId("degree").textContent = number(x.b);
    byId("axis").textContent = "Equal steps multiply by ten, from 1 to " + number(10 ** decades) + ".";
    rows.forEach((line,i) => {
      const bar = line.querySelector(".bar");
      const value = line.querySelector("strong");
      line.querySelector(".track").style.setProperty("--ticks",decades);
      bar.style.width = (100 * Math.log10(v[i]) / decades) + "%";
      value.textContent = (!gaussian && i ? "≥ " : "") + number(v[i]);
    });
    if (gaussian) {
      byId("charge").textContent = mode ? "Trial count at scaled sampling error" : "Trial count at sampling error 0.01";
      byId("bias").textContent = x.bias;
      byId("outcome").textContent = "Allowing a serial term changes the best count from " +
        number(v[0]) + " for a direct product to " + number(v[4]) + " for the mixture.";
    } else {
      byId("charge").textContent = mode ? "Depth-weighted cost" : "Trial count at sampling error 0.01";
      byId("standard").textContent = number(x.b);
      byId("relaxed").textContent = number(2 * x.b);
      const wins = v.slice(1).map(a => a > v[0]);
      byId("outcome").textContent = wins.every(Boolean)
        ? "Direct has a lower cost than every allowed mixture at both caps. At the first cap the bound exceeds the direct value by a factor of at least " +
          (Math.floor(100 * v[1] / v[0]) / 100).toFixed(2) + "."
        : (wins[0] ? "Only the first cap gives a certified advantage. The second comparison is inconclusive."
                   : "Neither lower bound establishes an advantage here. A low bound does not exhibit a cheaper mixture.");
      byId("fold").textContent = number(x.upper[0]);
      byId("appendix").textContent = number(x.upper[1]);
    }
  }
  byId("settings").addEventListener("change",show);
  show();
  byId("settings").hidden = false;

  if (gaussian) {
    const move = byId("budget");
    const diagram = byId("geometry");
    function locate() {
      const plan = filterData.paths[Number(move.value) - 3];
      const selected = new Set(plan.indices);
      const bits = [];
      function add(tag, attrs) {
        const n = document.createElementNS("http://www.w3.org/2000/svg",tag);
        for (const [k,v] of Object.entries(attrs)) n.setAttribute(k,v);
        bits.push(n);
      }
      for (let i = 0; i <= 4; i++) {
        const x = 20 + i * 150;
        add("line",{x1:x,y1:14,x2:x,y2:152,class:"guide"});
      }
      const y0 = 150 - Number(plan.hi) * 132;
      add("line",{x1:20,x2:620,y1:y0,y2:y0,class:"ceiling"});
      filterData.points.forEach(([a,h],i) => {
        const x = 20 + 600 * a / Math.PI;
        const y = 150 - 132 * h;
        if (selected.has(i)) {
          add("line",{x1:x,x2:x,y1:y,y2:150,class:"drop"});
          add("rect",{x:x-5.5,y:y-5.5,width:11,height:11,class:"chosen"});
          add("rect",{x:x-4,y:146,width:8,height:8,class:"chosen"});
        } else add("circle",{cx:x,cy:y,r:3.8,class:"other"});
      });
      diagram.replaceChildren(...bits);
      byId("space").textContent = plan.lo + " to " + plan.hi;
      byId("angle-plot").setAttribute("aria-label",
        selected.size+" of 28 representatives selected. Best spacing between "+plan.lo+" and "+plan.hi+" radians.");
    }
    move.addEventListener("change",locate);
    locate();
    byId("root-control").hidden = false;
  }
})();
