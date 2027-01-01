/* The ten noncrossing double visits are fixed. Test the missing single visits. */
(() => {
  "use strict";
  const ports = ["0", "1", "2", "3", "4"];
  function test(missing) {
    let best;
    for (const x of ports) {
      const ring = ports.filter(y => y !== x);
      const out = ring.filter(y => missing.has(x < y ? x + y : y + x));
      for (const [i, a] of ring.entries()) {
        const b = ring[(i + 1) % 4];
        if (out.includes(a) && out.includes(b)) return { x, ring, out, conflict: [a, b] };
      }
      if (!best || best.out.length < out.length) best = { x, ring, out };
    }
    return best;
  }
  if (typeof document === "undefined") {
    module.exports = test;
    return;
  }

  const get = name => document.getElementById("pentagon-" + name);
  const graph = get("graph");
  const presets = get("presets").querySelectorAll("button");
  const boxes = Array.from(get("custom").querySelectorAll("input"));
  function show() {
    const missing = new Set(boxes.filter(box => box.checked).map(box => box.value));
    const { x, ring, out, conflict } = test(missing);
    for (const line of graph.querySelectorAll("[data-gap]"))
      line.setAttribute("display", missing.has(line.dataset.gap) ? "inline" : "none");
    for (const dot of graph.querySelectorAll("[data-port]"))
      dot.classList.toggle("skipped", dot.dataset.port === x);
    graph.querySelectorAll("[data-partner]").forEach((dot, i) => {
      dot.querySelector("text").textContent = ring[i];
      dot.classList.toggle("missing", out.includes(ring[i]));
    });
    get("label").textContent = "Partners of " + x;
    const pairs = Array.from(missing, pair => pair[0] + "–" + pair[1]);
    const list = pairs.length ? "Missing pairs include " + pairs.join(", ") + "." : "No pairs are missing.";
    get("desc").textContent = list + " Skipping port " + x + " leaves " + ring.join(", ") + " in cyclic order.";
    get("result").textContent = (20 - missing.size) + " of 20 requests. The test " + (conflict ? "fails." : "passes.");
    get("result").classList.toggle("failed", Boolean(conflict));
    get("why").textContent = conflict
      ? "Skip port " + x + ". Its missing partners " + conflict.join(" and ") + " are neighbors on the shorter loop."
      : out.length === 2
        ? "Port " + x + " lacks partners " + out.join(" and ") + ". They sit opposite each other. All five ports pass."
        : (out.length ? "Each port lacks at most one partner." : "Every pair is available.") + " All five ports pass.";
    for (const button of presets)
      button.setAttribute("aria-pressed", String(missing.size === 3 && missing.has("01") &&
        missing.has("23") && missing.has(button.dataset.example)));
  }
  for (const button of presets) button.addEventListener("click", () => {
    for (const box of boxes) box.checked = ["01", "23", button.dataset.example].includes(box.value);
    show();
  });
  get("custom").addEventListener("change", show);
  show();
  get("presets").hidden = get("custom").hidden = false;
})();
