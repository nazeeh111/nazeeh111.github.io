/* Distances are in the graph of true polytope edges. */
(() => {
  "use strict";
  const graph = document.getElementById("reach-graph");
  const select = document.getElementById("reach-start");
  const nodes = Array.from(graph.querySelectorAll("[data-corner]"));
  const edges = Array.from(graph.querySelectorAll("[data-edge]"));
  const neighbors = new Map(nodes.map(n => [n.dataset.corner, []]));
  for (const line of edges) {
    const [a, b] = line.dataset.edge;
    neighbors.get(a).push(b);
    neighbors.get(b).push(a);
  }
  function show() {
    const origin = select.value;
    const order = [origin];
    const path = new Map([[origin, [origin]]]);
    for (const v of order) {
      for (const w of neighbors.get(v)) {
        if (path.has(w)) continue;
        path.set(w, [...path.get(v), w]);
        order.push(w);
      }
    }
    const layer = key => path.get(key).length - 1;
    const groups = [[], [], [], []];
    for (const n of nodes) {
      const key = n.dataset.corner;
      n.dataset.step = layer(key);
      groups[layer(key)].push(key);
    }
    for (const e of edges) e.classList.toggle("reach-near", e.dataset.edge.includes(origin));
    const far = layer(order[order.length - 1]);
    const verdict = far <= 2 ? "two steps suffice." : "three steps are needed.";
    document.querySelector("#reach-verdict strong").textContent = "From " + origin + ", " + verdict;
    for (const [i, id] of ["one", "two", "three"].entries()) {
      document.getElementById("reach-" + id).textContent =
        groups[i + 1].sort().join(", ") || "None";
    }
    const sample = path.get(groups[far][0]);
    document.getElementById("reach-witness").textContent = "A shortest route is " + sample.join(" → ") + ".";
    document.getElementById("reach-desc").textContent =
      "A ring marks vertex " + origin + ". The maximum distance from it is " + far +
      " edges. The distance lists follow the figure.";
  }
  select.addEventListener("change", show);
  for (const n of nodes) {
    n.addEventListener("click", () => {
      select.value = n.dataset.corner;
      show();
    });
  }
  show();
  graph.classList.add("reach-live");
  document.getElementById("reach-controls").hidden = false;
})();
