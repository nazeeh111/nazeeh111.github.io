// Relative volumes of the seven certified blocks under new gains.
// All comparisons and outward rounding use integers, including the RMS.
(() => {
  "use strict";
  if (typeof BigInt !== "function") return;
  const rows = [[210086, 72084, -13380, 6320], [-100548, 44267, -90465, 86884], [54760, -90389, 152879, -21554], [-133510, 179824, 158032, 94614], [73400, -229771, -7117, -70658], [-32752, 221726, -132784, 14305], [-27702, -122854, -109340, 44360]];
  const reference = ["103945690988716088129825036627075814548786454", "2207626510906062971630256265710653382915304472", "235717103852822729234826292412637700459252288", "100000000000000000000000000000000000000000000", "2941305293778496962629428798106946429833990537", "195944839542401481626832042550556010529066644", "2889264383578394490661153391966629904899606966"].map(BigInt);
  const listed = ["1257", "1347", "1367", "1456", "1567", "2347", "3456"];
  function det(a) {
    if (a.length === 1) return a[0][0];
    return a[0].reduce((s,x,j) =>
      s + (j%2 ? -x : x)*det(a.slice(1).map(r => r.filter((v,k) => k !== j))),0n);
  }
  const blocks = [];
  for (let mask=1; mask<128; mask++) {
    const labels = rows.map((_,j) => j).filter(j => mask & (1<<j));
    if (labels.length !== 4) continue;
    const d = det(labels.map(i => rows[i].map(BigInt)));
    const base = labels.reduce((x,j) => x*reference[j], d*d);
    blocks.push({labels,base,name:labels.map(j => j+1).join("")});
  }
  const fixed = listed.map(name => blocks.findIndex(b => b.name === name));
  if (new Set(fixed).size !== 7 || fixed.some(j => j<0) ||
      blocks.length !== 35 || blocks.some(b => b.base<=0n)) return;
  function ceiling(n,d) {
    // Volumes are strictly below sqrt(35) times RMS.
    let lo = 0n, hi = 6000000n;
    const scaled = n*1000000000000n;
    while (hi-lo > 1n) {
      const mid = (lo+hi)/2n;
      if (mid*mid*d < scaled) lo = mid;
      else hi = mid;
    }
    return String(hi/1000000n)+"."+String(hi%1000000n).padStart(6,"0");
  }
  function evaluate(powers) {
    if (powers.length !== 7 || powers.some(x => !Number.isInteger(x) || Math.abs(x)>4))
      throw new Error("Gain outside the displayed range.");
    // Add four to every power. The common factor cancels in the ratios.
    const values = blocks.map(({labels,base}) => {
      const e = labels.reduce((sum,i) => sum + powers[i] + 4,0);
      return base << BigInt(2*e);
    });
    const total = values.reduce((x,y) => x+y,0n);
    const scores = fixed.map(i => 35n*values[i]);
    const winner = scores.reduce((j,x,k) => x<scores[j] ? k : j,0);
    if (scores[winner]*1000000n >= 6889n*total)
      throw new Error("Volume check failed.");
    return {winner, ratios:scores.map(x => ceiling(x,total))};
  }
  if (typeof document === "undefined") {
    if (typeof module !== "undefined") module.exports = evaluate;
    return;
  }
  const get = id => document.getElementById("gain-"+id);
  const controls = rows.map((_,i) => get("control-"+i));
  function draw() {
    try {
      const powers = controls.map(input => Number(input.value));
      const {winner,ratios} = evaluate(powers);
      for (let i=0; i<7; i++) {
        const v = powers[i];
        const display = (v<0 ? "1/"+2**(-v) : String(2**v))+"×";
        get("factor-"+i).textContent = display;
        controls[i].setAttribute("aria-valuetext",display);
        get("block-"+i).dataset.min = i===winner ? "yes" : "no";
        get("upper-"+i).textContent = "≤ "+ratios[i];
      }
      get("ratio").textContent = "≤ "+ratios[winner]+" × RMS";
      get("winner").textContent = "Sensors "+listed[winner].split("").join(", ");
      get("panel").hidden = false;
      get("fallback").hidden = true;
    } catch {
      get("panel").hidden = true;
      get("fallback").hidden = false;
    }
  }
  function set(powers) {
    controls.forEach((c,j) => { c.value = String(powers[j]); });
    draw();
  }
  controls.forEach(c => c.addEventListener("input",draw));
  get("default").addEventListener("click",() => set([0,0,0,0,0,0,0]));
  get("one").addEventListener("click",() => set([1,0,0,0,0,0,0]));
  get("four").addEventListener("click",() => set([2,0,0,2,2,2,0]));
  set([1,0,0,0,0,0,0]);
})();
