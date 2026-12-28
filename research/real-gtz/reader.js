'use strict';
// Multiply every square by nine so the entire calculation uses integers.
// Floating point is used only for CSS widths.
function triples() {
  const list = [];
  for (let i = 1; i <= 4; ++i)
    for (let j = i + 1; j <= 5; ++j)
      for (let k = j + 1; k <= 6; ++k) list.push([i,j,k]);
  return list;
}
function gcd(a, b) {
  while (b) [a,b] = [b, a % b];
  return a || 1;
}
function fraction(a, b) {
  if (!b) return '—';
  const f = gcd(Math.abs(a),b);
  return b === f ? String(a / f) : a / f + '/' + b / f;
}
function repeated(sum) {
  if (!sum) return '0';
  const s = Math.abs(sum), multiple = s % 3 === 0;
  const n = multiple ? s/3 : s;
  return (sum < 0 ? '−' : '') + (n === 1 ? '' : n) + '√5' + (multiple ? '' : '/3');
}
function example(rows, values) {
  const fixed = [1,2,3], missed = fixed.filter(i => !rows.includes(i));
  const target = missed.length <= 1;
  const worst = target ? fixed.map(i => missed.includes(i) ? -5 : 1)
    : fixed.map(i => i === missed[0] ? 1 : i === missed[1] ? -1 : 0);
  const sum = values[0] + values[1] + values[2];
  const r = 5 * sum * sum;
  const squares = values.map(x => 9*x*x).concat([r,r,r]);
  const readings = values.map(x => String(x).replace('-', '−')).concat(Array(3).fill(repeated(sum)));
  const kept = rows.reduce((k,i) => k+squares[i-1],0);
  const total = squares.reduce((k,x) => k+x,0);
  const tight = total > 0 && (target ? 6*kept === total : kept === 0);
  return {missed,target,worst,squares,readings,kept,total,tight};
}
if (typeof module !== 'undefined') module.exports = {triples, fraction, repeated, example};

if (typeof document !== 'undefined') {
  const byId = id => document.getElementById(id);
  const inputs = ['a','b','c'].map(byId);
  const labels = ['a','b','c','d','d','d'];
  const cells = [];
  let rows = [1,2,4];
  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  for (const list of triples()) {
    const label = element('label'), radio = element('input');
    radio.type = 'radio';
    radio.name = 'triple';
    radio.value = list.join('');
    radio.checked = radio.value === rows.join('');
    radio.setAttribute('aria-label','Rows ' + list.join(', '));
    radio.addEventListener('change', () => { if (radio.checked) { rows = list; update(); } });
    label.append(radio,element('span',radio.value));
    byId('choices').append(label);
  }
  for (let i=0; i<6; ++i) {
    const row = element('tr'), which = element('th', (i+1) + ' · ' + labels[i]);
    which.scope = 'row';
    const reading = element('td'), track = element('div', undefined, 'track');
    const graph = element('td'), bar = element('div',undefined,'bar');
    const number = element('td'), choice = element('td');
    track.setAttribute('aria-hidden','true');
    track.append(bar);
    graph.append(track);
    row.append(which,reading,graph,number,choice);
    byId('squares').append(row);
    cells.push({row,reading,number,bar,choice});
  }
  function update() {
    const values = inputs.map(x => x.valueAsNumber);
    const {target,squares,readings,kept,total,tight} = example(rows, values);
    const max = Math.max(1,...squares);
    inputs.forEach((x,i) => { byId('value-'+x.id).value = readings[i]; });
    const display = fraction(kept,total);
    byId('share').textContent = display;
    byId('share').className = display.length >= 7 ? 'long' : '';
    byId('picked').textContent = rows.join('');
    byId('guarantee').textContent = target ? '1/6' : '0';
    let why;
    if (!total) why = 'All six readings are zero. A fraction needs a nonzero input. Move any slider.';
    else if (tight && target) why = 'This is a worst input. These three rows keep exactly one sixth, and they always keep at least that much.';
    else if (tight) why = 'You kept three zeros. The full vector still has positive squared length.';
    else if (target) why = 'This input gives you more than one sixth. Try the worst input to see the limit.';
    else why = 'You chose at least two copies of d. A different input can make all three readings vanish.';
    byId('why').textContent = why;
    for (const [i,c] of cells.entries()) {
      const chosen = rows.includes(i+1);
      c.row.className = chosen ? 'keep' : '';
      c.choice.textContent = chosen ? 'Yes' : 'No';
      c.reading.textContent = readings[i];
      c.number.textContent = fraction(squares[i],9);
      c.bar.style.width = (100*squares[i]/max) + '%';
    }
    const parts = rows.map(i => fraction(squares[i-1],9));
    byId('arithmetic').textContent = 'Your three squares give ' + parts.join(' + ') + ' = ' + fraction(kept,9) +
      '. All six squares add to ' + fraction(total,9) + '.';
  }
  function set(v) { inputs.forEach((el,i) => { el.value = v[i]; }); update(); }
  inputs.forEach(x => x.addEventListener('input',update));
  byId('worst').addEventListener('click', () => set(example(rows,[0,0,0]).worst));
  byId('equal').addEventListener('click', () => set([1,1,1]));
  update();
  byId('experiment').hidden = false;
}
