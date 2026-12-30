/* Three parallel QSP examples. The HTML includes each default view. */
"use strict";
(() => {
  const n = (x) => String(+x.toFixed(2));
  const label = (x, y, t, cls = "", align = "middle") =>
    `<text class="${cls}" x="${n(x)}" y="${n(y)}" text-anchor="${align}">${t}</text>`;
  const line = (x, y, u, v, cls = "grid") =>
    `<line x1="${n(x)}" y1="${n(y)}" x2="${n(u)}" y2="${n(v)}" class="${cls}"/>`;
  const dot = (x, y, r, cls) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" class="${cls}"/>`;
  const box = (x, y, w, h, cls) =>
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" class="${cls}"/>`;
  const points = (list) => list.map(([x, y]) => n(x) + "," + n(y)).join(" ");
  const path = (list, cls = "trace") => `<polyline class="${cls}" points="${points(list)}"/>`;
  const tip = (x, y, size, cls) =>
    `<polygon points="${points([
      [x, y - size],
      [x - size, y + size * 0.75],
      [x + size, y + size * 0.75],
    ])}" class="${cls}"/>`;
  const seq = (length) => Array.from({ length }, (_, i) => i);
  const fixed = (x, digits = 3) => x.toFixed(digits).replace(/^-/, "−");
  const commas = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const format = (x, digits) => {
    const [integer, decimal] = fixed(x, digits).split(".");
    return commas(integer) + "." + decimal;
  };
  const short = (x) => String(+x.toFixed(2));
  function fraction(a, b) {
    let u = a,
      v = b;
    while (v) [u, v] = [v, u % v];
    return b === u ? String(a / u) : `${a / u}/${b / u}`;
  }

  // This diagram counts the degrees in the proof. It deliberately
  // assigns no value to the unknown absolute constants in the theorem.
  function saving(k, degree) {
    const q = [1, 3, 8][degree];
    const levels = [[k]];
    let divisions = 0;
    let product = 1;
    let a = 1,
      b = 1;
    while (levels.at(-1).some((m) => m > 1)) {
      const next = [];
      for (const m of levels.at(-1)) {
        if (m === 1) next.push(1);
        else {
          const j = Math.floor(m / 2);
          next.push(j, m - j);
          divisions++;
          product *= m;
          if (j * b < m * a) [a, b] = [j, m];
        }
      }
      levels.push(next);
    }
    let svg = label(8, 16, `${k * q} roots`, "ink", "start");
    svg += label(348, 16, `${k} final factors`, "ink", "end");
    const dx = 336 / k;
    const Y = (i) => 44 + Math.min(54, (31 * 4) / (levels.length - 1)) * i;
    for (let i = 0; i < levels.length - 1; i++) {
      let start = 10;
      for (const m of levels[i]) {
        if (m > 1) {
          const cut = start + Math.floor(m / 2) * dx;
          svg += line(cut, Y(i) + 11, cut, Y(i + 1) - 11, "trace");
        } else {
          svg += line(start + dx / 2, Y(i) + 11, start + dx / 2, Y(i + 1) - 11, "probe");
        }
        start += dx * m;
      }
    }
    levels.forEach((groups, i) => {
      let start = 10;
      for (const m of groups) {
        const w = m * dx,
          y = Y(i);
        svg += box(start + 1.5, y - 11, w - 3, 22, m === 1 ? "cold" : "spare");
        svg += label(start + w / 2, y + 4.5, m * q, m === 1 ? "inverse" : "ink");
        start += w;
      }
    });
    svg += box(12, 195, 12, 12, "spare") + label(31, 206, "Still to split", "", "start");
    svg += box(182, 195, 12, 12, "cold") + label(201, 206, "Final degree", "", "start");
    const share = fraction(a, b);
    const lower = fraction(Math.floor((k * k) / 4), k);
    const table = [
      [String(k * q)],
      [String(q)],
      [String(levels.length - 1)],
      [String(divisions)],
      [share],
      [commas(product)],
      [lower],
    ];
    const title = `Degrees by level. ${levels.map((groups) => groups.map((m) => m * q).join(", ")).join(". Then ")}.`;
    const operation = divisions === 1 ? "split makes" : "splits make";
    return {
      title,
      svg,
      table,
      number: String(k),
      headline: `${divisions} ${operation} ${k} factors of degree ${q}`,
      detail: `The smallest share taken in a split is ${share}. Every child gets at least one third and at most two thirds of its parent’s roots.`,
    };
  }

  function cubic() {
    const b = 6 ** 0.2;
    const t0 = b / (1 + b);
    const X = (t) => 41 + 293 * t,
      Y = (h) => 164 - 40 * h;
    const sample = [...seq(161).map((j) => j / 160), t0].sort((a, b) => a - b);
    let svg = "";
    const items = [
      ["trace", "First"],
      ["alternative", "Second"],
      ["dotted", "Product"],
    ];
    items.forEach(([cls, txt], i) => {
      const x = 12 + 110 * i;
      svg += line(x, 13, x + 24, 13, cls) + label(x + 32, 18, txt, "ink", "start");
    });
    [0, 1, 2, 3].forEach((y) => {
      svg += line(X(0), Y(y), X(1), Y(y), y === 0 ? "axis" : "grid");
      svg += label(28, Y(y) + 4.5, y, "", "end");
    });
    items.forEach(([cls], i) => {
      svg += path(
        sample.map((t) => {
          const u = Math.abs((1 + b) * t - b);
          return [X(t), Y([t * u * u, u ** 3, t * u ** 5][i])];
        }),
        cls,
      );
    });
    svg += dot(X(0), Y(b ** 3), 4.3, "warm") + dot(X(1), Y(1), 4.3, "cold");
    for (const [i, v] of ["−1", "0", "1"].entries()) svg += label(X(i / 2), 187, v);
    svg += label(187, 210, "Input x", "ink");
    return {
      svg,
      title:
        "The second cubic peaks at the left endpoint near 2.93. The first cubic and their product each peak on the right at one.",
    };
  }
  // Coefficients of (1+z)^(n-132)(2z+z²)^4. For each longer block
  // multiply by 1+z and retain the first 124 coefficients. The paper's
  // two-row theorem only needs indices i with 16i < 3n <= 1984.
  const scores = [];
  function scoreTable() {
    if (scores.length) return scores;
    const c = Array(124).fill(0n);
    c.splice(4, 5, 16n, 32n, 24n, 8n, 1n);
    const scale = 16n ** 64n,
      divisor = 15n ** 60n;
    for (let n = 132; n <= 661; n++) {
      if (n > 132) for (let i = 123; i > 0; i--) c[i] += c[i - 1];
      let num = 0n,
        den = 1n,
        witness = 0,
        last = 1n;
      for (let i = 1; 16 * i < 3 * n; i++) {
        const binom = (last * BigInt(n - i + 1)) / BigInt(i);
        const delta = c[i] - c[i - 1],
          a = delta < 0n ? -delta : delta;
        const b = binom - last;
        if (a * den > b * num) {
          num = a;
          den = b;
          witness = i;
        }
        last = binom;
      }
      const u = num * scale,
        v = den * divisor;
      const a = u * u,
        b = v * v;
      const pretty = (x, y, d) => {
        const p = 10n ** BigInt(d);
        const t = (2n * x * p + y) / (2n * y);
        return commas(t / p) + "." + String(t % p).padStart(d, "0");
      };
      // Floor and ceiling constants for log(40). The verifier checks
      // the enclosing rational series and that the ceiling is unique.
      const logs = [3688879454113936302n, 3688879454113936303n];
      const rounds = logs.map((t) => (20000n * a * t + b * 10n ** 18n - 1n) / (b * 10n ** 18n));
      if (rounds[0] !== rounds[1]) throw Error("increase log precision");
      // Only a drawing uses a binary float. All text uses integers.
      const cost = Number((BigInt(n) * a * 10n ** 9n) / b) / 1e9;
      scores.push({
        n,
        witness,
        cost,
        bound: pretty(u, v, 6),
        charge: pretty(BigInt(n) * a, b, 3),
        rounds: rounds[0],
      });
    }
    return scores;
  }

  function blocks(n) {
    const all = scoreTable(),
      selected = all[n - 132];
    const start = Math.min(621, Math.max(132, n - 20));
    const near = all.slice(start - 132, start - 132 + 41);
    const lo = Math.floor(Math.min(...near.map((d) => d.cost)));
    const hi = Math.ceil(Math.max(...near.map((d) => d.cost)));
    const X = (i, a, b) => 56 + (276 * (i - a)) / (b - a);
    let svg = "";
    function plot(data, top, bottom, min, max, ticks, title) {
      const x = (i) => X(i, data[0].n, data.at(-1).n);
      const y = (z) => bottom - ((bottom - top) * (z - min)) / (max - min);
      svg += label(8, top - 15, title, "ink", "start");
      for (const v of [min, max]) {
        svg += line(56, y(v), 332, y(v), "grid") + label(48, y(v) + 4.5, commas(v), "", "end");
      }
      for (const i of ticks) {
        svg += line(x(i), bottom, x(i), bottom + 4, "axis") + label(x(i), bottom + 20, i);
      }
      svg += line(x(n), top, x(n), bottom, "probe");
      svg += path(data.map((d) => [x(d.n), y(d.cost)]));
      if (data[0].n <= 260 && 260 <= data.at(-1).n)
        svg += dot(x(260), y(all[128].cost), 4, "cold");
      svg += box(x(n) - 5.2, y(selected.cost) - 5.2, 10.4, 10.4, "outline");
    }
    plot(all, 34, 81, 0, 2500, [132, 260, 400, 530, 661], "Range cost · all 530 lengths");
    plot(
      near,
      145,
      211,
      lo,
      hi,
      seq(5).map((i) => start + 10 * i),
      "Detail · 41 nearby lengths",
    );
    svg += label(193, 254, "Copies per block", "ink");
    const total = BigInt(n) * selected.rounds;
    const witness = `(${n - selected.witness}, ${selected.witness})`;
    return {
      svg,
      number: String(n),
      title: `At ${n} copies per block the range cost is ${selected.charge}. Its minimum over all lengths occurs at 260.`,
      headline: `${commas(total)} copies suffice`,
      detail: `${commas(selected.rounds)} independent blocks of ${n} copies each. ${n === 260 ? "This length minimizes the range cost." : "The best length for this guarantee is 260."}`,
      table: [
        [String(n)],
        [witness],
        [selected.bound],
        [selected.charge],
        [commas(selected.rounds)],
        [commas(total)],
      ],
    };
  }
  // The log weight is -log(1 + gamma(1-|x|)). The common factor
  // weight is its half-exponential. Choosing j=4 gives roots ±7/9.
  function weight(index, frozen) {
    const j = [4, 5, 6, 7, 11, 19][index];
    const gamma = ((j * j + 2) * (j * j + 2 - 4 * j)) / (4 * j * j);
    const gammaText = fraction((j * j + 2) * (j * j + 2 - 4 * j), 4 * j * j);
    const d = frozen ? 4 : j,
      r = 2 / (d * d);
    const root = (1 - r) / (1 + r),
      rootText = fraction(d * d - 2, d * d + 2);
    const endpointOnly = frozen && j !== 4;
    const touch = (d * d + 2 - 4 * d) / (d * d + 2);
    const hits = endpointOnly ? [-1, 1] : [-1, -touch, touch, 1];
    const touchText = fraction(d * d + 2 - 4 * d, d * d + 2);
    const norm = fraction(2, d * d);
    const X = (x) => 192 + 141 * x;
    const Y = (y) => 90 - 48 * y;
    const H = (y) => 210 - (55 * y) / r;
    const inputs = [
      ...seq(181).map((i) => -Math.cos((i * Math.PI) / 180)),
      0,
      -root,
      root,
      ...hits,
    ].sort((a, b) => a - b);
    const curves = inputs.map((x) => {
      const u = (1 + x) / 2,
        w = Math.sqrt(1 + gamma * (1 - Math.abs(x)));
      return [x, Math.abs(1 - (1 + r) * u) / w, Math.abs((1 + r) * u - r) / w];
    });
    let svg = line(9, 14, 32, 14, "trace") + label(40, 19, "First factor", "ink", "start");
    svg +=
      line(181, 14, 204, 14, "alternative") + label(212, 19, "Second factor", "ink", "start");
    for (const [v, y] of [
      ["0", Y(0)],
      ["1", Y(1)],
      ["0", H(0)],
      [norm, H(r)],
    ]) {
      svg += line(X(-1), y, X(1), y, "grid") + label(43, y + 4.5, v, "", "end");
    }
    svg += path(curves.map(([x, f]) => [X(x), Y(f)]));
    svg += path(
      curves.map(([x, , g]) => [X(x), Y(g)]),
      "alternative",
    );
    svg += dot(X(-1), Y(1), 4.4, "cold") + box(X(1) - 4.3, Y(1) - 4.3, 8.6, 8.6, "warm");
    svg += label(8, 133, "Weighted product", "ink", "start");
    svg += label(348, 133, endpointOnly ? "Two peaks" : "Four peaks", "ink", "end");
    svg += path(
      curves.map(([x, f, g]) => [X(x), H(f * g)]),
      "dotted",
    );
    for (const x of hits) svg += dot(X(x), H(r), 4.4, "cold");
    for (const [x, tag] of [
      [-1, "−1"],
      [0, "0"],
      [1, "1"],
    ]) {
      svg += label(X(x), Y(0) + 19, tag) + label(X(x), H(0) + 19, tag);
    }
    svg += label(192, 252, "Input x", "ink");
    const peak = endpointOnly
      ? "The product peaks at the endpoints alone."
      : `The other two product peaks occur at ±${touchText}.`;
    return {
      svg,
      title: `Roots ±${rootText}. Both weighted factor norms are one. The product norm is ${norm}. ${peak}`,
      headline: `Cost ${(d * d) / 2} · product norm ${norm}`,
      detail: `The roots are ±${rootText}. ${peak} ${endpointOnly ? "The stronger weight suppresses the interior peaks." : "This choice attains the quadratic worst case."}`,
      table: [
        [gammaText],
        [`±${rootText}`],
        ["1"],
        [norm],
        [String((d * d) / 2)],
        [String((j * j) / 2)],
      ],
    };
  }
  const views = { saving, blocks, weight };
  const view = (key, first, second = 0) => views[key](first, second);

  function mount(panel) {
    const form = panel.querySelector("form");
    const svg = panel.querySelector("svg");
    const headline = panel.querySelector("[data-readout]");
    const detail = panel.querySelector("[data-note]");
    const number = panel.querySelector("[data-number]");
    const cells = panel.querySelectorAll("[data-cell]");
    const value = (key) => Number(form.elements.namedItem(key)?.value || 0);
    function refresh() {
      const state = view(panel.dataset.experiment, value("first"), value("second"));
      svg.innerHTML = state.svg;
      svg.setAttribute("aria-label", state.title);
      if (number) number.textContent = state.number;
      for (const cell of cells) {
        const [i, j] = cell.dataset.cell.split("-");
        cell.textContent = state.table[i][j];
      }
      if (headline.textContent !== state.headline) headline.textContent = state.headline;
      if (detail.textContent !== state.detail) detail.textContent = state.detail;
    }
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    refresh();
    form.hidden = false;
  }

  if (typeof document !== "undefined")
    document.querySelectorAll("[data-proof-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount, cubic };
})();
