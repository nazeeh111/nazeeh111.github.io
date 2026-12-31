"use strict";

/* Row i stores the players defeated by i. All examples start at label zero.
   This file works in a browser and in the independent Node replay. */
const matches = {
  four: [2,4,9,3],
  eight: [182,32,58,115,194,208,7,78]
};

function arcs(rows) {
  const games = [];
  rows.forEach((mask,i) => rows.forEach((_,j) => {
    if ((mask >> j)&1) games.push([i,j]);
  }));
  return games;
}

function reverse(rows, i, j) {
  if (!((rows[i] >> j)&1) || ((rows[j] >> i)&1)) throw Error("Expected the original result");
  const out = [...rows];
  out[i] ^= 1 << j;
  out[j] ^= 1 << i;
  return out;
}

/* Start each simple cycle at its smallest label. Every extension visits
   a larger, unused label. A closing step does not preclude a longer cycle. */
function cycles(rows) {
  const list = [];
  rows.forEach((_,first) => {
    const visit = path => {
      const last = path.at(-1);
      if (path.length >= 3 && (rows[last] & (1 << first))) list.push(path);
      for (let v=first+1; v<rows.length; v++) {
        if (rows[last] & (1<<v) && !path.includes(v)) visit([...path,v]);
      }
    };
    visit([first]);
  });
  return list;
}

function compare(rows, i, j) {
  const before = cycles(rows), after = cycles(reverse(rows,i,j));
  const uses = (c,x,y) => c.includes(x) && c[(c.indexOf(x)+1)%c.length] === y;
  const lost = before.filter(c=>uses(c,i,j)), gained = after.filter(c=>uses(c,j,i));
  const kept = before.filter(c=>!uses(c,i,j));
  const count = a => rows.slice(2).map((_,k)=>a.filter(c=>c.length===k+3).length);
  return {before,after,lost,gained,kept,oldCounts:count(before),newCounts:count(after),
    change:after.length-before.length};
}

const abc = "ABCD";
const game = (i,j,labels=abc) => labels[i]+" → "+labels[j];
const routes = {
  "01":"M79 56H229",
  "12":"M252 79V173",
  "23":"M229 196H79",
  "30":"M56 173V79",
  "20":"M275 196H286Q296 196 296 186V19Q296 9 286 9H66Q56 9 56 19V33",
  "31":"M75 183H143Q153 183 153 173V79Q153 69 163 69H233"
};
function board(i,j,after) {
  const name = after ? "changed" : "start";
  const label = after ? "After the reversal" : "Original results";
  const data = after ? reverse(matches.four,i,j) : matches.four;
  const shape = (key,direct,hot) => {
    const m = name + (hot ? "-focus" : "-other");
    return '<path class="'+(hot?"ink-move":"ink-other")+'" d="'+routes[key]+
      '" marker-'+(direct?"end":"start")+'="url(#'+m+')" />';
  };
  const arrow = hot => '<marker id="'+name+(hot?"-focus":"-other")+
    '" refX="9" refY="5" markerWidth="11" markerHeight="11" viewBox="0 0 10 10" '+
    'orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path fill="currentColor" class="'+
    (hot?"hot-tip":"other-tip")+'" d="M0 0L10 5 0 10Z" /></marker>';
  const description = arcs(data).map(([x,y])=>abc[x]+" beats "+abc[y]).join(". ")+".";
  const marks = arcs(matches.four).map(([x,y])=>{
    const hot=x===i && y===j;
    return shape(String(x)+y,!after||!hot,hot);
  });
  const players = [[56,56],[252,56],[252,196],[56,196]].map(([x,y],k)=>
     '<g transform="translate('+x+' '+y+')"><circle r="20"/><text y="7">'+abc[k]+'</text></g>');
  return '<svg viewBox="0 0 316 234" role="img" aria-labelledby="'+name+'-title '+name+'-desc">'+
    '<title id="'+name+'-title">'+label+'</title><desc id="'+name+'-desc">'+description+'</desc>'+
    '<defs>'+arrow(false)+arrow(true)+'</defs><g fill="none" stroke-linecap="round">'+marks.join("")+
    '</g>'+players.join("")+'</svg>';
}

function smallView(i,j) {
  const result = compare(matches.four,i,j);
  const word = cycle => [...cycle,cycle[0]].map(v=>abc[v]).join(" → ");
  const column = (after,list) => '<div class="draw"><div class="draw-head"><span>'+
    (after?"After":"Before")+'</span><b>'+list.length+' '+(list.length===1?"cycle":"cycles")+'</b></div>'+
    board(i,j,after)+'<ul>'+list.map(c=>'<li>'+word(c)+'</li>').join('')+
    (!list.length?'<li>No closed route</li>':'')+'</ul></div>';
  return column(false,result.before)+column(true,result.after);
}

function smallMessage(i,j) {
  const a=compare(matches.four,i,j);
  if (!a.after.length) return "Every cycle used "+game(i,j)+". Flip it and all three disappear. No new cycle takes their place.";
  if (!a.change) return "One cycle disappears and a different one takes its place. The total stays at three. A tie does not count as a decrease.";
  return "Two cycles used "+game(i,j)+". They disappear, one stays, and no new cycle forms.";
}

const digits="01234567";
const signed = n => n>0?"+"+n:n<0?"−"+Math.abs(n):"0";
const signs = n => n>0?"up":n<0?"down":"same";

function lengthRows(r) {
  const top=Math.max(...r.oldCounts,...r.newCounts);
  return r.oldCounts.map((b,k)=>{
    const a=r.newCounts[k],delta=a-b;
    return '<tr><th scope="row">'+(k+3)+'</th><td>'+b+'</td><td>'+a+
     '</td><td class="bars" aria-hidden="true"><span style="width:'+100*b/top+'%"></span>'+
     '<span style="width:'+100*a/top+'%"></span></td><td class="'+signs(delta)+'">'+signed(delta)+'</td></tr>';
  }).join("");
}

function eightView(i,j) {
  const r=compare(matches.eight,i,j);
  const outcome=r.change<0?"fewer":r.change>0?"more":"unchanged";
  const caption=r.change ? Math.abs(r.change)+" "+outcome : "No change";
  return '<div class="scores"><div><span>Before</span><strong>'+r.before.length+'</strong></div>'+
     '<div><span>After flipping '+game(i,j,digits)+'</span><strong>'+r.after.length+'</strong></div>'+
     '<div class="'+signs(r.change)+'"><span>Net change</span><strong>'+caption+'</strong></div></div>'+
     '<p class="arithmetic">'+r.kept.length+' stay, '+r.lost.length+' disappear and '+r.gained.length+' form.</p>'+
     '<table><caption>Cycles grouped by the number of players</caption><thead><tr>'+
     '<th scope="col">Length</th><th scope="col"><i class="before-key"></i>Before</th>'+
     '<th scope="col"><i class="after-key"></i>After</th><th aria-hidden="true" class="bars"></th><th scope="col">Change</th></tr></thead>'+
     '<tbody>'+lengthRows(r)+'</tbody></table>';
}

function setup() {
  const get=id=>document.getElementById(id);
  const controls=get("four-choices");
  const choice=get("eight-choice");
  function four(i,j) {
    get("boards").innerHTML=smallView(i,j);
    get("why").textContent=smallMessage(i,j);
    for (const b of controls.querySelectorAll("button")) b.setAttribute("aria-pressed",b.value===String(i)+j);
  }
  function eight(i,j) {
    choice.value=String(i)+j;
    get("breakdown").innerHTML=eightView(i,j);
    const r=compare(matches.eight,i,j);
    get("total").textContent="Flipping "+game(i,j,digits)+" gives "+r.after.length+
     " cycles, a change of "+signed(r.change)+".";
    for (const b of get("presets").querySelectorAll("button")) b.setAttribute("aria-pressed",b.value===choice.value);
  }
  for(const [i,j] of arcs(matches.four)) {
    const b=document.createElement("button");
    b.type="button"; b.value=String(i)+j; b.textContent=game(i,j);
    b.ariaLabel="Reverse the win by "+abc[i]+" over "+abc[j];
    b.addEventListener("click",()=>four(i,j));
    controls.appendChild(b);
  }
  for(const [i,j] of arcs(matches.eight)) {
    const option=document.createElement("option");
    option.value=String(i)+j;
    option.textContent=game(i,j,digits);
    choice.appendChild(option);
  }
  choice.addEventListener("change",()=>eight(...choice.value.split("").map(Number)));
  for(const b of get("presets").querySelectorAll("button")) {
    b.addEventListener("click",()=>eight(...b.value.split("").map(Number)));
  }
  four(1,2); eight(2,4);
  get("four-controls").hidden=false;
  get("eight-controls").hidden=false;
}

if (typeof module!=="undefined") module.exports={matches,arcs,cycles,reverse,compare,smallView,smallMessage,eightView};
if (typeof document!=="undefined") setup();
