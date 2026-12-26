// ==UserScript==
// @name         제타 아이콘 서랍
// @namespace    vivianchoiey-zeta-icon-drawer
// @version      1.1.3
// @description  화면에 둥둥 떠 있는 유저스크립트 아이콘들을 옆쪽 작은 서랍에 한 번에 담고, 하나씩 꺼내거나 다시 담기
// @match        https://zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(function () {
  "use strict";
  if (window.__icdOn) return; window.__icdOn = 1;
  var D = document, IN_FRAME = location.hostname === "frame.pingpong.ai";
  var MINE = /^icd-/;

  /* ---------- 떠 있는 아이콘 찾기 (바깥·프레임 공통) ---------- */
  function keyOf(e) {
    if (e.id) return "#" + e.id;
    var t = e.getAttribute("title") || e.getAttribute("aria-label");
    if (t) return "t:" + t.slice(0, 40);
    var c = String(e.className || "").trim();
    if (c) return "c:" + e.tagName + "." + c.split(/\s+/).slice(0, 3).join(".");
    var x = (e.textContent || "").trim();
    if (x && x.length <= 4) return "x:" + x;
    return null;
  }
  function labelOf(e, host) {
    var t = e.getAttribute("title") || e.getAttribute("aria-label") || "";
    var scope = e.shadowRoot || e;
    if (!t) { var k = scope.querySelector("[title],[aria-label]"); if (k) t = k.getAttribute("title") || k.getAttribute("aria-label") || ""; }
    if (!t && host && host !== e) t = host.getAttribute("title") || "";
    return (t || textOf(e) || e.id || (host && host.id) || "아이콘").slice(0, 30);
  }
  function glyphOf(e) {
    var x = textOf(e);
    var plain = x.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "").trim();
    if (plain && plain.length <= 3 && /[가-힣A-Za-z]/.test(plain)) return { t: plain };
    var m = x.match(/\p{Extended_Pictographic}(️|‍\p{Extended_Pictographic})*/u);
    if (m) return { t: m[0] };
    var sc = e.shadowRoot || e;
    var img = sc.querySelector("img");
    if (img && img.src) return { img: img.src };
    var svg = sc.querySelector("svg");
    if (svg) return { svg: svg.outerHTML.slice(0, 4000) };
    if (x) return { t: x.slice(0, 2) };
    return { t: "•" };
  }
  function textOf(e) { return ((e.shadowRoot ? e.shadowRoot.textContent : "") + " " + (e.textContent || "")).replace(/\s+/g, " ").trim(); }
  function smallFixed(e) {
    var cs = getComputedStyle(e);
    if (cs.position !== "fixed") return false;
    if (e.hasAttribute("data-icd-in")) return true;
    if (cs.display === "none" || +cs.opacity === 0) return false;
    var r = e.getBoundingClientRect();
    return r.width >= 14 && r.height >= 14 && r.width <= 96 && r.height <= 72;
  }
  function inApp(e) {
    for (var p = e.parentElement; p && p !== D.body && p !== D.documentElement; p = p.parentElement) {
      if (p.matches("main,[data-sentry-component],header,[role=dialog],[role=alertdialog],[role=status],[role=alert]")) return true;
    }
    return false;
  }
  function candidates() {
    var c = [], seen = new Set();
    var push = function (e) { if (e && e.nodeType === 1 && !seen.has(e)) { seen.add(e); c.push(e); } };
    if (D.body) { [].forEach.call(D.body.children, push); [].forEach.call(D.body.querySelectorAll("[id]"), push); }
    [].forEach.call(D.documentElement.children, push);
    return c;
  }
  function findFloaters() {
    var out = [], seen = {};
    var add = function (el, k, host) { if (!k || seen[k]) return; seen[k] = 1; out.push({ el: el, host: host || el, key: (IN_FRAME ? "f" : "p") + "|" + k }); };
    candidates().forEach(function (e) {
      if (e.tagName === "IFRAME" || e.tagName === "SCRIPT" || e.tagName === "STYLE" || e.tagName === "HEAD" || e.tagName === "BODY" || MINE.test(e.id || "") || e.id === "icd-root") return;
      if (e.parentElement !== D.body && e.parentElement !== D.documentElement && !e.id) return;
      if (inApp(e)) return;
      if (e.shadowRoot) {
        var inner = [].filter.call(e.shadowRoot.querySelectorAll("*"), function (x) { return x.tagName !== "STYLE" && !x.hasAttribute("data-icd-skip") && smallFixed(x); });
        if (inner.length) { inner.forEach(function (x) { add(x, keyOf(e) + ">" + (x.id || String(x.className).split(/\s+/)[0] || x.tagName), e); }); return; }
      }
      if (!smallFixed(e)) return;
      if (!textOf(e) && !e.querySelector("img,svg") && !e.shadowRoot) return;
      add(e, keyOf(e));
    });
    return out;
  }
  function setIn(el, on, force) {
    if (on) {
      if (el.__icdPeek) return;
      /* 스크립트가 "지금은 보여야 한다"고 표시한 아이콘(예: 코냅샷이 그리는 중)은 서랍에 담겨 있어도 잠깐 꺼내 둠 */
      if (el.hasAttribute("data-icd-show") && !force) { if (el.style.getPropertyValue("visibility") === "hidden") { el.style.removeProperty("visibility"); el.style.removeProperty("pointer-events"); } return; }
      if (!el.hasAttribute("data-icd-in")) el.setAttribute("data-icd-in", "");
      if (el.style.getPropertyValue("visibility") !== "hidden") { el.style.setProperty("visibility", "hidden", "important"); el.style.setProperty("pointer-events", "none", "important"); }
    } else if (el.hasAttribute("data-icd-in")) {
      el.removeAttribute("data-icd-in"); el.style.removeProperty("visibility"); el.style.removeProperty("pointer-events");
    }
  }
  function ensureHideCss() {}
  var PEEK = null;
  function endPeek() { if (!PEEK) return; var p = PEEK; PEEK = null; p.el.__icdPeek = 0; if (p.isIn()) setIn(p.el, true, !!FORCE[p.key]); }
  D.addEventListener("pointerdown", function (e) {
    if (!PEEK) return;
    var path = e.composedPath ? e.composedPath() : [];
    if (path.indexOf(PEEK.el) >= 0 || path.indexOf(PEEK.host) >= 0) return;
    setTimeout(endPeek, 600);
  }, true);
  /* 다른 문서(바깥↔채팅 프레임)를 누른 것도 알려줘서, 잠깐 꺼낸 아이콘을 다시 넣음 */
  D.addEventListener("pointerdown", function () {
    try {
      if (IN_FRAME) parent.postMessage({ __icd: "tap" }, "*");
      else D.querySelectorAll('iframe[src*="frame.pingpong.ai/"]').forEach(function (f) { try { f.contentWindow.postMessage({ __icd: "tap" }, "*"); } catch (e) {} });
    } catch (e) {}
  }, true);
  addEventListener("message", function (e) { if (e.data && e.data.__icd === "tap" && PEEK) setTimeout(endPeek, 600); });
  function press(e, host, isIn, key) {
    endPeek();
    setIn(e, false); e.__icdPeek = 1;
    PEEK = { el: e, host: host || e, isIn: isIn || function () { return true; }, key: key };
    var r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var t = e;
    if (e.shadowRoot) { try { var hit = e.shadowRoot.elementFromPoint(x, y); if (hit && e.shadowRoot.contains(hit)) t = hit.closest("button,[role=button],a") || hit; } catch (_) {} }
    e = t;
    var o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, pointerId: 1, pointerType: "mouse", isPrimary: true };
    try { e.dispatchEvent(new PointerEvent("pointerdown", o)); } catch (_) {}
    e.dispatchEvent(new MouseEvent("mousedown", o));
    try { e.dispatchEvent(new PointerEvent("pointerup", o)); } catch (_) {}
    e.dispatchEvent(new MouseEvent("mouseup", o));
    e.dispatchEvent(new MouseEvent("click", o));
  }

  /* ---------- 프레임 쪽: 목록 보내고 명령 받기 ---------- */
  var STATE = { inSet: {} };
  /* "지금은 보여야 한다" 표시(data-icd-show)가 있어도 직접 담은 아이콘은 담긴 채로 둠 */
  var FORCE = {};
  function showing(k) { var f = OUTMAP()[k]; return !!(f && f.el && f.el.hasAttribute("data-icd-show")); }
  function isOut(k) { return !STATE.inSet[k] || (showing(k) && !FORCE[k]); }
  function putIn(k) { STATE.inSet[k] = 1; if (showing(k)) FORCE[k] = 1; }
  function takeOut(k) { delete STATE.inSet[k]; delete FORCE[k]; }
  /* 꺼내 놓은 아이콘을 끌어서 서랍 손잡이에 갖다 대면 담기: 누른 위치를 따라가다가 손을 뗀 곳을 확인 */
  var DRAG = null, OUTMAP = function () { return {}; };
  function dragStart(e) {
    var path = e.composedPath ? e.composedPath() : [e.target], m = OUTMAP();
    for (var k in m) { var f = m[k]; if (!isOut(k)) continue; if (path.indexOf(f.el) >= 0 || path.indexOf(f.host) >= 0) { DRAG = { key: k, x0: e.clientX, y0: e.clientY, moved: false }; return; } }
  }
  D.addEventListener("pointerdown", dragStart, true);
  D.addEventListener("pointermove", function (e) {
    if (!DRAG) return;
    if (!DRAG.moved && Math.hypot(e.clientX - DRAG.x0, e.clientY - DRAG.y0) > 40) DRAG.moved = true;
    if (DRAG.moved) dragAt(DRAG.key, e.clientX, e.clientY, false);
  }, true);
  var endDrag = function (e) { if (!DRAG) return; var d = DRAG; DRAG = null; if (d.moved) dragAt(d.key, e.clientX, e.clientY, true); };
  D.addEventListener("pointerup", endDrag, true);
  D.addEventListener("pointercancel", function () { if (DRAG) { var d = DRAG; DRAG = null; dragAt(d.key, -1, -1, true, true); } }, true);
  var dragAt = function () {};

  if (IN_FRAME) {
    var map = {};
    var report = function () {
      ensureHideCss();
      var list = findFloaters(), items = [];
      map = {};
      list.forEach(function (f) {
        map[f.key] = f;
        setIn(f.el, !!STATE.inSet[f.key]);
        items.push({ key: f.key, label: labelOf(f.el, f.host), g: glyphOf(f.el) });
      });
      try { parent.postMessage({ __icd: "list", items: items }, "*"); } catch (e) {}
    };
    OUTMAP = function () { return map; };
    var lastPost = 0;
    dragAt = function (key, x, y, done, cancel) {
      var now = Date.now(); if (!done && now - lastPost < 40) return; lastPost = now;
      try { parent.postMessage({ __icd: "drag", key: key, x: x, y: y, done: !!done, cancel: !!cancel }, "*"); } catch (e) {}
    };
    addEventListener("message", function (e) {
      var d = e.data; if (!d || !d.__icd) return;
      if (d.__icd === "state") { STATE.inSet = d.inSet || {}; report(); }
      if (d.__icd === "where" && map[d.key]) { setTimeout(function () { var f = map[d.key]; if (!f) return; var r = f.el.getBoundingClientRect(), cs = getComputedStyle(f.el); try { parent.postMessage({ __icd: "rect", key: d.key, r: [r.left, r.top, r.width, r.height], vis: cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.05 }, "*"); } catch (e) {} }, 80); }
      if (d.__icd === "press" && map[d.key]) { var f = map[d.key]; press(f.el, f.host, function () { return !!STATE.inSet[d.key]; }); }
    });
    try { parent.postMessage({ __icd: "hello" }, "*"); } catch (e) {}
    setInterval(report, 1500);
    return;
  }

  /* ---------- 바깥 화면: 서랍 ---------- */
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  try { STATE.inSet = JSON.parse(LS("icd-in") || "null") || null; } catch (e) { STATE.inSet = null; }
  var FIRST = STATE.inSet === null; if (FIRST) STATE.inSet = {};
  try { FORCE = JSON.parse(LS("icd-force") || "{}") || {}; } catch (e) { FORCE = {}; }
  var KNOWN = {}; try { KNOWN = JSON.parse(LS("icd-known") || "{}") || {}; } catch (e) {}
  var SIDE = LS("icd-side") || "right", POSY = +(LS("icd-y") || 46);
  var items = {}, frameItems = [], open = false;

  var C = { bg: "#FFFFFF", line: "#7F77DD", soft: "#EEEDFE", mid: "#CECBF6", ink: "#3C3489" };
  var css = D.createElement("style"); css.id = "icd-style";
  css.textContent =
    "#icd-root{position:fixed;z-index:2147483646;top:0;" + "font-family:Pretendard,-apple-system,sans-serif;}" +
    "#icd-root *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}" +
    "#icd-h{position:fixed;width:26px;height:52px;display:flex;align-items:center;cursor:pointer;touch-action:none;}" +
    "#icd-h i{display:flex;align-items:center;justify-content:center;width:14px;height:44px;background:" + C.mid + ";border:1.5px solid " + C.line + ";}" +
    "#icd-h i b{width:3px;height:16px;border-radius:2px;background:" + C.line + ";opacity:.55;}" +
    "#icd-root.drag #icd-h i{width:20px;background:" + C.soft + ";}" +
    "#icd-root.hot #icd-h i{width:30px;height:64px;background:" + C.line + ";}" +
    "#icd-root.hot #icd-h i b{background:#fff;opacity:1;}" +
    "#icd-tip{position:fixed;display:none;padding:4px 8px;border-radius:8px;background:" + C.line + ";color:#fff;font:700 11px Pretendard,-apple-system,sans-serif;white-space:nowrap;pointer-events:none;}" +
    "#icd-root.drag #icd-tip{display:block;}" +
    "#icd-root.r #icd-h{right:0;justify-content:flex-end;}#icd-root.r #icd-h i{border-right:0;border-radius:10px 0 0 10px;}" +
    "#icd-root.l #icd-h{left:0;justify-content:flex-start;}#icd-root.l #icd-h i{border-left:0;border-radius:0 10px 10px 0;}" +
    "#icd-p{position:fixed;display:none;flex-direction:column;align-items:center;gap:8px;padding:9px 8px;background:" + C.bg + ";border:1.5px solid " + C.line + ";box-shadow:0 4px 14px rgba(60,52,137,.18);max-height:calc(100dvh - 40px);overflow-y:auto;overflow-x:hidden;scrollbar-width:none;}" +
    "#icd-p::-webkit-scrollbar{display:none;}" +
    "#icd-root.open #icd-p{display:flex;}" +
    "#icd-root.r #icd-p{right:0;border-right:0;border-radius:16px 0 0 16px;}#icd-root.l #icd-p{left:0;border-left:0;border-radius:0 16px 16px 0;}" +
    ".icd-i{position:relative;width:32px;height:32px;border-radius:50%;background:#fff;border:1px solid " + C.mid + ";display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1;cursor:pointer;padding:0;color:" + C.ink + ";flex:none;}" +
    ".icd-i img,.icd-i svg{max-width:20px;max-height:20px;}" +
    ".icd-i.out{opacity:.45;background:" + C.soft + ";}" +
    ".icd-x{position:absolute;right:-5px;top:-5px;width:15px;height:15px;border-radius:50%;background:" + C.soft + ";color:" + C.ink + ";border:1px solid " + C.line + ";font-size:9px;display:flex;align-items:center;justify-content:center;font-weight:700;}" +
    ".icd-x::before{content:\"\";position:absolute;inset:-6px;}" +
    "#icd-ring{position:fixed;z-index:2147483646;border:3px solid " + C.line + ";border-radius:14px;pointer-events:none;box-shadow:0 0 0 4px " + C.soft + ";animation:icdp 1.4s ease-out forwards;}" +
    "@keyframes icdp{0%{opacity:0;transform:scale(1.6)}25%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0}}" +
    "#icd-toast{position:fixed;z-index:2147483647;left:50%;bottom:90px;transform:translateX(-50%);background:#fff;color:" + C.ink + ";border:1.5px solid " + C.line + ";border-radius:12px;padding:8px 12px;font:600 12px Pretendard,-apple-system,sans-serif;box-shadow:0 4px 14px rgba(60,52,137,.18);max-width:80vw;text-align:center;}" +
    ".icd-sep{width:20px;height:1px;background:" + C.mid + ";flex:none;}" +
    ".icd-t{border:0;background:none;padding:2px;font-size:10px;line-height:1.25;color:" + C.ink + ";text-align:center;cursor:pointer;font-weight:600;}" +
    ".icd-e{font-size:10px;color:" + C.ink + ";opacity:.6;text-align:center;line-height:1.3;}";
  (D.head || D.documentElement).appendChild(css);
  ensureHideCss();

  var root = D.createElement("div"); root.id = "icd-root";
  root.innerHTML = '<div id="icd-h" role="button" aria-label="아이콘 서랍 열기" title="아이콘 서랍 (위아래로 끌어서 옮기기)"><i><b></b></i></div><div id="icd-p" role="menu" aria-label="아이콘 서랍"></div><div id="icd-tip">여기로 끌어오면 담겨요</div>';
  var H = root.querySelector("#icd-h"), P = root.querySelector("#icd-p"), TIP = root.querySelector("#icd-tip");
  function mount() { if (D.body && !root.isConnected) D.body.appendChild(root); if (!css.isConnected) (D.head || D.documentElement).appendChild(css); }

  function vh() { return (window.visualViewport && window.visualViewport.height) || innerHeight; }
  function place() {
    root.className = (SIDE === "left" ? "l" : "r") + (open ? " open" : "");
    var y = Math.max(8, Math.min(vh() - 60, vh() * POSY / 100 - 26));
    H.style.top = y + "px";
    if (open) {
      var ph = P.offsetHeight || 200;
      var py = Math.max(8, Math.min(vh() - ph - 8, y + 26 - ph / 2));
      P.style.top = py + "px";
      P.style[SIDE === "left" ? "left" : "right"] = "14px"; P.style[SIDE === "left" ? "right" : "left"] = "auto";
    }
  }
  function save() { LS("icd-in", JSON.stringify(STATE.inSet)); LS("icd-force", JSON.stringify(FORCE)); }
  function sendFrame() {
    D.querySelectorAll('iframe[src*="frame.pingpong.ai/"]').forEach(function (f) { try { f.contentWindow.postMessage({ __icd: "state", inSet: STATE.inSet }, "*"); } catch (e) {} });
  }
  function glyphHtml(g) {
    var s = D.createElement("span");
    if (g.img) { var im = D.createElement("img"); im.src = g.img; im.alt = ""; s.appendChild(im); }
    else if (g.svg) { s.innerHTML = g.svg; var sv = s.querySelector("svg"); if (sv) { sv.removeAttribute("width"); sv.removeAttribute("height"); sv.style.width = "18px"; sv.style.height = "18px"; } }
    else { s.textContent = g.t || "•"; if (/^[가-힣A-Za-z0-9]{2,}$/.test(g.t || "")) { s.style.fontSize = "10px"; s.style.fontWeight = "700"; } }
    return s;
  }
  function allItems() {
    var arr = [];
    Object.keys(items).forEach(function (k) { arr.push(items[k]); });
    frameItems.forEach(function (it) { arr.push(it); });
    return arr;
  }
  function draw() {
    P.innerHTML = "";
    var arr = allItems(), ins = arr.filter(function (it) { return !isOut(it.key); }), outs = arr.filter(function (it) { return isOut(it.key); });
    if (!arr.length) { var e = D.createElement("div"); e.className = "icd-e"; e.innerHTML = "떠 있는<br>아이콘이<br>없어요"; P.appendChild(e); }
    ins.forEach(function (it) { P.appendChild(btn(it, true)); });
    if (outs.length) {
      if (ins.length) { var s1 = D.createElement("div"); s1.className = "icd-sep"; P.appendChild(s1); }
      outs.forEach(function (it) { P.appendChild(btn(it, false)); });
    }
    if (arr.length) {
      var s2 = D.createElement("div"); s2.className = "icd-sep"; P.appendChild(s2);
      var mk = function (txt, put) {
        var bb = D.createElement("button"); bb.type = "button"; bb.className = "icd-t"; bb.innerHTML = txt;
        bb.onclick = function (ev) { ev.stopPropagation(); arr.forEach(function (it) { if (put) putIn(it.key); else takeOut(it.key); }); save(); apply(); if (put) { draw(); place(); } else { setOpen(false); toast("전부 꺼냈어요"); } };
        P.appendChild(bb);
      };
      if (outs.length) mk("전부<br>담기", true);
      if (ins.length) mk("전부<br>꺼내기", false);
    }
    var side = D.createElement("button"); side.type = "button"; side.className = "icd-t"; side.textContent = SIDE === "left" ? "오른쪽 →" : "← 왼쪽";
    side.style.fontWeight = "500"; side.style.opacity = ".7";
    side.onclick = function (ev) { ev.stopPropagation(); SIDE = SIDE === "left" ? "right" : "left"; LS("icd-side", SIDE); place(); draw(); };
    P.appendChild(side);
  }
  function btn(it, inside) {
    var b = D.createElement("button"); b.type = "button"; b.className = "icd-i" + (inside ? "" : " out");
    b.title = inside ? it.label + " (누르면 실행)" : it.label + " (화면에 나와 있어요 · 눌러서 담기)";
    b.appendChild(glyphHtml(it.g));
    var x = D.createElement("span"); x.className = "icd-x"; x.textContent = inside ? "↗" : "+";
    x.title = inside ? "화면에 꺼내 놓기" : "서랍에 담기";
    b.appendChild(x);
    b.onclick = function (ev) {
      ev.stopPropagation();
      var onX = ev.target === x;
      if (!inside || onX) {
        if (inside) takeOut(it.key); else putIn(it.key);
        save(); apply(); draw(); place();
        if (inside) { setOpen(false); showOut(it); }
        return;
      }
      setOpen(false);
      if (it.frame) { D.querySelectorAll('iframe[src*="frame.pingpong.ai/"]').forEach(function (f) { try { f.contentWindow.postMessage({ __icd: "press", key: it.key }, "*"); } catch (e) {} }); }
      else if (it.el && it.el.isConnected) press(it.el, it.host, function () { return !!STATE.inSet[it.key]; }, it.key);
    };
    return b;
  }
  function toast(msg) {
    var t = D.getElementById("icd-toast"); if (t) t.remove();
    t = D.createElement("div"); t.id = "icd-toast"; t.textContent = msg; D.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }
  function ring(r, label) {
    var vw = innerWidth, vhh = vh();
    if (!r || r[2] < 4 || r[3] < 4 || r[0] > vw - 4 || r[1] > vhh - 4 || r[0] + r[2] < 4 || r[1] + r[3] < 4) { toast("‘" + label + "’ 꺼냈어요. 그런데 이 아이콘은 원래 숨김 상태라 화면에 안 보여요"); return; }
    var o = D.getElementById("icd-ring"); if (o) o.remove();
    o = D.createElement("div"); o.id = "icd-ring";
    o.style.left = (r[0] - 6) + "px"; o.style.top = (r[1] - 6) + "px"; o.style.width = (r[2] + 12) + "px"; o.style.height = (r[3] + 12) + "px";
    D.body.appendChild(o); setTimeout(function () { o.remove(); }, 1500);
    var h = H.getBoundingClientRect();
    if (!(r[0] > h.right || r[0] + r[2] < h.left || r[1] > h.bottom || r[1] + r[3] < h.top)) {
      POSY = Math.min(92, (r[1] + r[3] + 40) / vhh * 100); if (POSY > 90) POSY = Math.max(8, (r[1] - 40) / vhh * 100);
      LS("icd-y", String(Math.round(POSY))); place();
    }
  }
  function showOut(it) {
    setTimeout(function () {
      if (it.frame) { D.querySelectorAll('iframe[src*="frame.pingpong.ai/"]').forEach(function (f) { try { f.contentWindow.postMessage({ __icd: "where", key: it.key }, "*"); } catch (e) {} }); }
      else if (it.el) { var cs = getComputedStyle(it.el), b = it.el.getBoundingClientRect(); ring(cs.visibility === "hidden" || cs.display === "none" ? null : [b.left, b.top, b.width, b.height], it.label); }
    }, 120);
  }
  function apply() {
    Object.keys(items).forEach(function (k) {
      var it = items[k], e = it.el; if (!e || !e.isConnected) return;
      setIn(e, !!STATE.inSet[k], !!FORCE[k]);
    });
    sendFrame();
  }
  function learn(key) {
    if (KNOWN[key]) return;
    KNOWN[key] = 1; LS("icd-known", JSON.stringify(KNOWN));
    STATE.inSet[key] = 1; save();
  }
  function scan() {
    mount();
    var list = findFloaters(), next = {};
    list.forEach(function (f) { learn(f.key); next[f.key] = { key: f.key, el: f.el, host: f.host, label: labelOf(f.el, f.host), g: glyphOf(f.el) }; });
    var changed = Object.keys(next).join() !== Object.keys(items).join();
    items = next; apply();
    if (changed && open) { draw(); place(); }
  }
  function setOpen(v) { open = v; if (v) draw(); place(); }

  /* 손잡이: 누르면 열기, 위아래로 끌면 자리 옮기기 */
  var drag = null;
  H.addEventListener("pointerdown", function (e) { drag = { y0: e.clientY, moved: false }; try { H.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
  H.addEventListener("pointermove", function (e) {
    if (!drag) return;
    if (Math.abs(e.clientY - drag.y0) > 6) drag.moved = true;
    if (drag.moved) { POSY = Math.max(5, Math.min(95, e.clientY / vh() * 100)); place(); }
  });
  H.addEventListener("pointerup", function () {
    if (!drag) return;
    if (drag.moved) LS("icd-y", String(Math.round(POSY))); else setOpen(!open);
    drag = null;
  });
  P.addEventListener("click", function (e) { e.stopPropagation(); });
  D.addEventListener("pointerdown", function (e) { if (open && !root.contains(e.target)) setOpen(false); }, true);
  addEventListener("resize", place);
  if (window.visualViewport) visualViewport.addEventListener("resize", place);

  addEventListener("message", function (e) {
    var d = e.data; if (!d || !d.__icd) return;
    if (d.__icd === "hello") sendFrame();
    if (d.__icd === "drag") { var fr2 = D.querySelector('iframe[src*="frame.pingpong.ai/"][src*="/index"]'), of = fr2 ? fr2.getBoundingClientRect() : { left: 0, top: 0 }; dragAt(d.key, d.cancel ? -1 : d.x + of.left, d.y + of.top, d.done, d.cancel); }
    if (d.__icd === "rect") { var fi = frameItems.filter(function (a) { return a.key === d.key; })[0]; var fr = D.querySelector('iframe[src*="frame.pingpong.ai/"][src*="/index"]'); var off = fr ? fr.getBoundingClientRect() : { left: 0, top: 0 }; ring(d.vis ? [d.r[0] + off.left, d.r[1] + off.top, d.r[2], d.r[3]] : null, fi ? fi.label : "아이콘"); }
    if (d.__icd === "list") {
      var arr = (d.items || []).map(function (it) { learn(it.key); return { key: it.key, label: it.label, g: it.g, frame: 1 }; });
      var changed = JSON.stringify(arr.map(function (a) { return a.key; })) !== JSON.stringify(frameItems.map(function (a) { return a.key; }));
      frameItems = arr;
      if (changed) { sendFrame(); if (open) { draw(); place(); } }
    }
  });

  OUTMAP = function () { return items; };
  function inZone(x, y) {
    if (x < 0) return false;
    var h = H.getBoundingClientRect(), pad = 22;
    var nearEdge = SIDE === "left" ? x <= h.right + pad : x >= h.left - pad;
    if (nearEdge && y >= h.top - pad && y <= h.bottom + pad) return true;
    if (open) { var r = P.getBoundingClientRect(); if (x >= r.left - 20 && x <= r.right + 20 && y >= r.top - 20 && y <= r.bottom + 20) return true; }
    return false;
  }
  dragAt = function (key, x, y, done, cancel) {
    var hot = !cancel && inZone(x, y);
    if (!done) {
      root.classList.add("drag"); root.classList.toggle("hot", hot);
      var h = H.getBoundingClientRect();
      TIP.textContent = hot ? "놓으면 담겨요" : "여기로 끌어오면 담겨요";
      TIP.style.top = (h.top + h.height / 2 - 12) + "px";
      if (SIDE === "left") { TIP.style.left = (h.right + 6) + "px"; TIP.style.right = "auto"; } else { TIP.style.right = (innerWidth - h.left + 6) + "px"; TIP.style.left = "auto"; }
      return;
    }
    root.classList.remove("drag"); root.classList.remove("hot");
    if (hot && isOut(key)) {
      putIn(key); save(); apply(); if (open) { draw(); place(); }
      var it = items[key] || frameItems.filter(function (a) { return a.key === key; })[0];
      toast("‘" + (it ? it.label : "아이콘") + "’ 서랍에 담았어요");
    }
  };
  var start = function () { if (!D.body) return setTimeout(start, 300); mount(); place(); scan(); setInterval(scan, 1500); };
  start();
})();
