'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const math = window.FivePlane;
  const create = (tag, text) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    return node;
  };

  function selector(id, label) {
    const el = create('select');
    el.id = id;
    el.setAttribute('aria-label', label);
    options(el);
    return el;
  }
  function options(node) {
    for (let i=0;i<5;i++) node.append(new Option(String(i), String(i)));
  }
  const params = [];
  for (let i=0; i<4; i++) {
    const field = selector('a'+i, 'Matrix row '+(1+Math.floor(i/2))+', column '+(1+i%2));
    $('coefficients').append(field);
    params.push(field);
  }
  for (const variable of ['x','y','u','v']) {
    const control = create('label');
    const field = selector('forbid-'+variable, 'Forbidden value of '+variable);
    control.append(create('i',variable),' ≠ ',field);
    $('offsets').append(control);
    params.push(field);
  }
  options($('intercept'));
  params.push($('slope'), $('intercept'));

  const grid = $('grid');
  const cells = [];
  let active = 6;  // (1,3) in top-to-bottom row order
  let state, values;
  const desc = {kept:'Survives all tests.',line:'A witness removed by the line.'};
  function explanation(p) {
    if (desc[p.kind]) return desc[p.kind];
    const failed = ['x','y','u','v'].filter((name,i) => p[name] === values[4+i]);
    return 'Excluded because '+failed.map(k => k+' = '+p[k]).join(' and ')+'.';
  }
  const mapping = p => '('+p.x+', '+p.y+') → ('+p.u+', '+p.v+')';
  function select(k) {
    cells[active].tabIndex = -1;
    cells[active].setAttribute('aria-pressed','false');
    active = k;
    cells[active].tabIndex = 0;
    cells[active].setAttribute('aria-pressed','true');
    $('mapping').textContent = mapping(state.points[k]);
    $('why').textContent = explanation(state.points[k]);
  }
  for (let i=0; i<5; i++) {
    grid.append(create('span',4-i));
    for (let j=0; j<5; j++) {
      const k = cells.length, cell = create('button');
      cell.type = 'button';
      cell.tabIndex = -1;
      cell.setAttribute('aria-pressed','false');
      cell.append(create('i'));
      cell.addEventListener('click', () => select(k));
      cell.addEventListener('keydown', ev => {
        const dest = {ArrowRight:j<4?k+1:k, ArrowLeft:j>0?k-1:k,
          ArrowUp:i>0?k-5:k, ArrowDown:i<4?k+5:k, Home:0, End:24}[ev.key];
        if (dest === undefined) return;
        ev.preventDefault();
        select(dest);
        cells[dest].focus();
      });
      cells.push(cell);
      grid.append(cell);
    }
  }
  grid.append(create('span'));
  for (let i=0;i<5;i++) grid.append(create('span',i));

  function expr(a,b) {
    let s = '';
    for (let [c,key] of [[a,'x'],[b,'y']]) {
      if (!c) continue;
      if (c>2) c-=5;
      s += c<0 ? (s ? ' − ' : '−') : (s ? ' + ' : '');
      s += (Math.abs(c)===1?'':'2')+key;
    }
    return s || '0';
  }
  function render() {
    values = params.map(el => Number(el.value));
    state = math.table(values);
    const [a,b,c,d,ax,ay,bu,bv] = values;
    $('formula').replaceChildren(
      create('b','Input and output tests'),
      create('p','x ≠ '+ax+',  y ≠ '+ay),
      create('p','u = '+expr(a,b)+' ≠ '+bu),
      create('p','v = '+expr(c,d)+' ≠ '+bv)
    );
    $('invertible').textContent = state.det ? 'Determinant '+state.det+'. The matrix is invertible.' :
      'Determinant 0. This matrix is singular, so the theorem does not apply.';
    $('invertible').classList.toggle('alert', !state.det);
    for (const button of document.querySelectorAll('[data-preset]')) {
      const preset = math.presets[button.dataset.preset];
      button.setAttribute('aria-pressed', String(preset.every((n,i) => values[i]===n)));
    }
    for (const id of ['inputs','outputs','left']) {
      $(id).textContent = state[id];
      $(id).nextElementSibling.style.setProperty('--portion',(4*state[id])+'%');
    }
    cells.forEach((cell,i) => {
      const point = state.points[i];
      cell.firstChild.className = 'mark '+point.kind;
      cell.setAttribute('aria-label',mapping(point)+'. '+explanation(point));
    });
    select(active);
  }
  function preset(name) {
    math.presets[name].forEach((v,i) => {params[i].value = String(v);});
    render();
    select(name==='first'?6:Math.max(0,state.points.findIndex(p=>p.kind==='kept')));
  }
  params.forEach(node => node.addEventListener('change',render));
  for (const button of document.querySelectorAll('[data-preset]')) {
    button.addEventListener('click', () => preset(button.dataset.preset));
  }
  function choose(key) {
    const {chosen,score} = math.selection(key);
    const groups = [['X',0,3],['Y',3,6],['X + Y',6,9],['v',9,10]];
    $('copies').replaceChildren();
    for (const [name,lo,hi] of groups) {
      const group = create('div');
      const label = create('div', name);
      const boxes = create('div');
      let count = 0;
      for (let j=lo;j<hi;j++) {
        const box = create('span');
        if (chosen[j]) {
          box.classList.add('picked');
          count++;
        }
        if (j===9 && key!=='v') box.classList.add('gone');
        if (chosen[j] && [2,5,9].includes(j)) box.classList.add('extra');
        boxes.append(box);
      }
      boxes.className='boxes';
      boxes.setAttribute('role','img');
      boxes.setAttribute('aria-label', (lo===9 && key!=='v')?'Temporary position removed':
        count+' of '+(hi-lo)+' selected');
      group.append(label, boxes);
      $('copies').append(group);
    }
    $('product').textContent = 'X'+(key==='X'?'³':'²')+' Y'+(key==='Y'?'³':'²')+
      ' (X + Y)³'+(key==='v'?' (X + 2Y)':'');
    $('coefficient').textContent = 'The coefficient of X⁴Y⁴ is '+score+'. '+
      (key==='v'?'The two open positions, X and Y, still span the plane.':
        'Only '+(key==='X'?'Y':'X')+' is unused. The temporary position is gone.');
    for (const button of document.querySelectorAll('[data-copy]')) {
      button.setAttribute('aria-pressed',String(button.dataset.copy===key));
    }
  }
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click',() => choose(button.dataset.copy));
  }
  const lambda = $('lambda'), mu = $('mu');
  function drawRow(key, row) {
    const blocks = $(key+'-grids');
    blocks.replaceChildren();
    for (const {x,y,points} of row.fibers) {
      const block = create('div');
      const label = '('+x+', '+y+')';
      const grid = create('div');
      grid.className = 'tiny';
      grid.setAttribute('role', 'img');
      grid.setAttribute('aria-label',label+' has '+points.filter(Boolean).length+' valid second pairs.');
      for (const pass of points) {
        const dot = create('i');
        if (pass) dot.className = 'pass';
        grid.append(dot);
      }
      block.append(grid, create('span', label));
      blocks.append(block);
    }
    $(key+'-count').textContent = '4 × '+(row.count/4)+' = '+row.count;
  }
  function drawPairs() {
    const {before,removed,kept} = math.coupled(Number(lambda.value),Number(mu.value));
    drawRow('cut',removed);
    drawRow('kept',kept);
    $('pair-total').textContent = before+' witnesses − '+removed.count+' removed = '+kept.count+' survivors';
    for (const b of document.querySelectorAll('[data-shift]')) {
      b.setAttribute('aria-pressed',String(b.dataset.shift===lambda.value+mu.value));
    }
  }
  function setShifts(key) {
    lambda.value = key[0];
    mu.value = key[1];
    drawPairs();
  }
  for (const el of [lambda,mu]) {
    options(el);
    el.addEventListener('change',drawPairs);
  }
  for (const b of document.querySelectorAll('[data-shift]')) {
    b.addEventListener('click',() => setShifts(b.dataset.shift));
  }
  setShifts('10');
  $('coupling').hidden = false;
  const names = ['x','y','z'];
  const picks = names.map(name => $('value-'+name));
  const tuple = xs => '('+xs.join(', ')+')';
  function drawVertices() {
    const v = picks.map(el => Number(el.value));
    const {input,output} = math.edges(...v);
    const a = input.includes(0), b = output.includes(0);
    names.forEach((name,i) => { $('node-'+name).textContent = v[i]; });
    input.concat(output).forEach((t,i) => $('path-'+i).classList.toggle('zero',t===0));
    $('edge-input').textContent = tuple(input);
    $('edge-output').textContent = tuple(output);
    const msg = (a||b) ?
      'Equal ends give a zero in '+(a&&b ? 'both vectors.' : a ? 'the input.' : 'the output.')+
      ' The thick edges show where.' :
      'All four values are distinct. Every edge gives a nonzero entry.';
    $('edge-verdict').textContent = msg;
    $('vertex-alt').textContent = 'Clockwise from the lower left, the values are 0, '+v.join(', ')+'. '+msg;
    for (const button of document.querySelectorAll('[data-vertices]')) {
      button.setAttribute('aria-pressed',String(button.dataset.vertices===v.join('')));
    }
  }
  function assignVertices(key) {
    picks.forEach((el,i) => {el.value=key[i];});
    drawVertices();
  }
  for (const pick of picks) {
    options(pick);
    pick.addEventListener('change',drawVertices);
  }
  for (const button of document.querySelectorAll('[data-vertices]')) {
    button.addEventListener('click',() => assignVertices(button.dataset.vertices));
  }
  const cutSize = $('cut-size');
  const dots = Array.from({length:15},() => create('span'));
  const bars = Array.from({length:16},(_,i) => {
    const bar = create('span');
    bar.style.height = math.cut(i) + '%';
    bar.append(create('b',i));
    return bar;
  });
  $('cut-dots').append(...dots);
  $('cut-bars').append(...bars);
  function drawCut() {
    const c = cutSize.valueAsNumber;
    dots.forEach((dot,i) => dot.classList.toggle('selected',i<c));
    bars.forEach((bar,i) => bar.classList.toggle('selected',i===c));
    $('cut-minus').disabled = c===0;
    $('cut-plus').disabled = c===15;
    $('cut-answer').value = c+' × '+(15-c)+' = '+math.cut(c)+' crossing pairs';
    cutSize.setAttribute('aria-valuetext',c+' in the first group, '+(15-c)+' in the second');
  }
  cutSize.addEventListener('input',drawCut);
  $('cut-minus').addEventListener('click',() => { cutSize.stepDown(); drawCut(); });
  $('cut-plus').addEventListener('click',() => { cutSize.stepUp(); drawCut(); });
  drawCut();
  document.querySelector('.cut-panel').hidden = false;

  assignVertices('123');
  document.querySelector('.vertex-picks').hidden=false;
  document.querySelector('.vertex-presets').hidden=false;
  preset('first');
  choose('v');
  document.querySelector('.experiment').hidden = false;
  document.querySelector('.copybox').hidden = false;
})();
