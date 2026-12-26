"use strict";

// Preorder emitted by three-inputs/example.py. Letters a–p stand for bits 0–15.
(() => {
  const tree = [
    "abcd0no0p01op011dkl0m01lm011klno0p01op011mno0p01op0111lmno0p01op01111cdhi0j01ij011hin",
    "o0p01op011jno0p01op0111ijno0p01op01111dhikl0m01lm011jkl0m01lm0111ijkl0m01lm01111hikln",
    "o0p01op011mno0p01op0111lmno0p01op01111jklno0p01op011mno0p01op0111lmno0p01op011111ijkl",
    "no0p01op011mno0p01op0111lmno0p01op0111111bcdef0g01fg011efno0p01op011gno0p01op0111fgno",
    "0p01op01111defkl0m01lm011gkl0m01lm0111fgkl0m01lm01111efklno0p01op011mno0p01op0111lmno",
    "0p01op01111gklno0p01op011mno0p01op0111lmno0p01op011111fgklno0p01op011mno0p01op0111lmn",
    "o0p01op0111111cdefhi0j01ij011ghi0j01ij0111fghi0j01ij01111efhino0p01op011jno0p01op0111",
    "ijno0p01op01111ghino0p01op011jno0p01op0111ijno0p01op011111fghino0p01op011jno0p01op011",
    "1ijno0p01op0111111defhikl0m01lm011jkl0m01lm0111ijkl0m01lm01111ghikl0m01lm011jkl0m01lm",
    "0111ijkl0m01lm011111fghikl0m01lm011jkl0m01lm0111ijkl0m01lm01111111"
  ].join("");
  const count = 65536;

  // Equal branch probabilities give exact input counts without sampling.
  function census() {
    let cursor = 0;
    const rows = Array.from({length: 14}, (_, depth) => [depth, 0, 0, 0]);
    function visit(depth, size) {
      const c = tree[cursor++];
      if (c === "1" || c === "0") {
        for (const row of rows) {
          if (row[0] >= depth) ++row[1];
          else {
            if (c === "1") row[2] += size;
            row[3] += size;
          }
        }
      } else {
        ++rows[depth][1];
        visit(depth+1, size/2);
        visit(depth+1, size/2);
      }
    }
    visit(0, count);
    if (cursor !== tree.length) throw Error("Unexpected tree length");
    return rows;
  }

  const rows = census();
  if (typeof document === "undefined") {
    module.exports = {tree, rows};
    return;
  }
  const el = name => document.getElementById("depth-" + name);
  const slider = el("cut");
  const num = v => v.toLocaleString("en-US");
  const percent = v => Number((v * 100 / count).toFixed(2)) + "%";
  const bars = rows.map(([depth, , wrong, open]) => {
    const cell = document.createElement("div");
    const bar = document.createElement("i");
    const mistakes = document.createElement("i");
    const digit = document.createElement("span");
    digit.textContent = depth;
    cell.title = depth + " tests · " + percent(wrong) + " error · " + percent(open) + " unfinished";
    bar.style.height = percent(open);
    mistakes.style.height = percent(wrong);
    cell.append(bar, mistakes, digit);
    el("bars").append(cell);
    cell.addEventListener("click", () => {
      slider.value = depth;
      render();
      slider.focus({preventScroll: true});
    });
    return cell;
  });

  function render() {
    const [depth, leaves, wrong, open] = rows[Number(slider.value)];
    bars.forEach((bar, i) => bar.classList.toggle("chosen", i === depth));
    el("value").textContent = depth;
    el("leaves").textContent = num(leaves);
    el("errors").textContent = percent(wrong);
    el("open").textContent = percent(open);
    const verdict = depth === 13 ? "Every path finishes."
        : open <= count / 16 ? "Within the early stopping budget."
        : "Above the early stopping budget.";
    el("result").textContent = num(leaves) + (leaves === 1 ? " leaf. " : " leaves. ")
        + num(wrong) + " of the " + num(count) + " inputs are wrong. "
        + num(open) + " stop early. " + verdict;
  }
  slider.addEventListener("input", render);
  render();
  el("lab").hidden = false;
})();
