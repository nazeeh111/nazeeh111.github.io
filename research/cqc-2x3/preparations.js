"use strict";

// Diagonalize the joint state on Bob's two-dimensional label support.
// In the basis |0>, (|1>+|2>)/sqrt(2), the two label rays have
// coordinates (1,0) and (1,sqrt(2))/sqrt(3). No sampling is used
// for the displayed gap. Only the background contours are interpolated.
const preparationModel = (() => {
  function entropy(p) {
    return p.reduce((sum, x) => x > 0 ? sum - x * Math.log2(x) : sum, 0);
  }

  function binary(r) {
    return entropy([(1 + r) / 2, (1 - r) / 2]);
  }

  function information(cells) {
    const n = cells.reduce((a, b) => a + b);
    const p = cells.map(v => v / n);
    return entropy([p[0]+p[1]+p[2], p[3]+p[4]+p[5]]) +
      entropy([p[0]+p[3], p[1]+p[4], p[2]+p[5]]) - entropy(p);
  }

  const q = information([124, 19, 19, 36, 21, 21]);
  const r = information([42, 18, 18, 58, 7, 7]);
  const bob = binary(1 / Math.sqrt(3));

  // The symmetric real representation of a Hermitian matrix has two
  // copies of each eigenvalue. Use orthogonal Jacobi rotations.
  function jointEntropy(y, z, rank) {
    const m = new Float64Array(64);
    for (let i = 0; i < 4; ++i) for (let j = 0; j < 4; ++j) {
      const a = i % 2, b = j % 2;
      const first = i < 2 && j < 2 ? 1 : 0;
      const second = (i < 2 ? 1 : Math.SQRT2) * (j < 2 ? 1 : Math.SQRT2) / 3;
      const real = (first * (a === b ? 1 + (1-2*a)*.75 : .44) +
        second * (a === b ? 1 - (1-2*a)*.05 : -.36)) / 4;
      const imag = (a - b) * (first * y + second * z) / 4;
      m[i*8+j] = m[(i+4)*8+j+4] = real;
      m[i*8+j+4] = -imag;
      m[(i+4)*8+j] = imag;
    }
    for (let sweep = 0; sweep < 24; ++sweep) {
      let done = true;
      for (let i = 0; i < 8; ++i) for (let j = i+1; j < 8; ++j) {
        const x = m[i*8+j];
        if (Math.abs(x) < 3e-16) continue;
        done = false;
        const u = (m[9*j] - m[9*i]) / (2*x);
        const t = (u < 0 ? -1 : 1) / (Math.abs(u) + Math.sqrt(1+u*u));
        const c = 1 / Math.sqrt(1+t*t), s = t*c;
        m[9*i] -= t*x;
        m[9*j] += t*x;
        m[i*8+j] = m[j*8+i] = 0;
        for (let k = 0; k < 8; ++k) {
          if (k === i || k === j) continue;
          const v = m[8*k+i], w = m[8*k+j];
          m[8*k+i] = m[8*i+k] = c*v-s*w;
          m[8*k+j] = m[8*j+k] = s*v+c*w;
        }
      }
      if (done) {
        const spectrum = Array.from({length: 8}, (_, i) => m[9*i]).sort((a, b) => b-a);
        if (spectrum[7] < -1e-12 || Math.abs(spectrum.reduce((a,b) => a+b) - 2) > 1e-12)
          throw new Error("Unexpected density spectrum");
        // The two rays are independent. Thus rank is the sum of the
        // conditional ranks. Exclude structural zeros by this exact rule.
        return entropy(spectrum.slice(0,2*rank)) / 2;
      }
    }
    throw new Error("Jacobi iteration did not converge");
  }

  function read(x, y) {
    if (![x, y].every(v => Number.isFinite(v) && Math.abs(v) <= 1))
      throw new RangeError("Normalized coordinates must belong to [-1,1]");
    const u = x * Math.sqrt(.2439), v = y * Math.sqrt(.8679);
    const rank = 4 - Number(Math.abs(x) === 1) - Number(Math.abs(y) === 1);
    const alice = binary(Math.hypot(.04, .35, (u+v)/2));
    const iq = alice + bob - jointEntropy(u, v, rank);
    return { rank, iq, gap: iq-q-r, q, r, u, v };
  }

  return { read };
})();

if (typeof module !== "undefined") module.exports = preparationModel;

if (typeof document !== "undefined") {
  const ref = name => document.getElementById("signal-" + name);
  const a = ref("a"), b = ref("b");
  function signed(n) {
    return (n < 0 ? "−" : n === 0 ? "" : "+") + Math.abs(n) + "%";
  }
  function display() {
    const x = Number(a.value), y = Number(b.value);
    const { rank, iq, gap } = preparationModel.read(x/100, y/100);
    for (const key of ["a", "b"]) {
      const value = signed(Number(ref(key).value));
      ref(key).setAttribute("aria-valuetext", value);
      ref(key + "-value").value = value;
    }
    ref("rank").textContent = String(rank);
    ref("quantum").textContent = iq.toFixed(5);
    ref("gap").textContent = gap.toFixed(5);
    ref("horizontal").setAttribute("y1", 180-y*1.5);
    ref("horizontal").setAttribute("y2", 180-y*1.5);
    ref("vertical").setAttribute("x1", 180+x*1.5);
    ref("vertical").setAttribute("x2", 180+x*1.5);
    ref("point").setAttribute("cx", 180+x*1.5);
    ref("point").setAttribute("cy", 180-y*1.5);
    ref("description").textContent =
      "First signal " + signed(x) + ", second " + signed(y) + ". " +
      "Rank " + rank + ", gap " + gap.toFixed(5) + " bits.";
  }
  a.addEventListener("input", display);
  b.addEventListener("input", display);
  for (const [name, x, y] of [["center", 0, 0], ["same", 100, 100], ["opposite", 100, -100]]) {
    ref(name).addEventListener("click", () => {
      a.value = String(x);
      b.value = String(y);
      display();
      a.focus();
    });
  }
  display();
  ref("reader").hidden = false;
}
