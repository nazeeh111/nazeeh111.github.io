/* Update the page only after the two independent integer checks agree. */
"use strict";
(() => {
  const byId = name => document.getElementById(name);
  const picker = byId("example");
  const signs = byId("words");
  const range = byId("lag");
  const chart = byId("chart");
  const link = byId("download");
  const signed = n => String(n).replace("-", "−");
  let stats, url;

  function showShift(s) {
    range.value = s;
    const total = stats.correlations[s];
    const desc = "Shift " + s + " gives " + signed(stats.a[s]) + " from A and " + signed(stats.b[s]) +
      " from B. Sum " + signed(total) + (total === -2 ? " passes." : " fails.");
    byId("current").textContent = desc;
    range.setAttribute("aria-valuetext", desc);
    byId("marker").setAttribute("d", "M" + (2*s-1) + " 0v128");
  }

  function step(direction) {
    const failures = stats.failed_lags;
    if (!failures.length) return;
    const value = Number(range.value);
    const s = direction > 0 ? failures.find(i => i > value) ?? failures[0] :
      failures.slice().reverse().find(i => i < value) ?? failures[failures.length-1];
    showShift(s);
  }

  function display(rows) {
    const result = Legendre333.check(rows);
    stats = result;
    const {accepted, sums, correlations, failed_lags: failed} = result;
    const prefix = accepted ? "All conditions pass." : "This pair fails.";
    byId("verdict").textContent = prefix + " The sums are " + sums.map(signed).join(" and ") +
      ". " + (332-failed.length) + " of 332 shifts pass.";
    const table = document.createDocumentFragment();
    const peak = Math.max(1, ...correlations.slice(1).map(v => Math.abs(v+2)));
    const bars = [];
    for (let s = 1; s < 333; s++) {
      const v = correlations[s];
      const row = document.createElement("tr");
      for (const [i, t] of [s, stats.a[s], stats.b[s], v, v === -2 ? "Pass" : "Fail"].entries()) {
        const cell = document.createElement(i ? "td" : "th");
        if (!i) cell.scope = "row";
        cell.textContent = signed(t);
        row.append(cell);
      }
      table.append(row);
      if (v !== -2) bars.push("M" + (2*s-1) + " 64v" + (-60*(v+2)/peak).toFixed(3));
    }
    byId("rows").replaceChildren(table);
    byId("rows").closest(".scroll").scrollTop = 0;
    byId("bars").setAttribute("d", bars.join(" "));
    byId("previous").disabled = byId("next").disabled = !failed.length;
    showShift(failed[0] || 1);
    const lengths = stats.projections.filter(x => x.pass).map(x => x.length);
    byId("counts").textContent = (lengths.length ? "The compression equations pass at lengths " +
      lengths.join(", ") + "." : "All five compression tests fail.") + " Of the 116 nonzero shifts divisible by 3 or 37, " +
      (116-stats.axesFailed.length) + " pass.";
    byId("gap").textContent = stats.ready ?
      "The 70-check criterion applies. " + stats.remainingFailed.length + " of those 70 shifts fail." :
      "The 70-check criterion needs both sums, the compression equations and those 116 shifts to pass.";
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob([JSON.stringify({signs: rows, ...result}, null, 2) + "\n"],
      {type: "application/json"}));
    link.href = url;
    byId("error").textContent = "";
    byId("report").hidden = false;
  }

  function startEdit() {
    picker.value = "custom";
    byId("report").hidden = true;
    byId("error").textContent = "";
  }

  function choose() {
    if (picker.value === "custom") {
      startEdit();
      byId("edit").open = true;
      signs.focus();
      signs.select();
      return;
    }
    const rows = Legendre333.example(picker.value);
    signs.value = JSON.stringify(rows);
    display(rows);
  }

  picker.addEventListener("change", choose);
  signs.addEventListener("input", startEdit);
  byId("input").addEventListener("submit", event => {
    event.preventDefault();
    try {
      display(Legendre333.read(signs.value));
    } catch (e) {
      byId("report").hidden = true;
      byId("error").textContent = e.message;
    }
  });
  range.addEventListener("input", () => showShift(Number(range.value)));
  chart.addEventListener("click", e => {
    const box = chart.getBoundingClientRect();
    const s = Math.floor((e.clientX-box.left)*332/box.width) + 1;
    showShift(Math.min(332, Math.max(1, s)));
  });
  byId("previous").addEventListener("click", () => step(-1));
  byId("next").addEventListener("click", () => step(1));
  choose();
  byId("lab").hidden = false;
})();
