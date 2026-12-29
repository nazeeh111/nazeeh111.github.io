"use strict";

(() => {
  // Preorder traversal of groups.py's four board trees.
  // A triple is [position, low child, high child]. Leaves -2 and -1 are no and yes.
  const runs = [
    {"q":4,"depth":9,"leaves":76,"misses":142,"nodes":[[9,1,37],[10,-2,2],[0,3,25],[3,4,14],[6,-2,5],[1,6,11],[4,7,9],[7,-2,8],[2,-2,-1],[2,10,-1],[5,-2,-1],[2,12,-1],[5,13,-1],[8,-2,-1],[1,15,22],[4,16,19],[7,-2,17],[2,18,-1],[5,-2,-1],[2,20,-1],[5,21,-1],[8,-2,-1],[2,23,-1],[5,24,-1],[8,-2,-1],[1,26,34],[4,27,31],[7,-2,28],[2,29,-1],[5,30,-1],[8,-2,-1],[2,32,-1],[5,33,-1],[8,-2,-1],[2,35,-1],[5,36,-1],[8,-2,-1],[10,38,73],[0,39,61],[1,40,50],[2,-2,41],[3,42,47],[4,43,45],[5,-2,44],[6,-2,-1],[6,46,-1],[7,-2,-1],[6,48,-1],[7,49,-1],[8,-2,-1],[3,51,58],[4,52,55],[5,-2,53],[6,54,-1],[7,-2,-1],[6,56,-1],[7,57,-1],[8,-2,-1],[6,59,-1],[7,60,-1],[8,-2,-1],[3,62,70],[4,63,67],[5,-2,64],[6,65,-1],[7,66,-1],[8,-2,-1],[6,68,-1],[7,69,-1],[8,-2,-1],[6,71,-1],[7,72,-1],[8,-2,-1],[0,74,-1],[1,-2,-1]]},
    {"q":8,"depth":11,"leaves":85,"misses":64,"nodes":[[9,1,41],[10,-2,2],[0,3,29],[3,4,17],[6,-2,5],[1,6,14],[4,7,11],[7,-2,8],[2,9,-1],[5,10,-1],[8,-2,-1],[2,12,-1],[5,13,-1],[8,-2,-1],[2,15,-1],[5,16,-1],[8,-2,-1],[1,18,26],[4,19,23],[7,-2,20],[2,21,-1],[5,22,-1],[8,-2,-1],[2,24,-1],[5,25,-1],[8,-2,-1],[2,27,-1],[5,28,-1],[8,-2,-1],[1,30,38],[4,31,35],[7,-2,32],[2,33,-1],[5,34,-1],[8,-2,-1],[2,36,-1],[5,37,-1],[8,-2,-1],[2,39,-1],[5,40,-1],[8,-2,-1],[10,42,81],[0,43,69],[1,44,57],[2,-2,45],[3,46,54],[4,47,51],[5,-2,48],[6,49,-1],[7,50,-1],[8,-2,-1],[6,52,-1],[7,53,-1],[8,-2,-1],[6,55,-1],[7,56,-1],[8,-2,-1],[3,58,66],[4,59,63],[5,-2,60],[6,61,-1],[7,62,-1],[8,-2,-1],[6,64,-1],[7,65,-1],[8,-2,-1],[6,67,-1],[7,68,-1],[8,-2,-1],[3,70,78],[4,71,75],[5,-2,72],[6,73,-1],[7,74,-1],[8,-2,-1],[6,76,-1],[7,77,-1],[8,-2,-1],[6,79,-1],[7,80,-1],[8,-2,-1],[0,82,-1],[1,83,-1],[2,-2,-1]]},
    {"q":64,"depth":11,"leaves":88,"misses":8,"nodes":[[9,1,41],[10,-2,2],[0,3,29],[3,4,17],[6,-2,5],[1,6,14],[4,7,11],[7,-2,8],[2,9,-1],[5,10,-1],[8,-2,-1],[2,12,-1],[5,13,-1],[8,-2,-1],[2,15,-1],[5,16,-1],[8,-2,-1],[1,18,26],[4,19,23],[7,-2,20],[2,21,-1],[5,22,-1],[8,-2,-1],[2,24,-1],[5,25,-1],[8,-2,-1],[2,27,-1],[5,28,-1],[8,-2,-1],[1,30,38],[4,31,35],[7,-2,32],[2,33,-1],[5,34,-1],[8,-2,-1],[2,36,-1],[5,37,-1],[8,-2,-1],[2,39,-1],[5,40,-1],[8,-2,-1],[10,42,81],[0,43,69],[1,44,57],[2,-2,45],[3,46,54],[4,47,51],[5,-2,48],[6,49,-1],[7,50,-1],[8,-2,-1],[6,52,-1],[7,53,-1],[8,-2,-1],[6,55,-1],[7,56,-1],[8,-2,-1],[3,58,66],[4,59,63],[5,-2,60],[6,61,-1],[7,62,-1],[8,-2,-1],[6,64,-1],[7,65,-1],[8,-2,-1],[6,67,-1],[7,68,-1],[8,-2,-1],[3,70,78],[4,71,75],[5,-2,72],[6,73,-1],[7,74,-1],[8,-2,-1],[6,76,-1],[7,77,-1],[8,-2,-1],[6,79,-1],[7,80,-1],[8,-2,-1],[0,82,-1],[1,83,-1],[2,84,-1],[3,85,-1],[4,86,-1],[5,-2,-1]]},
    {"q":4096,"depth":11,"leaves":100,"misses":0,"nodes":[[9,1,50],[10,2,11],[0,-2,3],[1,-2,4],[2,-2,5],[3,-2,6],[4,-2,7],[5,-2,8],[6,-2,9],[7,-2,10],[8,-2,-1],[0,12,38],[3,13,26],[6,-2,14],[1,15,23],[4,16,20],[7,-2,17],[2,18,-1],[5,19,-1],[8,-2,-1],[2,21,-1],[5,22,-1],[8,-2,-1],[2,24,-1],[5,25,-1],[8,-2,-1],[1,27,35],[4,28,32],[7,-2,29],[2,30,-1],[5,31,-1],[8,-2,-1],[2,33,-1],[5,34,-1],[8,-2,-1],[2,36,-1],[5,37,-1],[8,-2,-1],[1,39,47],[4,40,44],[7,-2,41],[2,42,-1],[5,43,-1],[8,-2,-1],[2,45,-1],[5,46,-1],[8,-2,-1],[2,48,-1],[5,49,-1],[8,-2,-1],[10,51,90],[0,52,78],[1,53,66],[2,-2,54],[3,55,63],[4,56,60],[5,-2,57],[6,58,-1],[7,59,-1],[8,-2,-1],[6,61,-1],[7,62,-1],[8,-2,-1],[6,64,-1],[7,65,-1],[8,-2,-1],[3,67,75],[4,68,72],[5,-2,69],[6,70,-1],[7,71,-1],[8,-2,-1],[6,73,-1],[7,74,-1],[8,-2,-1],[6,76,-1],[7,77,-1],[8,-2,-1],[3,79,87],[4,80,84],[5,-2,81],[6,82,-1],[7,83,-1],[8,-2,-1],[6,85,-1],[7,86,-1],[8,-2,-1],[6,88,-1],[7,89,-1],[8,-2,-1],[0,91,-1],[1,92,-1],[2,93,-1],[3,94,-1],[4,95,-1],[5,96,-1],[6,97,-1],[7,98,-1],[8,-2,-1]]}
  ];
  const rows = [7, 56, 448];
  const columns = [73,146,292];
  const home = (1 << 9) | 1 | 16 | 64;
  const rules = ["All nine lights must be on.", "One or more lights in each row.",
    "One or more lights in each column.", "Any one light is enough."];
  function oracle(x) {
    const mode = x >> 9;
    if (!mode) return (x & 511) === 511;
    if (mode === 3) return Boolean(x & 511);
    return (mode === 1 ? rows : columns).every(group => (x & group) !== 0);
  }
  function trace(run, x) {
    const path = [];
    let at = 0;
    while (at >= 0) {
      const [j, low, high] = run.nodes[at];
      const on = Boolean(x & (1 << j));
      path.push([j,on]);
      at = on ? high : low;
    }
    return {path, answer:at === -1};
  }
  function nextMiss(run, current) {
    if (!run.misses) return null;
    for (let i = 1; i <= 2048; i++) {
      const x = (current + i) % 2048;
      if (oracle(x) !== trace(run,x).answer) return x;
    }
    throw new Error("Missing example");
  }
  if (typeof module !== "undefined") module.exports = {runs, home, oracle, trace, nextMiss};
  if (typeof document === "undefined") return;
  const get = id => document.getElementById("cg-" + id);
  const lab = get("lab");
  const grid = lab.querySelector(".cg-grid");
  const level = get("level");
  const name = j => j === 9 ? "Row switch" : j === 10 ? "Column switch" : "Light " + (j+1);
  const buttons = [];
  let word = home;
  for (let j = 0; j < 11; ++j) {
    const b = j < 9 ? document.createElement("button") : get(j === 9 ? "row" : "column");
    if (j < 9) {
      b.type = "button";
      b.textContent = String(j+1);
      b.setAttribute("aria-label", name(j));
      grid.append(b);
    }
    b.addEventListener("click", () => show(word ^ (1 << j)));
    buttons.push(b);
  }
  function show(x) {
    const run = runs[Number(level.value)];
    word = x;
    const mode = x >> 9;
    buttons.forEach((b,j) => b.setAttribute("aria-pressed", String(Boolean(x & (1 << j)))));
    grid.dataset.mode = String(mode);
    get("rule").textContent = rules[mode];
    const expected = oracle(x);
    const {path, answer} = trace(run, x);
    const verdict = get("answers");
    verdict.textContent = "Board " + (expected ? "yes" : "no") + " · Tree " + (answer ? "yes" : "no") +
      (expected === answer ? " · Correct" : " · Missed positive");
    verdict.classList.toggle("cg-off", expected !== answer);
    get("totals").textContent = "Depth " + run.depth + ". On all 2,048 inputs this tree " +
      (run.misses ? "misses " + run.misses + " positive cases." : "is exact.");
    get("walk").replaceChildren(...path.map(([j,on]) => {
      const line = document.createElement("li");
      line.textContent = name(j) + (on ? " is on" : " is off");
      return line;
    }));
    get("miss").disabled = !run.misses;
    get("miss").textContent = !run.misses ? "No misses" : expected !== answer ? "Next miss" : "Show a miss";
  }
  level.addEventListener("change", () => show(word));
  get("reset").addEventListener("click", () => { level.value = "2"; show(home); });
  get("miss").addEventListener("click", () => {
    const next = nextMiss(runs[Number(level.value)], word);
    if (next !== null) show(next);
  });
  show(home);
  lab.hidden = false;
})();
