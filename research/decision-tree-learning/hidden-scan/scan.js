"use strict";
const names = "ABCD";
function orders(s) {
  if (!s) return [""];
  return [...s].flatMap(k => orders(s.replace(k,"")).map(t => k + t));
}
const all = orders(names);

function observe(order, limit) {
  return [...names].map(letter => order.indexOf(letter) >= limit);
}

// This stage receives only the yes/no table. Equal counts give an
// unordered group. Any order within such a group is still possible.
function recover(rows) {
  const totals = [...names].map((_, j) => rows.reduce((s,r) => s + Number(r[j]),0));
  const groups = Array.from({length: rows.length+1}, (_,i) =>
    [...names].filter((_,j) => totals[j] === i).join("")).filter(Boolean);
  const surviving = all.filter(t => {
    const seq = [...t].map(k => totals[names.indexOf(k)]);
    return seq.every((v,j) => !j || seq[j-1] <= v);
  });
  return {totals, groups, surviving};
}

if (typeof document !== "undefined") {
  const byId = id => document.getElementById(id);
  const buttons = Array.from(document.querySelectorAll("[data-limit]"));
  let secret = "CADB";
  let limits = new Set([2]);
  function display() {
    const observed = [];
    byId("results").innerHTML = buttons.map(btn => {
      const limit = Number(btn.dataset.limit);
      const active = limits.has(limit);
      btn.setAttribute("aria-pressed", String(active));
      const row = observe(secret,limit);
      if (active) observed.push(row);
      const cells = row.map(v => !active ? '<td class="unknown" aria-label="No test">–</td>'
        : v ? '<td class="yes">Yes</td>' : '<td class="no">No</td>').join("");
      return '<tr><th scope="row">' + limit + '</th>' + cells + '</tr>';
    }).join("");
    const {totals,groups,surviving} = recover(observed);
    byId("sums").innerHTML = '<tr><th scope="row">Yeses</th>' +
      totals.map(t => '<td>'+t+'</td>').join("") + '</tr>';
    const solved = surviving.length === 1;
    byId("remaining").textContent = solved ? "Only one order fits" : surviving.length + " possible orders";
    byId("count").textContent = observed.length * 4 + " tests";
    byId("sequence").innerHTML = groups.map(g =>
      '<span class="slot'+(g.length === 1 ? ' single' : '')+'">'+[...g].join(" · ")+'</span>'
    ).join('<span class="arrow">→</span>');
    const spoken = groups.map(g => [...g].join(" and ")+(g.length > 1 ? " in any order" : "")).join(", then ");
    byId("sequence").setAttribute("aria-label",spoken);
    byId("clue").textContent = solved
      ? "Read from zero yeses to three. " + groups[0] + " is first and " + groups[3] + " is last."
      : limits.size ? "Switches in the same box are still tied. Try another limit to separate them."
      : "Every order is possible. Pick a limit to begin.";
    byId("list").innerHTML = surviving.map(s => "<li>"+s+"</li>").join("");
  }
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const n = Number(button.dataset.limit);
      if (limits.has(n)) limits.delete(n); else limits.add(n);
      display();
    });
  }
  byId("reset").addEventListener("click", () => {limits.clear();display();});
  byId("shuffle").addEventListener("click", () => {
    secret = all[(all.indexOf(secret)+7) % all.length];
    limits.clear();
    display();
  });
  display();
  byId("lab").hidden = false;
}
if (typeof module !== "undefined") module.exports = {all, observe, recover};
