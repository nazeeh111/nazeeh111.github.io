/* Public sign examples in the order used by the integer checker. */
"use strict";
const Legendre333 = (() => {
  const examples = {
    "trivial": [
      "--++-----++++-+--++--+---+-++-+--++-+---++--++++--+--+----+---++++-+---+-++-+--+-++--++--++----+-+--+-+-+-+-++++++-++++-+--+-----+++-+-+-+------+----+--+-++----+-++++++---+++-++-+-+--++++-++--+-+++---+++--++---+++-+-+-++-+++-+++---+++++--+---+---+++-++++-+-+--+-+--+---++-+-----+-++--+++++-++++-+++-++--++++++-+-+----+++---+--+--++--",
      "-++-+-+-+----+-+-++++--+-----+--+-++-+--+-++---+++++--+----++-+--++-+---+---+-++-++---++-+--++-+-++--+-+-+++++++-++---++-+++++++++++-+++-++-+++-+--+++++----+-----+++++-+---++--+++++-++------++-+-----++-+-+++++---+---++--+-+-+-+++--+-+-++----++-+-+-+-----+--+-+++--++++++---+---+++-++++--+++-++--------++--+---+-++++--++-+-+----+----+"
    ],
    "id1-axes": [
      "++-+--+--++++++-+--+-+++-++-+-+--+--+-++++----++-++-+-++--------+---+-++-+--++++-++--++-------++---+-++-+++++-++--+++-+-+++---++----++---+-+++-++----+--+-++-++++---+--+-+---+-+++-----+---+++--+-+++--+-+++-+-++++++------+++++-+-+--+--++------------+++--+++++--++-----++-+--++++--+++-++++-+-+---+-+++--+-++-+--+---+++--+--+-+++++--++++",
      "-++-+++-+----+++---+--++-----+--+-+-++-+---+-+----++-++++++-+-++-++-+---++--++-+++++-+---+--+-+-+-+-+----++----+--+-+-++-+---++----+--+-+---+-++--+---++---++----+++++-++-++++-++--+---+-+-+--++--++-+----++++++-+-+-----++-+-++---++-+-+--+++++++--+++--++++-++---+-+-++---+-+++-+-++++---+--+-++++++++-+--+-+----++++--++--++++----+++--++-"
    ],
    "id3-axes": [
      "+-+++-+++--++----+++++---++--++--+++--+-++----++-+-+----+-+++-+++-++--+--+--+++-++-+-++--+--+-++---+-++-++--+-+++-++--+-++++---+-----+++-+-+-+--++---+-+-+--++++----+-+--++----++++-++--+-----+---+---+-++----+--++++--------++++-++++-+++-++-++--++---++++---+-+++++-+---++-+-+++++------+++--+-++-++--++--+--+--+++---++-+------+++--++++++",
      "--+++++-+--++++-----+-+++-+---+-++---++++--+-+-+--+-++++++--+-+-++++++--++--+--++--+----+--++++-+++--+-------+++----++--+-+-+++-+-+-+++--+--+-++--+--------------++++-++---+++-----+-----+-+-+--++---+-+++++-+++-+--+++-++-+++++-+-+-++-+----+--++--+------++++++--+++--++-+-+--+++-+-++-+-+---++---+-+---+-++++++-+++---++-++-++++--+-++-++-"
    ],
    "id4": [
      "---++++--++++++--++-+-+-+-+--++--++---+----++-+++-+--+--+--++-++++-+-+-+-++-+++--+-+-++--+++---++---+---+-+-+-+++++++-+-+-++-------++--++-++-+--+-++-+-++-+-----+-+++-+--+--++-++--++-+-+++-+-+-++++++--++---++-+--++++-+-++--+++------++-+---+-++-----++-+--+-+------++--++-+--+---+-+-+---++++++--+-++++--+--++-++--+-+----+-+-+-+--+--++++",
      "--++----+-++-+-+++-++-+++-+---+++-+--+--+-++++-++--+--++---+-++--+++++--+---+--++------+++-+---+--+------+----++-+-+-+++--+++++-++++-----++-+-----+++++--++-+++--+++++-++-++-+--+++---++------+-+++--++-+--+++++++-++---++-++-+++-+++--+---++---+++-+++----+--++-+-++++--------+-+---+-+--+++--++-+++-------+++-+------+++++-+++---+-+-+++-++"
    ],
    "id5": [
      "-+++++-+-++++-----------+++---+--+-+--+--+-+----+----+-++-++--++++++-+-+-+++-----+++++---+++---++--+----+-+++-++++--+---+--+----++-+-+--+++++-+-++-+-+-++--++-+--+-----+-----++++-++--+-++--++--+-+-++--++---++-+--++------++++--++-+--++++++-+-++++--+---+-+--+------+--++-++-++++++---+-+++-++---++-++++++++-++-+++-+-+----+-+--++++++-++--",
      "--+-+-+-+-++-+++--+++-++--------++-+-+-+--++-+-+--++--++-+-++++--+++--+++------++-++---+++--++-+-++----+-++--+++++---++----++---++++---+-+--+-----+-++++--++---+--+--++-+-++-+--+++++--+-----+++-+---+--+-+-++++----+---++---++-++++--++-+-+++++-++-+++-++-++++-+-+++-+-+--+++-+-+++--+----++--++-++------+--+-+-----+-++++--++++-++---+-+++-"
    ],
    "triples": [
      "+-+-+-++---++---++++--++--+++-+--++--++-+---+--+++-+-+----+-+--++--+--+--+++--+-++---++--+++++-----+-++-++--+-++++++--+++++-++-----++--+++-++--+-++--+-++---+++-+++-+--+--+--+-++++-++--+--+----+-++----+-----+---++++--+++--+++-+++++-++++---++--++---++---+--++++-+-+-+--+++----+--+--+++++--++++-++-----+++---+-+++--+---++--+-++------+++",
      "--++-+++---+--+----++++++-+--++-++---+-+---+-+----+++-+++--++++--++++---+---+-++-+-+-+++---++++++-+--+-+-++-+++++---++-++++-+-+--+---+------++++-+---+++-++-+-+--+-+++-++---+--+----+---++-+-+++++---+-++-++-+--++-++-+-++--+++--+++--+---++++-+-+--++--+----+++-+-++--------+--++++-+++--+-+--++-+-+-+---+---+-++----+-+++-++++++--+-----++-"
    ],
    "trial0": [
      "++--++-++-+++-+-+----+-+-+---+--+++--+--+++-----+++--++++-----+++-+++-+-+++-++-++++--++-+++--++-+-++++--+---+-++-+-+--+-+-+++---++-+-++---+-+-++++++---+--+-++-++-++-+-+-+--+--+--+-++-+++------+-+-+++--+-+--+++---+-+-++-+-+--+-+++-++----+-+--++---+--++----+--+---+-+---+---+++++----++---+++++---++-++---++-+++-+-+-++++-+-+---+--+--++-",
      "+-+-+--++++-+++-----++--+++-++---++--+--++--+------+-+-+--+--+-++--++++--+++-+++--+++++--++----++---+-+-+++++--+++++----+++------+-++-+++-++-+-----+-+---++----+--++--++-+--+++++++---+---+--+-++--+--+-++------+-++++-+++---+++++-+-----++-++--+++----+-++++--+--+--+++--+--++-+--+++-++--+++-++-++-+++-+++---+-++++--+---+++---+-+----+++-+"
    ],
    "trial1": [
      "+++-+++-++-+--+-----+--++--+++--++++++--++---------++++++--++---+--++-+-+++-+----+-+-+-++++++++-+++-+--+-++-+-++---++-++--++++-++++++++---------+------+-++--+-+++++-+-+-+-----+-++--+-++++++-+++++++++--------+----++--+--+++--+-+--+-++-+---+--------+-+-+-++++-+---+-+--++-+++--++------+++++++++--++------++---++--++-+++++-++-+--+---+--",
      "++++-+--+++-+-+---+-+---++-++-+--++-++-++++-+--++--+++-++++--+++++++++--+++++---+---++++-++--+-+-+-+-+---++-+--+-+-+--+-+-+-+------++-+-+-+++------+---++-+---------+++--+--+-+-++-++++-+-+-++--+++++---++-----+---+-+-+-+++-++++++-----+++-++--++++--+++-+++--+----+-----+---+-++---+--+--++++--+---+---+-+++-+-++-+--+----++---++++-++++--+"
    ]
  };
  const sum = row => row.reduce((a, x) => a + x, 0);

  function read(text) {
    let input;
    if (/[^\s\-1,\[\]]/.test(text)) throw new Error("Use integer signs 1 and -1 only.");
    try {
      input = JSON.parse(text);
    } catch {
      throw new Error("Enter two arrays in one JSON list. Separate entries with commas.");
    }
    validate(input, 333);
    return input;
  }

  function example(key) {
    if (!Object.hasOwn(examples, key)) throw new Error("Choose a listed example.");
    return examples[key].map(row => Array.from(row, s => s === "+" ? 1 : -1));
  }


  // Three mixed triples at t=0 in Table 4. 37 is 1 modulo 9,
  // 297 is 1 modulo 37, and the complementary residues vanish.
  function cycle(positions) {
    const columns = [1,10,26];
    const rows = example("triples");
    const indices = columns.map(j => [0,1,2].map(k => (37*3*k+297*j)%333));
    if (positions === undefined) {
      positions = indices.map(group => group.findIndex(i => rows[0][i] === 1));
    }
    if (!Array.isArray(positions) || positions.length !== 3 ||
        positions.some(k => !Number.isInteger(k) || k < 0 || k > 2)) {
      throw new Error("Choose one of three positions in each column.");
    }
    for (const [s,group] of indices.entries()) {
      group.forEach((i,k) => { rows[0][i] = k === positions[s] ? 1 : -1; });
    }
    const sums = indices.map(group => group.reduce((n,i) => n+rows[0][i],0));
    const step = (positions[1] - positions[0] + 3) % 3;
    const regular = (positions[2] - positions[1] + 3) % 3 === step;
    return {columns, rows, indices, positions: [...positions], sums, regular, step};
  }

  function validate(input, n) {
    if (!Array.isArray(input) || input.length !== 2) {
      throw new Error("The outer list must contain exactly two arrays.");
    }
    for (const [i, row] of input.entries()) {
      const label = i ? "B" : "A";
      if (!Array.isArray(row)) throw new Error("Enter row " + label + " as an array.");
      if (row.length !== n) throw new Error("Row " + label + " has " + row.length + (row.length === 1 ? " entry." : " entries.") + " It needs " + n + ".");
      for (const x of row) {
        if (x !== 1 && x !== -1) throw new Error("Use integer signs 1 and -1 only.");
      }
    }
  }

  function correlate(row) {
    const c = [];
    for (let s = 0; s < row.length; s++) {
      let total = 0;
      for (let i = 0; i < row.length; i++) total += row[i] * row[(i+s) % row.length];
      c.push(total);
    }
    return c;
  }

  // A separate count using only the ordered pairs of negative positions.
  function differences(rows, n) {
    const count = Array(n).fill(0);
    let negatives = 0;
    for (const row of rows) {
      const sites = [];
      for (const [i, x] of row.entries()) if (x === -1) sites.push(i);
      negatives += sites.length;
      for (const i of sites) for (const j of sites) count[(j-i+n) % n]++;
    }
    return count.map(v => 2*n - 4*negatives + 4*v);
  }

  function shortChecks(rows) {
    return [1, 3, 9, 37, 111].map(d => {
      const c = rows.map(row => {
        const short = Array(d).fill(0);
        row.forEach((v, i) => { short[i % d] += v; });
        return correlate(short);
      });
      return {length: d, pass: c[0].every((v, s) => v + c[1][s] === (s ? 0 : 668) - 666/d)};
    });
  }

  function check(rows, n = 333) {
    validate(rows, n);
    const sums = rows.map(sum);
    const [a, b] = rows.map(correlate);
    const correlations = a.map((v, i) => v + b[i]);
    const fromCounts = differences(rows, n);
    if (correlations.some((v, i) => v !== fromCounts[i])) {
      throw new Error("The two calculations disagree. Please check with the Python program.");
    }
    const failed_lags = [];
    for (let i = 1; i < n; i++) if (correlations[i] !== -2) failed_lags.push(i);
    const normalized = sums.every(v => v === 1);
    const accepted = normalized && !failed_lags.length && correlations[0] === 2*n;
    const controls = {};
    if (n === 333) {
      const projections = shortChecks(rows);
      const axes = s => s % 3 === 0 || s % 37 === 0;
      // This list matches Remaining.lean, including the omitted residue 19.
      const test = s => (s%9 === 1 || s%9 === 4) && s%37 !== 0 && s%37 !== 19;
      const axesFailed = failed_lags.filter(axes);
      const remainingFailed = failed_lags.filter(test);
      const ready = normalized && !axesFailed.length && projections.every(d => d.pass);
      if (ready && !remainingFailed.length && !accepted) throw new Error("The lag reduction failed.");
      Object.assign(controls, {projections, axesFailed, remainingFailed, ready});
    }
    return {accepted, sums, correlations, failed_lags, a, b, ...controls};
  }

  // Rotate or reverse B relative to A. These distances compare DIFFERENT
  // rows. The 332 original tests above still compare each row with itself.
  function align(rows) {
    validate(rows,333);
    const [a,b] = rows, n = 333;
    const normal = rows.every(row => sum(row) === 1);
    function symmetries(row) {
      const center = row.reduce((v,s,i) => v + i*s,0);
      const units = [];
      for (let u = 2; u < n; u++) {
        if (!(u%3 && u%37)) continue;
        const c = ((1-u)*center%n+n)%n;
        if (row.every((v,i) => row[(u*i+c)%n] === v)) units.push(u);
      }
      return units;
    }
    const multipliers = normal ? rows.map(symmetries) : null;
    const restricted = normal && multipliers.some(list => list.length);
    const bounds = normal ? (restricted ? [12,322] : [8,324]) : null;
    const series = [1,-1].map(step =>
      Array.from({length:n},(_,s) => {
        let d = 0;
        for (let i = 0; i < n; i++) if (a[i] !== b[(s+step*i+n)%n]) d++;
        return d;
      }));
    const all = series.flat();
    const low = Math.min(...all), high = Math.max(...all);
    return {series,low,high,multipliers,bounds,
      outside: normal && (low < bounds[0] || high > bounds[1])};
  }
  // Figure 1 from the eight-disagreement paper. Only the marked positions
  // are specified. A zero is an agreement, with its common sign unknown.
  function eight(placement) {
    if (![0,1,2].includes(placement)) throw RangeError("Choose placement 0, 1 or 2.");
    const marks = Array(333).fill(0);
    const triple = [0,111,222].map(x => x+37*placement);
    for (const i of [...triple,1]) marks[i] = 1;
    for (const i of [128,129,130,131]) marks[i] = -1;
    const count = d => marks.reduce((v,t,i) => v+t*marks[(i+d)%333],0);
    const first = count(1), second = count(297);
    return {marks,triple,first,second,residue:((second-first)%3+3)%3};
  }

  // Compare each whole pair with a different reading of the same signs.
  function skewTrial(i) {
    if (i !== 0 && i !== 1) throw RangeError("Choose one of the two trials.");
    const rows = example("trial" + i);
    const u = [100,211][i];
    const mask = rows.map(row => row.map((x,j) => Number(x !== row[(j*u)%333])));
    const neighbors = rows.map(row => row.filter((x,j) => x !== row[(j+1)%333]).length);
    const changes = mask.map(sum);
    const lag = 666 - 2*sum(neighbors);
    return {u,rows,mask,changes,neighbors,lag};
  }

  // Each distance appears once. Record all possible centers without
  // assuming either input has a multiplier or that the centers coincide.
  function reflections(rows) {
    validate(rows, 333);
    return rows.map(row => {
      const counts = Array.from({length:333}, (_,c) => {
        let different = 0;
        for (let d=1; d<=166; d++) {
          if (row[(c+d)%333] !== row[(333+c-d)%333]) different++;
        }
        return [different, 166-different];
      });
      const centers = [0,1].map(k => counts.reduce((best,x,c) =>
        x[k]<counts[best][k] ? c : best, 0));
      const rule = counts[centers[0]][0] <= counts[centers[1]][1] ? 0 : 1;
      return {counts, centers, rule, minimum:counts[centers[rule]][rule]};
    });
  }

  // Count the cycles themselves, independently of the shift test.
  // The inverse maps traverse the same triples in the opposite order.
  function triples(rows,h,offsets) {
    validate(rows,333);
    if (![1,10,112,121,211].includes(h) ||
        !Array.isArray(offsets) || offsets.length !== 2 ||
        !offsets.every(c => Number.isInteger(c) && c>=0 && c<333 && c*(h*h+h+1)%333===0))
      throw RangeError("Choose maps returning to the start after three steps.");
    return rows.map((row,w) => {
      const visit = j => (h*j+offsets[w])%333;
      const cycles = [];
      let fixed = 0;
      for(let j=0;j<333;j++) {
        const k=visit(j), l=visit(k);
        if(visit(l)!==j) throw Error("The cycle did not close.");
        if(j===k) fixed++;
        else if(j<k && j<l) {
          const different = row[j]!==row[k] || row[j]!==row[l];
          cycles.push({indices:[j,k,l], different});
        }
      }
      const mixed=cycles.filter(c=>c.different).length;
      const changes=row.reduce((sum,s,j)=>sum+Number(s!==row[visit(j)]),0);
      if(fixed+3*cycles.length!==333 || changes!==2*mixed) throw Error("Cycle counts disagree.");
      return {cycles,fixed,mixed,changes};
    });
  }

  return {read, example, check, cycle, align, eight, skewTrial, reflections, triples};
})();
if (typeof module === "object") module.exports = Legendre333;
