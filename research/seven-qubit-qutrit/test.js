"use strict";

// Bit 0 is the leftmost printed site. All amplitudes are Gaussian
// integers until the final display. Each column has the same norm.
function popcount(n) {
  let count = 0;
  for (; n; n &= n - 1) count++;
  return count;
}

function allTests() {
  const labels = [];
  for (let i = 0; i < 7; i++) {
    for (const a of "XYZ") {
      const w = Array(7).fill("I");
      w[i] = a;
      labels.push(w.join(""));
    }
  }
  for (let i = 0; i < 7; i++) {
    for (let j = i + 1; j < 7; j++) {
      for (const a of "XYZ") {
        for (const b of "XYZ") {
          const w = Array(7).fill("I");
          w[i] = a;
          w[j] = b;
          labels.push(w.join(""));
        }
      }
    }
  }
  return labels;
}

const tests = allTests();

function encoder(missing, k) {
  if (!tests.includes(missing) || (k !== 3 && k !== 4)) {
    throw new RangeError("Expected one or two nonidentity sites and 3 or 4 columns.");
  }
  const dest = [...missing].flatMap((a, i) => a === "I" ? [] : [i]);
  const single = dest.length === 1;
  const edges = single
    ? [[1,2],[0,3],[2,3],[0,4],[1,4],[0,5]]
    : [[0,5],[2,5],[2,3],[3,4],[1,4],[1,6],[0,6]];
  const shifts = single ? [0,71,88,71^88] : [0,55,79,55^79];
  const source = single ? [6] : [1,2];
  const order = Array(7);
  const free = [];
  for (let i = 0; i < 7; i++) if (!dest.includes(i)) free.push(i);
  for (let i = 0; i < 7; i++) {
    const j = source.indexOf(i);
    order[i] = j < 0 ? free.shift() : dest[j];
  }
  const rows = [];
  for (let x = 0; x < 128; x++) {
    let y = 0;
    for (let i = 0; i < 7; i++) y |= ((x >> i) & 1) << order[i];
    let phase = 0;
    for (const [i,j] of edges) phase ^= (x >> i) & (x >> j) & 1;
    rows[y] = shifts.slice(0, k).map(t => [
      (phase ^ (popcount(x & t) & 1)) ? -1 : 1, 0
    ]);
  }
  let norm = 128;
  for (const i of dest) {
    // X maps to Y via diag(1,i), to Z via an unnormalized Hadamard.
    const bit = 1 << i;
    if (missing[i] === "Z") norm *= 2;
    for (let x = 0; x < 128; x++) {
      if (x & bit) continue;
      const y = x | bit;
      for (let j = 0; j < k; j++) {
        const [a,b] = rows[x][j];
        const [c,d] = rows[y][j];
        if (missing[i] === "Y") rows[y][j] = [-d,c];
        if (missing[i] === "Z") {
          rows[x][j] = [a+c,b+d];
          rows[y][j] = [a-c,b-d];
        }
      }
    }
  }
  return {rows, norm, k};
}

function compression({rows, norm, k}, word) {
  if (!/^[IXYZ]{7}$/.test(word)) throw new RangeError("Invalid Pauli label");
  let flip = 0, minus = 0;
  for (let i = 0; i < 7; i++) {
    if ("XY".includes(word[i])) flip |= 1 << i;
    if ("YZ".includes(word[i])) minus |= 1 << i;
  }
  const phase = popcount(flip & minus) % 4;
  const re = new Int32Array(k*k);
  const im = new Int32Array(k*k);
  for (let y = 0; y < 128; y++) {
    const x = y ^ flip;
    const sign = (popcount(minus & y) & 1) ? -1 : 1;
    for (let a = 0; a < k; a++) {
      const [u,v] = rows[x][a];
      for (let b = 0; b < k; b++) {
        const [s,t] = rows[y][b];
        re[k*a+b] += sign * (u*s+v*t);
        im[k*a+b] += sign * (u*t-v*s);
      }
    }
  }
  const factor = phase < 2 ? 1 : -1;
  return Array.from({length:k}, (_,i) => Array.from({length:k}, (_,j) => {
    const a = re[k*i+j], b = im[k*i+j];
    const x = factor * (phase % 2 ? -b : a);
    const y = factor * (phase % 2 ? a : b);
    // The two graph constructions have entries in {0,1,-1} after
    // normalization. A phase or normalization error must be visible.
    if (y !== 0 || x % norm !== 0) throw new Error("Unexpected compression entry");
    return x === 0 ? 0 : x / norm;
  }));
}

function scalar(m) {
  return m.every((row,i) => row.every((x,j) => x === (i === j ? m[0][0] : 0)));
}

// Only for these two families. For a real symmetric M with M³ = M,
// tr(M²) counts the nonzero eigenvalues and tr(M) gives their signed sum.
function spectrum(m) {
  const k = m.length;
  if (![3,4].includes(k) || !m.every(row => row.length === k &&
      row.every(x => [-1,0,1].includes(x)))) throw new Error("Unexpected matrix");
  const multiply = a => a.map(row => m.map((_,j) =>
    row.reduce((total,x,i) => total + x*m[i][j],0)));
  const square = multiply(m);
  const cube = multiply(square);
  if (!m.every((row,i) => row.every((x,j) => x === m[j][i] && x === cube[i][j]))) {
    throw new Error("Spectrum outside the two example families");
  }
  const trace = a => a.reduce((t,row,i) => t + row[i],0);
  const nonzero = trace(square);
  const negative = (nonzero - trace(m))/2;
  const eigenvalues = [
    ...Array(negative).fill(-1),
    ...Array(k-nonzero).fill(0),
    ...Array(nonzero-negative).fill(1)
  ];
  const distance = (eigenvalues[k-1] - eigenvalues[0])/2;
  return {eigenvalues, distance};
}

function evaluate(missing, k) {
  const frame = encoder(missing, k);
  const gram = compression(frame, "IIIIIII");
  if (!scalar(gram) || gram[0][0] !== 1) throw new Error("Not an isometry");
  const matrices = new Map(tests.map(w => [w, compression(frame,w)]));
  const failures = tests.filter(w => !scalar(matrices.get(w)));
  const nonzero = tests.filter(w => scalar(matrices.get(w)) && matrices.get(w)[0][0]);
  return {frame, gram, matrices, failures, nonzero};
}

if (typeof module !== "undefined") {
  module.exports = {encoder, tests, compression, scalar, evaluate, spectrum};
}

if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  const omitted = get("omit");
  const inspect = get("inspect");
  const columns = get("columns");
  let result;
  let matrixURL;

  function choices(element) {
    for (const [name,labels] of [["One site",tests.slice(0,21)],["Two sites",tests.slice(21)]]) {
      const group = document.createElement("optgroup");
      group.label = name;
      for (const word of labels) group.append(new Option(word,word));
      element.append(group);
    }
  }

  function show() {
    const w = inspect.value;
    const values = w === "IIIIIII" ? result.gram : result.matrices.get(w);
    const table = get("result-matrix");
    table.replaceChildren();
    for (const row of values) {
      const tr = table.insertRow();
      for (const x of row) {
        const td = tr.insertCell();
        td.textContent = x < 0 ? "−1" : String(x);
        if (x !== 0) td.className = "nonzero";
      }
    }
    const pass = scalar(values);
    get("equation").textContent = w === "IIIIIII" ? "V†V" : "V†EV";
    table.setAttribute("aria-label","Compression of " + w);
    get("verdict").textContent = pass
      ? (values[0][0] ? "Scalar identity" : "Zero matrix")
      : "Fails the scalar test";
    get("explanation").textContent = pass
      ? (w === "IIIIIII" ? "The columns are orthonormal."
         : "All off-diagonal entries vanish and all diagonal entries agree.")
      : (values[0][0] === 1 ? "The diagonal entries disagree."
         : "The matrix has nonzero off-diagonal entries.");
    const {eigenvalues, distance} = spectrum(values);
    const list = eigenvalues.map(x => x < 0 ? "−1" : String(x)).join(", ");
    get("spectrum").textContent = "Eigenvalues " + list + ". Distance from scalars " + distance + ".";
    get("jump").disabled = w === omitted.value;
  }

  function run() {
    const w = omitted.value;
    const k = Number(columns.value);
    result = evaluate(w,k);
    if (result.failures.length !== 1 || result.failures[0] !== w) {
      throw new Error("The computed failure differs from the selected exception");
    }
    get("count").textContent = (tests.length-result.failures.length) + " of " + tests.length;
    get("detail").textContent = result.nonzero.length
      ? "208 compressions are zero. " + result.nonzero[0] + " gives the identity."
      : "All 209 passing compressions are zero.";
    inspect.value = w;
    if (matrixURL) URL.revokeObjectURL(matrixURL);
    const data = result.frame.rows.map(row => JSON.stringify(row)).join(",\n");
    matrixURL = URL.createObjectURL(new Blob(["[\n"+data+"\n]\n"], {type:"application/json"}));
    const save = get("save");
    save.href = matrixURL;
    save.download = "incomplete-" + w + "-" + k + ".json";
    save.textContent = "Download 128 × " + k + " numerators";
    get("norm").textContent = "Divide each entry by √" + result.frame.norm + ".";
    show();
  }
  choices(omitted);
  inspect.append(new Option("IIIIIII · norm","IIIIIII"));
  choices(inspect);
  omitted.value = "IXXIIII";
  omitted.addEventListener("change",run);
  columns.addEventListener("change",run);
  inspect.addEventListener("change",show);
  get("jump").addEventListener("click",() => {
    inspect.value = omitted.value;
    show();
    inspect.focus();
  });
  run();
  get("experiment").hidden = false;
}
