"use strict";

(() => {
  const get = id => document.getElementById(id);
  const dimension = get("dimension");
  const sensors = get("sensors");
  const checkButton = get("check");
  const message = get("proof-status");
  const progress = get("progress");
  const format = n => n.toLocaleString("en-US");
  const decimal = frameProof.display;
  let selected, record, gain, m, total = 0, worker;
  if (!window.BigInt) return;

  function renderSubset() {
    const ids = [...selected].sort((a,b) => a-b);
    for (const [i, input] of [...sensors.querySelectorAll("input")].entries()) {
      input.checked = selected.has(i);
      input.disabled = ids.length === m && !selected.has(i);
    }
    get("picked").textContent = ids.length + " of " + m + " selected";
    const out = get("interval");
    if (ids.length !== m) {
      const need = m - ids.length;
      out.textContent = "Select " + need + (need === 1 ? " more row." : " more rows.");
      return;
    }
    const [a,b] = frameProof.interval(record, ids, Math.max(10, String(record.den).length-1));
    out.textContent = a + " < σ ≤ " + b;
  }

  function select(ids) {
    selected = new Set(ids);
    renderSubset();
  }

  function stop() {
    if (worker) worker.terminate();
    worker = null;
    checkButton.textContent = "Check all " + format(total) + " blocks";
    progress.hidden = true;
  }

  function setup() {
    stop();
    record = gain = null;
    checkButton.disabled = true;
    get("reader").hidden = false;
    get("reader-content").hidden = true;
    get("load-error").hidden = true;
    try {
      loadDesign(frameRecords[dimension.value]);
      get("reader-content").hidden = false;
      checkButton.disabled = false;
    } catch {
      record = gain = null;
      get("load-error").hidden = false;
    }
  }

  function loadDesign(entry) {
    frameProof.validateGain(entry.frame, entry.gain);
    gain = entry.gain;
    record = entry.frame;
    m = frameProof.shape(record);
    total = frameProof.choose(record.rows.length, m);
    stop();
    message.textContent = "The full check runs locally in your browser.";
    const lo = decimal(record.lo,record.den);
    const hi = decimal(record.hi,record.den);
    get("frame-range").textContent = lo + " < ω ≤ " + hi;
    const [clo,chi,cd] = entry.cyclic;
    const comparison = BigInt(record.lo)*BigInt(cd)>BigInt(chi)*BigInt(record.den);
    get("cyclic").textContent = "The cyclic optimum is above " + decimal(clo,cd)
        + " and at most " + decimal(chi,cd) + ". " + (comparison
        ? "The lower bound on this design exceeds the cyclic upper bound."
        : "These intervals do not separate this example from the best cyclic design.");
    const {lo:a, hi:b, den:d} = entry.gain;
    get("ls-range").textContent = decimal(a,d) + " ≤ K < " + decimal(b,d);
    const prefix = get("frame-data").dataset.prefix;
    const specific = dimension.value === "4k";
    const criteria = prefix.replace(/certificates$/, "criteria");
    get("frame-data").href = specific ? criteria + "/" + entry.file : prefix + "/frames/" + entry.file;
    get("frame-data").textContent = "Integer directions for m = " + m;
    get("cycle-data").href = prefix + "/cyclic/cyclic-" + m + ".json";
    get("ls-data").href = specific ? criteria + "/row-k-gain.json" : prefix + "/amplification/" + entry.file;
    get("criterion").textContent = m === 4 ? (specific
      ? "The least-squares design is within 5 × 10⁻¹² of the smallest possible K. Its smaller ω slightly weakens the ideal recovery guarantee."
      : "This design is within 10⁻⁹ of the largest possible ω. Select the other four-dimensional design to see how minimizing K changes the rows.") + " Both examples use rounded, independently checked directions."
      : "The comparison uses this particular design. A larger ω and a smaller K mean stronger bounds.";

    sensors.replaceChildren();
    for (const [i,row] of record.rows.entries()) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("aria-label", "Row " + (i + 1));
      input.addEventListener("change", () => {
        if (input.checked && selected.size < m) selected.add(i);
        else selected.delete(i);
        renderSubset();
      });
      const index = document.createElement("span");
      index.textContent = String(i+1);
      index.setAttribute("aria-hidden", "true");
      const norm = Math.hypot(...row);
      label.append(input, index);
      for (const value of row) {
        const cell = document.createElement("span");
        cell.className = "coef";
        const signed = value / norm;
        cell.title = signed.toFixed(6);
        cell.style.setProperty("--level", String(Math.abs(signed)));
        cell.dataset.negative = String(signed < 0);
        cell.setAttribute("aria-hidden", "true");
        label.append(cell);
      }
      sensors.append(label);
    }
    select(record.witness);
  }

  function run() {
    if (!record || !gain) return;
    if (worker) {
      stop();
      message.textContent = "Check stopped. No complete result for this run.";
      return;
    }
    const fail = () => {
      stop();
      message.textContent = "The check did not finish. Use the linked Python checker for a separate replay.";
    };
    try {
      const current = new Worker("proof.js");
      worker = current;
      progress.max = 2 * total;
      progress.value = 0;
      progress.hidden = false;
      checkButton.textContent = "Stop check";
      message.textContent = "Checking the frame score…";
      current.onmessage = event => {
        if (worker !== current) return;
        const data = event.data;
        if (data.done) {
          progress.value = data.done;
          if (data.done > total) message.textContent = "Checking least-squares amplification…";
        } else if (data.count === total && data.other === total) {
          stop();
          message.textContent = "Verified all " + format(total)
             + " blocks and both witnesses for ω and K with exact integers.";
        } else fail();
      };
      current.onerror = () => {
        if (worker === current) fail();
      };
      current.postMessage({frame: record, gain});
    } catch { fail(); }
  }

  dimension.addEventListener("change", setup);
  get("witness").addEventListener("click", () => record && select(record.witness));
  get("first").addEventListener("click", () => record && select(Array.from({length:m}, (_,i)=>i)));
  checkButton.addEventListener("click",run);
  window.addEventListener("pagehide", () => {
    if (worker) {
      stop();
      message.textContent = "The previous check was interrupted.";
    }
  });
  setup();
})();
