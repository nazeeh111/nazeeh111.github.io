"use strict";

// Verify every selectable omission in both dimensions. The optional
// separate Python comparison, not a third-party check, reads the publication's candidate.py.
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {tests,evaluate,encoder,compression,spectrum} = require("../research/seven-qubit-qutrit/test.js");
const reference = process.argv[2];
assert.equal(tests.length, 210);
assert.equal(new Set(tests).size, 210);
assert.equal(tests.filter(w => w.split("I").length === 7).length, 21);
const probes = [];
let count = 0;
for (const word of tests) {
  const single = word.replaceAll("I","").length === 1;
  for (const k of [3,4]) {
    const {frame, gram, failures, matrices, nonzero} = evaluate(word,k);
    assert.equal(frame.rows.length, 128);
    assert.deepEqual(failures, [word]);
    assert.equal(matrices.size, 210);
    assert.equal(nonzero.length, single ? 1 : 0);
    for (const w of nonzero) assert.deepEqual(matrices.get(w),gram);
    const target = matrices.get(word);
    assert.deepEqual(spectrum(gram), {eigenvalues:Array(k).fill(1), distance:0});
    for (const [label, m] of matrices) {
      const expected = label === word
        ? (k === 4 ? [-1,-1,1,1] : single ? [-1,-1,1] : [-1,0,1])
        : Array(k).fill(nonzero.includes(label) ? 1 : 0);
      assert.deepEqual(spectrum(m), {eigenvalues:expected, distance:Number(label === word)});
    }
    for (let i=0; i<k; i++) {
      for (let j=0; j<k; j++) {
        assert.equal(gram[i][j], Number(i === j));
        assert.equal(target[i][j], single
          ? (i !== j ? 0 : i === 0 || i === 3 ? 1 : -1)
          : Number(i+j === 3));
      }
    }
    if (["YIIIIII", "IIIIIIZ", "IXXIIII", "IYIIIIZ", "ZIIIIIZ"].includes(word)) {
      probes.push({k, word, ...frame, target});
    }
    count++;
  }
}
assert.throws(() => encoder("IIIIIII",3));
assert.throws(() => encoder("IIIZYYX",4));
assert.throws(() => encoder("IIIZIII",2));
assert.throws(() => compression(encoder("IIIZIII",3),"YQ"));
assert.throws(() => spectrum([[0,1,0],[0,0,0],[0,0,0]]));
assert.throws(() => spectrum([[1,1,0],[1,0,0],[0,0,0]]));
assert.deepEqual(spectrum([[0,0,0],[0,0,0],[0,0,1]]), {eigenvalues:[0,0,1], distance:0.5});
console.log("Verified " + count + " isometries and " + count*tests.length + " compressions and spectra.");
if (reference) {
  const script = [
    "import sys,json,runpy",
    "inspect=runpy.run_path(sys.argv[1])['inspect']",
    "cases=json.load(sys.stdin)",
    "for case in cases:",
    "    n,bad=inspect(case['rows'],case['k'])",
    "    assert n==[case['norm']]*case['k']",
    "    assert set(bad)=={case['word']}",
    "    assert bad[case['word']]==[[(x*n[0],0) for x in row] for row in case['target']]",
    "print('Independent complex checks passed on',len(cases),'inputs.')",
  ].join("\n");
  const stdout = execFileSync("python3",["-I","-B","-c",script,reference],
                              {input:JSON.stringify(probes),encoding:"utf8"});
  process.stdout.write(stdout);
}
