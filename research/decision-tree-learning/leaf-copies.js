"use strict";

// A copy of the test has one accepting exit and three zero exits.
function countCopies(groups) {
  if (!Number.isInteger(groups) || groups < 1 || groups > 6) {
    throw new RangeError("Choose one to six groups.");
  }
  let open = 1;
  let ones = 0;
  const rows = [];
  for (let i = 1; i <= groups; ++i) {
    const copies = open;
    ones += copies;
    open = 3 * copies;
    rows.push({group: i, copies, open});
  }
  return {rows, ones, zeros: open, leaves: ones + open};
}

if (typeof document !== "undefined") {
  const panel = document.getElementById("copy-count");
  const slider = document.getElementById("copy-groups");
  const body = document.getElementById("copy-rows");
  const fmt = new Intl.NumberFormat("en-US");
  function updateCopies() {
    const groups = Number(slider.value);
    const result = countCopies(groups);
    document.getElementById("copy-label").textContent =
      groups + (groups === 1 ? " group" : " groups") + " · " + 3 * groups + " bits";
    const fragment = document.createDocumentFragment();
    for (const {group, copies, open} of result.rows) {
      const row = document.createElement("tr");
      const title = document.createElement("th");
      title.scope = "row";
      title.textContent = String(group);
      row.append(title);
      for (const number of [copies, open]) {
        const cell = document.createElement("td");
        cell.textContent = fmt.format(number);
        row.append(cell);
      }
      fragment.append(row);
    }
    body.replaceChildren(fragment);
    document.getElementById("copy-result").textContent =
      fmt.format(result.ones) + " ending in 1 + " + fmt.format(result.zeros) + " ending in 0";
    document.getElementById("copy-total").textContent = fmt.format(result.leaves) + " leaves";
  }
  slider.addEventListener("input", updateCopies);
  updateCopies();
  panel.hidden = false;
}

if (typeof module !== "undefined") module.exports = {countCopies};
