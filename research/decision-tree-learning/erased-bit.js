"use strict";

// Inputs use the usual written order. The leftmost bit is bit 1.
function compareReplies(read, limit) {
  const directions = [4, 2, 1];
  const replies = [];
  function ask(input) {
    const value = read(input);
    if (value !== 0 && value !== 1) throw new TypeError("A reply must be a bit.");
    replies.push({input, value});
    return value;
  }
  const candidates = directions.map((mask, index) =>
    ({mask, bit: index + 1, value: ask(mask)}));
  const steps = [];
  const pool = candidates.slice();
  while (true) {
    const a = pool[0];
    const b = pool.find(c => c.value !== a.value);
    if (!b) return {result: a.value, candidates, steps, replies};
    const pair = a.mask | b.mask;
    if (replies.length >= limit) return {next: pair, candidates, steps, replies};
    const value = ask(pair);
    const [drop, other] = value === a.value ? [a, b] : [b, a];
    pool.splice(pool.indexOf(drop), 1);
    steps.push({pair, value, drop, other});
  }
}

if (typeof module !== "undefined") module.exports = {compareReplies};

if (typeof document !== "undefined") {
  const root = document.getElementById("erasure-example");
  if (root) {
    const table = document.getElementById("erasure-table");
    const ask = document.getElementById("erasure-ask");
    const cells = document.getElementById("erasure-cells");
    const status = document.getElementById("erasure-status");
    const answer = document.getElementById("erasure-answer");
    const asBits = n => n.toString(2).padStart(3, "0");
    // All three hidden tables begin with the very same singleton answers.
    const rules = [
      {read: x => ((x >> 2) ^ x) & 1, why: "Bits 1 and 3 must differ for the output to be 1."},
      {read: x => Number((x & 4) !== 0 || (x & 2) === 0),
        why: "The output is 1 if bit 1 is on or bit 2 is off."},
      {read: x => Number((x & 2) === 0), why: "The output is 1 whenever bit 2 is off, and 0 otherwise."}
    ];
    const known = new Map();
    let limit = 3;
    function update() {
      const rule = rules[table.selectedIndex];
      const state = compareReplies(input => {
        if (!known.has(input)) known.set(input, rule.read(input));
        return known.get(input);
      }, limit);
      const elements = state.candidates.map(c => {
        const out = state.steps.some(s => s.drop.bit === c.bit);
        const card = document.createElement("li");
        const code = document.createElement("strong");
        code.textContent = asBits(c.mask) + " → " + c.value;
        const note = document.createElement("span");
        note.textContent = "Bit " + c.bit + (out ? " matters" : " remains");
        card.classList.toggle("removed", out);
        card.append(code, note);
        return card;
      });
      cells.replaceChildren(...elements);
      const lines = state.steps.map(s =>
        asBits(s.pair) + " gave " + s.value + ". Changing only bit " + s.drop.bit +
        " from " + asBits(s.other.mask) + " to " + asBits(s.pair) +
        " changed the answer. Remove bit " + s.drop.bit + ".");
      if (!lines.length) lines.push("The first two answers disagree. Ask about both bits together.");
      const done = state.result !== undefined;
      if (done) {
        lines.push("The remaining answers agree. The missing value is " +
                   state.result + ". " + rule.why);
      }
      status.textContent = lines.join(" ");
      answer.textContent = asBits(0) + " → " + (done ? state.result : "?") +
                           " · " + state.replies.length + " queries";
      ask.textContent = done ? "Start again" : "Ask " + asBits(state.next);
      ask.onclick = () => { limit = done ? 3 : state.replies.length + 1; update(); };
    }
    table.addEventListener("change", () => { known.clear(); limit = 3; update(); });
    update();
    root.hidden = false;
  }
}
