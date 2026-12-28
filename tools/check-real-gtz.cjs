'use strict';
// Cross-check every input offered by the reader against both completed squares.
// Running the proof through independent formulas catches an inverted sign, a
// switched row label, an incorrect zero-input rule or an error in the witness.
const assert = require('node:assert/strict');
const path = require('node:path');
const {readFileSync} = require('node:fs');
const root = path.join(__dirname, '../research/real-gtz');
const {triples, fraction, repeated, example} = require(path.join(root,'reader.js'));

const sets = triples();
assert.equal(sets.length, 20);
assert.equal(new Set(sets.map(r => r.join(''))).size, 20);
assert.equal(fraction(0,0), '—');
assert.equal(fraction(0,12), '0');
assert.equal(fraction(3,18), '1/6');
assert.equal(fraction(7,42), '1/6');
assert.equal(repeated(-3), '−√5');
assert.equal(repeated(2), '2√5/3');
assert.equal(repeated(0), '0');

function verify(rows, inputs) {
  const z = example(rows,inputs);
  const [x,y,u] = inputs;
  const total = 9*(x*x+y*y+u*u) + 15*(x+y+u)**2;
  const sel = [], other = [];
  inputs.forEach((v,i) => (rows.includes(i+1) ? sel : other).push(v));
  const raw = sel.reduce((sum,a) => sum+9*a*a,0) + other.length*5*(x+y+u)**2;
  assert.equal(z.total, total);
  assert.equal(z.kept, raw);
  assert.equal(z.target, sel.length >= 2);
  if (other.length === 0) {
    assert.equal(6*raw-total, 15*((x-y)**2+(y-u)**2+(u-x)**2));
  } else if (other.length === 1) {
    const [a,b] = sel;
    assert.equal(2*(6*raw-total), 45*(a-b)**2+3*(5*a+5*b+2*other[0])**2);
  }
  assert.equal(z.tight, total !== 0 && (other.length < 2 ? 6*raw === total : raw === 0));
  const displayed = fraction(z.kept,z.total);
  if (total === 0) assert.equal(displayed,'—');
  else {
    const [num,den=1] = displayed.split('/').map(Number);
    assert.equal(num*total,den*raw);
  }
  return z;
}
const counts = [0,0,0,0];
let checks=0;
for (const rows of sets) {
  assert(rows.every((j,i) => j>=1 && j<=6 && (!i || rows[i-1]<j)));
  const start = verify(rows,[1,1,1]);
  const worst = verify(rows,start.worst);
  assert(worst.tight && worst.total > 0);
  counts[rows.filter(i => i>3).length]++;
  for(let a=-5; a<=5; ++a) for(let b=-5; b<=5; ++b) for(let c=-5; c<=5; ++c) {
    verify(rows,[a,b,c]);
    checks++;
  }
}
assert.deepEqual(counts,[1,9,9,1]);
console.log('All twenty worst inputs verified and '+checks+' slider settings checked.');

// Test the HTML wiring without a dependency on a graphical browser.
class Element extends EventTarget {
  constructor(tag,attrs='') {
    super(); this.tag=tag; this.children=[]; this.style={}; this.hidden=/\bhidden\b/.test(attrs);
    this.value=attrs.match(/\bvalue="([^"]*)"/)?.[1];
  }
  append(...children){this.children.push(...children);}
  setAttribute(name,value){this[name]=value;}
  get valueAsNumber(){return Number(this.value);}
  send(type){this.dispatchEvent(new Event(type));}
}
const html=readFileSync(path.join(root,'index.html'),'utf8');
const elements={};
for(const [attrs,tag,id] of html.matchAll(/<([a-z]+)\s[^>]*?\bid="([^"]+)"[^>]*>/g)){
  assert(!elements[id]); elements[id]=new Element(tag,attrs); elements[id].id=id;
}
const get=id=>{assert(elements[id],id);return elements[id];};
const document={createElement:t=>new Element(t),getElementById:get};
require('node:vm').runInNewContext(readFileSync(path.join(root,'reader.js'),'utf8'),{document});
assert.equal(get('experiment').hidden,false);
assert.equal(get('share').textContent,'7/18');
const options = get('choices').children.map(el=>el.children[0]);
assert.equal(options.length,20);
assert.equal(options.find(e=>e.checked).value,'124');
for (const radio of options){
  options.forEach(e=>e.checked=e===radio);
  radio.send('change');
  const rows=radio.value.split('').map(Number);
  assert.equal(get('picked').textContent,radio.value);
  get('worst').send('click');
  const val = ['a','b','c'].map(i=>get(i).valueAsNumber);
  const worst = verify(rows,val);
  assert(worst.tight);
  assert.equal(get('share').textContent,worst.target?'1/6':'0');
  assert.equal(get('guarantee').textContent,get('share').textContent);
  assert.equal(get('squares').children.length,6);
  for(const [i,row] of get('squares').children.entries()) {
    assert.equal(row.children[4].textContent,rows.includes(i+1)?'Yes':'No');
    assert.equal(row.children[3].textContent,fraction(worst.squares[i],9));
    assert.equal(row.children[1].textContent,worst.readings[i]);
    const bar=row.children[2].children[0].children[0];
    assert.equal(parseFloat(bar.style.width),100*worst.squares[i]/Math.max(...worst.squares));
  }
  get('equal').send('click');
  for(const id of ['a','b','c']){assert.equal(get(id).valueAsNumber,1);get(id).value=0;get(id).send('input');}
  assert.equal(get('share').textContent,'—');
  assert(!get('arithmetic').textContent.includes('NaN'));
}
console.log('Row changes, worst inputs, numerical labels, bar lengths, reset and zero states passed.');
