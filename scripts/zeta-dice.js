/* 랜덤 데이트 발생기 (제타 주사위 버튼) — 원본: github.com/vivianchoiey/random_event zeta-dice.js
   마스터 로더용: 채팅 입력칸이 있는 곳(대화 프레임 frame.pingpong.ai)에서만 버튼을 띄움.
   바깥 페이지에서는 대화 프레임이 없고 입력칸이 바로 있을 때(예전 구조)만 띄움. */
(function(){
  var TA='textarea[name="message"],textarea[testid="chat-message-input"],[data-sentry-component="ChatInput"] textarea';
  function run(){
/* 랜덤 데이트 발생기 · 제타용 작은 버튼 (북마클릿·유저스크립트 공용) */
(() => {
  if (window.__RDE__) { window.__RDE__.toggle(); return; }
  const ORIGIN = window.__RDE_ORIGIN__ || 'https://randomevent.vercel.app';
  const TA = 'textarea[name="message"],textarea[testid="chat-message-input"],[data-sentry-component="ChatInput"] textarea';
  const KEY = 'rde-fab-pos';
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };

  const host = document.createElement('div');
  host.id = 'rde-host';
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483646';
  const sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = `<style>
  *{box-sizing:border-box}
  .fab{pointer-events:auto;position:fixed;width:30px;height:30px;padding:0;border:0;background:#ff5c8d;display:grid;place-items:center;cursor:pointer;opacity:.55;touch-action:none;
    box-shadow:0 -2px 0 #2b1d3a,0 2px 0 #2b1d3a,-2px 0 0 #2b1d3a,2px 0 0 #2b1d3a;transition:opacity .15s}
  .fab:hover,.fab.on{opacity:1}
  .fab svg{width:18px;height:18px;shape-rendering:crispEdges}
  .pane{pointer-events:auto;position:fixed;right:16px;top:64px;width:360px;height:min(540px,calc(100vh - 140px));min-width:300px;min-height:320px;max-width:calc(100vw - 20px);max-height:calc(100vh - 20px);background:#fbf1dc;display:flex;flex-direction:column;
    box-shadow:0 -4px 0 #2b1d3a,0 4px 0 #2b1d3a,-4px 0 0 #2b1d3a,4px 0 0 #2b1d3a,8px 10px 0 2px rgba(0,0,0,.35)}
  .pane[hidden]{display:none}
  .bar{background:#2b1d3a;color:#ffd23f;font:600 13px/1 system-ui,sans-serif;padding:8px 8px 8px 12px;display:flex;align-items:center;gap:8px;cursor:move;touch-action:none}
  .bar b{font-weight:600}
  .bar button{margin-left:auto;background:none;border:0;color:#fdf6e8;font:600 18px/1 system-ui;cursor:pointer;padding:2px 6px}
  iframe{flex:1;width:100%;border:0;background:#fbf1dc}
  .grip{position:absolute;left:0;bottom:0;width:22px;height:22px;cursor:nesw-resize;touch-action:none;z-index:2;background:repeating-linear-gradient(45deg,#2b1d3a 0 2px,transparent 2px 5px);clip-path:polygon(0 0,0 100%,100% 100%);opacity:.7}.grip:hover{opacity:1}.grip.gr{left:auto;right:0;cursor:nwse-resize;background:repeating-linear-gradient(-45deg,#2b1d3a 0 2px,transparent 2px 5px);clip-path:polygon(100% 0,100% 100%,0 100%)}.sz{margin-left:auto;display:flex;align-items:center;gap:0}.bar .sz button{margin:0;background:none;color:#fdf6e8;font:600 17px/1 system-ui,sans-serif;padding:2px 5px;opacity:.75}.bar .sz button:hover,.bar .x:hover{color:#ffd23f;opacity:1}.bar .x{margin-left:2px}
  .pane.drag iframe{pointer-events:none}
  .fail{padding:24px 18px;font:14px/1.6 system-ui,sans-serif;color:#2b1d3a}
  .fail a{display:inline-block;margin-top:10px;background:#ff5c8d;color:#fff;padding:8px 14px;text-decoration:none}
  .toast{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);background:#ffd23f;color:#2b1d3a;font:600 13px system-ui,sans-serif;padding:8px 14px;
    box-shadow:0 -2px 0 #2b1d3a,0 2px 0 #2b1d3a,-2px 0 0 #2b1d3a,2px 0 0 #2b1d3a;opacity:0;transition:opacity .2s;pointer-events:none}
  .toast.show{opacity:1}
  @media (max-width:640px){.pane{left:0!important;right:0!important;top:auto!important;bottom:0;width:auto!important;height:var(--shh,58vh)!important;max-width:none}.grip{display:none}}
  
  /* 새 테마: Y2K 크롬 */
  .fab{width:34px;height:34px;border-radius:10px;opacity:.95;background:linear-gradient(180deg,#ffffff 0%,#eaf0fa 45%,#cfd8ec 55%,#f7f9fd 100%)!important;border:1.5px solid #b9c4dc!important;box-shadow:0 3px 10px rgba(40,60,130,.3)!important}
  .fab svg{width:22px!important;height:22px!important;shape-rendering:auto!important}
  .pane{border-radius:20px;border:3px solid transparent;background:linear-gradient(180deg,#f8fbff,#eef3fb) padding-box,linear-gradient(180deg,#ffffff 0%,#e9eef8 38%,#c4cee3 52%,#edf1f9 74%,#ffffff 100%) border-box!important;box-shadow:0 14px 40px rgba(40,60,130,.3),0 0 0 1px rgba(150,165,200,.6)!important;overflow:hidden}
  .bar{background:linear-gradient(180deg,#fdfeff,#e4eaf7)!important;color:#1b2a5a!important;font:800 14px/1 Pretendard,system-ui,sans-serif!important;border-bottom:2px solid #c8d2e8;padding:9px 8px 9px 10px!important}
  .bar::before{content:"";flex:none;width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 12%,#86dfff 30%,#1aa3e8 72%,#0b6fb3 100%);box-shadow:0 1px 4px rgba(20,120,200,.4)}
  .bar b{font-weight:800!important}
  .bar button,.bar .sz button{color:#5d6f9a!important;opacity:1!important}
  .bar .x{color:#fff!important;width:22px;height:22px;border-radius:50%;padding:0!important;font-size:14px!important;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#fff 0 10%,#ff8ed0 35%,#e0309a 100%)!important}
  .bar button:hover,.bar .sz button:hover{color:#e3309c!important}
  .grip{background:repeating-linear-gradient(45deg,#9fb0d4 0 2px,transparent 2px 5px)!important}

  .bar b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bar .grp{display:inline-flex;align-items:center;gap:0;margin-left:6px;padding:2px 3px 2px 8px;border-radius:999px;background:#fff;border:1px solid #c8d2e8;flex:none}
  .bar .grp i{font:700 11px/1 Pretendard,system-ui,sans-serif;font-style:normal;color:#1a8fd0;margin-right:3px}
  .bar .grp button{font:700 14px/1 Pretendard,system-ui,sans-serif!important;width:22px;height:20px;padding:0!important;margin:0!important;color:#5d6f9a!important;background:none;border:0;cursor:pointer;display:grid;place-items:center}
  .bar .grp button:hover{color:#e3309c!important}

  /* 테두리·모서리 끌어서 크기 조절 / 폰은 손잡이로 높이 조절 */
  .rz{position:absolute;z-index:3;touch-action:none}
  .rz.rl{left:-4px;top:40px;bottom:14px;width:9px;cursor:ew-resize}.rz.rr{right:-4px;top:40px;bottom:14px;width:9px;cursor:ew-resize}
  .rz.rb{left:14px;right:14px;bottom:-4px;height:9px;cursor:ns-resize}
  .grip{width:18px!important;height:18px!important;z-index:4}
  .pill{display:none;justify-content:center;align-items:center;height:18px;cursor:ns-resize;touch-action:none;background:linear-gradient(180deg,#fdfeff,#e4eaf7)}
  .pill i{width:44px;height:5px;border-radius:9px;background:#b9c4dc}
  @media (max-width:640px){.rz,.grip{display:none!important}.pill{display:flex}.pane{border-radius:20px 20px 0 0!important}}
</style>
  <button class="fab" title="랜덤 데이트 발생기" aria-label="랜덤 데이트 발생기 열기"><svg viewBox="0 0 64 64"><defs><linearGradient id="hp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb3e0"/><stop offset=".5" stop-color="#ff58b8"/><stop offset="1" stop-color="#e3309c"/></linearGradient></defs><path d="M32 54 C10 40 7 24 17 16 C24 11 30 14 32 20 C34 14 40 11 47 16 C57 24 54 40 32 54Z" fill="url(#hp)"/><ellipse cx="22" cy="23" rx="5" ry="3" fill="#fff" opacity=".6" transform="rotate(-30 22 23)"/></svg></button>
  <div class="pane" hidden><div class="pill" title="위아래로 끌어서 높이 조절"><i></i></div><div class="bar"><b>랜덤 데이트</b><span class="fz grp"><i>글씨</i><button class="fm" title="글씨 작게" aria-label="글씨 작게">−</button><button class="fp" title="글씨 크게" aria-label="글씨 크게">＋</button></span><button class="x" title="닫기" aria-label="닫기">×</button></div><div class="body"></div><div class="rz rl" data-d="l"></div><div class="rz rr" data-d="r"></div><div class="rz rb" data-d="b"></div><div class="grip" data-d="bl" title="끌어서 크기 조절"></div><div class="grip gr" data-d="br" title="끌어서 크기 조절"></div></div>
  <div class="toast"></div>`;
  (document.body || document.documentElement).appendChild(host);
  const fab = sh.querySelector('.fab'), pane = sh.querySelector('.pane'), body = sh.querySelector('.body'), toastEl = sh.querySelector('.toast');
  body.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0';

  const toast = m => { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove('show'), 1600); };

  // 버튼 위치 (끌어서 옮길 수 있고, 위치는 기억)
  const place = (x, y) => { x = Math.max(4, Math.min(innerWidth - 34, x)); y = Math.max(4, Math.min(innerHeight - 34, y)); fab.style.left = x + 'px'; fab.style.top = y + 'px'; };
  const saved = (ls.get(KEY) || '').split(',').map(Number);
  if (saved.length === 2 && saved.every(n => !isNaN(n))) place(saved[0] * innerWidth, saved[1] * innerHeight); else place(innerWidth - 46, innerHeight - 150);
  let drag = null, moved = false;
  fab.addEventListener('pointerdown', e => { drag = { dx: e.clientX - fab.offsetLeft, dy: e.clientY - fab.offsetTop }; moved = false; fab.setPointerCapture(e.pointerId); });
  fab.addEventListener('pointermove', e => { if (!drag) return; const x = e.clientX - drag.dx, y = e.clientY - drag.dy; if (Math.abs(x - fab.offsetLeft) + Math.abs(y - fab.offsetTop) > 3) moved = true; if (moved) place(x, y); });
  fab.addEventListener('pointerup', () => { if (drag && moved) ls.set(KEY, (fab.offsetLeft / innerWidth).toFixed(4) + ',' + (fab.offsetTop / innerHeight).toFixed(4)); drag = null; });
  addEventListener('resize', () => place(fab.offsetLeft, fab.offsetTop));

  // 창 열기/닫기 — 처음 열 때만 발생기를 불러옴
  let frame = null, ready = false, popup = null;
  const load = () => {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.src = ORIGIN + '/?embed=1';
    frame.allow = 'autoplay; clipboard-write';
    frame.title = '랜덤 데이트 발생기';
    body.appendChild(frame);
    setTimeout(() => { if (!ready) { // 사이트가 창 안에 못 뜨면 새 창으로 여는 버튼
      body.innerHTML = '<div class="fail">이 화면에서는 발생기 창을 띄울 수 없어요.<br>아래 버튼을 누르면 작은 새 창으로 열려요. 새 창에서도 [입력창에 넣기]가 돼요.<br><a href="#" class="pop">새 창으로 열기</a></div>';
      body.querySelector('.pop').onclick = ev => { ev.preventDefault(); popup = window.open(ORIGIN + '/?embed=1', 'rde', 'popup,width=440,height=800'); };
    } }, 6000);
  };
  const open = () => { load(); pane.hidden = false; fab.classList.add('on'); if (ready) sendCtx(); };
  const close = () => { pane.hidden = true; fab.classList.remove('on'); };
  const toggle = () => pane.hidden ? open() : close();
  fab.addEventListener('click', () => { if (!moved) toggle(); });
  sh.querySelector('.x').onclick = close;

  // 창 끌어서 옮기기 (PC)
  const bar = sh.querySelector('.bar'); let pd = null;
  bar.addEventListener('pointerdown', e => { if (e.target.closest('button') || innerWidth <= 640) return; pd = { dx: e.clientX - pane.offsetLeft, dy: e.clientY - pane.offsetTop }; pane.classList.add('drag'); bar.setPointerCapture(e.pointerId); });
  bar.addEventListener('pointermove', e => { if (!pd) return; pane.style.left = Math.max(0, e.clientX - pd.dx) + 'px'; pane.style.top = Math.max(0, e.clientY - pd.dy) + 'px'; pane.style.right = 'auto'; });
  bar.addEventListener('pointerup', () => { pd = null; pane.classList.remove('drag'); });


  // 테두리(왼쪽·오른쪽·아래)와 아래 두 모서리를 끌어서 창 크기 조절 (크기 기억)
  const SKEY = 'rde-pane-size';
  const ss = (ls.get(SKEY) || '').split(',').map(Number);
  if (ss.length === 2 && ss.every(n => n > 0)) { pane.style.width = ss[0] + 'px'; pane.style.height = ss[1] + 'px'; }
  let rs = null;
  const save = () => ls.set(SKEY, Math.round(pane.offsetWidth) + ',' + Math.round(pane.offsetHeight));
  sh.querySelectorAll('.grip,.rz').forEach(g => {
    const d = g.dataset.d;
    g.addEventListener('pointerdown', e => { const r = pane.getBoundingClientRect();
      pane.style.left = r.left + 'px'; pane.style.top = r.top + 'px'; pane.style.right = 'auto';
      rs = { x: e.clientX, y: e.clientY, w: r.width, h: r.height, l: r.left, r: r.right, d }; pane.classList.add('drag'); g.setPointerCapture(e.pointerId); e.preventDefault(); e.stopPropagation(); });
    g.addEventListener('pointermove', e => { if (!rs) return; const dx = e.clientX - rs.x, dy = e.clientY - rs.y;
      if (rs.d.includes('l')) { const w = Math.min(rs.r - 4, Math.max(300, rs.w - dx)); pane.style.width = w + 'px'; pane.style.left = (rs.r - w) + 'px'; }
      if (rs.d.includes('r')) { const w = Math.min(innerWidth - rs.l - 4, Math.max(300, rs.w + dx)); pane.style.width = w + 'px'; }
      if (rs.d.includes('b')) { const h = Math.min(innerHeight - parseFloat(pane.style.top) - 4, Math.max(320, rs.h + dy)); pane.style.height = h + 'px'; } });
    const end = () => { if (!rs) return; rs = null; pane.classList.remove('drag'); save(); };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  });
  // 폰: 위쪽 손잡이를 위아래로 끌어서 시트 높이 조절 (높이 기억)
  const VKEY = 'rde-sheet-h', pill = sh.querySelector('.pill');
  let vh = +(ls.get(VKEY) || 58); if (!(vh >= 30 && vh <= 95)) vh = 58; pane.style.setProperty('--shh', vh + 'vh');
  let ph = null;
  pill.addEventListener('pointerdown', e => { ph = { y: e.clientY, h: pane.offsetHeight }; pane.classList.add('drag'); pill.setPointerCapture(e.pointerId); e.preventDefault(); });
  pill.addEventListener('pointermove', e => { if (!ph) return; vh = Math.max(30, Math.min(95, Math.round((ph.h + (ph.y - e.clientY)) / innerHeight * 100))); pane.style.setProperty('--shh', vh + 'vh'); });
  const pend = () => { if (!ph) return; ph = null; pane.classList.remove('drag'); ls.set(VKEY, vh); };
  pill.addEventListener('pointerup', pend); pill.addEventListener('pointercancel', pend);
  ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => sh.querySelectorAll('.fz').forEach(x => x.addEventListener(ev, e => e.stopPropagation())));
  // 가−/가＋: 창 안 글씨(화면 전체 배율) 작게·크게 — 크기는 발생기 쪽에서 기억함
  const zoom = d => { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ src: 'rde', type: 'zoom', d }, ORIGIN); if (popup && !popup.closed) popup.postMessage({ src: 'rde', type: 'zoom', d }, ORIGIN); };
  sh.querySelector('.fm').addEventListener('click', e => { e.stopPropagation(); zoom(-1); });
  sh.querySelector('.fp').addEventListener('click', e => { e.stopPropagation(); zoom(1); });
  // 발생기에서 [입력창에 넣기]를 누르면 제타 입력칸에 글을 넣음
  const insert = text => {
    const ta = [...document.querySelectorAll(TA)].find(t => t.offsetParent !== null) || document.querySelector(TA);
    if (!ta) return false;
    const cur = ta.value.trim();
    const v = cur ? ta.value.replace(/\s+$/, '') + '\n' + text : text;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, v);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    try { ta.focus({ preventScroll: true }); ta.setSelectionRange(v.length, v.length); } catch (e) {}
    return true;
  };
  // 지금 채팅방 대화(최근 말풍선)와 캐릭터 이름을 발생기에 넘김 — 결 맞는 장면 추천용
  const readCtx = () => {
    const bs = [...document.querySelectorAll('[data-sentry-component="ChatBubbleContainer"]')].slice(-10).map(b => (b.innerText || '').trim()).filter(Boolean);
    const h = document.querySelector('[data-testid="chat-header-model"]');
    const name = h ? (h.innerText || '').trim().split('\n')[0].slice(0, 30) : '';
    return { src: 'rde', type: 'ctx', text: bs.join('\n').slice(-4000), name, room: location.pathname };
  };
  const sendCtx = w => { try { (w || (frame && frame.contentWindow)) && (w || frame.contentWindow).postMessage(readCtx(), ORIGIN); } catch (_) {} };
  addEventListener('message', e => {
    if (e.origin !== ORIGIN || !e.data || e.data.src !== 'rde') return;
    if (e.data.type === 'ready') { ready = true; sendCtx(e.source); return; }
    if (e.data.type === 'getctx') { sendCtx(e.source); return; }
    if (e.data.type === 'insert') {
      const ok = insert(String(e.data.text || ''));
      e.source && e.source.postMessage({ src: 'rde', type: 'inserted', ok, kind: e.data.kind }, ORIGIN);
      if (ok) { toast(e.data.kind === 'course' ? '▶ 데이트 코스 START!' : '▶ 데이트 이벤트 발생!'); if (innerWidth <= 640) close(); }
      else toast('채팅방 입력칸을 못 찾았어요. [복사]를 써주세요');
    }
  });

  window.__RDE__ = { toggle, open, close };
})();
  }
  if(location.hostname==='frame.pingpong.ai'){run();return;}
  var n=0,t=setInterval(function(){
    n++;
    if(document.querySelector('iframe[src*="frame.pingpong.ai"]:not([src*="warm.html"])')){clearInterval(t);return;}
    if(document.querySelector(TA)){clearInterval(t);run();return;}
    if(n>60)clearInterval(t);
  },1000);
})();
