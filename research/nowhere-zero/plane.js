/* Exact arithmetic for the five examples in the reader’s guide. Also exercised in Node. */
(function (root) {
  'use strict';
  const mod = n => ((n % 5) + 5) % 5;
  const presets = {
    first: [1, 1, 1, 4, 0, 0, 0, 0, 2, 0],
    shift: [1, 1, 1, 4, 1, 2, 4, 0, 4, 1],
    unit: [1, 0, 0, 1, 0, 0, 1, 1, 5, 2],
  };
  function inspect([a,b,c,d,ax,ay,bu,bv,slope,k], x, y) {
    const u = mod(a*x + b*y);
    const v = mod(c*x + d*y);
    const input = (x !== ax && y !== ay);
    const witness = input && u !== bu && v !== bv;
    const line = (slope === 5 ? x : mod(y - slope*x)) === k;
    return {x,y,u,v,input,witness,line,kind: !witness ? 'fails' : line ? 'line' : 'kept'};
  }
  function table(params) {
    const [a,b,c,d] = params;
    const det = mod(a*d - b*c);
    const points = [];
    for (let y=4; y>=0; y--) {
      for (let x=0; x<5; x++) points.push(inspect(params, x, y));
    }
    return {
      det, points,
      inputs: points.filter(p => p.input).length,
      outputs: points.filter(p => p.witness).length,
      left: points.filter(p => p.kind === 'kept').length
    };
  }
  function selection(key) {
    const originals = ['X','X','X','Y','Y','Y','X + Y','X + Y','X + Y'];
    const labels = originals.concat('v');
    const chosen = labels.map((label,i) => i === 9 ? key === 'v' :
      ![2,5].includes(i) || label === key);
    // As every factor has degree one, entry j tracks X^j Y^(degree-j).
    let coeff = [1];
    for (let i=0; i<labels.length; i++) {
      if (!chosen[i]) continue;
      const [a,b] = {X:[1,0],Y:[0,1],'X + Y':[1,1],v:[1,2]}[labels[i]];
      const next = new Array(coeff.length+1).fill(0);
      coeff.forEach((t,j) => {
        next[j] = mod(next[j]+b*t);
        next[j+1] = mod(next[j+1]+a*t);
      });
      coeff = next;
    }
    return {labels,chosen,score:coeff[4]};
  }
  // Each valid point of the first plane leaves a small grid of choices
  // for the second pair. Record that entire grid so the figure can show it.
  function coupled(lambda, mu) {
    const rows = [2,3].map(slope => {
      const fibers = [];
      let count = 0;
      for (let x=1; x<=4; ++x) {
        const y = mod(slope*x);
        const shift = mod(2*x+y);
        const points = [];
        for (let v=4; v>=1; --v) {
          for (let u=1; u<=4; ++u) {
            const pass = mod(u+v+lambda*shift)!==0 && mod(u-v+mu*shift)!==0;
            points.push(pass);
            if (pass) ++count;
          }
        }
        fibers.push({x,y,points});
      }
      return {fibers,count};
    });
    return {removed:rows[0], kept:rows[1], before:rows[0].count+rows[1].count};
  }
  function edges(x,y,z) {
    return {input:[x,mod(y-x),mod(z-y)],output:[y,mod(z-x),z]};
  }
  function cut(c) {
    if (!Number.isInteger(c) || c<0 || c>15) throw new RangeError('Expected 0 to 15 columns');
    return c*(15-c);
  }
  const math = {presets,table,selection,coupled,edges,cut};
  if (typeof module !== 'undefined' && module.exports) module.exports = math;
  else root.FivePlane = math;
})(globalThis);
