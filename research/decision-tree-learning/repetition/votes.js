"use strict";

const fits = typeof module === "undefined" ? voteTrees : require("./trees.js");
const voters = "ABCDE";
const label = yes => yes ? "Yes" : "No";
const word = x => x.toString(2).padStart(5, "0").split("").reverse().join("");

function ballot(x, setting) {
  const digits = word(x);
  const approvals = [...digits].filter(bit => bit === "1").length;
  const steps = [];
  let tree = fits[setting].tree;
  while (Array.isArray(tree)) {
    const [bit, low, high] = tree;
    const yes = (x & bit) !== 0;
    steps.push([voters[Math.log2(bit)], Number(yes)]);
    tree = yes ? high : low;
  }
  const actual = Number(approvals >= 3);
  return {digits, approvals, actual, prediction: tree, correct: tree === actual, steps};
}

function start(document) {
  const byId = id => document.getElementById(id);
  const switches = [...voters].map((v, i) => byId("vote-" + i));
  const controls = [...document.querySelectorAll('input[name="share"]')];
  const choices = [
    "This tree asks only A. Even four people voting against A cannot change its prediction.",
    "This tree asks enough of A, B and C to get their majority. D and E never get a say.",
    "This tree asks for a fourth or fifth vote whenever the first three disagree.",
    "Without a share cutoff the learner finds the same tree as at one eighth."
  ];
  let x = 25, setting = 1;
  const boxes = [];
  // Put ballots in reading order by A, B, C, D, E.
  for (let k = 0; k < 32; k++) {
    const id = parseInt(word(k), 2);
    const button = document.createElement("button");
    button.type = "button";
    button.addEventListener("click", () => { x = id; draw(); });
    byId("grid").append(button);
    boxes.push([id, button]);
  }

  function draw() {
    const b = ballot(x, setting);
    const fit = fits[setting];
    switches.forEach((button, i) => {
      const yes = !!(x & (1 << i));
      button.setAttribute("aria-pressed", String(yes));
      button.querySelector("span").textContent = label(yes);
    });
    const verdict = byId("verdict");
    verdict.textContent = "Majority " + label(b.actual) + " · Tree " + label(b.prediction);
    verdict.className = b.correct ? "" : "miss";
    byId("how").textContent = b.approvals + " in favor. " +
      (b.correct ? "The tree is right." : "The tree is wrong.");
    const path = byId("path");
    path.replaceChildren();
    for (const [voter, yes] of b.steps) {
      const step = document.createElement("li");
      step.textContent = voter + " " + label(yes);
      path.append(step);
    }
    byId("note").textContent = choices[setting];
    for (const [id, button] of boxes) {
      const record = ballot(id, setting);
      button.setAttribute("aria-pressed", String(id === x));
      button.setAttribute("aria-label", record.digits.split("").join(" ") + ", " +
        (record.correct ? "right" : "wrong"));
      button.className = record.correct ? "" : "miss";
      button.textContent = record.digits + (record.correct ? " ✓" : " ×");
    }
    byId("score").textContent = fit.leaves + " leaves · " +
      fit.wrong.length + " errors in 32 ballots";
  }
  for (const control of controls) {
    control.checked = Number(control.value) === setting;
    control.addEventListener("change", () => {
      if (control.checked) { setting = Number(control.value); draw(); }
    });
  }
  switches.forEach((button, i) => button.addEventListener("click", () => {
    x ^= 1 << i;
    draw();
  }));
  byId("reset").addEventListener("click", () => { x = 25; draw(); });
  draw();
  byId("lab").hidden = false;
}

if (typeof module !== "undefined") module.exports = {fits, ballot, start};
if (typeof document !== "undefined") start(document);
