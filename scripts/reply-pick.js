// ==UserScript==
// @name         제타 답변 추천
// @namespace    vivianchoiey-reply-pick
// @version      1.1.0
// @description  방 설정·로어북·대화를 처음부터 끝까지 읽고 두 사람 말투와 지금 상황을 파악해서, 마지막 캐릭터 답변을 고친 것 3개와 내가 보낼 답 3개를 추천. 고르면 캐릭터 답변을 바로 고치거나 입력창에 넣어 줌 (전송은 직접)
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  if (window.__REPLY_PICK__) return;
  window.__REPLY_PICK__ = '1.1.0';
  const D = document, ZETA = /^https:\/\/(www\.)?zeta-ai\.io$/, FRAME = 'https://frame.pingpong.ai';
  const setVal = (ta, v) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, v); ta.dispatchEvent(new Event('input', { bubbles: true })); };
  const squash = t => String(t || '').replace(/\s+/g, ''), loose = t => squash(String(t || '').replace(/^[ \t]*@[^:\n]{0,40}:/gm, ''));
  const sameText = (a, b) => squash(a) === squash(b) || loose(a) === loose(b);

  /* ---------- 채팅 프레임 안에서 하는 일: 입력창에 넣기 / 마지막 캐릭터 답변 통째로 고치기 ---------- */
  function putText(text, how) {
    const a = [...D.querySelectorAll('[data-testid="composer-input-box"] textarea,textarea[testid="chat-message-input"],[data-sentry-component="ChatInput"] textarea')];
    const ta = a.find(t => t.offsetParent !== null) || a[0]; if (!ta) return { ok: false };
    const v = how === 'append' && ta.value.trim() ? ta.value.replace(/\s+$/, '') + '\n' + text : text;
    setVal(ta, v);
    try { ta.focus({ preventScroll: true }); ta.setSelectionRange(v.length, v.length); } catch (_) {}
    return { ok: ta.value === v };
  }
  /* 제타의 연필 버튼을 대신 눌러서, 지금 글이 expect와 같을 때만 text로 바꿔 저장 */
  async function editLast(text, expect) {
    const wait = (fn, ms) => new Promise(res => { const t0 = Date.now(); const iv = setInterval(() => { let v = null; try { v = fn(); } catch (_) {} if (v || Date.now() - t0 > ms) { clearInterval(iv); res(v || null); } }, 80); });
    const saveBtn = () => D.querySelector('button[aria-label="Save edit"]');
    const editBox = () => { let p = saveBtn(); for (let i = 0; i < 8 && p; i++) { p = p.parentElement; const t = p && p.querySelector('textarea'); if (t) return t; } return null; };
    const cancel = () => { const c = D.querySelector('button[aria-label="Cancel editing"]'); if (c) c.click(); };
    text = String(text || '').trim(); if (!text) return { ok: false, why: 'empty' };
    if (saveBtn()) return { ok: false, why: 'editing' };
    const eb = [...D.querySelectorAll('button[aria-label="Edit message"]')].pop();
    if (!eb) return { ok: false, why: 'nobtn' };
    eb.click();
    const ta = await wait(() => { const t = editBox(); return t && t.value ? t : null; }, 3000);
    if (!ta) { cancel(); return { ok: false, why: 'nobox' }; }
    if (!sameText(ta.value, expect)) { cancel(); return { ok: false, why: 'changed' }; }
    setVal(ta, text);
    await new Promise(r => setTimeout(r, 200));
    const sv = saveBtn();
    if (!sv || sv.disabled || ta.value !== text) { cancel(); return { ok: false, why: 'nosave' }; }
    sv.click();
    return (await wait(() => !saveBtn(), 6000)) ? { ok: true } : { ok: false, why: 'slow' };
  }
  if (location.origin === FRAME) {
    addEventListener('message', async e => {
      if (!ZETA.test(e.origin) || !e.data || (e.data.type !== 'rpk-put' && e.data.type !== 'rpk-edit')) return;
      let r; try { r = e.data.type === 'rpk-put' ? putText(String(e.data.text || ''), e.data.how) : await editLast(e.data.text, e.data.expect); } catch (_) { r = { ok: false }; }
      e.source.postMessage({ type: 'rpk-result', id: e.data.id, ...r }, e.origin);
    });
    return;
  }
  if (window.top !== window || !ZETA.test(location.origin)) return;
  function toFrame(msg, ms) {
    const f = [...D.querySelectorAll('iframe')].filter(x => /frame\.pingpong\.ai/.test(x.src || '') && !/warm\.html/.test(x.src)).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
    if (!f) return msg.type === 'rpk-put' ? Promise.resolve(putText(msg.text, msg.how)) : editLast(msg.text, msg.expect);
    const id = 'rpk' + Date.now() + Math.random().toString(36).slice(2, 6);
    return new Promise(res => {
      const done = r => { removeEventListener('message', h); clearTimeout(to); res(r); };
      const h = e => { if (e.origin === FRAME && e.data && e.data.type === 'rpk-result' && e.data.id === id) done(e.data); };
      const to = setTimeout(() => done({ ok: false, why: 'slow' }), ms);
      addEventListener('message', h);
      f.contentWindow.postMessage({ ...msg, id }, FRAME);
    });
  }
  const roomNow = () => (location.pathname.match(/\/rooms\/([0-9a-f-]{20,})/i) || [])[1] || '';

  /* ---------- 제타 읽기 (읽기만 함. 휴대폰 몰래보기와 같은 방식) ---------- */
  const API = 'https://api.zeta-ai.io';
  let seenAuth = '', goodAuth = '';
  try {
    const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.setRequestHeader;
    XMLHttpRequest.prototype.open = function (m, u) { this.__rpku = String(u); return XO.apply(this, arguments); };
    XMLHttpRequest.prototype.setRequestHeader = function (k, v) { try { if (/^authorization$/i.test(k) && this.__rpku.startsWith(API)) seenAuth = String(v); } catch (_) {} return XS.apply(this, arguments); };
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
      me: { name: (per && per.name) || prof.name || '', desc: (per && per.description) || prof.description || '' },
      chars: (plot.characters || []).map(c => ({ name: c.name || '', desc: c.description || '' })).filter(c => c.name),
      story: [plot.shortDescription, plot.longDescription, ...(plot.intros || []).map(x => [x.name, x.description].filter(Boolean).join(': '))].filter(x => x && x.length > 1).join('\n\n'),
      books: (plot.lorebooks || []).map(l => ({ id: l.id, title: l.title || '', items: l.items || [] })),
    };
  }
  async function readLore(books) {
    const l = await Promise.all(books.map(async b => { let it = b.items; try { const j = await zeta('/v1/lorebooks/' + b.id); it = (j.lorebook || j).items || it; } catch (_) {} return { b, it: it || [] }; }));
    return { miss: l.filter(x => !x.it.length).length, text: l.filter(x => x.it.length).map(({ b, it }) => `<<${b.title}>>\n` + it.map(i => `# ${i.name || (i.keywords || []).join(', ')}\n${i.content || ''}`).join('\n')).join('\n\n') };
  }
  /* 제타 수정 창에 뜨는 모양 그대로: 나레이션은 "@: ", 인물은 "@이름: " */
  const rawOf = (m, me) => { const c = (m.contents || []).filter(x => x.type === 'TEXT' && x.text); if (m.sender && m.sender.type === 'USER' && c.length === 1 && c[0].position !== 'NARRATOR' && (!c[0].speakerName || c[0].speakerName === me)) return c[0].text; return c.map(x => (x.position === 'NARRATOR' ? '@: ' : '@' + (x.speakerName || '') + ': ') + x.text).join('\n'); };
  /* 방 첫 턴부터 끝까지 [{t, s, raw, user}] */
  async function readTalk(room, me, signal) {
    let all = [], cur = null;
    for (let n = 0; n < 80; n++) {
      if (signal.aborted) throw new DOMException('', 'AbortError');
      const j = await zeta('/v1/rooms/' + room + '/messages?limit=500' + (cur ? '&cursor=' + encodeURIComponent(cur) : '')), page = j.messages || [];
      all = page.concat(all); if (!page.length || !j.nextCursor || j.nextCursor === cur) break; cur = j.nextCursor;
    }
    const seen = new Set();
    return all.filter(m => !seen.has(m.id) && seen.add(m.id)).map(m => { const user = !!(m.sender && m.sender.type === 'USER'); return { id: m.id, user, t: Date.parse(m.messageTime) || 0, raw: rawOf(m, me), s: (m.contents || []).filter(c => c.type === 'TEXT' && c.text).map(c => (c.position === 'NARRATOR' ? '지문' : c.speakerName || (user ? me : '상대')) + ': ' + c.text).join('\n') }; }).filter(m => m.s).sort((a, b) => a.t - b.t);
  }

  /* ---------- 저장 · 클로드 ---------- */
  const raw = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const LS = { get: (k, d) => raw('rpk:' + k, d), set(k, v) { try { localStorage.setItem('rpk:' + k, JSON.stringify(v)); return true; } catch (_) { return false; } } };
  const ckey = () => String(LS.get('ckey', '') || raw('ppk:ckey', '') || raw('nxt:ckey', '') || '').trim(); // 휴대폰 몰래보기·다음 턴에 넣어둔 키를 그대로 씀
  const MODELS = [['claude-opus-5-6', '오푸스 (제일 잘 씀)', 4, 20], ['claude-sonnet-5-6', '소넷 (중간)', 2, 10], ['claude-haiku-5-5', '하이쿠 (싸지만 말투가 덜 맞음)', .1, .5]], HK = MODELS[2][0];
  const short = id => ((MODELS.find(x => x[0] === id) || [])[1] || '').split(' ')[0];
  const model = () => { const m = LS.get('model', ''); return MODELS.some(x => x[0] === m) ? m : MODELS[0][0]; };
  const price = (u, id) => { const m = MODELS.find(x => x[0] === id); return (((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 1.25 + (u.cache_read_input_tokens || 0) * .1) * m[2] + (u.output_tokens || 0) * m[3]) / 1e6; };
  /* parts의 마지막 조각만 빼고는 한 번 읽은 걸 5분 동안 싸게 다시 읽음 (다시 추천받을 때 쌈) */
  async function claude(system, parts, signal, mod, onLive) {
    let r;
    try {
      r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal, cache: 'no-store', headers: { 'content-type': 'application/json', 'x-api-key': ckey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: mod, ...(mod === HK ? { thinking: { type: 'disabled' } } : { output_config: { effort: 'low' } }), stream: true, max_tokens: mod === HK ? 20000 : 32000, system, messages: [{ role: 'user', content: parts.map((t, i) => ({ type: 'text', text: t, ...(i < parts.length - 1 ? { cache_control: { type: 'ephemeral' } } : {}) })) }] }) });
    } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('클로드에 연결이 안 돼요. 인터넷을 확인하고 다시 눌러주세요.'); }
    if (!r.ok) {
      const j = await r.json().catch(() => ({})), m = String((j.error || {}).message || '');
      throw new Error(r.status === 401 ? 'API 키가 맞지 않아요. ⚙에서 키를 다시 넣어주세요.'
        : /usage limits/i.test(m) ? '클로드 콘솔에 정해둔 이번 달 사용 한도를 다 썼어요.'
        : /credit balance/i.test(m) ? 'API 크레딧이 없어요. 클로드 콘솔의 Billing에서 잔액을 확인해주세요.'
        : r.status === 429 || r.status >= 500 ? '클로드가 지금 바빠요. 조금 뒤에 다시 눌러주세요.' : '클로드가 답을 못 줬어요. (' + r.status + ' ' + m.slice(0, 120) + ')');
    }
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', out = '', stop = '', use = {};
    try {
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); const l = buf.split('\n'); buf = l.pop();
        for (const x of l) {
          if (!x.startsWith('data:')) continue; const e = JSON.parse(x.slice(5));
          if (e.type === 'message_start') use = { ...e.message.usage }; else if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') { out += e.delta.text; if (onLive) onLive(out); }
          else if (e.type === 'message_delta') { stop = e.delta.stop_reason; Object.assign(use, e.usage); } else if (e.type === 'error') throw new Error('클로드가 지금 바빠요. 조금 뒤에 다시 눌러주세요.');
        }
      }
    } catch (e) { if (e.name === 'AbortError' || /클로드/.test(e.message)) throw e; throw new Error('받다가 연결이 끊겼어요. 다시 눌러주세요.'); }
    if (!stop) throw new Error('받다가 연결이 끊겼어요. 다시 눌러주세요.');
    if (stop === 'refusal') throw new Error('클로드가 이 장면으로는 안 쓰겠다고 했어요.');
    return { text: out, use };
  }

  /* ---------- 대화가 아주 길면 오래된 앞부분은 한 번만 읽어 기록으로 남겨두고, 다음부터는 새로 생긴 부분만 읽음 ---------- */
  const MEMO = `롤플레이 대화의 지난 부분을 읽고, 나중에 이 대화의 다음 답변을 쓸 때 참고할 기록을 한국어로 남겨. 일어난 순서대로 짧은 줄로 쓰고 모두 합쳐 5000자 안으로.
- 있었던 일, 약속, 주고받은 물건, 두 사람 사이가 어떻게 달라졌는지, 아직 안 풀린 일
- 인물마다 말투가 드러나는 실제 대사 몇 개와 서로 부르는 말
- 대화에 나온 것만 쓰고 짐작은 쓰지 마`;
  async function story(room, me, ac, say) {
    let cost = 0, m = LS.get('m:' + room, null) || { t: 0, notes: [] };
    const add = r => { cost += price(r.use, HK); return r.text.trim(); };
    const all = await readTalk(room, me, ac.signal), len = a => a.reduce((n, x) => n + x.s.length + 1, 0);
    let fresh = all.filter(x => x.t > m.t);
    if (len(fresh) > 120000) {
      let k = fresh.length, n = 0; while (k > 0 && n < 60000) n += fresh[--k].s.length;
      const old = fresh.slice(0, k), parts = []; let p = [], z = 0;
      for (const x of old) { if (z && z + x.s.length > 70000) { parts.push(p); p = []; z = 0; } p.push(x); z += x.s.length; }
      if (p.length) parts.push(p);
      for (let i = 0; i < parts.length; i++) {
        say(`지난 이야기 읽는 중 ${i + 1}/${parts.length}`);
        const note = add(await claude(MEMO, [parts[i].map(x => x.s).join('\n')], ac.signal, HK));
        m = { t: parts[i][parts[i].length - 1].t, notes: [...m.notes, note] };
        if (m.notes.join('').length > 40000) m.notes = [add(await claude(MEMO.replace('5000자', '12000자').replace('대화의 지난 부분을', '기록 여러 개를'), [m.notes.join('\n\n')], ac.signal, HK))];
        LS.set('m:' + room, m);
      }
      fresh = fresh.slice(k);
    }
    return { notes: m.notes.join('\n\n'), fresh, all, cost };
  }

  const SYS = `너는 제타(AI 롤플레이 앱) 대화를 옆에서 봐주는 작가야. 설정, 로어북, 대화를 처음부터 끝까지 읽고 두 사람의 말투와 지금 상황을 파악한 다음, 답변을 추천해.
네가 쓴 글은 제타에 그대로 들어가고, 제타의 AI가 읽고 이어받아. 그래서 문학적인 멋보다 정확히 읽히는 게 먼저야.

[공통]
- 말투는 대화에 실제로 나온 것을 그대로 이어. 인물마다 말끝, 호칭, 존댓말과 반말, 욕의 세기, ㅋㅋ 같은 버릇까지 맞춰. 대화에 나온 것보다 세게 부풀리지 마.
- 대사는 실제로 입에서 나오는 말처럼 써. 반듯한 설명조는 쓰지 마. 감정은 느낌표와 말줄임표로 싣고 말끝을 흘려도 돼.
- 함축이나 은유로 남기지 말고 누가 무엇을 왜 하는지 분명히 써.
- 손등·볼·등받이를 두드리거나 토닥이는 동작은 쓰지 마. 이미 나온 대사나 동작을 되풀이하지 마.
- 설정, 로어북, 지난 대화에 나온 사실과 어긋나게 쓰지 마. 지난 일이나 약속을 꺼낼 만하면 "저번에", "지난번에"처럼 자연스럽게 한 번 다시 꺼내.
- 단위가 붙은 숫자는 아라비아 숫자로 써(28살, 3시간). "한 번" 같은 말은 그대로 둬.
- 기본은 짧게 써. [부탁]에 "장출"이 있으면 그때만 길게, 동작의 중간 단계와 구체적인 디테일까지 써.
- [부탁]이 있으면 6개 모두 그 부탁을 지켜.

[캐릭터 답변 고친 것 3개]
[마지막 캐릭터 답변 원문]을 고친 글 3개를 써. 통째로 갈아 끼울 글이라 처음부터 끝까지 다 써.
- 원문의 모양을 그대로 지켜. 줄마다 "@: "(나레이션)이나 "@이름: "(인물)로 시작하고, 지문은 *별표*로 감싸고 대사는 그대로 써. 원문에 없는 이름의 줄은 만들지 마.
- 이 답변에서 실제로 보이는 문제를 먼저 찾아. 예: 캐릭터 말투나 성격이 설정·지난 대화와 어긋남 / 사용자 캐릭터의 말·행동·속마음을 대신 써버림 / 설정이나 지난 일과 안 맞음 / 방금 한 말을 되풀이하거나 늘어짐 / 사용자의 마지막 말을 제대로 안 받음 / 장면이 안 나아감.
- 3개는 고치는 방향을 서로 다르게 해. 문제가 적으면 하나는 "문제만 살짝 고친 것"으로, 나머지는 캐릭터의 반응 자체를 다른 결로 바꾼 것으로 써.
- 사용자 캐릭터의 대사나 행동을 새로 지어내지 마. 길이는 원문과 비슷하게.

[내가 보낼 답 3개]
사용자 캐릭터가 지금 보낼 답 3개를 써. 방향(감정, 태도, 장면이 흘러갈 쪽)을 서로 다르게 해.
- 사용자가 지금까지 쓴 방식과 똑같이 써. [사용자가 최근에 보낸 글 원문]을 보고 길이, 지문을 쓰는지, "@이름:" 줄을 쓰는지, 말버릇을 그대로 맞춰. 사용자가 대사 한두 줄만 쓰는 사람이면 대사 한두 줄만 써.
- 상대 캐릭터의 대사나 반응은 쓰지 마.
- [마지막 캐릭터 답변 원문]이 "없음"이면 사용자가 방금 보낸 말에 이어서 덧붙일 말을 써.

[답하는 형식]
아래 모양 그대로만 써. 코드블록, 인사, 머리말, 덧붙이는 말은 쓰지 마. "===" 줄의 방향 이름은 10자 안쪽.
===파악===
상대 말투: (한 줄)
내 말투: (한 줄)
지금 상황: (한두 줄)
===캐릭터 1 · 방향 이름===
왜: (원문의 무엇이 걸렸고 어떻게 고쳤는지 쉬운 말 한 줄)
(고친 글 전체)
===캐릭터 2 · 방향 이름===
왜: ...
(고친 글 전체)
===캐릭터 3 · 방향 이름===
왜: ...
(고친 글 전체)
===내 답 1 · 방향 이름===
(글)
===내 답 2 · 방향 이름===
(글)
===내 답 3 · 방향 이름===
(글)
[마지막 캐릭터 답변 원문]이 "없음"이면 캐릭터 칸 3개는 빼고 써.`;
  function parse(t) {
    t = String(t).replace(/^[ \t]*```[^\n]*$/gm, '');
    const re = /^[ \t]*={2,}[ \t]*(파악|캐릭터|내 ?답)[ \t]*(\d)?[ \t]*[·.:)\-]?[ \t]*(.*?)[ \t]*={2,}[ \t]*$/gm, marks = []; let m;
    while ((m = re.exec(t))) marks.push({ i: m.index, e: re.lastIndex, k: m[1][0], tag: (m[3] || '').trim().slice(0, 24) });
    const out = { read: '', ch: [], me: [] };
    marks.forEach((k, n) => {
      let b = t.slice(k.e, n + 1 < marks.length ? marks[n + 1].i : t.length).trim(); if (!b) return;
      if (k.k === '파') out.read = b;
      else if (k.k === '캐') { let why = ''; b = b.replace(/^왜[ \t]*[:：][ \t]*(.*)\n?/, (_, w) => { why = w.trim(); return ''; }).trim(); if (b) out.ch.push({ tag: k.tag, why, text: b }); }
      else out.me.push({ tag: k.tag, text: b });
    });
    out.ch = out.ch.slice(0, 3); out.me = out.me.slice(0, 3);
    return out;
  }

  /* ---------- 상태 ---------- */
  const S = { open: false, room: '', tab: 'ch', busy: null, step: '', live: '', err: '', ok: '', at: 0, set: false, long: false, readOpen: false };
  const sets = room => { const v = LS.get('r:' + room, null); return Array.isArray(v) ? v : []; };
  function keep(room, list) {
    if (LS.set('r:' + room, list)) return;
    try { const old = Object.keys(localStorage).filter(k => k.startsWith('rpk:r:') && k !== 'rpk:r:' + room); old.slice(0, Math.ceil(old.length / 2)).forEach(k => localStorage.removeItem(k)); } catch (_) {}
    LS.set('r:' + room, list.slice(0, 2));
  }
  const cur = () => sets(S.room)[S.at] || null;

  async function run() {
    const room = roomNow(); if (!room || S.busy) return;
    if (!ckey()) { S.set = true; S.err = '클로드 API 키를 먼저 넣어주세요.'; return draw(); }
    const ask = (root.getElementById('ask') || {}).value || ''; LS.set('ask:' + room, ask);
    const ac = new AbortController(), say = t => { S.step = t; if (S.busy === ac) draw(); };
    Object.assign(S, { busy: ac, err: '', ok: '', live: '', step: '설정 읽는 중' }); draw();
    try {
      const i = await readInfo(room), me = i.me.name || '나';
      say(i.books.length ? `로어북 ${i.books.length}개 읽는 중` : '설정 읽는 중');
      const lore = await readLore(i.books); say('대화 처음부터 읽는 중');
      const st = await story(room, me, ac, say), all = st.all;
      if (!all.length) throw new Error('이 방에 아직 대화가 없어요.');
      const last = all[all.length - 1], orig = last.user ? '' : last.raw, mine = all.filter(x => x.user).slice(-8).map(x => x.raw);
      const base = i.chars.map((c, n) => `[${n ? '같이 나오는 인물' : '상대 캐릭터'}]\n${c.name}\n${c.desc}`).join('\n\n') + `\n\n[사용자 캐릭터 = 나]\n${i.me.name}\n${i.me.desc}`
        + (i.story ? `\n\n[이야기 배경]\n${i.story}` : '') + (lore.text ? `\n\n[로어북]\n${lore.text.slice(0, 80000)}` : '');
      /* 대화 앞부분은 40턴마다만 끊는 자리가 바뀜 → 5분 안에 다시 누르면 앞부분은 싸게 다시 읽음 */
      const cut = Math.max(0, Math.floor((st.fresh.length - 8) / 40) * 40), lines = a => a.map(x => x.s).join('\n');
      const talk = (st.notes ? `[처음부터 있었던 일 기록]\n${st.notes}\n\n` : '') + `[대화 — 아래로 갈수록 최근. 줄 맨 앞 이름이 그 말을 한 사람이고 '지문'은 나레이션]\n${lines(st.fresh.slice(0, cut))}`;
      const rest = `[대화 이어서 — 여기가 가장 최근]\n${lines(st.fresh.slice(cut))}\n\n`;
      const tail = `[사용자가 최근에 보낸 글 원문 — 오래된 것부터]\n${mine.length ? mine.map((x, n) => `(${n + 1})\n${x}`).join('\n') : '없음'}\n\n[마지막 캐릭터 답변 원문]\n${orig || '없음'}\n\n[부탁]\n${[S.long ? '장출로 써줘.' : '', ask.trim()].filter(Boolean).join('\n') || '없음'}`;
      say('말투 파악하고 답변 쓰는 중');
      const mod = model(), r = await claude(SYS, [base, talk, rest + tail], ac.signal, mod, t => { S.live = t; if (S.busy === ac && S.open) live(); });
      const p = parse(r.text);
      if (!p.me.length && !p.ch.length) throw new Error('클로드 답이 이상하게 와서 못 나눴어요. 다시 눌러주세요.');
      const set = { t: Date.now(), last: last.id, orig, now: orig, ask: ask.trim(), long: S.long, miss: lore.miss, cost: st.cost + price(r.use, mod), mod, ...p };
      keep(room, [set, ...sets(room)].slice(0, 6));
      if (S.room === room) { S.at = 0; if (!p.ch.length) S.tab = 'me'; }
    } catch (e) { if (e.name !== 'AbortError') S.err = e.message || String(e); }
    if (S.busy === ac) { S.busy = null; S.step = ''; S.live = ''; draw(); }
  }
  const WHY = { nobtn: '제타의 연필(수정) 버튼이 안 보여요. 맨 마지막 캐릭터 답변만 고칠 수 있어요.', editing: '제타에서 이미 수정 창이 열려 있어요. 닫고 다시 눌러주세요.', nobox: '수정 창이 안 열렸어요. 다시 눌러주세요.', changed: '그사이 마지막 답변이 바뀌었어요. "다시 추천받기"를 눌러주세요.', nosave: '저장 버튼이 안 눌려요. 제타 화면을 확인해주세요.', slow: '저장을 눌렀는데 확인을 못 했어요. 제타 화면을 확인해주세요.', empty: '넣을 글이 없어요.' };
  async function fix(text) {
    const room = S.room, l = sets(room), s = l[S.at]; if (!s || !s.orig) return;
    S.err = ''; S.ok = ''; S.fixing = true; draw();
    const r = await toFrame({ type: 'rpk-edit', text, expect: s.now || s.orig }, 12000);
    S.fixing = false;
    if (r.ok) { s.now = text; keep(room, l); S.ok = text === s.orig ? '원래 답변으로 되돌렸어요.' : '캐릭터 답변을 고쳤어요. 원래 답변은 아래에 남아 있어요.'; }
    else S.err = WHY[r.why] || '못 고쳤어요. 다시 눌러주세요.';
    draw();
  }
  async function put(text, how) { S.err = ''; const r = await toFrame({ type: 'rpk-put', text, how }, 2500); if (r.ok) { S.ok = '입력창에 넣었어요. 전송은 직접 눌러주세요.'; } else S.err = '입력창을 못 찾았어요.'; draw(); }
  async function copy(text) { try { await navigator.clipboard.writeText(text); S.ok = '복사했어요.'; S.err = ''; } catch (_) { S.err = '복사를 못 했어요.'; } draw(); }

  /* 도트 수정구슬 (12×12). 배경 없이 그림만 */
  const BALL = ['....KKKK....', '..KKBBBBKK..', '.KBBWBBBBBK.', '.KBWWBBBBBK.', 'KBBWBBBBBBBK', 'KBBBBBBBWBBK', 'KBBBBBBBBBBK', '.KBBBBBBBBK.', '.KBBBBBBBBK.', '..KKBBBBKK..', '..KOOOOOOK..', '.KKKKKKKKKK.'], BALLC = { K: '#1b1b1b', B: '#8f6fe0', W: '#fff', O: '#a8703a' };
  const ball = n => `<svg viewBox="0 0 12 12" width="${n}" height="${n}" shape-rendering="crispEdges" style="display:block;pointer-events:none">${BALL.map((r, y) => [...r].map((c, x) => c === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${BALLC[c]}"/>`).join('')).join('')}</svg>`;
  /* ---------- 화면 (윈도우 98 결, 밝게) ---------- */
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const host = D.createElement('div'); host.id = 'rpk-host'; host.style.cssText = 'all:initial;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
  @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css');
  *{box-sizing:border-box;font-family:'Pretendard',-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;letter-spacing:0;-webkit-text-fill-color:currentColor;scrollbar-width:thin;scrollbar-color:#808080 #dfdfdf}
  .w{position:fixed;right:16px;bottom:76px;width:420px;height:min(660px,calc(100vh - 96px));min-width:240px;min-height:200px;max-width:calc(100vw - 12px);max-height:calc(100vh - 12px);display:none;flex-direction:column;background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:1px 1px 0 #000,0 8px 24px #0004;color:#000;font-size:13px;line-height:1.5;z-index:2147483000;overflow:hidden}
  .w.on{display:flex}
  .rz{position:absolute;right:0;bottom:0;width:22px;height:22px;cursor:nwse-resize;touch-action:none;z-index:5;background:linear-gradient(135deg,transparent 0 50%,#808080 50% 58%,transparent 58% 66%,#808080 66% 74%,transparent 74% 82%,#808080 82% 90%,transparent 90%)}
  .tt{flex:none;display:flex;align-items:center;gap:6px;height:24px;padding:0 3px 0 6px;background:linear-gradient(90deg,#000080,#1084d0);color:#fff;font-weight:700;font-size:12.5px;cursor:move;user-select:none;-webkit-user-select:none;touch-action:none}
  .tt span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  button{font:inherit;color:#000;background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;padding:2px 8px;min-height:24px;cursor:pointer;white-space:nowrap}
  button:active{border-color:#404040 #fff #fff #404040}
  button:disabled{color:#808080;cursor:default}
  .tt button{min-height:18px;width:20px;padding:0;font-size:11px;line-height:1;font-weight:700}
  .tabs{flex:none;display:flex;gap:2px;padding:4px 4px 0}
  .tabs button{border-bottom:0;padding:3px 10px}
  .tabs button.on{font-weight:700;background:#fff;position:relative;top:2px}
  .bd{flex:1;min-height:0;overflow:auto;margin:0 4px;padding:6px;background:#fff;border:2px solid;border-color:#404040 #fff #fff #404040}
  .ft{flex:none;padding:4px;display:flex;flex-direction:column;gap:4px}
  .row{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
  textarea,input[type=text],input[type=password],select{font:inherit;width:100%;border:2px solid;border-color:#404040 #fff #fff #404040;background:#fff;color:#000;padding:3px 5px;resize:none;outline:none;border-radius:0}
  .cd{border:1px solid #808080;margin:0 0 8px;background:#fff}
  .ch{display:flex;align-items:center;gap:6px;padding:3px 8px;background:#dfe8f6;border-bottom:1px solid #808080;font-weight:700}
  .ch i{font-style:normal;display:inline-block;min-width:16px;text-align:center;background:#000080;color:#fff;font-size:11px}
  .ch.now{background:#fff3c4}
  .why{padding:5px 10px;background:#f4f4f4;border-bottom:1px dotted #808080;color:#333;font-size:12.5px;line-height:1.55}.why b{color:#000080}
  .tx{padding:8px 10px;word-break:break-word;font-size:13.5px;line-height:1.65}
  .ln{margin:0 0 9px}.ln:last-child{margin:0}
  .nar{background:#f6f4ee;border-left:3px solid #c9c2ae;padding:4px 8px}
  .nm{display:block;color:#000080;font-size:12px;line-height:1.4;margin-bottom:1px}
  .act{color:#777}
  .say{color:#000;font-weight:500}
  .nar .act{color:#666}
  .seg{display:flex}.seg button{padding:2px 7px}.seg button.on{border-color:#404040 #fff #fff #404040;background:#fff;font-weight:700}
  .cb{display:flex;gap:4px;padding:2px 10px 8px;flex-wrap:wrap}
  .sm{font-size:12px;color:#444}
  .msg{padding:3px 6px;font-size:12px;border:1px solid #808080;margin:0 0 6px}
  .msg.e{background:#ffe1e1;color:#900}.msg.o{background:#e3f6e3;color:#064}
  .rd{border:1px solid #808080;background:#fffbe6;padding:5px 8px;margin:0 0 8px;font-size:12.5px;line-height:1.6;white-space:pre-wrap}
  .emp{padding:18px 8px;text-align:center;color:#444}
  .pv{white-space:pre-wrap;word-break:break-word;color:#555;font-size:12px}
  label{display:flex;align-items:center;gap:3px;cursor:pointer;white-space:nowrap}
  @media (max-width:560px){.w{right:6px;left:6px;bottom:64px;width:auto;height:min(560px,calc(100vh - 80px))}}
  </style><div class="w" id="w"></div>`;
  const win = root.getElementById('w'), RZ = '<div class="rz" id="rz" title="끌어서 크기 바꾸기"></div>';
  function fit() { const g = LS.get('win', null); if (g && g.w) box(g.l, g.t, g.w, g.h); }
  /* 읽기 편하게: 나레이션은 회색 칸, 인물은 이름 아래에 지문(회색)과 대사(검정)를 줄마다 따로. 별표는 화면에서만 숨김 */
  const body = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean).map(line => {
    const m = line.match(/^@([^:\n]{0,40}):\s*(.*)$/), name = m ? m[1].trim() : '', rest = m ? m[2] : line;
    const parts = rest.split(/(\*[^*\n]+\*)/).map(x => x.trim()).filter(Boolean).map(x => /^\*[^*\n]+\*$/.test(x) ? `<div class="act">${h(x.slice(1, -1))}</div>` : `<div class="say">${h(x)}</div>`).join('');
    return m && !name ? `<div class="ln nar">${parts}</div>` : `<div class="ln">${name ? `<b class="nm">${h(name)}</b>` : ''}${parts}</div>`;
  }).join('');
  function live() { const p = root.getElementById('pv'); if (p) { p.textContent = S.live.slice(-600); const b = root.querySelector('.bd'); b.scrollTop = b.scrollHeight; } }
  function draw() {
    if (!S.open) { win.className = 'w'; return; }
    win.className = 'w on'; fit();
    const l = sets(S.room), s = l[S.at] || null, keepAsk = (root.getElementById('ask') || {}).value, ask = keepAsk != null ? keepAsk : LS.get('ask:' + S.room, '');
    let o = `<div class="tt" id="tt">${ball(12)}<span>답변 추천</span><button data-a="set" title="설정">⚙</button><button data-a="x" title="닫기">✕</button></div>`;
    if (S.set) {
      o += `<div class="bd" style="margin-top:4px"><div class="sm" style="margin-bottom:4px">클로드 API 키 ${ckey() ? '(넣어져 있음. 바꿀 때만 다시 넣기)' : '(휴대폰 몰래보기·다음 턴에 넣은 키가 있으면 그대로 써요)'}</div><input type="password" id="key" placeholder="sk-ant-..." autocomplete="off"><div class="sm" style="margin:8px 0 4px">글 쓰는 모델</div><select id="mod">${MODELS.map(m => `<option value="${m[0]}" ${m[0] === model() ? 'selected' : ''}>${m[1]}</option>`).join('')}</select><div class="sm" style="margin-top:8px">키는 이 기기에만 저장되고 클로드(api.anthropic.com)로만 보내요.</div>${S.err ? `<div class="msg e" style="margin-top:6px">${h(S.err)}</div>` : ''}</div><div class="ft"><div class="row"><button data-a="save">저장</button><button data-a="set">돌아가기</button></div></div>`;
      win.innerHTML = o + RZ; return;
    }
    o += `<div class="tabs"><button data-a="tab" data-v="ch" class="${S.tab === 'ch' ? 'on' : ''}">캐릭터 답변 고치기</button><button data-a="tab" data-v="me" class="${S.tab === 'me' ? 'on' : ''}">내가 보낼 답</button></div><div class="bd">`;
    if (S.err) o += `<div class="msg e">${h(S.err)}</div>`;
    if (S.ok) o += `<div class="msg o">${h(S.ok)}</div>`;
    if (S.busy) o += `<div class="emp">${h(S.step || '읽는 중')}…<br><span class="sm">대화가 길면 1~2분 걸려요</span></div><div class="pv" id="pv"></div>`;
    else if (!s) o += `<div class="emp">아래 <b>읽고 추천받기</b>를 누르면<br>설정·로어북·대화를 처음부터 끝까지 읽고<br>캐릭터 답변 고친 것 3개와<br>내가 보낼 답 3개를 써 줘요.</div>`;
    else {
      if (s.read) o += `<div class="rd"><b data-a="rd" style="cursor:pointer">${S.readOpen ? '▾' : '▸'} 이렇게 파악했어요</b>${S.readOpen ? '\n' + h(s.read) : ''}</div>`;
      if (s.miss) o += `<div class="msg e">로어북 ${s.miss}개는 못 읽었어요.</div>`;
      if (S.tab === 'ch') {
        if (!s.ch.length) o += `<div class="emp">마지막 말이 내가 보낸 말이라 고칠 캐릭터 답변이 없어요.<br>캐릭터 답변이 온 뒤에 다시 눌러주세요.</div>`;
        s.ch.forEach((c, n) => { const on = sameText(s.now, c.text); o += `<div class="cd"><div class="ch ${on ? 'now' : ''}"><i>${n + 1}</i>${h(c.tag || '고친 것')}${on ? ' · 지금 이걸로 들어가 있음' : ''}</div>${c.why ? `<div class="why"><b>고친 점</b> ${h(c.why)}</div>` : ''}<div class="tx">${body(c.text)}</div><div class="cb"><button data-a="fix" data-v="${n}" ${on || S.fixing ? 'disabled' : ''}>이걸로 고치기</button><button data-a="copy" data-k="ch" data-v="${n}">복사</button></div></div>`; });
        if (s.orig) { const on = sameText(s.now, s.orig); o += `<div class="cd"><div class="ch ${on ? 'now' : ''}">원래 답변${on ? ' · 지금 그대로' : ''}</div><div class="tx">${body(s.orig)}</div><div class="cb"><button data-a="fix" data-v="o" ${on || S.fixing ? 'disabled' : ''}>원래대로 되돌리기</button></div></div>`; }
      } else {
        if (!s.me.length) o += `<div class="emp">내가 보낼 답이 안 왔어요. 다시 눌러주세요.</div>`;
        s.me.forEach((c, n) => { o += `<div class="cd"><div class="ch"><i>${n + 1}</i>${h(c.tag || '보낼 답')}</div><div class="tx">${body(c.text)}</div><div class="cb"><button data-a="put" data-v="${n}">입력창에 넣기</button><button data-a="add" data-v="${n}">쓰던 글 뒤에 붙이기</button><button data-a="copy" data-k="me" data-v="${n}">복사</button></div></div>`; });
      }
      o += `<div class="sm">${new Date(s.t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}에 받음${s.mod ? ' · ' + short(s.mod) + '가 씀' : ''} · 약 ${Math.max(1, Math.round(s.cost * 1450))}원${s.ask ? ' · 부탁: ' + h(s.ask.slice(0, 40)) : ''}${s.long ? ' · 장출' : ''}</div>`;
    }
    o += `</div><div class="ft"><textarea id="ask" rows="2" placeholder="부탁 (안 써도 됨) 예: 수현이 좀 더 틱틱대게 / 나는 화 안 풀린 걸로">${h(ask)}</textarea><div class="row">${S.busy ? `<button data-a="stop">그만</button>` : `<button data-a="run"><b>${s ? '다시 추천받기' : '읽고 추천받기'}</b></button>`}<span class="seg" title="글 쓰는 모델">${MODELS.slice(0, 2).map(m => `<button data-a="mod" data-v="${m[0]}" class="${model() === m[0] ? 'on' : ''}" ${S.busy ? 'disabled' : ''}>${short(m[0])}</button>`).join('')}</span><label><input type="checkbox" id="long" ${S.long ? 'checked' : ''}>장출</label><span style="flex:1"></span>${l.length > 1 ? `<button data-a="prev" ${S.at >= l.length - 1 || S.busy ? 'disabled' : ''} title="이전에 받은 묶음">◀</button><span class="sm">${l.length - S.at}/${l.length}</span><button data-a="next" ${S.at <= 0 || S.busy ? 'disabled' : ''} title="다음 묶음">▶</button>` : ''}</div></div>`;
    const sc = (root.querySelector('.bd') || {}).scrollTop || 0;
    win.innerHTML = o + RZ; const b = root.querySelector('.bd'); if (b) b.scrollTop = sc; if (S.busy) live();
  }
  function toggle(v) {
    S.open = v == null ? !S.open : v;
    if (S.open) { const r = roomNow(); if (r !== S.room) Object.assign(S, { room: r, at: 0, err: '', ok: '', set: false, tab: 'ch' }); const s = cur(); if (s && !s.ch.length) S.tab = 'me'; win.innerHTML = ''; }
    draw(); tick();
  }
  root.addEventListener('change', e => { if (e.target.id === 'long') S.long = e.target.checked; });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a, v = b.dataset.v, s = cur();
    S.ok = ''; if (a !== 'save') S.err = '';
    if (a === 'x') return toggle(false);
    if (a === 'run') return run();
    if (a === 'stop') { if (S.busy) S.busy.abort(); S.busy = null; S.step = ''; }
    else if (a === 'set') S.set = !S.set;
    else if (a === 'save') { const k = root.getElementById('key').value.trim(); if (k) LS.set('ckey', k); LS.set('model', root.getElementById('mod').value); S.err = ''; S.set = false; }
    else if (a === 'tab') { if (S.tab !== v) { S.tab = v; const d = root.querySelector('.bd'); if (d) d.scrollTop = 0; } }
    else if (a === 'mod') LS.set('model', v);
    else if (a === 'rd') S.readOpen = !S.readOpen;
    else if (a === 'prev') S.at++;
    else if (a === 'next') S.at--;
    else if (a === 'fix') return fix(v === 'o' ? s.orig : s.ch[+v].text);
    else if (a === 'put') return put(s.me[+v].text, 'set');
    else if (a === 'add') return put(s.me[+v].text, 'append');
    else if (a === 'copy') return copy(s[b.dataset.k][+v].text);
    draw();
  });
  /* 제목줄을 끌면 옮기고, 오른쪽 아래 모서리를 끌면 크기가 바뀜 (손가락으로도 됨). 자리와 크기는 이 기기에 기억 */
  let mv = null;
  const box = (l, t, w, h) => { w = Math.max(240, Math.min(innerWidth - 4, w)); h = Math.max(200, Math.min(innerHeight - 4, h)); l = Math.max(0, Math.min(innerWidth - w, l)); t = Math.max(0, Math.min(innerHeight - h, t)); Object.assign(win.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px', right: 'auto', bottom: 'auto' }); return { l, t, w, h }; };
  root.addEventListener('pointerdown', e => {
    const rz = e.target.closest('#rz'), t = rz || e.target.closest('#tt'); if (!t || (!rz && e.target.closest('button'))) return;
    const r = win.getBoundingClientRect(); mv = { rz: !!rz, x: e.clientX, y: e.clientY, l: r.left, t: r.top, w: r.width, h: r.height, g: null }; e.preventDefault(); try { t.setPointerCapture(e.pointerId); } catch (_) {}
  });
  root.addEventListener('pointermove', e => { if (!mv) return; const dx = e.clientX - mv.x, dy = e.clientY - mv.y; mv.g = mv.rz ? box(mv.l, mv.t, mv.w + dx, mv.h + dy) : box(mv.l + dx, mv.t + dy, mv.w, mv.h); });
  const drop = () => { if (mv && mv.g) LS.set('win', mv.g); mv = null; }; root.addEventListener('pointerup', drop); root.addEventListener('pointercancel', drop);
  addEventListener('resize', () => { if (S.open) fit(); });

  /* ---------- 수정구슬 버튼 (끌어서 옮길 수 있음) ---------- */
  const fab = D.createElement('button');
  fab.id = 'rpk-fab'; fab.type = 'button'; fab.title = '답변 추천'; fab.setAttribute('aria-label', '답변 추천'); fab.innerHTML = ball(24);
  fab.style.cssText = 'all:initial;position:fixed;z-index:2147483001;width:32px;height:32px;display:none;align-items:center;justify-content:center;box-sizing:border-box;background:none;border:0;line-height:1;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;';
  const place = () => { const p = LS.get('pos', null), x = p ? p.x * innerWidth : innerWidth - 40, y = p ? p.y * innerHeight : innerHeight - 340; fab.style.left = Math.max(2, Math.min(innerWidth - 34, x)) + 'px'; fab.style.top = Math.max(2, Math.min(innerHeight - 34, y)) + 'px'; };
  let drag = null, moved = 0;
  fab.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, l: fab.offsetLeft, t: fab.offsetTop, mv: false }; try { fab.setPointerCapture(e.pointerId); } catch (_) {} });
  fab.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.mv && Math.hypot(dx, dy) < 7) return; drag.mv = true; fab.style.left = drag.l + dx + 'px'; fab.style.top = drag.t + dy + 'px'; });
  const up = () => { if (!drag) return; const m = drag.mv; drag = null; if (m) { LS.set('pos', { x: fab.offsetLeft / innerWidth, y: fab.offsetTop / innerHeight }); place(); moved = Date.now(); } };
  fab.addEventListener('pointerup', up); fab.addEventListener('pointercancel', up);
  fab.addEventListener('click', e => { e.stopPropagation(); if (Date.now() - moved > 350) toggle(); });
  function tick() {
    if (!D.body) return;
    if (!host.isConnected) D.body.appendChild(host);
    if (!fab.isConnected) D.body.appendChild(fab);
    const room = roomNow(), show = room && !S.open ? 'flex' : 'none'; /* 창이 열려 있는 동안은 버튼이 글을 안 가리게 숨김 (✕로 닫으면 다시 나옴) */
    if (fab.style.display !== show) { fab.style.display = show; place(); }
    if (S.open && room !== S.room) { if (S.busy) { S.busy.abort(); S.busy = null; } toggle(false); }
  }
  addEventListener('resize', place); tick(); setInterval(tick, 700);
})();
