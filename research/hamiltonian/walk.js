"use strict";
(() => {
  const {two, three, trace, project, center} = Bipyramid;
  const entrance = document.querySelector("#entrance");
  const exit = document.querySelector("#exit");
  const apart = document.querySelector("#apart");
  const controls = document.querySelector("#controls");

  function svgElement(name, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  }

  function caption(target, ...parts) {
    target.replaceChildren(...parts.map(s => {
      if (!/^[pabcd]{3,4}$/.test(s)) return s;
      const letters = document.createElement("i");
      letters.textContent = s;
      return letters;
    }));
  }

  function mark(group, [x, y], [u, v]) {
    const circle = group.querySelector(".entry");
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
    group.querySelector(".departure").setAttribute("transform", "translate(" + u + " " + v + ")");
  }

  // Each cell keeps the original viewing angle. Only its scale and position change.
  // Each list gives the visible triangles, an optional rear edge and a label position.
  const pieces = {
    pabc: {layout: [180, 94, 168, .76], label: [45, 88], rear: "ab", surfaces: ["pac", "pbc"]},
    pabd: {layout: [180, 162, 168, .76], label: [45, 158], surfaces: ["pad", "pbd", "pab"]},
    pacd: {layout: [70, 166, 132, .58], label: [70, 244], rear: "cd", surfaces: ["pac", "pad"]},
    abcd: {layout: [168, 68, 168, .58], label: [168, 144], rear: "ab", surfaces: ["acd", "bcd"]},
    pbcd: {layout: [270, 166, 228, .58], label: [270, 244], surfaces: ["pbc", "pbd", "pcd"]}
  };
  const shades = {pac: "upper-left", pbc: "upper-right", pad: "lower-left", pbd: "lower-right"};

  function separate(cell, [x, y]) {
    const [cx, cy, origin, scale] = pieces[cell].layout;
    return [cx + scale * (x - origin), cy + scale * (y - 128)];
  }

  function drawParts(svg, mesh) {
    const parts = svgElement("g", {class: "pieces"});
    for (const cell of mesh.cells) {
      const {label, rear, surfaces} = pieces[cell];
      const shape = svgElement("g", {"data-piece": cell});
      const coords = name => [...name].map(v => separate(cell, project(v)).join(",")).join(" ");
      for (const face of surfaces) {
        shape.append(svgElement("polygon", {points: coords(face), class: shades[face] || "slice"}));
      }
      if (rear === "ab" && mesh === three) shape.append(svgElement("polyline", {class: "edge hidden-edge", points: coords(rear)}));
      if (mesh === two) {
        shape.append(svgElement("polyline", {class: "rim edge", points: coords("apb")}));
        shape.append(svgElement("polyline", {class: rear ? "rim edge hidden-edge" : "rim edge", points: coords("ab")}));
      } else {
        shape.append(svgElement("polyline", {class: rear === "cd" ? "spine hidden-edge" : "spine", points: coords("cd")}));
      }
      const text = svgElement("text", {x: label[0], y: label[1]});
      text.textContent = cell;
      shape.append(text);
      parts.append(shape);
    }
    const contacts = svg.querySelector(".contacts").cloneNode(true);
    contacts.querySelector(".entry").setAttribute("r", 6);
    contacts.querySelector(".departure").setAttribute("d", "M0 -8L8 0L0 8L-8 0Z");
    parts.append(contacts);
    svg.append(parts);
  }

  function illustrate(figure, mesh, a, b) {
    const {first, last, path, crossings} = trace(mesh, a, b);
    const same = first === last;
    const solid = figure.querySelector(".solid");
    mark(solid.querySelector(".together .contacts"), center(a), center(b));
    mark(solid.querySelector(".pieces .contacts"), separate(first, center(a)), separate(last, center(b)));
    const view = apart.checked ? "Cells shown apart. " : "";
    solid.querySelector("desc").textContent = view + "The circle on " + a + " marks the entrance to " +
      first + ". The diamond on " + b + " marks the exit from " + last + ".";

    const dual = figure.querySelector(".dual");
    const anchor = (cell, dx) => {
      const box = dual.querySelector('[data-cell="' + cell + '"] rect');
      const length = name => Number(box.getAttribute(name));
      return [length("x") + length("width") / 2 + dx, length("y")];
    };
    mark(dual.querySelector(".contacts"), anchor(first, same ? -12 : 0), anchor(last, same ? 12 : 0));
    for (const joint of dual.querySelectorAll(".joint")) {
      const step = crossings.find(s => s.face === joint.dataset.face);
      const line = joint.querySelector("path");
      line.removeAttribute("marker-start");
      line.removeAttribute("marker-end");
      line.setAttribute("class", step ? (step.forward ? "forward" : "backward") : "");
      if (step) line.setAttribute(step.forward ? "marker-end" : "marker-start", "url(#arrow)");
    }

    const explanation = figure.querySelector("figcaption");
    if (same) {
      const others = mesh.cells.filter(c => c !== first);
      caption(explanation, "Both faces belong to ", first, ". Visiting ", others.length === 1 ? others[0] : "the other two cells",
        " and coming back to exit would repeat ", first, ".");
    } else if (mesh === two) {
      caption(explanation, "Start in ", first, ". Cross ", crossings[0].face, " to ", last, " and leave through ", b, ".");
    } else {
      caption(explanation, "Start in ", first, ". Cross ", crossings[0].face, " to ", path[1], ", then ",
        crossings[1].face, " to ", last, ". Each cell appears once.");
    }
    dual.querySelector("desc").textContent = [...mesh.joints]
      .map(([face, [u, v]]) => u + " and " + v + " share " + face + ". ").join("") + explanation.textContent;
    return !same;
  }

  const left = document.querySelector("#two"), right = document.querySelector("#three");
  drawParts(left.querySelector(".solid"), two);
  drawParts(right.querySelector(".solid"), three);

  function show(a, b) {
    for (const option of entrance.options) option.disabled = option.value === b;
    for (const option of exit.options) option.disabled = option.value === a;
    entrance.value = a;
    exit.value = b;
    document.querySelector(".fillings").classList.toggle("apart", apart.checked);
    const pair = illustrate(left, two, a, b);
    const trio = illustrate(right, three, a, b);
    const result = pair && trio ? "both fillings work." : pair ? "only the two-cell filling works." : "only the three-cell filling works.";
    caption(document.querySelector("#outcome"), "From ", a, " to ", b, ", " + result);
  }

  controls.addEventListener("change", () => show(entrance.value, exit.value));
  document.querySelector("#swap").addEventListener("click", () => show(exit.value, entrance.value));
  show("pac", "pbc");
  controls.hidden = false;

  document.querySelector("#example-heading").textContent = "Try a pair";
  for (const td of document.querySelectorAll("[data-pair]")) {
    const [a, b] = td.dataset.pair.split(" ");
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Try " + a + " to " + b);
    button.append(...td.childNodes);
    td.replaceChildren(button);
    button.addEventListener("click", () => {
      show(a, b);
      entrance.focus({preventScroll: true});
      controls.scrollIntoView({block: "start"});
    });
  }
})();
