// ==UserScript==
// @name         제타 휴대폰 몰래보기
// @namespace    vivianchoiey-phone-peek
// @version      1.15.1
// @description  피스 없이 캐릭터의 휴대폰을 몰래 보기. 방 전체 대화를 읽어 메시지·통화·메모·사진첩·검색 기록을 만들고, 본 내용을 입력창에 넣어 줌 (전송은 직접)
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  if (window.__PHONE_PEEK__) return;
  window.__PHONE_PEEK__ = '1.9.1';
  const D = document, ZETA = /^https:\/\/(www\.)?zeta-ai\.io$/, FRAME = 'https://frame.pingpong.ai';

  /* ---------- 입력창에 넣기 (전송은 안 함) ---------- */
  function putText(text) {
    const a = [...D.querySelectorAll('[data-testid="composer-input-box"] textarea,textarea[testid="chat-message-input"],[data-sentry-component="ChatInput"] textarea')];
    const ta = a.find(t => t.offsetParent !== null) || a[0]; if (!ta) return { ok: false };
    const v = ta.value.trim() ? ta.value.replace(/\s+$/, '') + '\n' + text : text;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, v);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return { ok: ta.value === v };
  }
  if (location.origin === FRAME) {
    addEventListener('message', e => {
      if (!ZETA.test(e.origin) || !e.data || e.data.type !== 'ppk-put') return;
      let r; try { r = putText(String(e.data.text || '')); } catch (_) { r = { ok: false }; }
      e.source.postMessage({ type: 'ppk-put-result', id: e.data.id, ...r }, e.origin);
    });
    let on = false; const tell = t => { on = !!t.trim(); parent.postMessage({ type: 'ppk-typed', text: t.slice(-600) }, 'https://zeta-ai.io'); };
    addEventListener('input', e => { if (e.target && e.target.tagName === 'TEXTAREA') tell(e.target.value); }, true);
    setInterval(() => { if (on && [...document.querySelectorAll('textarea')].every(t => !t.value.trim())) tell(''); }, 1500);
    return;
  }
  /*NET*/
  if (window.top !== window || !ZETA.test(location.origin)) return;
  function toComposer(text) {
    const f = [...D.querySelectorAll('iframe')].filter(x => /frame\.pingpong\.ai/.test(x.src || '') && !/warm\.html/.test(x.src)).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
    if (!f) return Promise.resolve(putText(text));
    const id = 'ppk' + Date.now();
    return new Promise(res => {
      const done = r => { removeEventListener('message', h); clearTimeout(to); res(r); };
      const h = e => { if (e.origin === FRAME && e.data && e.data.type === 'ppk-put-result' && e.data.id === id) done(e.data); };
      const to = setTimeout(() => done({ ok: false }), 2500);
      addEventListener('message', h);
      f.contentWindow.postMessage({ type: 'ppk-put', id, text }, FRAME);
    });
  }
  const roomNow = () => (location.pathname.match(/\/rooms\/([0-9a-f-]{20,})/i) || [])[1] || '';

  /* ---------- 제타 대화 읽기 (읽기만 함) ---------- */
  const API = 'https://api.zeta-ai.io';
  let seenAuth = '', goodAuth = '';
  try {
    const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.setRequestHeader;
    XMLHttpRequest.prototype.open = function (m, u) { this.__ppku = String(u); return XO.apply(this, arguments); };
    XMLHttpRequest.prototype.setRequestHeader = function (k, v) { try { if (/^authorization$/i.test(k) && this.__ppku.startsWith(API)) seenAuth = String(v); } catch (_) {} return XS.apply(this, arguments); };
  } catch (_) {}
  function auths() {
    const out = [goodAuth, seenAuth, window.__ZETA_AUTH__];
    const add = v => (String(v || '').match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g) || []).forEach(t => out.push('Bearer ' + t));
    try { for (let i = 0; i < localStorage.length; i++) add(localStorage.getItem(localStorage.key(i))); } catch (_) {}
    try { add(decodeURIComponent(D.cookie)); } catch (_) {}
    const temp = a => { try { return !!JSON.parse(atob(a.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).ano; } catch (_) { return false; } };
    return [...new Set(out.filter(Boolean))].sort((a, b) => temp(a) - temp(b));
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
  async function readInfo(room) {
    const plot = (await zeta('/v1/rooms/' + room)).plot || {};
    const per = await zeta('/v1/plots/' + plot.id + '/rooms/' + room + '/user-personas/selected').catch(() => null);
    const prof = (plot.chatProfiles || [])[0] || {};
    return {
      me: { name: (per && per.name) || prof.name || '', desc: (per && per.description) || prof.description || '', img: /^https:\/\//.test(prof.imageUrl || '') ? prof.imageUrl : '' },
      chars: (plot.characters || []).map(c => ({ name: c.name || '', desc: c.description || '', img: [c.imageUrl, c.profileImageUrl, plot.imageUrl].find(u => /^https:\/\//.test(u || '')) || '' })).filter(c => c.name),
      story: [plot.shortDescription, plot.longDescription, ...(plot.intros || []).map(x => [x.name, x.description].filter(Boolean).join(': '))].filter(x => x && x.length > 1).join('\n\n'),
      books: (plot.lorebooks || []).map(l => ({ id: l.id, title: l.title || '', items: l.items || [] })),
    };
  }
  /* 방에 붙은 로어북 전부. 하나라도 못 읽으면 몇 개 빠졌는지 알려줌 */
  async function readLore(books) {
    const l = await Promise.all(books.map(async b => { let it = b.items; try { const j = await zeta('/v1/lorebooks/' + b.id); it = (j.lorebook || j).items || it; } catch (_) {} return { b, it: it || [] }; }));
    const rule = i => /금지|차단|출력|내레이터|서술하지|생성하지/.test((i.name || '') + (i.content || ''));
    return { miss: l.filter(x => !x.it.length).length, text: l.filter(x => x.it.length && x.it.filter(rule).length < x.it.length * .6) /* 글쓰기 규칙만 모은 로어북은 폰 내용과 상관없음 */.map(({ b, it }) => `<<${b.title}>>\n` + it.map(i => `# ${i.name || (i.keywords || []).join(', ')}\n${i.content || ''}`).join('\n')).join('\n\n') };
  }
  /* 방 첫 턴부터 끝까지 [{t, s}] */
  async function readTalk(room, me, signal) {
    let all = [], cur = null;
    for (let n = 0; n < 80; n++) {
      if (signal.aborted) throw new DOMException('', 'AbortError');
      const j = await zeta('/v1/rooms/' + room + '/messages?limit=500' + (cur ? '&cursor=' + encodeURIComponent(cur) : '')), page = j.messages || [];
      all = page.concat(all); if (!page.length || !j.nextCursor || j.nextCursor === cur) break; cur = j.nextCursor;
    }
    const seen = new Set();
    return all.filter(m => !seen.has(m.id) && seen.add(m.id)).map(m => ({ t: Date.parse(m.messageTime) || 0, s: (m.contents || []).filter(c => c.type === 'TEXT' && c.text).map(c => (c.position === 'NARRATOR' ? '지문' : c.speakerName || (m.sender && m.sender.type === 'USER' ? me : '상대')) /* 내가 엄마·아빠 대사를 대신 써준 것도 그 사람 말로 */ + ': ' + c.text).join('\n') })).filter(m => m.s).sort((a, b) => a.t - b.t);
  }
  /* ---------- 기억시키기: 이 방 휄소(대화 프로필) 설명 맨 아래에 "━━ 폰 ━━" 칸으로 넣음. 원래 글과 휄소 메모 칸은 그대로 둠 ---------- */
  /* 이 방에서 쓰는 휄소: 플롯에 딸린 이 방 전용 휄소면 그것, 아니면 내 휄소 목록(10개씩 끊겨 옴)에서 찾음 */
  async function personaOf(room) {
    const own = await zeta('/v1/rooms/' + room + '/user-plot-chat-profiles/me').catch(e => { if (/\((400|403|404)\)/.test(e.message)) return null; throw e; }); // 전용 휄소가 없는 방만 다음으로
    if (own && own.selected) return { ...own, path: '/v1/rooms/' + room + '/user-plot-chat-profiles/me', body: { name: own.name, summary: own.summary || '' } };
    const plot = (await zeta('/v1/rooms/' + room)).plot || {}, sel = await zeta('/v1/plots/' + plot.id + '/rooms/' + room + '/user-personas/selected');
    const all = []; let c = ''; for (let i = 0; i < 20; i++) { const l = await zeta('/v1/user-chat-profiles' + (c ? '?cursor=' + encodeURIComponent(c) : '')), n = (l.userChatProfiles || []).filter(p => !all.some(q => q.id === p.id)); all.push(...n); if (!l.nextCursor || !n.length) break; c = l.nextCursor; }
    const ch = ((plot.characters || [])[0] || {}).name || '', put = t => String(t || '').replace(/\{\{char\}\}/gi, ch).replace(/\{\{user\}\}/gi, sel.name).trim(), one = l => (l.length === 1 ? l[0] : null);
    const same = all.filter(p => p.name === sel.name), prof = same.find(p => p.description === sel.description) || same.find(p => put(p.description) === put(sel.description)) || one(same.filter(p => p.profileImageUrl && p.profileImageUrl === sel.profileImageUrl)) || one(same);
    return prof && { ...prof, path: '/v1/user-chat-profiles/' + prof.id, body: { name: prof.name } };
  }
  async function patchPersona(room, make) {
    const prof = await personaOf(room);
    if (!prof) throw new Error('이 방에서 쓰는 휄소를 못 찾았어요.');
    const old = prof.description || '', next = make(old); if (next === old) return { id: prof.id, len: old.length };
    if (roomNow() !== room) throw new Error('방이 바뀌어서 그만뒀어요.'); // 늦게 끝난 앞 방 기억이 지금 방에 들어가지 않게
    if (next.length > 1000) throw new Error(`휄소가 1,000자를 ${next.length - 1000}자 넘어요. 기억시킨 것 중 몇 개를 빼주세요.`);
    const r = await fetch(API + prof.path, { method: 'PATCH', headers: { authorization: goodAuth, accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify({ ...prof.body, description: next }) });
    if (!r.ok) throw new Error('휄소에 저장을 못 했어요. (' + r.status + ')');
    return { id: prof.id, len: next.length };
  }
  /* 기억시킨 것은 방마다 한 칸씩, 코냅샷 방 설정을 넣어두는 곳에 같이 둠 → 어느 기기에서 들어가도 같은 목록 */
  const SBU = 'https://jipedgzecalohcojanvr.supabase.co/storage/v1/object/c2d/', SBH = { apikey: 'sb_publishable_qbBFHHcybnNPVKMNTWU_eA_XuY5-ZDx' };
  async function cloudGet(room) { const r = await fetch(SBU + room + '/phone-mem.json?t=' + Date.now(), { headers: SBH, cache: 'no-store' }); if (r.status === 400 || r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
  async function cloudPut(room, m) { const r = await fetch(SBU + room + '/phone-mem.json', { method: 'POST', headers: { ...SBH, 'x-upsert': 'true', 'content-type': 'application/json', 'cache-control': 'no-cache' }, body: JSON.stringify(m) }); if (!r.ok) throw new Error('HTTP ' + r.status); }
  /* 폰 내용·배경·사진도 같은 곳에 둠 → 어느 기기에서 열어도 같은 폰 */
  async function fget(path, blob) { const r = await fetch(SBU + path + '?t=' + Date.now(), { headers: SBH, cache: 'no-store' }); if (r.status === 400 || r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); return blob ? r.blob() : r.json(); }
  async function fput(path, body, type) { const r = await fetch(SBU + path, { method: 'POST', headers: { ...SBH, 'x-upsert': 'true', 'content-type': type || 'application/json', 'cache-control': 'no-cache' }, body: type ? body : JSON.stringify(body) }); if (!r.ok) throw new Error('HTTP ' + r.status); }
  async function claude(system, text, signal, mod, think, began) { /* text가 [같은 부분, 다른 부분]이면 같은 부분은 한 번만 제값 내고 다시 읽음 */
    let r;
    try {
      r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal, cache: 'no-store', headers: { 'content-type': 'application/json', 'x-api-key': ckey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: mod || HK, ...(think ? { output_config: { effort: mod === HK ? 'medium' : 'low' } } : { thinking: { type: 'disabled' } }), stream: true, max_tokens: think ? 64000 : 20000, system, messages: [{ role: 'user', content: Array.isArray(text) ? [{ type: 'text', text: text[0], cache_control: { type: 'ephemeral' } }, { type: 'text', text: text[1] }] : text }] }) });
    } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('클로드에 연결이 안 돼요. 인터넷을 확인하고 다시 눌러주세요.'); }
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      const m = String((j.error || {}).message || '');
      throw new Error(r.status === 401 ? 'API 키가 맞지 않아요. 설정에서 키를 다시 넣어주세요.'
        : /usage limits/i.test(m) ? '클로드 콘솔에 정해둔 이번 달 사용 한도를 다 썼어요. 콘솔에서 한도를 올리거나 다음 달까지 기다려야 해요.'
        : /credit balance/i.test(m) ? 'API 크레딧이 없어요. 클로드 콘솔의 Billing에서 잔액을 확인해주세요.'
        : r.status === 429 || r.status >= 500 ? '클로드가 지금 바빠요. 조금 뒤에 다시 눌러주세요.' : '클로드가 답을 못 줬어요. (' + r.status + ' ' + m.slice(0, 120) + ')');
    }
    /* 오래 걸려도 안 끊기게 조금씩 받음 */
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', out = '', stop = '', use = {};
    try {
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); const l = buf.split('\n'); buf = l.pop();
        for (const x of l) {
          if (!x.startsWith('data:')) continue; const e = JSON.parse(x.slice(5));
          if (e.type === 'message_start') { use = { ...e.message.usage }; if (began) began(); } else if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') out += e.delta.text;
          else if (e.type === 'message_delta') { stop = e.delta.stop_reason; Object.assign(use, e.usage); } else if (e.type === 'error') throw new Error('클로드가 지금 바빠요. 조금 뒤에 다시 눌러주세요.');
        }
      }
    } catch (e) { if (e.name === 'AbortError' || /클로드/.test(e.message)) throw e; throw new Error('받다가 연결이 끊겼어요. 다시 눌러주세요.'); }
    if (!stop) throw new Error('받다가 연결이 끊겼어요. 다시 눌러주세요.');
    if (stop === 'refusal') throw new Error('클로드가 이 장면으로는 안 쓰겠다고 했어요. 대화가 좀 지나간 뒤에 다시 해주세요.');
    return { text: out, use };
  }
  /* ---------- 실사 사진 뽑기 (코냅샷이 쓰는 맥 서버. API 돈 안 듦) ---------- */
  const ua = navigator.userAgent || '';
  const isMac = /Mac/.test(navigator.platform || ua) && !/iPhone|iPad|iPod/.test(ua) && navigator.maxTouchPoints < 2;
  const pserver = () => { let v = ''; try { v = JSON.parse(localStorage.getItem('naisnap:server') || '""') || ''; } catch (_) {} return String(v).trim().replace(/\/+$/, '') || (isMac ? 'http://127.0.0.1:5198' : 'https://node.tail6a1536.ts.net/chat2img-codex'); };
  /* 코냅샷에 방마다 넣어둔 참고 사진 (Chat2Img 참조사진 동기화와 같은 곳에서 읽기만) */
  async function refOf(room, slot, file) {
    const k = 'sb_publishable_qbBFHHcybnNPVKMNTWU_eA_XuY5-ZDx';
    const f = await fetch('https://jipedgzecalohcojanvr.supabase.co/storage/v1/object/c2d/' + room + '/' + (file || slot) + '.jpg?t=' + Date.now(), { headers: { apikey: k } }).catch(() => null);
    if (!f || !f.ok) return null;
    const b = await f.blob(); if (!/^image\//.test(b.type)) return null;
    return new Promise(res => { const fr = new FileReader(); fr.onload = () => res({ slot, dataUrl: fr.result }); fr.onerror = () => res(null); fr.readAsDataURL(b); });
  }
  /* 직접 넣은 사진 → 코냅샷이 쓰는 프로필 사진(auto-) → 제타 프로필 주소 */
  async function shoot(room, prompt, slots, img, signal, size, kona) {
    const refs = (await Promise.all(slots.map(async s => (s === 'char' && img.other ? null : await refOf(room, s, 'photo-' + s) /* 따로 골라 둔 실사 얼굴 */ || await refOf(room, s) || await refOf(room, s, 'auto-' + s)) || (img[s] ? { slot: s, url: img[s] } : null)))).filter(Boolean);
    const base = pserver(); let j, r;
    try {
      r = await fetch(base + '/generate', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(kona || { c2iFix: true /* 코냅샷의 옷·인물 규칙이 끼어들지 않게 */, characterName: '', personaName: '', mode: 'scene', soloTarget: 'char' }), prompt, roomId: 'ffffffff' + room.slice(8), sizeHint: size || 'square', qualityHint: 'medium', refs }) });
      j = await r.json().catch(() => ({}));
    } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('맥에 연결이 안 돼요. 맥이 켜져 있고 코냅샷 서버가 돌아가는지 봐주세요.'); }
    if (!r.ok || !j.ok) throw new Error('사진을 못 뽑았어요. ' + String(j.error || 'HTTP ' + r.status).slice(0, 120));
    const u = /^https?:/.test(j.imageUrl) ? j.imageUrl : base + '/' + String(j.imageUrl).replace(/^\//, '');
    return (await fetch(u, { signal })).blob();
  }
  /*END*/

  /* ---------- 저장 (이 기기에만) ---------- */
  const raw = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const LS = { get: (k, d) => raw('ppk:' + k, d), set(k, v) { try { localStorage.setItem('ppk:' + k, JSON.stringify(v)); return true; } catch (_) { return false; } } };
  const ckey = () => String(LS.get('ckey', '') || raw('nxt:ckey', '') || '').trim(); // "다음 턴"에 넣어둔 키를 그대로 씀
  const MODELS = [['claude-haiku-5-5', '하이쿠', .1, .5], ['claude-sonnet-5-6', '소넷', 2, 10], ['claude-opus-5-6', '오푸스', 4, 20]], HK = MODELS[0][0], SN = MODELS[1][0], OP = MODELS[2][0];
  const MODES = [[OP, '전부 오푸스 (제일 똑똑함)'], ['opus', '대화는 오푸스, 나머지는 하이쿠'], ['mix', '대화는 소넷, 나머지는 하이쿠'], [HK, '전부 하이쿠 (싸지만 말이 자주 엉킴)'], [SN, '전부 소넷']];
  const mode = () => { const m = LS.get('mode', ''); return MODES.some(x => x[0] === m) ? m : Date.now() < Date.parse('2027-01-02T13:41:00+09:00') ? OP : 'opus'; }; /* 12월 크레딧이 사라질 때까지는 전부 오푸스가 기본 */
  const chatBy = () => (mode() === HK ? HK : mode() === OP || mode() === 'opus' ? OP : SN), restBy = () => (mode() === SN || mode() === OP ? mode() : HK), planBy = () => (mode() === OP ? OP : HK);
  const price = (r, id) => { const m = MODELS.find(x => x[0] === id), u = r.use; return (((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 1.25 + (u.cache_read_input_tokens || 0) * .1) * m[2] + (u.output_tokens || 0) * m[3]) / 1e6; };
  const saved = room => { const v = LS.get('r:' + room, null); return Array.isArray(v) ? v : []; };
  function keep(room, list) {
    try {
      const old = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('ppk:r:') && k !== 'ppk:r:' + room) old.push([k, (raw(k, [])[0] || {}).t || 0]); }
      old.sort((a, b) => b[1] - a[1]).slice(79).forEach(x => { localStorage.removeItem(x[0]); localStorage.removeItem(x[0].replace(':r:', ':m:')); });
    } catch (_) {}
    if (LS.set('r:' + room, list)) return true;
    /* 공간이 모자라면 인물마다 제일 최근 폰만 남김. 최근 폰에 예전 내용이 다 쌓여 있어서 내용은 안 없어짐 */
    const last = l => l.filter((x, i) => l.findIndex(y => y.who === x.who) === i);
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('ppk:r:') && k !== 'ppk:r:' + room) { const l = raw(k, []); if (Array.isArray(l) && l.length > 1) localStorage.setItem(k, JSON.stringify(last(l))); } } catch (_) {}
    return LS.set('r:' + room, last(list));
  }

  const arr = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);

  /* ---------- 폰 속 내용 만들기 ---------- */
  const MORE = `more는 그 항목을 눌러 들어가면 보이는 안쪽 내용이야. 빠짐없이 쓰고, 목록에 이미 보이는 말을 되풀이하지 마. 줄은 \\n으로 나눠.
- call: 통화 녹음을 글로 옮긴 4~6줄. 줄마다 "이름: 말" 형식. 부재중이면 상대가 남긴 음성 메시지 1~2줄. old면 만나서 나눈 말
- cal: 시각, 장소, 준비할 것, 혼자 적어 둔 메모 3~4줄
- pay: 영수증 품목 2~4줄. 줄마다 "품목 금액" 형식이고 다 더하면 won과 같게. 문장으로 쓰지 마. 예: "튤립 12송이 36,000원\\n포장 2,000원"
- video: 영상에서 하는 이야기 3문장, 마지막 줄은 "댓글: 폰 주인이 쓴 댓글"이나 "지운 댓글: 쓰다 지운 말"
- music: 언제 어디서 왜 들었는지 2~3줄. 가사는 쓰지 마
- food: 주문한 것 하나씩 "품목 금액" 형식으로 1~3줄, 마지막 줄은 "리뷰: 폰 주인이 남긴 리뷰"
- map: 도착한 시각과 머문 시간, 그곳에 저장해 둔 메모 2~3줄
- fav: 그 페이지에 실제로 적혀 있는 글 4~5문장
- special의 items: 그 기록을 열었을 때 나오는 내용 전체 4~7줄. 일지면 일지 글, 도면이나 그림이면 옆에 적은 말, 게임이면 기록과 채팅처럼 그 앱에 맞게
- health: 하루 흐름과 그때 무엇을 하고 있었는지 2~3줄`;
  const SYS = `너는 롤플레이 캐릭터의 휴대폰 속을 만드는 작가야. 주어진 설정, 로어북, 대화를 모두 읽고, 그 캐릭터가 실제로 쓰는 폰을 몰래 열어본 것처럼 써.

- [정리한 자료]의 [사실]과 [틀리기 쉬운 것]에 어긋나면 안 돼. [엮을 거리]를 되도록 다 쓰고, 모자라면 로어북과 대화에서 더 찾아. 로어북의 글쓰기 규칙("제3자 차단" 같은 것)은 폰 내용과 상관없으니 무시해.
- 누구 폰에나 있을 말("밥 먹었어?", "사랑해", "조심히 와")로 채우지 마. 항목마다 이 사람 이야기에서만 나올 수 있는 물건, 장소, 이름, 숫자, 버릇이 하나는 들어가야 해.
- 같은 소재를 두 앱 넘게 되풀이하지 마. 대화에 나온 대사를 그대로 옮기지 말고, 그 장면 바깥에서 혼자 한 행동을 써.
- photo는 [정리한 자료]의 [사진첩] 목록에서 골라 쓰고, 기록 사진을 2장 넘게 넣어. 앱끼리 말이 맞아야 해: 일지, 메모, 메시지에 사진을 찍었다고 했으면 사진첩에 그 사진이 있어야 해.
- 몸 상태 기록 사진은 담담한 의료 기록으로 써. 그 부위만 가까이 찍고 나머지는 옷이나 담요에 가려져 있게, 상처는 드레싱을 붙인 모습이나 거의 아문 분홍빛 피부 정도로. 옆에 둔 자, 날짜 적은 메모지 같은 것도. 이런 사진은 hide를 true로 해서 가려진 앨범에 둬도 좋아.
- [몸 관리]가 "없음"이 아니면 그 일을 폰에 실제 이름으로 남겨. "그거", "선생님 오시는 날", "두 시간쯤 걸림"처럼 돌려 말하고 끝내지 말고 배변 관리, 관장, 좌약, 도뇨처럼 본인이 쓰는 말로. 캘린더, 알람, 메모, 검색, 결제, 도와주는 사람과의 문자 가운데 맡은 앱마다 1개씩, 앱마다 다른 이야기로(이 소재는 두 앱을 넘겨도 돼). 여행이 잡혀 있으면 요일 옮기기, 숙소 욕실, 챙길 개수, 도와줄 사람, 상대에게 말할지 말지 같은 고민까지. 말투는 늘 하는 일을 적는 담담한 말투로, 우습거나 불쌍하게 쓰지 마. 들키기 싫어하는 사람이면 숨긴 메모, 지운 검색, 이름 바꾼 일정처럼 숨긴 흔적으로 남기되 열어 보면 무슨 일인지 분명해야 해.
- photo의 cap은 물건이나 사람이 통째로 보이는 장면으로 써. 손만, 손잡이만, 모서리만 찍힌 사진이나 초점 나간 사진은 쓰지 마.
- 다 쓴 다음 항목마다 다시 따져봐: 이 사람이 정말 이걸 검색하고, 사고, 적을까? 앞뒤가 안 맞거나 왜 있는지 모를 항목은 바꿔. 두 사람이 같은 집, 같은 방에 있는 시각에는 서로 문자하지 않아. 상대와의 메시지는 떨어져 있던 날들의 것으로, 날짜가 며칠에 걸치게 써.
- [최근 대화]는 거의 다 얼굴을 보고 한 말이야. 문자로 주고받았다고 적힌 것만 빼고 메시지방에 옮기지 마. 메시지방에는 상대가 출근이나 외출로 떨어져 있던 때 새로 주고받았을 문자를 지어 써.
- 줄마다 누가 하는 말인지 [누가 한 말·한 일]에서 확인하고 써. 엄마가 만든 음식을 폰 주인이 만든 것처럼, 상대가 한 말을 형이 한 것처럼 바꾸면 안 돼. 폰 주인만 쓰는 애칭을 가족이나 친구가 쓰면 안 돼. 가족은 이름으로 불러. 다 쓰고 나서 방마다 한 줄씩 다시 읽고, 실제 사람이 보낼 말이 아니거나 앞말과 안 이어지는 줄은 고쳐.
- 메시지는 서로 받아치게 써. 답은 바로 앞의 말에 대한 답이어야 해. 가족과 친구는 저마다 말투와 볼일이 다르고, 그 사람과 있었던 일을 알고 말해.
- 최근 대화에서 실제로 있었던 일이 여러 앱에 흔적으로 남아 있어야 해. 대화에 없던 큰 사건(바람, 사고, 병, 임신, 과거사)은 지어내지 마. 빈 곳은 소소한 일상으로 채워.
- 캐릭터가 겉으로 말하지 않은 속마음이 드러나야 재미있어. 설명하지 말고 검색어, 지운 문장, 저장한 이름, 결제 내역 같은 물건으로 보여줘.
- 말투와 맞춤법은 그 캐릭터답게. 무뚝뚝하면 짧게, 나이와 직업에 맞게. 진짜 사람 폰처럼 심심한 것도 섞어.
- 상대(사용자 캐릭터)와의 메시지방을 첫 번째로 넣고, name에는 캐릭터가 폰에 저장해 둔 이름을 써. draft에는 썼다가 못 보낸 말을 넣어. 이미 대화에 나온 문자는 어긋나지 않게 해.
- 최근 일만 쓰지 말고, 예전 일도 오래된 메모, 사진, 지난 결제, 기념일 일정으로 섞어. 최근 60, 예전 40 정도로.
- 다른 연락처는 설정이나 대화에 나온 인물을 먼저 쓰고, 모자라면 직업에 맞는 사람으로 채워.
- 한 사람이 다 알고 있는 것처럼 쓰지 마. 캐릭터가 모르는 사실은 폰에도 없어.
- [상대가 몰래 건드린 것]이 있으면, 폰 주인이 그걸 알아챘거나 이상하게 여긴 흔적을 새 메모나 검색, 단톡에 1~2개 남겨.
- 성적인 내용은 쓰지 마.
- now에는 지금 이야기 속 날짜와 시각을 써. 대화에 날짜가 없으면 계절과 흐름을 보고 정해. 모든 time은 이야기 속 날짜로 "12월 24일 오후 5:30"처럼 날짜와 시각을 다 써. now보다 뒤일 수 없어. 여러 개를 똑같은 시각에 몰지 말고, 실제로 그 일이 있었을 시각으로 서로 다르게 써. 숫자는 아라비아 숫자로.
- 대화에서 나온 흔적이 절반, 직업과 생활에서 나올 법한 것(업무 메모, 택배와 배달 문자, 장보기, 가게 예약)이 절반이 되게 섞어.
- [지난번에 본 폰]이 있으면 그 뒤에 새로 생긴 것만 써(사진첩에 빠진 사진만 지난 날짜로 채워도 됨). 이미 있는 것은 다시 쓰지 마. 화면에는 새것이 예전 것 위에 쌓여. 한 사람과의 메시지방은 하나뿐이고, 같은 사람들이 모인 단톡방도 하나뿐이야. 이미 방이 있는 사람이면 저장 이름을 바꾸거나 방을 새로 만들지 말고, name과 p를 똑같이 쓰고 늘어난 말만 써.
- 시대나 세계관에 휴대폰이 없으면 old를 true로 하고, 그 시대 물건으로 바꿔 써: msg는 주고받은 편지, call은 만난 사람, memo는 수첩, photo는 간직한 그림이나 물건, search는 남몰래 알아본 것, cal은 약속, pay는 장부, video는 요즘 읽은 책이나 본 공연. 말투와 돈 단위도 그 시대에 맞게.

JSON 하나만 답해. 코드블록이나 설명은 쓰지 마. 형식:
{"old":false,"now":"12월 25일 수요일 오전 10:20","battery":63,
"lock":[{"app":"메시지","text":"알림 한 줄","time":"12월 25일 오전 10:18"}],
"msg":[{"name":"저장한 이름","p":"그 사람 본명이나 관계. 예: 최지오, 최카야의 엄마","unread":0,"lines":[{"who":"그 말을 보낸 사람 이름","t":"말","time":"12월 24일 오후 9:10"}],"draft":""}],
"call":[{"name":"","p":"","dir":"in|out|miss","time":"","len":"3분","more":""}],
"memo":[{"title":"","time":"","body":"","cut":"줄 그어 지운 문장"}],
"photo":[{"cap":"사진에 찍힌 것을 눈에 보이게 한두 문장","place":"","time":"","hide":false,"who":"me|you|both|none","c":["#","#","#"]}],
"search":[{"q":"","time":"","del":false,"read":"눌러서 읽은 글 제목","body":"그 글 내용 4~5문장"}],
"fav":[{"name":"즐겨찾기 사이트 이름(지어내기)","note":"거기서 마지막으로 본 것","more":""}],
"cal":[{"day":"12월 30일","title":"","note":"","more":""}],
"pay":[{"name":"","won":"12,000원","time":"","note":"","more":"달걀 1판 8,000원\\n우유 4,000원"}],
"video":[{"title":"","ch":"","time":"","more":""}],
"mail":[{"from":"","title":"","time":"","body":"4~6문장","unread":true}],"mailCount":12,
"talk":[{"name":"단톡방 이름","unread":3,"lines":[{"who":"이름","t":"","time":""}]}],
"ai":[{"title":"","time":"","lines":[{"me":true,"t":""}]}],
"music":[{"title":"","by":"","note":"37번 들음","more":""}],
"food":[{"shop":"","menu":"","won":"","time":"","note":"배달 요청이나 배달지","more":"냉면 11,000원\\n만두 5,000원\\n리뷰: 면이 불어서 왔는데 그냥 먹음"}],
"map":[{"place":"","time":"","note":"","more":""}],
"alarm":[{"time":"오전 6:30","label":"","on":true}],
"weather":{"city":"","temp":"-6°","sky":"눈","hi":"-1°","lo":"-9°","note":"한 문장"},
"health":{"steps":"8,214걸음","sleep":"4시간 10분","heart":"언제 어디서 몇 회였는지","more":{"steps":"","sleep":"","heart":""}},
"screen":[{"app":"메시지","min":"2시간 14분"}],
"conf":{"carrier":"통신사(지어내기)","wifi":["지금 연결된 와이파이 이름","전에 연결했던 이름"],"bt":[{"name":"기기 이름","note":"연결됨"}],"focus":{"on":false,"name":"방해금지","allow":["전화가 울리게 허용한 사람"],"note":"언제 켜지는지"},"noti":[{"app":"앱이나 사람","note":"알림 끔"}],"loc":[{"app":"","note":"항상 허용"}],"pass":[{"site":"","hint":"비밀번호를 무엇으로 지었는지 힌트만"}],"store":{"used":"214GB","total":"256GB","top":[{"app":"사진","size":"121GB"}]}},
"special":[{"name":"앱 이름 6자 이내","icon":"work|draw|book|gym|game|car|plane|shop|med|art|pet|star|lock 중 하나","badge":0,"items":[{"title":"","sub":"","right":"","more":""}]}],
"home":["많이 쓰는 앱부터"],"widgets":["memo","wea"]}
special은 이 사람의 직업, 취미, 성격에서 나온 이 사람만의 앱 3개(각각 items 4~5). 진짜 회사나 앱 이름은 쓰지 말고 지어내.
home은 photo, memo, cal, pay, mail, music, food, map, ai, video, alarm, hea, wea, cam 을 이 사람이 자주 쓰는 순서로. widgets는 memo, cal, wea, music, hea 중 이 사람다운 2개. mailCount는 안 읽은 메일 수로, 꼼꼼하면 0, 쌓아두는 성격이면 수백.
ai는 남에게 못 하는 말을 AI 상담 앱에 털어놓은 대화. 아닌 척 돌려 묻고, 정곡을 찔리면 발끈하는 식으로. talk의 who가 폰 주인이면 이름 그대로 써.
photo의 who는 사진에 얼굴이나 몸이 보이는 사람(me 폰 주인, you 상대, both 둘 다, none 없음). 유리나 거울에 비친 것도 들어감. 절반쯤은 none으로. cap에는 '본인' 대신 이름을 써. photo의 c는 그 사진의 주된 색 3개를 ["#8a6f55","#d9c7ae","#2c211c"]처럼.
${MORE}
old가 true면 mail부터 screen까지는 비우고 special도 그 시대 물건으로.
msg의 who는 폰 주인이 보낸 줄이면 폰 주인 이름, 아니면 상대 이름. ai의 me는 폰 주인이 쓴 말이면 true. hide는 가려진 앨범에 넣은 사진, del은 지운 검색 기록.
개수: lock 3, msg 4개 방(첫 방 6~9줄, 나머지 3~5줄), call 5, memo 4, photo 8(hide 2~3), search 8(del 2), cal 4, pay 5, video 4, mail 4, talk 2개 방(각 5줄), ai 2(각 4~6줄), music 4, food 3, map 4, alarm 3, screen 5, fav 8, conf는 wifi 4, bt 3, allow 1~3, noti 4, loc 3, pass 3, top 4.`;
  /* 긴 방: 지난 이야기는 하이쿠가 한 번만 정리해서 저장해 두고, 다음부터는 새로 생긴 턴만 읽음 */
  const MEMO = `롤플레이 대화의 지난 부분을 읽고, 나중에 이 캐릭터의 휴대폰 속(문자, 메모, 사진, 일정, 결제)을 만들 때 쓸 기록을 한국어로 남겨. 일어난 순서대로 짧은 줄로 쓰고 모두 합쳐 5000자 안으로.
꼭 남길 것: 있었던 일과 날짜, 간 곳, 약속과 기념일, 주고받은 선물과 문자, 다툼과 화해, 서로 부르는 이름, 좋아하고 싫어하는 것, 새로 나온 인물과 관계, 기억에 남을 대사 그대로 몇 개, 아직 안 풀린 일.
대화에 없는 것은 쓰지 마. 기록만 답해.`;
  async function story(room, me, ac) {
    const add = r => { const m = MODELS[0]; cost += ((r.use.input_tokens || 0) * m[2] + (r.use.output_tokens || 0) * m[3]) / 1e6; return r.text.trim(); };
    let cost = 0, m = LS.get('m:' + room, null) || { t: 0, notes: [] };
    const all = await readTalk(room, me, ac.signal), len = a => a.reduce((n, x) => n + x.s.length + 1, 0);
    let fresh = all.filter(x => x.t > m.t);
    if (len(fresh) > 90000) {
      let k = fresh.length, n = 0; while (k > 0 && n < 40000) n += fresh[--k].s.length;
      const old = fresh.slice(0, k), parts = []; let p = [], z = 0;
      for (const x of old) { if (z && z + x.s.length > 70000) { parts.push(p); p = []; z = 0; } p.push(x); z += x.s.length; }
      if (p.length) parts.push(p);
      for (let i = 0; i < parts.length; i++) {
        S.step = `지난 이야기 읽는 중 ${i + 1}/${parts.length}`; if (S.busy === ac) draw();
        const note = add(await claude(MEMO, parts[i].map(x => x.s).join('\n'), ac.signal, MODELS[0][0]));
        m = { t: parts[i][parts[i].length - 1].t, notes: [...m.notes, note] };
        if (m.notes.join('').length > 40000) m.notes = [add(await claude(MEMO.replace('5000자', '12000자').replace('대화의 지난 부분을', '기록 여러 개를'), m.notes.join('\n\n'), ac.signal, MODELS[0][0]))];
        LS.set('m:' + room, m);
      }
      fresh = fresh.slice(k);
    }
    S.step = '';
    return { notes: m.notes.join('\n\n'), talk: fresh.map(x => x.s).join('\n'), cost };
  }
  const PLAN = `너는 롤플레이 캐릭터의 휴대폰 속을 만들기 전에 자료를 정리하는 사람이야. 설정, 로어북, 대화를 처음부터 끝까지 읽고 아래 여덟 칸을 한국어 짧은 줄로 써. 자료에 적힌 것만 쓰고, 짐작이나 해석은 쓰지 마. [몸 관리] 칸만 예외야.
로어북에는 이야기 설정과 글쓰기 규칙("~하지 마", "제3자 차단", "출력 범위")이 섞여 있어. 글쓰기 규칙은 버리고 이야기 설정만 써. 폰에는 가족, 친구, 직장 사람이 나와도 돼.
[사실] 폰 주인과 상대의 나이, 일, 사는 곳, 몸 상태와 그래서 할 수 있는 일과 없는 일, 습관, 좋아하고 싫어하는 것, 둘의 지난 일을 날짜 순으로. 주변 인물은 한 명씩 이름, 관계, 있었던 일. 40~60줄
[지금] 첫 줄은 폰 화면에 뜰 지금 날짜와 시각을 "12월 25일 수요일 오전 10:20" 모양으로 딱 하나만. 그다음 대화 맨 끝의 날짜와 시각, 있는 곳, 두 사람이 하던 일, 기분, 아직 안 풀린 일. 5줄
[말투] 폰 주인이 실제로 한 대사를 그대로 8개, 상대를 부르는 말 전부, 가족과 친구에게 쓰는 말투
[누가 한 말·한 일] 인물마다 따로 묶어. 대사는 줄 맨 앞 이름을 보고, 행동은 지문의 주어를 보고 주인을 정해. 헷갈리면 빼.
- 카야의 엄마: 말 "밥은 먹었니"(수현에게) / 동그랑땡을 부쳐서 싸 줌 / 갈비찜 조리법 쪽지를 써 줌
이런 모양으로 폰 주인, 상대, 가족, 친구, 직장 사람마다 5~12개. 준 사람과 받은 사람, 만든 사람과 먹은 사람, 약속한 사람을 꼭 적어. 가족이면 누구의 부모이고 형제인지도
[엮을 거리] 자료에 나온 구체적인 일 하나와, 그 일이 폰에 남을 모양 하나를 짝지어 35줄. 예: "떡볶이집에서 다시 만난 날 -> 그날 결제 11,000원, 영수증 사진을 가려진 앨범에". 오래된 일과 최근 일을 고르게. 앱도 고르게(메시지, 통화, 메모, 사진, 검색, 일정, 결제, 영상, 메일, 단톡, AI 상담, 음악, 배달, 지도, 알람, 건강, 직업 앱)
[몸 관리] 폰 주인에게 마비, 장애, 만성 질환이 있을 때만 쓰고, 아니면 "없음". 그 몸으로 살면 날마다, 주마다 실제로 하는 일을 8~12줄. 자료에 나온 것(누가 돕는지, 무슨 요일, 얼마나 걸리는지)을 먼저 쓰고, 자료가 말을 아낀 부분은 그 몸 상태의 실제 의학 상식으로 채워. 예: 가슴 아래가 마비면 배변 관리를 정해진 요일 같은 시간에 좌약이나 미니 관장제로 하고 30분~2시간 걸림, 정해진 시간마다 자가도뇨, 자세 바꾸기, 피부 확인. 가까운 여행이나 외박, 큰 일정이 있으면 그때 이걸 어떻게 할지도 3줄: 출발 날과 겹치지 않게 요일 옮기기, 거기서는 누가 도울지, 숙소 변기와 의자, 챙길 물건과 개수, 실수했을 때
[사진첩] 이 사람 사진첩에 꼭 있을 사진 10장을 한 줄씩. 언제, 무엇을, 왜 찍었는지. 연인 사진과 풍경만 적지 마. 이 사람의 몸 상태, 일, 습관 때문에 찍는 기록 사진을 3장 넘게 넣어. 상처나 피부를 살피는 사람이면 상태를 비교하거나 의료진에게 보내려고 날짜마다 찍은 사진, 약이나 처방전, 운동 자세, 작업 과정, 영수증, 치수, 주차 자리처럼. [지난번에 본 폰]이나 다른 앱에 사진을 찍었다고 적혀 있으면 그 사진도 넣어. 폰의 다른 앱에서 사진 이야기를 할 때는 이 목록에 있는 사진만 말해.
[틀리기 쉬운 것] 폰 주인의 몸 상태, 직업, 관계, 시간 순서 때문에 폰에 있으면 안 되는 것. 8줄`;
  /* 설정·로어북·대화를 다 읽고 사실부터 정리함. 폰 만들 때와 안쪽 내용 채울 때 같이 씀 */
  async function study(room, c, ac, old) {
    const say = t => { S.step = t; if (S.busy === ac) draw(); }, i = S.info, me = i.me, bk = i.books || [];
    say(bk.length ? `설정이랑 로어북 ${bk.length}개 읽는 중` : '설정 읽는 중');
    const lore = await readLore(bk); say('대화 처음부터 읽는 중');
    const st = await story(room, me.name || '나', ac), src = `[폰 주인]\n${c.name}\n${c.desc}\n\n[상대 = 사용자 캐릭터]\n${me.name}\n${me.desc}`
      + i.chars.filter(x => x.name !== c.name).map(x => `\n\n[같이 나오는 인물]\n${x.name}\n${x.desc}`).join('')
      + (i.story ? `\n\n[이야기 배경]\n${i.story}` : '') + (lore.text ? `\n\n[로어북]\n${lore.text.slice(0, 80000)}` : '')
      + (st.notes ? `\n\n[처음부터 지금까지 있었던 일]\n${st.notes}` : ''), talk = n => `\n\n[최근 대화 — 아래로 갈수록 최근. 줄 맨 앞 이름이 그 말을 한 사람이고, '지문'은 행동 설명이라 문장 속 주어가 그 행동을 한 사람]\n${st.talk.slice(-n)}`;
    say('읽은 걸 정리하는 중');
    const r = await claude(PLAN, src + talk(1e6) + (old ? `\n\n[지난번에 본 폰]\n${JSON.stringify(brief(old.d)).slice(0, 60000)}` : ''), ac.signal, planBy(), planBy() !== HK);
    say('폰 속 채우는 중');
    return { src: src + talk(30000) + `\n\n[정리한 자료]\n${r.text.trim()}`, plan: r.text.trim(), miss: lore.miss, cost: st.cost + price(r, planBy()) };
  }
  const MB = /\n*━━ 폰 ━━\n[\s\S]*?(?=\n\n━━ 메모 ━━|$)/;
  function putBlock(desc, block) {
    const base = desc.replace(MB, ''); if (!block) return base;
    const i = base.indexOf('━━ 메모 ━━'), a = (i < 0 ? base : base.slice(0, i)).replace(/\s+$/, ''), b = i < 0 ? '' : '\n\n' + base.slice(i);
    return (a ? a + '\n\n' : '') + '━━ 폰 ━━\n' + block + b;
  }
  const okm = v => v && Array.isArray(v.l), mem = room => { const v = LS.get('mem:' + room, null); return okm(v) ? v : { l: [], c: '', me: '', known: false, t: 0 }; };
  /* 직접 기억시킨 것(m.l)은 늘 넣고, 남는 자리에 지금 대화와 이어지는 폰 내용(RANK)을 알아서 채움 */
  const RANK = new Map(), autoOn = () => LS.get('auto', true) !== false;
  function memText(m, room, left) {
    const tops = autoOn() ? topsOf(room) : [], c = m.c || tops.map(x => x.who).join(', '), me = m.me || (S.room === room && S.info && S.info.me.name) || '상대', pool = autoOn() ? RANK.get(room) || [] : [];
    if (!m.l.length && !pool.length) return '';
    const head = `[${c}의 폰에 있는 것이자 실제 생활. ${josa(c, '은', '는')} 다 아는 일이라, 관련된 얘기가 나오면 자연스럽게 말이나 행동에 드러낸다. 상관없을 때 억지로 꺼내거나 줄줄 읊지 않는다. ${josa(me, '이', '가')} 폰을 본 것${m.known ? '도 안다' : '만 아직 모른다'}]`;
    const l = m.l.map(x => '- ' + x); let n = head.length + l.join('\n').length + 1; m.auto = [];
    for (const x of pool) { if (m.auto.length > 9) break; if (n + x.length + 3 > left) continue; l.push('- ' + x); m.auto.push(x); n += x.length + 3; }
    return l.length ? head + '\n' + l.join('\n') : '';
  }
  const withMem = (d, m, room) => putBlock(d, memText(m, room, 988 - d.replace(MB, '').length - 9));
  const topsOf = room => { const seen = new Set(); return saved(room).filter(x => !seen.has(x.who) && seen.add(x.who)); };
  const one1 = (t, n) => { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; };
  /* 폰 속 모든 앱을 한 줄짜리 사실로 */
  function facts(d, now) {
    const out = [], day = t => { const x = String(t || '').match(/(\d+)월\s*(\d+)일/); return x ? `${x[1]}/${x[2]} ` : ''; };
    const put = (app, say, all, t, w) => { if (say) out.push({ app, say: one1(say, 105), all: all.filter(Boolean).join(' ').toLowerCase(), t: past(t, now), w: w || 1 }); };
    for (const x of arr(d.memo)) put('memo', `${/^🔒/.test(x.title) ? '숨긴 ' : ''}메모 "${one1(String(x.title).replace(/^🔒\s*/, ''), 24)}": ${one1(x.body, 62)}`, [x.title, x.body, x.cut], x.time, 1.1);
    for (const x of arr(d.cal)) put('cal', `일정 ${String(x.day || '').replace('월 ', '/').replace('일', '')} ${one1(x.title, 24)}${x.more || x.note ? ': ' + one1(x.more ? lines0(x.more).slice(0, 2).join(', ') : x.note, 56) : ''}`, [x.day, x.title, x.note, x.more], x.day, 1.25);
    for (const k of ['msg', 'talk']) for (const m of arr(d[k])) { const l = arr(m.lines).slice(-60); for (let i = l.length - 1; i > 0; i -= 2) { const a = l[i - 1], b = l[i], w = y => y.me ? '나' : one1(y.who || m.name, 10); put(k, `${day(b.time)}${one1(m.name, 14)} 문자: ${w(a)} "${one1(a.t, 34)}" ${w(b)} "${one1(b.t, 34)}"`, [m.name, m.p, a.t, b.t], b.time); } if (m.draft) put(k, `${one1(m.name, 14)}에게 쓰다 만 문자 "${one1(m.draft, 60)}"`, [m.name, m.draft], now, 1.1); }
    for (const x of arr(d.call)) put('call', `${day(x.time)}${one1(x.name, 14)} 통화: ${one1(x.more || x.len, 72)}`, [x.name, x.p, x.more], x.time);
    for (const x of arr(d.photo)) if (!x.del) put('photo', `${x.hide ? '숨긴 ' : ''}사진: ${one1(x.cap, 80)}`, [x.cap, x.place], x.time);
    for (const x of arr(d.search)) put('search', `${x.del ? '지운 ' : ''}검색 "${one1(x.q, 60)}"`, [x.q, x.read, x.body], x.time);
    for (const x of arr(d.pay)) put('pay', `${day(x.time)}결제 ${one1(x.name, 26)} ${x.won || ''}${x.note ? ': ' + one1(x.note, 44) : ''}`, [x.name, x.note, x.more], x.time);
    for (const x of arr(d.food)) put('food', `${day(x.time)}주문 ${one1(x.menu || x.shop, 34)}${x.note ? ': ' + one1(x.note, 44) : ''}`, [x.shop, x.menu, x.note, x.more], x.time);
    for (const x of arr(d.map)) put('map', `${day(x.time)}간 곳 ${one1(x.place, 24)}: ${one1(x.note || x.more, 60)}`, [x.place, x.note, x.more], x.time);
    for (const x of arr(d.mail)) put('mail', `${day(x.time)}메일 ${one1(x.from, 16)}: ${one1(x.title, 56)}`, [x.from, x.title, x.body], x.time, .9);
    for (const x of arr(d.ai)) put('ai', `남몰래 AI에게 물은 것: ${one1((arr(x.lines).find(l => l.me) || {}).t || x.title, 74)}`, [x.title, ...arr(x.lines).map(l => l.t)], x.time);
    for (const x of arr(d.video)) put('video', `본 영상 "${one1(x.title, 60)}"`, [x.title, x.more], x.time, .8);
    for (const x of arr(d.music)) put('music', `듣는 노래 "${one1(x.title, 30)}"${x.note ? ': ' + one1(x.note, 46) : ''}`, [x.title, x.by, x.note, x.more], '', .8);
    for (const x of arr(d.alarm)) if (x.on !== false) put('alarm', `알람 ${x.time} "${one1(x.label, 60)}"`, [x.label], '');
    for (const a of arr(d.special)) for (const x of arr(a.items)) put('sp' + a.name, `${one1(a.name, 10)} 기록 "${one1(x.title, 28)}": ${one1(x.sub || x.more, 54)}`, [a.name, x.title, x.sub, x.more], x.right || x.sub, 1.05);
    for (const x of arr((d.sns || {}).posts)) put('sns', `${HEY} ${x.draft ? '쓰고 안 올린 글' : x.by === 'you' ? '상대가 올린 글' : '올린 글'} "${one1(x.text, 60)}"`, [x.text, x.note, x.cap, ...arr(x.com).map(c => c.t)], x.time);
    const h = d.health || {}; if (h.sleep || h.heart) put('hea', `건강 기록: 잠 ${one1(h.sleep, 20)}, 심박 ${one1(h.heart, 34)}`, ['잠 수면 피곤 심장 건강', JSON.stringify(h.more || '')], now, .8);
    return out;
  }
  const lines0 = t => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
  const STOPW = new Set('그리고 그래서 근데 그런데 진짜 정말 우리 같이 이거 그거 저거 여기 거기 오늘 지금 이제 아까 하는 있는 없는 했다 한다 하고 그냥 조금 다시 아직 벌써 너무 많이 사람 얼굴 말했다 웃었다 바라봤다 목소리 고개 시선 살짝 천천히 순간 자기 공주 애기 지문 나는 내가 네가 니가'.split(' '));
  const stem = w => { for (let i = 0; i < 2; i++) { const x = w.replace(/(에서는|에서도|에서|으로|에게|한테|까지|부터|이랑|이라|하고|처럼|보다|이나|은|는|이|가|을|를|도|만|와|과|의|로|에|야|랑|요|고|지|게|서|면|네|다|죠|까|해)$/, ''); if (x.length < 2 || x === w) break; w = x; } return w; };
  const wordsOf = t => [...new Set((String(t || '').toLowerCase().match(/[가-힣]{2,}|[a-z0-9]{3,}/g) || []).filter(w => !STOPW.has(w)).map(stem).filter(w => w.length > 1 && !STOPW.has(w)))];
  /* 지금 대화(뒤로 갈수록 무겁게)와 겹치는 폰 내용을 위로. 남는 자리는 다가오는 일정과 최근 일 */
  function rankOf(room, talk) {
    const tops = topsOf(room), all = tops.flatMap(y => facts(y.d, y.d.now).map(f => (tops.length > 1 ? { ...f, say: `(${y.who}) ${f.say}` } : f))); if (!all.length) return [];
    const now = stampOf(tops[0].d.now), W = new Map(); talk.forEach(([t, w]) => wordsOf(t).forEach(x => W.set(x, Math.max(W.get(x) || 0, w))));
    const plan = /언제|일정|스케줄|날짜|며칠|약속|주말|내일|모레|다음 주/.test(talk.length ? talk[talk.length - 1][0] : '');
    const sc = all.map(f => ({ f, n: 0 })); for (const [w, k] of W) { const hit = sc.filter(x => x.f.all.includes(w)); if (!hit.length || hit.length > Math.max(6, all.length * .14)) continue; const v = Math.log(all.length / hit.length) * k; hit.forEach(x => { x.n += v; }); }
    for (const x of sc) { x.n *= x.f.w; if (plan && x.f.app === 'cal' && now != null && x.f.t != null && x.f.t > now - 1440 && x.f.t < now + 20160) x.n += 4; if (now != null && x.f.t != null) x.n *= 1 + Math.max(0, .35 - Math.abs(now - x.f.t) / 60000); }
    const out = [], cnt = {}, add = (f, max) => { if (out.includes(f.say) || (cnt[f.app] || 0) >= max) return; cnt[f.app] = (cnt[f.app] || 0) + 1; out.push(f.say); };
    sc.filter(x => x.n >= 3.2).sort((a, b) => b.n - a.n).slice(0, 30).forEach(x => add(x.f, 2));
    if (now != null) all.filter(f => f.app === 'cal' && f.t != null && f.t >= now - 720 && f.t <= now + 10080).sort((a, b) => a.t - b.t).slice(0, 2).forEach(f => add(f, 3));
    all.filter(f => f.t != null && f.app !== 'cal').sort((a, b) => b.t - a.t).slice(0, 60).forEach(f => add(f, 1));
    return out;
  }
  let typed = '';
  async function lastTalk(room) {
    const j = await zeta('/v1/rooms/' + room + '/messages?limit=5'), l = (j.messages || []).map(m => ({ t: Date.parse(m.messageTime) || 0, u: (m.sender || {}).type === 'USER', s: (m.contents || []).filter(c => c.type === 'TEXT' && c.text).map(c => c.text).join(' ') })).filter(m => m.s).sort((a, b) => a.t - b.t).slice(-4);
    return l.map((m, i) => [m.s.slice(-900), (m.u ? 1.2 : .8) * (.55 + .15 * i)]);
  }
  /* 대화가 바뀌거나 입력하는 동안 휄소의 폰 칸을 알아서 갈아 끼움. 고른 내용이 그대로면 아무것도 안 보냄. AI를 안 써서 크레딧이 안 듦 */
  let talkNow = { room: '', l: [] }, sentAuto = {};
  const autoMem = (room, again) => inTurn(async () => {
    if (!autoOn() || roomNow() !== room || !saved(room).length) return;
    if (again || talkNow.room !== room) { const l = await lastTalk(room); talkNow = { room, l }; }
    RANK.set(room, rankOf(room, [...talkNow.l, ...(typed.trim().length > 1 ? [[typed, 2]] : [])]));
    const m = { ...mem(room) }, k = RANK.get(room).slice(0, 10).join('|') + m.l.join('|'); if (sentAuto[room] === k) return;
    const r = await patchPersona(room, d => withMem(d, m, room)); sentAuto[room] = k; const z = mem(room); LS.set('mem:' + room, { ...z, len: r.len, auto: m.auto || [] });
  });
  /* 같은 휄소를 여러 방에서 쓰므로, 방에 들어오거나 이 탭으로 돌아올 때마다 그 방 기억으로 바꿔 끼움 */
  async function latest(room) { const c = await cloudGet(room), m = mem(room); if (okm(c) && (c.t || 0) > (m.t || 0)) { LS.set('mem:' + room, c); return c; } return m; }
  let syncing = Promise.resolve();
  const inTurn = fn => { const p = syncing.then(fn, fn); syncing = p.catch(() => {}); return p; };
  const syncMem = room => inTurn(async () => {
    if (roomNow() !== room) return;
    let m; try { m = await latest(room); } catch (_) { m = mem(room); if (!m.t) return; } // 다른 기기 목록을 못 읽었고 여기도 기록이 없으면 건드리지 않음
    if (autoOn() && saved(room).length && !RANK.has(room)) { try { const l = await lastTalk(room); talkNow = { room, l }; RANK.set(room, rankOf(room, l)); } catch (_) {} }
    m = { ...m }; const r = await patchPersona(room, d => withMem(d, m, room)); if (m.t || (m.auto || []).length) LS.set('mem:' + room, { ...m, len: r.len });
  });
  const editMem = (room, fn) => inTurn(async () => {
    let m; try { m = await latest(room); } catch (_) { throw new Error('기억 목록을 못 불러왔어요. 인터넷을 확인하고 다시 눌러주세요.'); }
    const n = { ...fn(m), t: Math.max(Date.now(), (m.t || 0) + 1) }, r = await patchPersona(room, d => withMem(d, n, room)); delete sentAuto[room];
    n.len = r.len; LS.set('mem:' + room, n);
    try { await cloudPut(room, n); } catch (_) { throw new Error('이 기기에는 기억시켰는데 다른 기기에는 못 보냈어요. 인터넷을 확인하고 한 번 더 바꿔주세요.'); }
  });
  /* 한 번에 다 쓰면 오래 걸려서 셋으로 나눠 동시에 씀 */
  const PARTS = ['lock, msg, talk, call', 'memo, photo, search, fav, cal, video, music, ai', 'mail, mailCount, pay, food, map, alarm, weather, health, screen, conf, special, home, widgets'];
  const parse = (t, need) => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); let o; try { o = JSON.parse(t.slice(a, b + 1)); } catch (_) {} if (!o || !Array.isArray(o[need])) throw new Error('폰 내용이 만들어지다 말았어요. 다시 눌러주세요.'); return o; };

  /* 볼 때마다 새것을 예전 것 위에 쌓음. 같은 메시지방은 말을 이어 붙임 */
  const KEY = { call: x => x.name + x.time, memo: x => x.title, photo: x => x.cap, search: x => x.q, cal: x => x.day + x.title, pay: x => x.name + x.won + x.time, video: x => x.title, mail: x => x.from + x.title, ai: x => x.title, music: x => x.title, food: x => x.shop + x.time, map: x => x.place + x.time };
  /* 같은 사람 찾기. 저장 이름이 조금 달라도("내 공주 🛬" = "우리 공주 ✈️", "지오 형" = "지오 형 (바나나우유)") 한 사람으로 봄 */
  const pkOf = n => { const t = String(n || ''), k = t.replace(/[(（\[].*?[)）\]]/g, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase().replace(/^(내|우리|나의|울)(?=.{2})/, ''); return k || t.trim(); };
  const sameMan = (x, y) => (!!x.p && !!y.p && pkOf(x.p) === pkOf(y.p)) || pkOf(x.name) === pkOf(y.name);
  const near = (x, y) => { const [s, l] = [pkOf(x.name), pkOf(y.name)].sort((a, b) => a.length - b.length); return s.length > 1 && l !== s && (l.startsWith(s) || l.endsWith(s)) && !/^(선생|사장|원장|팀장|기사|대리|감독|과장|부장|실장|교수|간호사|매니저|코치|대표)님?$/.test(s); };
  function manIn(l, x, own) { const hit = l.find(y => sameMan(x, y)); if (hit) return hit; if (x.p && l.some(y => y.p)) return null; const c = l.filter(y => near(x, y) && !own.some(z => z !== x && sameMan(z, y))); return c.length === 1 && own.filter(z => near(z, c[0])).length === 1 ? c[0] : null; }
  /* 단톡은 이름이 달라도 들어 있는 사람이 같으면(폰 주인 빼고 2명 이상) 같은 방 */
  const crew = (x, skip) => [...new Set(arr(x.lines).filter(l => l.who && !l.me).map(l => pkOf(l.who)))].filter(w => !skip.has(w));
  function roomIn(l, x, own) {
    const hit = l.find(y => sameMan(x, y)); if (hit) return hit; if (!arr(x.lines).some(l => l.who)) return null;
    const every = [...l, ...own].map(y => crew(y, new Set())), skip = new Set((every[0] || []).filter(w => every.length > 1 && every.every(e => e.includes(w))));
    const like = (a, b) => { const [s, g] = [crew(a, skip), crew(b, skip)].sort((p, q) => p.length - q.length); return s.length > 1 && s.every(w => g.some(v => v === w || v.startsWith(w) || w.startsWith(v))); };
    const c = l.filter(y => like(x, y) && !own.some(z => z !== x && sameMan(z, y))); return c.length === 1 && own.filter(z => like(z, c[0])).length === 1 ? c[0] : null;
  }
  /* 날짜 글을 견줄 수 있는 숫자로(분). 모르면 null */
  const YR = 12 * 44640;
  function stampOf(t) {
    t = String(t || ''); const d = t.match(/(\d+)월\s*(\d+)일/) || (/설날|설 연휴/.test(t) ? [0, 2, 17] : /추석/.test(t) ? [0, 9, 25] : /크리스마스|성탄절/.test(t) ? [0, 12, 25] : null); if (!d) return null;
    const h = t.match(/(오전|오후)?\s*(\d{1,2}):(\d{2})/), w = [[/새벽/, 4], [/아침/, 8], [/낮|점심/, 12], [/저녁/, 19], [/밤/, 22]].find(x => x[0].test(t)), y = (t.match(/(\d+)년 전/) || [])[1];
    return +d[1] * 44640 + d[2] * 1440 + (h ? (h[2] % 12 + (h[1] === '오후' || (!h[1] && +h[2] > 11) ? 12 : 0)) * 60 + +h[3] : w ? w[1] * 60 : 0) + (y ? -y : /재작년/.test(t) ? -2 : /작년|지난해/.test(t) ? -1 : /내년/.test(t) ? 1 : 0) * YR;
  }
  /* 지난 기록의 시각: 지금보다 뒤 날짜면 지난해 것 */
  function past(t, now) {
    const n = stampOf(now), s = stampOf(t); t = String(t || '');
    if (s != null) return n != null && s > n + 1440 && !/내년/.test(t) ? s - YR : s;
    if (n == null) return null; const g = (t.match(/(\d+)\s*(분|시간|일|주|달|개월|년) 전/) || []), day = n - n % 1440, h = t.match(/(오전|오후)?\s*(\d{1,2}):(\d{2})/), m = h ? (h[2] % 12 + (h[1] === '오후' || (!h[1] && +h[2] > 11) ? 12 : 0)) * 60 + +h[3] : 0;
    if (g[1]) return n - g[1] * { 분: 1, 시간: 60, 일: 1440, 주: 10080, 달: 44640, 개월: 44640, 년: YR }[g[2]];
    return /방금|지금|고정/.test(t) ? n + 1 : /그저께|그제/.test(t) ? day - 2880 + m : /어제/.test(t) ? day - 1440 + m : /오늘/.test(t) || h ? day + m : null;
  }
  function lined(ls, now) { let v = -1e9; return ls.map(l => { const s = past(l.time, now); if (s != null) v = s; return [v, l]; }).sort((a, b) => a[0] - b[0]); }
  /* 목록은 최근 것부터, 캘린더는 날짜 빠른 것부터, 알람은 시각 순. 날짜 없는 것은 맨 뒤 */
  const byKey = (l, f, up) => l.map((x, i) => [f(x), i, x]).sort((a, b) => (a[0] == null) - (b[0] == null) || (a[0] == null ? 0 : up ? a[0] - b[0] : b[0] - a[0]) || a[1] - b[1]).map(x => x[2]);
  const calAt = (x, now) => { const n = stampOf(now), t = `${x.day || ''} ${x.time || ''}`; let s = stampOf(t); if (s != null && n != null && !/년/.test(t)) { if (s < n - YR / 2) s += YR; else if (s > n + YR / 2) s -= YR; } return s; };
  const itemAt = (x, now) => { for (const t of [x.right, x.sub, x.title]) if (stampOf(t) != null) return past(t, now); return null; };
  function order(d) {
    for (const k of ['lock', 'call', 'memo', 'photo', 'search', 'pay', 'video', 'mail', 'ai', 'food', 'map']) if (Array.isArray(d[k])) d[k] = byKey(d[k], x => past(x.time, d.now));
    if (Array.isArray(d.cal)) d.cal = byKey(d.cal, x => calAt(x, d.now), true);
    if (Array.isArray(d.alarm)) d.alarm = byKey(d.alarm, x => past(x.time, '1월 1일'), true);
    for (const m of arr(d.special)) { const l = arr(m.items); if (l.filter(x => itemAt(x, d.now) != null).length * 2 >= l.length && l.length > 1) m.items = byKey(l, x => itemAt(x, d.now)); }
  }
  function threads(n, was, now) {
    const id = l => (l.who || '') + '|' + !!l.me + '|' + l.t, out = [], rest = [...was];
    const add = (o, m) => { const had = new Set(arr(o.lines).map(id)); return [...arr(o.lines), ...arr(m.lines).filter(l => !had.has(id(l)))]; };
    for (const m of n) { const o = manIn(rest, m, n) || roomIn(rest, m, n); if (o) rest.splice(rest.indexOf(o), 1); out.push(o ? { ...m, name: o.name, p: m.p || o.p, lines: add(o, m) } : m); }
    out.push(...rest.map(x => ({ ...x, unread: 0 })));
    const uniq = []; for (const m of out) { const o = uniq.find(y => sameMan(y, m)); if (o) { o.lines = add(m, o); o.p = o.p || m.p; if (!o.draft) o.draft = m.draft; } else uniq.push({ ...m }); }
    return uniq.map(m => { const l = lined(arr(m.lines), now); return [l.length ? l[l.length - 1][0] : -1e9, { ...m, lines: l.map(x => x[1]).slice(-150) }]; }).sort((a, b) => b[0] - a[0]).map(x => x[1]).slice(0, 30);
  }
  /* 갈라진 방을 합치고, 통화 목록의 이름도 메시지방 이름과 같게. 바뀐 게 있으면 true */
  function tidy(d) {
    const f = JSON.stringify(d); order(d); for (const k of ['msg', 'talk']) if (Array.isArray(d[k])) d[k] = threads(arr(d[k]), [], d.now);
    for (const x of arr(d.call)) { const m = arr(d.msg).find(m => sameMan(m, x)); if (m) x.name = m.name; }
    return JSON.stringify(d) !== f;
  }
  function merge(a, b) {
    if (!a || !!a.old !== !!b.old) return b;
    for (const k in KEY) { const n = arr(b[k]), had = new Set(n.map(KEY[k])); b[k] = [...n, ...arr(a[k]).filter(x => !had.has(KEY[k](x)))]; }
    order(b); for (const k in KEY) b[k] = b[k].slice(k === 'cal' ? -120 : 0, k === 'cal' ? undefined : 120);
    for (const k of ['msg', 'talk']) b[k] = threads(arr(b[k]), arr(a[k]), b.now);
    b.special = [...arr(a.special).map(o => { const m = arr(b.special).find(x => x.name === o.name); if (!m) return o; const had = new Set(arr(m.items).map(x => x.title)); return { ...m, items: [...arr(m.items), ...arr(o.items).filter(x => !had.has(x.title))].slice(0, 60) }; }), ...arr(b.special).filter(x => !arr(a.special).some(o => o.name === x.name))].slice(0, 6);
    for (const k of ['alarm', 'screen', 'home', 'widgets', 'fav']) if (!Array.isArray(b[k]) || !b[k].length) b[k] = a[k];
    for (const k of ['weather', 'health', 'conf']) if (!b[k] || !Object.keys(b[k]).length) b[k] = a[k];
    b.sns = mixSns(a.sns, b.sns, b.now); if (!b.sns) delete b.sns;
    tidy(b); return b;
  }
  /* heyday 게시물: 같은 글이면 댓글만 새것으로, 없던 글은 쌓음 */
  const PKEY = x => (x.by || 'me') + '|' + (x.cap || '') + '|' + String(x.text || '').slice(0, 40);
  function mixSns(a, b, now) {
    if (!a || !b) return a || b; const had = new Set(arr(b.posts).map(PKEY));
    const posts = byKey([...arr(b.posts), ...arr(a.posts).filter(x => !had.has(PKEY(x)))], x => past(x.time, now)).slice(0, 90);
    return { ...a, ...Object.fromEntries(Object.entries(b).filter(([, v]) => v != null && v !== '')), id: a.id || b.id, av: { ...(b.av || {}), ...(a.av || {}) }, ids: { ...(b.ids || {}), ...(a.ids || {}) }, posts };
  }
  const bare = ({ more, ...x }) => x;
  const brief = d => ({ now: d.now, home: d.home, widgets: d.widgets, special: arr(d.special).map(x => ({ name: x.name, icon: x.icon, items: arr(x.items).slice(0, 15).map(bare) })), talk: arr(d.talk).map(m => ({ name: m.name, lines: arr(m.lines).slice(-6) })), msg: arr(d.msg).map(m => ({ name: m.name, p: m.p, lines: arr(m.lines).slice(-10), draft: m.draft })), ...Object.fromEntries(Object.keys(KEY).map(k => [k, arr(d[k]).slice(0, 30).map(x => (k === 'photo' ? { cap: x.cap, time: x.time } : bare(x)))])) });

  const S = { nw: {}, open: false, room: '', info: null, who: 0, at: 0, app: '', sub: null, from: null, pick: null, busy: null, err: '', msg: '', fold: false, lock: true, d: null, today: '', wall: null, wurl: '', tam: '', ed: false, sheet: null, saving: false };
  const list = () => saved(S.room).filter(x => !S.info || x.who === who().name);
  const who = () => (S.info && S.info.chars[S.who]) || { name: '', desc: '', img: '' };
  const cur = () => list()[S.at];

  /* ---------- 기기끼리 맞추기 ---------- */
  const hid = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of s) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const topOf = (l, w) => l.find(x => x.who === w), same = (a, b) => !!a && !!b && a.t === b.t && (a.u || 0) === (b.u || 0);
  /* 아직 안 본 것: 새로 훔쳐볼 때 생긴 것(nw) 중에 눌러 보지 않은 것(sn에 없는 것). 아래 다섯 앱은 열기만 해도 본 것 */
  const OPN = { music: 'music', alarm: 'alarm', hea: 'health', wea: 'weather', set: 'conf' };
  function bits(d) {
    const o = [], put = (k, key, sub) => o.push([k, hid(k + '|' + key), String(sub)]);
    for (const k of ['call', 'memo', 'photo', 'search', 'cal', 'pay', 'video', 'mail', 'ai', 'food', 'map']) arr(d[k]).forEach((x, i) => { if (k !== 'photo' || !x.del) put(k, KEY[k](x), (k === 'search' ? 'p' : '') + i); });
    for (const k of ['msg', 'talk']) arr(d[k]).forEach((m, i) => { const l = arr(m.lines), z = l[l.length - 1] || {}; put(k, [m.name, l.length, z.t].join('|'), i); });
    arr((d.sns || {}).posts).forEach(x => put('sns', PKEY(x), x.draft ? 'dr' : 'null'));
    arr(d.fav).slice(0, 8).forEach((x, i) => put('search', 'f|' + x.name, 'f' + i));
    arr(d.special).forEach((a, n) => arr(a.items).forEach((x, i) => o.push(['sp' + n, hid('sp|' + a.name + '|' + x.title), String(i)])));
    for (const k in OPN) { const v = d[OPN[k]]; if (v && Object.keys(v).length) put(k, JSON.stringify(v), ''); }
    return o;
  }
  const left = y => { const s = new Set(arr2(y && y.sn)); return new Set(arr2(y && y.nw).filter(i => !s.has(i))); };
  const fresh = (d, prev) => { const was = new Set(prev ? bits(prev.d).map(b => b[1]) : []), l = left(prev); return [...new Set(bits(d).map(b => b[1]))].filter(i => !was.has(i) || l.has(i)); };
  /* 지금 열어 둔 것을 본 것으로 적고, 앱마다 안 본 것 자리를 돌려줌 */
  function look(y) {
    const l = S.at ? new Set() : left(y), out = {}; if (!l.size) return out;
    const all = bits(y.d).filter(b => l.has(b[1])), now = S.lock || S.busy ? [] : all.filter(b => b[0] === S.app && (OPN[S.app] || (y.d.old && S.app === 'search') || b[2] === String(S.sub))).map(b => b[1]);
    if (now.length) { const st = saved(S.room), z = st.find(z => z.t === y.t && z.who === y.who); if (z) { z.sn = [...new Set([...arr2(z.sn), ...now])]; z.u = Math.max(Date.now(), (z.u || 0) + 1); keep(S.room, st); soon(S.room); } }
    for (const b of all) if (!now.includes(b[1])) (out[b[0]] = out[b[0]] || new Set()).add(b[2]);
    return out;
  }
  /* 다른 기기에서 본 표시도 합침 */
  const seenBy = (m, o) => { const h = new Set(arr2(m.sn)), w = new Set(arr2(m.nw)), add = arr2(o.sn).filter(i => w.has(i) && !h.has(i)); return add.length ? { ...m, sn: [...h, ...add], u: Math.max(m.u || 0, o.u || 0) + 1 } : m; };
  /* 이어서 뽑은 폰이면 최근 것, 두 기기에서 따로 뽑았으면 둘을 합침 (내용이 없어지지 않게) */
  function join(a, b) {
    if (!a || !b) return a || b; if (a.t === b.t) return (b.u || 0) > (a.u || 0) ? seenBy(b, a) : seenBy(a, b);
    const [o, n] = a.t < b.t ? [a, b] : [b, a]; if (arr2(n.from).includes(o.t)) return seenBy(n, o);
    const c = x => JSON.parse(JSON.stringify(x)); return { ...c(n), d: merge(c(o.d), c(n.d)), t: n.t + 1, u: 0, nw: [...new Set([...left(o), ...left(n)])].filter(i => !arr2(o.sn).includes(i) && !arr2(n.sn).includes(i)), sn: [], from: [...new Set([...arr2(o.from), ...arr2(n.from), o.t, n.t])].slice(-80) };
  }
  const arr2 = v => (Array.isArray(v) ? v : []);
  const newer = (a, b) => { const o = { ...a }; for (const k in b) if (!o[k] || (b[k].t || b[k]) > (o[k].t || o[k])) o[k] = b[k]; return o; };
  /* 목록 맞추기: 서버 것과 이 기기 것을 견줘 양쪽을 같게 */
  async function commit(room, up) {
    const r = (await fget(room + '/phone.json')) || {}, theirs = arr(r.list); let mine = saved(room), chL = false, chR = !!up; const out = [];
    for (const w of new Set([...mine, ...theirs].map(x => x.who))) {
      const a = topOf(mine, w), b = topOf(theirs, w); let m = join(a, b);
      /* 예전에 갈라진 문자방 합치기, 합칠 때 밀려난 전용 앱 되살리기 */
      const c = JSON.parse(JSON.stringify(m)); let fix = tidy(c.d);
      for (const h of mine) if (h.who === w && arr2(m.from).includes(h.t)) for (const x of arr(h.d.special)) if (arr(c.d.special).length < 6 && !arr(c.d.special).some(y => y.name === x.name)) { c.d.special = [...arr(c.d.special), x]; fix = true; }
      if (fix) m = { ...c, u: Date.now() };
      out.push(m);
      if (!same(m, a)) { const i = mine.findIndex(x => x.t === m.t && x.who === w); if (i >= 0) mine[i] = m; else mine = [m, ...mine]; chL = true; }
      if (!same(m, b)) chR = true;
    }
    if (chL) { const was = S.room === room && JSON.stringify((cur() || {}).d); mine = mine.sort((x, y) => y.t - x.t); const seen = {}; keep(room, mine.filter(x => (seen[x.who] = (seen[x.who] || 0) + 1) <= 5).slice(0, 15)); if (S.room === room && !S.busy) { if (was !== JSON.stringify((cur() || {}).d)) { if (S.app && S.app !== 'set') home(); if (!S.lock && S.at) S.at = 0; } draw(); } }
    const n = { v: 1, list: out, walls: newer(r.walls || {}, (up && up.walls) || {}), pics: newer(r.pics || {}, (up && up.pics) || {}) };
    if (chR && out.length + Object.keys(n.walls).length) await fput(room + '/phone.json', n);
    return n;
  }
  const phoneOf = async room => {
    const n = await commit(room), up = { walls: {}, pics: {} }, get = k => idb('readonly', s => s.get(k)).catch(() => null), down = [];
    const wk = await idb('readonly', s => s.getAllKeys(IDBKeyRange.bound(room + '|', room + '|\uffff'))).catch(() => []);
    for (const w of new Set([...wk.map(k => k.slice(room.length + 1)), ...Object.keys(n.walls)])) {
      const a = await get(room + '|' + w), b = n.walls[w], ta = a ? a.t || 1 : 0, tb = b ? b.t : 0;
      if (ta > tb) { const f = a.blob ? 'w' + hid(w) + '-' + ta + '.jpg' : ''; if (f) await fput(room + '/phone/' + f, a.blob, 'image/jpeg'); const { blob, ...o } = a; up.walls[w] = { ...o, t: ta, f }; }
      else if (tb > ta) { const { f, ...o } = b, blob = f ? await fget(room + '/phone/' + f, true) : null; if (f && !blob) continue; await idb('readwrite', s => s.put(blob ? { ...o, blob } : o, room + '|' + w)); if (S.room === room && who().name === w) loadWall(); }
    }
    const lt = LS.get('pt:' + room, {}), have = new Set(await idb('readonly', s => s.getAllKeys(IDBKeyRange.bound('p|' + room + '|', 'p|' + room + '|\uffff'))).catch(() => []));
    for (const e of n.list) for (const x of arr(e.d.photo)) {
      const k = 'p|' + room + '|' + e.who + '|' + x.cap, h = hid(k), tl = have.has(k) ? lt[h] || 1 : 0, tr = n.pics[h] || 0;
      if (tl > tr) { const b = await get(k); if (b) { await fput(room + '/phone/p' + h + '.jpg', b, 'image/jpeg'); up.pics[h] = tl; } } else if (tr > tl) down.push([k, h, tr]);
    }
    if (Object.keys(up.walls).length + Object.keys(up.pics).length) await commit(room, up);
    for (const [k, h, t] of down) { const b = await fget(room + '/phone/p' + h + '.jpg', true); if (!b) continue; await idb('readwrite', s => s.put(b, k)); LS.set('pt:' + room, { ...LS.get('pt:' + room, {}), [h]: t }); pics.set(k, await mk(b)); if (S.room === room && S.open && !S.ed) draw(); }
    toMini(room, n.list).catch(() => {});
  };
  /* 폰 사진을 그 커플 미니홈피의 "폰 사진첩"에 올림. 올린 것은 phone-mini.json에 적어 둬서 어느 기기에서든 한 번만 올라가고, 다시 뽑은 사진은 그림만 바뀜 */
  const miniOn = new Set();
  async function toMini(room, list) {
    const find = window.__C2I_MINIHOME; if (!find || miniOn.has(room) || localStorage.getItem('chat2img_minihome_auto') === '0') return;
    miniOn.add(room);
    try {
      const did = (await fget(room + '/phone-mini.json')) || {}, lt = LS.get('pt:' + room, {}), jobs = [];
      for (const e of list) { const couple = find(room, e.who, ''); if (!couple) continue; for (const x of arr(e.d.photo)) { const k = 'p|' + room + '|' + e.who + '|' + x.cap, h = hid(k), t = lt[h] || 1; if (x.cap && !x.del && t > (did[h] || 0)) jobs.push({ k, h, t, x, couple, at: past(x.time, e.d.now) || 0 }); } }
      let n = 0;
      for (const j of jobs.sort((a, b) => a.at - b.at)) {
        const b = await idb('readonly', s => s.get(j.k)).catch(() => null); if (!b) continue;
        const bm = await createImageBitmap(b), data = await new Promise((f, x) => { const r = new FileReader(); r.onload = () => f(String(r.result).split(',')[1]); r.onerror = x; r.readAsDataURL(b); });
        const r = await fetch('https://couple-minihome.vercel.app/api/ingest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ couple: j.couple, cat: 'phone', type: b.type || 'image/jpeg', data, w: bm.width, h: bm.height, name: 'phone-' + j.h + '.jpg', source: 'phone', ref: j.h, title: [j.x.time, j.x.place].filter(Boolean).join(' · '), text: j.x.cap }) });
        if (!r.ok) break; did[j.h] = j.t; if (++n % 5 === 0) await fput(room + '/phone-mini.json', did);
      }
      if (n % 5) await fput(room + '/phone-mini.json', { ...((await fget(room + '/phone-mini.json')) || {}), ...did });
    } finally { miniOn.delete(room); }
  }
  let syq = Promise.resolve(), soonT = 0;
  const syncPhone = room => (syq = syq.catch(() => {}).then(() => phoneOf(room)));
  const within = (p, ms) => Promise.race([p.catch(() => {}), new Promise(f => setTimeout(f, ms))]);
  const soon = room => { clearTimeout(soonT); soonT = setTimeout(() => syncPhone(room).catch(() => {}), 1500); };

  async function peek() {
    if (S.busy) return;
    if (!ckey()) { S.app = 'set'; S.sub = 'key'; return draw(); }
    const room = S.room, c = who(), ac = new AbortController();
    home(); S.busy = ac; S.step = '다른 기기에서 본 폰이 있나 보는 중'; S.err = ''; draw();
    try {
      await within(commit(room), 10000); if (S.busy !== ac) return;
      const prev = saved(room).find(x => x.who === c.name);
      const st = await study(room, c, ac, prev);
      if (S.busy !== ac) return;
      const text = st.src + (prev ? `\n\n[지난번에 본 폰]\n${JSON.stringify(brief(prev.d)).slice(0, 60000)}` : '')
        + (prev && arr(prev.d.tam).length ? `\n\n[상대가 몰래 건드린 것]\n${prev.d.tam.map(x => '- ' + x.what).join('\n').slice(0, 1500)}` : '');
      const ask = (i, began) => claude(SYS, [text, `\n\n${c.name}의 폰 속을 JSON으로 써. 셋이 나눠서 쓰는 중이라 너는 old, now, battery와 ${PARTS[i]} 칸만 써. ${prev ? '이 폰은 전에도 봤어. [지난번에 본 폰]에 있는 것은 그대로 남아 있으니, 그 뒤 대화가 흐른 만큼 새로 생겼을 것만 칸마다 1~4개 써. 이미 있는 것과 같은 일, 같은 말은 말만 바꿔서도 다시 쓰지 말고, 새로 생길 게 없는 칸은 빈 배열로 둬. 메시지방, 단톡, 직업 앱은 이름을 지난번과 글자 하나까지 똑같이 써. 시각은 지난번 now보다 뒤로. 단 photo만은 예외야: 먼저 [지난번에 본 폰]의 photo와 [정리한 자료]의 [사진첩] 목록을 견줘 봐. 목록에 있는데 사진첩에 아직 없는 사진, 특히 일지·일정·메시지·통화에서 찍었다고 한 기록 사진(몸 상태, 작업, 치수)은 찍었을 지난 날짜로 5장까지 채워 넣어. 새로 찍은 사진은 그것과 따로 1~3장. [몸 관리]에 있는데 [지난번에 본 폰]에 없거나 돌려서만 적힌 일도 예외로, 맡은 칸마다 1개씩 했을 지난 날짜나 앞으로 할 날짜로 채워 넣어' : '맡은 칸은 정해진 개수대로 하나도 비우지 마'}. more가 있는 항목은 more도 전부 채워. 다른 칸은 쓰지 마. now는 [지금]의 첫 줄 그대로. [엮을 거리]에서는 네가 맡은 앱에 적힌 것만 가져가.`], ac.signal, i ? restBy() : chatBy(), true, began);
      /* 첫 번째가 답을 시작한 뒤에 나머지를 보내야 같은 자료를 싸게 다시 읽음 */
      let first; const go = new Promise(f => { first = ask(0, f); first.then(f, f); });
      const rs = await Promise.all([first, ...[1, 2].map(i => go.then(() => ask(i)))]);
      const o = rs.map((r, i) => parse(r.text, ['msg', 'memo', 'pay'][i]));
      const nm = x => String(x || '').replace(/\s/g, ''), own = nm(c.name);
      for (const r of arr(o[0].msg)) for (const l of arr(r.lines)) if (l.who) { const w = nm(l.who); l.me = w === own || w === '나' || (w.length > 1 && own.endsWith(w)); delete l.who; }
      const m0 = arr(o[0].msg)[0]; if (!prev && m0 && !m0.p) m0.p = S.info.me.name;
      const d = merge(prev && prev.d, { ...o[2], ...o[1], ...o[0] });
      const cost = rs.reduce((n, r, i) => n + price(r, i ? restBy() : chatBy()), st.cost);
      const all = saved(room), mine = all.filter(x => x.who === c.name).slice(0, 4).map(({ plan, nw, sn, ...x }) => x);
      const ok = keep(room, [{ t: Date.now(), who: c.name, d, cost, plan: st.plan, nw: fresh(d, prev), from: prev ? [...arr2(prev.from), prev.t].slice(-80) : [] }, ...mine, ...all.filter(x => x.who !== c.name)].slice(0, 15));
      if (!ok) throw new Error('이 기기 저장 공간이 꽉 차서 저장을 못 했어요.');
      if (S.room === room) { S.at = 0; S.lock = true; if (st.miss) S.ok = `로어북 ${st.miss}개는 제타가 안 보여줘서 못 읽었어요`; }
      delete sentAuto[room]; autoMem(room, true).catch(() => {}); snsFill(room, saved(room).find(x => x.who === c.name)).then(() => autoMem(room).catch(() => {}));
      syncPhone(room).then(() => autoShoot(room), () => { autoShoot(room); if (S.room === room) { S.ok = '다른 기기로는 아직 못 보냈어요. 다음에 폰을 열 때 다시 보내요'; draw(); } });
    } catch (e) { ac.abort(); if (S.busy === ac && e.name !== 'AbortError') S.err = e.message; }
    if (S.busy === ac) { S.busy = null; draw(); }
  }

  /* 안쪽 내용이 없는 예전 폰은 한 번에 채움 */
  const holes = d => [...['call', 'cal', 'pay', 'video', 'music', 'food', 'map', 'fav'].flatMap(k => arr(d[k]).map((x, i) => [k + '.' + i, x])), ...arr(d.special).flatMap((a, n) => arr(a.items).map((x, i) => [`sp${n}.${i}`, { app: a.name, ...x }])), ...['steps', 'sleep', 'heart'].filter(k => (d.health || {})[k]).map(k => ['hea.' + k, { [k]: d.health[k], more: (d.health.more || {})[k] }])].filter(x => !x[1].more);
  async function fill() {
    if (S.filling || !S.d) return; if (!ckey()) { S.app = 'set'; S.sub = 'key'; return draw(); }
    const room = S.room, y = cur(), c = who(), here = (S.app === 'search' ? 'fav' : S.app) + '.' + String(S.sub).replace('f', ''), h = holes(y.d).sort((a, b) => (b[0] === here) - (a[0] === here)).slice(0, 60);
    S.filling = true; S.msg = ''; draw();
    try {
      let plan = y.plan, add = 0; if (!plan) { const g = await study(room, c, new AbortController(), y); plan = g.plan; add = g.cost; }
      const r = await claude(`롤플레이 캐릭터의 휴대폰 속을 만드는 작가야. [정리한 자료]의 사실과 말투를 지켜서, 아래 폰에서 [채울 항목]의 안쪽 내용만 써. 누구 폰에나 있을 뻔한 말은 쓰지 말고 이 사람 이야기에서만 나올 물건, 이름, 숫자, 버릇을 넣어. 없던 큰 사건은 지어내지 마. 성적인 내용은 쓰지 마.\n${MORE}\nJSON 하나만 답해. 형식: {"call.0":"안쪽 내용","sp0.1":"안쪽 내용"}`, `[폰 주인]\n${c.name}\n\n[상대]\n${S.info.me.name}\n\n[정리한 자료]\n${plan}\n\n[폰]\n${JSON.stringify(brief(y.d)).slice(0, 16000)}\n\n[채울 항목]\n${h.map(x => x[0] + ' ' + JSON.stringify(bare(x[1]))).join('\n')}`, new AbortController().signal, restBy(), true);
      let o; try { o = JSON.parse(r.text.slice(r.text.indexOf('{'), r.text.lastIndexOf('}') + 1)); } catch (_) { throw new Error('내용이 만들어지다 말았어요. 다시 눌러주세요.'); }
      const st = saved(room), z = st.find(z => z.t === y.t && z.who === y.who); if (!z) throw new Error('폰이 바뀌었어요. 다시 눌러주세요.');
      for (const [k] of h) { const [a, i] = k.split('.'), t = typeof o[k] === 'string' && o[k].trim(); if (!t) continue; if (a === 'hea') { z.d.health.more = { ...(z.d.health.more || {}), [i]: t }; continue; } const x = (/^sp/.test(a) ? arr(arr(z.d.special)[+a[2]].items) : arr(z.d[a]))[+i]; if (x) x.more = t; }
      z.u = Date.now(); z.plan = plan; z.cost = (z.cost || 0) + add + price(r, restBy());
      if (!keep(room, st)) throw new Error('이 기기 저장 공간이 꽉 차서 저장을 못 했어요.');
      soon(room);
    } catch (e) { if (S.room === room) S.msg = e.message; }
    S.filling = false; draw();
  }

  /* ---------- 화면 ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전'; };
  const num = v => Math.max(0, Math.min(9999, parseInt(v, 10) || 0));

  /* 아이콘 (직접 그린 것) */
  let gid = 0;
  const L = 'fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"';
  const I = (a, b, d) => () => { const g = 'g' + (++gid); return `<svg viewBox="0 0 60 60" aria-hidden="true"><defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="60" height="60" fill="url(#${g})"/>${d}</svg>`; };
  const IC = {
    msg: I('#6be36f', '#1fb141', '<path d="M30 14c-10.500 0-19 6.800-19 15.300 0 5 3 9.400 7.500 12.100-.3 2.500-1.500 4.600-3.300 6.200 3.500-.2 6.600-1.500 9-3.500 1.900.4 3.800.6 5.800.6 10.500 0 19-6.900 19-15.400S40.500 14 30 14z" fill="#fff"/>'),
    sns: I('#ff7a59', '#f5344b', '<path d="M30 11c-11.600 0-20 7.400-20 17 0 5.600 2.900 10.400 7.500 13.500L16 50l9.500-5.300c1.500.2 3 .3 4.500.3 11.600 0 20-7.400 20-17s-8.400-17-20-17z" fill="#fff"/><path transform="translate(30 28.500) scale(1.050)" d="M0 9C-9 3-11.500-.5-11.500-4.500A5.900 5.900 0 0 1 0-6.700 5.900 5.900 0 0 1 11.500-4.500C11.500-.5 9 3 0 9z" fill="#f5405a"/>'),
    call: I('#63df6a', '#1cad3e', '<path d="M20.500 13.500c1.200-.7 2.700-.3 3.400.9l3.300 5.700c.6 1.100.3 2.500-.7 3.200l-2.800 2.100c2.200 4.700 5.800 8.400 10.500 10.700l2.200-2.700c.8-1 2.200-1.200 3.300-.6l5.500 3.400c1.200.7 1.500 2.200.8 3.400-1.900 3.200-5 5.200-8.700 4.800C25.800 43 16 33 15.600 22.200c-.1-3.600 1.900-6.800 4.900-8.700z" fill="#fff"/>'),
    memo: I('#fff', '#f4f3ef', '<rect width="60" height="17" fill="#f9c52b"/><path d="M0 17h60" stroke="#d9a90f" stroke-dasharray="1.500 3"/><path d="M11 28h38M11 37h38M11 46h24" stroke="#c9c7c1" stroke-width="2"/>'),
    photo: I('#fff', '#f1f1f4', '<g opacity=".92"><circle cx="24" cy="24" r="10" fill="#ffb13d"/><circle cx="37" cy="24" r="10" fill="#ff6f7d" style="mix-blend-mode:multiply"/><circle cx="24" cy="37" r="10" fill="#5cc27a" style="mix-blend-mode:multiply"/><circle cx="37" cy="37" r="10" fill="#6a94f7" style="mix-blend-mode:multiply"/></g>'),
    search: I('#3aa0ff', '#0b56d6', '<circle cx="30" cy="30" r="20.500" fill="#fff"/><circle cx="30" cy="30" r="17.500" fill="none" stroke="#a9b8cc" stroke-width="2.400" stroke-dasharray="1 5.110"/><path d="M42 18 33 33l-6-6z" fill="#ff7a45"/><path d="M18 42l9-15 6 6z" fill="#1d3f78"/><circle cx="30" cy="30" r="1.800" fill="#fff"/>'),
    cal: () => { const m = String((S.d && S.d.now) || '').match(/(\d+)일\s*(\S+요일)?/), n = new Date(); return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="#fff"/><text x="30" y="19" text-anchor="middle" font-size="11.500" font-weight="600" fill="#f0392f">${esc(m ? m[2] || '' : '일월화수목금토'[n.getDay()] + '요일')}</text><text x="30" y="49" text-anchor="middle" font-size="30" font-weight="300" fill="#111">${esc(m ? m[1] : n.getDate())}</text></svg>`; },
    pay: I('#3a3d44', '#17181b', '<rect x="11" y="16" width="38" height="12" rx="3" fill="#f3a33c"/><rect x="11" y="21" width="38" height="12" rx="3" fill="#4fae72"/><rect x="11" y="26" width="38" height="20" rx="4" fill="#4b8ff0"/><path d="M11 33h12c1 5 13 5 14 0h12v10a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z" fill="#e9eaed"/>'),
    video: I('#ff5a57', '#d81f2e', '<rect x="12" y="17" width="36" height="26" rx="7" fill="#fff"/><path d="M26 24v12l10-6z" fill="#dc2836"/>'),
    wea: I('#3f8ff2', '#8cc6fa', '<circle cx="23" cy="24" r="9" fill="#ffd53e"/><path d="M22 44a8 8 0 0 1 0-16 11 11 0 0 1 20 2 7 7 0 0 1 1 14z" fill="#fff"/>'),
    cam: I('#e8e9ed', '#c4c7ce', '<path d="M12 21h9l3-5h12l3 5h9v24H12z" fill="#33363c"/><circle cx="30" cy="32" r="8" fill="none" stroke="#e8e9ed" stroke-width="3"/>'),
    alarm: I('#1b1c1f', '#060607', '<circle cx="30" cy="30" r="21" fill="#fff"/><path d="M30 30V16M30 30l9 6" stroke="#111" stroke-width="2.600" stroke-linecap="round"/><path d="M30 34V13" stroke="#ff8a00" stroke-width="1.200"/>'),
    map: I('#dff0d3', '#c2e2b5', '<path d="M0 42 60 14v14L0 56z" fill="#fff"/><path d="M34 0 48 60H38L24 0z" fill="#ffd35c"/><path d="M27 45c-8-10-10-13-10-18a10 10 0 0 1 20 0c0 5-2 8-10 18z" fill="#f0483e"/><circle cx="27" cy="27" r="3.500" fill="#fff"/>'),
    music: I('#ff6a7f', '#f22b52', `<path d="M24 41V20l17-4v21" ${L}/><circle cx="20" cy="41" r="4.500" fill="#fff"/><circle cx="37" cy="37" r="4.500" fill="#fff"/>`),
    set: I('#e3e5e9', '#aeb2b9', '<path d="M27.3 13.0L27.7 9.1L32.3 9.1L32.7 13.0L36.2 13.9L38.5 10.8L42.4 13.1L40.8 16.6L43.4 19.2L46.9 17.6L49.2 21.5L46.1 23.8L47.0 27.3L50.9 27.7L50.9 32.3L47.0 32.7L46.1 36.2L49.2 38.5L46.9 42.4L43.4 40.8L40.8 43.4L42.4 46.9L38.5 49.2L36.2 46.1L32.7 47.0L32.3 50.9L27.7 50.9L27.3 47.0L23.8 46.1L21.5 49.2L17.6 46.9L19.2 43.4L16.6 40.8L13.1 42.4L10.8 38.5L13.9 36.2L13.0 32.7L9.1 32.3L9.1 27.7L13.0 27.3L13.9 23.8L10.8 21.5L13.1 17.6L16.6 19.2L19.2 16.6L17.6 13.1L21.5 10.8L23.8 13.9z" fill="#5b6068"/><circle cx="30" cy="30" r="13.500" fill="#d3d6db"/><circle cx="30" cy="30" r="10.500" fill="#5b6068"/><circle cx="30" cy="30" r="4" fill="#d3d6db"/><path d="M30 26V19.500M33.500 32l5.600 3.200M26.500 32l-5.600 3.200" stroke="#d3d6db" stroke-width="2.600"/>'),
    mail: I('#59b5fb', '#1b78ee', '<rect x="11" y="18" width="38" height="25" rx="5" fill="#fff"/><path d="m13 21 17 13 17-13" fill="none" stroke="#2f86ef" stroke-width="2.500"/>'),
    hea: I('#fff', '#f5f5f7', '<path d="M30 46C17 37 13 31 13 25a8.500 8.500 0 0 1 17-2 8.500 8.500 0 0 1 17 2c0 6-4 12-17 21z" fill="#ff3d63"/>'),
    food: I('#45d3c4', '#17a99a', `<path d="M14 32h32a16 14 0 0 1-32 0zM22 26c-2-4 3-5 1-9M31 26c-2-4 3-5 1-9M40 26c-2-4 3-5 1-9" ${L}/>`),
    talk: I('#ffe45c', '#f8cf1c', '<path d="M30 15c-11 0-19 6.500-19 14.500S19 44 30 44l9 5-1.500-6.500C44.500 40 49 35 49 29.500 49 21.500 41 15 30 15z" fill="#3d2c1d"/><circle cx="22" cy="30" r="2.300" fill="#ffe45c"/><circle cx="30" cy="30" r="2.300" fill="#ffe45c"/><circle cx="38" cy="30" r="2.300" fill="#ffe45c"/>'),
    ai: I('#7b6cf6', '#3e8df2', '<path d="M30 12c2 11 7 16 18 18-11 2-16 7-18 18-2-11-7-16-18-18 11-2 16-7 18-18z" fill="#fff"/>'),
    /* 캐릭터마다 다른 앱에 쓰는 것 */
    work: I('#6b7a90', '#3c4759', `<path d="M13 22h34v23H13zM24 22v-5h12v5M13 32h34" ${L}/>`),
    draw: I('#e85d4a', '#b52f27', `<path d="M15 45 30 14l15 31M21 34h18" ${L}/>`),
    book: I('#c98a4b', '#93592a', `<path d="M30 19c-5-3-11-4-17-3v26c6-1 12 0 17 3 5-3 11-4 17-3V16c-6-1-12 0-17 3zv26" ${L}/>`),
    gym: I('#33363d', '#131417', `<path d="M20 20v20M14 24v12M40 20v20M46 24v12M20 30h20" ${L}/>`),
    game: I('#8a5cf0', '#5a2fc4', `<path d="M19 21h22c7 0 9 20 3 20-4 0-5-6-8-6H24c-3 0-4 6-8 6-6 0-4-20 3-20zM21 26v6M18 29h6M38 28h.1" ${L}/>`),
    car: I('#4a7df5', '#2453d6', `<path d="M13 34l4-12h26l4 12v9H13zM13 34h34M20 39h.1M40 39h.1" ${L}/>`),
    plane: I('#58b7e8', '#1f7fc0', '<path d="M28 13c1-3 4-3 5 0l1 12 14 9v4l-14-4-1 9 4 3v3l-7-2-7 2v-3l4-3-1-9-14 4v-4l14-9z" fill="#fff"/>'),
    shop: I('#ffa24a', '#f06a1d', `<path d="M15 22h30l-3 24H18zM23 26v-6a7 7 0 0 1 14 0v6" ${L}/>`),
    med: I('#4fd0a5', '#1b9c74', `<path d="M30 17v26M17 30h26" ${L.replace('3.4', '7')}/>`),
    art: I('#f58ab0', '#d6497d', `<path d="M42 15 26 33M24 34c-6-1-6 7-11 9 6 3 15 1 14-6" ${L}/>`),
    pet: I('#c9a37a', '#94694a', '<g fill="#fff"><ellipse cx="30" cy="38" rx="10" ry="8"/><circle cx="17" cy="28" r="4.500"/><circle cx="25" cy="19" r="4.500"/><circle cx="35" cy="19" r="4.500"/><circle cx="43" cy="28" r="4.500"/></g>'),
    star: I('#ffd04d', '#f5a30f', `<path d="m30 14 5 10 11 1.600-8 7.700 1.900 11L30 39l-9.900 5.300 1.900-11-8-7.700L25 24z" ${L}/>`),
    lock: I('#5a5f6b', '#2c2f37', `<path d="M18 28h24v17H18zM23 28v-5a7 7 0 0 1 14 0v5" ${L}/>`),
  };
  const HEY = 'heyday';
  const NM = { sns: [HEY], msg: ['메시지', '편지'], call: ['전화', '만난 사람'], memo: ['메모', '수첩'], photo: ['사진', '간직한 것'], search: ['인터넷', '알아본 것'], cal: ['캘린더', '약속'], pay: ['지갑', '장부'], video: ['영상', '읽고 본 것'], mail: ['메일'], music: ['음악'], food: ['배달'], map: ['지도'], alarm: ['시계'], hea: ['건강'], ai: ['AI 상담'], wea: ['날씨'], cam: ['카메라'], set: ['설정', '설정'], talk: ['단톡'] };
  const OLD = ['msg', 'call', 'memo', 'photo', 'search', 'cal', 'pay', 'video'];
  const spec = k => /^sp\d$/.test(k) && arr(S.d && S.d.special)[+k[2]];
  const label = k => { const x = spec(k); return x ? String(x.name || '앱').slice(0, 8) : NM[k][S.d && S.d.old ? 1 : 0] || NM[k][0]; };
  const icon = k => { const x = spec(k); return (IC[x ? (Object.prototype.hasOwnProperty.call(IC, x.icon) ? x.icon : 'star') : k])(); };
  const NEW = '<u class="nd" aria-label="안 본 것 있음"></u>';
  const appBtn = (k, d, nm = 1) => { const b = S.nw[k]; return `<button class="ap" data-a="app" data-v="${k}"${nm ? '' : ` aria-label="${esc(label(k))}"`}>${icon(k)}${b ? NEW : ''}${nm ? `<span>${esc(label(k))}</span>` : ''}</button>`; };

  const host = D.createElement('div'); host.id = 'ppk-host';
  host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483005;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
  :host{all:initial}*{-webkit-text-fill-color:currentcolor;box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}
  .ph{position:fixed;right:34px;top:50%;transform:translateY(-50%) scale(var(--z,1));transform-origin:right center;width:352px;height:min(752px,calc((100vh - 40px)/var(--z,1)));display:none;background:#fff;border-radius:56px;overflow:hidden;box-shadow:0 0 0 3px #0b0c0e,0 0 0 10px #1c1e22,0 0 0 11.500px #7c8087,0 18px 40px #0005;color:#000;font:15px/1.42 -apple-system,BlinkMacSystemFont,Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere;--st:52px;--sb:0px}
  .ph.on{display:block}
  .gp{position:fixed;width:44px;height:44px;margin:-22px;display:none;align-items:center;justify-content:center;cursor:nesw-resize;touch-action:none;user-select:none;-webkit-user-select:none;z-index:5}.gp svg{width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 1px 5px #0005;pointer-events:none}.gp:hover svg,.gp.d svg{background:#e8f1ff}
  button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit}button:focus-visible{outline:2px solid #0a7aff;outline-offset:2px}
  .wl{position:absolute;inset:0;background:#8a93a3 center/cover}.wl:after{content:"";position:absolute;inset:0;background:#000;opacity:var(--wd,.1)}
  .sb{position:absolute;top:0;left:0;right:0;height:52px;padding:16px 24px 0 38px;display:flex;justify-content:space-between;font-weight:600;font-size:16px;z-index:8;pointer-events:none}.sb svg{height:12.500px;margin-top:5px}
  .isl{position:absolute;left:50%;top:12px;width:98px;height:29px;margin-left:-49px;border-radius:16px;background:#000;color:#fff;z-index:9;text-align:right;padding-right:10px;font-size:13px;line-height:29px}
  .isl:before{content:"";position:absolute;inset:-12px -8px}
  .w{color:#fff}.w .sb,.w .ap span{text-shadow:0 0 2px #000c,0 1px 4px #000c}.w .ap span{font-weight:600}
  .hb{position:absolute;bottom:0;left:50%;width:170px;height:26px;margin-left:-85px;z-index:9}.hb:after{content:"";position:absolute;left:25px;right:25px;bottom:8px;height:5px;border-radius:3px;background:currentColor}
  .sc{touch-action:pan-y}.hd-r{touch-action:pan-x pan-y}
  .sc{position:absolute;inset:var(--st) 0 0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:34px;scrollbar-width:none}.sc::-webkit-scrollbar{display:none}.sc:has(~.bar){padding-bottom:170px!important}.sc:has(~.one){padding-bottom:90px!important}.sc.tbd{bottom:74px;padding-bottom:12px}
  .gr{display:grid;grid-template-columns:repeat(4,1fr);gap:15px 0;padding:14px 14px 8px}.ap{display:block;text-align:center;font-size:12px;position:relative}.ap>svg,.fo{display:block;width:58px;height:58px;margin:0 auto 4px;border-radius:14px;box-shadow:0 1px 3px #0003;overflow:hidden}.ap span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ap u{position:absolute;left:calc(50% + 19px);top:-5px;width:15px;height:15px;border-radius:50%;background:#ff3b30;box-shadow:0 0 0 1.5px #fff}
  .hd1{position:relative}.rd{position:absolute;width:9px;height:9px;border-radius:50%;background:#ff3b30;z-index:3;right:4px;top:4px}.li>.rd{right:auto;left:-12px;top:calc(50% - 4px)}.ro>.rd{right:auto;left:3px;top:calc(50% - 4px)}.tl .rd{right:-7px;top:-3px}.th .rd{right:7px;top:7px;width:11px;height:11px;box-shadow:0 0 0 1.5px #fff}
  .fo{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:8px;align-content:start;background:#ffffff66;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}.fo svg{width:100%;display:block;border-radius:3.500px}
  .wr{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:6px 20px 0}.wg{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;height:142px;border-radius:23px;overflow:hidden;font-size:13px;color:#000;box-shadow:0 1px 4px #0003;line-height:1.400}.wg .hd{background:#f9c52b;color:#4a3800;padding:7px 15px;font-weight:600}.wg .in{display:block;padding:12px 15px}
  .dk{position:absolute;left:12px;right:12px;bottom:22px;height:86px;border-radius:34px;background:#ffffff4d;backdrop-filter:blur(22px) saturate(1.500);-webkit-backdrop-filter:blur(22px) saturate(1.500);display:grid;grid-template-columns:repeat(4,1fr);align-items:center;padding:0 3px;z-index:3}.dk .ap>svg{margin-bottom:0}
  .lo .hm .wr{padding-top:2px}.lo .hm .wg{height:128px;line-height:1.300}.lo .hm .wg .hd{padding:4px 13px}.lo .hm .wg .in{padding:7px 13px}.lo .hm .gr{gap:6px 0;padding:8px 14px 4px}.lo .hm .ap>svg,.lo .hm .fo{width:54px;height:54px;margin-bottom:2px}.lo .pl{bottom:112px}.lo .pl button{height:28px}.lo .hm{padding-bottom:32px}
  .er.ho{position:absolute;left:18px;right:18px;bottom:160px;margin:0;z-index:5;box-shadow:0 6px 20px #0004}
  .hm{bottom:112px;padding-bottom:46px}.pl{position:absolute;bottom:116px;left:0;right:0;display:flex;justify-content:center;gap:7px;z-index:4}.pl button{background:#ffffff4d;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-radius:17px;height:34px;padding:0 15px;font-size:13px;font-weight:600;text-shadow:0 1px 3px #0006}
  .ov{position:absolute;inset:0;z-index:7;background:#0003;backdrop-filter:blur(26px);-webkit-backdrop-filter:blur(26px);display:flex;flex-direction:column;align-items:center;justify-content:center}.ov h4{font-size:27px;font-weight:600;margin:0 0 14px}.ov .gr{width:300px;grid-template-columns:repeat(3,1fr);background:#ffffff40;border-radius:36px;padding:22px 14px}
  .gb{background:#f2f2f7}.nv{height:46px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;color:#0a7aff;font-size:17px}.nv b{color:#000;font-weight:600;flex:1;text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.nv button{min-width:66px;height:44px}.nv i{min-width:66px}
  .nv,.th0{position:sticky;top:0;z-index:4;background:inherit}
  .lt{font-size:32px;font-weight:700;padding:2px 18px 8px;letter-spacing:-.5px}.gh{font-weight:700;font-size:19px;padding:6px 22px 7px}.gs{font-size:13px;color:#6c6c73;padding:2px 30px 6px}
  .cd{background:#fff;border-radius:13px;margin:0 15px 17px;overflow:hidden}.ro{padding:10px 15px;border-bottom:.5px solid #d0d0d4;display:block;width:100%}.ro:last-child{border:0}.ro b{display:block;font-size:16px;font-weight:600}.ro span{color:#6c6c73;font-size:14px;display:block}.ro .one{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ro.x{display:flex;justify-content:space-between;gap:10px;align-items:center}.ro.x>em{flex:none;font-style:normal;color:#6c6c73}.ro.x>em.wn{color:#000;font-size:16px}
  .li{display:flex;width:calc(100% - 32px);align-items:center;gap:11px;padding:9px 0;margin:0 16px;border-bottom:.5px solid #d3d3d6}.li>div:not(.av){flex:1}.li b{display:block;font-size:16px;font-weight:600}.li small{display:block;color:#6c6c73;font-size:14px}.li small.one{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.li em{font-style:normal;color:#6c6c73;font-size:14px;flex:none}.red{color:#ff3b30!important}
  .av{flex:none;width:42px;height:42px;border-radius:50%;background:linear-gradient(#a9b0bf,#858c9b);color:#fff;font-weight:600;text-align:center;line-height:42px;font-size:17px;overflow:hidden}.dot{color:#0a7aff;font-size:11px;margin-left:-10px;margin-right:-6px}
  .bu{display:block;max-width:75%;padding:8px 13px;border-radius:19px;background:#e9e9eb;font-size:16px;width:fit-content;margin:2px 16px;position:relative;text-align:left}.bu.m{background:#0a7aff;color:#fff;margin-left:auto}.bu.t:after{content:"";position:absolute;bottom:0;left:-5px;width:14px;height:14px;background:inherit;clip-path:path("M5 0C5 8 4 12 0 14C6 14 11 12 14 8L14 0Z")}.bu.m.t:after{left:auto;right:-5px;transform:scaleX(-1)}
  .tk{background:#b9cbd9}.tk .bu{background:#fff;border-radius:14px;margin-left:58px}.tk .bu.m{background:#ffe45c;color:#000;margin-left:auto}.tk .wh{font-size:13px;margin:8px 0 2px 58px;color:#3c4650}
  .tt{text-align:center;color:#6c6c73;font-size:12px;margin:10px 0 5px}.cmp{position:absolute;left:14px;right:14px;bottom:32px;z-index:5;border:1px solid #c6c6c8;border-radius:20px;padding:8px 14px;font-size:16px;background:#fff;text-align:left}.cmp:after{content:"";border-right:2px solid #0a7aff;margin-left:1px}
  .tb{position:absolute;left:0;right:0;bottom:0;height:76px;background:#f9f9fbf2;border-top:.5px solid #c6c6c8;display:flex;justify-content:space-around;padding:9px 6px;font-size:11px;color:#85858b;z-index:3}.tb .k{color:#0a7aff}.tb span{text-align:center}.tb svg{display:block;width:25px;height:25px;margin:auto;fill:none;stroke:currentColor;stroke-width:1.700;stroke-linecap:round;stroke-linejoin:round}
  .hd{padding-bottom:0}.hd button{text-align:left}.hd svg{width:20px;height:20px;display:block}.hd-a{display:inline-flex;width:34px;height:34px;border-radius:50%;flex:none;align-items:center;justify-content:center;color:#fff;font-style:normal;font-weight:600;font-size:15px;background-repeat:no-repeat}.hd-a.g{width:78px;height:78px}
  .hd-w{display:flex;justify-content:space-between;align-items:center;padding:4px 16px 8px}.hd-w b{font:700 25px/1.2 Poppins,"Avenir Next","SF Pro Rounded",system-ui,sans-serif;letter-spacing:-1.3px}.hd-w svg{width:25px;height:25px}
  .hd-r{display:flex;gap:12px;padding:4px 14px 12px;overflow-x:auto;scrollbar-width:none}.hd-r button{flex:none;width:62px;font-size:11px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:3px 0 0;color:inherit}.hd-r i{display:block;position:relative;width:56px;height:56px;margin:0 auto 6px;border-radius:19px;overflow:hidden;border:2.500px solid #fff;box-shadow:0 0 0 2.200px #f5405a}.hd-r.q i{box-shadow:0 0 0 1px #dcdce1}
  .hd-p{display:flex;align-items:center;gap:9px;padding:5px 14px 8px}.hd-p b{display:block;font-size:14px}.hd-p em{display:block;font-style:normal;font-size:12px;color:#85858b;margin-top:1px}.hd-i{display:block;position:relative;width:calc(100% - 20px);margin:0 10px;border-radius:18px;overflow:hidden}
  .hd-b{display:flex;gap:7px;padding:9px 12px 7px;align-items:center;font-size:13px;font-weight:700}.hd-b i{flex:1}.hd-b span{display:flex;align-items:center;gap:5px;background:#f3f3f5;border-radius:17px;padding:5px 11px}.hd-b svg{width:18px;height:18px}.hd-b .k{color:#e52c48}.hd-b span.k{background:#ffe9ec}.hd-b s{text-decoration:none}.hd-x,.hd-m{display:block;width:100%;padding:3px 15px 5px;font-size:14px;line-height:1.450}.hd-m{color:#85858b;font-size:13px}.hd-l{color:#2f6fe0}
  .hd-c{display:flex;width:100%;gap:9px;padding:6px 15px;font-size:14px;line-height:1.400}.hd-c .hd-a{width:30px;height:30px;font-size:13px}.hd-c.re{padding-left:52px}.hd-c.re .hd-a{width:24px;height:24px;font-size:11px}.hd-c span{flex:1}.hd-c em{display:block;font-style:normal;color:#8b8b92;font-size:12px;margin-top:2px}.hd-c u{text-decoration:none;text-align:center;font-size:11px;color:#8b8b92;line-height:1.300;min-width:16px}
  .hd-h{display:flex;align-items:center;gap:6px;padding:2px 14px 10px}.hd-h button{font-size:27px;line-height:1;padding:0 8px 4px 0}.hd-h b{font-size:17px}.hd-h em{margin-left:auto;font-style:normal;font-size:12.500px;color:#85858b}
  .hd-u{display:flex;align-items:center;justify-content:space-between;padding:2px 24px 10px 16px;text-align:center;font-size:12.500px}.hd-u b{display:block;font-size:17px}.hd-o{padding:0 16px 11px;font-size:14px;line-height:1.500}.hd-s{display:flex;gap:7px;padding:0 16px 12px}.hd-s>*{flex:1;text-align:center!important;font-weight:600;font-size:13px;padding:9px 0;border-radius:10px;background:#f0f0f3}.hd-s button{background:#1d1d20;color:#fff}
  .hd-k{display:flex;border-top:1px solid #ececef}.hd-k button{flex:1;text-align:center;padding:11px 0;font-size:13px;color:#85858b}.hd-k .k{color:#111;font-weight:700;box-shadow:inset 0 -2px #111}.hd-g{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}.hd-g button{position:relative;aspect-ratio:1;overflow:hidden}.hd-g span{position:absolute;left:6px;bottom:5px;color:#fff;font-size:11.500px;font-weight:700;text-shadow:0 0 3px #000c}
  .hd-d{display:flex;width:100%;gap:12px;align-items:center;padding:9px 16px;font-size:14px;line-height:1.450}.hd-d>div{position:relative;width:76px;height:76px;border-radius:13px;overflow:hidden;flex:none}.hd-d.s>div{width:44px;height:44px;border-radius:9px}.hd-d span{flex:1}.hd-d em{display:block;font-style:normal;color:#a0522d;font-size:12.500px;margin-top:3px}.hd-d.s em{color:#85858b}.hd-n{margin:8px 14px 0;padding:11px 14px;border-radius:13px;background:#fbf1ea;color:#a0522d;font-size:14px;line-height:1.450}
  .hd-t{position:absolute;left:0;right:0;bottom:0;height:80px;z-index:4;background:#fff;border-top:1px solid #ececef;display:flex;justify-content:space-around;padding:12px 10px 0;align-items:flex-start}.hd-t button{position:relative}.hd-z{position:absolute;right:-3px;top:-2px;width:9px;height:9px;border-radius:50%;background:#ff3b30}.hd-t svg{width:26px;height:26px;display:block}.hd-t .hd-a{width:27px;height:27px;font-size:12px}
  .th{display:flex;flex-wrap:wrap;gap:2px}.th::after{content:'';flex:1000 1 0}.th button{min-width:0;position:relative;overflow:hidden;color:#fff;font-size:11.500px;line-height:1.300;text-shadow:0 1px 3px #000a}.th span{position:absolute;left:7px;right:5px;bottom:6px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.bp{position:absolute;inset:0;overflow:hidden}.bp i{position:absolute;border-radius:50%;filter:blur(14px)}
  .li:has(.av){border:0;background:linear-gradient(#d3d3d6,#d3d3d6) 53px 100%/100% .5px no-repeat}.nv.r0{height:40px}.nv button.tx{min-width:0}.nv svg,.bt svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.700;stroke-linecap:round;stroke-linejoin:round;display:block}
  .se{display:block;width:calc(100% - 32px);margin:2px 16px 12px;height:37px;border:0;border-radius:11px;background:#7676801f;color:#000;padding:0 12px;font:16px/37px inherit;font-family:inherit;outline-offset:-2px}.se::placeholder{color:#6c6c73}
  .sr{display:flex;align-items:center;width:100%;min-height:46px;padding-left:14px;gap:13px;color:#000}.sr .si{flex:none;width:30px;height:30px;border-radius:7.500px;display:flex;align-items:center;justify-content:center}.sr .si svg{width:20px;height:20px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.sr .sx{flex:1;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:46px;padding:6px 14px 6px 0;border-bottom:.5px solid #d0d0d4;font-size:16.500px}.sr:last-child .sx{border:0}.sr em{font-style:normal;color:#85858b;font-size:16px;text-align:right}.sr em i{font-style:normal;color:#c2c2c7;font-weight:600;margin-left:6px}
  .st .ro.x b{font-weight:400;font-size:16.500px}
  .tg{flex:none;width:51px;height:31px;border-radius:16px;background:#e2e2e6;position:relative;transition:background .2s}.tg:after{content:"";position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 5px #0003;transition:left .2s}.tg.on{background:#34c759}.tg.on:after{left:22px}
  .bt{position:absolute;left:0;right:0;bottom:0;padding:8px 20px 28px;background:#f6f6f8f2;border-top:.5px solid #c6c6c8;z-index:5;color:#0a7aff}.bt .tl{display:flex;justify-content:space-between;align-items:center;min-height:36px}.bt .ad{display:block;width:100%;height:44px;border-radius:14px;background:#fff;box-shadow:0 1px 6px #0002;color:#000;text-align:center;font-size:16px;margin-bottom:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 14px}.bt small{color:#000;font-size:12px}
  .fv{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 8px;padding:4px 16px 20px}.fv button{text-align:center;font-size:12px;line-height:1.250}.fv i{display:block;width:60px;height:60px;border-radius:14px;margin:0 auto 6px;color:#fff;font:600 25px/60px inherit;font-size:25px;line-height:60px;font-style:normal;box-shadow:0 1px 4px #0002}
  .ip{position:absolute;left:12px;right:12px;bottom:30px;z-index:5;display:flex;gap:8px;align-items:flex-end}.ip textarea{flex:1;resize:none;border:1px solid #c6c6c8;border-radius:20px;padding:8px 14px;font:16px/1.350 inherit;font-family:inherit;background:#fff;color:#000;max-height:96px}.ip button{flex:none;width:38px;height:38px;border-radius:50%;background:#0a7aff;color:#fff;text-align:center;font-size:20px;font-weight:700}
  .sh{position:absolute;inset:0;background:#0005;z-index:12;display:flex;align-items:center;justify-content:center}.sh>div{width:284px;background:#f8f8fa;border-radius:22px;padding:18px 16px 14px;color:#000;text-align:center}.sh b{display:block;font-size:17px;margin-bottom:11px}.sh textarea{width:100%;border:0;border-radius:11px;padding:10px 12px;font:16px/1.400 inherit;font-family:inherit;background:#fff;color:#000;resize:none}.sh p{display:flex;gap:8px;margin:12px 0 0}.sh p button{flex:1;height:44px;border-radius:13px;background:#e6e6ea;text-align:center;font-weight:600}.sh p button+button{background:#0a7aff;color:#fff}
  .gx{display:flex;align-items:flex-end;gap:10px;height:104px;padding:12px 15px 0}.gx i{flex:1;border-radius:5px 5px 0 0;background:#0a7aff}
  .wt{position:absolute;inset:0;background:#0006;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:600;font-size:15px}.wt .ld{margin:12px 0}.pr{display:flex;align-items:center;justify-content:space-between;margin:0 18px 11px;font-size:14px;color:#6c6c73}.pr button{background:#0a7aff;color:#fff;border-radius:16px;height:32px;padding:0 14px;font-weight:600}
  .ntf{background:#ffffffd1;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);color:#000;border-radius:22px;margin:8px 12px 0;padding:11px 13px;display:flex;gap:11px;align-items:center;font-size:14.500px;text-align:left}.ntf svg{flex:none;width:39px;height:39px;border-radius:10px}.ntf div{flex:1}.ntf b{display:flex;justify-content:space-between;font-weight:600}.ntf em{font-style:normal;font-weight:400;color:#555;font-size:13px}
  .big{display:block;width:calc(100% - 36px);margin:8px 18px;height:50px;text-align:center;border-radius:15px;background:#0a7aff;color:#fff;font-weight:600;font-size:17px}.big[disabled]{opacity:.5}.big.g{background:#ffffffd9;color:#000}
  .er{background:#ffe9e7;color:#a32623;border-radius:14px;padding:10px 14px;margin:8px 18px;font-size:14px;text-align:left}
  .chs{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;padding:12px 18px 0}.chs button{background:#ffffff59;border-radius:17px;height:34px;padding:0 14px;font-size:14px;border:2px solid transparent}.chs .k{border-color:#fff}
  .k[data-p]{outline:3px solid #ffb300;outline-offset:-1px}.cd .k[data-p]{outline-offset:-3px}
  .bar{position:absolute;left:10px;right:10px;bottom:26px;z-index:10;background:#fffffff2;backdrop-filter:blur(20px);border-radius:24px;box-shadow:0 5px 22px #0004;padding:12px;color:#000}.bar p{margin:0 4px 9px;font-size:13px;color:#555}.bar div{display:flex;gap:8px}.bar button{flex:1;height:44px;text-align:center;background:#0a7aff;color:#fff;border-radius:13px;font-size:15px;font-weight:600}.bar button+button{background:#e9e9eb;color:#000}.bar button{font-size:14px;white-space:nowrap}
  .pad{padding:4px 18px 18px;font-size:16px;white-space:pre-wrap;display:block;width:100%}.pad s{color:#a0474a}
  input[type=password]{width:100%;font:16px/1.400 inherit;padding:11px 14px;border:0;background:#fff;color:#000}.sl{display:flex;align-items:center;gap:12px;padding:8px 15px;font-size:15px}.sl input{flex:1;accent-color:#0a7aff}.sl label{width:52px}
  .ld{display:flex;gap:9px;justify-content:center;margin:20px 0}.ld i{width:9px;height:9px;border-radius:50%;background:currentColor;animation:b 1.100s infinite}.ld i:nth-child(2){animation-delay:.18s}.ld i:nth-child(3){animation-delay:.36s}@keyframes b{0%,60%,100%{opacity:.2}30%{opacity:1}}
  @media not all and (pointer:coarse) and (max-width:560px){.sb{pointer-events:auto;cursor:grab}.sb,.isl{touch-action:none;user-select:none;-webkit-user-select:none}.mv .sb{cursor:grabbing}}
  @media (pointer:coarse) and (max-width:560px){.ph{inset:0 !important;transform:none;width:100%;height:100%;border-radius:0;box-shadow:none;--st:calc(52px + env(safe-area-inset-top))}.sb{top:env(safe-area-inset-top)}.isl{top:calc(12px + env(safe-area-inset-top))}}
  .bar.one{left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:88%;background:none;box-shadow:none;border:0;padding:0;text-align:center;backdrop-filter:none;-webkit-backdrop-filter:none}.bar.one p{background:#fff;color:#000;border-radius:12px;padding:8px 12px;margin:0 0 8px;box-shadow:0 2px 10px #0003}.bar.one button{background:#0a7aff;color:#fff;border-radius:18px;padding:8px 18px;font-size:14px;font-weight:600;box-shadow:0 2px 10px #0003;width:auto;display:inline-block}</style><div class="ph" role="dialog" aria-label="휴대폰 몰래보기"></div><input type="file" accept="image/*" hidden>`;
  const gp = D.createElement('div'); gp.className = 'gp'; gp.setAttribute('data-icd-skip', ''); /* 아이콘 서랍이 담지 않게 */ gp.title = '끌어서 폰 크기 바꾸기 (두 번 누르면 원래 크기)'; gp.setAttribute('aria-label', '폰 크기 바꾸기');
  gp.innerHTML = '<svg viewBox="0 0 26 26" fill="none" stroke="#3b4452" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 18L18 8M13 8h5v5M8 13v5h5"/></svg>'; root.appendChild(gp);
  const ph = root.querySelector('.ph'), file = root.querySelector('input[type=file]');
  ['keydown', 'keyup', 'keypress', 'paste', 'copy', 'cut'].forEach(ev => host.addEventListener(ev, e => { if (ev === 'keydown' && e.key === 'Escape') toggle(false); e.stopPropagation(); }));

  /* ---------- 배경화면 (방·인물마다. 사진이 커서 IndexedDB에 둠) ---------- */
  const idb = (mode, fn) => new Promise((res, rej) => { const o = indexedDB.open('ppk', 1); o.onupgradeneeded = () => o.result.createObjectStore('wall'); o.onerror = () => rej(o.error); o.onsuccess = () => { const t = o.result.transaction('wall', mode), r = fn(t.objectStore('wall')); t.oncomplete = () => { res(r.result); o.result.close(); }; t.onerror = t.onabort = () => { rej(t.error); o.result.close(); }; }; });
  const wkey = () => S.room + '|' + who().name;
  async function loadWall() { const k = wkey(); let w = null; try { w = await idb('readonly', s => s.get(k)); } catch (_) {} if (k !== wkey()) return; S.wall = w && w.blob ? w : null; if (S.wurl) URL.revokeObjectURL(S.wurl); S.wurl = w && w.blob ? URL.createObjectURL(w.blob) : ''; draw(); loadPics(); }
  const saveWall = () => idb('readwrite', s => { const t = Date.now(); if (S.wall) S.wall.t = t; return s.put(S.wall || { t }, wkey()); }).then(() => soon(S.room)).catch(() => { S.msg = '배경을 저장하지 못했어요. 이 기기 저장 공간을 확인해주세요.'; draw(); });
  file.addEventListener('change', async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    try {
      const u = URL.createObjectURL(f), im = new Image(); im.src = u; await im.decode();
      const s = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = D.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9));
      S.wall = { blob, r: c.width / c.height, z: 100, x: 50, y: 50, d: 10 }; if (S.wurl) URL.revokeObjectURL(S.wurl); S.wurl = URL.createObjectURL(blob); S.msg = ''; await saveWall();
    } catch (_) { S.msg = '이 사진은 못 열었어요. JPG나 PNG로 넣어주세요.'; }
    draw();
  });
  async function shrink(blob, max) { const u = URL.createObjectURL(blob); try { const im = new Image(); im.src = u; await im.decode(); const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = D.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(r, 'image/jpeg', .86)); } finally { URL.revokeObjectURL(u); } }
  /* ---------- 사진첩 실사 사진. 한 장씩 차례로 뽑고, 폰을 닫아도 계속됨 ---------- */
  /* 사진 한 장: 파일, 주소, 가로÷세로 */
  async function mk(b) { const u = URL.createObjectURL(b), im = new Image(); im.src = u; await im.decode().catch(() => {}); return { b, u, r: im.naturalWidth / im.naturalHeight || 1 }; }
  /* 세로로 찍을 사진인지 가로로 찍을 사진인지: 찍는 것에 맞추고, 모르겠으면 섞음 */
  function turnOf(x) {
    const t = x.cap + ' ' + (x.place || ''), n = [...x.cap].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7) % 10;
    if (/자고 있|누워|소파|엎드/.test(t) && !/셀카|기록/.test(t)) return n < 8 ? 'landscape' : 'portrait';
    if (/전신|거울|셀카|앞카메라|얼굴을? (?:찍|가까)|서 있|서서|캡처|기록|병(?!원)|꽃|영수증|처방전|우산|트리|현관|계단|엘리베이터|쪽지|편지|화분|옷걸이/.test(t)) return n < 9 ? 'portrait' : 'landscape';
    if (/풍경|바다|하늘|노을|야경|활주로|비행기|무대|객석|도면|식탁|상차림|밥상|거리|도로|창밖|눈밭|공원|한강|전경|나란히|단체|가족/.test(t)) return n < 8 ? 'landscape' : 'portrait';
    return n < (x.who && x.who !== 'none' ? 7 : 5) ? 'portrait' : 'landscape';
  }
  const pics = new Map(), PQ = [], NOW = new Map(), BAD = new Set(), LANES = 4 /* 동시에 뽑는 장수 */; let perr = '';
  const pkey = cap => 'p|' + S.room + '|' + who().name + '|' + cap;
  async function loadPics() {
    const pre = pkey(''); let ks = []; try { ks = await idb('readonly', s => s.getAllKeys(IDBKeyRange.bound(pre, pre + '\uffff'))); } catch (_) {}
    for (const k of ks) if (!pics.has(k)) { const b = await idb('readonly', s => s.get(k)).catch(() => null); if (b) pics.set(k, await mk(b)); }
    if (ks.length) draw();
  }
  /* 사진첩을 안 열어도 아직 안 뽑은 사진을 뒤에서 차례로 뽑음. 맥이 꺼져 있으면 조용히 넘어감 */
  async function autoShoot(room) { const w = S.who; await loadPics().catch(() => {}); if (S.room !== room || S.who !== w || S.hold) return; S.d = (cur() || {}).d; if (!S.d) return; const x = arr(S.d.photo).filter(x => x.cap && !x.del); if (x.length) ask(x, true); }
  function ask(xs, auto) {
    perr = ''; const names = [who().name, S.info.me.name || '상대'];
    for (const x of xs) { const k = pkey(x.cap); if (pics.has(k) || PQ.some(j => j.k === k) || NOW.has(k) || (auto && BAD.has(k))) continue; PQ.push({ k, x, auto, room: S.room, img: { char: who().img, persona: S.info.me.img || '', other: S.who > 0 }, old: !!S.d.old, names }); }
    run(); draw();
  }
  /* 코냅샷 코드에만 있는 방별 몸 설정 (추가 지시 칸에 없어도 늘 지키는 것). [이름, 설명, 같이 있는 사람 이름] */
  const CAT = '머리 위에 검은 고양이 귀 두 개, 허리 뒤에서 한 줄기만 나오는 가늘고 긴 검은 고양이 꼬리. 새까만 머리. 슬림한 성인 남자.';
  const BODY = [
    [/카야|최모아|비비안/, '성인 여자.'],
    [/이수현/, '188cm. 가슴 아래가 마비라 서거나 걷지 못함. 밖이나 식탁에서는 등받이 낮은 경량 수동휠체어에 앉아 있고 골반 벨트와 두 정강이를 함께 가로지르는 얇은 띠 한 줄, 침대·소파에서만 휠체어 없이. 몸이 나오면 긴 바지 차림에 다리는 가늘게. 맨발이나 양말이면 발끝이 아래로 조금 처지고 살짝 안쪽으로 돌아가 있고 발가락은 살짝 굽음(신발 신으면 평범하게). 턱선 한쪽을 덮는 큰 네모난 살색 폼 드레싱.'],
    [/선우현/, '181cm에 다소 마른 체형. 하반신마비라 서거나 걷지 못함. 항상 검정 전동휠체어에 앉아 있고 골반 벨트와 다리 스트랩, 침대·소파·차에서만 휠체어 없이. 앉아 있어도 다리가 길게. 광대뼈에 하나, 턱에 하나 흰색 드레싱 밴드.'],
    [/박지호/, '190cm. 앞을 보지 못해 시선이 살짝 비껴 있음. 밖이나 걸을 때는 접이식 흰 지팡이를 들고 있고, 집에서는 손 닿는 곳에 세워 둠.'],
    [/권승재/, '집 밖에서는 칠흑 몸체에 은색 손잡이 보조 스틱을 오른손에 쥠.'],
    [/정재이/, '193cm 장신. 슬림하고 탄탄한 모델 체형, 넓은 어깨에 허리와 몸통은 날씬하게. 두꺼운 목이나 벌크업 체형은 아님.'],
    [/도연호/, '188cm. 볼에 검은 붓글씨로 쓴 한자 한 글자가 문신처럼 있음. 볼 말고 다른 곳에는 없음. 연호와 카야 둘 다 모던한 한복에 부츠 차림.'],
    [/이든|EDEN|에덴/, '188cm 휴머노이드. 사람과 거의 똑같지만 목선·손목 안쪽 피부에 아주 가는 이음선, 손목 안쪽과 귀 뒤에 희미한 작은 푸른 표시등, 헤이즐넛 눈동자 안쪽에 가는 동심원 고리.'],
    [/윤이/, '190cm 마르고 길쭉한 성인 남자. 새하얀 머리, 연한 갈색 눈. 정수리 위로 똑바로 선 하얗고 아주 긴 토끼 귀 두 개(안쪽 분홍), 끝은 둥글게.'],
    [/로티/, '188cm 성인 남자. 머리 위에 쫑긋 선 하얀 토끼 귀 두 개, 허리 뒤에 하얀 솜꼬리. 모자나 후드로 귀를 가리지 않기.'],
    [/^(현수|미도|미로)/, CAT],
    [/설기/, '190cm 넘는 성인 남자. 은빛 머리, 푸른 눈, 머리 위에 둥근 설표 귀, 허리 뒤에서 한 줄기만 나오는 굵은 설표 꼬리.'],
    [/담윤/, '190cm 넘는 장신에 넓은 어깨. 머리 위에 담비 귀, 허리 뒤에 길고 풍성한 갈색 꼬리.'],
    [/비타/, '성인 남자. 머리 위에 늑대 귀 두 개, 허리 뒤에 풍성한 늑대 꼬리 하나.'],
    [/구민호/, '187cm. 붉은빛 도는 갈색 머리, 호박색 눈. 머리 위에 붉은 여우 귀, 허리 뒤에서 한 줄기만 나오는 풍성한 여우 꼬리.'],
    [/백사현/, '191cm. 은발, 회청색 눈. 귀나 꼬리 없는 사람 모습.'],
    [/라현우/, '184cm. 애쉬 브라운 투톤 머리, 처진 눈매. 귀나 꼬리 없는 사람 모습.'],
    [/오주원/, '188cm. 흑발, 왼쪽 눈 밑에 작은 점. 날개 없는 사람 모습.'],
    [/범태오/, '198cm의 큰 체격. 뒤로 넘긴 흑발에 앞머리 한쪽만 굵게 흰색. 귀나 꼬리 없는 사람 모습.'],
    [/카야|지호/, '백호 수인. 머리 위에 새하얀 백호 귀, 허리 뒤에 흰 바탕 검은 줄무늬의 아주 굵고 풍성한 꼬리 하나.', /담윤/],
    [/카야/, '토끼 수인. 머리 위에 길게 선 흰 토끼 귀 두 개(안쪽 연분홍).', /비타/],
    [/카야/, '토끼 수인. 머리 위에 긴 검은 토끼 귀 두 개, 허리 뒤에 검은 솜꼬리.', /로티/],
  ];
  /* 코냅샷 추가 지시에서 그 사람 생김새만 (옷·화풍 문장은 뺌). [이름] 다음의 [외형]·[문신]·[휠체어…] 칸도 그 사람 것 */
  function lookOf(fix, n, mate) {
    const GEN = /참고|손|비율|두 사람|출력|표정|의상|그림체|화풍|오류|배경|장면|막사|군복|유니폼|제복|복장|규칙|가이딩|장비|동물 모습/, SUB = /외형|문신|특징|특이사항|휠체어|체형/, mine = h => !!n && !!h && (h.includes(n) || n.includes(h)); let own = false, t = '';
    for (const x of fix.split(/\n(?=\s*\[)/)) {
      const m = x.match(/^\s*\[([^\]]+)\]([\s\S]*)$/); if (!m) continue; const h = m[1].trim(); let use = false;
      if (/수인 표현|귀와 꼬리/.test(h)) use = true; else if (GEN.test(h)) { if (!SUB.test(h)) continue; } else if (!SUB.test(h) || mine(h)) own = mine(h);
      if (use || own) t += ' ' + m[2].replace(/\n\s*[-•]?\s*/g, '\n').split(/\n|(?<=[.다])\s+(?=\S)/).filter(y => y.trim() && !/의상|옷|입는다|입힌다|그림체|화풍|일러스트|만화|웹툰|실사|펜 선|채색|홍조|참고 사진|참조 이미지|프로필 사진/.test(y)).join(' ');
    }
    t = t.replace(/\s+/g, ' ').trim().slice(0, 1400); const b = BODY.filter(x => x[0].test(n) && (x[2] ? x[2].test(mate) : !(/^박?지호$/.test(n) && x[0].source === '카야|지호'))).map(x => x[1]).join(' ');
    return (t ? ' ' + t : '') + (b ? ' 꼭 지킬 것: ' + b : '');
  }
  async function run() {
    if (NOW.size >= LANES || !PQ.length) return;
    const j = PQ.shift(), ac = j.ac = new AbortController(), w = j.x.who; NOW.set(j.k, j); run();
    const slots = w === 'me' ? ['char'] : w === 'you' ? ['persona'] : w === 'both' ? ['char', 'persona'] : [];
    const tn = turnOf(j.x), fix = slots.length ? String((await fget(j.room + '/settings.json').catch(() => null) || {}).extraPrompt || '') : '';
    const ppl = slots.length ? `\n\n[인물]\n참고 사진 속 사람이 실제로 있다면 찍혔을 사진. 누가 봐도 참고 사진과 같은 사람이어야 하고, 다른 얼굴로 바꾸지 않기. 얼굴형, 눈매와 눈꼬리, 눈썹, 콧대, 입술 모양, 가르마와 앞머리가 있는지 없는지, 머리 길이와 색을 참고 사진 그대로. 그림체의 긴 턱만 실제 사람 비율로 줄이고, 얼굴을 세로로 길게 늘이지 않기. 참고 사진에 동물 귀가 있으면 그대로 두기. 참고 사진에 사람이 없고 동물이나 풍경만 있으면 그 사진은 무시하고 아래 설명대로 사람으로. 얼굴과 몸은 언제나 사람이고 동물 얼굴이나 탈이 아님. 참고 사진의 옷과 자세는 따라 하지 않기.\n${slots.map(s => { const n = j.names[s === 'char' ? 0 : 1]; return `${n}: 얼굴은 ${s === 'char' ? '캐릭터' : '유저'} 참고 사진대로.${lookOf(fix, n, j.names[s === 'char' ? 1 : 0])}`; }).join('\n')}` : '\n\n장면에 적힌 것만 찍기. 적혀 있지 않으면 사람을 넣지 않기.';
    let prompt = `[화풍]\n실사 사진. ${j.old ? '그 시대에 찍은 낡은 인화 사진처럼. ' : '휴대폰으로 무심코 찍은 일상 사진처럼. 자연광이나 실내등 그대로. '}일러스트, 만화, 3D 렌더 아님. 글자, 테두리, 휴대폰 화면 UI 넣지 않기.\n\n[장면]\n${j.x.cap}${j.x.place ? ' 장소는 ' + j.x.place + '.' : ''}${j.x.time ? ' 때는 ' + j.x.time + '. 옷은 그 계절에 맞게.' : ''}\n찍은 사람은 이 휴대폰 주인 ${j.names[0]}.\n\n[구도]\n${tn === 'portrait' ? '휴대폰을 세워서 찍은 세로 사진.' : '휴대폰을 눕혀서 찍은 가로 사진.'}${slots.length ? ' 사람은 실제 어른의 키와 비율 그대로 다리와 몸통이 길고 머리는 작게. 가슴 높이에서 똑바로 찍어서 키가 눌리거나 짧아 보이지 않기.' : ''} 한두 걸음 물러나서 찍은 사진. 장면의 주인공인 물건이나 사람 머리는 맨 위부터 맨 아래까지 통째로 화면 안에 들어오고, 사방에 여백이 남기. 화면 끝에서 잘리지 않기. 초점은 또렷하게. 피부나 상처를 기록한 사진이면 그 부위와 드레싱만 가까이, 나머지 몸은 옷이나 담요로 가려서.${ppl}`;
    /* 사람이 나오면 코냅샷에 태움: 같은 형식으로 보내면 그 방 옷·몸·계절 규칙을 코냅샷이 붙여 줌. 상처만 가까이 찍은 기록 사진은 옷이 필요 없어서 뺌 */
    const rec = w === 'me' && /기록|드레싱|상처|욕창/.test(j.x.cap) && !/얼굴|셀카|거울|턱/.test(j.x.cap), etc = /아버지|아빠|엄마|어머니|부모님|할머니|할아버지|누나|언니|동생|친구|동료|선생님|(?:^|[\s'"])형(?:[이은을과\s]|$)/.test(j.x.cap) /* 두 사람 말고 다른 사람도 나오는 사진 */, kona = slots.length && window.__C2I_CODEX_AUTOLOADED__ && !rec && !j.old ? { characterName: j.names[0], personaName: j.names[1], mode: w === 'both' || etc ? 'scene' : 'solo', soloTarget: w === 'you' ? 'persona' : 'char' } : null;
    const mon = +(String(j.x.time || '').match(/(\d+)월/) || [])[1], sea = mon ? ' #' + (mon <= 2 || mon === 12 ? '겨울' : mon <= 5 ? '봄' : mon <= 8 ? '여름' : '가을') : '';
    if (kona) prompt = ['Genre direction: daily', 'Visual style: Realistic photograph', w === 'both' || etc ? 'Scene focus: depict the key moment of the scene.' : w === 'you' ? 'Solo subject: the user/persona only. Do not depict the character or any other person.' : 'Solo subject: the main character only. Do not depict the user/persona or any other person.', fix ? 'Additional direction: ' + fix : '',
      `Scene description:\n실사 사진 한 장. 휴대폰으로 무심코 찍은 일상 사진처럼, 자연광이나 실내등 그대로. 글자, 테두리, 휴대폰 화면 UI 넣지 않기.\n${tn === 'portrait' ? '휴대폰을 세워서 찍은 세로 사진.' : '휴대폰을 눕혀서 찍은 가로 사진.'} 실제 어른의 키와 비율 그대로 가슴 높이에서 똑바로 찍어서, 키가 눌리거나 짧아 보이지 않기. 사람 머리와 손에 든 물건은 화면 끝에서 잘리지 않기.\n얼굴은 참고 사진과 누가 봐도 같은 사람. 얼굴을 세로로 길게 늘이지 않기. 참고 사진에 사람이 없으면 그 사진은 무시하고 사람으로.${slots.map(s => { const n = j.names[s === 'char' ? 0 : 1], b = lookOf('', n, j.names[s === 'char' ? 1 : 0]); return b ? `\n${n}:${b}` : ''; }).join('')}\n찍은 사람은 이 휴대폰 주인 ${j.names[0]}. 옷은 아래 장면에 적혀 있으면 그대로, 없으면 정해 준 옷으로.${etc ? ' 장면에 있다고 적힌 사람은 모두 그리고, 적히지 않은 사람은 넣지 않기.' : ''}${sea}\n\n${j.x.place ? '장소는 ' + j.x.place + '. ' : ''}${j.x.cap}`].filter(Boolean).join('\n\n');
    try { const b = await shrink(await shoot(j.room, prompt, slots, j.img, ac.signal, tn, kona), 1300); pics.set(j.k, await mk(b)); idb('readwrite', s => s.put(b, j.k)).then(() => { LS.set('pt:' + j.room, { ...LS.get('pt:' + j.room, {}), [hid(j.k)]: Date.now() }); soon(j.room); }).catch(() => {}); }
    catch (e) { if (e.name !== 'AbortError') { BAD.add(j.k); if (!j.auto) perr = e.message; if (/^맥에 연결이/.test(e.message)) PQ.length = 0; /* 맥이 꺼졌으면 멈추고, 한 장만 안 된 거면 나머지는 계속 */ } }
    NOW.delete(j.k); draw(); run();
  }
  /* 폰 크기: 왼쪽 아래 손잡이를 끌어서. 기기마다 따로 기억. 진짜 휴대폰만 꽉 차게(컴퓨터는 창이 좁아도 폰 모양 그대로) */
  const full = () => matchMedia('(pointer:coarse) and (max-width:560px)').matches;
  let zv = +LS.get('size', 1) || 1, gd = null, pp = LS.get('at', null), md = null;
  function size() {
    const on = ph.classList.contains('on') && !full(); ph.style.setProperty('--z', !full() ? Math.max(.5, Math.min(1.4, (innerWidth - 60) / 374, zv)) : 1); ph.classList.toggle('lo', ph.offsetHeight > 0 && ph.offsetHeight < 745);
    if (on) { const b = ph.getBoundingClientRect(), p = pp || { r: 34 / innerWidth, y: .5 }, m = 12, lim = (v, a, b) => (b < a ? (a + b) / 2 : Math.max(a, Math.min(b, v))); ph.style.right = lim(p.r * innerWidth, m, innerWidth - b.width - m) + 'px'; ph.style.top = lim(p.y * innerHeight, b.height / 2 + m, innerHeight - b.height / 2 - m) + 'px'; }
    gp.style.display = on ? 'flex' : 'none'; if (on) { const b = ph.getBoundingClientRect(); gp.style.left = b.left + 2 + 'px'; gp.style.top = b.bottom - 2 + 'px'; }
  }
  gp.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const b = ph.getBoundingClientRect(), z = +ph.style.getPropertyValue('--z') || 1; gd = { x: b.right, y: b.top + b.height / 2, z, d: Math.hypot(b.right - e.clientX, e.clientY - b.top - b.height / 2) || 1 }; gp.classList.add('d'); try { gp.setPointerCapture(e.pointerId); } catch (_) {} });
  gp.addEventListener('pointermove', e => { if (!gd) return; zv = Math.max(.5, Math.min(1.4, gd.z * Math.hypot(Math.max(0, gd.x - e.clientX), Math.max(0, e.clientY - gd.y)) / gd.d)); size(); });
  for (const t of ['pointerup', 'pointercancel']) gp.addEventListener(t, () => { if (!gd) return; gd = null; gp.classList.remove('d'); LS.set('size', zv); });
  gp.addEventListener('dblclick', () => { zv = 1; LS.set('size', 1); size(); });
  addEventListener('resize', size);
  /* 폰 자리: 맨 위 시계 줄(검은 알약 포함)을 잡고 끌기. 기기마다 따로 기억 */
  root.addEventListener('pointerdown', e => { const k = e.target.closest('.sb,.isl'); if (full() || e.button || !k) return; try { k.setPointerCapture(e.pointerId); } catch (_) {} const b = ph.getBoundingClientRect(); md = { x: e.clientX, y: e.clientY, r: innerWidth - b.right, t: b.top + b.height / 2, mv: false, id: e.pointerId }; });
  root.addEventListener('pointermove', e => { if (!md || e.pointerId !== md.id) return; const dx = e.clientX - md.x, dy = e.clientY - md.y; if (!md.mv) { if (Math.hypot(dx, dy) < 6) return; md.mv = true; ph.classList.add('mv'); try { ph.setPointerCapture(e.pointerId); } catch (_) {} } pp = { r: (md.r - dx) / innerWidth, y: (md.t + dy) / innerHeight }; size(); });
  for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, () => { if (!md) return; if (md.mv) { const b = ph.getBoundingClientRect(); pp = { r: (innerWidth - b.right) / innerWidth, y: (b.top + b.height / 2) / innerHeight }; LS.set('at', pp); swT = Date.now(); } md = null; ph.classList.remove('mv'); });
  const SKY = 'linear-gradient(170deg,#27395e,#6d7fa6 55%,#d9b7b4)';
  function wallCss() {
    const w = S.wall, img = S.wurl || who().img; let url = '';
    try { url = S.wurl ? S.wurl : img ? new URL(img).href.replace(/[()'"\\]/g, encodeURIComponent) : ''; } catch (_) {}
    const pr = ph.clientWidth / (ph.clientHeight || 1), z = (w ? w.z : 100) / 100, r = (w && w.r) || 0;
    return `background-image:${url ? `url('${url}'),` : ''}${SKY};background-size:${r ? (r > pr ? `auto ${100 * z}%` : `${100 * z}% auto`) : 'cover'},cover;background-position:${w ? w.x : 50}% ${w ? w.y : 30}%,center;--wd:${(w ? w.d : 12) / 100}`;
  }
  const wallHtml = () => `<div class="wl" style="${esc(wallCss())}"></div>`;

  let picks = [];
  const pk = say => { picks.push(say); return `data-p="${picks.length - 1}" aria-pressed="${S.pick === say}"`; };
  const on = say => (S.pick === say ? ' k' : '');
  const q = t => '"' + String(t == null ? '' : t).replace(/[*"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160) + '"';
  const tm = v => { const x = String(v || '').match(/^(\d+월 \d+일)\s*(.*)$/); return !x || !x[2] ? v || '' : x[1] === S.today ? x[2] : x[1]; };
  const isToday = v => { const x = String(v || '').match(/^(\d+월 \d+일)/); return x ? x[1] === S.today : !/어제|전$|요일/.test(v || ''); };
  const SV = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const G = { pen: 'M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6M10 14l1-3 8.500-8.500 2 2L13 13z', book: 'M12 6c-2-1.500-5-2-9-1.500v13c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500v-13c-4-.5-7 0-9 1.500zv13', tabs: 'M8 8h12v12H8zM16 8V4H4v12h4', back: 'M15 4l-8 8 8 8', fwd: 'M9 4l8 8-8 8', share: 'M12 15V3M8 6l4-4 4 4M7 10H5v11h14V10h-2', bin: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6' };
  /* 첫 화면(r0)에는 진짜 폰처럼 뒤로 버튼이 없고 맨 아래 막대로 나감 */
  const nav = (l, t, r) => S.sub == null ? `<div class="nv r0"><i></i><b>${t || ''}</b>${r || '<i></i>'}</div>` : `<div class="nv"><button data-a="back" aria-label="뒤로">‹ ${l}</button><b>${t || ''}</b>${r || '<i></i>'}</div>`;
  const sf = ph => `<input class="se" type="search" data-q placeholder="${ph}" aria-label="${ph}">`;
  const tgl = (k, v) => `<button class="tg${v ? ' on' : ''}" data-a="tg" data-v="${k}" role="switch" aria-checked="${!!v}" aria-label="켜고 끄기"></button>`;
  const tabs = (l, k) => `<div class="tb">${l.map(([t, d], i) => `<span class="${i === k ? 'k' : ''}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${t}</span>`).join('')}</div>`;
  const scr = (h, c = '', x = '') => `<div class="sc ${c}">${h}</div>${x}`;
  const row = (say, t, p, r, big) => `<button class="ro x${on(say)}" ${pk(say)}><div><b>${t}</b>${p ? `<span>${p}</span>` : ''}</div>${r ? `<em${big ? ' class="wn"' : ''}>${r}</em>` : ''}</button>`;
  const go2 = (i, t, p, r, big) => `<button class="ro x" data-a="sub" data-v="${i}"><div><b>${t}</b>${p ? `<span>${p}</span>` : ''}</div><em${big ? ' class="wn"' : ''}>${r || ''} ›</em></button>`;
  const lines = t => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
  const inn = (say, t) => `${josa(say, '과', '와')} 그 안에 적힌 ${q(t)}라는 내용`;
  /* 안쪽 내용: 줄마다 따로 고를 수 있음 */
  const more = (t, say, f) => { const l = lines(t); if (l.length) return l.map(x => (f || ((x, s) => `<button class="pad${on(s)}" style="padding-top:5px;padding-bottom:5px" ${pk(s)}>${esc(x)}</button>`))(x, inn(say, x))).join(''); return S.filling ? '<div class="gs" style="text-align:center;padding:18px 0">내용 여는 중<div class="ld" style="color:#8a8a8e"><i></i><i></i><i></i></div></div>' : `${S.msg ? `<div class="er">${esc(S.msg)}</div>` : ''}<button class="big" style="margin-top:14px" data-a="fill">안쪽 내용 보기</button><div class="gs" style="text-align:center">아직 비어 있어요. 한 번 누르면 이 폰에서 비어 있는 곳이 전부 채워져요.</div>`; };
  const rcp = (x, s) => { const m = x.match(/^(.*?)\s+(-?[\d,]+\s*\S{0,3})$/); return `<button class="ro x${on(s)}" ${pk(s)}><div>${esc(m ? m[1] : x)}</div>${m ? `<em class="wn">${esc(m[2])}</em>` : ''}</button>`; };
  const none = '<div class="gs" style="padding-top:20px;text-align:center">비어 있어요</div>';
  const card = l => l.length ? `<div class="cd">${l.join('')}</div>` : none;
  const split = (a, t, f) => { const n = a.filter(x => isToday(x.time)), o = a.filter(x => !isToday(x.time)); return a.length ? (n.length ? `<div class="gh">오늘</div>${card(n.map(f))}` : '') + (o.length ? `<div class="gh">${t}</div>${card(o.map(f))}` : '') : none; };
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);
  /* 아이폰·아이패드는 공유 창(이미지 저장), 컴퓨터는 파일로 내려받기 */
  function savePic(g, cap) {
    const f = new File([g.b], (String(cap || '').replace(/[\\/:*?"<>|\n]/g, ' ').trim().slice(0, 40) || '사진') + '.jpg', { type: 'image/jpeg' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') { perr = '저장 창을 못 열었어요. 사진을 꾹 눌러서 저장해 주세요.'; draw(); } });
    const l = D.createElement('a'); l.href = g.u; l.download = f.name; D.body.appendChild(l); l.click(); l.remove();
  }
  /* 사진은 초점 나간 사진처럼: 그 사진의 색만 번지게 깔고 무엇이 찍혔는지 글로 */
  const shot = x => x.cap && pics.get(pkey(x.cap)), rat = x => { const g = shot(x); return +(g ? Math.max(.5, Math.min(2, g.r)) : turnOf(x) === 'portrait' ? 2 / 3 : 1.5).toFixed(3); };
  const cell = x => { const r = rat(x); return `style="flex:${r} 1 ${Math.round(r * 146)}px;aspect-ratio:${r}"`; };
  const pic = (x, i) => { const g = shot(x); if (g) return `<div class="bp" style="background:url('${g.u}') center/cover"></div>`; const c = Array.isArray(x.c) ? x.c : [], a = hex(c[0], ['#6f7d92', '#a58a73', '#7c9382', '#8b7d9a'][i % 4]), b = hex(c[1], ['#c9d2dd', '#e6d3bd', '#cfdccf', '#d9cfe2'][i % 4]), e = hex(c[2], '#3a3f49'); return `<div class="bp" style="background:linear-gradient(${b},${a})"><i style="background:${e};width:52%;height:56%;left:${14 + (i * 23) % 40}%;top:${24 + (i * 17) % 26}%"></i><i style="background:${b};width:36%;height:34%;left:${(i * 37) % 60}%;top:${(i * 29) % 40}%"></i></div>`; };
  const face = n => esc([...String(n || '?').trim()][0] || '?');
  const P1 = 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2';
  const Q = 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20';

  /* 앱마다 화면 */
  const HUE = ['#3f7de0', '#e2703a', '#3c9d6b', '#8a5cc9', '#c9476b', '#2f9aa8', '#5b6472', '#c4932a'];
  /* ---------- heyday: 폰 주인이 쓰는 사진 SNS. 사진은 사진첩 것을 그대로 씀 ---------- */
  const SI = (d, f) => `<svg viewBox="0 0 24 24" fill="${f || 'none'}" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const SG = { he: '<path d="M12 20C6 15.800 3.500 12.800 3.500 9.300A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 8.500 2.300c0 3.500-2.500 6.500-8.500 10.700z"/>', co: '<path d="M4 5h16v11h-8l-4 4v-4H4z"/>', st: '<path d="M12 3l2.600 6 6.400.5-4.900 4.200 1.500 6.300L12 16.600 6.400 20l1.500-6.300L3 9.500 9.400 9z"/>', ho: '<path d="M4 11l8-7 8 7v9H4z"/>', se: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', pl: '<path d="M12 5v14M5 12h14"/>', be: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>' };
  const NOPE = /캡처|드레싱|욕창|좌골|카테터|도뇨|관장|좌약|방수패드|목욕의자|이동변기|배변|기록 사진|상처|줄자|진단|처방|영수증/;
  const okPic = x => x.cap && !x.hide && !x.del && !NOPE.test(x.cap);
  /* 사진첩과 맞춰서 처음 게시물을 쓰거나, 새로 훔쳐본 뒤 새 글을 덧붙임 */
  async function snsWrite(room, c, me, y) {
    const d = y.d, old = d.sns, pool = arr(d.photo).filter(okPic).slice(0, 40), used = new Set(arr(old && old.posts).map(p => p.cap)), free = pool.filter(p => !used.has(p.cap));
    if (d.old || (!free.length && old)) return null;
    const ask = `롤플레이 캐릭터가 쓰는 사진 SNS "${HEY}"의 게시물을 쓰는 작가야. [정리한 자료]의 사실, 관계, 말투를 지켜. 없던 큰 사건은 지어내지 말고, 성적인 내용은 쓰지 마. 누구 계정에나 있을 뻔한 감성 문구 말고 이 사람만 쓸 글로. JSON 하나만 답해.
아이디(id, ids, com의 id)는 전부 영어 소문자, 숫자, 점, 밑줄로만. 이름, 직업, 별명, 버릇에서 따온 진짜 사람 아이디처럼. 이미 정해진 아이디는 그대로 써. 글과 댓글은 한국어.
형식: {"id":"폰 주인 아이디","bio":"소개 1~2줄(\\n)","job":"직함 짧게","priv":비공개면 true,"fer":팔로워 수,"fing":팔로잉 수,"ids":{"이름":"아이디"},"hl":[{"t":"모아둔 주제 2~4자","p":[사진 번호]}],"posts":[{"by":"me 폰 주인 / you 상대","n":사진 번호,"text":"글 1~2문장","time":"12월 25일 오전 10:20","place":"","likes":하트 수,"close":친한 친구만 보는 글이면 true,"draft":써 놓고 안 올린 글이면 true,"note":"draft일 때만. 왜 못 올렸는지 짧게","sv":폰 주인이 저장해 둔 글이면 true,"com":[{"id":"아이디","t":"댓글","likes":0,"re":답글이면 true}]}]}
사진은 아래 번호로만 골라. 한 사진은 한 번만. 비슷한 사진은 제일 나은 것 하나만. 사진에 안 어울리는 글은 쓰지 마. 시각은 그 사진을 찍은 때와 같거나 조금 뒤, 지금보다 뒤는 안 돼.
댓글은 가족, 친구, 동료, 상대가 그 사람 말투로 짧게 주고받아. 폰 주인 답글도 섞어. 글마다 1~6개, draft는 0개. 하트 수는 이 사람 친구 수에 맞게. SNS를 싫어하거나 안 할 사람이면 글은 적게, 안 올린 글과 저장한 글을 많이.
${old ? `이어서 쓰는 중이야. 새 글만 1~3개 써. [이미 있는 게시물]과 같은 말, 같은 농담은 다시 쓰지 마. hl, bio는 바꿀 게 없으면 빼.` : `처음 쓰는 거야. posts는 폰 주인이 올린 글 7~11개, 상대가 올린 글 3~4개, 안 올린 글 3~4개. 사진이 모자라면 있는 만큼만.`}`;
    const src = `[폰 주인]\n${c}\n\n[상대]\n${me}\n\n[지금]\n${d.now}\n\n[정리한 자료]\n${y.plan || ''}${old ? `\n\n[정해진 아이디]\n폰 주인 ${old.id}, ${JSON.stringify(old.ids || {})}\n\n[이미 있는 게시물]\n${arr(old.posts).slice(0, 25).map(p => `${p.by} ${p.draft ? '(안 올림) ' : ''}${p.text}`).join('\n')}` : ''}\n\n[쓸 수 있는 사진]\n${(old ? free : pool).map((p, i) => `${i + 1}. ${p.time} | ${p.place || ''} | ${p.cap}`).join('\n')}`;
    const r = await claude(ask, src, new AbortController().signal, restBy(), true); let o; try { o = JSON.parse(r.text.slice(r.text.indexOf('{'), r.text.lastIndexOf('}') + 1)); } catch (_) { throw new Error('게시물이 만들어지다 말았어요. 다시 눌러주세요.'); }
    const P = old ? free : pool, seen = new Set(), eng = t => String(t || '').toLowerCase().replace(/[^a-z0-9._]/g, '');
    o.id = eng(o.id) || (old && old.id) || 'me.' + hid(c).slice(0, 4); o.ids = Object.fromEntries(Object.entries(o.ids || {}).map(([k, v]) => [k, eng(v)]).filter(x => x[1]));
    o.posts = arr(o.posts).filter(p => P[p.n - 1] && !seen.has(p.n) && seen.add(p.n) && p.text).map(({ n, ...p }) => ({ ...p, by: p.by === 'you' ? 'you' : 'me', cap: P[n - 1].cap, com: arr(p.com).map(x => ({ ...x, id: eng(x.id) || 'friend' })) }));
    if (!o.posts.length) { if (old) return null; throw new Error('올릴 만한 사진을 못 골랐어요. 다시 눌러주세요.'); }
    if (o.hl) o.hl = arr(o.hl).map(h => ({ t: h.t, p: arr2(h.p).map(n => (P[n - 1] || {}).cap).filter(Boolean) })).filter(h => h.p.length); if (old && !(o.hl || []).length) delete o.hl;
    return { o, cost: price(r, restBy()) };
  }
  async function snsFill(room, y0) {
    if (S.sns) return; if (!ckey()) { S.app = 'set'; S.sub = 'key'; return draw(); }
    S.sns = true; S.snsE = ''; draw();
    try {
      const me = (S.info && S.info.me.name) || '상대', r = await snsWrite(room, y0.who, me, y0);
      if (r) { const st = saved(room), z = st.find(z => z.t === y0.t && z.who === y0.who); if (!z) throw new Error('폰이 바뀌었어요. 다시 눌러주세요.'); const was = JSON.parse(JSON.stringify(z)); z.d.sns = mixSns(z.d.sns, r.o, z.d.now); z.nw = [...new Set([...arr2(z.nw), ...fresh(z.d, was)])]; z.u = Math.max(Date.now(), (z.u || 0) + 1); z.cost = (z.cost || 0) + r.cost; if (!keep(room, st)) throw new Error('이 기기 저장 공간이 꽉 차서 저장을 못 했어요.'); soon(room); }
    } catch (e) { if (S.room === room) S.snsE = e.message; }
    S.sns = false; draw();
  }
  const V = {
    sns(d) {
      const z = d.sns, c = who(), me = S.info.me || {};
      if (!z || !arr(z.posts).length) return scr(`<div class="hd-w"><b>${HEY}</b></div><div style="text-align:center;padding:120px 30px 0">${S.sns ? '<b>게시물 불러오는 중</b><div class="ld" style="color:#8a8a8e;margin-top:8px"><i></i><i></i><i></i></div>' : `<b style="font-size:17px">아직 안 열어 본 앱이에요</b><p class="gs" style="padding:8px 0 16px">사진첩에 있는 사진으로 ${esc(c.name)}의 게시물과 댓글을 만들어요. 크레딧이 조금 들어요.</p><button class="big" data-a="snsgo">열어 보기</button>`}${S.snsE ? `<div class="er">${esc(S.snsE)}</div>` : ''}</div>`);
      const P = arr(z.posts), youId = (z.ids || {})[me.name] || 'you', idOf = p => (p.by === 'you' ? youId : z.id), pho = cap => arr(d.photo).find(x => x.cap === cap) || { cap }, ph1 = cap => { const x = pho(cap); return pic(x, Math.max(0, arr(d.photo).indexOf(x))); };
      const av = (id, k = '') => { const w = id === z.id ? 'me' : id === youId ? 'you' : '', a = w && (z.av || {})[w], g = a && shot(pho(a.p)), u = w === 'me' ? c.img : w === 'you' ? me.img : ''; return `<i class="hd-a ${k}" style="${g ? `background:url('${g.u}') ${a.x}% ${a.y}%/${a.s}%` : u ? `background:url('${esc(u)}') 50% 20%/cover` : `background:${HUE[(parseInt(hid(id).slice(-4), 36) || 0) % 8]}`}">${g || u ? '' : esc(id[0] || '?')}</i>`; };
      const live = P.map((p, i) => [p, i]).filter(x => !x[0].draft), at = s => { const n = past(d.now, d.now), t = past(s, d.now), m = n - t; return n == null || t == null || m < 0 ? tm(s) : m < 2 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : m < 10080 ? Math.floor(m / 1440) + '일 전' : tm(s); };
      const bar = k => `<div class="hd-t">${[['', 'ho', '홈'], ['ex', 'se', '찾기'], ['dr', 'pl', '안 올린 글'], ['no', 'be', '알림']].map(([v, g, n]) => `<button data-a="hd" data-v="${v}" aria-label="${n}">${SI(SG[g], k === v && v !== 'ex' ? 'currentColor' : '')}${v === 'dr' && S.nw.sns && S.nw.sns.has('dr') ? '<i class="hd-z"></i>' : ''}</button>`).join('')}<button data-a="hd" data-v="me" aria-label="프로필">${av(z.id)}</button></div>`;
      const say = p => `${HEY}에 ${p.draft ? '써 놓고 안 올린' : '올라온'} ${p.by === 'you' ? me.name + '의 ' : ''}글 ${q(p.text)}`, txt = t => esc(t).replace(/([@#][\w.가-힣]+)/g, '<span class="hd-l">$1</span>');
      const com = (x, p) => { const s = `${HEY} 글 ${q(p.text)}에 ${x.id}가 단 댓글 ${q(x.t)}`; return `<button class="hd-c${x.re ? ' re' : ''}${on(s)}" ${pk(s)}>${av(x.id)}<span><b>${esc(x.id)}</b> ${txt(x.t)}<em>답글 달기</em></span><u>♥<br>${num(x.likes) || ''}</u></button>`; };
      const post = ([p, i], full) => { const x = pho(p.cap), cs = arr(p.com), s = say(p), v = `data-a="sub" data-v="p${i}"`; return `<div class="hd-p"><button data-a="hd" data-v="${p.by === 'you' ? 'you' : 'me'}">${av(idOf(p))}</button><button ${v}><b>${esc(idOf(p))}</b><em>${esc([p.draft ? '올리지 않음' : at(p.time), p.close ? '친한 친구만' : p.place].filter(Boolean).join(' · '))}</em></button></div><button class="hd-i" ${v} style="aspect-ratio:${full ? rat(x) : Math.max(.8, Math.min(1.5, rat(x)))}">${ph1(p.cap)}</button><div class="hd-b"><span class="k">${SI(SG.he, 'currentColor')}${num(p.likes)}</span><span>${SI(SG.co)}${cs.length}</span><i></i><s${p.sv ? ' class="k"' : ''}>${SI(SG.st, p.sv ? 'currentColor' : '')}</s></div><button class="hd-x${on(s)}" ${pk(s)}><b>${esc(idOf(p))}</b> ${txt(p.text)}</button>${full ? '' : cs.length > 1 ? `<button class="hd-m" ${v}>댓글 ${cs.length}개 모두 보기</button>` : ''}${(full ? cs : cs.slice(0, 1)).map(y => com(y, p)).join('')}`; };
      const grid = l => l.length ? `<div class="hd-g">${l.map(([p, i]) => `<button data-a="sub" data-v="p${i}" aria-label="${esc(p.text)}">${ph1(p.cap)}<span>♥ ${num(p.likes)}</span></button>`).join('')}</div>` : none;
      const v = String(S.sub == null ? '' : S.sub), hd = (t, r = '') => `<div class="hd-h"><button data-a="back" aria-label="뒤로">‹</button><b>${t}</b><em>${r}</em></div>`;
      if (/^p\d+$/.test(v) && P[+v.slice(1)]) { const p = P[+v.slice(1)]; return scr(hd(p.draft ? '안 올린 글' : '게시물') + post([p, +v.slice(1)], true) + (p.draft && p.note ? `<div class="hd-n">${esc(p.note)}</div>` : '') + '<div style="height:26px"></div>', 'hd'); }
      if (v === 'ex') return scr(hd('찾기') + grid(live), 'hd tbd', bar(v));
      if (v === 'dr') { const l = P.map((p, i) => [p, i]).filter(x => x[0].draft); return scr(hd('안 올린 글', '나만 보임') + (l.map(([p, i]) => `<button class="hd-d" data-a="sub" data-v="p${i}"><div>${ph1(p.cap)}</div><span>${esc(p.text)}<em>${esc(p.note || tm(p.time))}</em></span></button>`).join('') || none), 'hd tbd', bar(v)); }
      if (v === 'no') { const l = live.filter(x => x[0].by !== 'you').flatMap(([p, i]) => arr(p.com).filter(x => x.id !== z.id).map(x => [x, p, i])).slice(0, 40); return scr(hd('알림') + (l.map(([x, p, i]) => `<button class="hd-d s" data-a="sub" data-v="p${i}">${av(x.id)}<span><b>${esc(x.id)}</b>님이 댓글을 남겼습니다: ${esc(x.t)}<em>${esc(at(p.time))}</em></span><div>${ph1(p.cap)}</div></button>`).join('') || none), 'hd tbd', bar(v)); }
      if (/^(me|you|cl|sv)$/.test(v)) {
        const you = v === 'you', mine = live.filter(x => (x[0].by === 'you') === you), n = P.filter(p => p.draft).length, id = you ? youId : z.id;
        const l = v === 'cl' ? live.filter(x => x[0].close && x[0].by !== 'you') : v === 'sv' ? live.filter(x => x[0].sv) : mine;
        return scr(hd(esc(id), !you && z.priv !== false ? '비공개 계정' : '') + `<div class="hd-u">${av(id, 'g')}<div><b>${mine.length}</b>게시물</div><div><b>${you ? num(z.yfer) || num(z.fer) * 4 : num(z.fer)}</b>팔로워</div><div><b>${you ? num(z.yfing) || num(z.fing) : num(z.fing)}</b>팔로잉</div></div><div class="hd-o"><b>${esc(you ? me.name : c.name)}</b> ${esc(you ? z.yjob || '' : z.job || '')}<br>${txt((you ? z.ybio : z.bio) || '').replace(/\n/g, '<br>')}</div><div class="hd-s">${you ? '<span>팔로잉</span>' : `<span>프로필 편집</span><button data-a="hd" data-v="dr">안 올린 글 ${n}</button>`}</div>`
          + (!you && arr(z.hl).length ? `<div class="hd-r q">${arr(z.hl).map(h => { const i = P.findIndex(p => p.cap === h.p[0] && !p.draft); return `<button${i < 0 ? ' disabled' : ` data-a="sub" data-v="p${i}"`}><i>${ph1(h.p[0])}</i>${esc(h.t)}</button>`; }).join('')}</div>` : '')
          + (you ? '' : `<div class="hd-k">${[['me', '게시물'], ['cl', '친한 친구'], ['sv', '저장됨']].map(([k, t]) => `<button data-a="hd" data-v="${k}"${k === v ? ' class="k"' : ''}>${t}</button>`).join('')}</div>`) + grid(l), 'hd tbd', bar(v));
      }
      const ring = []; for (const [p, i] of live) { const id = idOf(p); if (ring.length < 2 && !ring.some(x => x[0] === id)) ring.push([id, i]); } for (const h of arr(z.hl).slice(0, 4)) { const i = P.findIndex(p => p.cap === h.p[0] && !p.draft); if (i >= 0) ring.push([h.t, i, h.p[0]]); }
      return scr(`<div class="hd-w"><b>${HEY}</b><button data-a="hd" data-v="no" aria-label="알림">${SI(SG.co)}</button></div><div class="hd-r">${ring.map(([t, i, cp]) => `<button data-a="sub" data-v="p${i}"><i>${cp ? ph1(cp) : ph1(P[i].cap)}</i>${esc(t === z.id ? '내 스토리' : t)}</button>`).join('')}</div>` + live.slice(0, 25).map(x => post(x)).join('<div style="height:14px"></div>'), 'hd tbd', bar(''));
    },
    msg(d) {
      const a = arr(d.msg), m = a[S.sub];
      if (!m) return scr(nav('', '') + `<div class="lt">${label('msg')}</div>${sf('검색')}` + (a.map((m, i) => { const l = arr(m.lines).slice(-1)[0] || {}; return `<button class="li" data-a="sub" data-v="${i}"><div class="av">${face(m.name)}</div><div><b>${esc(m.name)}</b><small class="one">${m.draft ? `<span class="red">쓰던 말: </span>${esc(m.draft)}` : esc(l.t)}</small></div><em>${esc(tm(l.time))} ›</em></button>`; }).join('') || none));
      const ls = arr(m.lines); let last = '';
      const body = ls.map((l, i) => { const s = `${q(m.name)}${d.old ? ' 앞으로 된 편지' : '(이)라고 저장된 메시지방'}에서 ${l.me ? '{C}가 보낸' : '{C}가 받은'} ${q(l.t)}라는 말`, n = ls[i + 1], t = tm(l.time), h = t && t !== last && (i === 0 || i % 3 === 0) ? `<div class="tt">${esc(l.time)}</div>` : ''; last = t; return `${h}<button class="bu${l.me ? ' m' : ''}${!n || !!n.me !== !!l.me ? ' t' : ''}${on(s)}" ${pk(s)}>${esc(l.t)}</button>`; }).join('');
      const s = m.draft && `${q(m.name)}에게 썼다가 못 보낸 ${q(m.draft)}라는 말`;
      return scr(`<div class="nv" style="height:80px;background:#f9f9fb;border-bottom:.5px solid #d3d3d6"><button data-a="back" aria-label="뒤로" style="font-size:30px">‹</button><button data-a="sheet" data-v="ren" style="flex:1;text-align:center;height:auto;color:#000;font-size:12.500px" title="저장된 이름 바꾸기"><div class="av" style="margin:0 auto 2px">${face(m.name)}</div>${esc(m.name)} <span style="color:#a5a5aa">›</span></button><i></i></div>${body}${ls.length && ls[ls.length - 1].me ? '<div class="tt" style="text-align:right;margin-right:20px">읽음</div>' : ''}${m.draft ? `<button class="tt${on(s)}" style="display:block;margin:16px auto 0;padding:5px 12px;border-radius:12px;background:#f0f0f3" ${pk(s)}>쓰다 만 말이 남아 있어요 · 고르기</button>` : ''}<div style="height:96px"></div>`, '', `<div class="ip"><textarea id="mi" rows="${m.draft && m.draft.length > 17 ? 2 : 1}" aria-label="메시지 쓰기" placeholder="${d.old ? '편지에 한 줄 보태기' : '메시지'}">${esc(m.draft)}</textarea><button data-a="send" aria-label="보내버리기">↑</button></div>`);
    },
    talk(d) {
      const a = arr(d.talk), m = a[S.sub];
      if (!m) return scr(nav('', '') + `<div class="lt">채팅</div>` + (a.map((m, i) => { const l = arr(m.lines).slice(-1)[0] || {}; return `<button class="li" data-a="sub" data-v="${i}"><div class="av" style="border-radius:16px">${face(m.name)}</div><div><b>${esc(m.name)}</b><small class="one">${esc(l.t)}</small></div><em>${esc(tm(l.time))}</em></button>`; }).join('') || none));
      let w = '';
      return scr(nav('', esc(m.name)) + arr(m.lines).map(l => { const me = !!l.me || l.who === who().name, s = `단톡방 ${q(m.name)}에서 ${me ? '{C}가' : q(l.who) + '이(가)'} 한 ${q(l.t)}라는 말`, h = !me && l.who !== w ? `<div class="wh">${esc(l.who)}</div>` : ''; w = me ? '' : l.who; return `${h}<button class="bu${me ? ' m' : ''}${on(s)}" ${pk(s)}>${esc(l.t)}</button>`; }).join(''), 'tk');
    },
    ai(d) {
      const a = arr(d.ai), m = a[S.sub];
      if (!m) return scr(nav('', '') + '<div class="lt">AI 상담</div><div class="gs">지난 대화</div>' + card(a.map((m, i) => `<button class="ro x" data-a="sub" data-v="${i}"><div><b>${esc(m.title)}</b><span class="one">${esc((arr(m.lines)[0] || {}).t)}</span></div><em>${esc(tm(m.time))}</em></button>`)), 'gb');
      return scr(nav('', esc(m.title)) + arr(m.lines).map(l => { const s = `AI 상담 앱에서 ${l.me ? '{C}가 AI에게 털어놓은' : 'AI가 {C}에게 답한'} ${q(l.t)}라는 말`; return `<button class="bu${l.me ? ' m' : ''}${on(s)}" style="margin-top:9px${l.me ? '' : ';background:none;max-width:92%'}" ${pk(s)}>${esc(l.t)}</button>`; }).join(''));
    },
    call(d) {
      const a = arr(d.call), x = a[S.sub], kind = x => ({ in: '받은 전화', out: '건 전화', miss: '부재중 전화' }[x.dir] || '통화');
      if (x) {
        const s = d.old ? `${q(x.name)}을(를) 만난 기록` : `${q(x.name)}(이)라고 저장된 사람과의 ${x.time || ''} ${kind(x)} 기록`, me = who().name, miss = x.dir === 'miss' && !d.old, rest = a.filter(o => o !== x && o.name === x.name);
        const say = (l, s) => { const m = l.match(/^([^:：]{1,24})[:：]\s*(.+)$/), mine = m && (m[1].trim() === me || me.endsWith(m[1].trim()) || m[1].trim() === '나'); return `<button class="bu${mine ? ' m' : ''}${on(s)}" style="margin-top:7px" ${pk(s)}>${esc(m ? m[2] : l)}</button>`; };
        return scr(nav(d.old ? '뒤로' : '최근 통화', '') + `<div style="text-align:center;padding:4px 18px 16px"><div class="av" style="width:88px;height:88px;line-height:88px;font-size:36px;margin:0 auto 10px">${face(x.name)}</div><b style="font-size:25px">${esc(x.name)}</b></div>` + card([row(s, `<span style="font-size:16px;color:${miss ? '#ff3b30' : '#000'}">${d.old ? '만난 날' : kind(x)}</span>`, esc(x.time), miss ? '' : esc(x.len))]) + `<div style="background:#fff;margin:14px 16px 18px;border-radius:16px;padding:12px 0 16px"><div class="gs" style="padding:0 15px 4px">${d.old ? '나눈 말' : miss ? '음성 메시지' : '통화 녹음 · 글로 보기'}</div>${more(x.more, s, say)}</div>` + (rest.length ? `<div class="gh">${d.old ? '다른 날' : '다른 통화'}</div>` + card(rest.map(o => go2(a.indexOf(o), d.old ? esc(o.len) : kind(o), '', esc(tm(o.time))))) : ''), 'gb');
      }
      return scr(nav('', '') + `<div class="lt">${d.old ? label('call') : '최근 통화'}</div>` + (a.map(x => { const n = { in: '받은 전화', out: '건 전화', miss: '부재중 전화' }[x.dir] || '통화'; return `<button class="li" data-a="sub" data-v="${a.indexOf(x)}"><div class="av">${face(x.name)}</div><div><b class="${x.dir === 'miss' ? 'red' : ''}">${esc(x.name)}</b><small>${esc(d.old ? x.len : n + (x.len && x.dir !== 'miss' ? ' · ' + x.len : ''))}</small></div><em>${esc(tm(x.time))} ›</em></button>`; }).join('') || none), d.old ? '' : 'tbd', d.old ? '' : tabs([['즐겨찾기', 'm12 4 2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.600-4.900 2.600.9-5.500-4-3.900 5.600-.8z'], ['최근 통화', P1], ['연락처', 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 20a7 6 0 0 1 14 0'], ['키패드', 'M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M6 18h.01M12 18h.01M18 18h.01']], 1));
    },
    memo(d) {
      const a = arr(d.memo), x = a[S.sub];
      if (x) { const s = `${label('memo')}에 적힌 ${q((x.title ? x.title + ' - ' : '') + (x.body || ''))}라는 글${x.cut ? `과, 줄을 그어 지운 ${q(x.cut)}라는 문장` : ''}`; return scr(nav('메모', '') + `<div class="tt">${esc(x.time)}</div><button class="pad${on(s)}" ${pk(s)}><b style="font-size:25px;display:block;margin-bottom:6px">${esc(x.title)}</b>${esc(x.body)}${x.cut ? `\n<s>${esc(x.cut)}</s>` : ''}</button>`); }
      return scr(nav('', '') + `<div class="lt">${label('memo')}</div>${sf('검색')}` + split(a, '이전', x => `<button class="ro" data-a="sub" data-v="${a.indexOf(x)}"><b>${esc(x.title)}</b><span class="one">${esc(tm(x.time))}　${esc(String(x.body || '').replace(/\s+/g, ' '))}</span></button>`) + '<div style="height:50px"></div>', 'gb', `<div class="bt"><div class="tl" style="color:#d79b00"><i style="width:25px"></i><small>${a.length}개의 메모</small><button data-a="sheet" data-v="memo" aria-label="메모 남기기">${SV(G.pen)}</button></div></div>`);
    },
    photo(d) {
      const a = arr(d.photo), x = S.sub === 'hide' || S.sub === 'del' ? null : a[S.sub], hid = S.sub === 'hide' || S.from === 'hide';
      const st = x => { const k = pkey(x.cap); return shot(x) ? 'ok' : NOW.has(k) ? 'now' : PQ.some(j => j.k === k) ? 'wait' : ''; };
      const er = perr ? `<div class="er">${esc(perr)}</div>` : '';
      if (x) {
        const s = `${label('photo')}${x.hide ? '의 가려진 항목에 숨겨 둔' : '에 있는'} ${q(x.cap)} ${d.old ? '물건' : '사진'}`, t = st(x);
        return scr(nav('', esc([x.place, tm(x.time)].filter(Boolean).join(' · ')), `<button data-a="pdel" aria-label="사진 지우기" style="display:flex;align-items:center;justify-content:flex-end">${SV(G.bin)}</button>`) + `<div style="position:relative;width:100%;aspect-ratio:${rat(x)}">${shot(x) ? `<img src="${shot(x).u}" alt="${esc(x.cap)}" style="display:block;width:100%;height:100%;object-fit:cover;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto">` : pic(x, a.indexOf(x))}${t === 'now' || t === 'wait' ? `<div class="wt">${t === 'now' ? '사진 뽑는 중' : '차례 기다리는 중'}<div class="ld"><i></i><i></i><i></i></div></div>` : ''}</div>${er}${t ? '' : '<button class="big" data-a="shoot" style="margin-top:12px">실사 사진으로 보기</button>'}<button class="pad${on(s)}" style="padding-top:14px" ${pk(s)}>${esc(x.cap)}</button>${t === 'ok' ? '<button class="big" data-a="psave" style="margin-top:12px">사진 저장</button><button class="big g" style="background:#f2f2f7" data-a="aswall">배경화면으로 쓰기</button><button class="big g" style="background:#f2f2f7" data-a="reshoot">다시 뽑기</button>' : ''}`);
      }
      const del = S.sub === 'del', gone = a.filter(x => x.del);
      if (del) return scr(nav('사진', '최근 삭제된 항목') + `<div class="gs" style="padding:8px 18px 12px">누르면 사진첩으로 되돌아가요.</div><div class="th">${gone.map(x => `<button ${cell(x)} data-a="undel" data-v="${a.indexOf(x)}" aria-label="되돌리기">${pic(x, a.indexOf(x))}</button>`).join('')}</div>${gone.length ? '' : none}`);
      const l = a.filter(x => !!x.hide === hid && !x.del), h = a.filter(x => x.hide && !x.del).length, todo = l.filter(x => !st(x)), busy = l.filter(x => /now|wait/.test(st(x))).length;
      const btn = busy ? `<div class="pr"><span>실사로 뽑는 중 · ${busy}장 남음</span><button data-a="shstop">그만</button></div>` : todo.length ? `<div class="pr"><span>실사 사진 ${l.length - todo.length}/${l.length}장</span><button data-a="shall">전부 실사로</button></div>` : '';
      return scr(nav('', hid ? '가려진 항목' : '') + (hid ? '' : `<div class="lt">${label('photo')}</div>`) + btn + er + `<div class="th">${l.map(x => { const t = st(x); return `<button ${cell(x)} data-a="sub" data-v="${a.indexOf(x)}" aria-label="${esc(x.cap)}">${pic(x, a.indexOf(x))}${t === 'ok' ? '' : `<span>${esc(x.cap)}</span>`}${t === 'now' ? '<div class="wt"><div class="ld"><i></i><i></i><i></i></div></div>' : ''}</button>`; }).join('')}</div>` + (hid ? '' : `<div class="gh" style="padding:18px 18px 4px">기타</div><button class="li" data-a="sub" data-v="hide"><div>가려진 항목</div><em>${h} ›</em></button><button class="li" data-a="sub" data-v="del"><div>최근 삭제된 항목</div><em>${gone.length} ›</em></button>`), hid ? '' : 'tbd', hid ? '' : tabs([['보관함', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4'], ['모음', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'], ['검색', Q]], 0));
    },
    search(d) {
      const a = arr(d.search), fav = arr(d.fav), f = x => { const i = a.indexOf(x); return `<button class="ro" data-a="sub" data-v="p${i}"><b style="font-weight:500">${esc(x.q)}</b><span class="one">${esc(tm(x.time))}${x.read ? '　' + esc(x.read) : ''}</span></button>`; };
      if (d.old) return scr(nav('', '알아본 것') + card(a.map(x => row(`남몰래 알아본 것 중 ${q(x.q)}라는 내용`, esc(x.q), esc(x.body), esc(tm(x.time))))), 'gb');
      const v = String(S.sub == null ? '' : S.sub), bar = (t, bk) => `<div class="bt"><button class="ad" data-a="sub" data-v="hist">${t}</button><div class="tl"><button data-a="${bk ? 'back' : 'home'}" aria-label="뒤로">${SV(G.back)}</button><span style="color:#c2c2c7">${SV(G.fwd)}</span><button data-a="sub" data-v="hist" aria-label="방문 기록">${SV(G.book)}</button><button data-a="sub" data-v="tabs" aria-label="탭">${SV(G.tabs)}</button></div></div>`, sp = '<div style="height:112px"></div>';
      if (v === 'hist') { const l = a.filter(x => !x.del); return scr(nav('인터넷', '방문 기록') + sf('방문 기록 검색') + split(l, '이전', f), 'gb'); }
      if (v === 'tabs') { const l = a.filter(x => x.del); return scr(nav('인터넷', '탭') + `<div class="gh">최근에 닫은 탭</div>${card(l.map(f))}<div class="gh">열어 둔 탭</div>${card(a.filter(x => !x.del).slice(0, 3).map(f))}`, 'gb'); }
      const m = v.match(/^([pf])(\d+)$/), x = m && (m[1] === 'p' ? a : fav)[+m[2]];
      if (x && m[1] === 'p') { const s = `${x.del ? '닫아서 지웠지만 아직 남아 있던' : '검색 기록에 있는'} ${q(x.q)}라는 검색어`, s2 = x.read && `인터넷에서 ${q(x.q)}을(를) 검색해 읽은 ${q(x.read)}라는 글`; return scr(`<div style="padding:16px 18px 0"><button class="se${on(s)}" style="width:100%;margin:0 0 6px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" ${pk(s)}>${esc(x.q)}</button><div style="display:flex;gap:18px;font-size:14px;color:#6c6c73;border-bottom:1px solid #e2e2e5;padding:6px 2px 9px"><b style="color:#0a7aff">전체</b><span>글</span><span>이미지</span><span>질문</span></div></div>${x.read ? `<button class="pad${on(s2)}" style="padding-top:16px;white-space:normal" ${pk(s2)}><span style="font-size:13px;color:#6c6c73;display:block">읽은 글 · ${esc(tm(x.time))}</span><b style="font-size:20px;line-height:1.300;color:#1a56b8;display:block;margin:3px 0 7px">${esc(x.read)}</b>${esc(x.body)}</button>` : none}${a.filter(o => o !== x && !o.del).slice(0, 3).length ? `<div class="gh" style="font-size:16px;padding-top:12px;border-top:8px solid #f2f2f7">다른 검색어</div>${a.filter(o => o !== x && !o.del).slice(0, 3).map(o => `<button class="li" data-a="sub" data-v="p${a.indexOf(o)}"><div>${esc(o.q)}</div><em>›</em></button>`).join('')}` : ''}${sp}`, '', bar(esc(x.q), 1)); }
      if (x) { const s = `인터넷 즐겨찾기 ${q(x.name)}에서 마지막으로 본 ${q(x.note)}라는 내용`; return scr(`<div style="padding:26px 18px 16px;background:${HUE[+m[2] % 8]};color:#fff;font-size:24px;font-weight:700">${esc(x.name)}</div><button class="pad${on(s)}" style="padding-top:18px" ${pk(s)}><span style="font-size:13px;color:#6c6c73;display:block">마지막으로 본 것</span><b>${esc(x.note)}</b></button>${more(x.more, s)}${sp}`, '', bar(esc(x.name), 1)); }
      return scr(`<div style="height:14px"></div>${fav.length ? `<div class="gh">즐겨찾기</div><div class="fv">${fav.slice(0, 8).map((x, i) => `<button data-a="sub" data-v="f${i}"><i style="background:${HUE[i % 8]}">${face(x.name)}</i>${esc(x.name)}</button>`).join('')}</div>` : ''}<div class="gh">최근 검색</div>${card(a.filter(x => !x.del).slice(0, 5).map(f))}${sp}`, 'gb', bar('검색 또는 주소 입력'));
    },
    cal(d) {
      const y = arr(d.cal)[S.sub], sy = y && `${label('cal')}에 적힌 ${y.day || ''} ${q(y.title)} 일정`;
      if (y) return scr(nav(label('cal'), '') + `<button class="pad${on(sy)}" ${pk(sy)}><b style="font-size:25px;display:block">${esc(y.title)}</b><span style="color:#6c6c73">${esc(y.day)}</span>${y.note ? `<br>${esc(y.note)}` : ''}</button><div class="gh" style="padding-top:10px;border-top:.5px solid #e2e2e5">메모</div>${more(y.more, sy)}`);
      const a = arr(d.cal), m = String(d.now || '').match(/(\d+)월 (\d+)일\s*([일월화수목금토])?/), day = m && m[3] ? '일월화수목금토'.indexOf(m[3]) : -1; let g = '';
      if (m && day >= 0) { const M = +m[1], n = +m[2], f = ((day - (n - 1)) % 7 + 7) % 7, len = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][M - 1] || 31, hit = new Set(a.map(x => String(x.day || '').match(/(\d+)월 (\d+)일/)).filter(x => x && +x[1] === M).map(x => +x[2])); g = `<div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;padding:0 8px;font-size:18px;line-height:37px">${[...'일월화수목금토'].map(x => `<span style="font-size:12px;line-height:22px;color:#6c6c73">${x}</span>`).join('')}${'<span></span>'.repeat(f)}${Array.from({ length: len }, (_, i) => i + 1).map(k => `<span style="height:47px;border-top:.5px solid #e2e2e5;position:relative;${[0, 6].includes((f + k - 1) % 7) ? 'color:#8a8a8e' : ''}">${k === n ? `<b style="display:inline-block;width:35px;height:35px;line-height:35px;margin-top:1px;border-radius:50%;background:#f0392f;color:#fff">${k}</b>` : k}${hit.has(k) ? '<i style="position:absolute;left:50%;bottom:4px;width:5px;height:5px;margin-left:-2px;border-radius:50%;background:#a5a5aa"></i>' : ''}</span>`).join('')}</div>`; }
      return scr(nav('', '') + `<div class="lt">${m ? m[1] + '월' : label('cal')}</div>${g}<div style="border-top:.5px solid #c6c6c8;margin-top:4px;padding-top:6px">${a.map((x, i) => { return `<button class="li" data-a="sub" data-v="${i}"><span style="flex:none;width:4px;align-self:stretch;border-radius:2px;background:${['#ff9f0a', '#0a7aff', '#34c759', '#af52de'][i % 4]}"></span><div><b>${esc(x.title)}</b><small>${esc(x.note)}</small></div><em>${esc(x.day)} ›</em></button>`; }).join('') || none}</div>`);
    },
    pay(d) {
      const a = arr(d.pay), x = a[S.sub], s = x && `${label('pay')}에 남은 ${q(x.name)} ${x.won || ''} 기록`;
      if (x) return scr(nav(label('pay'), '') + `<button class="${on(s)}" style="display:block;width:calc(100% - 32px);margin:0 16px;border-radius:14px;text-align:center;padding:12px 0 18px" ${pk(s)}><div class="av" style="width:62px;height:62px;line-height:62px;font-size:26px;margin:0 auto 8px">${face(x.name)}</div><b style="font-size:36px">${esc(x.won)}</b><br><span style="font-size:17px">${esc(x.name)}</span><br><span style="color:#6c6c73">${esc(x.time)}</span></button>` + (lines(x.more).length ? `<div class="gh">${d.old ? '적어 둔 것' : '영수증'}</div><div class="cd">${more(x.more, s, rcp)}<div class="ro x"><b>합계</b><b>${esc(x.won)}</b></div></div>` : more('', s)) + (x.note ? `<div class="gh">메모</div>` + card([row(`${label('pay')}의 ${q(x.name)} 결제에 붙은 ${q(x.note)}라는 메모`, esc(x.note))]) : ''), 'gb');
      return scr(nav('', '') + (d.old ? `<div class="lt">장부</div>` : `<div style="margin:0 18px 20px;height:196px;border-radius:16px;background:linear-gradient(135deg,#2b3442,#5d6d83);color:#fff;padding:18px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 5px 14px #0003"><b>생활비 카드</b><span>${esc(who().name)}</span></div>`) + `<div class="gh">${d.old ? '나간 돈' : '최근 거래'}</div>` + card(a.map((x, i) => go2(i, esc(x.name), esc([tm(x.time), x.note].filter(Boolean).join(' · ')), esc(x.won), 1))), 'gb');
    },
    video(d) {
      const v = arr(d.video)[S.sub], sv = v && `${d.old ? '읽고 본 것 목록에 있는' : '영상 시청 기록에 있는'} ${q(v.title)}라는 제목`, com = (l, s) => { const m = l.match(/^((?:지운 )?댓글|감상)\s*[:：]\s*(.+)$/); return m ? `<div class="gh" style="border-top:8px solid #f2f2f7;padding-top:12px;margin-top:10px">${m[1] === '댓글' ? '내 댓글' : m[1]}</div><button class="li${on(s)}" ${pk(s)}><div class="av">${face(who().name)}</div><div>${m[1][0] === '지' ? `<s>${esc(m[2])}</s>` : esc(m[2])}</div></button>` : `<button class="pad${on(s)}" style="padding-top:5px;padding-bottom:5px" ${pk(s)}>${esc(l)}</button>`; };
      if (v) return scr(nav(d.old ? '뒤로' : '시청 기록', '') + `<div style="position:relative;width:100%;aspect-ratio:16/9;overflow:hidden">${pic(v, S.sub + 1)}<svg viewBox="0 0 60 60" style="position:absolute;left:50%;top:50%;width:62px;margin:-31px"><circle cx="30" cy="30" r="29" fill="#0008"/><path d="M24 19v22l18-11z" fill="#fff"/></svg></div><button class="pad${on(sv)}" style="padding-top:13px" ${pk(sv)}><b style="font-size:20px;line-height:1.300;display:block">${esc(v.title)}</b><span style="color:#6c6c73;font-size:14px">${esc([v.ch, v.time].filter(Boolean).join(' · '))}</span></button>${more(v.more, sv, com)}`);
      return scr(nav('', '') + `<div class="lt">${d.old ? label('video') : '시청 기록'}</div>` + (arr(d.video).map((x, i) => { return `<button class="li" style="align-items:flex-start" data-a="sub" data-v="${i}"><div style="flex:none;width:132px;height:76px;border-radius:10px;position:relative;overflow:hidden">${pic(x, i + 1)}</div><div><b style="font-size:15px">${esc(x.title)}</b><small>${esc([x.ch, tm(x.time)].filter(Boolean).join(' · '))}</small></div></button>`; }).join('') || none));
    },
    mail(d) {
      const a = arr(d.mail), x = a[S.sub];
      if (x) { const s = `메일함에 있는 ${q(x.from)}에게서 온 ${q(x.title)}라는 메일`; return scr(nav('받은 메일', '') + `<button class="pad${on(s)}" ${pk(s)}><b style="font-size:22px;display:block">${esc(x.title)}</b><span style="color:#6c6c73;font-size:14px;display:block;margin:4px 0 14px">${esc(x.from)} · ${esc(x.time)}</span>${esc(x.body)}</button>`); }
      return scr(nav('', '') + `<div class="lt">받은 메일함</div>${sf('검색')}` + (a.map((x, i) => `<button class="li" data-a="sub" data-v="${i}"><div><b>${esc(x.from)}</b><small style="color:#000">${esc(x.title)}</small><small class="one">${esc(x.body)}</small></div><em>${esc(tm(x.time))} ›</em></button>`).join('') || none) + '<div style="height:50px"></div>', '', `<div class="bt"><div class="tl" style="justify-content:center;text-align:center"><small>방금 업데이트됨${num(d.mailCount) ? `<br><span style="color:#6c6c73">읽지 않은 메일 ${num(d.mailCount)}통</span>` : ''}</small></div></div>`);
    },
    music(d) {
      const a = arr(d.music), n = a[0], x = a[S.sub], sm = x && `음악 앱에서 들은 ${q(x.title)}라는 곡${x.note ? `(${String(x.note).slice(0, 40)})` : ''} 기록`, T = 'fill="currentColor"';
      if (x) return scr(nav('최근 들은 곡', '') + `<div style="position:relative;width:250px;height:250px;margin:4px auto 20px;border-radius:14px;overflow:hidden;box-shadow:0 8px 24px #0004">${pic(x, S.sub + 3)}</div><button class="pad${on(sm)}" ${pk(sm)}><b style="font-size:22px;display:block">${esc(x.title)}</b><span style="color:#f22b52">${esc(x.by)}</span></button><div style="margin:4px 18px 0;height:5px;border-radius:3px;background:#e2e2e6"><i style="display:block;width:${28 + (S.sub * 17) % 50}%;height:100%;border-radius:3px;background:#8a8a8e"></i></div><div style="display:flex;justify-content:center;gap:44px;padding:16px 0 12px"><svg width="34" viewBox="0 0 24 24"><path d="M12 6v12L3 12zM21 6v12l-9-6z" ${T}/></svg><svg width="34" viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z" ${T}/></svg><svg width="34" viewBox="0 0 24 24"><path d="M12 6v12l9-6zM3 6v12l9-6z" ${T}/></svg></div><div class="gh" style="border-top:.5px solid #e2e2e5;padding-top:12px">재생 기록${x.note ? ` · ${esc(x.note)}` : ''}</div>${more(x.more, sm)}`);
      return scr(nav('', '') + '<div class="lt">최근 들은 곡</div>' + (n ? `<div style="margin:0 18px 14px;height:210px;border-radius:14px;position:relative;overflow:hidden;box-shadow:0 5px 16px #0003">${pic(n, 3)}<div style="position:absolute;left:16px;bottom:14px;color:#fff;text-shadow:0 1px 4px #0008"><b style="font-size:20px">${esc(n.title)}</b><br>${esc(n.by)}</div></div>` : '') + (a.map((x, i) => { return `<button class="li" data-a="sub" data-v="${i}"><div style="flex:none;width:46px;height:46px;border-radius:7px;position:relative;overflow:hidden">${pic(x, i + 3)}</div><div><b>${esc(x.title)}</b><small>${esc([x.by, x.note].filter(Boolean).join(' · '))}</small></div></button>`; }).join('') || none));
    },
    food(d) {
      const a = arr(d.food), x = a[S.sub], s = x && `배달 앱에 남은 ${q(x.shop)}에서 ${q(x.menu)} 시킨 주문 기록`, li = l => l.filter(t => !/^리뷰/.test(t)).join('\n'), rv = x && lines(x.more).find(t => /^리뷰/.test(t));
      if (x) { const sr = rv && `배달 앱에서 ${q(x.shop)}에 남긴 ${q(rv.replace(/^리뷰\s*[:：]?\s*/, ''))}라는 리뷰`; return scr(nav('주문 내역', '') + `<div class="gs" style="font-size:14px">배달 완료 · ${esc(x.time)}</div>` + card([row(s, `<span style="font-size:22px;color:#000">${esc(x.shop)}</span>`, esc(x.menu), esc(x.won), 1)]) + (x.more ? `<div class="gh">주문한 것</div><div class="cd">${more(li(lines(x.more)) || x.menu, s, rcp)}</div>` : more('', s)) + (x.note ? `<div class="gh">배달지·요청 사항</div>` + card([row(`배달 앱 ${q(x.shop)} 주문에 적힌 ${q(x.note)}라는 메모`, `<span style="font-weight:400;font-size:16px;color:#000">${esc(x.note)}</span>`)]) : '') + (rv ? `<div class="gh">내가 쓴 리뷰</div>` + card([row(sr, `<span style="font-weight:400;font-size:16px;color:#000">${esc(rv.replace(/^리뷰\s*[:：]?\s*/, ''))}</span>`)]) : ''), 'gb'); }
      return scr(nav('', '') + '<div class="lt">주문 내역</div>' + (a.map((x, i) => `<div class="cd">${go2(i, esc(x.shop), esc([x.menu, x.note].filter(Boolean).join('\n')).replace(/\n/g, '<br>'), esc(x.won), 1)}<div class="gs" style="padding:0 15px 10px">${esc(x.time)}</div></div>`).join('') || none), 'gb');
    },
    map(d) {
      const a = arr(d.map), x = a[S.sub], s = x && `지도 앱 최근 기록에 있는 ${q(x.place)}${x.note ? `(${String(x.note).slice(0, 50)})` : ''} 기록`, plan = (l, k) => `<svg viewBox="0 0 352 210" style="display:block;width:100%"><rect width="352" height="210" fill="#e9efe2"/><path d="M0 150Q120 90 352 128V160Q130 130 0 188z" fill="#a9d3ee"/><g stroke="#fff" stroke-width="10" fill="none"><path d="M0 60 352 24M80 0l44 210M236 0l-22 210M0 118l352-44"/></g><path d="M170 0l-14 210" stroke="#ffd974" stroke-width="13"/>${l.map((x, i) => `<g transform="translate(${[190, 92, 268, 46][i + k]} ${[74, 54, 100, 122][i + k]})"><path d="M0 0c-9-11-12-15-12-21a12 12 0 0 1 24 0c0 6-3 10-12 21z" fill="#f0483e"/><text y="-17" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${i + k + 1}</text></g>`).join('')}</svg>`;
      if (x) return scr(nav('최근 기록', '') + plan([x], S.sub % 4) + `<button class="pad${on(s)}" style="padding-top:16px" ${pk(s)}><b style="font-size:24px;display:block">${esc(x.place)}</b><span style="color:#6c6c73">${esc(x.time)}</span>${x.note ? `<br>${esc(x.note)}` : ''}</button><div class="gh" style="border-top:.5px solid #e2e2e5;padding-top:12px">방문 기록·메모</div>${more(x.more, s)}`);
      return scr(nav('', '') + `${plan(a.slice(0, 4), 0)}<div class="gh" style="padding-top:14px">최근 간 곳·찾은 곳</div>` + card(a.map((x, i) => go2(i, `${i + 1}. ${esc(x.place)}`, esc(x.note), esc(tm(x.time))))), 'gb');
    },
    alarm(d) {
      return scr(`<div class="nv r0"><button class="tx" data-a="ed" style="color:#ff9500">${S.ed ? '완료' : '편집'}</button><b></b><i></i></div><div class="lt">알람</div>` + (arr(d.alarm).map((x, i) => { const s = `시계 앱에 맞춰 둔 ${x.time || ''} ${q(x.label)} 알람`, off = x.on === false, m = String(x.time || '').match(/^(오전|오후)?\s*(.*)$/); return `<div class="li"><button ${S.ed ? `data-a="sheet" data-v="alarm${i}"` : pk(s)} class="${on(s)}" style="flex:1;border-radius:10px;opacity:${off ? .4 : 1}">${S.ed ? '<span style="color:#ff9500;font-size:14px">이름 바꾸기 ›</span><br>' : ''}<span style="font-size:19px">${m[1] || ''}</span> <span style="font-size:52px;font-weight:300;line-height:1.050;letter-spacing:-1px">${esc(m[2])}</span><small>${esc(x.label)}</small></button>${tgl('alarm' + i, !off)}</div>`; }).join('') || none), 'tbd', tabs([['세계 시계', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4 12h16M12 4c-5 5-5 11 0 16M12 4c5 5 5 11 0 16'], ['알람', 'M12 6a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 9v4l3 2M4 7l3-3M20 7l-3-3'], ['스톱워치', 'M12 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10v4M10 3h4'], ['타이머', 'M12 5a8 8 0 1 0 8 8M12 5v4M12 13 8 9']], 1));
    },
    hea(d) {
      const h = d.health || {}, HT = { steps: ['오늘 걸음', '#ff6b2c', '건강 앱에 찍힌 오늘 걸음 수'], sleep: ['어젯밤 잠', '#4a90d9', '건강 앱에 찍힌 어젯밤 잠'], heart: ['심장이 빨리 뛴 때', '#ff3d63', '건강 앱에 찍힌 심박수가 올라간'] }, y = Object.prototype.hasOwnProperty.call(HT, S.sub || '') && HT[S.sub], sy = y && `${y[2]} ${q(h[S.sub])} 기록`;
      if (y) return scr(nav('건강', y[0]) + `<div style="height:8px"></div><div class="cd"><button class="ro${on(sy)}" ${pk(sy)}><span style="color:${y[1]};font-weight:600">${y[0]}</span><b style="font-size:27px">${esc(h[S.sub])}</b></button></div><div class="gh">하루 기록</div><div class="cd" style="padding:8px 0">${more((h.more || {})[S.sub], sy)}</div>`, 'gb');
      const it = (t, v, c, say, k) => `<div class="cd"><button class="ro" data-a="sub" data-v="${k}"><span style="color:${c};font-weight:600">${t}</span><b style="font-size:29px">${esc(v)}</b></button></div>`; 
      return scr(nav('', '') + '<div class="lt">건강</div>' + (h.steps ? it('오늘 걸음', h.steps, '#ff6b2c', 0, 'steps') : '') + (h.sleep ? it('어젯밤 잠', h.sleep, '#4a90d9', 0, 'sleep') : '') + (h.heart ? it('심장이 빨리 뛴 때', h.heart, '#ff3d63', 0, 'heart') : '') + (h.steps || h.sleep || h.heart ? '' : none), 'gb');
    },
    wea(d) { const w = d.weather || {}; return `<div style="position:absolute;inset:0;background:linear-gradient(#4a6fa5,#a9bfd9)"></div>` + scr(`<div class="nv" style="background:none;color:#fff"><button data-a="back" aria-label="뒤로">‹</button><b></b><i></i></div><div style="text-align:center;color:#fff"><div style="font-size:31px">${esc(w.city)}</div><div style="font-size:92px;font-weight:200;line-height:1.100">${esc(w.temp)}</div><div style="font-size:19px">${esc(w.sky)}<br>최고 ${esc(w.hi)} 최저 ${esc(w.lo)}</div></div>${w.note ? `<div style="margin:34px 18px;padding:14px 16px;border-radius:16px;background:#ffffff38;color:#fff">${esc(w.note)}</div>` : ''}`); },
    cam(d) { const x = arr(d.photo).find(x => !x.hide); return `<div style="position:absolute;inset:0;background:#000"></div>` + scr(`<div class="nv" style="background:none;color:#fff"><button data-a="back" aria-label="뒤로">‹</button><b></b><i></i></div><div style="position:relative;height:62%;min-height:320px">${pic({ c: ['#23262d', '#474d59', '#15171b'] }, 2)}</div><div style="display:flex;align-items:center;justify-content:space-between;padding:26px 30px"><button data-a="last" aria-label="마지막으로 찍은 사진" style="position:relative;width:50px;height:50px;border-radius:9px;overflow:hidden;border:1px solid #fff6">${x ? pic(x, 0) : ''}</button><span style="width:70px;height:70px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px #000,0 0 0 7px #fff"></span><span style="width:50px"></span></div><div style="text-align:center;color:#fffa;font-size:13px">왼쪽을 누르면 마지막으로 찍은 사진이 나와요</div>`); },
    sp(d) {
      const x = spec(S.app), y = arr(x.items)[S.sub], s = y && `${q(x.name)} 앱에 있는 ${q([y.title, y.sub].filter(Boolean).join(' - '))}라는 기록`;
      if (y) return scr(nav(esc(x.name), '') + `<button class="pad${on(s)}" ${pk(s)}><b style="font-size:25px;display:block">${esc(y.title)}</b><span style="color:#6c6c73">${esc([y.sub, y.right].filter(Boolean).join(' · '))}</span></button><div style="border-top:.5px solid #e2e2e5;margin:4px 18px 8px"></div>${more(y.more, s)}`);
      return scr(nav('', '') + `<div class="lt">${esc(x.name)}</div>` + card(arr(x.items).map((i, n) => go2(n, esc(i.title), esc(i.sub), esc(i.right)))), 'gb');
    },
    set(d) {
      if (S.sub === 'wall') { const w = S.wall || { z: 100, x: 50, y: 30, d: 12 }, sl = (k, t, a, b) => `<div class="sl"><label for="w${k}">${t}</label><input id="w${k}" data-w="${k}" type="range" min="${a}" max="${b}" value="${w[k]}"></div>`; return scr(nav('설정', '배경화면') + `<div style="position:relative;width:150px;height:${Math.round(150 * ph.clientHeight / (ph.clientWidth || 1))}px;margin:6px auto 16px;border-radius:24px;overflow:hidden;box-shadow:0 0 0 4px #1c1e22">${wallHtml()}</div>${S.msg ? `<div class="er">${esc(S.msg)}</div>` : ''}<button class="big" data-a="wpick">사진 고르기</button>${S.wall && S.wall.blob ? `<div class="cd" style="margin-top:14px">${sl('z', '크기', 100, 260)}${sl('x', '좌우', 0, 100)}${sl('y', '위아래', 0, 100)}${sl('d', '어둡게', 0, 60)}</div><button class="big g" data-a="wtam">배경 바꿔둔 걸 대화에 쓰기</button><button class="big g" data-a="wdel">원래 사진으로</button>` : ''}`, 'gb'); }
      if (S.sub === 'hist') return scr(nav('설정', '지난번에 본 폰') + card(list().map((r, i) => `<button class="ro x" data-a="at" data-v="${i}"><div><b>${ago(r.t)}${i === S.at ? ' (지금 보는 것)' : ''}</b><span>${esc(r.d.now)}</span></div><em>${r.cost ? '약 ' + Math.max(1, Math.round(r.cost * 1450)) + '원' : ''}</em></button>`)), 'gb');
      if (S.sub === 'key') return scr(nav('설정', '몰래보기 설정') + `<div class="gs">클로드 API 키</div><div class="cd"><input id="key" type="password" autocomplete="off" aria-label="클로드 API 키" placeholder="${ckey() ? '저장돼 있어요. 바꿀 때만 넣기' : 'sk-ant-...'}"></div><div class="gs">이 기기에만 저장되고 클로드에만 보내요. "다음 턴"에 넣어둔 키가 있으면 안 넣어도 돼요.</div><div class="gs" style="padding-top:12px">누가 만들지</div><div class="cd">${MODES.map(m => `<button class="ro x" data-a="model" data-v="${m[0]}"><div><b style="font-weight:400">${m[1]}</b></div><em style="color:#0a7aff">${m[0] === mode() ? '✓' : ''}</em></button>`).join('')}</div><button class="big" data-a="save">저장</button>`, 'gb');
      const c = (d && d.conf && typeof d.conf === 'object' ? d.conf : {}), ls = v => (Array.isArray(v) ? v : []), me = who().name, sc = arr(d && d.screen), fo = c.focus || {}, st = c.store || {}, v = S.sub;
      const PT = { air: 'M12 3c1.200 0 1.500 1.500 1.500 3v4l7 4v2l-7-2v4l2 1.500V21L12 20l-3.500 1v-1.500l2-1.500v-4l-7 2v-2l7-4V6c0-1.500.3-3 1.500-3z', wifi: 'M3 9a13 13 0 0 1 18 0M6 12.500a8.500 8.500 0 0 1 12 0M9 16a4.300 4.300 0 0 1 6 0M12 19.500h.01', bt: 'M7 7l10 10-5 4V3l5 4L7 17', cell: 'M5 19v-3M10 19v-7M15 19V8M20 19V4', noti: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4', focus: 'M19 14A8 8 0 1 1 10 5a6.500 6.500 0 0 0 9 9z', hour: 'M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9', gen: 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200', wall: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', batt: 'M3 8h15v8H3zM21 11v2M6 11v2M9 11v2', loc: 'M12 21c-5-6-7-8-7-11a7 7 0 0 1 14 0c0 3-2 5-7 11zM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', key: 'M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12l8-8M16 7l3 3', eye: 'M3 12c5-7 13-7 18 0-5 7-13 7-18 0zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', mem: 'M12 5v14M8 5a3 3 0 0 0-3 4 3.500 3.500 0 0 0 0 6 3 3 0 0 0 4 4M16 5a3 3 0 0 1 3 4 3.500 3.500 0 0 1 0 6 3 3 0 0 1-4 4' };
      const go = (k, bg, t, r, right) => `<${right ? 'div' : 'button'} class="sr"${right ? '' : ` data-a="sub" data-v="${k}"`}><span class="si" style="background:${bg}">${SV(PT[k] || PT.gen)}</span><span class="sx"><span>${t}</span>${right || `<em>${esc(r || '')}<i>›</i></em>`}</span></${right ? 'div' : 'button'}>`, gr = (...x) => `<div class="cd" style="border-radius:16px">${x.join('')}</div>`, pg = (t, h) => scr(nav('설정', t) + '<div style="height:8px"></div>' + h, 'gb st'), cap = t => `<div class="gs">${t}</div>`;
      const pl = (l, say, ti, ri) => (l.length ? card(l.map(x => row(say(x), esc(ti(x)), '', esc(ri(x))))) : none);
      const min = t => { const m = String(t).match(/(?:(\d+)시간)?\s*(?:(\d+)분)?/) || []; return (+m[1] || 0) * 60 + (+m[2] || 0); }, mx = Math.max(1, ...sc.map(x => min(x.min))), tot = sc.reduce((n, x) => n + min(x.min), 0);
      if (v === 'wifi') return pg('Wi-Fi', gr(`<div class="sr"><span class="sx"><span>Wi-Fi</span>${tgl('wifi', !c.wifiOff)}</span></div>`) + (c.wifiOff ? cap('Wi-Fi가 꺼져 있어요.') : cap('연결됨') + pl(ls(c.wifi).slice(0, 1), x => `설정에서 지금 연결돼 있는 와이파이 ${q(x)}`, x => x, () => '✓')) + cap('나의 네트워크') + pl(ls(c.wifi).slice(1), x => `전에 연결했던 와이파이 목록에 있는 ${q(x)}`, x => x, () => '저장됨'));
      if (v === 'bt') return pg('Bluetooth', cap('나의 기기') + pl(arr(c.bt), x => `블루투스에 등록된 ${q(x.name)}(${x.note || ''}) 기기`, x => x.name, x => x.note));
      if (v === 'focus') return pg('집중 모드', gr(`<div class="sr"><span class="sx"><span>${esc(fo.name || '방해금지')}</span>${tgl('focus', fo.on)}</span></div>`) + cap(esc(fo.note || '')) + cap('이 사람들 전화는 항상 울림') + pl(ls(fo.allow), x => `방해금지 중에도 울리게 허용해 둔 사람 ${q(x)}`, x => x, () => '허용'));
      if (v === 'noti') return pg('알림', pl(arr(c.noti), x => `알림 설정에서 ${q(x.app)}의 알림을 ${q(x.note)}로 해 둔 것`, x => x.app, x => x.note));
      if (v === 'loc') return pg('위치 서비스', cap('내 위치를 볼 수 있는 앱') + pl(arr(c.loc), x => `위치 서비스에서 ${q(x.app)}를 ${q(x.note)}로 해 둔 것`, x => x.app, x => x.note));
      if (v === 'key2') return pg('암호', cap('얼굴로 잠겨 있던 걸 열었어요') + pl(arr(c.pass), x => `암호 앱에 저장된 ${q(x.site)}의 비밀번호 힌트 ${q(x.hint)}`, x => x.site, x => x.hint));
      if (v === 'hour') return pg('스크린 타임', `<div class="cd" style="border-radius:16px"><div class="ro" style="border:0"><span>오늘</span><b style="font-size:29px">${Math.floor(tot / 60)}시간 ${tot % 60}분</b></div><div class="gx">${sc.map((x, i) => `<i style="height:${Math.max(6, 100 * min(x.min) / mx)}%;background:${HUE[i % 8]}"></i>`).join('')}</div></div>` + cap('가장 많이 쓴 앱') + pl(sc, x => `스크린 타임에 찍힌 ${q(x.app)} ${x.min || ''} 사용 기록`, x => x.app, x => x.min));
      if (v === 'batt') return pg('배터리', gr(`<div class="sr"><span class="sx"><span>남은 양</span><em>${num(d.battery)}%</em></span></div><div class="sr"><span class="sx"><span>저전력 모드</span>${tgl('low', c.low)}</span></div>`) + cap('앱별 사용량') + pl(sc, x => `배터리 사용 기록에 있는 ${q(x.app)} 앱`, x => x.app, x => Math.max(1, Math.round(100 * min(x.min) / (tot || 1))) + '%'));
      if (v === 'gen') return pg('저장 공간', `<div class="cd" style="border-radius:16px"><div class="ro" style="border:0"><b>${esc(me)}의 휴대폰</b><span>${esc(st.total || '256GB')} 중 ${esc(st.used || '')} 사용</span><div style="height:18px;border-radius:6px;background:#e2e2e6;margin:10px 0 4px;overflow:hidden"><i style="display:block;height:100%;border-radius:6px;width:${Math.min(100, Math.round(100 * (parseFloat(st.used) || 0) / (parseFloat(st.total) || 256)))}%;background:linear-gradient(90deg,#ff9f0a 55%,#0a7aff 55% 80%,#34c759 80%)"></i></div></div></div>` + pl(arr(st.top), x => `저장 공간에서 ${q(x.app)} 앱이 ${x.size || ''}를 차지한 것`, x => x.app, x => x.size));
      if (v === 'mem') { const m = mem(S.room); return pg('기억시킨 것', (S.msg ? `<div class="er">${esc(S.msg)}</div>` : '') + cap(`이 방 휄소 맨 아래에 들어가서 매 답변에 반영돼요.${m.len ? ` 지금 휄소 ${m.len}/1000자` : ''}`) + gr(`<div class="sr"><span class="sx"><span>대화에 맞춰 알아서 넣기</span>${tgl('auto', autoOn())}</span></div>`) + (autoOn() ? cap('아무것도 안 눌러도 모든 앱에서 지금 대화와 이어지는 것을 골라 넣어요. 대화가 바뀌면 저절로 바뀌고, 크레딧은 안 들어요.') + (arr2(m.auto).length ? cap('지금 들어가 있는 것') + `<div class="cd" style="border-radius:16px">${m.auto.map(x => `<div class="ro"><div style="font-size:15px">${esc(x)}</div></div>`).join('')}</div>` : '') : '') + cap('늘 기억하게 직접 고른 것') + (m.l.length ? `<div class="cd" style="border-radius:16px">${m.l.map((x, i) => `<div class="ro x"><div style="font-size:15px">${esc(x)}</div><button data-a="mdel" data-v="${i}" style="flex:none;color:#ff3b30;padding:8px 0 8px 8px">빼기</button></div>`).join('')}</div>` + gr(`<div class="sr"><span class="sx"><span>내가 본 걸 ${esc(me)}도 앎</span>${tgl('known', m.known)}</span></div>`) : cap('아직 없어요. 꼭 늘 기억해야 하는 것만 폰 안에서 누르고 "기억시키기"를 누르세요. 안 해도 돼요.')) + (S.saving ? cap('휄소에 넣는 중…') : '')); }
      const own = gr(go('hist', '#8e8e93', '지난번에 본 폰', list().length + '개'), go('mem', '#af52de', '기억시킨 것', autoOn() ? '자동' : mem(S.room).l.length + '개'), go('key', '#5b6472', 'API 키·모델', ''));
      if (!d) return scr(`<div class="nv r0"><button class="tx" data-a="home">‹ 뒤로</button><b></b><i></i></div><div class="lt">설정</div>` + gr(go('wall', '#30b0c7', '배경화면', '')) + own, 'gb');
      return scr(nav('', '') + '<div class="lt">설정</div>' + sf('검색') + `<div class="cd" style="border-radius:16px"><div class="ro x" style="justify-content:flex-start;border:0"><div class="av" style="width:60px;height:60px;line-height:60px;font-size:24px">${face(me)}</div><div><b style="font-size:21px;font-weight:500">${esc(me)}</b><span>계정, 클라우드, 구입 항목</span></div></div></div>`
        + (d.old ? '' : gr(go('air', '#ff9500', '에어플레인 모드', '', tgl('air', c.air)), go('wifi', '#0a7aff', 'Wi-Fi', c.wifiOff ? '끔' : String(ls(c.wifi)[0] || '').slice(0, 14)), go('bt', '#0a7aff', 'Bluetooth', '켬'), go('cell', '#34c759', '셀룰러', '', `<em>${esc(c.carrier || '')}</em>`)) + gr(go('noti', '#ff3b30', '알림'), go('focus', '#5856d6', '집중 모드', fo.on ? '켬' : ''), go('hour', '#5856d6', '스크린 타임', tot ? `${Math.floor(tot / 60)}시간 ${tot % 60}분` : '')) + gr(go('gen', '#8e8e93', '일반·저장 공간'), go('wall', '#30b0c7', '배경화면'), go('batt', '#34c759', '배터리', num(d.battery) + '%'), go('loc', '#0a7aff', '위치 서비스'), `<button class="sr" data-a="sub" data-v="key2"><span class="si" style="background:#8e8e93">${SV(PT.key)}</span><span class="sx"><span>암호</span><em><i>›</i></em></span></button>`))
        + (d.old ? gr(go('wall', '#30b0c7', '배경화면')) : '') + cap('몰래보기') + own, 'gb');
    },
  };

  const WG = {
    memo(d) { const x = arr(d.memo)[0]; return x && `<button class="wg" data-a="app" data-v="memo" style="background:#fff"><span class="hd" style="display:block">메모</span><span class="in" style="padding-bottom:0"><b>${esc(x.title)}</b><span style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line">${esc(x.body)}</span></span></button>`; },
    cal(d) { const n = stampOf(d.now), x = arr(d.cal).find(x => n != null && calAt(x, d.now) >= n - n % 1440) || arr(d.cal)[0], m = String(d.now || '').match(/(\d+)일\s*(\S+요일)?/); return x && m && `<button class="wg" data-a="app" data-v="cal" style="background:#fff"><span class="in"><span style="color:#f0392f;font-weight:600">${esc(m[2])}</span><br><span style="font-size:33px;line-height:1">${m[1]}</span><span style="display:block;border-left:3px solid #ff9f0a;padding-left:8px;margin-top:10px"><b>${esc(x.title)}</b><br>${esc(x.day)}</span></span></button>`; },
    wea(d) { const w = d.weather; return w && w.temp && `<button class="wg" data-a="app" data-v="wea" style="background:linear-gradient(#3a5684,#7d97be);color:#fff"><span class="in"><b>${esc(w.city)}</b><br><span style="font-size:39px;font-weight:300;line-height:1.200">${esc(w.temp)}</span><span style="display:block;margin-top:10px"><b>${esc(w.sky)}</b><br>최고 ${esc(w.hi)} 최저 ${esc(w.lo)}</span></span></button>`; },
    music(d) { const x = arr(d.music)[0]; return x && `<button class="wg" data-a="app" data-v="music" style="position:relative;color:#fff">${pic(x, 3)}<span class="in" style="position:absolute;bottom:0;text-shadow:0 1px 4px #0008"><b>${esc(x.title)}</b><br>${esc(x.by)}</span></button>`; },
    hea(d) { const h = d.health; return h && h.steps && `<button class="wg" data-a="app" data-v="hea" style="background:#fff"><span class="in"><span style="color:#ff6b2c;font-weight:600">걸음</span><br><span style="font-size:29px">${esc(h.steps)}</span><span style="display:block;color:#4a90d9;font-weight:600;margin-top:10px">잠</span><b>${esc(h.sleep)}</b></span></button>`; },
  };
  const BASE = ['photo', 'sns', 'memo', 'cal', 'pay', 'mail', 'music', 'food', 'map', 'ai', 'video', 'alarm', 'hea', 'wea', 'cam'];
  function homeHtml(d) {
    let ks, dock;
    if (d.old) { ks = [...OLD.slice(1), ...arr(d.special).slice(0, 6).map((_, i) => 'sp' + i), 'set']; dock = ''; ks.unshift('msg'); }
    else { const sp = arr(d.special).slice(0, 3).map((_, i) => 'sp' + i), pre = (Array.isArray(d.home) ? d.home : []).map(k => ({ health: 'hea', weather: 'wea' }[k] || k)).filter(k => BASE.includes(k)); ks = [...new Set([...sp, 'sns', ...pre, ...BASE, ...arr(d.special).slice(3, 6).map((_, i) => 'sp' + (i + 3))])]; dock = `<div class="dk">${['call', 'msg', 'search', 'talk'].map(k => appBtn(k, d, 0)).join('')}</div>`; }
    const show = d.old ? ks : [...ks.slice(0, 14), 'set'], rest = d.old ? [] : ks.slice(14);
    const wg = d.old ? [] : [...new Set([...(Array.isArray(d.widgets) ? d.widgets : []), 'memo', 'wea', 'cal'])].map(k => Object.prototype.hasOwnProperty.call(WG, k) && WG[k](d)).filter(Boolean).slice(0, 2);
    return `<div class="sc hm">${wg.length === 2 ? `<div class="wr">${wg.join('')}</div>` : ''}<div class="gr">${show.map(k => appBtn(k, d)).join('')}${rest.length ? `<button class="ap" data-a="fold"><div class="fo">${rest.map(icon).join('')}</div>${rest.some(k => S.nw[k]) ? NEW : ''}<span>기타</span></button>` : ''}</div></div>${S.err ? `<div class="er ho">${esc(S.err)}</div>` : ''}<div class="pl"${d.old ? ' style="bottom:40px"' : ''}><button data-a="peek">새로 훔쳐보기</button>${S.info.chars.length > 1 ? '<button data-a="other">다른 사람 폰</button>' : ''}</div>${dock}`
      + (S.fold && rest.length ? `<div class="ov" data-a="unfold"><h4>기타</h4><div class="gr">${rest.map(k => appBtn(k, d)).join('')}</div></div>` : '');
  }
  const LK = k => { k = String(k || ''); return Object.keys(NM).find(x => NM[x].includes(k)) || ([[/배달|주문/, 'food'], [/날씨|기상|기온/, 'wea'], [/메일/, 'mail'], [/전화|통화/, 'call'], [/캘린더|일정|알림장/, 'cal'], [/알람|시계/, 'alarm'], [/은행|카드|결제|페이/, 'pay'], [/음악/, 'music'], [/건강|걸음/, 'hea'], [/단톡|톡/, 'talk'], [/메모/, 'memo'], [/사진/, 'photo'], [/지도/, 'map'], [/heyday|게시물|댓글/, 'sns']].find(x => x[0].test(k)) || [0, 'msg'])[1]; };

  /* 손가락이나 마우스로 누르고 있는 동안 화면을 새로 그리면 누른 단추가 사라져서 안 눌림 → 뗀 뒤에 그림 */
  let press = 0, later = false;
  root.addEventListener('pointerdown', () => { press = Date.now(); }, true);
  const lift = () => { if (!press) return; press = 0; setTimeout(() => { if (later && !press) draw(); }, 60); };
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, lift, true);
  function draw() {
    if (!S.open) return;
    if (press && Date.now() - press < 1500) { if (!later) { later = true; setTimeout(() => { if (later) draw(); }, 1600); } return; } later = false;
    const c = who(), x = cur(), d = S.d = x && x.d, n = new Date(), nw = String((d && d.now) || '').match(/^(.*?)\s*((?:오전|오후)\s*\d+:\d+)$/);
    S.nw = d ? look(x) : {};
    S.today = nw ? (nw[1].match(/\d+월 \d+일/) || [''])[0] : '';
    const hm = nw ? nw[2].replace(/^\S+\s*/, '') : (n.getHours() % 12 || 12) + ':' + String(n.getMinutes()).padStart(2, '0'), day = nw ? nw[1] : `${n.getMonth() + 1}월 ${n.getDate()}일 ${'일월화수목금토'[n.getDay()]}요일`;
    const bt = d ? Math.min(100, num(d.battery) || 50) : 80;
    ph.className = 'ph on';
    const key = [S.app, S.sub, S.at, S.lock].join(), old = root.querySelector('.sc'), top = ph.dataset.v === key && old ? old.scrollTop : 0;
    picks = [];
    const chs = S.info && S.info.chars.length > 1 ? `<div class="chs">${S.info.chars.map((k, i) => `<button class="${i === S.who ? 'k' : ''}" data-a="who" data-v="${i}">${esc(k.name)}</button>`).join('')}</div>` : '';
    const lock = b => `${wallHtml()}<div class="sc" style="display:flex;flex-direction:column;text-align:center"><div style="margin-top:18px;font-weight:600;font-size:18px;text-shadow:0 1px 4px #0006">${esc(day)}</div><div style="font-size:88px;font-weight:600;line-height:1;letter-spacing:-3px;opacity:.94;text-shadow:0 1px 8px #0004">${esc(hm)}</div>${chs}<div style="margin-top:auto">${b}</div></div>`;
    const err = S.err ? `<div class="er">${esc(S.err)}</div>` : ''; let h, w = true;
    if (S.busy) h = lock(`<b>${esc(c.name)}의 폰을 몰래 여는 중</b>${S.step ? `<div style="font-size:14px;margin-top:5px">${S.step}</div>` : ''}<div class="ld"><i></i><i></i><i></i></div><button class="big g" data-a="stop">그만두기</button>`);
    else if (S.app === 'set') { h = V.set(d); w = false; }
    else if (!d && S.sy) h = lock('<b style="font-size:15px">다른 기기에서 본 폰이 있나 찾는 중</b><div class="ld"><i></i><i></i><i></i></div><div style="height:40px"></div>');
    else if (!d) h = lock(`${err}<button class="big g" data-a="${!S.info && S.err ? 'again' : 'peek'}"${(S.info && c.name) || (!S.info && S.err) ? '' : ' disabled'}>${S.info ? esc(c.name) + '의 폰 몰래보기' : S.err ? '다시 읽기' : '방을 읽는 중'}</button><button style="padding:12px;font-size:14px" data-a="app" data-v="set">설정·배경화면</button>`);
    else if (S.lock) h = `<div data-a="unlock" class="un" style="position:absolute;inset:0;touch-action:none;cursor:pointer">${lock(arr(d.lock).slice(0, 4).map(k => { const a = LK(k.app); return `<div class="ntf" data-a="nt" data-v="${a}" style="cursor:pointer">${IC[a]()}<div><b>${esc(k.app)}<em>${esc(tm(k.time))}</em></b>${esc(k.text)}</div></div>`; }).join('') + '<button data-a="unlock" style="font-size:14px;font-weight:600;padding:20px 0 10px;text-shadow:0 0 5px #000a">위로 밀거나 눌러서 열기</button>')}</div>`;
    else if (!S.app) h = wallHtml() + homeHtml(d);
    else { w = S.app === 'wea' || S.app === 'cam'; h = (spec(S.app) ? V.sp : V[S.app])(d); }
    if (S.sheet) { const y = S.sheet; h += `<div class="sh"><div><b>${esc(y.t)}</b><textarea id="shv" rows="${y.rows}" aria-label="${esc(y.t)}">${esc(y.v)}</textarea><p><button data-a="shx">취소</button><button data-a="shok">확인</button></p></div></div>`; }
    else if (S.tam && d) h += `<div class="bar"><p>${S.msg ? esc(S.msg) : '몰래 바꿔 뒀어요. 대화에도 넣을까요?'}</p><div><button data-a="tput">입력창에 넣기</button><button data-a="tno">폰에만 두기</button></div></div>`;
    else if (S.pick && S.app && !S.busy) h += `<div class="bar one">${S.msg ? `<p>${esc(S.msg)}</p>` : ''}<button data-a="memo+" ${S.saving ? 'disabled' : ''}>${S.saving ? '넣는 중' : '기억시키기'}</button></div>`;
    const bat = `<svg viewBox="0 0 66 12" fill="currentColor" aria-label="배터리 ${bt}%"><rect y="7.500" width="3" height="4.500" rx="1"/><rect x="4.700" y="5" width="3" height="7" rx="1"/><rect x="9.400" y="2.500" width="3" height="9.500" rx="1"/><rect x="14.100" width="3" height="12" rx="1"/><path d="M22 4a10 10 0 0 1 14 0l-1.700 1.800a7.600 7.600 0 0 0-10.600 0zM25 7.200a5.700 5.700 0 0 1 8 0l-4 4.300z"/><rect x="40.500" y=".5" width="22" height="11" rx="3.300" fill="none" stroke="currentColor" opacity=".45"/><rect x="42" y="2" width="${19 * bt / 100}" height="8" rx="2"${bt < 21 ? ' fill="#ff3b30"' : ''}/><path d="M64 4v4c1.500-.5 1.500-3.500 0-4z" opacity=".5"/></svg>`;
    ph.className = 'ph on' + (w ? ' w' : ''); size(); ph.style.background = /class="sc[^"]*\bgb\b/.test(h) ? '#f2f2f7' : /class="sc[^"]*\btk\b/.test(h) ? '#b9cbd9' : '#fff';
    ph.innerHTML = h + `<div class="sb"><span>${esc(hm)}</span>${bat}</div><button class="isl" data-a="x" title="닫기" aria-label="닫기">✕</button><button class="hb" data-a="home" title="홈으로" aria-label="홈으로"></button>`;
    const un = S.app && S.nw[S.app]; if (un) {
      const go = arr(d.search).filter(x => !x.del).slice(0, 5), hint = { hide: () => arr(d.photo).some((x, i) => x.hide && un.has(String(i))), hist: () => arr(d.search).some((x, i) => !x.del && !go.includes(x) && un.has('p' + i)), tabs: () => arr(d.search).some((x, i) => x.del && un.has('p' + i)) };
      for (const e of ph.querySelectorAll('[data-a=sub]:not(.ad)')) if (un.has(e.dataset.v) || (hint[e.dataset.v] && hint[e.dataset.v]())) { e.classList.add('hd1'); e.insertAdjacentHTML('beforeend', '<u class="rd" aria-label="안 봄"></u>'); }
    }
    if (S.ok) { const o = D.createElement('div'); o.className = 'ntf'; o.style.cssText = 'position:absolute;top:56px;left:4px;right:4px;z-index:13;font-weight:600;justify-content:center;box-shadow:0 4px 18px #0003'; o.textContent = S.ok; ph.appendChild(o); S.ok = ''; setTimeout(() => o.remove(), 2600); }
    ph.dataset.v = key; const b = root.querySelector('.sc'); if (b) b.scrollTop = top;
  }

  /* 누가 뭘 고쳤는지 폰에 남겨 둠 → 다음에 훔쳐볼 때 폰 주인이 알아챈 흔적이 생김 */
  function touch(what, fn) { const y = list()[S.at]; fn(y.d); y.d.tam = [...arr(y.d.tam), { what: say(what) }].slice(-12); const st = saved(S.room), i = st.findIndex(z => z.t === y.t && z.who === y.who); if (i >= 0) { y.u = Date.now(); st[i] = y; keep(S.room, st); soon(S.room); } S.pick = null; S.msg = ''; S.tam = what; draw(); }
  function say(t) {
    const c = who().name; let s = t.replace(/\{C\}가/g, josa(c, '이', '가')).replace(/\{C\}/g, c);
    return s.replace(/("([^"]*)")(이라는|라는|\(이\)라고|을\(를\)|이\(가\)|를 |로 해|\(으\)로)/g, (m, a, w, j) => { const e = (w.match(/[가-힣](?=[^가-힣]*$)/) || [''])[0], f = e && (e.charCodeAt(0) - 0xAC00) % 28; return a + (j === '(으)로' ? (f && f !== 8 ? '으로' : '로') : j === '를 ' ? (f ? '을 ' : '를 ') : j === '로 해' ? (f && f !== 8 ? '으로 해' : '로 해') : j.includes('라고') ? (f ? '이라고' : '라고') : j.includes('을') ? (f ? '을' : '를') : j.includes('(가)') ? (f ? '이' : '가') : f ? '이라는' : '라는'); });
  }
  async function tput() {
    const me = S.info.me.name || '나', c = who().name, r = await toComposer(`*${josa(me, '은', '는')} ${c}의 ${S.d.old ? '물건' : '휴대폰'}을 몰래 만져서 ${say(S.tam)}. ${josa(c, '은', '는')} 아직 모른다.*`);
    if (r.ok) { S.tam = ''; S.msg = ''; toggle(false); } else { S.msg = '입력창을 못 찾았어요. 채팅창이 보이는 상태에서 다시 눌러주세요.'; draw(); }
  }
  async function remember(fn) { S.saving = true; S.msg = ''; draw(); try { await editMem(S.room, fn); S.pick = null; S.msg = ''; S.ok = '저장했어요. 다음 답변부터 반영돼요'; } catch (e) { S.msg = e.message; } S.saving = false; draw(); }
  const home = () => Object.assign(S, { tam: '', ed: false, sheet: null, app: '', sub: null, from: null, pick: null, msg: '', fold: false });
  async function enter(room) {
    if (S.busy) S.busy.abort();
    home(); Object.assign(S, { room, info: null, who: 0, at: 0, busy: null, err: '', lock: true, wall: null, wurl: '' }); draw();
    try { const i = await readInfo(room).catch(async () => { await new Promise(f => setTimeout(f, 1500)); return readInfo(room); }); /* 잠깐 끊긴 거면 한 번 더 */ if (S.room !== room) return; S.info = i; const l = saved(room)[0], n = l ? i.chars.findIndex(c => c.name === l.who) : 0; S.who = Math.max(0, n); loadWall(); S.sy = !l; const fin = () => { if (S.room !== room || !S.sy) return; S.sy = false; const q = saved(room)[0], z = q ? i.chars.findIndex(c => c.name === q.who) : -1; if (z >= 0 && z !== S.who) { S.who = z; loadWall(); } draw(); }; const sp = commit(room); within(sp, 8000).then(fin); syncPhone(room).then(() => { autoMem(room).catch(() => {}); return autoShoot(room); }).catch(() => {}); } catch (e) { if (S.room === room) S.err = e.message; }
    if (S.room === room) draw();
  }
  function toggle(v) {
    S.open = v == null ? !S.open : v;
    if (!S.open) { ph.className = 'ph'; size(); return; }
    const r = roomNow(); if (r !== S.room || (!S.info && S.err)) enter(r); else { if (!S.busy) { home(); S.lock = true; } draw(); if (r && !S.busy) syncPhone(r).then(() => autoShoot(r)).catch(() => {}); }
  }
  const unlock = () => { S.lock = false; draw(); };
  let sw = null, swT = 0;
  /* 안쪽 화면을 좌우로 넘기면 그 목록의 앞뒤 것으로. 목록 화면을 한 번 그려 보고 거기 나온 순서를 그대로 씀 */
  const kin = v => (/^[a-z]*\d+$/.test(v) ? v.replace(/\d+/, '') : S.app === 'hea' ? 'hea' : null);
  function beside(dir) {
    if (!S.d || S.lock || S.busy || S.sheet || !S.app || S.app === 'set' || S.sub == null) return null;
    const now = String(S.sub), k = kin(now); if (k == null) return null;
    const keepS = S.sub, keepF = S.from, t = D.createElement('template');
    try { S.sub = keepF || null; S.from = null; t.innerHTML = (spec(S.app) ? V.sp : V[S.app])(S.d); } catch (_) { return null; } finally { S.sub = keepS; S.from = keepF; }
    const l = [...new Set([...t.content.querySelectorAll('[data-a=sub]')].filter(e => !e.closest('.hd-r,.hd-t')).map(e => e.dataset.v))].filter(v => kin(v) === k), i = l.indexOf(now);
    return i < 0 ? null : l[i + dir] || null;
  }
  const noMo = () => matchMedia('(prefers-reduced-motion:reduce)').matches, scEl = () => ph.querySelector('.sc');
  function flip(dir, dx) {
    const v = beside(dir), e = scEl(), z = +ph.style.getPropertyValue('--z') || 1, w = ph.offsetWidth; if (!e) return;
    if (v == null) { e.style.transform = ''; if (dx && !noMo()) e.animate([{ transform: `translateX(${dx / z}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' }); return; }
    S.pick = null; S.msg = ''; S.sub = /^\d+$/.test(v) ? +v : v; draw();
    const n = scEl(); if (n && !noMo()) n.animate([{ transform: `translateX(${dir * w + (dx || 0) / z}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
  let fl = null;
  root.addEventListener('dragstart', e => e.preventDefault());
  root.addEventListener('pointerdown', e => { const b = ph.getBoundingClientRect(); fl = !e.button && e.isPrimary && S.sub != null && S.app && S.app !== 'set' && !S.lock && e.target.closest('.sc') && !e.target.closest('.hd-r,input,textarea') ? { x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId, edge: e.pointerType !== 'mouse' && e.clientX - b.left < 24 } : null; });
  root.addEventListener('pointermove', e => {
    if (!fl || e.pointerId !== fl.id) return; const dx = e.clientX - fl.x, dy = e.clientY - fl.y;
    if (!fl.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { fl = null; return; } if (Math.abs(dx) < 10) return; fl.on = true; ph.style.userSelect = ph.style.webkitUserSelect = 'none'; fl.a = beside(-1) != null; fl.b = beside(1) != null; try { ph.setPointerCapture(e.pointerId); } catch (_) {} }
    fl.dx = dx; const e2 = scEl(), free = dx > 0 ? fl.a || fl.edge : fl.b; if (e2) e2.style.transform = `translateX(${dx * (free ? 1 : .25) / (+ph.style.getPropertyValue('--z') || 1)}px)`;
  });
  for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, e => {
    const f = fl; if (!f || e.pointerId !== f.id) return; fl = null; if (!f.on) return; swT = Date.now(); ph.style.userSelect = ph.style.webkitUserSelect = '';
    const dir = f.dx < 0 ? 1 : -1, go = t === 'pointerup' && Math.abs(f.dx) > 45;
    if (go && f.edge && dir < 0) { S.pick = null; S.msg = ''; S.sub = S.from || null; S.from = null; return draw(); }
    const e2 = scEl(); if (go && beside(dir) != null) return flip(dir, f.dx);
    if (e2) { const was = e2.style.transform; e2.style.transform = ''; if (!noMo()) e2.animate([{ transform: was || 'none' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' }); }
  });
  /* 맥북 트랙패드 두 손가락 좌우 밀기 */
  let wx = 0, wT = 0, wOff = false;
  ph.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.target.closest('.hd-r') || S.sub == null || !S.app || S.app === 'set') return;
    e.preventDefault(); clearTimeout(wT); wT = setTimeout(() => { wx = 0; wOff = false; }, 160); if (wOff) return;
    wx += e.deltaX; if (Math.abs(wx) > 50) { const d = wx > 0 ? 1 : -1; wOff = true; wx = 0; flip(d); }
  }, { passive: false });
  root.addEventListener('pointerdown', e => { sw = e.target.closest('.un') && !e.target.closest('[data-a=who]') ? e.clientY : null; });
  root.addEventListener('pointerup', e => { if (sw != null && sw - e.clientY > 40) { swT = Date.now(); unlock(); } sw = null; });
  root.addEventListener('input', e => { if ('q' in e.target.dataset) { const t = e.target.value.trim().toLowerCase(); root.querySelectorAll('.sc .li,.sc .ro,.sc .sr').forEach(x => { x.style.display = x.textContent.toLowerCase().includes(t) ? '' : 'none'; }); return; } const k = e.target.dataset.w; if (!k || !S.wall) return; S.wall[k] = +e.target.value; root.querySelector('.wl').style.cssText = wallCss(); });
  root.addEventListener('change', e => { if (e.target.dataset.w && S.wall) saveWall(); });
  root.addEventListener('click', e => {
    if (Date.now() - swT < 300) return;
    const b = e.target.closest('[data-a],[data-p]'); if (!b || b.disabled) return;
    const a = b.dataset.a, v = b.dataset.v;
    if (b.dataset.p) { const s = picks[+b.dataset.p]; S.pick = S.pick === s ? null : s; S.msg = ''; return draw(); }
    if (a === 'x') return toggle(false);
    if (a === 'again') return enter(S.room);
    if (a === 'peek') return S.info ? peek() : enter(S.room).then(() => { if (S.info) peek(); });
    if (a === 'unlock') return unlock();
    if (a === 'wpick') return file.click();
    if (a === 'unfold' && e.target.closest('.gr')) return;
    if (a === 'stop') { S.busy.abort(); S.busy = null; }
    else if (a === 'home') { if (S.busy) return; if (S.lock && !S.app) S.lock = !S.d; home(); }
    else if (a === 'model') LS.set('mode', v);
    else if (a === 'save') { const k = root.getElementById('key').value.trim(); if (k) LS.set('ckey', k); S.err = ''; S.sub = null; }
    else if (a === 'app') { home(); S.app = v; }
    else if (a === 'nt') { const t = b.textContent, f = (b.querySelector('div').lastChild.textContent.match(/^([^:：]{2,24})[:：]/) || [])[1], i = /^(msg|talk|mail)$/.test(v) ? arr(S.d[v]).findIndex(x => [x.name, x.title, x.from].some(n => n && (t.includes(n) || (f && String(n).includes(f.trim()))))) : -1; home(); S.lock = false; S.app = v; S.sub = i < 0 ? null : i; }
    else if (a === 'fill') return fill();
    else if (a === 'ed') { S.ed = !S.ed; S.pick = null; }
    else if (a === 'sheet') { const d = S.d, m = arr(d.msg)[S.sub], al = v.startsWith('alarm') && arr(d.alarm)[+v.slice(5)]; S.sheet = v === 'ren' ? { k: v, t: '저장된 이름 바꾸기', v: m.name, rows: 1 } : v === 'memo' ? { k: v, t: '메모 남기기', v: '', rows: 4 } : { k: 'alarm', i: +v.slice(5), t: '알람 이름 바꾸기', v: al.label, rows: 1 }; draw(); const f = root.getElementById('shv'); if (f) f.focus(); return; }
    else if (a === 'shx') S.sheet = null;
    else if (a === 'shok') {
      const y = S.sheet, t = root.getElementById('shv').value.trim(); S.sheet = null; if (!t || t === y.v) return draw();
      if (y.k === 'ren') { const i = S.sub, old = arr(S.d.msg)[i].name; return touch(`연락처에 ${q(old)}(이)라고 저장돼 있던 이름을 ${q(t)}(이)라고 바꿔 두었다`, d => { arr(d.msg)[i].name = t; arr(d.call).forEach(x => { if (x.name === old) x.name = t; }); }); }
      if (y.k === 'memo') return touch(`${label('memo')}에 ${q(t)}라는 글을 새로 남겨 두었다`, d => { d.memo = [{ title: t.split('\n')[0].slice(0, 30), time: d.now ? String(d.now).replace(/\s*[일월화수목금토]요일/, '') : '방금', body: t.split('\n').slice(1).join('\n') || t }, ...arr(d.memo)]; });
      return touch(`${arr(S.d.alarm)[y.i].time} 알람 이름을 ${q(y.v)}에서 ${q(t)}(으)로 바꿔 두었다`, d => { arr(d.alarm)[y.i].label = t; });
    }
    else if (a === 'send') { const t = root.getElementById('mi').value.trim(), i = S.sub, m = arr(S.d.msg)[i]; if (!t) return; return touch(t === String(m.draft || '').trim() ? `{C}가 ${q(m.name)}에게 썼다가 못 보낸 ${q(t)}라는 말을 그대로 보내버렸다` : `{C}인 척하고 ${q(m.name)}에게 ${q(t)}(이)라고 메시지를 보냈다`, d => { const o = arr(d.msg)[i]; o.lines = [...arr(o.lines), { me: true, t, time: d.now ? String(d.now).replace(/\s*[일월화수목금토]요일/, '') : '방금' }]; o.draft = ''; }); }
    else if (a === 'tg') {
      if (v === 'auto') { LS.set('auto', !autoOn()); delete sentAuto[S.room]; draw(); return void syncMem(S.room).then(draw).catch(e => { S.msg = e.message; draw(); }); }
      if (v === 'known') return remember(m => ({ ...m, known: !m.known }));
      if (v.startsWith('alarm')) { const i = +v.slice(5), x = arr(S.d.alarm)[i], o = x.on === false; return touch(`${x.time} ${q(x.label)} 알람을 ${o ? '켜' : '꺼'} 두었다`, d => { arr(d.alarm)[i].on = o; }); }
      const c = S.d.conf || {}, was = v === 'focus' ? !!(c.focus || {}).on : v === 'wifi' ? !c.wifiOff : !!c[v], n = { air: '에어플레인 모드를', wifi: '와이파이를', low: '저전력 모드를', focus: '방해금지 모드를' }[v];
      return touch(`${n} ${was ? '꺼' : '켜'} 두었다`, d => { const k = d.conf = d.conf && typeof d.conf === 'object' ? d.conf : {}; if (v === 'focus') k.focus = { ...(k.focus || {}), on: !was }; else if (v === 'wifi') k.wifiOff = was; else k[v] = !was; });
    }
    else if (a === 'pdel') { const i = S.sub, x = arr(S.d.photo)[i]; S.sub = S.from; S.from = null; return touch(`사진첩에 있던 ${q(x.cap)} 사진을 지워 두었다`, d => { arr(d.photo)[i].del = true; }); }
    else if (a === 'undel') { const i = +v; return touch(`지워져 있던 ${q(arr(S.d.photo)[i].cap)} 사진을 사진첩에 되돌려 두었다`, d => { delete arr(d.photo)[i].del; }); }
    else if (a === 'wtam') return touch('배경화면을 다른 사진으로 바꿔 두었다', () => {});
    else if (a === 'tput') return tput();
    else if (a === 'tno') { S.tam = ''; S.msg = ''; }
    else if (a === 'memo+') { const m = mem(S.room), t = say(S.pick).replace(/\s+/g, ' ').slice(0, 130); if (m.l.includes(t)) { S.msg = '이미 기억시킨 거예요.'; return draw(); } const c = who().name, me = S.info.me.name || ''; return remember(m => ({ ...m, c, me, l: m.l.includes(t) ? m.l : [...m.l, t] })); }
    else if (a === 'mdel') { const t = mem(S.room).l[+v]; return remember(m => ({ ...m, l: m.l.filter(x => x !== t) })); }
    else if (a === 'fold') S.fold = true;
    else if (a === 'unfold') S.fold = false;
    else if (a === 'sub') { S.from = S.sub === 'hide' || S.sub === 'hist' || S.sub === 'tabs' || (S.app === 'sns' && /^(me|you|cl|sv|ex|dr|no)$/.test(S.sub)) ? S.sub : null; S.pick = null; S.msg = ''; S.sub = /^\d+$/.test(v) ? +v : v; }
    else if (a === 'last') { const i = arr(S.d.photo).findIndex(x => !x.hide); if (i < 0) return; home(); S.app = 'photo'; S.sub = i; }
    else if (a === 'snsgo') { const y = cur(); if (y) snsFill(S.room, y); return; }
    else if (a === 'hd') { S.pick = null; S.msg = ''; S.from = null; S.sub = v || null; }
    else if (a === 'back') { S.pick = null; S.msg = ''; if (S.from) { S.sub = S.from; S.from = null; } else if (S.sub != null) S.sub = null; else S.app = ''; }
    else if (a === 'at') { home(); S.at = +v; S.lock = false; }
    else if (a === 'other') S.lock = true;
    else if (a === 'shoot') return ask([arr(S.d.photo)[S.sub]]);
    else if (a === 'shall') return S.hold = false, ask(arr(S.d.photo).filter(x => !x.del && !!x.hide === (S.sub === 'hide')));
    else if (a === 'shstop') { S.hold = true; PQ.length = 0; for (const j of NOW.values()) j.ac.abort(); }
    else if (a === 'psave') { const x = arr(S.d.photo)[S.sub], g = shot(x); if (g) savePic(g, x.cap); return; }
    else if (a === 'reshoot') { const x = arr(S.d.photo)[S.sub], k = pkey(x.cap); pics.delete(k); idb('readwrite', s => s.delete(k)).catch(() => {}); return ask([x]); }
    else if (a === 'aswall') { const g = shot(arr(S.d.photo)[S.sub]); S.wall = { blob: g.b, r: 1, z: 100, x: 50, y: 50, d: 10 }; if (S.wurl) URL.revokeObjectURL(S.wurl); S.wurl = URL.createObjectURL(g.b); saveWall(); home(); }
    else if (a === 'wdel') { S.wall = null; if (S.wurl) URL.revokeObjectURL(S.wurl); S.wurl = ''; saveWall(); }
    else if (a === 'who') { home(); S.who = +v; S.at = 0; S.lock = true; S.err = ''; S.wall = null; S.wurl = ''; loadWall(); }
    draw();
  });

  /* ---------- 📱 버튼 ---------- */
  const fab = D.createElement('button');
  fab.id = 'ppk-fab'; fab.type = 'button'; fab.title = '휴대폰 몰래보기'; fab.setAttribute('aria-label', '휴대폰 몰래보기'); fab.innerHTML = '<svg viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true" style="display:block;pointer-events:none"><path fill="#d9d3dc" d="M11 0h1v1h-1zM11 1h1v1h-1z"/><path fill="#3a2b3a" d="M12 0h1v1h-1zM4 1h7v1h-7zM12 1h1v1h-1zM3 2h1v1h-1zM11 2h2v1h-2zM3 3h1v1h-1zM11 3h2v1h-2zM3 4h1v1h-1zM11 4h1v1h-1zM3 5h1v1h-1zM11 5h1v1h-1zM3 6h1v1h-1zM11 6h1v1h-1zM4 8h7v1h-7zM3 9h1v1h-1zM11 9h1v1h-1zM3 10h1v1h-1zM11 10h1v1h-1zM3 11h1v1h-1zM11 11h1v1h-1zM3 12h1v1h-1zM11 12h1v1h-1zM3 13h1v1h-1zM11 13h1v1h-1zM3 14h1v1h-1zM11 14h1v1h-1zM4 15h7v1h-7z"/><path fill="#ffd3e2" d="M4 2h7v1h-7zM4 3h1v1h-1zM4 4h1v1h-1zM4 5h1v1h-1zM4 6h1v1h-1zM4 9h7v1h-7zM4 10h1v1h-1zM4 11h1v1h-1zM4 12h1v1h-1zM4 13h1v1h-1zM4 14h1v1h-1z"/><path fill="#e6f7ff" d="M5 3h1v1h-1zM7 3h1v1h-1zM9 3h1v1h-1z"/><path fill="#ff5c8a" d="M6 3h1v1h-1zM8 3h1v1h-1zM6 4h3v1h-3zM7 5h1v1h-1z"/><path fill="#e07fa3" d="M10 3h1v1h-1zM10 4h1v1h-1zM10 5h1v1h-1zM5 6h6v1h-6zM10 10h1v1h-1zM10 11h1v1h-1zM10 12h1v1h-1zM10 13h1v1h-1zM6 14h1v1h-1zM8 14h1v1h-1zM10 14h1v1h-1z"/><path fill="#bfe6ff" d="M5 4h1v1h-1zM9 4h1v1h-1zM5 5h2v1h-2zM8 5h2v1h-2z"/><path fill="#c9668b" d="M4 7h7v1h-7z"/><path fill="#fff" d="M5 10h1v1h-1zM7 10h1v1h-1zM9 10h1v1h-1zM5 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM5 14h1v1h-1zM7 14h1v1h-1zM9 14h1v1h-1z"/><path fill="#f7a8c4" d="M6 10h1v1h-1zM8 10h1v1h-1zM5 11h5v1h-5zM6 12h1v1h-1zM8 12h1v1h-1zM5 13h5v1h-5z"/></svg>';
  fab.style.cssText = 'all:initial;position:fixed;z-index:2147483001;width:40px;height:40px;display:none;align-items:center;justify-content:center;box-sizing:border-box;background:none;border:0;filter:drop-shadow(0 1px 2px rgba(25,35,50,.25));line-height:1;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;';
  const place = () => { const p = LS.get('pos', null), x = p ? p.x * innerWidth : innerWidth - 58, y = p ? p.y * innerHeight : innerHeight - 302; fab.style.left = Math.max(6, Math.min(innerWidth - 44, x)) + 'px'; fab.style.top = Math.max(6, Math.min(innerHeight - 44, y)) + 'px'; };
  let drag = null, moved = 0, seenRoom = '';
  fab.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, l: fab.offsetLeft, t: fab.offsetTop, mv: false }; try { fab.setPointerCapture(e.pointerId); } catch (_) {} });
  fab.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.mv && Math.hypot(dx, dy) < 7) return; drag.mv = true; fab.style.left = drag.l + dx + 'px'; fab.style.top = drag.t + dy + 'px'; });
  const up = () => { if (!drag) return; const mv = drag.mv; drag = null; if (mv) { LS.set('pos', { x: fab.offsetLeft / innerWidth, y: fab.offsetTop / innerHeight }); place(); moved = Date.now(); } };
  fab.addEventListener('pointerup', up); fab.addEventListener('pointercancel', up);
  fab.addEventListener('click', e => { e.stopPropagation(); if (Date.now() - moved > 350) toggle(); });
  function tick() {
    if (!D.body) return;
    if (!host.isConnected) D.body.appendChild(host);
    if (!fab.isConnected) D.body.appendChild(fab);
    const room = roomNow(), show = room ? 'flex' : 'none';
    if (fab.style.display !== show) { fab.style.display = show; place(); }
    if (S.open && room !== S.room) toggle(false);
    if (room && room !== seenRoom) { seenRoom = room; syncMem(room).catch(() => {}); if (saved(room).length) setTimeout(() => { if (roomNow() === room && S.room !== room && !S.busy && !S.open) enter(room); }, 3000); /* 훔쳐본 적 있는 방이면 폰을 켜기 전에 밀린 사진을 미리 뽑아 둠 */ }
  }
  let tyT = 0, had = false, aft = [];
  const typing = t => { const was = had; typed = String(t || '').slice(-600); had = !!typed.trim(); clearTimeout(tyT); const room = roomNow(); if (!room || !saved(room).length) return; if (was && !had) sent(); else if (typed.trim().length > 3) tyT = setTimeout(() => autoMem(room).catch(() => {}), 900); };
  /* 보내고 나면 답이 다 온 뒤에 새 대화로 다시 고름 */
  function sent() { const room = roomNow(); aft.forEach(clearTimeout); aft = [12000, 35000].map(n => setTimeout(() => { if (roomNow() === room) autoMem(room, true).catch(() => {}); }, n)); }
  const BOX = '[data-testid="composer-input-box"] textarea,textarea[testid="chat-message-input"],[data-sentry-component="ChatInput"] textarea';
  addEventListener('input', e => { const t = e.composedPath()[0]; if (t && t.tagName === 'TEXTAREA' && t.matches(BOX)) typing(t.value); }, true);
  addEventListener('message', e => { if (e.origin === FRAME && e.data && e.data.type === 'ppk-typed') typing(e.data.text); });
  /* 보내면 입력칸이 코드로 비워져서 input이 안 날아옴 → 칸이 비었는지 가끔 봄 */
  setInterval(() => { if (!had || D.hidden) return; const a = [...D.querySelectorAll(BOX)]; if (a.length && a.every(t => !t.value.trim())) typing(''); }, 1500);
  D.addEventListener('visibilitychange', () => { const room = roomNow(); if (!D.hidden && room) { syncMem(room).catch(() => {}); if (S.open && S.room === room && !S.busy) syncPhone(room).catch(() => {}); } });
  addEventListener('resize', place); tick(); setInterval(tick, 700);
})();
