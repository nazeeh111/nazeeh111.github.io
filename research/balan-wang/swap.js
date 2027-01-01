// Integer directions from orbits/unit. Compute all four determinants as BigInts.
(() => {
  "use strict";
  if (typeof BigInt !== "function") return;
  const arrays = {
    "random-7": [
      [179860n,-114956n,48670n,20289n,111794n,129328n,-12989n],
      [177095n,-34704n,-136415n,-3782n,-240073n,-239054n,15206n],
      [-57903n,99491n,-187834n,-93943n,54685n,-55327n,-106999n],
      [52045n,250144n,-42237n,103075n,95727n,-141510n,-29491n],
      [-19319n,74797n,88154n,-23445n,-89534n,-9932n,-9418n],
      [22113n,55300n,-32315n,48144n,-156416n,-61764n,166556n],
      [-93318n,6136n,86469n,24984n,-126292n,-37857n,69072n],
      [-108847n,112296n,-99910n,-55958n,4918n,171844n,16016n],
      [197060n,-121145n,-7171n,-97813n,-19532n,26626n,122955n],
      [25981n,-30406n,68408n,-118323n,22444n,47004n,83229n],
      [-36066n,78651n,78358n,-198653n,-91115n,458n,-33201n],
      [40068n,368928n,-65881n,55557n,-52455n,85661n,87922n],
      [-98134n,-71120n,37290n,18570n,-34546n,-287646n,204672n]
    ],
    "fourier-7": [
      [3779644730092n,5345224838248n,0n,5345224838248n,0n,5345224838248n,0n],
      [3779644730092n,4732961541498n,2484049842118n,3036433793961n,4399033801453n,644295657221n,5306252130979n],
      [3779644730092n,3036433793961n,4399033801453n,-1895442849984n,4997872044568n,-5189902319000n,1279196032932n],
      [3779644730092n,644295657221n,5306252130979n,-5189902319000n,1279196032932n,-1895442849984n,-4997872044568n],
      [3779644730092n,-1895442849984n,4997872044568n,-4000958242820n,-3544539703634n,4732961541498n,-2484049842118n],
      [3779644730092n,-4000958242820n,3544539703634n,644295657221n,-5306252130979n,3036433793961n,4399033801453n],
      [3779644730092n,-5189902319000n,1279196032932n,4732961541498n,-2484049842118n,-4000958242820n,3544539703634n],
      [3779644730092n,-5189902319000n,-1279196032932n,4732961541498n,2484049842118n,-4000958242820n,-3544539703634n],
      [3779644730092n,-4000958242820n,-3544539703634n,644295657221n,5306252130979n,3036433793961n,-4399033801453n],
      [3779644730092n,-1895442849984n,-4997872044568n,-4000958242820n,3544539703634n,4732961541498n,2484049842118n],
      [3779644730092n,644295657221n,-5306252130979n,-5189902319000n,-1279196032932n,-1895442849984n,4997872044568n],
      [3779644730092n,3036433793961n,-4399033801453n,-1895442849984n,-4997872044568n,-5189902319000n,-1279196032932n],
      [3779644730092n,4732961541498n,-2484049842118n,3036433793961n,-4399033801453n,644295657221n,-5306252130979n]
    ],
    "paley-7": [
      [3779644730092n,5345224838248n,0n,5345224838248n,0n,5345224838248n,0n],
      [3779644730092n,4732961541498n,2484049842118n,644295657221n,5306252130979n,-1895442849984n,4997872044568n],
      [3779644730092n,3036433793961n,4399033801453n,-5189902319000n,1279196032932n,-4000958242820n,-3544539703634n],
      [3779644730092n,644295657221n,5306252130979n,-1895442849984n,-4997872044568n,4732961541498n,-2484049842118n],
      [3779644730092n,-1895442849984n,4997872044568n,4732961541498n,-2484049842118n,644295657221n,5306252130979n],
      [3779644730092n,-4000958242820n,3544539703634n,3036433793961n,4399033801453n,-5189902319000n,-1279196032932n],
      [3779644730092n,-5189902319000n,1279196032932n,-4000958242820n,3544539703634n,3036433793961n,-4399033801453n],
      [3779644730092n,-5189902319000n,-1279196032932n,-4000958242820n,-3544539703634n,3036433793961n,4399033801453n],
      [3779644730092n,-4000958242820n,-3544539703634n,3036433793961n,-4399033801453n,-5189902319000n,1279196032932n],
      [3779644730092n,-1895442849984n,-4997872044568n,4732961541498n,2484049842118n,644295657221n,-5306252130979n],
      [3779644730092n,644295657221n,-5306252130979n,-1895442849984n,4997872044568n,4732961541498n,2484049842118n],
      [3779644730092n,3036433793961n,-4399033801453n,-5189902319000n,-1279196032932n,-4000958242820n,3544539703634n],
      [3779644730092n,4732961541498n,-2484049842118n,644295657221n,-5306252130979n,-1895442849984n,-4997872044568n]
    ]
  };
  const cache = new Map();
  const labels = Array.from({length: 13}, (_, k) => k);
  const size = new Uint8Array(1 << 13);
  for (let s = 1; s < size.length; s++) size[s] = size[s >> 1] + (s & 1);

  // Expand each increasing row set along its last column. Lower ranks retain
  // their signs. The empty minor equals one.
  function minors(rows) {
    const table = [1n], blocks = [];
    for (let s = 1; s < size.length; s++) {
      const k = size[s];
      if (k > 7) continue;
      let v = 0n, sign = k % 2 ? 1n : -1n;
      for (let t = s; t; t &= t - 1) {
        const bit = t & -t;
        v += sign * rows[31 - Math.clz32(bit)][k-1] * table[s ^ bit];
        sign = -sign;
      }
      if (k === 7) {
        if (!v) throw new Error("Singular block");
        blocks.push(s);
        if (v < 0n) v = -v;
      }
      table[s] = v;
    }
    if (blocks.length !== 1716) throw new Error("Incomplete set of blocks");
    return {table, blocks, winners: []};
  }

  function best(key, i) {
    if (!cache.has(key)) cache.set(key, minors(arrays[key]));
    const {table, blocks, winners} = cache.get(key);
    if (winners[i]) return winners[i];
    const a = 1 << i;
    let p = 0n, q = 1n, winner;
    for (const j of labels) {
      if (i === j) continue;
      const b = 1 << j;
      const ratios = [];
      for (const s of blocks) if ((s & a) && !(s & b)) {
        ratios.push({x: table[s ^ a ^ b], y: table[s], mask: s ^ a});
      }
      ratios.sort((u,v) => {
        const d = u.x * v.y - u.y * v.x;
        return d < 0n ? -1 : d > 0n ? 1 : u.mask - v.mask;
      });
      // The first compatible denominator is the best for a given numerator.
      // Stop when even the smallest denominator fails to improve the record.
      const low = ratios[0];
      for (let k = ratios.length - 1; k >= 0; k--) {
        const u = ratios[k];
        if (u.x * low.y * q <= u.y * low.x * p) break;
        for (const v of ratios) {
          const pp = u.x * v.y, qq = u.y * v.x;
          if (pp * q <= qq * p) break;
          if (size[u.mask & v.mask] === 3) {
            p = pp; q = qq;
            winner = {i, j, u, v, p, q};
            break;
          }
        }
      }
    }
    return (winners[i] = winner);
  }

  function lowerRoot(n,d) {
    let r = BigInt(Math.floor(Math.sqrt(Number(n)/Number(d))));
    while (r*r*d > n) r--;
    while ((r+1n)*(r+1n)*d <= n) r++;
    return r;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {arrays, best, lowerRoot};
    return;
  }

  const get = name => document.getElementById("swap-" + name);
  const design = get("design"), anchor = get("anchor"), gain = get("gain");
  const fmt = new Intl.NumberFormat("en-US", {maximumSignificantDigits: 6});
  const brief = (n,d) => "× " + fmt.format(Number(n) / Number(d));
  function draw() {
    const {i,j,u,v,p,q} = best(design.value, Number(anchor.value)-1);
    const e = Number(gain.value);
    const top = 1n << BigInt(Math.max(0,e)), bottom = 1n << BigInt(Math.max(0,-e));
    const G = e < 0 ? "1/" + bottom : String(top);
    const first = u.x * bottom, second = v.y * top;
    const old1 = u.y * top, old2 = v.x * bottom;
    if (first * second * q !== old1 * old2 * p) throw new Error("Gain did not cancel");
    const marks = [], groups = [];
    for (const [tag,mask,moved] of [["A",u.mask,i],["B",v.mask,j],["A",u.mask,j],["B",v.mask,i]]) {
      const used = [];
      for (const a of labels) {
        const cell = document.createElement("span");
        const keep = (mask & (1 << a)) !== 0;
        const chosen = a === moved;
        cell.dataset.kind = chosen ? "move" : keep ? "keep" : "blank";
        if (chosen || keep) {
          used.push(a+1);
          cell.textContent = String(a+1);
        }
        marks.push(cell);
      }
      groups.push(tag + " " + used.join(", "));
    }
    get("cells").replaceChildren(...marks);
    get("cells").setAttribute("aria-label","Before, "+groups.slice(0,2).join(". ")+
      ". After, "+groups.slice(2).join(". ")+".");
    get("trade").textContent = "Trade sensors " + (i+1) + " and " + (j+1);
    get("label").textContent = "Gain on sensor " + (i+1);
    get("multiplier").textContent = "× " + G;
    gain.setAttribute("aria-valuetext",G+" times");
    get("one").textContent = brief(first,old1);
    get("two").textContent = brief(second,old2);
    const z = 100n * p / q;
    get("ratio").textContent = "× " + (z / 100n).toLocaleString("en-US") +
      "." + String(z % 100n).padStart(2,"0") + "…";
    get("certificate").textContent = "At least one group grows by a factor of " +
      lowerRoot(p,q).toLocaleString("en-US") + " or more for every choice of positive gains.";
    get("fraction").textContent = String(p) + " / " + String(q);
    get("panel").hidden = false;
    get("fallback").hidden = true;
  }
  design.value = "random-7";
  anchor.value = "1";
  gain.value = "0";
  design.addEventListener("change", draw);
  anchor.addEventListener("change", draw);
  gain.addEventListener("input", draw);
  get("reset").addEventListener("click", () => { gain.value = "0"; draw(); });
  draw();
})();
