"use strict";

(() => {
  // The exact tree returned by profiles.learn on the eight-switch example.
  // At each node [bit mask, child for zero, child for one], a is the low bit.
  const tree = [4,[8,[16,[32,[64,[128,0,[1,0,[2,0,1]]],[1,[128,0,[2,0,1]],[2,[128,0,1],1]]],[1,[128,0,[64,0,1]],[2,[128,0,[64,0,1]],1]]],[1,[32,[128,0,[64,0,1]],[2,[64,[128,0,1],1],1]],[2,[32,[128,0,[64,0,1]],1],1]]],[1,[32,[128,0,[64,0,1]],[16,[128,0,[64,0,1]],1]],[2,[32,[128,0,[64,0,1]],[16,[128,0,[64,0,1]],1]],1]]],[1,[8,[32,[128,0,[64,0,1]],[16,[128,0,[64,0,1]],1]],[2,[16,[32,[64,[128,0,1],1],1],1],1]],[2,[8,[32,[128,0,[64,0,1]],[16,[128,0,[64,0,1]],1]],1],1]]];
  const letters = "abcdefgh";
  const names = (word) => [...letters].filter((key, i) => (word & (1 << i)) !== 0);
  const score = (a, b, c) => 4 - 3 * (a + b + c) - 3 * a * b + 5 * a * c + b * c;

  function result(x) {
    const a = x & 1, b = x >> 1 & 1, c = x >> 2 & 1;
    const p = score(a, b, c), q = score(a, c, b);
    const word = [a, b, c].join("");
    return {p, q, pq: p * q, word};
  }

  // Use half units throughout. Find the first underpriced change in
  // order of increasing number of flips.
  function prices(weights) {
    let all = 0, product = 0;
    for (const x of [1, 2, 4, 3, 5, 6, 7]) {
      const {p, q, pq} = result(x);
      const cost = weights.reduce((s, w, i) => s + ((x & (1 << i)) ? w : 0), 0);
      if (cost >= 2) continue;
      if (!all && (p < 0 || q < 0)) all = x;
      if (!product && pq < 0) product = x;
    }
    return {total: weights[0] + weights[1] + weights[2], all, product};
  }

  function follow(x) {
    const path = [];
    let node = tree, seen = 0;
    while (Array.isArray(node)) {
      const [bit, low, high] = node;
      path.push([letters[Math.log2(bit)], Boolean(x & bit)]);
      seen |= bit;
      node = x & bit ? high : low;
    }
    const lamp = [3, 12, 48, 192].some(pair => (x & pair) === pair && (x & ~pair));
    return {path, answer: Boolean(node), lamp, skip: names(255 ^ seen)};
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {result, prices, follow, tree};
    return;
  }

  const el = id => document.getElementById(id);
  const put = (id, text) => { el(id).textContent = text; };
  const costLabels = ["0", "½", "1", "1½", "2", "2½", "3"];
  const small = [...letters.slice(0, 3)];
  const signed = n => (n < 0 ? "−" : "+") + Math.abs(n);
  const toggle = (button, active, high, low) => {
    button.setAttribute("aria-pressed", String(active));
    button.querySelector("span").textContent = active ? high : low;
  };

  function showFlips(x) {
    const pair = result(x);
    put("word", pair.word);
    put("now", "At " + pair.word);
    for (const id of ["p", "q", "pq"]) {
      put(id, signed(pair[id]));
      el(id).toggleAttribute("data-negative", pair[id] < 0);
    }
    small.forEach((name, i) => {
      const on = Boolean(x & (1 << i));
      toggle(el("flip-" + name), on, "1", "0");
      el("dot-" + name).toggleAttribute("data-active", on);
    });
    for (const bits of ["ab", "ac", "bc"]) {
      el("edge-" + bits).toggleAttribute("data-active", names(x).join("") === bits);
    }
    const changed = pair.p < 0 ? "first" : "second";
    put("change", pair.pq < 0
      ? "Only the " + changed + " sign reversed. The product is negative."
      : pair.p < 0 ? "Both signs reversed. The product is still positive."
      : "Both signs are still positive. So is their product.");
  }

  function showCosts() {
    const weights = small.map(name => {
      const input = el("price-" + name);
      const w = Number(input.value);
      input.setAttribute("aria-valuetext", ["zero", "one half", "one"][w]);
      put("weight-" + name, costLabels[w]);
      return w;
    });
    const {total, all, product} = prices(weights);
    put("total", costLabels[total]);
    for (const [id, label, miss] of [["all", "Both signs", all], ["product", "Product sign", product]]) {
      el(id).toggleAttribute("data-miss", Boolean(miss));
      put(id, label + (miss ? " unprotected. Flipping " + names(miss).join(" and ") + " costs less than 1."
                            : " protected on all eight inputs."));
    }
  }

  function showLamp(x) {
    const outcome = follow(x);
    [...letters].forEach((name, i) => {
      toggle(el("lamp-" + name), Boolean(x & (1 << i)), "on", "off");
    });
    put("result", "Lamp " + (outcome.lamp ? "on" : "off") + " · Tree " + (outcome.answer ? "on" : "off"));
    el("trace").replaceChildren(...outcome.path.map(([letter, bit]) => {
      const item = document.createElement("li");
      item.textContent = letter + (bit ? " on" : " off");
      if (bit) item.setAttribute("data-on", "");
      return item;
    }));
    put("skip", outcome.skip.length ? "Skipped " + outcome.skip.join(", ") + "." : "The tree read all eight switches.");
  }

  function bits(prefix, keys, presets, show, initial) {
    let state = initial;
    const set = value => { state = value; show(state); };
    keys.forEach((key, i) => {
      el(prefix + key).addEventListener("click", () => set(state ^ (1 << i)));
    });
    for (const [id, value] of Object.entries(presets)) el(id).addEventListener("click", () => set(value));
    set(initial);
  }

  bits("flip-", small, {zero: 0, double: 6}, showFlips, 6);
  bits("lamp-", [...letters], {abc: 7, abe: 19, abg: 67}, showLamp, 7);
  small.forEach(name => el("price-" + name).addEventListener("input", showCosts));
  for (const [id, values] of [["single", [2, 0, 0]], ["equal", [1, 1, 1]]]) {
    el(id).addEventListener("click", () => {
      small.forEach((name, i) => { el("price-" + name).value = String(values[i]); });
      showCosts();
    });
  }
  showCosts();
  for (const id of ["flips-panel", "cost-panel", "lamp-panel"]) el(id).hidden = false;
})();
