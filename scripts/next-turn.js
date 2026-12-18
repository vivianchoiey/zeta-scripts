// ==UserScript==
// @name         다음 턴 (챗지피티가 내 다음 글 써주기)
// @namespace    vivianchoiey-next-turn
// @version      1.1.0
// @description  제타 대화를 맥의 챗지피티(Codex)가 읽고 내가 보낼 글을 몇 턴씩 미리 써줌(방마다 따로). 고쳐서 바로 입력창에 넣기. 방별 지시·공통 지시는 맥에 저장돼 모든 기기에서 같이 씀
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  if (window.__NEXT_TURN__) return;
  window.__NEXT_TURN__ = '1.1.0';
  const D = document;
  const ZETA = /^https:\/\/(www\.)?zeta-ai\.io$/;
  const FRAME = 'https://frame.pingpong.ai';

  /* ---------- 입력창 (채팅 프레임 안에 있음) ---------- */
  const box = () => {
    const ok = t => t.offsetParent !== null;
    const a = [...D.querySelectorAll('[data-testid="composer-input-box"] textarea,textarea[testid="chat-message-input"],[data-sentry-component="ChatInput"] textarea')];
    return a.find(ok) || a[0] || null;
  };
  function putText(text, how) {
    const ta = box(); if (!ta) return { ok: false };
    const cur = ta.value;
    if (how === 'peek') return { ok: true, cur };
    const v = how === 'append' && cur.trim() ? cur.replace(/\s+$/, '') + '\n' + text : text;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, v);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    try { ta.focus({ preventScroll: true }); ta.setSelectionRange(v.length, v.length); } catch (_) {}
    return { ok: ta.value === v, cur: v };
  }
  if (location.origin === FRAME) {
    addEventListener('message', e => {
      if (!ZETA.test(e.origin) || !e.data || e.data.type !== 'nxt-put') return;
      let r; try { r = putText(String(e.data.text || ''), e.data.how); } catch (_) { r = { ok: false }; }
      e.source.postMessage({ type: 'nxt-put-result', id: e.data.id, ...r }, e.origin);
    });
    return;
  }
  if (window.top !== window || !ZETA.test(location.origin)) return;

  function toComposer(text, how) {
    const f = [...D.querySelectorAll('iframe')].filter(x => /frame\.pingpong\.ai/.test(x.src || '') && !/warm\.html/.test(x.src)).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
    if (!f) return Promise.resolve(putText(text, how));
    const id = 'nxt' + Date.now() + Math.random().toString(36).slice(2, 6);
    return new Promise(res => {
      const done = r => { removeEventListener('message', h); clearTimeout(to); res(r); };
      const h = e => { if (e.origin === FRAME && e.data && e.data.type === 'nxt-put-result' && e.data.id === id) done(e.data); };
      const to = setTimeout(() => done({ ok: false }), 2500);
      addEventListener('message', h);
      f.contentWindow.postMessage({ type: 'nxt-put', id, text, how }, FRAME);
    });
  }

  /* ---------- 저장 ---------- */
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('nxt:' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('nxt:' + k, JSON.stringify(v)); } catch (_) {} },
  };
  const roomNow = () => (location.pathname.match(/\/rooms\/([0-9a-f-]{20,})/i) || [])[1] || '';

  /* ---------- 맥 서버 (코냅샷·나냅샷과 같은 서버) ---------- */
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMac = !isIOS && /Mac/.test(navigator.platform || ua);
  const server = () => {
    let own = ''; try { own = JSON.parse(localStorage.getItem('naisnap:server') || '""') || ''; } catch (_) {}
    return String(own).trim().replace(/\/+$/, '') || (isMac ? 'http://127.0.0.1:5198' : 'https://node.tail6a1536.ts.net/chat2img-codex');
  };
  async function mac(path, body, { signal, timeout = 20000 } = {}) {
    const c = new AbortController(), to = setTimeout(() => c.abort(), timeout), off = () => c.abort();
    signal?.addEventListener('abort', off, { once: true });
    try {
      const r = await fetch(server() + '/nai/next' + path, body ? { method: 'POST', signal: c.signal, cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { signal: c.signal, cache: 'no-store' });
      const j = await r.json().catch(() => ({ ok: false, error: 'HTTP ' + r.status }));
      if (!r.ok || j.ok === false) throw new Error(r.status === 404 ? '맥 서버에 다음 턴 기능이 없어요. 맥에서 코냅샷 서버를 껐다 켜주세요.' : j.error || 'HTTP ' + r.status);
      return j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error(signal?.aborted ? '취소했어요.' : '맥이 너무 오래 답이 없어요.');
      if (e instanceof TypeError) throw new Error('맥에 연결이 안 돼요. 맥이 켜져 있고 코냅샷 서버가 돌아가는지 봐주세요.');
      throw e;
    } finally { clearTimeout(to); signal?.removeEventListener('abort', off); }
  }

  /* ---------- 제타 대화 읽기 (읽기만 함) ---------- */
  const API = 'https://api.zeta-ai.io';
  let seenAuth = '', goodAuth = '';
  try { // 제타 화면이 보내는 로그인 정보를 그대로 따라 씀 (저장소에는 임시 로그인만 있는 경우가 있음)
    const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.setRequestHeader;
    XMLHttpRequest.prototype.open = function (m, u) { this.__nxtu = String(u); return XO.apply(this, arguments); };
    XMLHttpRequest.prototype.setRequestHeader = function (k, v) { try { if (/^authorization$/i.test(k) && this.__nxtu.startsWith(API)) seenAuth = String(v); } catch (_) {} return XS.apply(this, arguments); };
  } catch (_) {}
  function auths() {
    const out = [goodAuth, seenAuth, window.__ZETA_AUTH__];
    const add = v => (String(v || '').match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g) || []).forEach(t => out.push('Bearer ' + t));
    try { for (let i = 0; i < localStorage.length; i++) add(localStorage.getItem(localStorage.key(i))); } catch (_) {}
    try { add(decodeURIComponent(D.cookie)); } catch (_) {}
    return [...new Set(out.filter(Boolean))];
  }
  async function zeta(path) {
    let st = 0;
    for (const a of auths()) {
      const r = await fetch(API + path, { headers: { authorization: a, accept: 'application/json' } });
      if (r.ok) { goodAuth = a; return r.json(); }
      st = r.status; if (st === 429 || st >= 500) break;
    }
    throw new Error(st === 429 ? '제타가 잠깐 막았어요. 조금 뒤에 다시 눌러주세요.' : '제타 대화를 못 읽었어요. 새로고침하고 다시 눌러주세요.' + (st ? ' (' + st + ')' : ''));
  }
  async function readRoom(room, want) {
    const info = await zeta('/v1/rooms/' + room), plot = info.plot || {};
    const [per, msgs] = await Promise.all([
      zeta('/v1/plots/' + plot.id + '/rooms/' + room + '/user-personas/selected').catch(() => null),
      (async () => {
        let all = [], cur = null;
        for (let n = 0; n < 8 && all.length < want; n++) {
          const j = await zeta('/v1/rooms/' + room + '/messages?limit=' + Math.min(100, want) + (cur ? '&cursor=' + encodeURIComponent(cur) : ''));
          const page = j.messages || []; all = page.concat(all);
          if (!page.length || !j.nextCursor || j.nextCursor === cur) break; cur = j.nextCursor;
        }
        const seen = new Set();
        return all.filter(m => !seen.has(m.id) && seen.add(m.id)).sort((a, b) => Date.parse(a.messageTime) - Date.parse(b.messageTime)).slice(-want);
      })(),
    ]);
    const prof = (plot.chatProfiles || [])[0] || {};
    const messages = msgs.flatMap(m => (m.contents || []).filter(c => c.type === 'TEXT' && c.text).map(c => {
      const mine = !!m.sender && m.sender.type === 'USER';
      return { who: c.position === 'NARRATOR' ? 'narr' : mine ? 'user' : 'char', mine, name: c.speakerName || '', text: c.text };
    }));
    return {
      last: (msgs[msgs.length - 1] || {}).id || '',
      data: {
        roomId: room, messages,
        persona: { name: (per && per.name) || prof.name || '', desc: (per && per.description) || prof.description || '' },
        chars: (plot.characters || []).map(c => ({ name: c.name || '', desc: c.description || '' })),
        story: plot.longDescription || '',
      },
    };
  }

  /* ---------- 상태 ---------- */
  const S = { open: false, seen: '', view: 'main', room: '', cfg: null, set: null, sets: [], at: 0, busy: '', ctrl: null, t0: 0, msg: '', err: false, ask: -1, put: '', dir: '', swap: null, models: null, updated: 0, moved: false, more: false, exp: -1 };
  const TURNS = [[1, '1턴'], [3, '3턴'], [5, '5턴'], [10, '10턴']];
  const LEN = [['short', '짧게'], ['mid', '보통'], ['long', '길게']];
  const FMT = [['mix', '지문+대사'], ['talk', '대사만'], ['act', '지문만'], ['narr', '장면 넘기기']];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* 묶음 하나 = { kind: 'plan'(이어지는 여러 턴) | 'opts'(한 턴 후보들), items: [{label,text,reply,used}] } */
  const cur = () => S.sets[S.at] || null;
  const items = () => (cur() || { items: [] }).items;
  const isPlan = () => !!cur() && cur().kind === 'plan';
  const left = () => items().filter(o => !o.used);
  /* 방마다 따로 저장: 이 기기에 바로, 맥에도 (다른 기기에서 이어서 보게) */
  let keepT = 0;
  function keep() {
    const room = S.room, cutN = Math.max(0, S.sets.length - 5); if (!room) return;
    S.updated = Date.now();
    const st = { seen: S.seen, sets: S.sets.slice(cutN), at: Math.max(0, S.at - cutN), updated: S.updated };
    LS.set('r:' + room, st);
    clearTimeout(keepT); keepT = setTimeout(() => mac('/state', { roomId: room, state: st }).catch(() => {}), 900);
  }
  function tidy() { // 이 기기에는 최근 20개 방만
    try {
      const l = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('nxt:r:')) l.push([k, (JSON.parse(localStorage.getItem(k)) || {}).updated || 0]); }
      l.sort((a, b) => b[1] - a[1]).slice(20).forEach(x => localStorage.removeItem(x[0]));
    } catch (_) {}
  }
  function take(st) { S.seen = st.seen || ''; S.sets = st.sets || []; S.at = Math.max(0, Math.min(S.sets.length - 1, st.at || 0)); S.updated = st.updated || 0; }

  /* ---------- 화면 ---------- */
  const host = D.createElement('div'); host.id = 'nxt-host';
  host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483004;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
  :host{all:initial}
  *{box-sizing:border-box;font-family:Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;-webkit-tap-highlight-color:transparent}
  .p,.p *{-webkit-text-fill-color:currentcolor;text-shadow:none;letter-spacing:normal;color-scheme:light} /* 제타 테마가 글자색·스크롤바 색을 덮어쓰는 것 막기 */
  ::placeholder{color:#8a939c;opacity:1}
  .p{position:fixed;right:14px;bottom:84px;width:400px;max-width:calc(100vw - 16px);max-height:min(calc(100vh - 150px),780px);word-break:keep-all;overflow-wrap:anywhere;display:none;flex-direction:column;background:#fff;color:#22262b;border:1px solid #dfe3e8;border-radius:16px;box-shadow:0 12px 36px rgba(25,35,50,.2);overflow:hidden;font-size:14px;line-height:1.5}
  .p.on{display:flex}
  .h{display:flex;align-items:center;gap:4px;padding:10px 8px 8px 16px}
  .h b{flex:1;font-size:16px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .h button{border:0;background:none;width:36px;height:36px;border-radius:10px;font-size:16px;cursor:pointer;color:#59626d}
  .h button:hover{background:#f2f4f6}
  .b{scrollbar-width:thin;scrollbar-color:#cfd5db transparent;overflow-y:auto;padding:2px 16px 16px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
  textarea,input,select{width:100%;border:1px solid #d5dae0;border-radius:10px;padding:9px 11px;font-size:14px;line-height:1.5;color:#22262b;background:#fff;outline:none;display:block}
  textarea{resize:none}
  textarea:focus,input:focus,select:focus{border-color:#c2502e;box-shadow:0 0 0 3px rgba(194,80,46,.14)}
  @media (pointer:coarse){textarea,input,select{font-size:16px}}
  .ch{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
  .ch button{border:1px solid #d5dae0;background:#fff;color:#4a535d;border-radius:999px;padding:6px 12px;font-size:13px;cursor:pointer}
  .ch button.on{background:#fdeee8;border-color:#e2a78f;color:#9c3a1c;font-weight:700}
  .go{width:100%;margin-top:12px;border:0;border-radius:11px;background:#c2502e;color:#fff;font-weight:700;font-size:15px;padding:12px;cursor:pointer}
  .go:disabled{background:#e3b5a5;cursor:default}
  .st{margin-top:10px;font-size:13px;color:#59626d;white-space:pre-wrap}
  .st.err{color:#b3261e}
  .st button,.lk{border:0;background:none;color:#9c3a1c;font-size:13px;font-weight:700;cursor:pointer;padding:4px 6px}
  .nav{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:12px;font-size:13px;color:#59626d}
  .nav button{border:1px solid #d5dae0;background:#fff;border-radius:8px;width:34px;height:30px;font-size:14px;cursor:pointer;color:#4a535d}
  .nav button:disabled{opacity:.35;cursor:default}
  .c{margin-top:12px;border:1px solid #dfe3e8;border-radius:13px;padding:10px 12px 12px;background:#fafbfc}
  .c .l{font-size:13px;font-weight:700;color:#9c3a1c;margin-bottom:6px}
  .c textarea{border-color:#e6e9ed}
  .a{display:flex;gap:6px;margin-top:8px}
  .a button{border:1px solid #d5dae0;background:#fff;color:#33393f;border-radius:10px;padding:9px 12px;font-size:13.5px;cursor:pointer;white-space:nowrap}
  .a button.m{flex:1;background:#33393f;border-color:#33393f;color:#fff;font-weight:700}
  .a button:disabled{opacity:.45;cursor:default}
  .q{margin-top:8px;padding-top:8px;border-top:1px dashed #dfe3e8}
  .q .r{display:flex;gap:6px}.q .r button{flex:none;border:0;border-radius:10px;background:#c2502e;color:#fff;font-weight:700;padding:0 14px;font-size:13.5px;cursor:pointer}
  .q .r button:disabled{background:#e3b5a5}
  .sum{width:100%;margin-top:8px;border:0;background:none;color:#59626d;font-size:13px;text-align:left;padding:4px 2px;cursor:pointer}
  .rp{margin-top:9px;font-size:13px;color:#59626d}
  .c.u{padding:9px 12px;background:#f3f5f7}.c.u .l{margin:0;color:#59626d;display:flex;align-items:center;gap:8px}.c.u .l span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .c.u .l button{border:0;background:none;color:#59626d;font-size:12.5px;cursor:pointer;padding:4px}
  .fit{width:100%;margin-top:12px;border:1px solid #e2a78f;background:#fdeee8;color:#9c3a1c;font-weight:700;font-size:13.5px;border-radius:10px;padding:10px;cursor:pointer}
  .fit:disabled{opacity:.5;cursor:default}
  .sw{margin-top:8px;background:#fff6dd;border:1px solid #eeddaa;border-radius:10px;padding:9px 11px;font-size:13px;color:#5d4a12}
  label{display:block;font-weight:700;font-size:13.5px;margin:16px 0 6px}
  .n{font-size:12.5px;color:#6a737d;margin:0 0 6px}
  .two{display:flex;gap:10px}.two>div{flex:1;min-width:0}
  @media (max-width:560px){.p{left:0;right:0;bottom:var(--kb,0px);width:100%;max-width:none;border-radius:18px 18px 0 0;border-width:1px 0 0;max-height:min(78vh,calc(var(--vh,100vh) - 20px))}.b{padding-bottom:calc(16px + env(safe-area-inset-bottom))}}
  </style><div class="p" role="dialog" aria-label="다음 턴"><div class="h"><b></b><button data-a="set" title="지시·설정" aria-label="지시·설정">⚙️</button><button data-a="x" title="닫기" aria-label="닫기">✕</button></div><div class="b"></div></div>`;
  const $ = q => root.querySelector(q), pnl = $('.p'), body = $('.b');
  ['keydown', 'keyup', 'keypress', 'paste', 'copy', 'cut'].forEach(ev => host.addEventListener(ev, e => { if (ev === 'keydown' && e.key === 'Escape') toggle(false); e.stopPropagation(); }));

  const fab = D.createElement('button');
  fab.id = 'nxt-fab'; fab.type = 'button'; fab.title = '다음 턴'; fab.setAttribute('aria-label', '다음 턴 써주기'); fab.textContent = '✍️';
  fab.style.cssText = 'all:initial;position:fixed;z-index:2147483001;width:44px;height:44px;display:none;align-items:center;justify-content:center;box-sizing:border-box;background:#fff;border:1.5px solid #e2a78f;border-radius:50%;box-shadow:0 3px 10px rgba(25,35,50,.18);font-size:20px;line-height:1;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;';
  const place = () => { const p = LS.get('pos', null), x = p ? p.x * innerWidth : innerWidth - 58, y = p ? p.y * innerHeight : innerHeight - 250; fab.style.left = Math.max(6, Math.min(innerWidth - 50, x)) + 'px'; fab.style.top = Math.max(6, Math.min(innerHeight - 50, y)) + 'px'; };
  let drag = null;
  fab.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, l: fab.offsetLeft, t: fab.offsetTop, mv: false }; try { fab.setPointerCapture(e.pointerId); } catch (_) {} });
  fab.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.mv && Math.hypot(dx, dy) < 7) return; drag.mv = true; fab.style.left = drag.l + dx + 'px'; fab.style.top = drag.t + dy + 'px'; });
  const up = () => { if (!drag) return; const mv = drag.mv; drag = null; if (mv) { LS.set('pos', { x: fab.offsetLeft / innerWidth, y: fab.offsetTop / innerHeight }); place(); fab.__mv = Date.now(); } };
  fab.addEventListener('pointerup', up); fab.addEventListener('pointercancel', up);
  fab.addEventListener('click', e => { e.stopPropagation(); if (Date.now() - (fab.__mv || 0) > 350) toggle(); });
  const icon = t => { fab.textContent = t || '✍️'; };

  /* 아이폰 키보드가 올라오면 창을 그 위로 */
  const vv = window.visualViewport;
  const fit = () => { if (!vv) return; pnl.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px'); pnl.style.setProperty('--vh', Math.round(vv.height) + 'px'); };
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  const grow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 340) + 'px'; };
  const chips = (list, on, a) => list.map(([v, t]) => `<button data-a="${a}" data-v="${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${t}</button>`).join('');

  function cardHtml(o, i, dis) {
    const plan = isPlan(), name = esc(plan ? `${i + 1}턴${o.label ? ' · ' + o.label : ''}` : o.label || '후보 ' + (i + 1));
    if (plan && o.used && S.exp !== i) return `<div class="c u" data-c="${i}"><div class="l"><span>✓ ${name}</span><button data-a="exp" data-i="${i}">다시 보기</button></div></div>`;
    return `<div class="c" data-c="${i}"><div class="l">${name}</div>
<textarea data-i="${i}" rows="2" aria-label="${name}">${esc(o.text)}</textarea>
${S.swap && S.swap.i === i ? `<div class="sw">입력창에 쓰던 글이 있어요.<div class="a"><button data-a="swap" data-v="set">바꾸기</button><button data-a="swap" data-v="append">뒤에 붙이기</button><button data-a="swap" data-v="">취소</button></div></div>`
    : `<div class="a"><button class="m" data-a="put" data-i="${i}">입력창에 넣기</button><button data-a="ask" data-i="${i}" aria-expanded="${S.ask === i}">고쳐줘</button><button data-a="copy" data-i="${i}">복사</button></div>`}
${S.ask === i ? `<div class="q"><div class="r"><input id="how" placeholder="어떻게 고칠까요? 예: 덜 화내게" aria-label="고칠 방향"><button data-a="fix" data-i="${i}" ${dis}>고치기</button></div><div class="ch">${['더 짧게', '더 길게', '더 자연스럽게', '대사 더 많이'].map(t => `<button data-a="fixq" data-i="${i}" data-v="${t}" ${dis}>${t}</button>`).join('')}</div></div>` : ''}
${o.reply ? `<div class="rp">상대 예상: ${esc(o.reply)}</div>` : ''}</div>`;
  }
  function mainHtml() {
    const r = S.cfg || { length: 'mid', format: 'mix', turns: 5 }, set = cur(), dis = S.busy ? 'disabled' : '', narr = r.format === 'narr', n = narr ? 1 : r.turns;
    const rest = left().length, name = (l, v) => (l.find(x => x[0] === v) || ['', ''])[1];
    const label = n === 1 ? (set ? '다시 받기' : '다음 턴 받기') : !isPlan() ? `${n}턴 받기` : rest ? `새로 ${n}턴 받기` : `이어서 ${n}턴 받기`;
    return `<textarea id="dir" rows="2" placeholder="어떤 전개로 갈까요? (비워도 돼요)&#10;예: 같이 장 보러 갔다가 싸우고 화해하기" aria-label="원하는 전개">${esc(S.dir)}</textarea>
${narr ? '' : `<div class="ch">${chips(TURNS, r.turns, 'turns')}</div>`}
<button class="sum" data-a="more" aria-expanded="${S.more}">${name(FMT, r.format)}${narr ? '' : ` · 한 턴 길이 ${name(LEN, r.length)}`} ${S.more ? '▴' : '▾'}</button>
${S.more ? `<div class="ch" style="margin-top:2px">${chips(FMT, r.format, 'fmt')}</div>${narr ? '' : `<div class="ch">${chips(LEN, r.length, 'len')}</div>`}` : ''}
<button class="go" data-a="go" ${dis}>${label}</button>
<div id="st"></div>
${S.sets.length > 1 ? `<div class="nav"><button data-a="prev" ${S.at > 0 ? '' : 'disabled'} aria-label="이전에 받은 글">‹</button>${S.at + 1} / ${S.sets.length}<button data-a="next" ${S.at < S.sets.length - 1 ? '' : 'disabled'} aria-label="다음에 받은 글">›</button></div>` : ''}
${isPlan() && rest && S.moved ? `<button class="fit" data-a="fit" ${dis}>남은 ${rest}턴, 지금 대화에 맞게 고치기</button>` : ''}
${items().map((o, i) => cardHtml(o, i, dis)).join('')}`;
  }
  function setHtml() {
    const r = S.cfg, s = S.set;
    if (!r || !s) return `<div class="st ${S.err ? 'err' : ''}">${esc(S.msg || '불러오는 중…')}</div>`;
    const op = (v, t, c) => `<option value="${esc(v)}" ${String(v) === String(c) ? 'selected' : ''}>${esc(t)}</option>`;
    return `<label for="note" style="margin-top:4px">이 방 지시</label><p class="n">이 방에서만 지켜요. 관계, 호칭, 지금까지 줄거리 같은 것.</p>
<textarea id="note" rows="5" placeholder="예: 카야는 동한보다 2살 어리고 반말함. 지금 겨울.">${esc(r.note)}</textarea>
<label for="common">공통 지시</label><p class="n">모든 방에서 지켜요. 챗지피티에 주던 지시문이 있으면 여기에 붙여넣어요.</p>
<textarea id="common" rows="9">${esc(s.common)}</textarea>
<button class="lk" data-a="reset">처음 값으로 되돌리기</button>
<div class="two"><div><label for="count">1턴일 때 후보</label><select id="count">${[1, 2, 3, 4].map(n => op(n, n + '개', s.count)).join('')}</select></div>
<div><label for="read">읽을 대화</label><select id="read">${[40, 100, 200].map(n => op(n, '최근 ' + n + '개', s.read)).join('')}</select></div></div>
<label for="model">챗지피티 모델</label><select id="model">${op('', S.models ? '기본' : '기본 (목록 불러오는 중…)', s.model)}${(S.models || (s.model ? [{ id: s.model, name: s.model }] : [])).map(m => op(m.id, m.name + (m.isDefault ? ' (지금 기본)' : ''), s.model)).join('')}</select>
<button class="go" data-a="save">저장하고 돌아가기</button><div id="st"></div>`;
  }
  function status() {
    const e = root.getElementById('st'); if (!e) return;
    e.className = 'st' + (S.err ? ' err' : '');
    if (S.busy) e.innerHTML = `${esc(S.busy)} ${Math.round((Date.now() - S.t0) / 1000)}초 <button data-a="stop">취소</button>`; else e.textContent = S.msg;
  }
  function draw(top) {
    const y = body.scrollTop;
    $('.h b').textContent = S.view === 'set' ? '지시·설정' : '다음 턴';
    $('[data-a="set"]').textContent = S.view === 'set' ? '↩' : '⚙️';
    body.innerHTML = S.view === 'set' ? setHtml() : mainHtml();
    root.querySelectorAll('.c textarea').forEach(grow);
    status(); body.scrollTop = top ? 0 : y;
  }
  /* 넣은 턴이 있으면 다음에 보낼 턴이 바로 보이게 */
  function toNext() {
    const l = items(), i = l.findIndex(o => !o.used); if (!isPlan() || i < 1) return;
    const c = root.querySelector(`.c[data-c="${i}"]`), f = root.querySelector('.fit');
    if (c) body.scrollTop += (f || c).getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
  }

  /* ---------- 동작 ---------- */
  async function loadCfg() {
    const room = S.room, t0 = Date.now();
    try {
      const [r, s, t] = await Promise.all([mac('/room?roomId=' + room), mac('/settings'), mac('/state?roomId=' + room)]);
      if (room !== S.room) return;
      if (!S.busy && t.state.updated > S.updated && !(root.activeElement && root.activeElement.dataset.i)) { take(t.state); stale(); } // 다른 기기에서 받은 게 더 최신이면 그걸로
      if (!S.cfg || !(S.touch > t0)) S.cfg = r.room; S.set = s.settings; // 불러오는 사이에 누른 게 있으면 그걸 살림
       S.defaults = s.defaults; if (S.err) { S.err = false; S.msg = ''; }
    } catch (e) { if (room !== S.room) return; S.err = true; S.msg = e.message; }
    if (S.open) redraw();
  }
  /* 글을 쓰는 중이면 화면을 새로 그리지 않음 (한글 입력이 끊김) */
  function redraw() { const a = root.activeElement; if (a && /TEXTAREA|INPUT/.test(a.tagName)) status(); else draw(); }
  function enter(room) {
    if (room === S.room) return;
    S.ctrl?.abort();
    Object.assign(S, { room, seen: '', cfg: null, view: 'main', sets: [], at: 0, updated: 0, moved: false, msg: '', err: false, ask: -1, exp: -1, swap: null, put: '', dir: '' });
    const l = LS.get('r:' + room, null); if (l && Array.isArray(l.sets)) take(l);
    icon('');
  }
  function toggle(v) {
    S.open = v == null ? !S.open : v;
    if (S.open && !roomNow()) S.open = false;
    pnl.classList.toggle('on', S.open);
    if (!S.open) return;
    enter(roomNow()); fit(); if (!S.busy) icon(''); S.exp = -1; draw(); toNext();
    loadCfg();
    if (S.sets.length && !S.busy) stale();
  }
  /* 그사이 대화가 진행됐으면: 한 턴짜리 후보는 치우고, 여러 턴은 남은 걸 지금 대화에 맞출 수 있게 */
  async function stale() {
    const room = S.room, seen = S.seen;
    const j = await zeta('/v1/rooms/' + room).catch(() => null), id = j && j.lastMessage && j.lastMessage.id;
    if (!id || room !== S.room || seen !== S.seen || S.busy || id === seen) return;
    S.moved = true;
    if (S.sets.some(x => x.kind !== 'plan')) { S.sets = S.sets.filter(x => x.kind === 'plan'); S.at = Math.max(0, S.sets.length - 1); S.ask = -1; S.swap = null; keep(); }
    if (S.open && S.view === 'main') { redraw(); if (root.activeElement == null) toNext(); }
  }
  let saveT = 0;
  function saveRoom() { S.touch = Date.now(); const room = S.room, cfg = S.cfg; clearTimeout(saveT); saveT = setTimeout(() => mac('/room', { roomId: room, room: cfg }).catch(() => {}), 500); }

  async function work(label, fn) {
    if (S.busy) return;
    const room = S.room, ctrl = S.ctrl = new AbortController();
    S.busy = label; S.t0 = Date.now(); S.msg = ''; S.err = false; icon('⏳'); draw();
    const tick = setInterval(status, 1000);
    try { await fn(room, ctrl.signal); if (room === S.room) icon(S.open ? '' : '✅'); }
    catch (e) { if (room === S.room) { S.err = !/^취소/.test(e.message); S.msg = e.message; icon(S.open || !S.err ? '' : '⚠️'); } }
    finally { clearInterval(tick); S.busy = ''; S.ctrl = null; if (room !== S.room) icon(''); if (S.open) draw(); }
  }
  async function ask(room, signal, more) {
    const want = (S.set && S.set.read) || 100;
    const r = await readRoom(room, want);
    if (signal.aborted) throw new Error('취소했어요.');
    S.busy = '챗지피티가 쓰는 중…'; status();
    const c = S.cfg || {};
    const j = await mac('/write', { ...r.data, length: c.length, format: c.format, turns: c.turns, ...more }, { signal, timeout: 260000 });
    if (signal.aborted || room !== S.room) throw new Error('취소했어요.');
    if (!more.refine) { S.seen = r.last; S.moved = false; }
    return j;
  }
  const add = set => { S.sets.push(set); S.sets = S.sets.slice(-5); S.at = S.sets.length - 1; S.ask = S.exp = -1; S.swap = null; keep(); };
  const go = () => work('대화 읽는 중…', async (room, signal) => {
    const j = await ask(room, signal, { direction: S.dir });
    add({ kind: j.kind === 'plan' ? 'plan' : 'opts', items: j.options });
  });
  /* 이미 넣은 턴은 그대로 두고, 남은 턴만 실제 대화에 맞게 다시 */
  const refit = () => work('대화 읽는 중…', async (room, signal) => {
    const used = items().filter(o => o.used).map(o => ({ ...o })), rest = left().map(o => ({ text: o.text, reply: o.reply }));
    const j = await ask(room, signal, { direction: S.dir, fit: rest });
    add({ kind: 'plan', items: [...used, ...j.options] });
  });
  const fix = (i, how) => work('대화 읽는 중…', async (room, signal) => {
    const set = cur(), o = set.items[i], plan = set.kind === 'plan';
    const around = plan ? { before: set.items.slice(0, i).filter(x => !x.used).map(x => x.text), after: set.items.slice(i + 1).map(x => x.text) } : {};
    const n = (await ask(room, signal, { refine: { text: o.text, how, ...around } })).options[0];
    // 고치기 전 글도 남아 있게 새 묶음으로 추가 (‹ 로 돌아가기)
    add({ kind: set.kind, items: set.items.map((x, k) => (k === i ? { ...x, text: n.text } : { ...x })) });
  });
  async function put(i, how) {
    const o = items()[i], text = o.text;
    if (!how) {
      const p = await toComposer('', 'peek');
      if (p.ok && p.cur.trim() && p.cur !== S.put) { S.swap = { i }; return draw(); }
    }
    const r = await toComposer(text, how || 'set');
    S.swap = null;
    if (r.ok) { S.put = r.cur; S.dir = ''; if (isPlan()) { o.used = true; S.exp = -1; } keep(); S.msg = '입력창에 넣었어요. 고쳐서 보내면 돼요.'; S.err = false; if (pnl.getBoundingClientRect().left < innerWidth / 2 + 240) return toggle(false); } // 창이 채팅 칸을 가리면 닫음
    else { S.err = true; S.msg = '입력창을 못 찾았어요. 새로고침하거나 복사를 써주세요.'; }
    draw();
  }
  async function copy(i, b) {
    const t = items()[i].text;
    try { await navigator.clipboard.writeText(t); } catch (_) { const a = root.querySelector(`.c textarea[data-i="${i}"]`); a.select(); D.execCommand('copy'); }
    b.textContent = '복사됨'; setTimeout(() => { b.textContent = '복사'; }, 1200);
  }
  async function save(b) {
    const v = id => root.getElementById(id).value;
    S.cfg = { ...S.cfg, note: v('note') };
    S.set = { ...S.set, common: v('common'), count: +v('count'), read: +v('read'), model: v('model') };
    clearTimeout(saveT); // 길이·형식 저장이 뒤늦게 나가서 방금 쓴 지시를 덮어쓰지 않게
    b.disabled = true; S.err = false; S.msg = '저장하는 중…'; status();
    try { await Promise.all([mac('/room', { roomId: S.room, room: S.cfg }), mac('/settings', { settings: S.set })]); S.msg = ''; S.view = 'main'; draw(true); }
    catch (e) { b.disabled = false; S.err = true; S.msg = '저장을 못 했어요. ' + e.message; status(); }
  }

  root.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'dir') S.dir = t.value;
    else if (t.dataset.i && items()[+t.dataset.i]) { items()[+t.dataset.i].text = t.value; grow(t); keep(); }
  });
  root.addEventListener('keydown', e => { if (e.target.id === 'how' && e.key === 'Enter' && !e.isComposing && e.target.value.trim()) { e.preventDefault(); fix(S.ask, e.target.value.trim()); } });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const a = b.dataset.a, v = b.dataset.v, i = +b.dataset.i;
    if (a === 'x') toggle(false);
    else if (a === 'go') go();
    else if (a === 'stop') S.ctrl?.abort();
    else if ((a === 'len' || a === 'fmt' || a === 'turns') && S.cfg) { if (a === 'turns') S.cfg.turns = +v; else S.cfg[a === 'len' ? 'length' : 'format'] = v; saveRoom(); draw(); }
    else if (a === 'more') { S.more = !S.more; draw(); }
    else if (a === 'fit') refit();
    else if (a === 'exp') { S.exp = i; draw(); }
    else if (a === 'prev' || a === 'next') { S.at += a === 'next' ? 1 : -1; S.ask = S.exp = -1; S.swap = null; keep(); draw(); }
    else if (a === 'put') put(i);
    else if (a === 'swap') { if (v) put(S.swap.i, v); else { S.swap = null; draw(); } }
    else if (a === 'copy') copy(i, b);
    else if (a === 'ask') { S.ask = S.ask === i ? -1 : i; draw(); root.getElementById('how')?.focus({ preventScroll: true }); }
    else if (a === 'fixq') fix(i, v);
    else if (a === 'fix') { const h = root.getElementById('how').value.trim(); if (h) fix(i, h); else root.getElementById('how').focus(); }
    else if (a === 'reset') root.getElementById('common').value = (S.defaults || {}).common || '';
    else if (a === 'save') save(b);
    else if (a === 'set') {
      S.view = S.view === 'set' ? 'main' : 'set'; draw(true);
      if (S.view === 'set' && (!S.cfg || !S.set)) loadCfg();
      if (S.view === 'set' && !S.models) mac('/models').then(j => {
        S.models = j.models; const m = root.getElementById('model'); if (!m || S.view !== 'set') return;
        const now = m.value; m.innerHTML = '<option value="">기본</option>' + j.models.map(x => `<option value="${esc(x.id)}">${esc(x.name)}${x.isDefault ? ' (지금 기본)' : ''}</option>`).join(''); m.value = now;
      }).catch(() => {});
    }
  });

  function tick() {
    if (!D.body) return;
    if (!host.isConnected) D.body.appendChild(host);
    if (!fab.isConnected) D.body.appendChild(fab);
    const room = roomNow(), show = room ? 'flex' : 'none';
    if (fab.style.display !== show) { fab.style.display = show; place(); }
    if (S.open && room !== S.room) toggle(false);
    if (room && S.room && room !== S.room) enter(room);
  }
  addEventListener('resize', place);
  tidy(); tick(); setInterval(tick, 700);
})();
