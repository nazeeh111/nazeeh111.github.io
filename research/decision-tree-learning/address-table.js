"use strict";

// The table in the article is the only copy of the address labels.
(() => {
  const table = document.getElementById("address-table");
  if (!table) return;
  const cells = Array.from(table.tBodies[0].rows).flatMap(row =>
    Array.from(row.cells).slice(1).map((cell, j) => ({
      cell,
      bits: row.cells[0].textContent + table.tHead.rows[0].cells[j+1].textContent,
      id: Number(cell.querySelector("sub").textContent)
    }))
  );
  const data = id => "d" + "₀₁₂₃₄₅₆₇₈"[id];

  function describe(entry) {
    const {bits, id} = entry;
    const face = cells.filter(x => x.bits[0] === bits[0] && x.bits[2] === bits[2]);
    const repeated = face.filter(x => face.some(y => y !== x && y.id === x.id));
    const third = repeated[0].bits[1] === repeated[1].bits[1] ? 1 : 3;
    const other = third === 1 ? 3 : 1;
    const pair = face.filter(x => x.bits[third] === bits[third]);
    const quick = pair[0].id === pair[1].id;
    const partner = cells.find(x => x !== entry && x.id === id);
    const free = Array.from(bits).findIndex((b, i) => b !== partner.bits[i]) + 1;
    const steps = [
      "Read bits 1 and 3. They give " + bits[0] + " and " + bits[2] + ".",
      "Bit " + (third+1) + " gives " + bits[third] + ". " +
      (quick ? "Both addresses point to " + data(id) + "." :
       data(pair[0].id) + " and " + data(pair[1].id) + " are still possible.")
    ];
    if (!quick) steps.push("Bit " + (other+1) + " gives " + bits[other] +
                          ", selecting " + data(id) + ".");
    steps.push("Read " + data(id) + " to get the answer.");
    return {steps, free, quick, face};
  }

  function select(entry) {
    const {steps, free, quick, face} = describe(entry);
    for (const x of cells) {
      x.button.setAttribute("aria-pressed", String(x === entry));
      x.button.classList.toggle("matching", x.id === entry.id);
      x.cell.classList.toggle("remaining", face.includes(x));
    }
    document.getElementById("address-label").textContent = "Address " + entry.bits;
    document.getElementById("address-steps").replaceChildren(...steps.map(line => {
      const item = document.createElement("li");
      item.textContent = line;
      return item;
    }));
    document.getElementById("address-total").textContent =
      (quick ? "4" : "5") + " reads · bit " + free + " is free in the certificate";
  }

  for (const x of cells) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.address = x.bits;
    button.setAttribute("aria-label", "Address " + x.bits + ", data bit " + x.id);
    button.append(...x.cell.childNodes);
    button.addEventListener("click", () => select(x));
    x.cell.append(button);
    x.button = button;
  }
  select(cells.find(x => x.bits === "0001"));
  document.getElementById("address-hint").hidden = false;
})();

// The graph in Figure 5. Each block is a list of 36 positions.
// Use the earliest realization of the hit colors printed in the table.
(() => {
  const panel = document.getElementById("half-example");
  if (!panel) return;
  const table = panel.querySelector("table");
  const choose = panel.querySelector(".block-pick");
  const log = panel.querySelector(".block-log");
  const hits = Array.from(table.tBodies[0].rows[0].cells).slice(1).map(cell => {
    const places = new Set();
    let pos = 1;
    for (const color of cell.textContent.match(/[01]/g) || []) {
      if (pos % 2 !== Number(color)) pos++;
      places.add(pos++);
    }
    return places;
  });

  function run(address) {
    const bits = address.toString(2).padStart(2, "0");
    let state = Number(bits[0]) ^ Number(bits[1]);
    log.querySelector("strong").textContent = "Address " + address + " starts at " + state;
    let cost = 0;
    let stopped = false;
    const events = [];
    for (let i = 0; i < hits.length; i++) {
      if (i === address) {
        events.push("Skip block " + i + ".");
        continue;
      }
      const path = [state];
      for (let j = 1; j <= 36; j++) {
        if (j % 2 === state) continue;
        cost++;
        if (hits[i].has(j)) {
          state = j % 2;
          path.push(state);
          if (path.length - 1 > address) {
            stopped = true;
            break;
          }
        }
      }
      const changes = path.length - 1;
      if (stopped) {
        events.push("Block " + i + " exceeds the limit of " + address +
                    " changes. Stop and answer zero.");
        state = 0;
        break;
      }
      events.push("Block " + i + (changes === 0 ? " keeps the bit at " + state :
        " changes the bit " + (changes === 1 ? "once" : changes + " times") +
        ", from " + path.join(" to ")) + ".");
    }
    for (const row of table.rows) {
      for (const cell of row.cells) {
        cell.classList.toggle("skipped", cell.cellIndex === address+1);
      }
    }
    log.querySelector("ol").replaceChildren(...events.map(note => {
      const li = document.createElement("li");
      li.textContent = note;
      return li;
    }));
    log.querySelector("b").textContent = "Answer " + state + " · " + cost +
      (cost === 1 ? " probe" : " probes");
    for (const button of choose.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(Number(button.textContent) === address));
    }
  }

  for (const button of choose.querySelectorAll("button")) {
    button.addEventListener("click", () => run(Number(button.textContent)));
  }
  run(2);
  choose.hidden = false;
})();
