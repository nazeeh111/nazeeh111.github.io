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
      need(Array.isArray(row) && row.length === m && Array.from(row).every(Number.isSafeInteger)
        && row.some(value => value !== 0), "Invalid row");
    }
    need([record.lo, record.hi, record.den].every(Number.isSafeInteger)
      && record.lo > 0 && record.hi > record.lo && record.den > 0, "Invalid interval");
    validate(record.witness, n, m);
    return m;
  }

  function validate(indices, n, size) {
    need(Array.isArray(indices) && indices.length === size && Array.from(indices).every(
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
  // For integer rows x_i put q_i=x_i^T x_i, G=sum x_i x_i^T/q_i.
  // Compute the inverse via fraction-free elimination on [D G | D I],
  // where D is the product of q_i. The result is [det(DG) I | det(DG) G^-1].
  function globalInverse(x, norms, m) {
    const scale = norms.reduce((a, b) => a * b, 1n);
    const factors = norms.map(q => scale / q);
    const a = Array.from({length: m}, (_, i) => Array.from({length: 2*m}, (_, j) =>
      j < m ? x.reduce((s, v, k) => s + v[i] * v[j] * factors[k], 0n)
            : (i === j - m ? scale : 0n)));
    let prev = 1n;
    for (let k = 0; k < m; k++) {
      const pivot = a[k][k];
      need(pivot > 0n, "Rank-deficient matrix");
      for (let i = 0; i < m; i++) {
        if (i === k) continue;
        const v = a[i][k];
        for (let j = 0; j < 2*m; j++) {
          if (j === k) continue;
          const u = pivot * a[i][j] - v * a[k][j];
          need(u % prev === 0n, "Inexact inverse division");
          a[i][j] = u / prev;
        }
        a[i][k] = 0n;
      }
      prev = pivot;
    }
    return {num: a.map(row => row.slice(m)), den: prev};
  }

  function validateGain(record, gain) {
    const m = shape(record);
    const n = record.rows.length;
    need(gain && gain.format === "bw-amplification-v1", "Invalid gain record");
    if (gain.rows !== undefined) {
      need(Array.isArray(gain.rows) && gain.rows.length === n &&
        Array.from(gain.rows).every((row, i) => Array.isArray(row) && row.length === m &&
          Array.from(row).every((v, j) => v === record.rows[i][j])), "Gain describes different rows");
    }
    need([gain.lo, gain.hi, gain.den].every(Number.isSafeInteger)
      && gain.lo >= 0 && gain.hi > gain.lo && gain.den > 0, "Invalid gain bracket");
    validate(gain.witness, n, m);
  }

  function verifyGain(record, gain, progress) {
    validateGain(record, gain);
    const n = record.rows.length;
    const m = (n + 1) / 2;
    const x = record.rows.map(r => r.map(BigInt));
    const g = gram(record.rows);
    const q = g.map((r, i) => r[i]);
    const {num, den} = globalInverse(x, q, m);
    const dot = (u, v) => u.reduce((s, a, j) => s + a*v[j], 0n);
    const inv = x.map(v => num.map(r => dot(r, v)));
    const unit = BigInt(gain.den)**2n;
    // Congruence by the unnormalized square block gives a principal
    // restriction of X (z^2 I + 3 G^-1) X^T - 4 diag(q). Positive
    // definiteness is equivalent to strict upper amplification at z.
    const entry = (i, j, z) => z*z * den * g[i][j]
      + unit * (3n*dot(inv[i], x[j]) - (i === j ? 4n*den*q[i] : 0n));
    const w = gain.witness;
    const small = w.map((i, k) => w.slice(0, k+1).map(j => entry(i, j, BigInt(gain.lo))));
    need(!lower(small, m).pass, "Gain lower witness failed");

    // Dividing every entry by a positive scale and rounding to BigInt
    // perturbs each entry by < 1. Subtract n I for a Loewner lower bound.
    // Recheck without rounding if the sufficient test does not settle it.
    const exact = g.map((row, i) => row.map((_, j) => entry(i, j, BigInt(gain.hi))));
    const div = unit * den * q.reduce((a, b) => a > b ? a : b);
    const safe = exact.map((row, i) => row.map((v, j) =>
      (v << 128n) / div - (i === j ? BigInt(n) : 0n)));
    let trial = lower(safe, m, progress);
    if (!trial.pass) trial = lower(exact, m, progress);
    need(trial.pass, "Gain upper endpoint failed");
    need(trial.count === choose(n, m), "Incomplete amplification check");
    return trial.count;
  }
  // The inverse of the unit-row block is X_B^-1 diag(sqrt(q_i)).
  // Keep integer lower and upper bounds on its squared length at a corner.
  function floorRoot(z) {
    if (z < 2n) return z;
    let u = 1n << BigInt(Math.ceil(z.toString(2).length / 2));
    for (;;) {
      const v = (u + z / u) >> 1n;
      if (v >= u) return u;
      u = v;
    }
  }

  function validateChannel(frame, c) {
    const m = shape(frame);
    need(c && [c.lo,c.hi,c.den].every(Number.isSafeInteger)
      && c.den > 0 && c.lo > 0 && c.hi > c.lo, "Invalid channel bounds");
    validate(c.witness, frame.rows.length, m);
    need(Array.isArray(c.signs) && c.signs.length === m
      && Array.from(c.signs).every(s => s === 1 || s === -1), "Invalid corner");
  }

  function verifyChannel(frame, c, progress) {
    validateChannel(frame,c);
    const m = frame.rows[0].length, n = frame.rows.length;
    const rows = frame.rows.map(r => r.map(BigInt));
    const scale = 10n ** 36n;
    const radii = rows.map(r=>floorRoot(scale*scale*r.reduce((s,a)=>s+a*a,0n)));
    const abs = a=>a<0n ? -a : a;
    function corner(ids, signs, upper) {
      // Fraction-free elimination on [X | I]. Row swaps include the right side.
      const a = ids.map((k,i)=>rows[k].concat(ids.map((_,j)=>i===j?1n:0n)));
      let prev = 1n;
      for (let k=0; k<m; ++k) {
        let p = k;
        while (p<m && a[p][k]===0n) ++p;
        need(p<m, "Singular channel block");
        [a[k],a[p]] = [a[p],a[k]];
        const pivot = a[k][k];
        for (let i=0; i<m; ++i) {
          if (i===k) continue;
          const b = a[i][k];
          for (let j=0; j<2*m; ++j) {
            if (j===k) continue;
            const z = pivot*a[i][j] - b*a[k][j];
            need(z % prev === 0n, "Inexact channel division");
            a[i][j] = z/prev;
          }
          a[i][k] = 0n;
        }
        prev = pivot;
      }
      let squared = 0n;
      for (const row of a) {
        let value = 0n, err = 0n;
        for (let j=0; j<m; ++j) {
          const z = row[m+j];
          value += z*BigInt(signs[j])*radii[ids[j]];
          err += abs(z);
        }
        const lo = abs(value)-err, hi = abs(value)+err;
        squared += (upper ? (lo>0n ? lo : 0n) : hi)**2n;
      }
      const rhs = (BigInt(c.den)*prev*scale)**2n;
      if (upper) need(BigInt(c.hi)**2n*squared > rhs,"Channel witness failed");
      else need(BigInt(c.lo)**2n*squared <= rhs,"Channel lower bound failed");
    }
    corner(c.witness, c.signs, true);

    // At most 19 rows. Expand in the final column, visiting the row bits
    // from highest to lowest. Store only signs of the maximal minors.
    const end = 1<<n, minor = Array(end);
    const sign = new Int8Array(end);
    minor[0]=1n;
    let blocks=0;
    for (let mask=1; mask<end; ++mask) {
      let k=0;
      for (let t=mask; t; t&=t-1) ++k;
      if (k>m) continue;
      let d=0n, positive=true;
      for (let t=mask; t; positive=!positive) {
        const i=31-Math.clz32(t), bit=1<<i;
        const v=minor[mask^bit]*rows[i][k-1];
        d+=positive ? v : -v;
        t^=bit;
      }
      if (k<m) minor[mask]=d;
      else {
        need(d!==0n,"Singular maximal minor");
        sign[mask]=d>0n ? 1 : -1;
        ++blocks;
      }
    }
    need(blocks===choose(n,m),"Incomplete channel scan");
    let tested=0, done=0;
    const ids=Array(m), signs=Array(m);
    outer: for (let mask=1; mask<end; ++mask) {
      if (!sign[mask]) continue;
      if (++done%1024===0 && progress) progress(done);
      let p=0;
      for (let bits=mask; bits; bits&=bits-1) ids[p++]=31-Math.clz32(bits & -bits);
      // Exchange theorem. Reordering the incoming row changes the sign
      // at every selected index strictly between the old and new indices.
      let first=true;
      for (let j=0; j<n; ++j) {
        if (mask & (1<<j)) continue;
        let reference;
        for (let k=0; k<m; ++k) {
          const i=ids[k], a=Math.min(i,j), b=Math.max(i,j);
          const next=(mask^(1<<i)) | (1<<j);
          let s=sign[next];
          for (let t=mask & ((1<<b)-(1<<(a+1))); t; t&=t-1) s=-s;
          if (!k) reference=s;
          if (first) signs[k]=s*reference;
          else if (signs[k]!==s*reference) continue outer;
        }
        first=false;
      }
      corner(ids,signs,false);
      ++tested;
    }
    need(done===blocks && tested>0 && blocks===c.blocks
      && tested===c.tested_blocks && tested===c.tested_corners, "Incorrect channel count");
    return {blocks,tested};
  }

  function comparison(frame, pair) {
    validateChannel(frame,pair.initial);
    validateChannel(pair.alternative,pair.channel);
    const a = frame, b = pair.alternative, i = pair.initial, c = pair.channel;
    need(shape(a)===shape(b),"Different dimensions");
    need(BigInt(i.hi)*BigInt(c.den)<=BigInt(c.lo)*BigInt(i.den),
      "No strict channel increase");
    if (BigInt(b.hi)*BigInt(a.den)<=BigInt(a.lo)*BigInt(b.den)) return -1;
    if (BigInt(a.hi)*BigInt(b.den)<=BigInt(b.lo)*BigInt(a.den)) return 1;
    return 0;
  }

  function display(a, den) {
    need(Number.isSafeInteger(a) && a >= 0 && Number.isSafeInteger(den) && den > 0, "Invalid fraction");
    if (den === 1) return String(a);
    if (!/^10+$/.test(String(den))) return a + "/" + den;
    const digits = String(den).length - 1;
    const s = String(a).padStart(digits + 1, "0");
    return s.slice(0, -digits) + "." + s.slice(-digits);
  }
  return { verify, verifyGain, interval, shape, choose, display, validateGain, comparison, verifyChannel };
})();

if (typeof module !== "undefined" && module.exports) module.exports = frameProof;
if (typeof self !== "undefined" && typeof self.document === "undefined") {
  self.onmessage = event => {
    try {
      const {frame, gain} = event.data;
      if (event.data.mode==="pair") {
        const {pair} = event.data;
        frameProof.comparison(frame,pair);
        const n=frameProof.verify(frame,done=>self.postMessage({done}));
        const a=frameProof.verifyChannel(frame,pair.initial,i=>self.postMessage({done:n+i}));
        const m=frameProof.verify(pair.alternative,i=>self.postMessage({done:2*n+i}));
        const b=frameProof.verifyChannel(pair.alternative,pair.channel,i=>self.postMessage({done:3*n+i}));
        self.postMessage({n,m,a,b});
        return;
      }
      const count = frameProof.verify(frame, done => self.postMessage({ done }));
      const other = frameProof.verifyGain(frame, gain,
        i => self.postMessage({ done: count + i }));
      self.postMessage({ count, other });
    } catch (error) {
      self.postMessage({ error: error.message });
    }
  };
}
