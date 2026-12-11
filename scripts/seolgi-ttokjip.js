// ==UserScript==
// @name         설기 떡집 랜덤 테마
// @namespace    seolgi-ttokjip
// @version      2.3.11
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
    // 2026-12-08 제타 업데이트: 제목줄(header)이 프레임 밖으로 나옴 → 펼친 프레임에 가려지지 않게 위로 올림
    var liftHeader=function(fr){var h=D.querySelector('header');if(!h||!fr)return;var el=h;while(el.parentElement&&!el.parentElement.contains(fr))el=el.parentElement;if(el&&el!==D.body&&el.style.getPropertyValue('z-index')!=='2147480001')el.style.setProperty('z-index','2147480001','important');};
    var liftDlg=function(){try{var fr=D.querySelector('iframe[src*="frame.pingpong.ai/"][src*="/index"]');if(!fr)return;D.querySelectorAll('[role="dialog"],[role="alertdialog"]').forEach(function(dg){if(dg.contains(fr))return;var e=dg;while(e.parentElement&&e.parentElement!==D.body&&!e.parentElement.contains(fr))e=e.parentElement;if(e.style.getPropertyValue('z-index')!=='2147480002')e.style.setProperty('z-index','2147480002','important');});}catch(e){}};if(!window.__zfcDlgClick){window.__zfcDlgClick=1;D.addEventListener('click',function(){[30,120,300].forEach(function(t){setTimeout(liftDlg,t);});},true);}
    var tick=function(){if(!st.isConnected)(D.head||D.documentElement).appendChild(st);var fr=D.querySelector('iframe[src*="frame.pingpong.ai"]');D.documentElement.classList.toggle('zfc-room',!!fr);try{liftHeader(fr);}catch(e){}liftDlg();};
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
      if(/bg-bubble-user|bg-gray-sub1|bg-gray-sub3|bg-white(\s|$)|bg-\[rgba\(62,62,65|bg-\[#DED6FF\]/.test(c)){
        tag(b,'ChatBubbleContainer');
        var row=up(b,3);
        if(row){tag(row,/self-end|bg-bubble-user|bg-gray-sub3|bg-\[rgba\(62,62,65|bg-\[#DED6FF\]/.test(c)?'RightTextContent':'LeftTextContent');tag(row.parentElement,'BodyView');}
      }else if(/bg-gray-main/.test(c)&&/rounded-12/.test(c)){
        // 내레이션
        tag(b.parentElement,'NarratorBubble');tag(up(b,2),'BodyView');
      }
    });
    D.querySelectorAll('[role="log"] img.select-none').forEach(function(img){
      var w=img.closest('div.pointer-events-none.absolute');if(w&&/right-\[-30px\]/.test(w.className))tag(w,'ZetaWatermarkRaw');
    });
    D.querySelectorAll('[data-testid="message-loading"]').forEach(function(e){tag(e,'MessageLoadingIndicator');});
    var dock=D.querySelector('[data-testid="chat-bottom-dock"]');if(dock){dock.setAttribute('data-wa-dock','1');var editing=[].some.call(dock.querySelectorAll('textarea'),function(t){return !t.closest('[data-testid="composer-input-box"]');});if(editing){if(dock.getAttribute('data-sentry-component')==='ChatComposer')dock.removeAttribute('data-sentry-component');}else tag(dock,'ChatComposer');}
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
  // 맛·무늬를 바꿔서 테마를 다시 칠하면 배경도 새로 옮겨 칠함
  window.__zfcRehoist=function(){try{if(hoisted)hoisted.style.removeProperty('background');hoisted=null;D.body.removeAttribute('data-zfc-bg');setTimeout(function(){try{hoist()}catch(e){}},80);setTimeout(function(){try{hoist()}catch(e){}},400);}catch(e){}};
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
  const LSg = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const LSs = (k, v) => { try { if (v == null || v === "") localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch (e) {} };
  const go = () => (document.head || document.documentElement).appendChild(s);
  // 다시 불러오기 (맛·무늬 바꿀 때): 끄고 새로 넣음
  window.__sgReloadCore = (done) => {
    try { if (window.__seolgiTtokjip) window.__seolgiTtokjip.off(); } catch (e) {}
    const r = document.createElement("script"); r.src = SRC + "?v=" + Date.now();
    r.onload = r.onerror = () => { r.remove(); try { if (window.__zfcRehoist) window.__zfcRehoist(); } catch (e) {} if (done) done(); };
    (document.head || document.documentElement).appendChild(r);
  };
  if (location.hostname !== "frame.pingpong.ai") {
    // 바깥 화면(zeta-ai.io): 설정은 여기에 저장 (채팅 프레임 안 저장소는 새로고침하면 지워질 수 있음)
    const state = () => ({ cur: window.__seolgiTtokjip ? window.__seolgiTtokjip.flavor : "", fix: LSg("sg-flavor", ""), pat: LSg("sg-pat", "on"), fs: +LSg("sg-fs", 0) || 0 });
    const tell = (w) => { try { w.postMessage({ __sg: "state", st: state() }, "*"); } catch (e) {} };
    window.addEventListener("message", (e) => {
      const m = e.data; if (!m || !m.__sg || !e.source) return;
      if (m.__sg === "get") { let n = 0; const iv = setInterval(() => { if (window.__seolgiTtokjip || ++n > 30) { clearInterval(iv); tell(e.source); } }, 100); }
      if (m.__sg === "set") {
        const p = m.st || {}, before = state();
        if ("fix" in p) LSs("sg-flavor", p.fix);
        if ("pat" in p) LSs("sg-pat", p.pat === "on" ? "" : p.pat);
        if ("fs" in p) LSs("sg-fs", p.fs || "");
        const cur = p.cur || before.cur, pat = "pat" in p ? p.pat : before.pat;
        if (cur !== before.cur || pat !== before.pat) { window.__sgForce = cur; window.__sgPat = pat; window.__sgReloadCore(); }
      }
    });
    go();
  } else {
    // 채팅 프레임 안: 바깥 화면에서 지금 맛·설정을 받아와서 같은 맛으로 칠함 (안·밖 색이 따로 놀지 않게)
    let started = 0;
    const start = (st) => { if (started) return; started = 1; if (st) { window.__sgST = st; if (st.cur) window.__sgForce = st.cur; window.__sgPat = st.pat || "on"; } go(); };
    window.addEventListener("message", (e) => { const m = e.data; if (m && m.__sg === "state") { if (!started) start(m.st); else window.__sgST = m.st; } });
    try { window.parent.postMessage({ __sg: "get" }, "*"); } catch (e) {}
    setTimeout(() => start(null), 3500);
  }
})();

// ── 떡 버튼 패널: 맛 고르기(고정/랜덤) · 글자 크기 · 배경 무늬 · 말풍선 시간 (채팅방 안에서만)
(function () {
  "use strict";
  if (window.__sgPanelV1) return; window.__sgPanelV1 = 1;
  var D = document;
  var BUB = '[data-sentry-component="ChatBubbleContainer"]';
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set: function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} } };
  /* 설정은 바깥 화면(zeta-ai.io)에 저장 → 프레임은 받아온 값(__sgST)을 씀 */
  function ST() { return window.__sgST || { cur: "", fix: LS.get("sg-flavor", ""), pat: LS.get("sg-pat", "on"), fs: +LS.get("sg-fs", 0) || 0 }; }
  function save(p) { var s = ST(); for (var k in p) s[k] = p[k]; window.__sgST = s; try { if (window.parent !== window) window.parent.postMessage({ __sg: "set", st: p }, "*"); } catch (e) {} if (window.parent === window) { if ("fix" in p) LS.set("sg-flavor", p.fix || null); if ("pat" in p) LS.set("sg-pat", p.pat === "on" ? null : p.pat); if ("fs" in p) LS.set("sg-fs", p.fs ? String(p.fs) : null); } }
  /* 글자 크기 */
  var fsSt = D.createElement("style"); fsSt.id = "sg-fs-style";
  function applyFs() {
    var fs = +ST().fs || 0;
    fsSt.textContent = fs ? 'html body :is(' + BUB + ',[data-sentry-component="NarratorBubble"]) :not(svg):not(svg *):not(#sg_x):not(#sg_y):not(#sg_z){font-size:' + fs + 'px!important;line-height:1.6!important}' : "";
    if (!fsSt.isConnected) (D.head || D.documentElement).appendChild(fsSt);
  }
  applyFs();
  /* 말풍선 시간 */
  var tSt = D.createElement("style"); tSt.id = "sg-time-style";
  tSt.textContent = BUB + "[data-sg-time]::after{content:attr(data-sg-time);position:static!important;inset:auto!important;opacity:1!important;background:none!important;border-radius:0!important;pointer-events:none!important;display:block;text-align:right;font-size:11px;line-height:1;margin-top:6px;color:var(--sg-soft,#8a8a80);-webkit-text-fill-color:var(--sg-soft,#8a8a80);font-weight:500;font-style:normal}";
  (D.head || D.documentElement).appendChild(tSt);
    var TK = "__sgTimes",
    TM = {};
  try {
    TM = JSON.parse(localStorage.getItem(TK) || "{}");
  } catch (e) {
    TM = {};
  }
  function hsh(t) {
    var h = 0;
    for (var i = 0; i < t.length; i++) {
      h = (h * 31 + t.charCodeAt(i)) | 0;
    }
    return "h" + h;
  }
  function fmt(d) {
    return (
      ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2)
    );
  }
  function pick(o, d, seen) {
    if (!o || typeof o !== "object" || d > 2 || seen.indexOf(o) >= 0)
      return null;
    seen.push(o);
    var keys;
    try {
      keys = Object.keys(o);
    } catch (e) {
      return null;
    }
    for (var i = 0; i < keys.length && i < 60; i++) {
      var key = keys[i];
      if (key === "children" || key === "_owner" || key === "ref") continue;
      var val;
      try {
        val = o[key];
      } catch (e) {
        continue;
      }
      if (
        /creat|sent|timestamp|time|date/i.test(key) &&
        (typeof val === "string" || typeof val === "number")
      ) {
        var dt = new Date(
          typeof val === "number" && val < 1e12 ? val * 1000 : val,
        );
        if (!isNaN(dt) && dt.getFullYear() > 2020 && dt.getFullYear() < 2100)
          return dt;
      }
      if (
        val &&
        typeof val === "object" &&
        !val.$$typeof &&
        !(val instanceof Node) &&
        !Array.isArray(val)
      ) {
        var r = pick(val, d + 1, seen);
        if (r) return r;
      }
    }
    return null;
  }
  function fiberTime(b) {
    /* 2026-12-08 제타 업데이트: 말풍선 시간은 위쪽 컴포넌트의 message.messageTime에 있음 */
    try { var k0 = Object.keys(b).find(function (x) { return x.indexOf("__reactFiber$") === 0; }), f0 = k0 && b[k0]; for (var i0 = 0; i0 < 60 && f0; i0++) { var p0 = f0.memoizedProps, mt = p0 && p0.message && p0.message.messageTime; if (mt) { var d0 = new Date(mt); if (!isNaN(d0)) return d0; } f0 = f0.return; } } catch (e0) {}
    var k = Object.keys(b).find(function (x) {
      return (
        x.indexOf("__reactFiber$") === 0 ||
        x.indexOf("__reactInternalInstance$") === 0
      );
    });
    if (!k) return null;
    var f = b[k];
    for (var i = 0; i < 25 && f; i++) {
      var p = f.memoizedProps;
      if (p && typeof p === "object") {
        var v = pick(p, 0, []);
        if (v) return v;
      }
      f = f.return;
    }
    return null;
  }
  var BOOT = {};
  document.querySelectorAll(BUB).forEach(function (b) {
    BOOT[hsh((b.textContent || "").trim().slice(0, 300))] = 1;
  });
  function fixSpaces(b) {
    b.querySelectorAll("em").forEach(function (em) {
      var nx = em.nextSibling, last = em.lastChild;
      while (last && last.nodeType !== 3 && last.lastChild) last = last.lastChild;
      if (nx && nx.nodeType === 3 && /^\s/.test(nx.nodeValue) && last && last.nodeType === 3 && /\s$/.test(last.nodeValue)) last.nodeValue = last.nodeValue.replace(/\s+$/, "");
      if (nx && nx.nodeType === 3 && /^\s{2,}/.test(nx.nodeValue)) nx.nodeValue = nx.nodeValue.replace(/^\s+/, " ");
    });
  }
  function times() {
    var all = document.querySelectorAll(BUB),
      n = all.length,
      dirty = false;
    all.forEach(function (b, idx) {
      var key = hsh((b.textContent || "").trim().slice(0, 300));
      if (!b.hasAttribute("data-sg-time")) {
        var real = null;
        try {
          real = fiberTime(b);
        } catch (e) {}
        if (real) b.setAttribute("data-sg-time", fmt(real));
        else if (TM[key]) b.setAttribute("data-sg-time", TM[key]);
        else if (!BOOT[key] && idx >= n - 2)
          b.setAttribute("data-sg-time", fmt(new Date()));
      }
      try { fixSpaces(b); } catch (e) {}
      var t = b.getAttribute("data-sg-time");
      if (t && TM[key] !== t) {
        TM[key] = t;
        dirty = true;
      }
    });
    /* 시간 못 찾은 말풍선은 바로 다음(없으면 바로 앞) 말풍선 시간을 씀 */
    var arr = Array.prototype.slice.call(all);
    arr.forEach(function (b, i) {
      if (b.hasAttribute("data-sg-time")) return;
      for (var j = i + 1; j < arr.length; j++) { var t2 = arr[j].getAttribute("data-sg-time"); if (t2) { b.setAttribute("data-sg-time", t2); return; } }
      for (var k2 = i - 1; k2 >= 0; k2--) { var t3 = arr[k2].getAttribute("data-sg-time"); if (t3) { b.setAttribute("data-sg-time", t3); return; } }
    });
    if (dirty) {
      var ks = Object.keys(TM);
      if (ks.length > 800)
        ks.slice(0, ks.length - 800).forEach(function (k) {
          delete TM[k];
        });
      try {
        localStorage.setItem(TK, JSON.stringify(TM));
      } catch (e) {}
    }
  }
  /* 맛 바꾸기: 저장 → 테마 본체를 껐다가 다시 불러옴 */
  function reloadCore(flavor, pat) {
    window.__sgForce = flavor; window.__sgPat = pat;
    if (window.__sgReloadCore) window.__sgReloadCore(function () { setTimeout(paint, 200); });
  }
  /* 패널 */
  var css = D.createElement("style"); css.id = "sg-panel-style";
  css.textContent =
    '#sg-fab{position:fixed;right:16px;bottom:150px;z-index:2147483000;width:44px;height:44px;border-radius:50%;background:var(--sg-acc,#B0874A);border:2px solid var(--sg-ol,#4A3A22);box-shadow:2px 3px 0 var(--sg-ol,#4A3A22);display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;user-select:none;padding:0}' +
    '#sg-panel{position:fixed;right:16px;bottom:204px;z-index:2147483000;width:300px;max-width:calc(100vw - 32px);max-height:calc(100vh - 230px);max-height:calc(100dvh - 220px);overflow:auto;-webkit-overflow-scrolling:touch;background:var(--sg-card,#fff);color:var(--sg-text,#3E301B);border:2px solid var(--sg-ol,#4A3A22);border-radius:16px;box-shadow:3px 4px 0 var(--sg-ol,#4A3A22);padding:14px;font:500 13px Pretendard,sans-serif;display:none}' +
    '#sg-panel.open{display:block}#sg-panel h4{margin:0 0 8px;font:700 14px Pretendard,sans-serif}' +
    '#sg-panel .sw{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:10px}' +
    '#sg-panel .sw button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 0;border-radius:12px;border:2px solid var(--sg-ol,#4A3A22);background:#fff;color:#2b2b2b;font:600 11px Pretendard,sans-serif;cursor:pointer}' +
    '#sg-panel .sw button i{width:20px;height:20px;border-radius:50%;border:2px solid #3b3b38;display:block}' +
    '#sg-panel .sw button.on{box-shadow:0 0 0 3px var(--sg-acc,#B0874A)}' +
    '#sg-panel .r{display:flex;align-items:center;gap:6px;margin-top:8px;padding:6px 6px 6px 10px;border-radius:999px;background:var(--sg-main,#EEDDB5)}#sg-panel .r span{flex:1}' +
    '#sg-panel .r button{min-width:34px;height:28px;padding:0 10px;border-radius:999px;border:2px solid var(--sg-ol,#4A3A22);background:var(--sg-card,#fff);color:var(--sg-text,#3E301B);font:700 12px Pretendard,sans-serif;cursor:pointer}' +
    '#sg-panel .r button.on{background:var(--sg-acc,#B0874A);color:var(--sg-on,#fff)}#sg-panel .r b{min-width:22px;text-align:center}';
  var fab, pan;
  function paint() {
    if (!pan) return;
    var s = ST(), F = window.__seolgiFlavors || [], cur = window.__seolgiTtokjip ? window.__seolgiTtokjip.flavor : "", fix = s.fix || "", fs = +s.fs || 16, pat = s.pat || "on";
    var h = "<h4>설기 맛 고르기</h4><div class=sw>";
    F.forEach(function (f, i) { h += '<button type=button data-f="' + i + '" class="' + (f.name === cur ? "on" : "") + '"><i style="background:' + f.main + '"></i>' + f.name.replace("설기", "") + "</button>"; });
    h += "</div>";
    h += '<div class=r><span>맛 정하기</span><button type=button data-m=rnd class="' + (fix ? "" : "on") + '">랜덤</button><button type=button data-m=fix class="' + (fix ? "on" : "") + '">지금 맛 고정</button></div>';
    h += '<div class=r><span>글자 크기</span><button type=button data-fs=-1>A−</button><b>' + fs + '</b><button type=button data-fs=1>A+</button></div>';
    h += '<div class=r><span>배경 무늬</span><button type=button data-p=on class="' + (pat === "on" ? "on" : "") + '">진하게</button><button type=button data-p=soft class="' + (pat === "soft" ? "on" : "") + '">연하게</button><button type=button data-p=off class="' + (pat === "off" ? "on" : "") + '">끄기</button></div>';
    pan.innerHTML = h;
  }
  function build() {
    if (fab && fab.isConnected) return;
    if (!D.body || !D.querySelector('[role="log"]') || !window.__seolgiTtokjip) return;
    if (!css.isConnected) (D.head || D.documentElement).appendChild(css);
    fab = D.createElement("button"); fab.id = "sg-fab"; fab.type = "button"; fab.title = "설기 떡집 설정"; fab.setAttribute("aria-label", "설기 떡집 설정"); fab.textContent = "🍡";
    pan = D.createElement("div"); pan.id = "sg-panel";
    D.body.appendChild(fab); D.body.appendChild(pan);
    fab.addEventListener("click", function () { paint(); pan.classList.toggle("open"); });
    pan.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var F = window.__seolgiFlavors || [];
      e.stopPropagation();
      var cur = window.__seolgiTtokjip ? window.__seolgiTtokjip.flavor : "", s = ST();
      if (b.dataset.f != null) { var f = F[+b.dataset.f]; if (!f) return; save({ fix: f.name, cur: f.name }); reloadCore(f.name, s.pat || "on"); return; }
      if (b.dataset.m === "rnd") { save({ fix: "" }); paint(); return; }
      if (b.dataset.m === "fix") { save({ fix: cur, cur: cur }); paint(); return; }
      if (b.dataset.fs) { var v = Math.max(13, Math.min(22, (+s.fs || 16) + (+b.dataset.fs))); save({ fs: v }); applyFs(); paint(); return; }
      if (b.dataset.p) { save({ pat: b.dataset.p, cur: cur }); reloadCore(cur, b.dataset.p); paint(); return; }
    });
    D.addEventListener("click", function (e) { if (pan.classList.contains("open") && !e.composedPath().some(function (n) { return n === pan || n === fab; })) pan.classList.remove("open"); }, true);
  }
  var q = 0;
  function tick() { q = 0; try { build(); } catch (e) {} try { times(); } catch (e) {} if (!fsSt.isConnected) applyFs(); if (!tSt.isConnected) (D.head || D.documentElement).appendChild(tSt); }
  function go() { if (!q) { q = 1; requestAnimationFrame(tick); } }
  var st = function () { tick(); new MutationObserver(go).observe(D.documentElement, { childList: true, subtree: true }); };
  if (D.body) st(); else D.addEventListener("DOMContentLoaded", st, { once: true });
})();

/* 2026-12-08: 채팅 프레임을 화면 전체로 펼친 뒤 메시지 수정 칸이 화면 가로 끝까지 늘어나던 것 → 채팅 줄 폭(480px)에 맞춰 가운데로 */
(function(){if(location.hostname!=='frame.pingpong.ai'||document.getElementById('zfc-editw'))return;var s=document.createElement('style');s.id='zfc-editw';s.textContent=':is([data-sentry-component="ChatComposer"],[data-wa-dock])>*{max-width:480px!important;width:100%!important;margin-left:auto!important;margin-right:auto!important;box-sizing:border-box!important;}';(document.head||document.documentElement).appendChild(s);})();

/* 2026-12-08: 아이폰 사파리에서 입력창을 누르면 키보드가 대화 입력창을 가리던 것 → 펼친 채팅 프레임 높이를 실제 보이는 화면(키보드 위)에 맞춤 */
(function(){if(location.hostname==='frame.pingpong.ai'||window.__zfcVV)return;window.__zfcVV=1;var vv=window.visualViewport;if(!vv)return;var R=document.documentElement;var up=function(){if(vv.scale>1.01)return;R.style.setProperty('--zfc-vvh',Math.round(vv.height)+'px');R.style.setProperty('--zfc-vvt',Math.round(vv.offsetTop)+'px');};vv.addEventListener('resize',up);vv.addEventListener('scroll',up);window.addEventListener('orientationchange',function(){setTimeout(up,300);});up();var s=document.createElement('style');s.id='zfc-vv';s.textContent=':is(html.wa-room,html.zfc-room) body iframe[src*="frame.pingpong.ai/"][src*="/index"]:not(#zfc_x){top:var(--zfc-vvt,0px)!important;bottom:auto!important;height:var(--zfc-vvh,100%)!important;}';var add=function(){if(!s.isConnected)(document.head||R).appendChild(s);};add();setInterval(add,2000);})();
