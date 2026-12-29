// Check the five examples in the reader's guide using only Node's standard library.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {resolve} = require('node:path');
const root = resolve(__dirname, '..');
const base = fs.existsSync(resolve(root, 'plane.js')) ? root : resolve(root, 'research/nowhere-zero');
const {presets, table, selection, coupled, edges, cut} = require(resolve(base, 'plane.js'));
const read = name => fs.readFileSync(resolve(base, name));
const html = read('index.html').toString('utf8');
const F = [0,1,2,3,4];
function counts(p) {
  const {inputs,outputs,left} = table(p);
  return [inputs,outputs,left];
}

assert.deepEqual(counts(presets.first), [16,8,4]);
assert.deepEqual(counts(presets.shift), [16,10,8]);
assert.deepEqual(counts(presets.unit), [16,9,6]);
assert.equal(table(presets.first).points[6].u, 4);
assert.equal(table(presets.first).points[6].v, 3);
for (const [key, expected] of [['v',4],['X',3],['Y',3]]) {
  const {labels,chosen,score} = selection(key);
  assert.equal(chosen.filter(Boolean).length,8);
  assert.equal(chosen[9],key === 'v');
  assert.equal(score,expected);
  // Expand by the 256 choices of X or Y, independent of the guide's recursion.
  const factors = labels.filter((_,i) => chosen[i]);
  let sum = 0;
  for (let mask=0; mask<256; ++mask) {
    let coefficient = 1, degree = 0;
    for (let i=0; i<8; ++i) {
      const pickX = (mask >> i) & 1;
      degree += pickX;
      coefficient *= {X:[0,1],Y:[1,0],'X + Y':[1,1],v:[2,1]}[factors[i]][pickX];
    }
    if (degree === 4) sum += coefficient;
  }
  assert.equal(score,sum % 5);
}

const points = F.flatMap(x => F.map(y => [x,y]));
let matrices = 0, tested = 0, minBefore = 25, minAfter = 25;
for (const [a,b] of points) for (const [c,d] of points) {
  const A = [a,b,c,d];
  const image = points.map(([x,y]) => [x,y,(a*x+b*y)%5,(c*x+d*y)%5]);
  const r = table([...A,1,2,3,4,1,2]);
  assert.equal(r.det !== 0,new Set(image.map(([,,u,v]) => 5*u+v)).size === 25);
  assert.equal(r.points.length,25);
  for (const p of r.points) {
    const [x,y,u,v] = image[5*p.x+p.y];
    assert.deepEqual([p.u,p.v],[u,v]);
    const valid = x!==1 && y!==2 && u!==3 && v!==4;
    assert.equal(p.kind,!valid ? 'fails' : (y+5-x)%5===2 ? 'line' : 'kept');
  }
  if (!r.det) continue;
  ++matrices;
  // Translating the input by its forbidden vector makes that vector zero.
  // Both output offsets and the line intercept still range over the field.
  for (const [s,t] of points) {
    const witnesses = image.filter(([x,y,u,v]) => x && y && u!==s && v!==t);
    minBefore = Math.min(minBefore,witnesses.length);
    for (let m=0;m<=5;m++) for (const k of F) {
      const removed = witnesses.filter(([x,y]) => m===5 ? x===k : y===(m*x+k)%5).length;
      const {inputs, outputs, left} = table([...A,0,0,s,t,m,k]);
      assert.equal(inputs,16);
      assert.equal(outputs,witnesses.length);
      assert.equal(left,witnesses.length-removed);
      minAfter = Math.min(minAfter,left);
      ++tested;
    }
  }
}
assert.deepEqual([matrices,tested,minBefore,minAfter],[480,360000,8,4]);
// Enumerate the complete four-dimensional input space directly, including
// points failing the first tests. Compare every mark in the eight panels.
const frequency = {};
for (const a of F) for (const b of F) {
  const result = coupled(a,b);
  let before=0, after=0;
  const seen = new Set();
  for (const [x,y] of points) for (const [u,v] of points) {
    const input = [x,y,u,v];
    const matrix = [[1,1,0,0],[1,4,0,0],[2*a,a,1,1],[2*b,b,1,4]];
    const image = matrix.map(row=>row.reduce((s,c,k)=>s+c*input[k],0)%5);
    seen.add(image.join(''));
    const passes = input.concat(image).every(t=>t!==0);
    const deleted = (3*x+y)%5===0;
    if (passes) {
      ++before;
      if (!deleted) ++after;
    }
    if (x && y && u && v && image[0] && image[1]) {
      const section = deleted ? result.removed : result.kept;
      const fiber = section.fibers[x-1];
      assert.deepEqual([fiber.x,fiber.y],[x,y]);
      assert.equal(fiber.points[4*(4-v)+u-1],passes);
    }
  }
  assert.equal(seen.size,625);
  assert.equal(after,32);
  assert.deepEqual([result.before,result.kept.count,result.removed.count],[before,after,before-after]);
  for (const section of [result.removed,result.kept])
    for (const fiber of section.fibers)
      assert.equal(fiber.points.filter(Boolean).length*4,section.count);
  frequency[before]=(frequency[before]||0)+1;
}
assert.deepEqual(frequency,{64:1,72:16,76:8});
for (const [x,y,n] of [[0,0,64],[1,0,72],[1,2,76]]) {
  assert.equal(coupled(x,y).before,n);
  assert.ok(html.includes('data-shift="'+x+y+'"'));
}
console.log('25 four-dimensional maps on 625 inputs each, counts 64/72/76 to 32.');
// Read every vertex labelling along both paths and multiply the input by K.
const inputSet = new Set(), outputSet = new Set();
let valid = 0;
for (const x of F) for (const y of F) for (const z of F) {
  const {input,output} = edges(x,y,z);
  inputSet.add(input.join(''));
  outputSet.add(output.join(''));
  const [a,b,c] = input;
  assert.deepEqual([a,(a+b)%5,(a+b+c)%5],[x,y,z]);
  assert.deepEqual(output,[(a+b)%5,(b+c)%5,(a+b+c)%5]);
  const accepted = !input.includes(0) && !output.includes(0);
  assert.equal(accepted,new Set([0,x,y,z]).size===4);
  if (accepted) ++valid;
}
assert.deepEqual([inputSet.size,outputSet.size,valid],[125,125,24]);
for (const [key,inputZero,outputZero] of [['123',false,false],['113',true,false],['121',false,true]]) {
  const {input,output} = edges(...key.split('').map(Number));
  assert.equal(input.includes(0),inputZero);
  assert.equal(output.includes(0),outputZero);
  assert.ok(html.includes('data-vertices="'+key+'"'));
}
console.log('Two spanning paths, 125 distinct inputs and outputs, 24 witnesses.');

// Count the unordered crossing pairs directly for every cut size.
const splits = Array.from({length:16},(_,i) => cut(i));
for (let c=0; c<=15; ++c) {
  let crossing=0, inside=0;
  for (let i=0; i<15; ++i) for (let j=i+1; j<15; ++j) {
    if (i<c && j>=c) ++crossing;
    if (j<c) ++inside;
  }
  assert.equal(crossing,splits[c]);
  assert.ok(crossing<=14+12*inside && crossing<=56);
}
assert.deepEqual(splits.flatMap((x,i)=>x===56?[i]:[]),[7,8]);
for (const bad of [-1,4.5,16]) assert.throws(()=>cut(bad),RangeError);
assert.ok(html.includes('id="cut-size" type="range" min="0" max="15" step="1" value="7"'));
assert.ok(html.includes('56 maximum') && html.includes('85.13 reported'));
console.log('All 16 group sizes for 15 columns, maximum 56 crossing pairs.');
const rows = [...html.matchAll(/<tr><th scope="row">(\d+)<\/th>((?:<td>[\d,]+<\/td>){4})<\/tr>/g)];
assert.equal(rows.length,8);
for (let j=0;j<8;j++) {
  const n = j+1, total = (n%2 ? 3 : 1)*8**Math.floor(n/2);
  const second = n===1 ? 4 : total * (n%2 ? 25/24 : 9/8);
  const other = n<=3 ? [3,6,13][j] : second/2;
  assert.equal(Number(rows[j][1]),n);
  const numbers = [...rows[j][2].matchAll(/<td>([\d,]+)<\/td>/g)];
  assert.deepEqual(numbers.map(m=>Number(m[1].replaceAll(',',''))),
    [total,second,n===1?2:total/2,other]);
}
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (m[1].startsWith('#')) assert.ok(html.includes('id="'+m[1].slice(1)+'"'));
  if (/^(https?:|[\/#])/.test(m[1])) continue;
  assert.ok(fs.existsSync(resolve(base,m[1].split('#')[0])),m[1]);
}
if (process.argv[2]) {
  const paper = fs.readFileSync(resolve(process.argv[2],'graded.pdf'));
  assert.ok(read('paper.pdf').equals(paper));
}
console.log('480 invertible matrices, 360000 normalized tests, minima 8 and 4.');
console.log('All substitutions, table entries and local resources checked.');
