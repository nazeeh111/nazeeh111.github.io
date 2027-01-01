/* The first example uses powers of 3/2. The second compares exact
 * products at rational probes. Coordinates are rounded only for display. */
"use strict";
(() => {
  const seq = (n) => Array.from({ length: n }, (_, i) => i);
  const coord = (x) => String(+x.toFixed(3));
  const text = (x, y, msg, cls = "", align = "middle") =>
    `<text x="${coord(x)}" y="${coord(y)}" class="${cls}" text-anchor="${align}">${msg}</text>`;
  const line = (x, y, u, v, cls = "guide") =>
    `<line x1="${coord(x)}" y1="${coord(y)}" x2="${coord(u)}" y2="${coord(v)}" class="${cls}"/>`;
  const rect = (x, y, w, h, cls) =>
    `<rect x="${coord(x)}" y="${coord(y)}" width="${coord(w)}" height="${coord(h)}" class="${cls}"/>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${coord(x)}" cy="${coord(y)}" r="${r}" class="${cls}"/>`;
  const graph = (key, title, description, body) =>
    `<title id="${key}-title">${title}</title><desc id="${key}-desc">${description}</desc>${body}`;
  const rows = (values) => values.map((v) => [String(v)]);
  const pretty = (s) => String(s).replace("-", "−");
  const labels = [1, 2, 3, 4, 5, 6, 7];
  const ways = [4, 18, 12, 1];
  function ratio(power) {
    const a = 3 ** Math.abs(power),
      b = 2 ** Math.abs(power);
    return power < 0 ? b + "/" + a : a + "/" + b;
  }
  const probes = (yes) => (yes ? "(−1, 1)" : "(1, −1)");

  function quota(count, d) {
    if (
      !Number.isInteger(count) ||
      count < 0 ||
      count > 3 ||
      !Number.isInteger(d) ||
      d < 0 ||
      d > 2
    )
      throw new RangeError(
        "Choose a negative count from 0 to 3 and a cutoff from 0 to 2.",
      );
    const cubic = labels.filter((j) => j <= count || (j > 3 && j <= 6 - count));
    const other = labels.filter((j) => !cubic.includes(j));
    // Each positive root contributes (3/2)^3 and each negative
    // root (3/2)^(-4) when the cubic is tested on the left.
    const scores = ways.map((_, j) => (j <= d ? 1 : -1) * (9 - 7 * j));
    const weakest = Math.min(...scores),
      weakRow = scores.indexOf(weakest);
    const answer = count <= d;
    const yes = ways.slice(0, d + 1).reduce((a, b) => a + b, 0);
    const number = String(count);
    const title = `Cubic labels ${cubic.join(", ")} · cutoff ${d}`;
    const description = `The cubic takes ${count} negative ${count === 1 ? "root" : "roots"}. The cutoff assigns ${yes} splits to the first test and ${35 - yes} to its reverse. The smallest test ratio is ${ratio(weakest)}.`;
    const headline =
      weakest > 0
        ? "All 35 splits cost at least 9/4"
        : "The cutoff leaves a bound of 1";
    const detail =
      `${answer ? "Yes" : "No"}. The selected split gives ${ratio(scores[count])} at ${probes(answer)}. ` +
      (weakest > 0
        ? "The 18 splits with one negative root attain 9/4."
        : `The test with ${weakRow} negative ${weakRow === 1 ? "root" : "roots"} gives ${ratio(weakest)}, below the automatic bound of 1.`);

    let body =
      text(76, 18, "3 roots at −65/97", "ink") +
      text(254, 18, "4 roots at 19/35", "ink");
    body += line(152, 6, 152, 70);
    for (const [i, x] of [28, 76, 124, 182, 230, 278, 326].entries()) {
      const selected = cubic.includes(i + 1);
      body += selected
        ? dot(x, 48, 15, "cubic")
        : rect(x - 14, 34, 28, 28, "quartic");
      body += text(x, 53, i + 1, selected ? "inverse" : "ink");
    }
    body += dot(37, 86, 6, "cubic") + text(51, 91, "Cubic f", "ink", "start");
    body +=
      rect(202, 80, 12, 12, "quartic") +
      text(222, 91, "Quartic g", "ink", "start");
    body += line(5, 106, 351, 106);
    body +=
      text(24, 129, "Neg.", "ink") +
      text(72, 129, "Ways", "ink") +
      text(133, 129, "Test", "ink");
    body +=
      text(223, 129, "× 1", "ink") + text(348, 129, "Ratio", "ink", "end");
    body += rect(4, 138 + 37 * count, 348, 34, "stripe");
    body += line(223, 137, 223, 284, "level");
    for (const [j, score] of scores.entries()) {
      const y = 155 + j * 37,
        end = 223 + score * 4.15;
      const cls = j === count ? "hot" : "ink";
      body +=
        text(24, y + 5, j, cls) +
        text(72, y + 5, ways[j], cls) +
        text(133, y + 5, probes(j <= d), cls);
      body += rect(
        Math.min(223, end),
        y - 7,
        Math.abs(end - 223),
        14,
        j === count ? "focusbar" : "bar",
      );
      body += text(348, y + 5, (1.5 ** score).toFixed(3), cls, "end");
      if (j === weakRow) body += line(end, y - 11, end, y + 11, "marker");
    }
    body += line(6, 155 + 37 * d + 18.5, 350, 155 + 37 * d + 18.5, "divider");
    body += text(8, 308, `Yes · ${yes} splits`, "ink", "start");
    body += text(
      348,
      308,
      `No · ${35 - yes} ${35 - yes === 1 ? "split" : "splits"}`,
      "ink",
      "end",
    );
    return {
      height: 318,
      number,
      title,
      description,
      headline,
      detail,
      svg: graph("quota", title, description, body),
      table: rows([
        cubic.join(", "),
        other.join(", "),
        ways[count],
        d,
        answer ? "Yes" : "No",
        probes(answer),
        ...scores.map(ratio),
        ratio(Math.abs(scores[count])),
        ratio(weakest),
        weakest > 0 ? ratio(weakest) : "1",
      ]),
    };
  }

  // Article, Figure 4. Use its rational second probe and the recorded
  // enclosure of H, the squared norm of the five-root polynomial.
  const yN = 41299451770408302884455325300748313443n;
  const yD = 78405967292040872591605322068937511520n;
  const Hlo = [313759360298005724463n, 4722366482869645213696n];
  const Hhi = [39219920037250715573n, 590295810358705651712n];
  const xN = -(13n * yD + 120n * yN),
    xD = 120n * yD + 256n * yN;
  const sites = [
    [-16n, 0n],
    [16n, 0n],
    [-14n, 1n],
    [-1n, 1n],
    [14n, 10n],
  ];
  const scaled = (n, d) =>
    sites.map(([a, h]) => (16n * n - a * d) ** 2n + h * d * d);
  const atY = scaled(yN, yD);
  // There are exactly 80 slider steps on either side of the crossing.
  function probe(tick) {
    const t = BigInt(Math.abs(tick)),
      edge = tick < 0 ? -34n : -26n;
    return [(80n - t) * 100n * xN + t * edge * xD, 8000n * xD];
  }
  function roundedRoot(p, q) {
    // Nearest millionth of sqrt(p/q), decided with integer squares.
    const v = 4_000_000_000_000n * p;
    let l = 0n,
      h = 1n;
    const above = (k) => (2n * k + 1n) ** 2n * q > v;
    while (!above(h)) h *= 2n;
    while (l < h) {
      const mid = (l + h) / 2n;
      if (above(mid)) h = mid;
      else l = mid + 1n;
    }
    return String(l / 1000000n) + "." + String(l % 1000000n).padStart(6, "0");
  }
  function sample(tick) {
    const [n, d] = probe(tick);
    const atX = scaled(n, d);
    // Bring both orientations to the same denominator. Use exact
    // comparisons to find the cheapest labelled pairs in each class.
    const denom = 256n ** 5n * d ** 6n * yD ** 6n;
    const values = [];
    for (let i = 1; i < 5; i++)
      for (let j = i + 1; j <= 5; j++) {
        const first = ![i, j].every((k) => [1, 3, 4].includes(k));
        let product = first ? d * d : yD * yD;
        for (let k = 1; k <= 5; k++)
          product *= ((k === i || k === j) === first ? atX : atY)[k - 1];
        values.push({ label: `{${i}, ${j}}`, first, product });
      }
    const cheapest = (first) => {
      const subset = values.filter((v) => v.first === first);
      return subset.reduce((a, b) => (a.product <= b.product ? a : b));
    };
    const yes = cheapest(true),
      no = cheapest(false);
    const winning = yes.product <= no.product ? yes : no;
    const names = values
      .filter((v) => v.product === winning.product)
      .map((v) => v.label);
    const amplitude = (v) => {
      const a = roundedRoot(v.product * Hhi[1], denom * Hhi[0]);
      const b = roundedRoot(v.product * Hlo[1], denom * Hlo[0]);
      if (a !== b) throw new Error("Insufficient precision for this value.");
      return a;
    };
    const strict = winning.product * Hhi[1] > denom * Hhi[0];
    if (!strict && winning.product * Hlo[1] > denom * Hlo[0])
      throw new Error("The full norm bounds do not decide strictness.");
    const pair = (label) => amplitude(values.find((v) => v.label === label));
    const x = Number(n) / Number(d);
    return {
      x,
      strict,
      names,
      yes: amplitude(yes),
      no: amplitude(no),
      minimum: amplitude(winning),
      left: pair("{2, 3}"),
      right: pair("{2, 4}"),
    };
  }
  const X = (x) => 44 + (x + 0.34) * 3575;
  const Y = (a) => 198 - (Number(a) - 0.8) * 320;
  let curves;
  function plot() {
    let s =
      text(8, 18, "Test ratio", "ink", "start") +
      text(348, 18, "y ≈ 0.526739", "ink", "end");
    for (let i = 8; i <= 13; i++) {
      const y = Y(i / 10);
      s +=
        line(44, y, 330, y, i === 10 ? "level" : "guide") +
        text(33, y + 4, (i / 10).toFixed(1), "", "end");
    }
    for (const j of [-34, -32, -30, -28, -26]) {
      const x = X(j / 100);
      s += line(x, 38, x, 198) + text(x, 219, pretty((j / 100).toFixed(2)));
    }
    s += text(187, 244, "First probe x", "ink");
    const points = seq(161).map((k) => sample(k - 80));
    for (const key of ["left", "right"]) {
      const coords = points
        .map((p) => coord(X(p.x)) + "," + coord(Y(p[key])))
        .join(" ");
      s += `<polyline class="${key}" points="${coords}"/>`;
    }
    s +=
      line(42, 270, 68, 270, "left") +
      text(77, 275, "Pair {2, 3}", "ink", "start");
    s +=
      line(196, 270, 222, 270, "right") +
      text(231, 275, "Pair {2, 4}", "ink", "start");
    return s;
  }
  function section(tick) {
    if (!Number.isInteger(tick) || tick < -80 || tick > 80)
      throw new RangeError("Unknown switch position.");
    const v = sample(tick);
    const number = pretty(v.x.toFixed(8));
    const title = `Two competing pairs at x = ${number}`;
    const headline = v.strict
      ? `Lower bound ≈ ${v.minimum}`
      : "Lower bound = 1";
    const key =
      v.names.length === 2
        ? "The two pairs tie"
        : `Pair ${v.names[0]} gives the smaller value`;
    const detail =
      `${key} at ${v.minimum}. ` +
      (v.strict
        ? `The reversed test has minimum ≈ ${v.no}.`
        : "The automatic bound of 1 is stronger.");
    const description = `Pair {2, 3} gives ${v.left} and pair {2, 4} gives ${v.right}. ${detail} Ratios are rounded to six places.`;
    if (!curves) curves = plot();
    const px = X(v.x);
    const body =
      curves + line(px, 31, px, 201, "probe") + dot(px, Y(v.minimum), 5, "pin");
    return {
      height: 289,
      title,
      number,
      headline,
      description,
      detail,
      svg: graph("switch", title, description, body),
      table: rows([
        number,
        (Number(yN) / Number(yD)).toFixed(8),
        v.left,
        v.right,
        v.names.join(" and "),
        v.yes,
        v.no,
        v.strict ? v.minimum : "1",
      ]),
    };
  }
  function view(key, tick, d) {
    if (key === "quota") return quota(tick, d);
    if (key === "switch") return section(tick);
    throw new RangeError("Unknown quota experiment.");
  }
  function mount(panel) {
    const form = panel.querySelector("form"),
      svg = panel.querySelector("svg");
    const first = form.elements.namedItem("first"),
      second = form.elements.namedItem("second");
    const headline = panel.querySelector("[data-readout]"),
      detail = panel.querySelector("[data-note]");
    const number = panel.querySelector("[data-number]"),
      cells = panel.querySelectorAll("[data-cell]");
    function refresh() {
      const state = view(
        panel.dataset.experiment,
        Number(first.value),
        second ? Number(second.value) : undefined,
      );
      svg.innerHTML = state.svg;
      svg.setAttribute("aria-label", state.title);
      number.textContent = state.number;
      first.setAttribute("aria-valuetext", state.number);
      for (const cell of cells) {
        const [i, j] = cell.dataset.cell.split("-");
        cell.textContent = state.table[i][j];
      }
      if (headline.textContent !== state.headline)
        headline.textContent = state.headline;
      if (detail.textContent !== state.detail)
        detail.textContent = state.detail;
    }
    const reset = form.elements.namedItem("crossing");
    if (reset)
      reset.addEventListener("click", () => {
        first.value = "0";
        refresh();
      });
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    refresh();
    form.hidden = false;
  }
  if (typeof document !== "undefined")
    document.querySelectorAll("[data-quota-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
