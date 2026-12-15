// Mathew's perfect matching on the complete graph with M even.
(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const slider = get("vertices");
  const format = number => Number(number.toFixed(3)).toString();
  function draw(svg, m, star) {
    const points = Array.from({length: m}, (_, j) => {
      const t = (j + (star ? 0 : 0.5)) * 2 * Math.PI / m - Math.PI / 2;
      return [122 + 108 * Math.cos(t), 122 + 108 * Math.sin(t)];
    });
    const fragment = document.createDocumentFragment();
    function add(tag, attrs) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      fragment.appendChild(node);
    }
    let base = "", highlight = "";
    for (let i = 0; i < m; i++) {
      for (let j = i + 1; j < m; j++) {
        const line = "M" + points[i].join(" ") + "L" + points[j].join(" ");
        if (star ? i === 0 : j === m - 1 - i) highlight += line;
        else base += line;
      }
    }
    add("path", {d: base, class: "base", opacity: Math.min(.55, 3.5/m), fill: "none"});
    add("path", {d: highlight, class: "marked", fill: "none"});
    points.forEach(([cx, cy], i) => {
      const center = star && i === 0;
      add("circle", {cx, cy, r: center ? 6.4 : 4, class: center ? "vertex center" : "vertex"});
    });
    svg.replaceChildren(fragment);
  }
  function update() {
    const m = slider.valueAsNumber;
    get("count").value = String(m);
    draw(get("battery"), m, true);
    draw(get("charger"), m, false);
    get("star-size").textContent = (m - 1) + " edges";
    get("matching-size").textContent = (m/2) + " pairs";
    get("sizes").textContent = m * (m-1)/2 + " battery qubits. Each battery term acts on " +
      (m-1) + " qubits. Each charging term acts on one battery qubit.";
    get("sizes").textContent += " The site load is 2, the charger norm is √" + (m/2) +
      " and the denominator is " + format(Math.sqrt(2*m)) + ".";
    get("ratio").textContent = format(Math.sqrt(m));
    get("factor").textContent = format(Math.sqrt(m)/2) + "×";
  }
  slider.addEventListener("input", update);
  update();
  get("experiment").hidden = false;
})();
