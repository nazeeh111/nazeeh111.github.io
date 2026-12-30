// The marks and 35 runs in "What degree tests miss in pallet loading".
// All cell indices and tile starts use a lower-left origin. Price and
// fractional load are integers in sevenths throughout this example.
(() => {
  "use strict";
  const W = 137, H = 30;

  function marked(x, y) {
    if (y >= 15) return marked(W - 1 - x, H - 1 - y);
    const r = x % 9;
    return (y === 6 && r >= 2) || (y === 8 && r < 2) ||
           (y === 13 && r >= 3 && r <= 7) || (y === 14 && r === 2);
  }

  // Return positions relative to the tile for the enlarged diagram.
  function underTile(x, y, w) {
    const h = 16 - w;
    if (![7, 9].includes(w) || !Number.isInteger(x) || !Number.isInteger(y) ||
        x < 0 || y < 0 || x + w > W || y + h > H) throw new RangeError("Tile outside pallet");
    const marks = [];
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (marked(x + i, y + j)) marks.push([i, j]);
      }
    }
    return marks;
  }

  // Each line gives tile width, bottom and a list of [left, count, weight].
  const runs = [
    [9, 0,  [[0,15,5], [0,12,1], [0,6,1], [110,3,1]]],
    [9, 7,  [[0,9,2], [0,6,3], [56,9,1], [82,3,2], [91,2,1], [110,3,1]]],
    [9, 9,  [[56,9,1]]],
    [9, 14, [[0,9,3], [0,6,2], [82,3,2], [92,5,1]]],
    [9, 16, [[0,6,2], [56,9,3], [56,4,1], [110,3,2]]],
    [9, 23, [[0,6,2], [56,9,4], [77,2,1], [110,3,2]]],
    [7, 0,  [[54,8,1], [109,4,1]]],
    [7, 7,  [[0,13,1], [0,8,1], [54,4,2], [81,8,2], [109,4,2]]],
    [7, 14, [[81,8,1]]],
    [7, 21, [[0,11,1], [0,8,4], [54,8,2], [95,6,1]]]
  ].flatMap(([w,y,groups]) => groups.map(([x,k,c]) => ({x,y,w,h:16-w,k,c})));

  function prefix(n) {
    if (!Number.isInteger(n) || n < 1 || n > runs.length) throw new RangeError("Invalid run");
    const load = new Uint8Array(W * H);
    let total = 0, peak = 0;
    for (const {x,y,w,h,k,c} of runs.slice(0, n)) {
      total += k * c;
      for (let j = y; j < y + h; j++) {
        for (let i = x; i < x + k * w; i++) {
          const cell = W * j + i;
          load[cell] += c;
          if (load[cell] > 7) throw new Error("Cell load exceeded one");
          peak = Math.max(peak, load[cell]);
        }
      }
    }
    return {total, peak, load};
  }

  // Draw the constant stretches of each row in one path per load.
  function shading(load) {
    const areas = Array(8).fill("");
    for (let j = 0; j < H; j++) {
      const offset = W * j;
      for (let i = 0, next; i < W; i = next) {
        const value = load[offset + i];
        next = i + 1;
        while (next < W && load[offset + next] === value) ++next;
        if (value) areas[value] += "M" + i + " " + j + "H" + next + "v1H" + i + "z";
      }
    }
    return areas;
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {marked, underTile, runs, prefix, shading};
    return;
  }
  const by = id => document.getElementById("one-" + id);
  if (!by("viewer")) return;

  const col = by("x"), row = by("y"), run = by("run");
  const buttons = by("turn").querySelectorAll("button");
  let width = 7;
  const position = (rect, x, y, w, h) => {
    for (const [name, value] of Object.entries({x, y, width:w, height:h}))
      rect.setAttribute(name, value);
  };

  function showTile() {
    const w = width, h = 16 - w;
    // A turn near the right or top edge moves the tile just far enough to fit.
    if (Number(col.value) > W - w) col.value = W - w;
    if (Number(row.value) > H - h) row.value = H - h;
    col.max = W - w;
    row.max = H - h;
    const x = Number(col.value), y = Number(row.value);
    const cells = underTile(x, y, w);
    for (const button of buttons)
      button.setAttribute("aria-pressed", String(Number(button.value) === w));
    by("column").textContent = x;
    by("row").textContent = y;
    position(by("select"), x, y, w, h);
    position(by("frame"), x, y, w, h);

    // Keep both orientations on a common scale, centered in the close-up.
    by("zoom").setAttribute("viewBox", [(w-10)/2, (h-10)/2, 10, 10].join(" "));
    by("zoom-layer").setAttribute("transform", "translate(0 " + h + ") scale(1 -1)");
    position(by("zoom-paper"), 0, 0, w, h);
    by("dots").setAttribute("d", cells.map(([i,j]) => "M"+i+" "+j+"h1v1h-1z").join(""));
    let lines = "";
    for (let i = 1; i < w; i++) lines += "M" + i + " 0v" + h;
    for (let j = 1; j < h; j++) lines += "M0 " + j + "h" + w;
    by("lines").setAttribute("d", lines);
    const perRow = Array(h).fill(0);
    for (const [,j] of cells) perRow[j]++;
    by("zoom-desc").textContent = "Marks per row from the bottom up, " + perRow.join(", ") + ".";
    by("amount").textContent = cells.length + " marks";
    by("origin").textContent = w + " × " + h + " at (" + x + ", " + y + ")";
    by("price").textContent = "Tile price " + cells.length + "/7";
  }

  function showRun() {
    const n = Number(run.value);
    const {total, peak, load} = prefix(n);
    const {x, y, w, h, k, c} = runs[n - 1];
    const areas = shading(load);
    for (let i = 1; i <= 7; i++) by("level-" + i).setAttribute("d", areas[i]);
    let outline = "";
    for (let i = 0; i < k; i++)
      outline += "M" + (x+i*w) + " " + y + "h" + w + "v" + h + "h-" + w + "z";
    by("last-run").setAttribute("d", outline);
    by("run-index").textContent = n + " of " + runs.length;
    by("progress").textContent = "Total weight " + total + "/7 · Highest cell load " + peak + "/7";
    by("start").textContent = "Group " + n + " starts at (" + x + ", " + y +
      ") and adds " + k + " tiles of size " + w + " × " + h + ", each of weight " + c + "/7.";
  }

  for (const button of buttons)
    button.addEventListener("click", () => { width = Number(button.value); showTile(); });
  col.addEventListener("input", showTile);
  row.addEventListener("input", showTile);
  run.addEventListener("input", showRun);
  showTile();
  showRun();
  by("viewer").hidden = false;
  by("weighted").hidden = false;
  by("cursor").setAttribute("visibility", "visible");
  by("select").setAttribute("visibility", "visible");
})();
