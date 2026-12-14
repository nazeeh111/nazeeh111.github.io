// The original 20,481-state table. State 0 is fixed by b. The remaining
// states form two cycles of length 10,240. A clock run is one rotation.
function step(state, clocks) {
  if (!state) return 10241;
  const phase = (state - 1 + clocks) % 10240;
  if (state > 10240) return Number(phase === 9216);
  if (phase < 9216 || phase >= 9728) return 1 + phase % 512;
  const j = phase - 9216;
  return j & 8 ? 1 + (2 * j) % 512 : 0;
}

function parseRuns(text) {
  const tokens = text.trim().split(/\s+/);
  if (tokens.length > 32 || !tokens.every(t => /^[0-9]{1,6}$/.test(t))) {
    throw new Error("Use 1 to 32 whole numbers from 0 to 999999, separated by spaces.");
  }
  return tokens.map(Number);
}

function replay(runs) {
  // Keep every start, even after paths coalesce. Count all failures and
  // report the least failing start, which gives a concrete counterexample.
  const states = Uint16Array.from({length: 20481}, (_, i) => i);
  const trace = [];
  let length = 0;
  for (const clocks of runs) {
    length += clocks + 1;
    const image = new Set();
    let hits = 0;
    for (let i = 0; i < states.length; ++i) {
      const end = step(states[i], clocks);
      states[i] = end;
      image.add(end);
      if (!end) hits++;
    }
    trace.push({clocks, hits, image: Array.from(image).sort((a, b) => a - b)});
  }
  return {length, trace, first: states.indexOf(0)};
}

function anchors(image) {
  // After a gate only the 512 anchors, state 0 and state 10,241 can remain.
  const ticks = image.filter(x => x >= 1 && x <= 512);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", ticks.length + " of 512 anchors");
  svg.setAttribute("viewBox", "0 0 512 1");
  svg.setAttribute("preserveAspectRatio", "none");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", ticks.map(x => "M" + (x - 0.5) + " 0v1").join(""));
  path.setAttribute("vector-effect", "non-scaling-stroke");
  svg.append(path);
  return svg;
}

function start() {
  const el = id => document.getElementById(id);
  const form = el("word-form");
  const field = el("runs");
  const status = el("verdict");
  const lab = el("lab");
  const fmt = n => n.toLocaleString("en-US");
  const specimen = field.defaultValue;

  function clear() {
    el("evidence").hidden = true;
    el("error").textContent = "";
    field.removeAttribute("aria-invalid");
    status.textContent = "Word changed. Run the check to see its image.";
  }

  function show() {
    let runs;
    try {
      runs = parseRuns(field.value);
    } catch (error) {
      clear();
      field.setAttribute("aria-invalid", "true");
      el("error").textContent = error.message;
      status.textContent = "No word checked.";
      field.focus();
      return;
    }
    const {length, trace, first} = replay(runs);
    field.removeAttribute("aria-invalid");
    el("error").textContent = "";
    const rows = trace.map(({clocks, hits, image}, i) => {
      const row = document.createElement("tr");
      const gate = document.createElement("th");
      gate.scope = "row";
      gate.textContent = i + 1;
      row.append(gate);
      row.insertCell().textContent = fmt(clocks);
      row.insertCell().append(anchors(image));
      row.insertCell().textContent = image.length;
      row.insertCell().textContent = fmt(hits);
      return row;
    });
    el("steps").replaceChildren(...rows);
    const {hits, image} = trace[trace.length - 1];
    el("image").textContent = image.join(" · ");
    el("evidence").hidden = false;
    const result = first < 0 ? "Avoids 0." : "Reaches 0 from " + fmt(hits) +
      (hits === 1 ? " start." : " starts.") + " First failing start " + fmt(first) + ".";
    status.textContent = result + " " + fmt(length) + (length === 1 ? " letter." : " letters.") +
      " " + image.length + (image.length === 1 ? " final state." : " final states.");
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    show();
  });
  field.addEventListener("input", clear);
  el("restore").addEventListener("click", () => {
    field.value = specimen;
    show();
  });
  el("shorten").addEventListener("click", () => {
    field.value = specimen.replace("9098", "9097");
    show();
  });
  show();
  lab.hidden = false;
}

if (typeof document !== "undefined") start();
if (typeof module !== "undefined") module.exports = {step, parseRuns, replay};
