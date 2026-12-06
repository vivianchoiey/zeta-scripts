// ==UserScript==
// @name         설기 떡집 랜덤 테마
// @namespace    seolgi-ttokjip
// @version      2.0.5
// @description  제타 채팅 테마 — 설기 떡 맛 10종 중 하나가 랜덤으로 적용. 들어갈 때마다 사이트에서 최신 테마를 불러와서 자동으로 업데이트돼요.
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://chic-tanuki-19b051.netlify.app/seolgi-ttokjip.user.js
// @downloadURL  https://chic-tanuki-19b051.netlify.app/seolgi-ttokjip.user.js
// ==/UserScript==

(() => {
  const SRC = "https://chic-tanuki-19b051.netlify.app/seolgi-core.js";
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
