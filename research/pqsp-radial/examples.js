/* Section 14. A location at index i is i/1920 from its endpoint.
 * Each marker counts one occurrence unless a multiplicity is written.
 * The three fixed ratios are the certified truncations in bands-table.tex. */
"use strict";
(() => {
  const names = ["Grid", "Left closer", "Right closer"];
  const records = ["1.787524074548", "2.310977552113", "1.247330112826"];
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
  const F = (x, y) => dot(x, y, 4.8, "first");
  const G = (x, y) => rect(x - 4.5, y - 4.5, 9, 9, "second");
  const X = (i) => 24 + 22 * (i - 1);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const ratio = (i) => {
    const g = gcd(i, 1920);
    return i / g + "/" + 1920 / g;
  };
  // At fixed counts, the first factor takes the smallest coordinates
  // on both bands. Increasing inward distance reverses order on the right.
  function assignment(mode) {
    const band = (left) =>
      seq(15).map((rank) => {
        const i = rank + 1;
        if (mode !== 0) {
          const point = left === (mode === 1) ? 1 : 15;
          return i === point ? [left ? 16 : 15, 15] : [0, 0];
        }
        if (left) return i <= 8 ? [2, 0] : [0, i === 15 ? 3 : 2];
        return i < 8 ? [0, 2] : i === 8 ? [1, 1] : [2, 0];
      });
    return [band(true), band(false)];
  }
  function counts(row, tick) {
    const f = row.slice(0, tick).reduce((s, [x]) => s + x, 0);
    const g = row.slice(0, tick).reduce((s, [, y]) => s + y, 0);
    return [f, g, f + g];
  }
  function diagram(mode, tick, rows, totals) {
    let svg = "";
    for (const [side, row] of rows.entries()) {
      const y = side ? 130 : 54;
      svg += text(9, y - 35, side ? "Right +1" : "Left −1", "ink", "start");
      svg += text(
        347,
        y - 35,
        totals[side][2] + " of " + (side ? 30 : 31) + " inside",
        "hot",
        "end",
      );
      svg += rect(13, y - 24, 22 * tick, 48, "inside");
      for (const [rank, [f, g]] of row.entries()) {
        const x = X(rank + 1);
        svg += line(x, y - 23, x, y + 23);
        if (f + g === 0) continue;
        if (mode === 0) {
          for (let i = 0; i < f + g; i++) {
            const h = y + 15 * (i - (f + g - 1) / 2);
            svg += (i < f ? F : G)(x, h);
          }
        } else {
          svg += F(x, y - 11) + G(x, y + 11);
          // Keep multiplicities clear of the moving radius marker.
          svg +=
            dot(108, y - 40, 4.8, "first key") +
            text(118, y - 35, "× " + f, "ink", "start");
          svg +=
            rect(161.5, y - 44.5, 9, 9, "second key") +
            text(176, y - 35, "× " + g, "ink", "start");
        }
      }
      svg += line(X(tick) + 10, y - 24, X(tick) + 10, y + 24, "probe");
    }
    for (const i of [1, 4, 8, 12, 15]) svg += text(X(i), 174, i);
    svg += text(178, 195, "Distance index i", "ink");
    svg += F(38, 216) + text(51, 221, "Factor F", "ink", "start");
    svg += G(224, 216) + text(237, 221, "Factor G", "ink", "start");
    svg += line(8, 236, 348, 236);
    svg +=
      text(8, 256, "Root pattern", "ink", "start") +
      text(348, 256, "Best cost", "ink", "end");
    for (const [i, name] of names.entries()) {
      const y = 278 + i * 30,
        active = i === mode,
        value = Number(records[i]);
      if (active) svg += rect(4, y - 13, 348, 26, "inside");
      svg += text(9, y + 5, name, active ? "hot" : "ink", "start");
      svg += rect(118, y - 6, 54 * value, 12, active ? "focusbar" : "bar");
      svg += text(347, y + 5, value.toFixed(6), active ? "hot" : "ink", "end");
    }
    svg += line(118, 266, 118, 348, "level");
    return svg;
  }
  function view(key, tick, mode) {
    if (
      key !== "radial" ||
      !Number.isInteger(tick) ||
      tick < 1 ||
      tick > 15 ||
      !Number.isInteger(mode) ||
      mode < 0 ||
      mode > 2
    )
      throw new RangeError(
        "Choose a distance index from 1 to 15 and one of the three patterns.",
      );
    const rows = assignment(mode),
      totals = rows.map((r) => counts(r, tick));
    const [[fl, gl, nl], [fr, gr, nr]] = totals;
    const name = names[mode],
      number = String(tick);
    const headline = `Best cost ≈ ${Number(records[mode]).toFixed(6)}`;
    const detail = `Within ${ratio(tick)} of the ends, the left count is ${nl} and the right count is ${nr}. Factor F receives ${fl + fr} of these roots and G receives ${gl + gr}.`;
    const title = `${name} · distance index ${tick} of 15`;
    const description = `${detail} In the full bands F takes 16 left and 15 right. G takes 15 on each side. ${headline}.`;
    const svg =
      `<title id="radial-title">${title}</title><desc id="radial-desc">${description}</desc>` +
      diagram(mode, tick, rows, totals);
    return {
      title,
      description,
      number,
      headline,
      detail,
      height: 357,
      svg,
      table: [
        name,
        number,
        ratio(tick),
        fl,
        gl,
        nl,
        fr,
        gr,
        nr,
        fl + fr,
        gl + gr,
        records[mode],
      ].map((x) => [String(x)]),
    };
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
      const v = view(
        panel.dataset.experiment,
        Number(first.value),
        Number(second.value),
      );
      svg.innerHTML = v.svg;
      svg.setAttribute("aria-label", v.title);
      number.textContent = v.number;
      first.setAttribute("aria-valuetext", v.number);
      for (const cell of cells) {
        const [i, j] = cell.dataset.cell.split("-");
        cell.textContent = v.table[i][j];
      }
      if (headline.textContent !== v.headline)
        headline.textContent = v.headline;
      if (detail.textContent !== v.detail) detail.textContent = v.detail;
    }
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    refresh();
    form.hidden = false;
  }
  if (typeof document !== "undefined")
    document.querySelectorAll("[data-radial-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
