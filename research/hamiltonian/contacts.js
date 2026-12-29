/* Each string lists successive nodes in the graph of one filling. */
(() => {
  "use strict";
  const routes = ["", "2vuw3W5V4U6", "1uvw3W5V4U6", "1uwv2V4U6W5",
    "1uU6W3wv2V5", "1uvw3W6U4V2", "1uU4V2vw3W5"];

  function links(order) {
    return Array.from(order.slice(1), (next, i) => order[i] + next);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {routes, links};
    return;
  }
  const section = document.getElementById("contacts");
  const picker = document.getElementById("contact-choice");
  const description = document.getElementById("contact-description");
  const verdict = document.getElementById("contact-verdict");
  const route = document.getElementById("contact-route");
  const full = [description, verdict, route].map(node => node.textContent);
  const pronounce = key => {
    if (/^[A-Z]$/.test(key)) return "capital " + key;
    if (/^[a-z]$/.test(key)) return "lowercase " + key;
    return key;
  };
  function display() {
    const omitted = picker.value;
    const order = routes[Number(omitted)];
    const selected = links(order);
    for (const line of section.querySelectorAll("[data-link]")) {
      const key = line.dataset.link;
      line.style.display = key.includes(omitted) ? "none" : "";
      line.classList.toggle("used", selected.includes(key) || selected.includes(key[1] + key[0]));
    }
    for (const node of section.querySelectorAll("[data-site]")) {
      const name = node.dataset.site;
      node.style.display = omitted === name ? "none" : "";
      node.classList.toggle("endpoint", order[0] === name || order.at(-1) === name);
    }
    route.classList.toggle("contact-sequence", Boolean(order));
    if (order) {
      description.textContent = "Square " + omitted + " is omitted. The thick line visits " +
        Array.from(order, pronounce).join(", ") + ".";
      verdict.textContent = "A walk without path " + omitted;
      route.textContent = Array.from(order).join(" → ");
    } else {
      [description.textContent, verdict.textContent, route.textContent] = full;
    }
  }
  picker.addEventListener("change", display);
  window.addEventListener("pageshow", display);
  document.getElementById("contact-control").hidden = false;
  display();
})();
