"use strict";

// Each bit of an integer is one input. This order is the order of deletion.
const labels = ["a", "b", "c", "r", "s′", "x₁", "x₂", "x₃", "x₄", "x₅", "x₆", "x₇"];
const masks = labels.map((_, i) => 1 << i);
const full = (1 << labels.length) - 1;
const home = 4 | 1024 | 2048;
const bits = x => masks.filter(b => b & x);
const count = x => bits(x).length;
const names = x => bits(x).map(b => labels[Math.log2(b)]).join(", ");
const sensorGroups = [7 << 5, 7 << 7, 7 << 9];

function vote(word) {
  const switches = word & 7;
  const group = [1, 2, 4].indexOf(switches);
  const tallies = sensorGroups.map(g => count(word & g));
  const override = Boolean(word & (group === 2 ? 8 : 16)) && group >= 0;
  const result = group < 0 ? switches !== 0 : override || tallies[group] >= 2;
  return {result, group, tallies, override};
}
const yes = x => vote(x).result;
const minimal = x => yes(x) && bits(x).every(i => !yes(x ^ i));
const primes = [home];
for (let x = 1; x <= full; ++x) {
  if (x !== home && minimal(x)) primes.push(x);
}

function compare(p, loss, add) {
  const word = (p ^ loss) | add;
  if (!yes(word)) return {word, kind: "No", spare: 0};
  const spare = bits(add).find(b => yes(word ^ b)) || 0;
  return {word, kind: spare ? "Extra" : "Fix", spare};
}

function repairs(p, mode) {
  if (mode === "paper") {
    if (p !== home) throw new RangeError("Figure 2 uses the original input");
    return [1, 2, 8, 512, 3];
  }
  const found = new Set();
  for (const loss of bits(p)) {
    const works = x => yes((p ^ loss) | x);
    let left = full ^ p;
    if (mode === "all") {
      for (let x = left; x; x = (x - 1) & left) {
        if (works(x) && bits(x).every(i => !works(x ^ i))) found.add(x);
      }
    } else {
      while (works(left)) {
        let x = left;
        for (const i of bits(x)) if (works(x ^ i)) x ^= i;
        if (!x) throw new Error("The starting input must be minimal");
        found.add(x);
        left ^= x;
      }
    }
  }
  return Array.from(found);
}

function study(p, mode) {
  const losses = bits(p);
  const rows = repairs(p, mode).map(add => {
    const cells = losses.map(loss => compare(p, loss, add));
    const fixed = losses.reduce((k, b, i) => cells[i].kind === "Fix" ? k | b : k, 0);
    return {add, fixed, score: count(fixed), cells};
  });
  const best = Math.max(...rows.map(row => row.score));
  const winner = mode === "paper" ? rows.find(r => r.add === 512) : rows.find(r => r.score === best);
  const second = (p ^ winner.fixed) || winner.add;
  const options = [winner.fixed & -winner.fixed, second & -second];
  return {losses, rows, best, winner, second, options};
}

if (typeof module !== "undefined") {
  module.exports = {labels, masks, full, home, bits, names, vote, yes, primes, compare, repairs, study};
}

if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  const el = (tag, content = "") => {
    const node = document.createElement(tag);
    node.textContent = content;
    return node;
  };
  const press = (btn, on) => btn.setAttribute("aria-pressed", String(Boolean(on)));
  let current = home;
  let tryWord = home;
  let selected;
  const switches = masks.map((b, i) => {
    const role = i < 3 ? "Switch" : i < 5 ? "Override" : "Sensor";
    const btn = el("button", labels[i]);
    btn.type = "button";
    btn.setAttribute("aria-label", role + " " + labels[i]);
    btn.addEventListener("click", () => display(current ^ b));
    get(i < 3 ? "switches" : i < 5 ? "overrides" : "sensors").append(btn);
    return btn;
  });

  function display(x) {
    current = x;
    const {result, group, tallies, override} = vote(x);
    switches.forEach((btn, i) => press(btn, x & masks[i]));
    tallies.forEach((t, i) => {
      const band = get(labels[i]);
      band.classList.toggle("active", group === i);
      band.lastElementChild.textContent = t + " of 3";
    });
    let reason;
    if (group < 0) reason = result ? "At least two switches are on." : "No switch is on.";
    else if (override) reason = (group === 2 ? "r" : "s′") + " overrides group " + labels[group] + ".";
    else reason = "Group " + labels[group] + " has " + tallies[group] + " of 3 high. It needs two.";
    get("answer").replaceChildren(el("strong", result ? "Yes" : "No"), el("span", reason));
    get("answer").classList.toggle("ok", result);
  }

  function select(button, loss, add, cell) {
    if (selected) press(selected, false);
    selected = button;
    press(button, true);
    tryWord = cell.word;
    const why = cell.spare ? "Yes. You could leave out " + names(cell.spare) + "."
      : cell.kind === "Fix" ? "Yes. Every added bit is necessary."
      : "No. These bits do not restore the vote.";
    get("trial").replaceChildren(el("strong", "Lose " + names(loss) + " and add " + names(add) + "."),
                                 el("span", why));
  }

  function render() {
    const p = Number(get("prime").value);
    const menu = get("mode");
    menu.options[0].disabled = p !== home;
    if (p !== home && menu.value === "paper") menu.value = "recorded";
    const {losses, rows, best, winner, second, options} = study(p, menu.value);
    const tag = (text, scope) => {
      const th = el("th", text);
      th.scope = scope;
      return th;
    };
    get("compare").textContent = rows.length + " possible additions after losing one bit of {" + names(p) + "}";
    const top = el("tr");
    top.append(tag("Add", "col"), ...losses.map(i => tag("Lose " + names(i), "col")), tag("Count", "col"));
    get("losses").replaceChildren(top);
    get("rows").replaceChildren();
    selected = null;
    for (const row of rows) {
      const tr = el("tr");
      tr.classList.toggle("winner", row === winner);
      tr.append(tag(names(row.add), "row"));
      row.cells.forEach((cell, i) => {
        const td = el("td");
        const btn = el("button", cell.kind);
        btn.type = "button";
        btn.className = cell.kind.toLowerCase();
        btn.setAttribute("aria-label", "Lose " + names(losses[i]) + ", add " + names(row.add) + ", " + cell.kind);
        press(btn, false);
        const show = () => select(btn, losses[i], row.add, cell);
        btn.addEventListener("click", show);
        if (!selected && row === winner && cell.kind === "Fix") show();
        td.append(btn);
        tr.append(td);
      });
      tr.append(el("td", String(row.score)));
      get("rows").append(tr);
    }
    const first = "Adding {" + names(winner.add) + "} repairs " + best +
      (best === 1 ? " loss" : " losses") + " minimally, the highest count.";
    const rule = winner.fixed === p ? " It covers all losses, so use the repair as the second group."
                                    : " Put the missed losses in the second group.";
    get("choice").replaceChildren(el("span", first + rule),
      el("span", "Pick one bit from {" + names(winner.fixed) + "} and one from {" + names(second) + "}."),
      el("strong", "Try " + names(options[0]) + " or " + names(options[1]) + " first."));
  }

  for (const p of primes) {
    const option = el("option", names(p));
    option.value = String(p);
    get("prime").append(option);
  }
  get("reset").addEventListener("click", () => display(home));
  get("prime").addEventListener("change", render);
  get("mode").addEventListener("change", render);
  get("load").addEventListener("click", () => {
    display(tryWord);
    switches[0].focus({preventScroll: true});
    document.querySelector(".wired").scrollIntoView({block:"center"});
  });
  display(home);
  render();
  document.querySelectorAll(".board").forEach(box => { box.hidden = false; });
}
