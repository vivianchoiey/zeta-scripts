// ==UserScript==
// @name         코냅샷 프로필 다리 (채팅 프레임 → 바깥)
// @namespace    vivianchoiey-frame-profile-bridge
// @version      1.2.0
// @description  채팅이 frame.pingpong.ai 프레임 안에 있어서 코냅샷이 실제 말풍선 프사를 못 봄 → 프레임 안에서 지금 방에 보이는 캐릭터·유저 프사를 찾아 바깥 화면(코냅샷)에 알려줌
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(function(){
  'use strict';
  if(location.hostname!=='frame.pingpong.ai'||window.__C2I_FRAME_BRIDGE__)return;window.__C2I_FRAME_BRIDGE__=1;
  const USER_RE=/user-(?:plot-)?chat-profile-image/;
  const CHAR_RE=/\/profile-image(?:-generation)?\//;
  const clean=u=>{try{const x=new URL(u,location.href);if(/\/_next\/image$/.test(x.pathname)&&x.searchParams.get('url'))return clean(decodeURIComponent(x.searchParams.get('url')));return x.href;}catch(e){return '';}};
  const srcOf=img=>{const ss=(img.getAttribute('srcset')||'').split(',').map(s=>s.trim().split(/\s+/)[0]).filter(Boolean);return clean(ss[ss.length-1]||img.currentSrc||img.getAttribute('src')||'');};
  const side=el=>{const c=el.closest('[data-sentry-component]');let n=el;for(let i=0;i<12&&n;i++,n=n.parentElement){const s=n.getAttribute&&n.getAttribute('data-sentry-component')||'';if(/Right/.test(s))return 'R';if(/Left|Narrator/.test(s))return 'L';}return '';};
  let last='';
  const scan=()=>{
    const imgs=[...document.querySelectorAll('img')];
    const userC={},charC={};
    for(const img of imgs){
      const u=srcOf(img);if(!u||!/image\.zeta-ai\.io/.test(u)||/default-profile/.test(u))continue;
      const sd=side(img);
      if(USER_RE.test(u)||sd==='R'){if(USER_RE.test(u))userC[u]=(userC[u]||0)+1+(sd==='R'?5:0);}
      else if(CHAR_RE.test(u)){charC[u]=(charC[u]||0)+1+(sd==='L'?5:0);}
    }
    const best=o=>Object.keys(o).sort((a,b)=>o[b]-o[a])[0]||'';
    // 유저 프사: 가장 최근(아래쪽) 오른쪽 말풍선 프사를 우선
    let persona='';for(let i=imgs.length-1;i>=0;i--){const u=srcOf(imgs[i]);if(u&&!/default-profile/.test(u)&&USER_RE.test(u)&&side(imgs[i])==='R'){persona=u;break;}}
    persona=persona||best(userC);
    const char=best(charC);
    const msg=JSON.stringify({char,persona});
    if(msg!==last&&(char||persona)){last=msg;}
    try{window.parent.postMessage({type:'c2i-frame-profiles',char,persona},'https://zeta-ai.io');}catch(e){}
  };
  setInterval(scan,2000);setTimeout(scan,800);
  // 코냅샷 자동 그리기: 바깥 화면이 대화 기록을 달라고 하면 프레임 안 말풍선을 순서대로 읽어서 보내줌 (읽기만 함)
  const ROW_SEL='[data-sentry-component="LeftTextContent"],[data-sentry-component="RightTextContent"],[data-sentry-component="NarratorBubble"],[data-sentry-component="InfoBoxContentView"]';
  const rowsNow=()=>{const all=[...document.querySelectorAll(ROW_SEL)];return all.filter(el=>!all.some(o=>o!==el&&o.contains(el)));};
  const recOf=row=>{
    const c=row.getAttribute('data-sentry-component')||'';
    const type=/^Right/.test(c)?'user':/^Left/.test(c)?'ai':/InfoBox/.test(c)?'status':'narration';
    const bub=row.querySelector('[data-sentry-component="ChatBubbleContainer"]')||row;
    const name=(row.querySelector('img[alt]')||{}).alt||'';
    const text=String(bub.innerText||'').replace(/\n{3,}/g,'\n\n').trim();
    return {type,name,text};
  };
  window.addEventListener('message',e=>{try{
    if(e.origin!=='https://zeta-ai.io'||!e.data)return;
    if(e.data.type==='c2i-frame-records'){
      const recs=rowsNow().map(recOf).filter(r=>r.text).slice(-(e.data.max||80));
      e.source.postMessage({type:'c2i-frame-records-result',id:e.data.id,records:recs},'https://zeta-ai.io');
    }
    if(e.data.type==='c2i-frame-scroll'){
      const key=String(e.data.text||'').replace(/\s+/g,' ').trim().slice(0,40);
      const row=key&&rowsNow().find(r=>String(r.innerText||'').replace(/\s+/g,' ').includes(key));
      if(row){row.scrollIntoView({behavior:'smooth',block:'start'});row.style.outline='3px solid #f2b705';row.style.outlineOffset='3px';setTimeout(()=>{row.style.outline='';row.style.outlineOffset='';},4000);}
      e.source.postMessage({type:'c2i-frame-scroll-result',id:e.data.id,ok:!!row},'https://zeta-ai.io');
    }
  }catch(_){}});
  // 점검용: 바깥 제타 화면이 선택자를 물어보면 프레임 안 요소 상태를 알려줌 (읽기만 함)
  window.addEventListener('message',e=>{try{
    if(e.origin!=='https://zeta-ai.io'||!e.data||e.data.type!=='zs-frame-diag')return;
    const out={html:document.documentElement.className.slice(0,200),styles:[...document.querySelectorAll('style[id]')].map(x=>x.id).slice(-30),q:{}};
    (e.data.selectors||[]).slice(0,10).forEach(sel=>{const els=[...document.querySelectorAll(sel)].slice(0,e.data.max||3);out.q[sel]=els.map(el=>{const c=getComputedStyle(el),r=el.getBoundingClientRect();return {cls:String(el.className||'').slice(0,160),ov:c.overflowY,display:c.display,opacity:c.opacity,position:c.position,z:c.zIndex,vis:c.visibility,pe:c.pointerEvents,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],h:el.outerHTML.length,bg:c.backgroundColor,col:c.color,src:e.data.full?el.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g,'<svg/>').slice(0,e.data.full):undefined};});});
    e.source.postMessage({type:'zs-frame-diag-result',id:e.data.id,out},'https://zeta-ai.io');
  }catch(_){}});
})();
