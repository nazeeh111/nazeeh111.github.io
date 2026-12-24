"use strict";

// Exact enumeration for the three small functions in section 7.2.
// Coordinate zero corresponds to the low bit of a conjunction mask.
(() => {
  const cases = [
    {
      n: 6, root: 3, terms: [28, 42, 50, 52, 57],
      lesson: "Bits 3, 4 and 5 all leave the immediate bound unchanged. Only 4 and 5 allow a 12-leaf tree."
    },
    {
      n: 6, root: 4, terms: [27, 28, 39, 43, 45, 46, 50, 53],
      lesson: "Bit 4 alone minimizes the immediate increase. Starting with bit 5 saves a leaf."
    },
    {
      n: 7, root: 5, terms: [7, 11, 19, 37, 38, 41, 44, 52, 56, 70, 73, 76, 84, 88, 96],
      lesson: "Moving a 1 from bit 6 to bit 5 can only raise or preserve the answer. Bit 6 is still the unique best first test."
    }
  ];

  function analyze(example) {
    const { n, terms } = example;
    const full = (1 << n) - 1;
    const value = x => Number(terms.some(t => (t & x) === t));
    const cache = new Map();
    function solve(known, ones) {
      const key = known * (full + 1) + ones;
      if (cache.has(key)) return cache.get(key);
      const free = full ^ known;
      const lower = value(ones);
      if (lower === value(ones | free)) {
        return { label: lower, cost: 1, count: 1 };
      }
      let count = 0;
      // Every minimal 1 and maximal 0 passes all favorable one-bit deletions.
      for (let x = 0; x <= full; ++x) {
        if ((x & known) !== ones) continue;
        const b = value(x);
        let favorable = free & (b ? x : full ^ x);
        while (favorable) {
          const bit = favorable & -favorable;
          if (value(x ^ bit) === b) break;
          favorable ^= bit;
        }
        if (!favorable) count++;
      }
      const choices = [];
      for (let i = 0; i < n; ++i) {
        const bit = 1 << i;
        if (!(free & bit)) continue;
        const low = solve(known | bit, ones);
        const high = solve(known | bit, ones | bit);
        choices.push({ i, low, high, cost: low.cost + high.cost,
                       delta: low.count + high.count - count });
      }
      const best = choices.reduce((a, b) => a.cost <= b.cost ? a : b);
      const result = { count, choices, best, cost: best.cost };
      cache.set(key, result);
      return result;
    }
    return solve(0, 0);
  }

  function walk(choice, word) {
    const steps = [];
    while (true) {
      const b = (word >> choice.i) & 1;
      steps.push([choice.i, b]);
      const child = b ? choice.high : choice.low;
      if (child.label !== undefined) return { steps, label: child.label };
      choice = child.best;
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { cases, analyze, walk };
    return;
  }
  const id = x => document.getElementById("split-" + x);
  const lab = id("lab");
  if (!lab) return;
  const variable = i => "x" + "₀₁₂₃₄₅₆"[i];
  const cell = (row, value, tag = "td") => {
    const td = document.createElement(tag);
    row.append(td);
    if (typeof value === "string" || typeof value === "number") td.textContent = value;
    else td.append(value);
    return td;
  };
  let result, chosen, n;
  function showPath() {
    const bits = Array.from(id("word").querySelectorAll("input"));
    const x = bits.reduce((word, el, i) => word + (el.checked ? 1 << i : 0), 0);
    const { steps, label } = walk(chosen, x);
    bits.forEach((input, i) => {
      input.nextElementSibling.textContent = variable(i) + " = " + Number(input.checked);
      input.parentElement.classList.toggle("read", steps.some(step => step[0] === i));
    });
    const path = steps.map(([i, b]) => variable(i) + " = " + b).join(" → ");
    id("path").textContent = path + " → output " + label;
    id("length").textContent = steps.length + " of " + n + " bits read";
  }
  function select(i) {
    chosen = result.choices[i];
    for (const [j, row] of Array.from(id("rows").rows).entries()) {
      row.classList.toggle("current", j === i);
      row.querySelector("input").checked = j === i;
    }
    const gap = chosen.cost - result.cost;
    id("name").textContent = variable(i);
    id("left").textContent = chosen.low.cost;
    id("right").textContent = chosen.high.cost;
    id("total").textContent = chosen.cost;
    id("verdict").textContent = gap === 0 ? "Optimal first test" :
      gap + (gap === 1 ? " extra leaf" : " extra leaves");
    id("verdict").classList.toggle("optimal", gap === 0);
    id("spoken").textContent = "Bit " + i + " first gives " + chosen.low.cost +
      " leaves on zero and " + chosen.high.cost + " on one. " + id("verdict").textContent + ".";
    showPath();
  }
  function changeCase() {
    const example = cases[Number(id("choice").value)];
    n = example.n;
    result = analyze(example);
    id("bound").textContent = result.count;
    id("minimum").textContent = result.cost;
    id("lesson").textContent = example.lesson;
    id("terms").textContent = example.terms.map(t => Array.from({length: n}, (_, i) => i)
      .filter(i => t & (1 << i)).map(variable).join("")).join(" ∨ ");
    const rows = id("rows");
    rows.replaceChildren();
    id("word").replaceChildren();
    for (const {i, delta, cost} of result.choices) {
      const row = rows.insertRow();
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.name = "first-bit";
      radio.type = "radio";
      radio.value = i;
      radio.setAttribute("aria-label", "Bit " + i + " first");
      radio.addEventListener("change", () => select(i));
      label.append(radio, variable(i));
      cell(row, label, "th").scope = "row";
      cell(row, delta ? "+" + delta : "0");
      cell(row, cost);
      cell(row, cost === result.cost ? "Best" : "+" + (cost - result.cost));
      if (cost === result.cost) row.classList.add("best");
      const signal = document.createElement("label");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = [1, 3, 4, 6].includes(i);
      check.setAttribute("aria-label", "Input bit " + i);
      check.addEventListener("change", showPath);
      signal.append(check, document.createElement("span"));
      id("word").append(signal);
    }
    select(example.root);
  }
  id("choice").addEventListener("change", changeCase);
  changeCase();
  lab.hidden = false;
})();
