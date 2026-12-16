// Local checks use the originally published rows, independently of the clock rule.
// Pass the 05-state-avoidance directory to compare the complete table and catalog.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { gunzipSync } = require("node:zlib");
const { parseRuns, step, replay } = require("../research/state-avoidance/replay.js");

const example = "0 9200 1 9183 2 9151 3 9098 9216";
const good = replay(parseRuns(example));
const bad = replay(parseRuns(example.replace("9098", "9097")));
assert.equal(good.length, bad.length + 1);
assert.equal(good.first, -1);
assert.deepEqual(good.trace.map(x => x.image.length), [514, 138, 138, 42, 42, 17, 17, 8, 7]);
assert.deepEqual(good.trace.at(-1).image, [1, 277, 305, 505, 509, 511, 10241]);
assert.equal(bad.first, 32);
assert.deepEqual(bad.trace.at(-1), {
  clocks: 9216, hits: 38, image: [0, 1, 275, 501, 505, 509, 10241]
});
assert.deepEqual(replay([0]).trace[0].image, replay([10240]).trace[0].image);
for (const text of ["", "-1", "1.5", "1e3", "9 0 3x", "1000000", "1 ".repeat(33)]) {
  assert.throws(() => parseRuns(text), /whole numbers/);
}
assert.deepEqual(parseRuns(" 0  002\t999999\n"), [0, 2, 999999]);
console.log("Both example words, cycle wrap and input recovery checked");

function checkArchive(root) {
  const data = readFileSync(join(root, "resolution", "dfa.json.gz"));
  assert.equal(createHash("sha256").update(data).digest("hex"),
    "8756226cb77871dbf07977019c9684fc9c1bd788d727b5695592b3fb285f52ad");
  const { a, b } = JSON.parse(gunzipSync(data));
  assert.equal(a.length, 20481);
  assert.equal(b.length, 20481);
  for (let i = 0; i < a.length; i++) {
    assert.equal(step(i, 0), a[i]);
    const next = i === 0 ? 0 : i === 10240 || i === 20480 ? i - 10239 : i + 1;
    assert.equal(b[i], next);
    assert.equal(step(i, 1), a[b[i]]);
  }

  const lines = readFileSync(join(root, "minimum", "shortest.txt"), "ascii").trim().split("\n");
  assert.equal(lines.length, 210);
  assert.equal(new Set(lines).size, 210);
  assert(lines.includes(example));
  let deletions = 0;
  for (const line of lines) {
    const runs = parseRuns(line);
    const word = replay(runs);
    assert.equal(word.first, -1, line);
    assert.equal(word.length, good.length);
    for (let i = 0; i < runs.length; i++) {
      const withoutGate = runs.slice();
      const dropped = withoutGate.splice(i, 1)[0];
      // A final run of clocks has no effect on avoidance.
      if (i < withoutGate.length) withoutGate[i] += dropped;
      assert(replay(withoutGate).first >= 0);
      deletions++;
      if (runs[i]) {
        const withoutClock = runs.slice();
        withoutClock[i]--;
        assert(replay(withoutClock).first >= 0);
        deletions++;
      }
    }
  }
  assert.equal(deletions, 3570);
  console.log("Checked 40,962 transition entries,", lines.length, "catalog lines and", deletions, "deletions");
}

if (process.argv[2]) checkArchive(process.argv[2]);
