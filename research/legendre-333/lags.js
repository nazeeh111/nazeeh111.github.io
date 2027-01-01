/* Update the page only after the two independent integer checks agree. */
"use strict";
(() => {
  const byId = name => document.getElementById(name);
  const picker = byId("example");
  const signs = byId("words");
  const range = byId("lag");
  const chart = byId("chart");
  const link = byId("download");
  const signed = n => String(n).replace("-", "−");
  let stats, url;

  function showShift(s) {
    range.value = s;
    const total = stats.correlations[s];
    const desc = "Shift " + s + " gives " + signed(stats.a[s]) + " from A and " + signed(stats.b[s]) +
      " from B. Sum " + signed(total) + (total === -2 ? " passes." : " fails.");
    byId("current").textContent = desc;
    range.setAttribute("aria-valuetext", desc);
    byId("marker").setAttribute("d", "M" + (2*s-1) + " 0v128");
  }

  function step(direction) {
    const failures = stats.failed_lags;
    if (!failures.length) return;
    const value = Number(range.value);
    const s = direction > 0 ? failures.find(i => i > value) ?? failures[0] :
      failures.slice().reverse().find(i => i < value) ?? failures[failures.length-1];
    showShift(s);
  }

  const start = byId("start-b");
  const orientation = byId("reverse-b");
  let compared, alignment, backwards = false;

  function drawComparison() {
    const s = Number(start.value);
    const step = backwards ? -1 : 1;
    const d = alignment.series[Number(backwards)][s];
    const paths = [[],[]];
    for (let i=0; i<333; i++) {
      const other = (s+step*i+333)%333;
      const different = compared[0][i] !== compared[1][other];
      paths[Number(different)].push("M" + (10*(i%37)) + " " + (10*Math.floor(i/37)) + "h9v9h-9Z");
    }
    if (paths[1].length !== d) throw new Error("Position check failed.");
    byId("equal-cells").setAttribute("d",paths[0].join(""));
    byId("unequal-cells").setAttribute("d",paths[1].join(""));
    const label = "B starts at position " + s + (backwards ? " and runs backwards" : " and runs forwards");
    const counts = d + " differences, " + (333-d) + " matches";
    byId("distance-label").textContent = label;
    byId("distance-total").textContent = d + " differences";
    byId("agreement-total").textContent = (333-d) + " matches";
    byId("distance-map").setAttribute("aria-label",label + ". " + counts + ".");
    start.setAttribute("aria-valuetext",label + ". " + counts + ".");
    orientation.setAttribute("aria-pressed",String(backwards));
  }

  function jumpToDistance(d) {
    const position = alignment.series.flat().indexOf(d);
    backwards = position >= 333;
    start.value = position%333;
    drawComparison();
  }

  function compare(rows, data, accepted) {
    compared = rows;
    alignment = data;
    const {low,high,bounds,multipliers,outside} = data;
    const label = picker.value === "custom" ? "Your input" : picker.selectedOptions[0].textContent.split(" · ")[0];
    byId("distance-data").textContent = label + " gives distances from " + low + " to " + high +
        " across all 666 alignments.";
    let description;
    if (!bounds) {
      description = "The distance theorems require both sums to equal 1. Check the sums above.";
    } else {
      const sym = multipliers.map((v,i) => v.length ? (i ? "B" : "A") + " admits " + v.join(", ") : "").filter(Boolean);
      const why = sym.length ? "Among the nonidentity multipliers, " + sym.join(" and ") + "." :
        "Neither word has a nonidentity multiplier.";
      const interval = bounds.join(" through ");
      description = why + (outside ? " An alignment lies outside the required range of " + interval +
        ", ruling this pair out." : " Every distance is within " + interval + ". " +
        (accepted ? "The full shift test also passes." : "The pair still fails the full shift test."));
    }
    byId("distance-test").textContent = description;
    byId("comparison").hidden = false;
    jumpToDistance(low);
  }

  start.addEventListener("input",drawComparison);
  orientation.addEventListener("click",() => { backwards = !backwards; drawComparison(); });
  byId("closest").addEventListener("click",() => jumpToDistance(alignment.low));
  byId("farthest").addEventListener("click",() => jumpToDistance(alignment.high));

  let mirrors, normalized;
  const mirrorRule = [0,0];
  const center = [byId("mirror-c0"), byId("mirror-c1")];
  function drawMirrors() {
    let total = 0;
    for (const [i,row] of compared.entries()) {
      const c = Number(center[i].value), r = mirrorRule[i];
      const paths = ["",""];
      let first = "", failures = 0;
      for (let d=1; d<=166; d++) {
        const left = (333+c-d)%333, right = (c+d)%333;
        const fails = Number(row[left] !== row[right]) !== r;
        const x = (d-1)%83*10, y = d<=83 ? 0 : 10;
        if (fails) {
          failures++;
          paths[1] += "M"+(x+1)+" "+(y+1)+"h8v8h-8Z";
          if (!first) first = "At distance " + d + ", positions " + left + " and " + right +
            " have signs " + signed(row[left]) + " and " + signed(row[right]) + ".";
        } else {
          paths[0] += "M"+(x+5)+" "+(y+5)+"h.1";
        }
      }
      if (failures !== mirrors[i].counts[c][r]) throw Error("Mirror counts disagree.");
      total += failures;
      byId("mirror-label"+i).textContent = "Center of " + (i ? "B" : "A") + " at position " + c;
      byId("mirror-count"+i).textContent = failures + " of 166 fail";
      byId("mirror-pass"+i).setAttribute("d",paths[0]);
      byId("mirror-fail"+i).setAttribute("d",paths[1]);
      byId("mirror-pair"+i).textContent = first ? "First failure. " + first : "Every comparison passes.";
      byId("mirror-equal"+i).setAttribute("aria-pressed",String(r===0));
      byId("mirror-opposite"+i).setAttribute("aria-pressed",String(r===1));
    }
    const best = mirrors[0].minimum + mirrors[1].minimum;
    byId("mirror-status").textContent = total + " of 332 comparisons fail here. " +
      "The minimum over all centers and rules is " + best + ". " +
      (!normalized ? "The theorem requires both sums to be one." :
       best<5 ? "This excludes the pair." : "The bound holds. See the shift test for the verdict.");
  }
  function bestMirrors() {
    mirrors.forEach(({centers,rule},i) => {
      mirrorRule[i] = rule;
      center[i].value = centers[rule];
    });
    drawMirrors();
  }
  center.forEach((input,i) => {
    input.addEventListener("input",drawMirrors);
    byId("mirror-best"+i).addEventListener("click",() => {
      input.value = mirrors[i].centers[mirrorRule[i]];
      drawMirrors();
    });
    for (const [r,key] of ["equal","opposite"].entries()) {
      byId("mirror-"+key+i).addEventListener("click",() => {
        mirrorRule[i] = r;
        drawMirrors();
      });
    }
  });
  byId("mirror-reset").addEventListener("click",bestMirrors);

  const multiplier = byId("triple-factor");
  const offsets = [byId("triple-a"),byId("triple-b")];
  let demo = 0;
  function setOffsets() {
    const h=Number(multiplier.value);
    for (const node of offsets) {
      node.value = 0;
      node.step = h===1 || h===112 ? 111 : 3;
      node.max = 333-Number(node.step);
    }
  }
  function drawTriples() {
    const h=Number(multiplier.value);
    const shifts = offsets.map(t=>Number(t.value));
    const rows = demo ? Legendre333.example("id3-axes").map(r=>r.slice()) : compared;
    if (demo===2) [rows[0][1],rows[0][2]]=[rows[0][2],rows[0][1]];
    const check = demo ? Legendre333.check(rows) : stats;
    const data = Legendre333.triples(rows,h,shifts);
    const both = data[0].changes + data[1].changes;
    const valid = check.sums.every(x=>x===1);
    let excluded = both>0 && both<8;
    for (const [w,{cycles,mixed,changes,fixed}] of data.entries()) {
      const name = w ? "B" : "A";
      const scores = w ? check.b : check.a;
      const invariant = scores.every((v,i)=>scores[i*h%333]===v);
      if(invariant && changes>0 && changes<18) excluded=true;
      let dots="", boxes="";
      for(const [i,cycle] of cycles.entries()) {
        const x=i%37*10, y=Math.floor(i/37)*10;
        if(cycle.different) boxes+="M"+(x+1)+" "+(y+1)+"h8v8h-8Z";
        else dots+="M"+(x+5)+" "+(y+5)+"h.1";
      }
      byId("triple-dots"+w).setAttribute("d",dots);
      byId("triple-boxes"+w).setAttribute("d",boxes);
      byId("triple-label"+w).textContent = name+" · add "+shifts[w];
      byId("triple-count"+w).textContent = mixed+" of "+cycles.length+" mixed";
      const first=cycles.find(c=>c.different) || cycles[0];
      const indices = first ? first.indices : [];
      const label = first ? indices.join(" → ")+" → "+indices[0]+" reads "+
        indices.map(k=>rows[w][k]===1?"+":"−").join(" ")+"." : "Every position stays fixed.";
      byId("triple-example"+w).textContent = label+" "+fixed+" fixed positions. "+
        (invariant ? "The lag totals for "+name+" are invariant, so the nine-cycle bound applies." :
                     "The lag totals for "+name+" change under multiplication by "+h+".");
    }
    const verdict = !valid ? "The theorem requires both sums to be one." :
      excluded ? "This rules out a solution." :
      both===0 ? "This comparison preserves every sign." : "The cycle bounds pass for these maps.";
    byId("triple-source").textContent = demo===0 ? byId("mirror-source").textContent :
      demo===1 ? "Example 3" : "Example 3 with signs 1 and 2 of A exchanged";
    byId("triple-status").textContent = (both/2)+(both===2?" mixed cycle":" mixed cycles")+" across both circles. "+
      both+" sign changes. "+verdict+" The full test finds "+check.failed_lags.length+" failed shifts.";
    for(const [i,key] of ["input","original","swap"].entries())
      byId("triple-"+key).setAttribute("aria-pressed",String(demo===i));
  }
  function useTriples(i) {
    demo=i;
    multiplier.value="10";
    setOffsets();
    drawTriples();
  }
  for (const [i,key] of ["input","original","swap"].entries())
    byId("triple-"+key).addEventListener("click",()=>useTriples(i));
  for (const control of offsets) control.addEventListener("input",drawTriples);
  multiplier.addEventListener("change",()=>{ setOffsets(); drawTriples(); });

  function display(rows) {
    const result = Legendre333.check(rows);
    stats = result;
    result.distances = Legendre333.align(rows);
    compare(rows,result.distances,result.accepted);
    mirrors = Legendre333.reflections(rows);
    normalized = result.sums.every(x => x === 1);
    byId("mirror-source").textContent = picker.value === "custom" ? "Your signs" :
      picker.selectedOptions[0].textContent.split(" · ")[0];
    bestMirrors();
    byId("mirror-demo").hidden = false;
    useTriples(0);
    byId("cycles-demo").hidden = false;
    const {accepted, sums, correlations, failed_lags: failed} = result;
    const prefix = accepted ? "All conditions pass." : "This pair fails.";
    byId("verdict").textContent = prefix + " The sums are " + sums.map(signed).join(" and ") +
      ". " + (332-failed.length) + " of 332 shifts pass.";
    const table = document.createDocumentFragment();
    const peak = Math.max(1, ...correlations.slice(1).map(v => Math.abs(v+2)));
    const bars = [];
    for (let s = 1; s < 333; s++) {
      const v = correlations[s];
      const row = document.createElement("tr");
      for (const [i, t] of [s, stats.a[s], stats.b[s], v, v === -2 ? "Pass" : "Fail"].entries()) {
        const cell = document.createElement(i ? "td" : "th");
        if (!i) cell.scope = "row";
        cell.textContent = signed(t);
        row.append(cell);
      }
      table.append(row);
      if (v !== -2) bars.push("M" + (2*s-1) + " 64v" + (-60*(v+2)/peak).toFixed(3));
    }
    byId("rows").replaceChildren(table);
    byId("rows").closest(".scroll").scrollTop = 0;
    byId("bars").setAttribute("d", bars.join(" "));
    byId("previous").disabled = byId("next").disabled = !failed.length;
    showShift(failed[0] || 1);
    const lengths = stats.projections.filter(x => x.pass).map(x => x.length);
    byId("counts").textContent = (lengths.length ? "The compression equations pass at lengths " +
      lengths.join(", ") + "." : "All five compression tests fail.") + " Of the 116 nonzero shifts divisible by 3 or 37, " +
      (116-stats.axesFailed.length) + " pass.";
    byId("gap").textContent = stats.ready ?
      "The 70-check criterion applies. " + stats.remainingFailed.length + " of those 70 shifts fail." :
      "The 70-check criterion needs both sums, the compression equations and those 116 shifts to pass.";
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob([JSON.stringify({signs: rows, ...result}, null, 2) + "\n"],
      {type: "application/json"}));
    link.href = url;
    byId("error").textContent = "";
    byId("report").hidden = false;
  }

  function startEdit() {
    picker.value = "custom";
    byId("report").hidden = true;
    byId("comparison").hidden = true;
    byId("mirror-demo").hidden = true;
    byId("cycles-demo").hidden = true;
    byId("error").textContent = "";
  }

  function choose() {
    if (picker.value === "custom") {
      startEdit();
      byId("edit").open = true;
      signs.focus();
      signs.select();
      return;
    }
    const rows = Legendre333.example(picker.value);
    signs.value = JSON.stringify(rows);
    display(rows);
  }

  picker.addEventListener("change", choose);
  signs.addEventListener("input", startEdit);
  byId("input").addEventListener("submit", event => {
    event.preventDefault();
    try {
      display(Legendre333.read(signs.value));
    } catch (e) {
      byId("report").hidden = true;
      byId("mirror-demo").hidden = true;
      byId("cycles-demo").hidden = true;
      byId("comparison").hidden = true;
      byId("error").textContent = e.message;
    }
  });
  range.addEventListener("input", () => showShift(Number(range.value)));
  chart.addEventListener("click", e => {
    const box = chart.getBoundingClientRect();
    const s = Math.floor((e.clientX-box.left)*332/box.width) + 1;
    showShift(Math.min(332, Math.max(1, s)));
  });
  byId("previous").addEventListener("click", () => step(-1));
  byId("next").addEventListener("click", () => step(1));
  choose();
  byId("lab").hidden = false;

  const initial = Legendre333.cycle();
  const reference = Legendre333.check(initial.rows);
  let active;
  const groups = initial.columns.map((column,j) => {
    const group = document.createElement("div");
    group.className = "cycle";
    group.setAttribute("role","group");
    group.setAttribute("aria-label","Column " + column);
    const title = document.createElement("div");
    title.textContent = "j = " + column;
    title.className = "cycle-label";
    group.append(title);
    const buttons = initial.indices[j].map((index,k) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label","Put the plus sign at position " + index);
      const sign = document.createElement("span");
      const number = document.createElement("small");
      number.textContent = index;
      button.append(sign,number);
      button.addEventListener("click", () => {
        const next = [...active.positions];
        next[j] = k;
        updateCycle(next);
      });
      group.append(button);
      return button;
    });
    const sum = document.createElement("div");
    sum.className = "cycle-label";
    group.append(sum);
    byId("cycle-columns").append(group);
    return {buttons,sum};
  });

  function updateCycle(positions) {
    active = Legendre333.cycle(positions);
    for (const [j,group] of groups.entries()) {
      for (const [k,button] of group.buttons.entries()) {
        const plus = active.positions[j] === k;
        button.firstChild.textContent = plus ? "+" : "−";
        button.setAttribute("aria-pressed",String(plus));
      }
      group.sum.textContent = "Sum " + signed(active.sums[j]);
    }
    const trial = Legendre333.check(active.rows);
    const changed = trial.correlations.filter((v,s) => v !== reference.correlations[s]).length;
    const label = !active.regular ? "Irregular motion" : active.step ? "Regular rotation" : "Stationary";
    byId("motion").textContent = label + ". The plus signs are in places " +
      active.positions.map(k => k+1).join(", ") + " from the top.";
    byId("changed").textContent = (changed === 0 ? "Original signs. Try position 297." :
      changed + " shift totals differ from Table 4.") +
      " All 111 triple sums stay fixed. Shift 9 gives " + signed(trial.correlations[9]) +
      ". " + trial.failed_lags.length + " of 332 shifts fail.";
    byId("restore").disabled = changed === 0;
  }

  byId("restore").addEventListener("click", () => updateCycle(initial.positions));
  byId("inspect").addEventListener("click", () => {
    picker.value = active.positions.every((k,i) => k === initial.positions[i]) ? "triples" : "custom";
    signs.value = JSON.stringify(active.rows);
    display(active.rows);
    showShift(9);
    range.focus({preventScroll:true});
    byId("report").scrollIntoView({block:"start"});
  });
  updateCycle(initial.positions);
  byId("triple-demo").hidden = false;


  // A separate synthetic example. It never changes the sign checker.
  const placementButtons = [...document.querySelectorAll("[data-eight]")];
  function drawEight(k) {
    const {marks, triple, first, second, residue} = Legendre333.eight(k);
    const surface = byId("eight-grid");
    const svg = (tag, attrs, value = "") => {
      const elem = document.createElementNS("http://www.w3.org/2000/svg",tag);
      for (const [key,val] of Object.entries(attrs)) elem.setAttribute(key,val);
      elem.textContent = value;
      return elem;
    };
    const layers = [svg("rect",{x:18,y:0,width:15,height:135,class:"moving"})];
    let faint = "", plus = "", minus = "";
    marks.forEach((v,i) => {
      const x = 25.5+15*(i%37), y = 7.5+15*(i%9);
      if (!v) faint += "M"+x+" "+y+"h.1";
      else if (v === 1) plus += "M"+(x-5)+" "+y+"h10M"+x+" "+(y-5)+"v10";
      else minus += "M"+(x-5)+" "+y+"h10";
    });
    layers.push(svg("path",{d:faint,class:"agreement"}),
                svg("path",{d:plus,class:"plus"}),
                svg("path",{d:minus,class:"minus"}));
    for (let r=0;r<9;r++) layers.push(svg("text",{x:6,y:12+15*r},r));
    for (const j of [0,6,12,18,24,30,36])
      layers.push(svg("text",{x:25.5+15*j,y:154},j));
    surface.replaceChildren(...layers);
    placementButtons.forEach(button=>button.setAttribute("aria-pressed",String(+button.dataset.eight===k)));
    byId("eight-sites").textContent = "Plus signs at "+[...triple,1].sort((a,b)=>a-b).join(", ")+
      ". Minus signs at 128, 129, 130, 131.";
    byId("eight-value").textContent = "Shift 297 gives "+signed(second)+". Shift 1 gives "+signed(first)+
      ". The difference leaves remainder "+residue+" modulo 3.";
  }
  placementButtons.forEach(button=>button.addEventListener("click",()=>drawEight(+button.dataset.eight)));
  drawEight(0);
  byId("eight-demo").hidden = false;

  const trialButtons = [...document.querySelectorAll("[data-skew]")];
  let selectedTrial = 0;
  function showTrial(i) {
    const {u,mask,changes,neighbors,lag} = Legendre333.skewTrial(i);
    selectedTrial = i;
    trialButtons.forEach(button => button.setAttribute("aria-pressed",String(+button.dataset.skew===i)));
    for (const [w,map] of [...document.querySelectorAll(".skew-maps svg")].entries()) {
      const paths = ["",""];
      mask[w].forEach((bit,j) => {
        const x = 10*(j%37), y = 10*Math.floor(j/37);
        paths[bit] += bit ? "M"+(x+1)+" "+(y+1)+"h8v8h-8Z" :
          "M"+(x+4)+" "+(y+4)+"h2v2h-2Z";
      });
      map.querySelector(".same").setAttribute("d",paths[0]);
      map.querySelector(".changed").setAttribute("d",paths[1]);
      byId(w ? "skew-b" : "skew-a").textContent = (w ? "B" : "A") + " · " + changes[w] + " signs change";
    }
    byId("skew-verdict").textContent = "Step " + u + " changes " + (changes[0]+changes[1]) +
      " signs in total. Now compare neighbors. A changes " + neighbors[0] + " times and B changes " +
      neighbors[1] + " times. That gives " + (neighbors[0]+neighbors[1]) +
      " mismatches at shift 1. The target is 334. The sum is " + signed(lag) + ", so this pair fails.";
  }
  trialButtons.forEach(button => button.addEventListener("click", () => showTrial(+button.dataset.skew)));
  byId("skew-inspect").addEventListener("click", () => {
    picker.value = "trial" + selectedTrial;
    choose();
    showShift(1);
    range.focus({preventScroll:true});
    byId("report").scrollIntoView({block:"start"});
  });
  showTrial(0);
  byId("skew-demo").hidden = false;

})();
