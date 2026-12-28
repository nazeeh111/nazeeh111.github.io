"use strict";

// Each classification is an ordinary Boolean expression. A one-bit mask
// follows the convention used by the Python membership learner.
function evaluateRankExample(word) {
  if (!Number.isInteger(word) || word < 0 || word >= 64) {
    throw new RangeError("Expected a six-bit word");
  }
  const [a, b, c, d, e, f] = Array.from({ length: 6 }, (_, i) => (word >> i) & 1);
  const target = (a && b && d) || (c && d) || (a && e) || (a && b && c && f);
  const grouped = a ? (d ? (b || c || e) : (e || (b && c && f))) : (c && d);
  const pruned = a ? (e || (d && (b || c))) : (c && d);
  return { target, grouped, pruned, d, e, input: [a, b, c, d, e, f].join("") };
}

if (typeof module !== "undefined") module.exports = { evaluateRankExample };

if (typeof document !== "undefined") {
  const panel = document.getElementById("rank-example");
  if (panel) {
    const controls = panel.querySelector("[data-rank-controls]");
    const keys = Array.from(panel.querySelectorAll("button[data-bit]"));
    const answer = n => n ? "yes" : "no";
    let word = 39; // a,b,c,d,e,f = 1,1,1,0,0,1
    const render = () => {
      const data = evaluateRankExample(word);
      for (const key of keys) {
        const on = Boolean(word & Number(key.dataset.bit));
        key.setAttribute("aria-pressed", String(on));
        key.querySelector("span").textContent = on ? "1" : "0";
      }
      for (const name of ["pruned", "grouped"]) {
        const side = panel.querySelector("[data-tree='" + name + "']");
        const bit = name === "pruned" ? data.e : data.d;
        for (const branch of side.querySelectorAll("[data-edge]")) {
          branch.classList.toggle("rank-active", Number(branch.dataset.edge) === bit);
        }
        side.querySelector("[data-result]").textContent = answer(data[name]);
      }
      const sentence = data.target === data.pruned
        ? "Both trees answer " + answer(data.target) + "."
        : "The grouped tree says yes. Pruning misses the term bcf and says no.";
      panel.querySelector("[data-explanation]").textContent =
        data.input + "   ·   Correct answer " + answer(data.target) + ". " + sentence;
    };
    for (const key of keys) {
      key.addEventListener("click", () => {
        word ^= Number(key.dataset.bit);
        render();
      });
    }
    panel.querySelector("[data-original]").addEventListener("click", () => {
      word = 39;
      render();
    });
    render();
    controls.hidden = false;
  }
}
