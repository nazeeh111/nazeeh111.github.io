// Read the 26-box example in peak-bits.md. Physical coordinates and
// areas use integers. The drawing is never an input to the decision.
(() => {
  "use strict";
  const W = 2860598462502n, H = 411563n, a = 19n, b = 27438n;
  const optimum = 2258328796832n;
  const lengths = [W, H, W, H].map(v => v.toString(2).length);
  const size = lengths.reduce((s, v) => s + v, 0);

  // Restrict this viewer to positive grids on this one pallet. The
  // mathematical verifier also permits empty rectangles of zero area.
  function read(bits) {
    if (typeof bits !== "string" || bits.length < 5 || bits.length > 5 + 26 * size ||
        /[^01]/.test(bits)) throw new Error("Invalid binary text");
    let offset = 0;
    function field(n) {
      const start = offset;
      offset += n;
      return bits.slice(start, offset);
    }
    const k = parseInt(field(5), 2);
    if (k > 26 || bits.length !== 5 + k * size) throw new Error("Inconsistent header");
    const grids = [];
    let total = 0n, pairs = 0;
    for (let i = 1; i <= k; ++i) {
      const start = offset + 1, fields = lengths.map(field);
      const [x, y, w, h] = fields.map(s => BigInt("0b" + s));
      if (!w || !h || x + w > W || y + h > H) throw new Error("Invalid box");
      const [u, v] = w % a === 0n && h % b === 0n ? [a, b] : [b, a];
      if (w % u || h % v) throw new Error("Nonintegral grid");
      for (const g of grids) {
        if (g.x + g.w > x && x + w > g.x && g.y + g.h > y && y + h > g.y)
          throw new Error("Grid interiors overlap");
        ++pairs;
      }
      const cols = w / u, rows = h / v, count = cols * rows;
      grids.push({i, x, y, w, h, u, v, cols, rows, count, first: total + 1n,
                  last: total + count, fields, start, end: offset});
      total += count;
    }
    return {grids, total, pairs, waste: W * H - total * a * b};
  }

  function locate(grids, n) {
    if (typeof n !== "bigint" || n < 1n) throw new RangeError("Invalid tile number");
    const g = grids.find(v => v.last >= n);
    if (!g) throw new RangeError("Beyond last tile");
    const q = n - g.first;
    const col = q % g.cols, row = q / g.cols;
    return {g, col, row, left: g.x + col * g.u, bottom: g.y + row * g.v};
  }

  function display(root) {
    const el = id => root.getElementById("peak-" + id);
    const {grids, total, pairs, waste} = read(el("stream").textContent);
    if (total !== optimum || grids.length !== 26) throw new Error("Unexpected packing");
    const fmt = v => v.toLocaleString("en-US");
    const say = (id, s) => { el(id).textContent = s; };
    const tile = el("tile"), range = el("grid");
    function show(n) {
      const {g, col, row, left, bottom} = locate(grids, n);
      for (const item of grids)
        el("box-" + item.i).classList.toggle("selected", item.i === g.i);
      range.value = String(g.i);
      tile.value = String(n);
      tile.removeAttribute("aria-invalid");
      say("error", "");
      say("number", g.i);
      say("interval", "Bits " + g.start + "–" + g.end);
      say("capacity", fmt(g.cols) + " columns × " + fmt(g.rows) +
          (g.rows === 1n ? " row" : " rows") + " = " + fmt(g.count) + " tiles");
      say("orientation", fmt(g.u) + " × " + fmt(g.v));
      say("address", "Tile " + fmt(n) + " is in grid " + g.i + ", column " +
        fmt(col + 1n) + ", row " + fmt(row + 1n) + ". Its lower left corner is (" +
        fmt(left) + ", " + fmt(bottom) + ").");
      [g.x, g.y, g.w, g.h].forEach((x, i) => {
        say("value-" + i, fmt(x));
        say("bits-" + i, g.fields[i]);
      });
    }
    function jumpToGrid(i) { show(grids[i - 1].first); }
    for (const g of grids)
      el("box-" + g.i).addEventListener("click", () => jumpToGrid(g.i));
    range.addEventListener("input", () => jumpToGrid(Number(range.value)));
    el("lookup").addEventListener("submit", e => {
      e.preventDefault();
      const digits = tile.value.trim();
      if (!/^[0-9]{1,13}$/.test(digits) || BigInt(digits) < 1n || BigInt(digits) > total) {
        tile.setAttribute("aria-invalid", "true");
        say("error", "Enter a whole number from 1 to " + fmt(total) + " without commas.");
        tile.focus();
        return;
      }
      show(BigInt(digits));
    });
    el("first").addEventListener("click", () => show(1n));
    el("last").addEventListener("click", () => show(total));
    say("status", "Checked all " + pairs + " pairs. The grids leave " +
        fmt(waste) + " square units unused.");
    jumpToGrid(3);
    el("controls").hidden = el("lookup").hidden = false;
    el("map").classList.add("ready");
  }
  if (typeof module !== "undefined" && module.exports) module.exports = {read, locate, display};
  if (typeof document !== "undefined" && document.getElementById("peak-stream")) display(document);
})();
