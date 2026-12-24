"use strict";

// At 69 tiles, every permitted collection of extra visits has four
// starts at each endpoint. Only the ninth start can vary.
function armProfile(ninth) {
  if (!Number.isInteger(ninth) || ninth<0 || ninth>4) throw RangeError("start");
  const starts=[0,0,0,0,ninth,4,4,4,4];
  const visits=Array(11).fill(0);
  for (const x of starts) {
    for (let j=0;j<4;j++) visits[x+j]++;
  }
  return {starts,visits};
}

function armAt(boxes,x,y) {
  return boxes.findIndex(([l,b,w,h,c,r]) =>
    l<=x && x<l+w*c && b<=y && y<b+h*r);
}

if (typeof module!=="undefined") module.exports={armProfile,armAt};

if (typeof document!=="undefined") {
  const byId=id=>document.getElementById(id);
  const board=byId("arm-board");
  const reader=byId("arm-reader");
  const buttons=[...reader.querySelectorAll("button[data-arm]")];
  const grids=[...board.querySelectorAll("#arm-grids rect")].map(rect=>{
    const group=rect.parentNode;
    const {e,f}=group.transform.baseVal.getItem(0).matrix;
    const [w,h]=group.classList.contains("wide") ? [15,11] : [11,15];
    return [e,f,w,h,rect.width.baseVal.value/w,rect.height.baseVal.value/h];
  });
  function inspect(i) {
    const [x,y,w,h,c,r]=grids[i];
    const outline=byId("arm-outline");
    const coords={x:x+.5,y:97-y-r*h+.5,width:c*w-1,height:r*h-1};
    for (const [k,v] of Object.entries(coords)) outline.setAttribute(k,v);
    outline.setAttribute("display","inline");
    for (const el of buttons) el.setAttribute("aria-pressed",String(+el.dataset.arm===i));
    byId("arm-answer").textContent=c+" columns × "+r+" rows = "+c*r+" tiles. "+
      "The lower left corner is ("+x+", "+y+").";
  }
  for (const el of buttons) el.addEventListener("click",()=>inspect(+el.dataset.arm));
  board.addEventListener("click",event=>{
    const p=board.createSVGPoint();
    p.x=event.clientX;
    p.y=event.clientY;
    const hit=p.matrixTransform(board.getScreenCTM().inverse());
    const i=armAt(grids,hit.x,97-hit.y);
    if (i>=0) inspect(i);
  });
  inspect(3);
  reader.hidden=false;

  const chart=byId("arm-chart");
  const slider=byId("arm-start");
  function element(name,attrs,content) {
    const node=document.createElementNS("http://www.w3.org/2000/svg",name);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    if (content!==undefined) node.textContent=content;
    chart.append(node);
    return node;
  }
  element("text",{x:160,y:13},"Remainder after division by 11");
  for (let j=0;j<8;j++) {
    element("text",{x:34+36*j,y:33},j);
    element("rect",{x:17+36*j,y:41,width:34,height:123,class:"arm-col"});
  }
  const strips=Array.from({length:9},(_,i)=>
    element("rect",{y:44+13*i,width:142,height:12,rx:2,
      class:i===4?"arm-shift":i<4?"arm-left":"arm-right"}));
  const counts=Array.from({length:8},(_,j)=>
    element("text",{x:34+36*j,y:183,"font-weight":"bold"}));
  element("text",{x:160,y:205},"Extra visits · maximum 5");
  function position() {
    const start=Number(slider.value);
    const {starts,visits}=armProfile(start);
    strips.forEach((bar,i)=>bar.setAttribute("x",17+36*starts[i]));
    counts.forEach((item,j)=>{item.textContent=visits[j];});
    slider.setAttribute("aria-valuetext","Remainder "+start);
    byId("arm-counts").textContent="At "+start+", the ninth interval covers "+start+
      " through "+(start+3)+". "+visits[0]+" intervals start at 0 and "+visits[7]+
      " at 4. Both ends still need two triples.";
  }
  slider.addEventListener("input",position);
  position();
  byId("arm-test").hidden=false;
}
