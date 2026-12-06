// ==UserScript==
// @name         설기 떡집 랜덤 테마
// @namespace    seolgi-ttokjip
// @version      2.2.0
// @description  제타 채팅 테마 — 설기 떡 맛 10종 중 하나가 랜덤으로 적용. 들어갈 때마다 사이트에서 최신 테마를 불러와서 자동으로 업데이트돼요. (2026-11 제타 채팅창 구조 변경 대응)
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://seolgi-ttokjip.vercel.app/seolgi-ttokjip.user.js
// @downloadURL  https://seolgi-ttokjip.vercel.app/seolgi-ttokjip.user.js
// ==/UserScript==

// ── 2026-11 제타가 채팅방을 frame.pingpong.ai 안에서 그리게 바뀐 것 대응 (말풍선·내레이션 표시 복구, 안·밖 배경 통일)
(function(){
  'use strict';
  var D=document;
  // ── 바깥 화면(zeta-ai.io): 채팅 프레임을 화면 전체로 펼쳐서, 안·밖 테마가 따로 놀지 않게 함 (채팅 폭은 프레임 안에서 480px로 유지)
  if(location.hostname!=='frame.pingpong.ai'){
    if(window.top!==window||window.__zetaFrameCompatTop)return;window.__zetaFrameCompatTop=1;
    var css='html.zfc-room iframe[src*="frame.pingpong.ai"]{position:fixed!important;inset:0!important;left:0!important;top:0!important;width:100vw!important;height:100%!important;max-width:none!important;z-index:2147480000!important;border:0!important;background:transparent!important}';
    var st=D.createElement('style');st.id='zfc-top';st.textContent=css;(D.head||D.documentElement).appendChild(st);
    var tick=function(){if(!st.isConnected)(D.head||D.documentElement).appendChild(st);D.documentElement.classList.toggle('zfc-room',!!D.querySelector('iframe[src*="frame.pingpong.ai"]'));};
    tick();setInterval(tick,500);
    return;
  }
  if(window.__zetaFrameCompatV1)return;window.__zetaFrameCompatV1=1;
  // ── 프레임 안: 화면 전체로 펼쳐진 프레임에서 채팅 영역만 가운데 480px로
  (function(){var st=D.createElement('style');st.id='zfc-frame';st.textContent='#zeta header,#zeta [role="log"],#zeta [data-testid="chat-bottom-dock"]{max-width:480px!important;width:100%!important;margin-left:auto!important;margin-right:auto!important;}#zeta [role="log"]{left:0!important;right:0!important;}';(D.head||D.documentElement).appendChild(st);setInterval(function(){if(!st.isConnected)(D.head||D.documentElement).appendChild(st)},1500);})();
  function tag(el,name){if(el&&el.nodeType===1&&el.getAttribute('data-sentry-component')!==name)el.setAttribute('data-sentry-component',name);}
  function up(el,n){while(el&&n-->0)el=el.parentElement;return el;}
  function run(){
    var root=D.getElementById('zeta');
    if(root){
      var shell=root.firstElementChild;tag(shell,'ChatRoomReadyView');
    }
    D.querySelectorAll('header').forEach(function(h){tag(h,'Header');});
    // 캐릭터/유저 말풍선
    D.querySelectorAll('.message-context-menu-trigger').forEach(function(b){
      var c=String(b.className);
      if(/bg-bubble-user|bg-gray-sub1/.test(c)){
        tag(b,'ChatBubbleContainer');
        var row=up(b,3);
        if(row){tag(row,/self-end|bg-bubble-user/.test(c)?'RightTextContent':'LeftTextContent');tag(row.parentElement,'BodyView');}
      }else if(/bg-gray-main/.test(c)&&/rounded-12/.test(c)){
        // 내레이션
        tag(b.parentElement,'NarratorBubble');tag(up(b,2),'BodyView');
      }
    });
    D.querySelectorAll('[role="log"] img.select-none').forEach(function(img){
      var w=img.closest('div.pointer-events-none.absolute');if(w&&/right-\[-30px\]/.test(w.className))tag(w,'ZetaWatermarkRaw');
    });
    D.querySelectorAll('[data-testid="message-loading"]').forEach(function(e){tag(e,'MessageLoadingIndicator');});
    var dock=D.querySelector('[data-testid="chat-bottom-dock"]');if(dock)tag(dock,'ChatComposer');
    var edit=D.querySelector('button[aria-label="Edit message"]');
    if(edit){var bar=edit.parentElement&&edit.parentElement.parentElement;tag(bar,'LastMessageControlBar');}
    D.querySelectorAll('textarea[name="message"]').forEach(function(t){
      if(!t.closest('[data-testid="composer-input-box"]'))tag(t.parentElement,'EditModeInputPanelContent');
    });
  }
  // 테마 CSS 안의 main 선택자를 프레임 루트(#zeta)에도 적용되게 복제
  var MAINRE=/(^|[\s,>+~{}()])main(?=[\s\[\.:>,{)#~+])/g;
  var done=new WeakSet();
  function cloneMain(){
    D.querySelectorAll('style').forEach(function(st){
      if(done.has(st)||st.id==='zfc-main-clone'||st.getAttribute('data-zfc-clone'))return;
      var t=st.textContent||'';
      if(!/(^|[\s,>+~{}()])main(?=[\s\[\.:>,{)#~+])/.test(t)){done.add(st);return;}
      // 제타 자체 스타일(아주 큼)은 건너뜀
      if(t.length>400000&&!st.id){done.add(st);return;}
      done.add(st);
      var c=D.createElement('style');c.setAttribute('data-zfc-clone',st.id||'anon');
      c.textContent=t.replace(MAINRE,'$1#zeta');
      st.after(c);
      // 원본이 바뀌면 다시 복제
      new MutationObserver(function(){c.textContent=(st.textContent||'').replace(MAINRE,'$1#zeta');}).observe(st,{childList:true,characterData:true,subtree:true});
    });
  }
  // 테마가 채팅 목록 칸에만 그린 배경(무늬)을 화면 전체(body)로 옮겨서 안·밖이 같은 배경이 되게 함
  var hoisted=null;
  function hoist(){
    var log=D.querySelector('#zeta [role="log"]');if(!log)return;
    var el=log,pick=null;
    for(var i=0;i<8&&el&&el!==D.body;i++,el=el.parentElement){
      if(el===hoisted)continue;
      var cs=getComputedStyle(el);
      if(cs.backgroundImage!=='none'){pick=el;break;}
    }
    if(!pick)return;
    var cs2=getComputedStyle(pick);
    var key=cs2.backgroundImage.length+'|'+cs2.backgroundImage.slice(0,200)+'|'+cs2.backgroundColor;
    if(D.body.getAttribute('data-zfc-bg')===key)return;
    var b=D.body.style,h=D.documentElement.style;
    ['background-color','background-image','background-size','background-repeat','background-position'].forEach(function(p){
      var v=cs2.getPropertyValue(p);b.setProperty(p,v,'important');h.setProperty(p,v,'important');});
    b.setProperty('background-attachment','fixed','important');h.setProperty('background-attachment','fixed','important');
    D.body.setAttribute('data-zfc-bg',key);
    pick.style.setProperty('background','transparent','important');hoisted=pick;
  }
  setInterval(function(){try{hoist()}catch(e){}},1200);
  var q=0;function go(){if(q)return;q=1;requestAnimationFrame(function(){q=0;try{run();cloneMain();}catch(e){}});}
  var start=function(){go();new MutationObserver(go).observe(D.documentElement,{childList:true,subtree:true});};
  if(D.body)start();else D.addEventListener('DOMContentLoaded',start,{once:true});
})();

// 설기 테마 본체 불러오기 (바깥 화면·채팅 프레임 둘 다)
(() => {
  const SRC = "https://seolgi-ttokjip.vercel.app/seolgi-core.js";
  window.__seolgiAuto = 1;
  if (window.__seolgiTtokjip) return;
  if (window.__seolgiLoading) return;
  window.__seolgiLoading = 1;
  const say = (t) => { const d = document.createElement("div"); d.textContent = t; d.style.cssText = "position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:2147483647;padding:8px 14px;border-radius:10px;background:#222;color:#fff;font:700 13px/1.4 sans-serif;max-width:86vw;text-align:center"; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); };
  const s = document.createElement("script");
  s.src = SRC + "?v=" + Date.now();
  // 답변 기다릴 때 콩콩 뛰는 설기 셋이 배경 무늬(설기 얼굴)와 섞여 안 보이던 문제 → 흰 말풍선 받침을 깔아 구분
  const fixDots = () => {
    if (document.getElementById("sg-dots-fix")) return;
    const S = ':is([data-sentry-component="LoadingDotsLottie"]:not(button *),[class~="mx-auto"][class~="h-[19.2px]"][class~="w-[30px]"])';
    const st = document.createElement("style");
    st.id = "sg-dots-fix";
    st.textContent = `html body ${S}{min-width:84px!important;min-height:36px!important;box-sizing:border-box!important;background:var(--sg-card,#fff)!important;border:2px solid var(--sg-ol,#4A3A22)!important;border-radius:999px!important;box-shadow:2px 3px 0 var(--sg-ol,#4A3A22)!important;isolation:isolate!important;z-index:1!important}`;
    (document.head || document.documentElement).appendChild(st);
  };
  // 메시지 수정 칸·대화 삭제 버튼이 배경 무늬에 묻혀 글자가 안 보이던 문제 → 카드색 상자 / 포인트색 알약으로
  const fixEditDel = () => {
    if (!document.getElementById("sg-editdel-fix")) {
      const st = document.createElement("style");
      st.id = "sg-editdel-fix";
      const X = ":not(#sg_x):not(#sg_y):not(#sg_z)";
      st.textContent =
        `html body [data-sg-edit]${X}{background:var(--sg-card,#fff)!important;background-image:none!important;border:2px solid var(--sg-ol,#4A3A22)!important;border-radius:14px!important;box-shadow:2px 3px 0 var(--sg-ol,#4A3A22)!important}` +
        `html body [data-sg-edit]${X} textarea{background:transparent!important;color:var(--sg-text,#2B2118)!important;-webkit-text-fill-color:var(--sg-text,#2B2118)!important}` +
        `html body [data-sg-del]${X}{opacity:1!important;display:flex!important;align-items:center!important;justify-content:center!important;width:fit-content!important;min-width:200px!important;min-height:44px!important;padding:0 28px!important;margin-left:auto!important;margin-right:auto!important;background:var(--sg-acc,#E8A0A8)!important;background-color:var(--sg-acc,#E8A0A8)!important;background-image:none!important;border:2px solid var(--sg-ol,#4A3A22)!important;border-radius:999px!important;box-shadow:2px 3px 0 var(--sg-ol,#4A3A22)!important}` +
        `html body [data-sg-del]${X},html body [data-sg-del]${X} *{color:var(--sg-on,#fff)!important;-webkit-text-fill-color:var(--sg-on,#fff)!important;font-weight:700!important}`;
      (document.head || document.documentElement).appendChild(st);
    }
    let q = 0;
    const tag = () => {
      q = 0;
      if (!document.querySelector('[role="log"]')) return; /* 채팅방 화면에서만 */
      document.querySelectorAll("textarea").forEach((ta) => {
        if (ta.closest('[data-testid="composer-input-box"],[role="dialog"]')) return;
        let p = ta.parentElement, k = 0;
        while (p && k++ < 6 && p.querySelectorAll("button").length < 2) p = p.parentElement;
        if (p && !p.hasAttribute("data-sg-edit")) p.setAttribute("data-sg-edit", "1");
      });
      try {
        const xr = document.evaluate("//text()[contains(normalize-space(.),'대화 삭제') or contains(.,'대화삭제')]", document.body, null, 7, null);
        for (let i = 0; i < xr.snapshotLength; i++) {
          const b = xr.snapshotItem(i).parentElement;
          if (!b || b.closest("header,[data-sg-del]")) continue;
          const r = b.getBoundingClientRect();
          if (!r.height || r.top < innerHeight * 0.6) continue; /* 화면 아래쪽 버튼만 */
          (b.closest('button,[role="button"]') || b).setAttribute("data-sg-del", "1");
        }
      } catch (e) {}
    };
    tag();
    new MutationObserver(() => { if (!q) { q = 1; requestAnimationFrame(tag); } }).observe(document.documentElement, { childList: true, subtree: true });
  };
  s.onload = () => { window.__seolgiLoading = 0; s.remove(); fixDots(); fixEditDel(); };
  s.onerror = () => { window.__seolgiLoading = 0; s.remove(); say("설기 테마를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요"); };
  (document.head || document.documentElement).appendChild(s);
})();
