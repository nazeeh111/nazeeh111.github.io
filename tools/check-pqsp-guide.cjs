"use strict";

// Exercise the same functions used by the four static research pages.
// Optionally compare against the tradeoffs directory from open-physics.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { view } = require("../research/pqsp-guide/examples.js");

function close(x, y) {
  assert(Math.abs(x - y) <= 2e-9 * Math.max(1, Math.abs(y)), x + " vs " + y);
}
function csv(base, name) {
  const [row, ...lines] = fs
    .readFileSync(path.join(base, name), "utf8")
    .trim()
    .split(/\r?\n/);
  return lines.map((line) => {
    const fields = line.split(",");
    return Object.fromEntries(row.split(",").map((key, i) => [key, fields[i]]));
  });
}

// Evaluate a product of real powers on the complete interval. Between
// two adjacent roots the logarithmic derivative decreases strictly.
function norm(terms) {
  const data = terms.filter(([, count]) => count > 0);
  const roots = data.map(([x]) => x).sort((a, b) => a - b);
  const magnitude = (t) =>
    data.reduce((v, [x, p]) => v * Math.abs(t - x) ** p, 1);
  let peak = Math.max(magnitude(-1), magnitude(1));
  for (let i = 1; i < roots.length; i++) {
    let a = roots[i - 1],
      b = roots[i];
    for (let j = 0; j < 60; j++) {
      const mid = (a + b) / 2;
      if (mid === a || mid === b) break;
      const d = data.reduce((sum, [x, p]) => sum + p / (mid - x), 0);
      if (d > 0) a = mid;
      else b = mid;
    }
    peak = Math.max(peak, magnitude((a + b) / 2));
  }
  return peak;
}
function best(roots, cap) {
  const memo = new Map();
  function prize(k, u, v, w) {
    if (k === 0) return u + v + w === 0 ? 1 : Infinity;
    const key = [k, u, v, w].join(",");
    if (memo.has(key)) return memo.get(key);
    let top = Infinity;
    for (let a = 0; a <= u; a++) {
      for (let b = 0; b <= v && a + b <= cap; b++) {
        for (let c = 0; c <= Math.min(w, cap - a - b); c++) {
          const n = norm([
            [roots[0][0], a],
            [roots[1][0], b],
            [roots[2][0], c],
          ]);
          top = Math.min(top, n * prize(k - 1, u - a, v - b, w - c));
        }
      }
    }
    memo.set(key, top);
    return top;
  }
  return (prize(4, ...roots.map((x) => x[1])) / norm(roots)) ** 2;
}
function calculation(base) {
  const b = 6 ** 0.2,
    a = (b - 1) / (b + 1);
  for (let cap = 3; cap <= 6; cap++) {
    const s = view("guide", cap);
    close(
      s.multiplier,
      best(
        [
          [-1, 2],
          [a, 10],
          [0.9, 0],
        ],
        cap,
      ),
    );
    assert.equal(
      s.loads.reduce((sum, x) => sum + x),
      12,
    );
    assert.equal(Math.max(...s.loads), cap);
  }
  for (const which of [0, 1]) {
    const z = which ? [0.125, -0.99, -1] : [0, -1, 1];
    const all = [
      [z[0], 44],
      [z[1], 2],
      [z[2], 2],
    ];
    const minimum = best(all, 12);
    for (const restart of [0, 1]) {
      const s = view("rates", which, restart);
      let prod = 1;
      for (let i = 0; i < 4; i++) {
        const first = Number(i < 2),
          second = Number(i < 2 === Boolean(restart));
        prod *= norm([
          [z[0], 12 - first - second],
          [z[1], first],
          [z[2], second],
        ]);
      }
      close(s.multiplier, (prod / norm(all)) ** 2);
      assert.equal(s.best, Math.abs(s.multiplier - minimum) < 1e-6);
      if (base) {
        const row = csv(base, "rates/cases/three.csv").find(
          (t) => t.case === (which ? "one-end" : "opposite"),
        );
        close(s.multiplier, Number(restart ? row.restart : row.continue));
        close(minimum, Number(row.optimal_hi));
      }
    }
  }
  for (let k = 2; k <= 12; k++) {
    let current = 0;
    for (let m = 0; m <= k; m++) {
      current = Math.max(current, (m * (k - m)) / k);
      close(view("strip", k, m).price, current);
    }
  }
  for (let cap = 1; cap <= 4; cap++) {
    const s = view("shifts", cap);
    const u2 = (u) => ((u + 17) ** 2 - 64 * u) / (u + 1);
    close(s.width, cap === 1 ? 197 : u2(0) / u2(Math.sqrt(320) - 1));
    if (base) {
      const row = csv(base, "shifts/cases/shifts.csv").find(
        (t) => t.case === "line-" + cap,
      );
      close(s.width, Number(row.hi));
    }
  }
}

async function check(page, width, noOverflow) {
  calculation();
  for (const name of ["guide", "rates", "strip", "shifts"]) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const demo = page.locator("[data-experiment]");
    const form = demo.locator("form");
    assert(await form.isVisible());
    const first = form.locator("[name=first]"),
      second = form.locator("[name=second]");
    const heading = demo.locator("[data-readout]");
    const compare = async (v, w) => {
      const s = view(name, v, w);
      assert.equal(await heading.innerText(), s.headline);
      assert.equal(await demo.locator("[data-note]").innerText(), s.detail);
      assert.equal(
        await demo.locator("svg").getAttribute("aria-label"),
        s.title,
      );
      await noOverflow();
    };
    if (name === "guide") {
      await compare(3);
      await first.press("End");
      await compare(6);
      await first.press("ArrowLeft");
      await compare(5);
    }
    if (name === "rates") {
      await compare(0, 0);
      await second.selectOption("1");
      await compare(0, 1);
      await first.selectOption("1");
      await compare(1, 1);
      await second.selectOption("0");
      await compare(1, 0);
    }
    if (name === "strip") {
      await compare(8, 2);
      await second.press("End");
      await compare(8, 8);
      await first.press("Home");
      await compare(2, 2);
      await first.press("End");
      await second.press("End");
      await compare(12, 12);
    }
    if (name === "shifts") {
      await compare(1);
      await first.press("ArrowRight");
      await compare(2);
      await first.press("End");
      await compare(4);
    }
    if (process.env.PAPER_SCREENS) {
      await demo.screenshot({
        path: path.join(
          process.env.PAPER_SCREENS,
          "pqsp-" + name + "-" + width + ".png",
        ),
      });
    }
  }
  console.log(width, "px, parallel QSP examples and keyboard controls passed");
}
module.exports = check;
if (require.main === module) {
  calculation(process.argv[2]);
  console.log(
    "Checked four degree limits, four cycle assignments, 88 strip points and four divisor budgets.",
  );
}
