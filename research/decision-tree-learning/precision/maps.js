"use strict";

(function () {
  const fits = typeof module === "undefined" ? window.spareTrees : (() => {
    // Keep the training output identical in the browser and in the replay.
    const source = require("node:fs").readFileSync(require("node:path").join(__dirname, "trees.js"), "utf8");
    return JSON.parse(source.match(/^window\.spareTrees = (.+);$/m)[1]);
  })();
  const names = "ABCDEFGH";
  const modes = ["Pass 1", "Pass 2", "Pass 3", "Deep fit"];
  const method = [
    "Ask for a majority of E, F and G.",
    "Use that majority to choose which pair to ask.",
    "Check the other pair when needed, then ask H if it decides.",
    "Start again with the proof’s lower cutoffs."
  ];
  const say = x => x ? "Yes" : "No";
  const digits = (x, shift = 0, n = 2) => Array.from({length:n}, (_,i) => (x >> (i+shift)) & 1).join("");

  function evaluate(input, fit) {
    const pairA = Number(Boolean(input & 3));
    const pairB = Number((input & 12) === 12);
    const majority = Number([16,32,64].filter(bit => input & bit).length >= 2);
    const result = pairA === pairB ? pairA : pairA ? majority : input >> 7;
    const reason = pairA === pairB ? "The two pairs agree." :
      pairA ? "Only the first pair votes Yes. E, F and G decide by majority." :
      "Only the second pair votes Yes. H decides alone.";
    const path = [];
    let node = fits[fit].tree;
    while (Array.isArray(node)) {
      const bit = Number(Boolean(node[0] & input));
      path.push(names[Math.log2(node[0])] + "=" + bit);
      node = node[1+bit];
    }
    return {result, predicted:node, right:node === result, path, reason};
  }

  // A letter at the left of the displayed pair occupies the lower bit.
  const reverse = x => (x >> 1) | ((x & 1) << 1);
  const cell = (row, col) => 4*reverse(row) + reverse(col);

  function mount(document) {
    const el = id => document.getElementById(id);
    const make = (kind, label, cls) => {
      const element = document.createElement(kind);
      element.className = cls;
      element.textContent = label;
      return element;
    };
    let input = 12, fit = 1;
    const stages = Array.from(el("stages").children);
    stages.forEach((btn,i) => btn.addEventListener("click", () => { fit = i; draw(); }));

    function map(id, shift) {
      const keys = [];
      const box = el(id);
      const columns = names.slice(shift,shift+2), rows = names.slice(shift+2,shift+4);
      box.append(make("span", rows + " ↓", "axis"));
      const labels = ["00","01","10","11"];
      for (const pair of labels) box.append(make("span", columns + " " + pair, "axis"));
      for (let row=0;row<4;row++) {
        box.append(make("span",labels[row],"axis"));
        for (let col=0;col<4;col++) {
          const k = cell(row,col);
          const btn = make("button", "", "cell");
          btn.type = "button";
          const choose = () => {
            input = (input & ~(15 << shift)) | (k << shift);
            draw();
          };
          btn.addEventListener("click", choose);
          btn.addEventListener("keydown", event => {
            const delta = {ArrowUp:[-1,0],ArrowRight:[0,1],ArrowDown:[1,0],ArrowLeft:[0,-1]}[event.key];
            if (!delta) return;
            event.preventDefault();
            const next = keys[cell((row+delta[0]+4)%4,(col+delta[1]+4)%4)];
            next.focus();
            next.click();
          });
          keys[k] = btn;
          box.append(btn);
        }
      }
      return () => keys.forEach((btn,k) => {
        const chosen = ((input >> shift) & 15) === k;
        const missed = shift ? !evaluate((input&15) | (k<<4),fit).right : fits[fit].cells[k];
        btn.className = "cell " + (missed ? "miss" : "clear");
        btn.setAttribute("aria-pressed",String(chosen));
        btn.tabIndex = chosen ? 0 : -1;
        btn.textContent = shift ? (missed ? "×" : "✓") : String(missed);
        const outcome = shift ? (missed ? "mistake" : "correct") : missed + " mistakes";
        btn.setAttribute("aria-label",columns + " " + digits(k) + ", " + rows + " " + digits(k,2) + ", " + outcome);
      });
    }

    const pairs = map("pairs",0), rest = map("rest",4);
    const votes = Array.from(names, (letter,i) => {
      const btn = make("button","","vote");
      btn.type = "button";
      btn.setAttribute("aria-label","Vote " + letter);
      btn.addEventListener("click", () => { input ^= 1<<i; draw(); });
      el("votes").append(btn);
      return btn;
    });
    el("start").addEventListener("click", () => { fit = 1; input = 12; draw(); });

    function draw() {
      stages.forEach((btn,i) => btn.setAttribute("aria-pressed",String(fit===i)));
      const current = fits[fit];
      el("summary").textContent = method[fit] + " " + current.leaves + " leaves · " + current.states.toLocaleString("en-US") + " faces this pass";
      pairs();
      rest();
      votes.forEach((btn,i) => {
        const on = Boolean(input & (1<<i));
        btn.setAttribute("aria-pressed",String(on));
        btn.textContent = names[i] + " " + Number(on);
      });
      const v = evaluate(input,fit);
      const verdict = el("verdict");
      verdict.className = v.right ? "right" : "wrong";
      verdict.textContent = (v.right ? "Correct" : "Mistake") + " · Rule " + say(v.result) + " · Tree " + say(v.predicted);
      el("explain").textContent = v.reason;
      el("route").textContent = modes[fit] + "   " + v.path.join(" → ") + " → " + say(v.predicted);
    }
    draw();
    el("lab").hidden = false;
  }

  if (typeof module !== "undefined") module.exports = {fits, evaluate, cell, digits, mount};
  else mount(document);
})();
