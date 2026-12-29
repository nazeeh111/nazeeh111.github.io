/* Three turns, §8. Record 36070, order 48. The last site (26) is the moving apex.
   In example.txt each path is prefixed by the unused neighbor of opening 17.
   Rows below retain the 49 visited cells in file order (unused 11, 22, 12). */
"use strict";
(() => {
  // BEGIN EXAMPLE
  const triangles = [
    [0,1,2], [0,1,3], [1,2,4], [0,2,5], [0,3,6], [1,3,4],
    [2,4,7], [2,5,7], [0,5,6], [3,6,8], [3,4,8], [4,7,9],
    [5,7,10], [5,6,10], [6,8,10], [4,8,11], [4,9,12], [7,9,10],
    [8,10,11], [4,11,13], [4,12,14], [9,12,15], [9,10,16], [10,11,17],
    [11,13,17], [4,13,18], [4,14,19], [12,14,20], [12,15,20], [9,15,16],
    [10,16,21], [10,17,22], [13,17,23], [13,18,23], [4,18,24], [4,19,24],
    [10,14,19], [14,20,25], [15,20,21], [15,16,21], [10,21,25], [10,19,22],
    [17,22,23], [18,23,24], [19,22,24], [10,14,25], [20,21,25], [22,23,24]
  ];
  const examples = [
    {inputs: [[0,1],[19,25]], routes: [
      [22,29,21,28,27,37,46,38,39,30,40,45,36,41,44,47,42,31,23,18,14,9,4,49,50,48,2,5,10,15,52,53,51,24,32,33,43,34,35,26,20,16,11,6,7,3,8,13,12],
      [11,6,7,3,49,50,48,2,5,10,15,52,53,51,24,32,33,43,34,35,26,20,16,21,28,27,37,46,38,39,29,22,30,40,45,36,41,44,47,42,31,23,18,14,9,4,8,13,12],
      [11,16,20,26,35,34,43,33,32,24,51,53,52,15,10,9,4,8,3,49,50,48,5,2,6,7,12,13,14,18,23,31,42,47,44,41,36,45,40,30,39,38,46,37,27,28,21,29,22]
    ]},
    {inputs: [[11,16],[48,21]], routes: [
      [22,29,39,30,40,46,38,28,51,52,53,50,49,20,27,37,45,36,26,35,34,43,33,25,19,24,32,42,47,44,41,31,23,18,15,10,5,1,0,2,6,7,3,8,4,9,14,13,12],
      [52,29,22,30,39,38,28,51,53,50,49,20,27,37,46,40,45,36,26,35,34,43,33,25,19,24,32,42,47,44,41,31,23,18,15,10,5,1,0,2,6,7,3,8,4,9,14,13,12],
      [52,51,53,50,49,6,2,0,1,5,10,9,4,8,3,7,12,13,14,18,15,19,25,33,32,24,23,31,42,47,43,34,35,44,41,36,26,20,27,28,38,46,37,45,40,30,39,29,22]
    ]}
  ];
  // END EXAMPLE
  const apex = 26, opening = 17;
  const common = (a, b) => a.filter(v => b.includes(v));
  const contacts = [11, 22, 12].map(i => [apex, ...common(triangles[opening], triangles[i])]);
  const pairs = contacts.map((_, unused) => contacts.filter((_, i) => i !== unused));

  function filling({inputs, routes}) {
    const cells = new Map();
    triangles.forEach((t, i) => { if (i !== opening) cells.set(i, [...t, apex]); });
    inputs.forEach(([a, b], n) => {
      const u = cells.get(a), v = cells.get(b);
      const vertices = [...new Set([...u, ...v])].sort((x, y) => x - y);
      cells.delete(a);
      cells.delete(b);
      // Number the three outputs by the omitted vertex of the old shared face.
      common(u, v).forEach((omit, j) => {
        cells.set(48 + 3*n + j, vertices.filter(x => x !== omit));
      });
    });
    return {cells, routes};
  }

  const [separate, reuse] = examples.map(filling);
  function visit(phase, pair, step) {
    const {cells, routes} = phase === "after" ? reuse : separate;
    const path = routes[pair];
    const cell = path[step - 1], vertices = cells.get(cell);
    const previous = path[step - 2], next = path[step];
    return {
      cell, vertices, previous, next,
      enter: previous === undefined ? pairs[pair][0] : common(vertices, cells.get(previous)),
      leave: next === undefined ? pairs[pair][1] : common(vertices, cells.get(next))
    };
  }

  if (typeof module !== "undefined") module.exports = {triangles, examples, pairs, visit};
  if (typeof document === "undefined") return;

  const get = id => document.getElementById("apex-" + id);
  const pair = get("pair"), slider = get("step"), prev = get("prev"), next = get("next");
  const format = vertices => {
    const labels = vertices.filter(v => v !== apex);
    if (vertices.includes(apex)) labels.unshift("p");
    return "{" + labels.join(", ") + "}";
  };
  for (const [i, [a, b]] of pairs.entries()) {
    const option = document.createElement("option");
    option.value = String(i);
    option.textContent = format(a) + " → " + format(b);
    pair.append(option);
  }

  function show(step) {
    const phase = document.querySelector('input[name="apex-phase"]:checked').value;
    const data = visit(phase, Number(pair.value), step);
    slider.value = step;
    const position = "Step " + step + " of " + slider.max;
    get("position").textContent = position;
    slider.setAttribute("aria-valuetext", position);
    // Keep keyboard focus on the button at either end of the walk.
    prev.setAttribute("aria-disabled", String(data.previous === undefined));
    next.setAttribute("aria-disabled", String(data.next === undefined));
    get("cell").textContent = "Cell " + data.cell + (data.cell < 48 ? " (original)" : " (new)") +
      " · " + format(data.vertices);
    get("from").textContent = data.previous === undefined ? "Entrance" : "From cell " + data.previous;
    get("to").textContent = data.next === undefined ? "Exit" : "To cell " + data.next;
    get("enter").textContent = format(data.enter);
    get("leave").textContent = format(data.leave);
  }

  function selectFilling() {
    get("find").hidden = !get("after").checked;
    get("example").textContent = get("after").checked
      ? "After alignment, flip cells 11 and 16. The second flip pairs their new cell 48 with old cell 21. Only three old cells disappear, and the filling is unique at this minimum."
      : "Here is one of the 342 optimal fillings before and at alignment. Flip cells 0 and 1, then cells 19 and 25. Four old cells disappear.";
    show(Number(slider.value));
  }

  get("phases").addEventListener("change", selectFilling);
  pair.addEventListener("change", () => show(1));
  get("locate").addEventListener("click", () => {
    // Cell 51 has vertices 7, 12, 15, p in the unique optimum after alignment.
    show(reuse.routes[Number(pair.value)].indexOf(51) + 1);
    slider.focus();
  });
  slider.addEventListener("input", () => show(Number(slider.value)));
  prev.addEventListener("click", () => { if (+slider.value > +slider.min) show(+slider.value - 1); });
  next.addEventListener("click", () => { if (+slider.value < +slider.max) show(+slider.value + 1); });
  // Restored form values can differ from the initial markup after back navigation.
  window.addEventListener("pageshow", selectFilling);
  selectFilling();
  get("walk").hidden = false;
})();
