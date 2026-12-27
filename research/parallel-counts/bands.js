"use strict";

const passbands = [
  [3n, 182937, 459],
  [21n, 83775, 562],
  [1001n, 73977, 631],
  [1000001n, 73781, 755],
  [1000000001n, 73781, 878],
  [1000000000000000001n, 73781, 1247],
];
const peak = 1 / Math.sqrt(3);

// Evaluate 1-R_1 in terms of distance from the maximum. For large powers
// forming R_1 first would round the narrow central lobe to height one.
function response(h, m) {
  const q = 3 * h * (2 * peak + h);
  const loss = q * q * (3 - q) / 4;
  return Math.exp(Number(m) * Math.log1p(-Math.max(0, Math.min(1, loss))));
}

function passband(index) {
  if (!Number.isInteger(index) || !passbands[index]) throw new RangeError("Unknown band");
  const [m, trials, bytes] = passbands[index];
  const a = (m-1n) / 2n;
  const half = side => {
    let lo = 0, hi = side < 0 ? peak : 1-peak;
    for (let j=0; j<84; ++j) {
      const mid = (lo+hi) / 2;
      if (response(side*mid, m) > 0.5) lo = mid;
      else hi = mid;
    }
    return (lo+hi) / 2;
  };
  const left = half(-1), right = half(1);
  return {m, trials, bytes, degree: 6n*m, a, columns: 3n*(a+1n)**2n,
          left, right, width: left+right};
}

function drawBand() {
  const byId = id => document.getElementById(id);
  const slider = byId("case");
  const zoom = byId("zoom");
  const fmt = n => n.toLocaleString("en-US");
  const short = n => n < 0.001 ? n.toExponential(3).replace("e-", "e−") : n.toPrecision(4);
  function update() {
    const row = passband(Number(slider.value));
    const {m, degree, a, left, right, width, trials, bytes, columns} = row;
    const range = zoom.checked ? Math.min(2*width, peak) : 1;
    const low = -Math.min(peak,range), high = Math.min(1-peak,range);
    const x = h => 25 + 330 * (h-low) / (high-low);
    const hs = [low, -left, 0, right, high];
    for (let j=1; j<500; ++j) hs.push(low+(high-low)*j/500);
    // Insert samples at the natural scale even in the full-axis view.
    for (let j=-100; j<=100; ++j) {
      const h = j*width/36;
      if (low < h && h < high) hs.push(h);
    }
    hs.sort((a,b) => a-b);
    byId("response").setAttribute("d", hs.map((h,i) =>
      (i ? "L" : "M")+x(h).toFixed(4)+" "+(129-115*response(h,m)).toFixed(4)).join(" "));
    byId("width").setAttribute("x1", x(-left));
    byId("width").setAttribute("x2", x(right));
    byId("center").setAttribute("cx", x(0));
    const axis = zoom.checked ? "Offset from 1/√3" : "Eigenvalue";
    byId("xmin").textContent = zoom.checked ? "−"+short(-low) : "0";
    byId("xmax").textContent = zoom.checked ? "+"+short(high) : "1";
    byId("axis").textContent = axis;
    byId("band-title").textContent = "Passband at 1/√3. Width at half maximum "+short(width)+". "+axis+".";
    byId("m").textContent = fmt(m);
    slider.setAttribute("aria-valuetext", "Power "+fmt(m));
    byId("degree").textContent = fmt(degree);
    byId("fwhm").textContent = short(width);
    byId("columns").textContent = fmt(columns);
    byId("allocation").textContent = "("+[a,a,a+1n].map(fmt).join(", ")+")";
    byId("proof-size").textContent = fmt(bytes);
    byId("direct").textContent = fmt(trials);
    byId("result").textContent = trials < 92216
      ? "The direct trial count is below the lower bound for signed words."
      : "The word bound is too low to decide which method uses fewer trials.";
    byId("proof-link").href = byId("proof-link").href.replace(/band-\d+\.json$/, "band-"+m+".json");
  }
  slider.addEventListener("input", update);
  zoom.addEventListener("change",update);
  update();
  byId("interactive").hidden = false;
}

if (typeof module !== "undefined") module.exports = {passbands, passband, response, peak};
if (typeof document !== "undefined") drawBand();
