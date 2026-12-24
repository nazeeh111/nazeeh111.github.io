"use strict";

// Integer arithmetic for the supplied unit directions. Works in Node, in a
// browser, or in a worker. Floating point is used only for counts and labels.
const frameProof = (() => {
  function need(value, message) {
    if (!value) throw new Error(message);
  }

  function shape(record) {
    need(record.format === "bw-direction-v1" && Array.isArray(record.rows), "Unknown record");
    const n = record.rows.length;
    const m = (n + 1) / 2;
    need(Number.isInteger(m) && m >= 2 && m <= 10, "Unsupported dimensions");
    for (const row of record.rows) {
      need(Array.isArray(row) && row.length === m && row.every(Number.isSafeInteger)
        && row.some(value => value !== 0), "Invalid row");
    }
    need([record.lo, record.hi, record.den].every(Number.isSafeInteger)
      && record.lo > 0 && record.hi > record.lo && record.den > 0, "Invalid interval");
    validate(record.witness, n, m);
    return m;
  }

  function validate(indices, n, size) {
    need(Array.isArray(indices) && indices.length === size && indices.every(
      (x, i) => Number.isInteger(x) && x >= 0 && x < n && (i === 0 || indices[i - 1] < x)
    ), "Invalid row set");
  }

  function choose(n, m) {
    let result = 1;
    for (let k = 1; k <= m; ++k) result = result * (n + 1 - k) / k;
    return result;
  }

  function gram(rows) {
    const x = rows.map(row => row.map(BigInt));
    return x.map((v, i) => x.slice(0, i + 1).map(
      u => u.reduce((sum, z, j) => sum + z * v[j], 0n)
    ));
  }

  function shifted(g, a, d) {
    const diagonal = d * d - a * a;
    return g.map((row, i) => row.map((v, j) => v * (i === j ? diagonal : d * d)));
  }

  // Each smaller triangle contains bordered minors. A nonpositive diagonal
  // pivot rules out positive definiteness of every completion of the prefix.
  function lower(matrix, m, progress) {
    let count = 0;
    function visit(a, needRows, previous) {
      const dimension = a.length;
      for (let i = 0; i <= dimension - needRows; i++) {
        const v = a[i][i];
        if (v <= 0n) return false;
        if (needRows === 1) {
          ++count;
          if (progress && count % 1024 === 0) progress(count);
          continue;
        }
        const smaller = [];
        for (let j = i + 1; j < dimension; j++) {
          const row = [];
          for (let k = i + 1; k <= j; k++) {
            const z = v * a[j][k] - a[j][i] * a[k][i];
            need(z % previous === 0n, "Inexact determinant division");
            row.push(z / previous);
          }
          smaller.push(row);
        }
        if (!visit(smaller, needRows - 1, v)) return false;
      }
      return true;
    }
    return { pass: visit(matrix, m, 1n), count };
  }

  function interval(record, subset, digits = 10) {
    const m = shape(record);
    validate(subset, record.rows.length, m);
    need(Number.isInteger(digits) && digits >= 1 && digits <= 16, "Invalid precision");
    const g = gram(subset.map(i => record.rows[i]));
    const den = 10n ** BigInt(digits);
    let lo = 0n, hi = den;
    need(lower(g, m).pass, "Singular block");
    // A square block of unit rows has mean squared singular value one.
    while (hi - lo > 1n) {
      const mid = (lo + hi) / 2n;
      if (lower(shifted(g, mid, den), m).pass) lo = mid;
      else hi = mid;
    }
    return [lo, hi].map(v => {
      const s = v.toString().padStart(digits + 1, "0");
      return s.slice(0, -digits) + "." + s.slice(-digits);
    });
  }

  function verify(record, progress) {
    const m = shape(record);
    const den = BigInt(record.den);
    const witness = gram(record.witness.map(i => record.rows[i]));
    need(!lower(shifted(witness, BigInt(record.hi), den), m).pass,
      "The upper endpoint fails on the indicated block");
    const trial = lower(shifted(gram(record.rows), BigInt(record.lo), den), m, progress);
    need(trial.pass, "A block fails the lower bound");
    need(trial.count === choose(record.rows.length, m), "Incomplete row sets");
    return trial.count;
  }
  return { verify, interval, shape, choose };
})();

if (typeof module !== "undefined" && module.exports) module.exports = frameProof;
if (typeof self !== "undefined" && typeof self.document === "undefined") {
  self.onmessage = event => {
    try {
      const count = frameProof.verify(event.data, done => self.postMessage({ done }));
      self.postMessage({ count });
    } catch (error) {
      self.postMessage({ error: error.message });
    }
  };
}
