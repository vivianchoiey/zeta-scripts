// ==UserScript==
// @name         제타 스크립트 마스터 로더
// @namespace    vivianchoiey-zeta-scripts
// @version      1.6.0
// @description  GitHub(vivianchoiey/zeta-scripts)에 있는 제타 스크립트들을 불러옴 — 스크립트 켜고 끄기는 Tampermonkey 메뉴에서
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://*.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addElement
// @connect      vivianchoiey.github.io
// @connect      raw.githubusercontent.com
// @connect      clean-theme-js.netlify.app
// @connect      simple-memory.netlify.app
// @connect      zeta-capture.netlify.app
// @connect      zeta-line-clean.netlify.app
// @updateURL    https://vivianchoiey.github.io/zeta-scripts/loader/zeta-master.user.js
// @downloadURL  https://vivianchoiey.github.io/zeta-scripts/loader/zeta-master.user.js
// ==/UserScript==

(()=>{'use strict';
const BASE='https://vivianchoiey.github.io/zeta-scripts/';
const d=document;

const getManifest=()=>new Promise(resolve=>{
  const cached=GM_getValue('manifest',null);
  GM_xmlhttpRequest({
    method:'GET',
    url:BASE+'manifest.json?v='+Date.now(),
    timeout:8000,
    onload:r=>{
      try{const m=JSON.parse(r.responseText);if(m&&Array.isArray(m.scripts)){GM_setValue('manifest',m);resolve(m);return}}catch(_){}
      resolve(cached);
    },
    onerror:()=>resolve(cached),
    ontimeout:()=>resolve(cached)
  });
});

const getEnabled=m=>{
  const saved=GM_getValue('enabled',{})||{};
  const out={};
  m.scripts.forEach(s=>{out[s.id]=Object.prototype.hasOwnProperty.call(saved,s.id)?!!saved[s.id]:!!s.default});
  return out;
};

// 2026-11: 제타가 채팅방을 frame.pingpong.ai 안(iframe)에서 그리도록 바뀜 → 그 안에서도 스크립트를 돌림
const IN_FRAME=location.hostname==='frame.pingpong.ai';
const IS_TOP=window.top===window;
const injectText=(s,code)=>{
  try{GM_addElement('script',{textContent:code+'\n//# sourceURL=zeta-scripts/'+s.file});}
  catch(e){const el=d.createElement('script');el.textContent=code;(d.head||d.documentElement).appendChild(el);el.remove();}
};
const inject=s=>{
  if(s.userscript){
    // 남이 만든 유저스크립트(GM 기능 필요)를 원본 그대로 받아서 로더 안에서 실행. 원작자 업데이트가 자동 반영됨
    GM_xmlhttpRequest({method:'GET',url:s.userscript+(s.userscript.includes('?')?'&':'?')+'v='+Date.now(),timeout:15000,
      onload:r=>{if(r.status<200||r.status>=300){console.warn('[제타 마스터 로더] 불러오기 실패:',s.name,r.status);return;}
        try{new Function('GM_xmlhttpRequest','GM_registerMenuCommand','GM_getValue','GM_setValue','GM_addElement',r.responseText+'\n//# sourceURL='+s.userscript)(GM_xmlhttpRequest,GM_registerMenuCommand,GM_getValue,GM_setValue,GM_addElement);}
        catch(e){console.warn('[제타 마스터 로더] 실행 오류:',s.name,e);}},
      onerror:()=>console.warn('[제타 마스터 로더] 불러오기 실패:',s.name)});
    return;
  }
  if(s.remotePatched&&!s.__rp){
    // 남이 만든 원격 스크립트를 받아서 manifest 의 patch([찾을 글, 바꿀 글]) 대로 숫자 등만 바꿔 넣음. 원작자 업데이트는 그대로 반영됨
    s.__rp=1;
    try{GM_addElement('script',{textContent:'window.__zsPatched_'+s.id.replace(/\W/g,'_')+'=1;'});}catch(e){const el=d.createElement('script');el.textContent='window.__zsPatched_'+s.id.replace(/\W/g,'_')+'=1;';(d.head||d.documentElement).appendChild(el);el.remove();}
    GM_xmlhttpRequest({method:'GET',url:s.remotePatched+(s.remotePatched.includes('?')?'&':'?')+'v='+Date.now(),timeout:15000,
      onload:r=>{if(r.status<200||r.status>=300){console.warn('[제타 마스터 로더] 불러오기 실패:',s.name,r.status);return;}
        let code=r.responseText;(s.patch||[]).forEach(p=>{if(code.includes(p[0]))code=code.split(p[0]).join(p[1]);else console.warn('[제타 마스터 로더] 고칠 부분을 못 찾음:',s.name,p[0]);});
        injectText(s,code);},
      onerror:()=>console.warn('[제타 마스터 로더] 불러오기 실패:',s.name)});
  }
  if(s.remote){
    // 남이 만든 원격 스크립트를 그대로(수정 없이) 바깥 페이지·대화 창 둘 다에 넣음
    if(s.remoteWhere==='frame'&&!IN_FRAME)return;
    GM_xmlhttpRequest({method:'GET',url:s.remote+(s.remote.includes('?')?'&':'?')+'v='+Date.now(),timeout:15000,
      onload:r=>{if(r.status>=200&&r.status<300)injectText(s,r.responseText);else console.warn('[제타 마스터 로더] 불러오기 실패:',s.name,r.status)},
      onerror:()=>console.warn('[제타 마스터 로더] 불러오기 실패:',s.name)});
    return;
  }
  if(IN_FRAME&&s.frameRemote){
    // 남이 만든 원격 테마: zeta-ai.io 에서만 돌게 막혀 있어서 주소 검사만 통과시키고 넣음
    GM_xmlhttpRequest({method:'GET',url:s.frameRemote+'?v='+Date.now(),timeout:10000,
      onload:r=>{if(r.status>=200&&r.status<300)injectText(s,r.responseText.replace(/location\.hostname/g,'"zeta-ai.io"').replace(/location\.host\b/g,'"zeta-ai.io"'));}});
  }
  if(IN_FRAME){
    // 프레임 안은 다른 도메인이라 <script src>가 막힐 수 있어서 코드를 받아 직접 넣음
    GM_xmlhttpRequest({method:'GET',url:BASE+s.file+'?v='+Date.now(),timeout:10000,
      onload:r=>{if(r.status>=200&&r.status<300)injectText(s,r.responseText);else console.warn('[제타 마스터 로더] 불러오기 실패:',s.name,r.status)},
      onerror:()=>console.warn('[제타 마스터 로더] 불러오기 실패:',s.name)});
    return;
  }
  const el=d.createElement('script');
  el.src=BASE+s.file+'?v='+Date.now();
  el.async=false;
  el.onload=()=>el.remove();
  el.onerror=()=>{el.remove();console.warn('[제타 마스터 로더] 불러오기 실패:',s.name)};
  (d.head||d.documentElement).appendChild(el);
};

const whenReady=fn=>{
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',fn,{once:true});
  else fn();
};

getManifest().then(m=>{
  if(!m){console.warn('[제타 마스터 로더] 스크립트 목록을 불러오지 못했습니다');return}
  const enabled=getEnabled(m);

  if(IS_TOP)m.scripts.forEach(s=>{
    GM_registerMenuCommand((enabled[s.id]?'✅ ':'⬜ ')+s.name,()=>{
      const next={...enabled,[s.id]:!enabled[s.id]};
      if(next[s.id]&&s.group)m.scripts.forEach(o=>{if(o.id!==s.id&&o.group===s.group)next[o.id]=false});
      GM_setValue('enabled',next);
      location.reload();
    });
  });

  if(IN_FRAME)setTimeout(()=>{try{
    const sc=[...new Set([...d.querySelectorAll('[data-sentry-component]')].map(e=>e.dataset.sentryComponent))];
    const cls=[...new Set([...d.querySelectorAll('[class]')].flatMap(e=>String(e.className).split(/\s+/)).filter(c=>/bubble|bg-gray|chat|message|narrat/i.test(c)))].slice(0,80);
    console.log('[ZMLDIAG] frame',location.pathname,'sentry:',sc.join(','),'classes:',cls.join(' '));
  }catch(e){console.log('[ZMLDIAG] err',e)}},6000);
  m.scripts.forEach(s=>{
    if(!enabled[s.id])return;
    if(!IS_TOP&&!IN_FRAME)return;
    if(IN_FRAME&&/^chat2img/.test(s.id))return; // 코냅샷은 아직 바깥 화면에서만 (프레임 대응은 따로 확인 후)
    if(s.runAt==='start')inject(s);
    else whenReady(()=>inject(s));
  });
});
})();
