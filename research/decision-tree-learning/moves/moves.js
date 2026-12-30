"use strict";
(() => {
  // The nine-bit example in the paper. The learner wrote this exact
  // 49-leaf tree. Bit numbers start at zero, with V in the low bit.
  const tree = [0,[1,[2,[3,[4,0,0],[4,0,0]],[3,[4,0,0],[4,0,0]]],[2,[3,[4,[8,0,1],[8,0,1]],[4,[8,0,1],[8,0,1]]],[3,[4,[8,0,1],[8,0,1]],[4,[8,0,1],[8,0,1]]]]],[1,[2,[3,[4,0,[7,0,1]],[4,[6,0,1],[6,[7,0,1],1]]],[3,[4,[5,0,1],[5,[7,0,1],1]],[4,[5,[6,0,1],1],1]]],[2,[3,[4,1,1],[4,1,1]],[3,[4,1,1],[4,1,1]]]]];
  const names = ["V", "U", "Line 1", "Line 2", "Line 3", "Sensor 1", "Sensor 2", "Sensor 3", "Y"];
  const begin = 1 + 4 + 64;
  const on = (x, i) => Boolean(x & (1 << i));
  function run(x) {
    let t = tree;
    const path = [];
    while (Array.isArray(t)) {
      const i = t[0];
      path.push(i);
      t = t[on(x, i) ? 2 : 1];
    }
    return {path, answer: t};
  }

  function device(x) {
    const u = on(x, 1), v = on(x, 0);
    if (u && v) return [1, "Both main switches are on."];
    if (!u && !v) return [0, "Both main switches are off."];
    if (u) return [Number(on(x, 8)), "Only U is on. The side sensor Y decides."];
    const lines = [1, 2, 3].filter(i => on(x, i + 1));
    if (!lines.length) return [0, "No line is selected."];
    if (lines.length === 3) return [1, "Selecting all three lines is enough."];
    const pass = lines.find(i => on(x, i + 4));
    if (pass) return [1, "Line " + pass + " is selected and its sensor is on."];
    return [0, lines.length === 1 ? "The sensor on line " + lines[0] + " is off."
                                : "Both selected sensors are off."];
  }

  function compare(p) {
    const amounts = [4*p, p+25, 100];
    const best = Math.min(...amounts);
    // When costs tie, prefer the smaller number of left bits.
    return {amounts, best, index: amounts.lastIndexOf(best),
            x: 26 + 2.4*p, y: 123 - .92*best};
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {run, names, tree, begin, device, compare};
    return;
  }
  const el = id => document.getElementById(id);
  const buttons = [...document.querySelectorAll("[data-bit]")];
  let value = begin;

  function render(word) {
    value = word;
    const {path, answer} = run(word);
    const [expected, explanation] = device(word);
    if (answer !== expected) throw Error("The learned tree disagrees with the device.");
    for (const button of buttons) {
      const high = on(word, Number(button.dataset.bit));
      button.setAttribute("aria-pressed", String(high));
      button.querySelector("span").textContent = high ? "✓ On" : "Off";
    }
    const label = answer ? "yes" : "no";
    el("answer").textContent = "Device " + label + " · Tree " + label;
    el("why").textContent = explanation;
    const steps = path.map(i => {
      const line = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = names[i];
      line.append(name, on(word, i) ? "on" : "off");
      return line;
    });
    el("trace").replaceChildren(...steps);
    el("trace-title").textContent = path.length + " questions asked";
    const ignored = names.slice(5).filter((_, i) => !path.includes(i+5));
    el("skip").textContent = "Skipped " + ignored.join(", ") + ".";
  }
  for (const button of buttons) {
    button.addEventListener("click", () => render(value ^ (1 << Number(button.dataset.bit))));
  }
  el("side").addEventListener("click", () => render((value & ~3) | 2 | 256));
  el("long").addEventListener("click", () => render(begin | 8));
  el("reset").addEventListener("click", () => render(begin));
  render(begin);
  el("device").hidden = false;

  function draw(p) {
    const {amounts, index, x, y} = compare(p);
    el("price").value = String(p);
    el("amount").textContent = String(p);
    ["left","both","right"].forEach((id, j) => {
      const field = el(id);
      field.textContent = String(amounts[j]);
      field.parentElement.toggleAttribute("data-wins", index === j);
    });
    const story = p === 75
      ? "The pair and the four right bits both cost 100. The tie rule keeps the set with fewer left bits."
      : [
        "Four left bits win. The pair still needs one expensive right bit.",
        "The pair wins. It takes one bit from each side, exposing switches A and B.",
        "Four right bits win. Even one left bit makes the pair more expensive."
      ][index];
    el("price-story").textContent = story;
    el("cursor").setAttribute("x1", x);
    el("cursor").setAttribute("x2", x);
    el("point").setAttribute("cx", x);
    el("point").setAttribute("cy", y);
  }
  el("price").addEventListener("input", e => draw(Number(e.target.value)));
  for (const button of document.querySelectorAll("[data-price]")) {
    button.addEventListener("click", () => draw(Number(button.dataset.price)));
  }
  draw(25);
  el("sweep").hidden = false;
})();
