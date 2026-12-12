// 보이는 메시지 줄 합치기 — 설정 창(독)을 위쪽 손잡이로 끌어서 옮기기. 옮긴 위치는 기억함.
// 원작자 코드는 건드리지 않고 바깥에서만 붙임 (원작자 업데이트 그대로 반영됨)
(()=>{'use strict';
if(location.hostname==='frame.pingpong.ai'||window.top!==window)return;
if(window.__VJ_DRAG__)return;window.__VJ_DRAG__=1;
const KEY='zeta-visible-join-dock-moved';
const HOST='zeta-visible-join-dock-host',DOCK='zeta-visible-join-dock';
let saved=null;try{saved=JSON.parse(localStorage.getItem(KEY)||'null');}catch(_){}
const getDock=()=>{const h=document.getElementById(HOST);try{return h?.shadowRoot?.getElementById(DOCK)||h?.contentDocument?.getElementById(DOCK)||document.getElementById(DOCK);}catch(_){return document.getElementById(DOCK);}};
const clamp=(d,x,y)=>{const w=d.offsetWidth||300,h=d.offsetHeight||200,m=8;return{x:Math.min(Math.max(x,m),Math.max(m,innerWidth-w-m)),y:Math.min(Math.max(y,m),Math.max(m,innerHeight-Math.min(h,60)-m))};};
let applying=false;
const apply=d=>{if(!saved||d.dataset.open!=='true')return;const p=clamp(d,saved.x,saved.y);
  if(d.style.left===p.x+'px'&&d.style.top===p.y+'px')return;
  applying=true;d.style.setProperty('left',p.x+'px','important');d.style.setProperty('top',p.y+'px','important');d.style.setProperty('right','auto','important');d.style.setProperty('bottom','auto','important');applying=false;};
const setup=d=>{
  if(d.__vjDrag)return;d.__vjDrag=1;
  const bar=d.ownerDocument.createElement('div');
  bar.textContent='⠿ 끌어서 옮기기';bar.title='끌어서 창 옮기기 · 두 번 누르면 다음에 열 때 원래 자리';
  bar.style.cssText='display:block!important;cursor:move!important;touch-action:none!important;user-select:none!important;-webkit-user-select:none!important;text-align:center!important;font:600 11px/1 -apple-system,BlinkMacSystemFont,sans-serif!important;color:#8a8a92!important;padding:6px 0 7px!important;margin:-4px 0 4px!important;border-bottom:1px dashed rgba(0,0,0,.12)!important;background:transparent!important;';
  d.insertBefore(bar,d.firstChild);
  let drag=null;
  bar.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;const r=d.getBoundingClientRect();drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:r.left,y:r.top};bar.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();});
  bar.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();const p=clamp(d,drag.x+e.clientX-drag.sx,drag.y+e.clientY-drag.sy);saved=p;apply(d);});
  const end=e=>{if(!drag||drag.id!==e.pointerId)return;drag=null;try{bar.releasePointerCapture(e.pointerId);}catch(_){}try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(_){}};
  bar.addEventListener('pointerup',end);bar.addEventListener('pointercancel',end);
  bar.addEventListener('click',e=>e.stopPropagation());
  bar.addEventListener('dblclick',e=>{e.stopPropagation();saved=null;try{localStorage.removeItem(KEY);}catch(_){}});
  // 원작자 코드가 열 때마다 버튼 옆으로 다시 붙이므로, 옮긴 자리가 있으면 그 자리로 되돌림
  new MutationObserver(()=>{if(!applying)apply(d);}).observe(d,{attributes:true,attributeFilter:['style','data-open']});
  apply(d);
};
const tick=()=>{const d=getDock();if(d)setup(d);};
setInterval(tick,1000);tick();
addEventListener('resize',()=>{const d=getDock();if(d)apply(d);});
})();
