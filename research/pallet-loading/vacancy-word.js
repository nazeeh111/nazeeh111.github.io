// The eight grids put the Fig. 1 arrangement at any interior multiple of 12.
(() => {
  "use strict";
  const get = name => document.getElementById("vacancy-word-" + name);
  const controls = get("controls");
  if (!controls) return;
  const buttons = controls.querySelectorAll("[data-vacancy-height]");
  const slider = get("column");
  const ns = "http://www.w3.org/2000/svg";
  const colors = ["#92ced2", "#f7dfac"];
  const W = 649;
  let height = 25;

  // Each grid is [left, bottom, tile width, tile height, columns, rows].
  // The two 13-high bands stop on opposite sides of the selected column.
  function packing(H, x) {
    const right = W - 1 - x;
    const grids = [
      [0, 0, 3, 4, x / 3, 1], [0, 4, 4, 3, x / 4, 3],
      [x + 1, H - 13, 3, 4, right / 3, 1], [x + 1, H - 9, 4, 3, right / 4, 3]
    ];
    if (H === 25) {
      // In each 12-high band take 9 units at the outer wall.
      // This leaves a multiple of four next to the gap.
      grids.push(
        [0, 13, 3, 4, 3, 3], [9, 13, 4, 3, (x - 8) / 4, 4],
        [x, 0, 4, 3, (right - 8) / 4, 4], [W - 9, 0, 3, 4, 3, 3]
      );
    }
    const count = grids.reduce((n, g) => n + g[4] * g[5], 0);
    const empty = W * H - 12 * count;
    return {H, x, grids, count, empty, target: Math.floor(W * H / 12)};
  }

  // These two boards have area remainder one. A single vacancy has
  // exactly five fields. In this family both signed residue codes are 0.
  function matches(state, word) {
    if (!/^[01]{10}$/.test(word)) return false;
    const [runs, mod3, mod4, span, cells] = word.match(/../g).map(v => parseInt(v, 2));
    return runs === 1 && span === 1 && cells === 1 && mod3 === 0 && mod4 === 0
      && state.x % 12 === 0 && state.empty === cells && state.count === state.target;
  }

  function piece(tag, attrs, text) {
    const node = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function draw(state) {
    const {H, x, grids, empty} = state;
    const floor = 30 + H * 12;
    const map = get("map");
    const tiles = [], marks = [];
    const label = (at, y, value, size) => marks.push(piece("text",
      {x: at, y, "font-size": size}, String(value)));
    for (const side of [0, 1]) {
      const column = x + (side ? 1 : -1);
      label(side ? 212 : 60, 19, "Column " + column, 16);
      for (const [left, low, w, h, across, up] of grids) {
        const i = Math.floor((column - left) / w);
        if (i < 0 || i >= across) continue;
        for (let j = 0; j < up; j++) {
          tiles.push(piece("rect", {x: left + i * w - x, y: low + j * h,
            width: w, height: h, fill: colors[side]}));
        }
      }
      const lengths = H === 13 ? [13] : (side ? [12, 13] : [13, 12]);
      let y = floor;
      for (const length of lengths) {
        const top = y - 12 * length;
        const start = side ? 196 : 76, leg = side ? 8 : -8;
        marks.push(piece("path", {d: "M" + start + " " + y + "h" + leg +
          "V" + top + "h" + (-leg), stroke: "currentColor", "stroke-width": 1.5, fill: "none"}));
        label(side ? 233 : 39, (top + y) / 2 + 6, length, 19);
        y = top;
      }
    }
    for (let j = 0; j < empty; j++) {
      tiles.push(piece("rect", {x: 0, y: empty === 1 ? 12 : j,
        width: 1, height: 1, fill: "#a52740", stroke: "#fff", "stroke-width": .1}));
    }
    // The arrowheads indicate the centers of the three actual columns.
    marks.push(piece("path", {d: "M110 16H124V24 M162 16H148V24",
      stroke: "currentColor", "stroke-width": 1.5, fill: "none"}));
    marks.push(piece("path", {d: "M120 23h8l-4 6Z M144 23h8l-4 6Z"}));
    marks.push(piece("path", {d: "M130 " + (floor + 11) + "l6 -8 6 8Z"}));
    label(136, floor + 31, "Column " + x, 16);
    get("tiles").setAttribute("transform", "translate(130 " + floor + ") scale(12 -12)");
    get("tiles").replaceChildren(...tiles);
    get("marks").replaceChildren(...marks);
    map.setAttribute("viewBox", "0 0 272 " + (floor + 38));
    map.setAttribute("height", floor + 38);
    const description = H === 25
      ? "From bottom to top the left stacks are 13 and 12 high, the right stacks 12 and 13. Only row 12 is empty in column "
      : "Both neighbors have one stack 13 high. All 13 cells are empty in column ";
    map.setAttribute("aria-label", description + x + ".");
  }

  function show() {
    const state = packing(height, Number(slider.value));
    const {H, x, target, count} = state;
    get("number").textContent = String(x);
    draw(state);
    const format = n => n.toLocaleString("en-US");
    // The range already announces its value. Update the live result only
    // when the height changes.
    if (get("area").dataset.height === String(H)) return;
    for (const b of buttons) {
      b.setAttribute("aria-pressed", String(Number(b.dataset.vacancyHeight) === H));
    }
    get("area").dataset.height = String(H);
    get("area").textContent = W + " × " + H + " = " + format(target) + " × 12 + 1";
    get("answer").textContent = count === target
      ? format(count) + " tiles fit."
      : format(count) + " tiles fit. " + format(target) + " cannot.";
    get("why").textContent = count === target
      ? "The two stacks of height 12 reach into the middle column from opposite sides. One square stays empty in row 12."
      : "This packing leaves 13 empty squares in one column. That’s 12 more than the word allows, exactly the area of one tile.";
    const word = get("code").textContent.replace(/\s/g, "");
    get("verdict").textContent = (matches(state, word) ? "Accepted for " : "Rejected for ") + format(target) + " tiles";
  }

  for (const button of buttons) button.addEventListener("click", () => {
    height = Number(button.dataset.vacancyHeight);
    show();
  });
  slider.addEventListener("input", show);
  slider.addEventListener("change", show);
  show();
  controls.hidden = false;
})();
