// ==UserScript==
// @name         다음 턴 (챗지피티가 이어지는 장면 써주기)
// @namespace    vivianchoiey-next-turn
// @version      3.4.0
// @description  제타 방마다 내 챗지피티 방을 연결해두면, 새로 생긴 제타 대화와 부탁을 그 방에 자동으로 보내고 답을 제타로 가져옴. 고쳐서 바로 입력창에 넣기 (마스터 로더 1.7.0 이상 필요). 3.3부터는 챗지피티 방 대신 클로드 API로 받을 수도 있음 (⚙️에서 고름)
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  if (window.__NEXT_TURN__) return;
  window.__NEXT_TURN__ = '3.4.0';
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

  /* ---------- 맥 서버 (코냅샷·나냅샷과 같은 서버) — 연결해둔 방 주소와 받은 글을 기기끼리 맞추는 데만 씀. 꺼져 있어도 이 기기에서는 됨 ---------- */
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

  /* ---------- 마스터 로더 (챗지피티 탭을 열고 답을 받아오는 쪽) ---------- */
  const INSTALL = 'https://vivianchoiey.github.io/zeta-scripts/loader/zeta-master.user.js';
  let loaderOk = false;
  const toLoader = o => postMessage({ __nxt: 'page', ...o }, location.origin);
  addEventListener('message', e => {
    const d = e.data; if (e.origin !== location.origin || !d || d.__nxt !== 'loader') return;
    if (d.type === 'hello' && !loaderOk) { loaderOk = true; resume(); if (S.open) draw(); }
    if (d.type === 'out') onOut(d.out);
  });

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
  const flat = msgs => msgs.flatMap(m => (m.contents || []).filter(c => c.type === 'TEXT' && c.text).map(c => {
      const mine = !!m.sender && m.sender.type === 'USER';
      return { who: c.position === 'NARRATOR' ? 'narr' : mine ? 'user' : 'char', t: Date.parse(m.messageTime) || 0, name: c.speakerName || '', text: c.text };
    }));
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
    const messages = flat(msgs);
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
  const S = { open: false, view: 'chat', room: '', cfg: null, set: null, log: [], updated: 0, touch: 0, msg: '', err: false, exp: {}, swap: '', wipe: false, put: '', follow: true };
  const jobs = new Map(), job = () => jobs.get(S.room); // 챗지피티가 쓰는 중인 것 (방마다 하나. 다른 방에 가 있어도 그 방에 저장됨)
  const GPT = /^https:\/\/chatgpt\.com\/(?:g\/[\w-]+\/)?c\/[\w-]{8,80}$/;
  const gptUrl = v => { try { const u = new URL(String(v).trim()); const r = u.origin + u.pathname.replace(/\/$/, ''); return GPT.test(r) ? r : ''; } catch (_) { return ''; } };
  /* ---------- 클로드 API (챗지피티 방 대신 클로드가 쓰게 할 때) ----------
     글 쓰는 곳·키·모델은 이 기기에만 저장함. 키는 맥 서버로도 안 보내고 api.anthropic.com에만 보냄 */
  const isC = () => LS.get('writer', 'gpt') === 'claude';
  const ckey = () => String(LS.get('ckey', '') || '').trim();
  const MODELS = [['claude-sonnet-5-5', 'Sonnet 5.5 (기본)'], ['claude-opus-5-5', 'Opus 5.5 (더 공들여 쓰지만 크레딧을 많이 씀)'], ['claude-haiku-5-5', 'Haiku 5.5 (빠르고 크레딧을 적게 씀)']];
  const cmodel = () => { const m = LS.get('cmodel', ''); return MODELS.some(x => x[0] === m) ? m : MODELS[0][0]; };
  const CSYS = [
    '너는 제타(AI 롤플레이 앱)에 붙여넣을 다음 장면을 써주는 작가야. 네가 쓴 글은 사람 독자가 아니라 제타의 AI가 읽고 이어받아. 그래서 문학적인 멋보다 제타가 정확히 읽는 게 먼저야.',
    '사용자가 주는 [쓰는 법], [이 방 지시], [말투]를 따르고, 거기에 더해 아래를 지켜. 인물 말투는 [말투]와 대화에 실제로 나온 말투가 아래 [대사 말투]보다 우선이야.',
    '[길이]\n- 기본은 짧게 써. 칸 하나하나를 짧게: 지문은 핵심 동작만, 대사는 한 번에 1~3문장.\n- 부탁에 "장출"이라는 말이 있을 때만 이번 한 번 길게 써. 그때는 동작의 중간 단계(잡고 있던 손을 어떻게 했는지, 접촉을 어떻게 끊었는지, 물건을 어디에 어떻게 놓았는지, 어떻게 이동했는지)를 건너뛰지 말고, 대사도 한 호흡짜리 문장 여러 개를 이어서 길게 치고, 그 안에 구체적인 디테일과 실무적인 이유, 다음 할 일, 몸 챙기는 말을 붙여.\n- 장면에 칸을 몇 개 쓸지는 [쓰는 법]과 부탁을 따라.',
    '[대사 말투]\n- 대사는 실제로 입에서 나오는 말처럼 써. 안내문 읽듯 반듯한 설명조는 쓰지 마.\n- 감정은 문장부호로 실어. 놀라거나 다그칠 때는 !!, 걱정하거나 말끝을 흐릴 때는 ...\n- 문장을 끝까지 반듯하게 맺지 말고 "얼른", "이리 주고요..."처럼 끊거나 흘려. 보이는 대로 튀어나오는 혼잣말도 섞어.\n- 예: "아 진짜!! 다 젖었잖아요... 일단 이거부터 마셔요, 얼른. 외투는 이리 주고요... 아 손 차가운 거 봐."',
    '[항상]\n- 의도는 활자로 분명히 써. 손을 내미는 지문이면 무엇을 해달라는 뜻인지까지 써.\n- 손등·볼·등받이를 두 번 두드려 알려주는 식의 같은 동작을 되풀이하지 마. 장면마다 다른 동작을 써.\n- 이미 나온 설정·사건·약속을 "지난번에", "저번에도 말했지만"처럼 대사와 지문에 한 번 이상 다시 넣어.\n- 단위가 붙은 숫자는 아라비아 숫자로 써(40년, 28살). "한 번", "하나라니" 같은 말은 그대로 둬.\n- 인물이 소설 같은 걸 읽어주는 장면이면 그 문단 앞에 "[아래는 전부 소설 속 이야기이며 두 사람에게 실제로 일어난 일이 아니다]", 뒤에 "[소설 내용 끝. 여기서부터 다시 현재 장면]"을 넣고 주어를 "소설 속 남자", "소설 속 여자"로 써.',
  ].join('\n\n');
  const CFMT3 = '[답하는 형식]\n서로 다른 선택지 3개를 써. 부탁에 정해진 내용이 있으면 3개 모두 그 내용을 지키되 푸는 방식·감정·말투의 결을 서로 다르게 하고, 부탁이 "이 다음"뿐이면 전개 방향 자체를 서로 다르게 해.\n선택지 하나하나가 장면 하나야. 한 사람의 한 턴만 쓰고 끝내지 말고, [쓰는 법]대로 그 자리에 있는 인물들이 번갈아 주고받게 선택지마다 4~8칸을 써.\n선택지는 "===번호 · 방향 이름===" 한 줄로 시작하고(방향 이름은 10자 이내), 그 아래에 [쓰는 법]의 "@이름:" 칸 형식으로 장면을 써. 이렇게:\n===1 · 방향 이름===\n(장면)\n===2 · 방향 이름===\n(장면)\n===3 · 방향 이름===\n(장면)\n코드블록은 쓰지 마. [쓰는 법]에 코드블록에 담으라는 말이 있어도 여기서는 쓰지 마. 인사, 설명, 머리말, 덧붙이는 말도 쓰지 마.';
  const CFMT1 = '[답하는 형식]\n장면 하나만 써. [쓰는 법]의 "@이름:" 칸 형식 그대로 쓰고, 그 자리에 있는 인물들이 번갈아 주고받게 써. 코드블록은 쓰지 마. 인사, 설명, 머리말, 덧붙이는 말도 쓰지 마.';
  const bare = t => String(t).replace(/^[ \t]*```[^\n]*$/gm, '').trim();
  /* 클로드 답을 선택지로 나눔. "===1 · 이름===" 줄이 없으면 통째로 하나 */
  const parseOpts = t => {
    t = bare(t); const re = /^[ \t]*={2,}[ \t]*(\d)[ \t]*[·.:)\-]?[ \t]*(.*?)[ \t]*={2,}[ \t]*$/gm, marks = []; let m;
    while ((m = re.exec(t))) marks.push({ i: m.index, e: re.lastIndex, tag: m[2].trim().slice(0, 24) });
    const out = marks.map((k, n) => ({ tag: k.tag, text: clean(t.slice(k.e, n + 1 < marks.length ? marks[n + 1].i : t.length)) })).filter(o => o.text);
    return out.length ? out.slice(0, 3) : [{ tag: '', text: clean(t) }];
  };
  async function claude(text, one, signal, onLive) {
    let r;
    try {
      r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal, cache: 'no-store', headers: { 'content-type': 'application/json', 'x-api-key': ckey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: cmodel(), max_tokens: 12000, stream: true, system: CSYS + '\n\n' + (one ? CFMT1 : CFMT3), messages: [{ role: 'user', content: text }] }) });
    } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('클로드에 연결이 안 돼요. 인터넷을 확인하고 다시 눌러주세요.'); }
    if (!r.ok) {
      const e = ((await r.json().catch(() => ({}))).error || {}), m = String(e.message || '');
      throw new Error(r.status === 401 ? 'API 키가 맞지 않아요. ⚙️에서 키를 다시 넣어주세요.'
        : /credit balance/i.test(m) ? 'API 크레딧이 없어요. 클로드 콘솔(platform.claude.com)의 Billing에서 잔액을 확인해주세요.'
        : r.status === 429 ? '클로드가 잠깐 막았어요. 조금 뒤에 다시 눌러주세요.'
        : r.status === 404 ? '고른 모델을 못 찾았어요. ⚙️에서 다른 모델로 바꿔주세요.'
        : r.status >= 500 ? '클로드 쪽이 지금 바빠요. 조금 뒤에 다시 눌러주세요. (' + r.status + ')'
        : '클로드가 답을 못 줬어요. (' + r.status + (m ? ' ' + m.slice(0, 160) : '') + ')');
    }
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', out = '', stop = '';
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      for (let i; (i = buf.indexOf('\n')) >= 0;) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        let d; try { d = JSON.parse(line.slice(5)); } catch (_) { continue; }
        if (d.type === 'content_block_delta' && d.delta && d.delta.type === 'text_delta') { out += d.delta.text; onLive(out); }
        else if (d.type === 'message_delta' && d.delta && d.delta.stop_reason) stop = d.delta.stop_reason;
        else if (d.type === 'error') throw new Error('클로드가 쓰다가 멈췄어요. 다시 눌러주세요.' + ((d.error || {}).message ? ' (' + String(d.error.message).slice(0, 120) + ')' : ''));
      }
    }
    if (!bare(out)) throw new Error(stop === 'refusal' ? '클로드가 이 장면은 안 쓰겠다고 했어요. 부탁을 바꿔서 다시 보내주세요.' : '클로드가 빈 답을 줬어요. 다시 눌러주세요.');
    return out;
  }
  const COMMON = ['- 두 사람은 물론 그 자리에 있는 다른 인물까지, 모두의 대사와 행동을 써줘.', '- 답은 코드블록 하나에 담아줘. 칸마다 첫 줄에 "@이름:"만 쓰고 다음 줄부터 내용을 써. 지문은 *별표*로 감싸고 대사는 그대로 쓰고, 지문과 대사 사이는 한 줄 띄워. 누구의 칸도 아닌 나레이션은 "@:"로 써.', '- 짧은 대사를 여러 번 주고받고, 지문은 그 사이에 넣어줘. 지문에는 누가 하는 행동인지 이름을 써.', '- 상대 AI가 읽고 이어받는 글이야. 함축이나 은유로 남기지 말고, 누가 무엇을 왜 하는지 쉬운 문장으로 분명히 써. 손을 놓거나 자리를 옮기는 중간 동작도 건너뛰지 마.', '- 손등·볼·등받이를 두드리거나 토닥이는 동작은 쓰지 마.', '- 인물마다 말투를 대화에 나온 그대로 이어줘. 욕이나 거친 말은 대화에 실제로 나온 것보다 세게 부풀리지 마.', '- 이미 나온 대사나 동작을 되풀이하지 말고, 앞에서 나온 사건과 약속을 자연스럽게 다시 꺼내줘.', '- 단위가 붙은 숫자는 아라비아 숫자로 써줘 (28살, 3시간).', '- 내가 "이 다음"이라고 하면 마지막 장면 바로 다음부터 새로 쓰고, "저건 빼고"처럼 고치라고 하면 방금 쓴 장면을 고쳐서 전체를 다시 줘.'].join('\n');
  const OLD_TONE = '- 인물마다 말투를 대화에 나온 그대로 이어줘. 내 캐릭터 말투도 내가 쓴 대로, 얌전하게 다듬지 말고.', NEW_TONE = '- 인물마다 말투를 대화에 나온 그대로 이어줘. 욕이나 거친 말은 대화에 실제로 나온 것보다 세게 부풀리지 마.'; // 3.0에서 저장된 지시에 남아 있는, 말투를 거칠게 만들던 줄
  const common = () => ((S.set || {}).common == null ? COMMON : S.set.common).replace(OLD_TONE, NEW_TONE).trim();
  /* 다시 쓰기: 새 글이 아니라 마지막 장면의 다른 버전으로 들어감 */
  const REDO = {
    roll: ['다시 뽑기', '방금 쓴 장면은 안 쓸 거야. 없던 일로 하고, 그 장면이 시작되기 바로 전으로 돌아가서 다른 대사와 다른 전개로 새로 써줘. 지금까지 버린 장면들과도 겹치지 않게.'],
    soft: ['말투 순하게', '위에 적은 [고칠 장면]에서 말투만 고쳐서 전체를 다시 줘. 내용과 순서는 그대로 두고, 욕이나 거친 말, 시비 거는 것처럼 들리는 말을 다정하고 편한 말로 바꿔줘.'],
    nat: ['더 자연스럽게', '위에 적은 [고칠 장면]을 더 자연스럽게 고쳐서 전체를 다시 줘.'],
    long: ['더 길게', '위에 적은 [고칠 장면]을 더 길게 늘려서 전체를 다시 줘.'],
    olong: ['이 방향으로 장출', '위에 적은 [고칠 장면]과 같은 방향, 같은 내용으로 가되 장출로 길게 늘려서 장면 하나만 다시 써줘.'],
  };
  const MAX = 5000; // 제타 입력창 글자 수 한도
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const count = t => (t.match(/^@[^:\n]{0,30}:/gm) || []).length;
  const find = id => S.log.find(x => x.id === id);
  /* 장면마다: st 없음 = 아직 안 보냄, sent = 제타에 보냄, drop = 안 쓰기로 함. done = 그 장면에서 이미 보낸 앞부분 */
  const wait = log => (log || S.log).filter(x => !x.st);
  const full = x => (x.done ? x.done + '\n\n' : '') + x.text;
  const close = (x, st) => { if (st === 'sent') { x.text = full(x); delete x.done; } x.st = st; delete x.alts; delete x.at; };
  const cells = t => t.split(/\n+(?=@[^:\n]{0,30}:)/).map(x => x.trim()).filter(Boolean);
  const norm = t => t.replace(/[^0-9a-z가-힣]/gi, '').toLowerCase();
  const pairs = t => { const m = new Map(); for (let i = 0; i < t.length - 1; i++) { const k = t.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } return m; };
  function like(a, b) { // 조금 고쳐서 보낸 것도 같은 글로 봄 (0~1)
    if (a === b) return 1; if (Math.min(a.length, b.length) < 5) return 0;
    const A = pairs(a), B = pairs(b); let n = 0; for (const [k, v] of A) n += Math.min(v, B.get(k) || 0);
    return Math.max(2 * n / (a.length + b.length - 2), n / (Math.min(a.length, b.length) - 1) > .85 && Math.max(a.length, b.length) < 3 * Math.min(a.length, b.length) ? .8 : 0);
  }
  /* 제타 대화를 보고 어디까지 보냈는지 표시. 바뀐 게 있으면 true */
  function mark1(x, msgs) {
    const from = (parseInt(x.id.slice(1), 36) || 0) - 3600000;
    const Z = msgs.filter(m => m.t > from).flatMap(m => m.text.split('\n')).map(norm).filter(Boolean), Zs = new Set(Z);
    const cs = cells(x.text), ls = cs.map(c => c.replace(/^@[^:\n]{0,30}:/, '').split('\n').map(norm).filter(Boolean));
    const hit = ls.map(l => { const big = l.filter(t => t.length >= 5); if (!big.length) return null; const all = big.reduce((a, t) => a + t.length, 0); return big.reduce((a, t) => a + (Z.some(z => like(t, z) >= .6) ? t.length : 0), 0) / all >= .5; });
    let k = hit.lastIndexOf(true) + 1; if (!k) return false;
    const ok = hit.slice(0, k).filter(h => h).length, no = hit.slice(0, k).filter(h => h === false).length;
    if (ok < no || (ok < 2 && ls[k - 1].join('').length < 12)) return false; // 비슷한 말이 우연히 한 번 나온 것일 수 있음
    while (k < cs.length && hit[k] === null && ls[k].every(t => Zs.has(t))) k++; // "…어?"처럼 짧은 칸
    if (k >= cs.length) close(x, 'sent');
    else { x.done = (x.done ? x.done + '\n\n' : '') + cs.slice(0, k).join('\n\n'); x.text = cs.slice(k).join('\n\n'); delete x.alts; delete x.at; }
    return true;
  }
  function mark(log, msgs) {
    let ch = false; for (const x of wait(log)) if (!x.keep && mark1(x, msgs)) ch = true;
    const last = log.map(x => x.st === 'sent').lastIndexOf(true); // 뒤에 있는 장면을 이미 보냈으면 그 앞의 안 보낸 건 지나간 것
    log.slice(0, Math.max(0, last)).forEach(x => { if (!x.st && !x.keep) { close(x, 'drop'); x.told = true; ch = true; } });
    return ch;
  }
  /* 받은 장면을 안 쓰고 내가 직접 써서 진행한 경우: 그 장면 뒤로 내가 보낸 말이 2번 이상이고 마지막 두 번이 그 장면에 없는 말이면 지나간 것으로 접음 */
  function stale(log, msgs) {
    let ch = false;
    for (const x of wait(log)) {
      if (x.keep) continue;
      const from = parseInt(x.id.slice(1), 36) || 0, mine = msgs.filter(m => m.who === 'user' && m.t > from); if (mine.length < 2) continue;
      const pool = [x.text, x.done || '', ...(x.sets || []).flat().map(o => o.text)].join('\n').split('\n').map(norm).filter(t => t.length >= 5);
      const own = mine.map(m => { const ls = m.text.split('\n').map(norm).filter(t => t.length >= 5); return ls.length ? !ls.some(l => pool.some(p => like(l, p) >= .6)) : null; }).filter(v => v !== null);
      if (own.length >= 2 && own.slice(-2).every(Boolean)) { close(x, 'drop'); x.old = true; ch = true; }
    }
    return ch;
  }
  /* 3.1까지는 다시 쓴 것도 새 장면으로 쌓였음 → 다시 쓴 게 있으면 그 앞의 건 안 쓰는 것 */
  const older = log => { log.forEach((x, i) => { const n = log[i + 1]; if (!x.st && n && /^더 (길게|자연스럽게) 다시$/.test(n.q)) { close(x, 'drop'); x.told = true; } }); return log; };
  /* 한도를 넘는 장면은 말풍선 칸 경계에서 나눔 */
  function parts(t) {
    if (t.length <= MAX) return [t];
    const out = ['']; for (const b of t.split(/\n\n(?=@[^:\n]{0,30}:\n)/)) { const l = out[out.length - 1]; if (l && l.length + b.length + 2 > MAX) out.push(b); else out[out.length - 1] = l ? l + '\n\n' + b : b; }
    return out.flatMap(x => (x.length <= MAX ? [x] : x.match(/[\s\S]{1,5000}/g)));
  }
  /* 방마다 따로 저장: 이 기기에 바로, 맥에도 (다른 기기에서 이어서 보게) */
  let keepT = 0;
  function keep(now) {
    const room = S.room; if (!room) return;
    S.log = S.log.slice(-30); S.updated = Date.now();
    const st = { log: S.log, updated: S.updated };
    LS.set('c:' + room, st);
    clearTimeout(keepT); const push = () => mac('/log', { roomId: room, ...st }).catch(() => {}); if (now) push(); else keepT = setTimeout(push, 900);
  }
  function tidy() { // 이 기기에는 최근 15개 방만. 예전 버전에서 쓰던 것도 지움
    try {
      const l = [], old = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('nxt:c:')) l.push([k, (JSON.parse(localStorage.getItem(k)) || {}).updated || 0]); else if (/^nxt:(r:|last$)/.test(k)) old.push(k); }
      l.sort((a, b) => b[1] - a[1]).slice(15).forEach(x => localStorage.removeItem(x[0])); old.forEach(k => localStorage.removeItem(k));
    } catch (_) {}
  }

  /* ---------- 화면 ---------- */
  const host = D.createElement('div'); host.id = 'nxt-host';
  host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483004;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
  :host{all:initial}
  *{box-sizing:border-box;font-family:Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;-webkit-tap-highlight-color:transparent}
  .p,.p *{-webkit-text-fill-color:currentcolor;text-shadow:none;letter-spacing:normal;color-scheme:light} /* 제타 테마가 글자색·스크롤바 색을 덮어쓰는 것 막기 */
  ::placeholder{color:#8a939c;opacity:1}
  .p{position:fixed;right:14px;bottom:84px;width:440px;max-width:calc(100vw - 16px);height:min(calc(100vh - 150px),820px);word-break:keep-all;overflow-wrap:anywhere;display:none;flex-direction:column;background:#fff;color:#22262b;border:1px solid #dfe3e8;border-radius:16px;box-shadow:0 12px 36px rgba(25,35,50,.2);overflow:hidden;font-size:14px;line-height:1.55}
  .p.on{display:flex}
  .h{display:flex;align-items:center;gap:4px;padding:10px 8px 8px 16px;border-bottom:1px solid #eef0f3}
  .h b{flex:1;font-size:15.5px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .h button{border:0;background:none;width:36px;height:36px;border-radius:10px;font-size:16px;cursor:pointer;color:#59626d}
  .h button:hover{background:#f2f4f6}
  .b{flex:1;min-height:0;scrollbar-width:thin;scrollbar-color:#cfd5db transparent;overflow-y:auto;padding:14px 14px 10px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
  textarea,input,select{width:100%;border:1px solid #d5dae0;border-radius:10px;padding:9px 11px;font-size:14px;line-height:1.55;color:#22262b;background:#fff;outline:none;display:block}
  textarea{resize:none}
  textarea:focus,input:focus,select:focus{border-color:#c2502e;box-shadow:0 0 0 3px rgba(194,80,46,.14)}
  .q{margin:14px 0 10px auto;width:fit-content;max-width:85%;background:#fdeee8;color:#5b2a18;border-radius:14px 14px 4px 14px;padding:8px 12px;white-space:pre-wrap}
  .q:first-child{margin-top:0}
  .s textarea{background:#fafbfc;border-color:#e6e9ed;border-radius:12px;padding:12px 13px;overflow:hidden}
  .s pre{margin:0;background:#fafbfc;border:1px solid #e6e9ed;border-radius:12px;padding:12px 13px;white-space:pre-wrap;font-size:14px;min-height:60px}
  .old{width:100%;text-align:left;border:1px solid #e6e9ed;background:#fafbfc;border-radius:12px;padding:9px 12px;color:#59626d;font-size:13px;cursor:pointer;display:flex;gap:10px}
  .old b{flex:none;font-weight:700}.old span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .i{font-size:12.5px;color:#6a737d;margin:6px 2px 0}
  .a{display:flex;gap:6px;margin-top:8px}
  .a button{border:1px solid #d5dae0;background:#fff;color:#33393f;border-radius:10px;padding:9px 12px;font-size:13.5px;cursor:pointer;white-space:nowrap}
  .a button.m{flex:1;background:#33393f;border-color:#33393f;color:#fff;font-weight:700}
  .s>.a{position:sticky;bottom:-10px;background:#fff;margin-top:4px;padding:6px 0 10px}
  .v{display:inline-flex;align-items:center;gap:2px;margin-left:auto}.v button{border:1px solid #d5dae0;background:#fff;color:#33393f;border-radius:9px;width:36px;height:32px;font-size:15px;line-height:1;cursor:pointer}.v button:disabled{opacity:.35;cursor:default}.v span{min-width:38px;text-align:center}
  .il{display:flex;align-items:center;gap:8px;min-height:20px;margin-top:6px}.il .i{margin:0 2px;flex:1;min-width:0}
  .s.w{border:1.5px solid #e2a78f;border-radius:14px;padding:10px;background:#fff}.s.w>.a{bottom:-10px}.t{font-size:13px;font-weight:700;color:#9c3a1c;margin:0 2px 8px}.t b{font-weight:700;margin-left:4px}
  .dn{display:flex;align-items:center;gap:8px;font-size:13px;color:#2f6b45;background:#eef7f1;border-radius:9px;padding:4px 4px 4px 11px;margin-bottom:8px}.dn span{flex:1}.dn button,.b2 button{border:0;background:none;color:#59626d;font-size:13px;padding:8px;cursor:pointer}.b2{display:flex;flex-wrap:wrap;margin:0 -2px -4px}.b2 button{padding:8px 6px}.b2 button:last-child{margin-left:auto}
  .o{border:1px solid #e6e9ed;background:#fff;border-radius:12px;padding:10px;margin-bottom:8px}.o .tg{display:inline-block;background:#fdeee8;color:#9c3a1c;font-size:12.5px;font-weight:700;border-radius:8px;padding:2px 9px;margin-bottom:7px}.o pre{min-height:0}.o pre.cl{max-height:138px;overflow:hidden}.o .lk{padding:4px 2px 0}.o .a{flex-wrap:wrap}
  .sw{margin-top:8px;background:#fff6dd;border:1px solid #eeddaa;border-radius:10px;padding:9px 11px;font-size:13px;color:#5d4a12}
  .card{border:1px solid #e6e9ed;background:#fafbfc;border-radius:13px;padding:14px}.card p{margin:0 0 8px}.card .go{width:100%;margin-top:14px}
  .rd{display:flex;gap:9px;align-items:flex-start;margin-top:10px;font-weight:400;font-size:14px;cursor:pointer}.rd input{width:18px;height:18px;flex:none;margin:2px 0 0;accent-color:#c2502e}.rd small{display:block;color:#6a737d;font-size:12.5px}
  .go a,a.go{display:flex;align-items:center;justify-content:center;text-decoration:none;color:#fff}
  .e{color:#59626d;padding:6px 4px}.e p{margin:0 0 10px}
  .st{font-size:13px;color:#59626d;margin-top:10px;white-space:pre-wrap}.st.err{color:#b3261e}
  .f{border-top:1px solid #eef0f3;padding:9px 12px calc(12px + env(safe-area-inset-bottom));background:#fff}
  .ch{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
  .ch button{border:1px solid #d5dae0;background:#fff;color:#4a535d;border-radius:999px;padding:6px 12px;font-size:13px;cursor:pointer}
  .ch button:disabled{opacity:.45;cursor:default}
  .r{display:flex;gap:8px;align-items:flex-end}
  .r textarea{flex:1;min-width:0;max-height:150px;overflow-y:auto}
  .r select{flex:none;width:auto;padding:9px 6px;color:#4a535d}
  .go{flex:none;border:0;border-radius:11px;background:#c2502e;color:#fff;font-weight:700;font-size:14px;height:42px;padding:0 15px;cursor:pointer}
  .go.stop{background:#59626d}
  label{display:block;font-weight:700;font-size:13.5px;margin:16px 0 6px}
  .n{font-size:12.5px;color:#6a737d;margin:0 0 6px}
  .two{display:flex;gap:10px}.two>div{flex:1;min-width:0}
  .lk{border:0;background:none;color:#9c3a1c;font-size:13px;font-weight:700;cursor:pointer;padding:6px 4px}
  .sv{width:100%;margin-top:14px}
  @media (pointer:coarse){textarea,input,select{font-size:16px}}
  @media (max-width:560px){.p{left:0;right:0;bottom:var(--kb,0px);width:100%;max-width:none;border-radius:18px 18px 0 0;border-width:1px 0 0;height:min(86vh,calc(var(--vh,100vh) - 12px))}.go{height:44px}}
  </style><div class="p" role="dialog" aria-label="다음 턴"><div class="h"><b></b><button data-a="set" title="지시·설정" aria-label="지시·설정">⚙️</button><button data-a="x" title="닫기" aria-label="닫기">✕</button></div><div class="b"></div>
  <div class="f"><div class="ch"></div><div class="r"><textarea id="q" rows="1" placeholder="이 다음 장 보러 가는 거 ㄱㄱ" aria-label="챗지피티에게 부탁할 말"></textarea><button class="go" data-a="go">보내기</button></div></div></div>`;
  const $ = q => root.querySelector(q), pnl = $('.p'), body = $('.b'), foot = $('.f'), qbox = $('#q');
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
  const icon = t => { // 안 보낸 장면이 있으면 개수를 같이 보여줌
    const n = wait().length; fab.textContent = t || '✍️'; if (!n || t === '⏳') return;
    const b = D.createElement('span'); b.textContent = n; b.style.cssText = 'all:initial;position:absolute;right:-5px;top:-5px;min-width:19px;height:19px;border-radius:10px;background:#c2502e;color:#fff;-webkit-text-fill-color:#fff;font:700 12px/19px -apple-system,BlinkMacSystemFont,sans-serif;text-align:center;box-sizing:border-box;padding:0 4px;pointer-events:none'; fab.appendChild(b);
  };

  /* 아이폰 키보드가 올라오면 창을 그 위로 */
  const vv = window.visualViewport;
  const fit = () => { if (!vv) return; pnl.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px'); pnl.style.setProperty('--vh', Math.round(vv.height) + 'px'); };
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  const grow = (t, max) => { const y = body.scrollTop; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, max || 99999) + 'px'; body.scrollTop = y; };
  const atEnd = () => body.scrollHeight - body.scrollTop - body.clientHeight < 80;

  const gist = t => esc(t.replace(/@[^:\n]{0,30}:|\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 90));
  /* 클로드가 써준 선택지들. 하나를 고르기 전까지는 이 모양으로 보여줌 */
  function optsHtml(x, last, no) {
    const many = (x.sets || []).length > 1;
    return `<div class="s w"><div class="t">하나 골라주세요${no ? ` <b>${no}</b>` : ''}</div>` + x.opts.map((o, k) => {
      const open = S.exp[x.id + ':' + k], d = `data-id="${x.id}" data-k="${k}"`;
      return `<div class="o">${o.tag ? `<span class="tg">${k + 1} · ${esc(o.tag)}</span>` : ''}<pre class="${open ? '' : 'cl'}">${esc(o.text)}</pre>${o.text.length > 200 || o.text.split('\n').length > 6 ? `<button class="lk" data-a="oexp" ${d}>${open ? '접기' : '전체 보기'}</button>` : ''}
<div class="a"><button class="m" data-a="opick" ${d}>이걸로 넣기</button>${cells(o.text).length > 1 ? `<button data-a="opick" data-one="1" ${d}>한 칸만</button>` : ''}<button data-a="olong" ${d}>장출</button></div></div>`;
    }).join('') + `<div class="il">${many ? `<div class="v" style="margin-left:0"><button data-a="oset" data-id="${x.id}" data-v="-1" aria-label="이전 선택지" ${x.si ? '' : 'disabled'}>‹</button><span>${x.si + 1}/${x.sets.length}</span><button data-a="oset" data-id="${x.id}" data-v="1" aria-label="다음 선택지" ${x.si < x.sets.length - 1 ? '' : 'disabled'}>›</button></div>` : ''}<div class="b2" style="flex:1;margin:0">${last ? `<button data-a="redo" data-v="roll" data-id="${x.id}">🎲 다 별로, 3개 더</button>` : ''}<button data-a="drop" data-id="${x.id}">안 쓸래요</button></div></div></div>`;
  }
  function sceneHtml(x, last, no) {
    if (x.st && !S.exp[x.id]) return `<button class="old" data-a="exp" data-id="${x.id}"><b>${x.st === 'sent' ? '✓ 보냄' : x.old ? '지난 것' : '안 씀'}</b><span>${gist(x.text)}</span>펼치기</button>`;
    if (x.st) return `<div class="s"><pre>${esc(x.text)}</pre><div class="a"><button data-a="undo" data-id="${x.id}">${x.st === 'sent' ? '아직 안 보냈어요' : '다시 쓸래요'}</button><button data-a="copy" data-id="${x.id}">복사</button><button data-a="exp" data-id="${x.id}">접기</button></div></div>`;
    if (x.opts && x.pick == null) return optsHtml(x, last, no);
    const n = cells(x.text).length, many = x.text.length > MAX;
    return `<div class="s w"><div class="t">아직 안 보냄${no ? ` <b>${no}</b>` : ''}</div>${x.done ? `<div class="dn"><span>✓ 앞의 ${cells(x.done).length}칸은 보냈어요</span><button data-a="undone" data-id="${x.id}">아니에요</button></div>` : ''}<textarea data-id="${x.id}" aria-label="아직 안 보낸 장면" spellcheck="false">${esc(x.text)}</textarea>
<div class="il"><div class="i" data-c="${x.id}">${info(x)}</div>${(x.alts || []).length > 1 ? `<div class="v"><button data-a="ver" data-id="${x.id}" data-v="-1" aria-label="이전 버전" ${x.at ? '' : 'disabled'}>‹</button><span>${x.at + 1}/${x.alts.length}</span><button data-a="ver" data-id="${x.id}" data-v="1" aria-label="다음 버전" ${x.at < x.alts.length - 1 ? '' : 'disabled'}>›</button></div>` : ''}</div>
${S.swap && S.swap.id === x.id ? `<div class="sw">입력창에 쓰던 글이 있어요.<div class="a"><button data-a="swap" data-v="set">바꾸기</button><button data-a="swap" data-v="append">뒤에 붙이기</button><button data-a="swap" data-v="">취소</button></div></div>`
    : `<div class="a"><button class="m" data-a="put" data-id="${x.id}">${many ? '앞부분 넣기' : x.done ? '남은 거 넣기' : '입력창에 넣기'}</button>${n > 1 ? `<button data-a="put" data-one="1" data-id="${x.id}">한 칸만</button>` : ''}<button data-a="copy" data-id="${x.id}">복사</button></div>
<div class="b2">${x.opts ? `<button data-a="unpick" data-id="${x.id}">‹ 선택지로 돌아가기</button>` : Object.keys(REDO).filter(k => k !== 'olong' && (last || k !== 'roll')).map(k => `<button data-a="redo" data-v="${k}" data-id="${x.id}">${k === 'roll' ? '🎲 ' : ''}${REDO[k][0]}</button>`).join('')}<button data-a="drop" data-id="${x.id}">안 쓸래요</button></div>`}</div>`;
  }
  const info = x => `${x.text.length.toLocaleString()}자 · ${count(x.text)}칸${x.text.length > MAX ? ' · 제타는 한 번에 5,000자까지라 나눠 넣어요' : ''}`;
  const linked = () => !!(S.cfg && gptUrl(S.cfg.url));
  const modeHtml = m => `<label class="rd"><input type="radio" name="mode" value="new" ${m !== 'old' ? 'checked' : ''}><span>새로 만든 방<small>처음에 캐릭터 설정이랑 쓰는 형식부터 알려줘요.</small></span></label>
<label class="rd"><input type="radio" name="mode" value="old" ${m === 'old' ? 'checked' : ''}><span>쓰던 방<small>캐릭터 설정은 안 보내고, 최근 대화랑 지시만 보내고 이어가요.</small></span></label>`;
  function chatHtml() {
    const n = S.log.length, j = job();
    if (isC() && !ckey() && !j) return `<div class="card"><p><b>클로드 API 키를 넣어주세요</b></p><p>클로드 콘솔(platform.claude.com)의 API keys에서 만든 키를 붙여넣어요. 이 기기에만 저장돼요.</p>
<input id="ckey" type="password" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="sk-ant-..." aria-label="클로드 API 키"><button class="go" data-a="ckey">저장하기</button><p class="n" style="margin-top:10px">챗지피티 방으로 받으려면 위의 ⚙️에서 바꿔요.</p><div class="st" id="st"></div></div>`;
    if (!isC() && !loaderOk) return `<div class="card"><p><b>마스터 로더를 한 번 업데이트해주세요</b></p><p>챗지피티 방에 다녀오는 기능이 새 로더(1.7.0)에 들어 있어요. 누르면 Tampermonkey 화면이 떠요. 업데이트한 다음 제타를 새로고침하면 돼요.</p><a class="go" href="${INSTALL}" target="_blank" rel="noopener">로더 업데이트하기</a></div>`;
    if (!isC() && !linked() && !j) return `<div class="card"><p><b>이 방에 쓸 챗지피티 방을 연결해주세요</b></p><p>챗지피티에서 새 채팅을 만들고 아무 말이나 한 번 보내면 주소가 생겨요. 그 주소를 복사해서 붙여넣어요.</p>
<input id="url" inputmode="url" autocapitalize="off" autocomplete="off" placeholder="https://chatgpt.com/c/..." aria-label="챗지피티 방 주소" value="${esc((S.cfg || {}).url || '')}">${modeHtml((S.cfg || {}).mode)}<button class="go" data-a="link">연결하기</button><div class="st" id="st"></div></div>`;
    return (n || j ? '' : isC() ? `<div class="e"><p>부탁을 적고 보내면 클로드가 써서 여기로 가져와요. 제타 대화와 캐릭터 설정은 알아서 같이 보내요.</p><p>한 번에 선택지 3개가 나와요. 원하는 게 있으면 아래에 적고 보내면 3개 모두 그대로 써요. 다 별로면 3개 더 뽑고, 앞에 뽑은 것도 ‹ ›로 다시 볼 수 있어요.</p><p>기본은 짧게 써요. 길게 받고 싶을 때만 "장출"을 누르거나 부탁에 장출이라고 적어요.</p></div>` : `<div class="e"><p>연결됐어요. 부탁을 적고 보내면 챗지피티 방에 다녀와서 답을 여기로 가져와요. 새로 생긴 제타 대화는 알아서 같이 보내요.</p><p>"이 다음 장 보러 가는 거 ㄱㄱ", "저건 빼고 다시"처럼 챗지피티에 하던 대로 말하면 돼요.</p></div>`)
      + S.log.map(x => { if (j && j.redo === x.id) return ''; const w = wait(), k = w.indexOf(x); return `<div class="q">${esc(x.q || '이 다음')}</div>${sceneHtml(x, !j && k === w.length - 1, w.length > 1 && k >= 0 ? `${k + 1}/${w.length}` : '')}`; }).join('')
      + (j ? `<div class="q">${esc(j.q || '이 다음')}${REDO[j.kind] ? `<br><small>↻ ${REDO[j.kind][0]}</small>` : ''}</div><div class="s"><pre id="live">${esc(j.live)}</pre></div>` : '') + '<div class="st" id="st"></div>';
  }
  function setHtml() {
    const r = S.cfg || {}, s = S.set || {};
    return `<label style="margin-top:0">글 쓰는 곳</label><p class="n">이 기기에만 적용돼요.</p>
<label class="rd"><input type="radio" name="writer" value="gpt" ${isC() ? '' : 'checked'}><span>챗지피티 방<small>연결해둔 챗지피티 방에 다녀와요.</small></span></label>
<label class="rd"><input type="radio" name="writer" value="claude" ${isC() ? 'checked' : ''}><span>클로드 API<small>탭을 안 열고 바로 받아요. API 키가 필요해요. 방을 따로 안 만들어도 돼요.</small></span></label>
<label for="ckey">클로드 API 키</label><p class="n">이 기기에만 저장하고, 클로드(api.anthropic.com) 말고는 어디에도 안 보내요.${ckey() ? ' 지금 키가 저장돼 있어요. 바꿀 때만 새 키를 넣어요.' : ''}</p>
<input id="ckey" type="password" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="${ckey() ? '저장돼 있음' : 'sk-ant-...'}">${ckey() ? '<button class="lk" data-a="ckeydel">저장된 키 지우기</button>' : ''}
<label for="cmodel">클로드 모델</label><select id="cmodel" style="width:100%">${MODELS.map(m => `<option value="${m[0]}" ${m[0] === cmodel() ? 'selected' : ''}>${m[1]}</option>`).join('')}</select>
<label for="url">이 방의 챗지피티 방 주소</label><input id="url" inputmode="url" autocapitalize="off" autocomplete="off" placeholder="https://chatgpt.com/c/..." value="${esc(r.url || '')}">
${linked() ? `<a class="lk" style="display:inline-block;text-decoration:none" href="${esc(r.url)}?no_universal_links=1" target="_blank" rel="noopener">챗지피티 방 열어보기</a>` : ''}
${modeHtml(r.mode)}
${r.sent ? '<label class="rd"><input type="checkbox" id="again"><span>처음부터 다시 알려주기<small>다음에 보낼 때 위에서 고른 대로 처음처럼 보내요.</small></span></label>' : ''}
<label for="tone">이 방 말투</label><p class="n">보낼 때마다 매번 같이 보내요. 쓰다 보면 말투가 흐트러지는 걸 막아줘요.</p>
<textarea id="tone" rows="4" placeholder="예: 다정한 말투가 기본. 욕이나 거친 말은 쓰지 마.">${esc(r.tone || '')}</textarea>
<label for="note">이 방 지시</label><p class="n">줄거리, 주변 인물, 호칭 같은 것. 처음에 보내고, 고치면 다음에 보낼 때 바뀐 걸 다시 알려줘요.</p>
<textarea id="note" rows="5" placeholder="예: 카야 부모님께는 존댓말. 지금은 설 연휴이고 카야 집에 와 있음.">${esc(r.note || '')}</textarea>
<label for="common">공통 지시</label><p class="n">모든 방에 보내요. 처음에 보내고, 고치면 다음에 보낼 때 바뀐 걸 다시 알려줘요.</p>
<textarea id="common" rows="9">${esc(common())}</textarea>
<button class="lk" data-a="reset">처음 값으로 되돌리기</button>
<label class="rd"><input type="checkbox" id="back" ${LS.get('back', false) ? 'checked' : ''}><span>챗지피티 탭을 뒤에서 열기<small>화면이 안 넘어가고 제타에 그대로 있어요. 이 기기에만 적용돼요. 답이 안 오면 꺼주세요.</small></span></label>
<button class="go sv" data-a="save">저장하고 돌아가기</button><div class="st" id="st"></div>
${S.log.length ? (S.wipe ? `<div class="sw" style="margin-top:22px">이 방에서 받은 장면 ${S.log.length}개를 지울까요? 제타와 챗지피티 대화는 그대로예요.<div class="a"><button data-a="wipe2">지우기</button><button data-a="wipe0">취소</button></div></div>` : '<button class="lk" data-a="wipe" style="margin-top:18px">이 방에서 받은 글 비우기</button>') : ''}`;
  }
  function status() {
    const e = root.getElementById('st'), j = job(); if (!e) return;
    e.className = 'st' + (S.err ? ' err' : '');
    e.textContent = j ? `${j.live ? (j.c ? '클로드가 쓰는 중' : '챗지피티가 쓰는 중') : j.step} ${Math.round((Date.now() - j.t0) / 1000)}초` : S.msg;
  }
  function bar() {
    const b = $('.r .go'), on = !!job(); b.dataset.a = on ? 'stop' : 'go'; b.textContent = on ? '멈추기' : '보내기'; b.classList.toggle('stop', on);
    const b1 = (a, v, t) => `<button data-a="${a}" data-v="${v}" ${on ? 'disabled' : ''}>${t}</button>`;
    $('.ch').innerHTML = b1('quick', '이 다음', '이 다음') + (isC() ? b1('quick', '이 다음 (장출)', '장출') : '');
  }
  function draw(where) {
    const y = body.scrollTop, set = S.view === 'set';
    $('.h b').textContent = set ? '지시·설정' : '다음 턴';
    $('[data-a="set"]').textContent = set ? '↩' : '⚙️';
    foot.style.display = set || (isC() ? !ckey() && !job() : !loaderOk || (!linked() && !job())) ? 'none' : '';
    body.innerHTML = set ? setHtml() : chatHtml();
    root.querySelectorAll('.s textarea').forEach(t => grow(t)); if (foot.style.display !== 'none') grow(qbox, 150);
    status(); bar();
    if (where === 'last' || where === 'wait') { const q = (where === 'wait' && (root.querySelector('.s.w') || {}).previousElementSibling) || [...root.querySelectorAll('.q')].pop(); body.scrollTop = q ? body.scrollTop + q.getBoundingClientRect().top - body.getBoundingClientRect().top - 10 : 0; } else if (where === 'top') body.scrollTop = 0; else body.scrollTop = y;
  }

  /* ---------- 동작 ---------- */
  const cfgOf = room => LS.get('g:' + room, null) || { url: '', mode: 'new', note: '', sent: 0, updated: 0 };
  function saveCfg(room, cfg) { // 이 기기에 바로, 맥에도 (맥이 꺼져 있으면 이 기기에만)
    cfg.updated = Date.now(); LS.set('g:' + room, cfg); if (room === S.room) S.cfg = cfg;
    return mac('/room', { roomId: room, room: cfg }).catch(() => {});
  }
  async function load() {
    const room = S.room;
    try {
      const [r, s, l] = await Promise.all([mac('/room?roomId=' + room), mac('/settings'), mac('/log?roomId=' + room)]);
      if (s.settings.updated > ((S.set || {}).updated || 0)) { S.set = s.settings; LS.set('set', S.set); }
      if (room !== S.room) return;
      const was = linked(), typing = root.activeElement && /TEXTAREA|INPUT/.test(root.activeElement.tagName) && root.activeElement.id !== 'q';
      if (r.room.updated > (S.cfg.updated || 0) && !typing) { S.cfg = r.room; LS.set('g:' + room, S.cfg); } // 다른 기기에서 연결한 게 더 최신이면 그걸로
      let re = was !== linked();
      if (!job() && !typing && l.updated > S.updated) { S.log = older(l.log); S.updated = l.updated; LS.set('c:' + room, { log: S.log, updated: S.updated }); re = true; }
      if (re && S.open && S.view === 'chat') draw('last');
    } catch (_) {} // 맥이 꺼져 있어도 이 기기에 있는 걸로 됨
  }
  function enter(room) {
    if (room === S.room) return;
    const l = LS.get('c:' + room, null) || {};
    Object.assign(S, { room, cfg: cfgOf(room), view: 'chat', log: older(Array.isArray(l.log) ? l.log : []), updated: l.updated || 0, msg: '', err: false, exp: {}, swap: '', wipe: false, put: '', follow: true });
    qbox.value = ''; grow(qbox, 150); icon(job() ? '⏳' : '');
  }
  function toggle(v) {
    S.open = v == null ? !S.open : v;
    if (S.open && !roomNow()) S.open = false;
    pnl.classList.toggle('on', S.open);
    if (!S.open) return;
    enter(roomNow()); fit(); if (!job()) icon(''); draw(job() ? 'last' : 'wait'); grow(qbox, 150);
    load(); look();
  }
  const block = m => `@${m.who === 'narr' ? '' : m.name || '이름 모름'}:\n${m.text.trim()}`;
  const tail = (list, max) => { const out = []; let k = 0; for (const x of [...list].reverse()) { if (out.length && k + x.length > max) break; out.unshift(x); k += x.length + 2; } return out.join('\n\n'); };
  /* 챗지피티 방에 보낼 글. 처음엔 설정+최근 대화, 그다음부터는 새로 생긴 제타 대화만 */
  const rules = cfg => `[쓰는 법]\n${common()}` + ((cfg.note || '').trim() ? `\n\n[이 방 지시]\n${cfg.note.trim()}` : '');
  const sum = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length; };
  function compose(r, cfg, q, kind, x, C, k) {
    const w = wait().filter(y => y !== x || kind !== 'roll'), gone = S.log.filter(y => y.st === 'drop' && !y.told);
    const d = r.data, L = [], me = d.persona.name || '유저', rl = rules(cfg), fresh = d.messages.filter(m => m.t > (cfg.sent || 0));
    if (cfg.sent) {
      if (cfg.told !== sum(rl)) L.push(rl.replace('[쓰는 법]', '[쓰는 법] (앞으로 계속 이대로 써줘. 예전에 말한 것과 다르면 이게 우선이야)')); // 지시를 고쳤으면 쓰던 방에도 다시 알려줌
      if (fresh.length) L.push('[제타에서 이어진 내용]\n' + tail(fresh.map(block), 20000));
    } else if (cfg.mode === 'old') L.push(rl, '[제타 최근 대화]\n' + (tail(d.messages.slice(-14).map(block), 8000) || '(아직 없음)'));
    else {
      L.push(`제타에서 하는 롤플레이의 다음 장면을 여기서 같이 쓸 거야. 내 캐릭터는 "${me}"이고 상대는 ${d.chars.map(c => c.name).filter(Boolean).join(', ') || '상대 캐릭터'}야.`, rl, `[${me} 설정]\n${d.persona.desc.trim() || '(없음)'}`);
      d.chars.forEach(c => L.push(`[${c.name || '상대'} 설정]\n${c.desc.trim() || '(없음)'}`));
      if (d.story.trim()) L.push('[배경]\n' + d.story.trim());
      L.push('[지금까지 제타 대화]\n' + (tail(d.messages.map(block), 24000) || '(아직 없음)'));
    }
    if (gone.length) L.push('[안 쓰는 장면] 네가 쓴 것 중에 이렇게 시작하는 장면은 안 쓰기로 했어. 없던 일로 쳐줘.\n' + gone.map(y => '- ' + y.text.replace(/@[^:\n]{0,30}:|\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 70)).join('\n'));
    const soon = w.filter(y => y !== x && !(y.opts && y.pick == null)); if (soon.length) L.push('[아직 제타에 안 올린 장면] 곧 이대로 올릴 거야. 이미 이어진 걸로 치고 써줘.\n' + tail(soon.map(y => y.text.trim()), 12000));
    if (kind && kind !== 'roll') L.push(C && x.opts && x.pick == null && kind !== 'olong' ? '[지금 선택지] 아래 부탁에서 "1번", "2번"이라고 하면 이걸 말하는 거야.\n' + x.opts.map((o, i) => `${i + 1}번${o.tag ? ' (' + o.tag + ')' : ''}\n${o.text.trim()}`).join('\n\n') : '[고칠 장면]\n' + (kind === 'olong' && x.opts && x.opts[k] ? x.opts[k].text : x.text).trim());
    if (C && kind === 'roll') L.push('[앞에 뽑은 것들] 전부 안 골랐어. 이것들과 겹치지 않게 새로 써줘.\n' + tail((x.sets ? x.sets.flat().map(o => o.text) : x.alts || [x.text]).map(t => String(t).trim()).filter(Boolean), 12000));
    if ((cfg.tone || '').trim()) L.push('[말투] (꼭 지켜줘)\n' + cfg.tone.trim());
    L.push('[부탁]\n' + (REDO[kind] ? (kind === 'roll' && x.done ? '방금 쓴 장면은 위에 제타에 올라간 데까지만 쓸 거야. 그 바로 다음부터 다른 대사와 다른 전개로 새로 써줘.' : REDO[kind][1]) + (kind === 'roll' && !/^이 다음( 이어서)?$/.test(q) ? '\n원래 부탁: ' + q : '') : q || '이 다음'));
    return { text: L.join('\n\n'), told: sum(rl) };
  }
  const saveJobs = () => LS.set('jobs', [...jobs].filter(([, j]) => !j.c).map(([room, j]) => ({ room, id: j.id, q: j.q, t0: j.t0, upto: j.upto, told: j.told, redo: j.redo, kind: j.kind })).filter(j => j.id));
  let beat = 0; const ticking = () => { clearInterval(beat); if (jobs.size) beat = setInterval(() => { status(); for (const [room, j] of jobs) if (Date.now() - j.t0 > 20 * 60000) finish(room, { s: 'fail', error: '너무 오래 걸려서 멈췄어요.' }); }, 1000); };
  async function ask(q, kind, id, k) {
    const C = isC(); if (job() || !S.room || (C ? !ckey() : !linked())) return;
    const x = kind ? find(id) || wait().pop() : null; if (kind && !x) return; if (x && kind !== 'free') q = x.q || '이 다음';
    const room = S.room, cfg = { ...S.cfg }, j = { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), q, kind: kind || '', redo: x ? x.id : '', live: '', step: '제타 대화 읽는 중', t0: Date.now(), upto: 0, c: C };
    jobs.set(room, j); ticking(); Object.assign(S, { msg: '', err: false, swap: '' }); if (room === S.room) { icon('⏳'); draw('last'); }
    try {
      const r = await readRoom(room, !C && cfg.sent ? 200 : 100);
      if (jobs.get(room) !== j) return;
      j.upto = Math.max(cfg.sent || 0, ...r.data.messages.map(m => m.t)) || Date.now(); if (room === S.room && mark(S.log, r.data.messages)) keep();
      if (room === S.room) { // 혼자 진행했으면 예전 장면은 접고, 새로 부탁하면 안 고른 선택지도 접음
        let ch = stale(S.log, r.data.messages);
        if (C && !kind) S.log.forEach(y => { if (!y.st && !y.keep && y.opts && y.pick == null) { close(y, 'drop'); y.old = true; ch = true; } });
        if (ch) keep();
      }
      const c = compose(r, C ? { ...cfg, sent: 0, mode: 'new' } : cfg, q, kind, x, C, k); j.told = c.told; j.tag = kind === 'olong' && x.opts && x.opts[k] ? x.opts[k].tag : '';
      if (C) { // 클로드: 탭을 안 열고 여기서 바로 받음
        j.step = '클로드가 읽는 중'; j.ac = new AbortController(); status();
        const out = await claude(c.text, kind === 'olong', j.ac.signal, t => {
          if (jobs.get(room) !== j) return; j.live = bare(t);
          if (room === S.room) { const p = root.getElementById('live'); if (p && j.live) { p.textContent = j.live; if (S.follow) body.scrollTop = body.scrollHeight; } }
        });
        if (jobs.get(room) === j) finish(room, { s: 'done', text: bare(out) });
        return;
      }
      j.step = '챗지피티 방 여는 중'; saveJobs(); status();
      toLoader({ type: 'start', id: j.id, url: gptUrl(cfg.url), text: c.text, back: !!LS.get('back', false) });
    } catch (e) { if (jobs.get(room) === j) finish(room, { s: 'fail', error: e.message }); }
  }
  /* 로더가 챗지피티 쪽 소식을 알려줌 */
  function onOut(o) {
    for (const [room, j] of jobs) {
      if (j.id !== o.id) continue;
      if (o.s === 'done' || o.s === 'fail') return finish(room, o);
      if (o.s === 'open') j.step = '챗지피티 방에 넣는 중';
      if (o.s === 'sent' || o.s === 'write') { if (!j.sent) { j.sent = true; const c = cfgOf(room); c.sent = j.upto; c.told = j.told; saveCfg(room, c); } j.step = '챗지피티가 읽는 중'; }
      if (o.s === 'write') j.live = o.text || '';
      if (room === S.room) { const p = root.getElementById('live'); if (p && j.live) { p.textContent = j.live; if (S.follow) body.scrollTop = body.scrollHeight; } status(); }
      return;
    }
  }
  function finish(room, o) {
    const j = jobs.get(room); if (!j) return;
    jobs.delete(room); saveJobs(); ticking(); if (j.ac) { try { j.ac.abort(); } catch (_) {} } else if (j.id) toLoader({ type: o.id ? 'clear' : 'stop', id: j.id }); // 챗지피티 쪽에서 실패한 거면 그 탭은 열어둠 (로그인 같은 걸 바로 할 수 있게)
    const here = room === S.room, text = o.s === 'done' && o.text ? clean(o.text) : '', got = !!text;
    if (got && !j.sent && !j.c) { const c = cfgOf(room); c.sent = j.upto; c.told = j.told; saveCfg(room, c); } // 클로드로 받은 건 챗지피티 방에 보낸 걸로 안 침
    const add = log => { // 다시 쓴 건 그 장면의 다른 버전으로, 아니면 새 장면으로
      const x = j.redo && log.find(y => y.id === j.redo);
      log.forEach(y => { if (y.st === 'drop') y.told = true; });
      if (j.c) { // 선택지 묶음. 다시 뽑은 건 같은 장면의 다음 묶음으로 쌓아서 ‹ ›로 돌아볼 수 있게
        const set = j.kind === 'olong' ? [{ tag: (j.tag ? j.tag + ' · ' : '') + '장출', text }] : parseOpts(text), pick = set.length === 1 ? 0 : null;
        if (!x || x.st) return log.push({ id: 's' + Date.now().toString(36), q: j.q, text: set[0].text, opts: set, sets: [set], si: 0, pick });
        x.sets = [...(x.sets || [x.opts || [{ tag: '', text: x.text }]]), set].slice(-8); x.si = x.sets.length - 1; x.opts = set; x.pick = pick; x.text = set[0].text; delete x.alts; delete x.at; if (pick == null) delete x.done;
        return;
      }
      if (!x || x.st) return log.push({ id: 's' + Date.now().toString(36), q: j.q, text });
      x.alts = [...(x.alts || [x.text]), text].slice(-10); x.at = x.alts.length - 1; x.text = text;
    };
    if (!here) { if (got) { const log = (LS.get('c:' + room, null) || {}).log || []; add(log); const st = { log: log.slice(-30), updated: Date.now() }; LS.set('c:' + room, st); mac('/log', { roomId: room, ...st }).catch(() => {}); } return; }
    const back = () => { if ((!j.kind || j.kind === 'free') && !qbox.value.trim() && !/^이 다음/.test(j.q)) qbox.value = j.q; }; // 못 받았으면 적었던 부탁을 되돌려줌
    if (got) { add(S.log); keep(true); }
    else if (o.s !== 'stop') { S.err = true; S.msg = o.error || '답을 못 받았어요.'; back(); }
    else { S.msg = '멈췄어요.'; back(); }
    icon(S.open ? '' : got ? '✅' : S.err ? '⚠️' : '');
    if (S.open && S.view === 'chat') { draw(S.follow ? 'last' : ''); grow(qbox, 150); } else bar();
  }
  /* "@이름:" 칸 모양만 맞춤. 글은 안 건드림 */
  const clean = t => String(t).replace(/\r\n/g, '\n').replace(/^[ \t]*@[ \t]*([^:\n]{0,30}?)[ \t]*:[ \t]*(?=\S)/gm, '@$1:\n').replace(/\n{3,}/g, '\n\n').trim();
  /* 새로고침했거나 아이폰에서 탭이 쉬다 깨어났을 때, 다녀오던 걸 이어서 받음 */
  function resume() { for (const j of LS.get('jobs', [])) if (!jobs.has(j.room) && Date.now() - j.t0 < 20 * 60000) { jobs.set(j.room, { ...j, live: '', step: '챗지피티가 쓰는 중' }); toLoader({ type: 'watch', id: j.id }); } ticking(); if (job()) icon('⏳'); }
  function send() {
    if (S.view !== 'chat' || job() || (isC() ? !ckey() : !linked())) return;
    const q = qbox.value.trim(); qbox.value = ''; grow(qbox, 150); S.follow = true;
    ask(q || '이 다음', wait().length && /다시|빼고|빼줘|고쳐|수정|바꿔/.test(q) && !/다음/.test(q) ? 'free' : ''); // "저건 빼고 다시"는 새 장면이 아니라 방금 장면을 고친 버전
  }
  function readForm() {
    const v = id => root.getElementById(id), url = gptUrl(v('url').value), raw = v('url').value.trim(), c = { ...S.cfg };
    if (raw && !url) { S.err = true; S.msg = '주소를 확인해주세요. https://chatgpt.com/c/ 로 시작하는 채팅방 주소여야 해요.'; status(); v('url').focus(); return null; }
    if (url !== c.url || (v('again') && v('again').checked)) c.sent = 0; // 방이 바뀌면 처음부터 알려줌
    c.url = url; c.mode = root.querySelector('[name="mode"]:checked').value; return c;
  }
  async function put(id, one, how) {
    const x = find(id), text = x && (one ? cells(x.text)[0] : parts(x.text)[0]); if (!text) return;
    if (!how) {
      const p = await toComposer('', 'peek');
      if (p.ok && p.cur.trim() && p.cur !== S.put) { S.swap = { id, one }; return draw(); }
    }
    const r = await toComposer(text, how || 'set');
    S.swap = '';
    if (r.ok) { S.put = r.cur; S.hot = Date.now() + 300000; S.err = false; S.msg = '입력창에 넣었어요. 제타에서 보내면 여기도 보냄으로 바뀌어요.'; if (pnl.getBoundingClientRect().left < innerWidth / 2 + 240) return toggle(false); } // 창이 채팅 칸을 가리면 닫음
    else { S.err = true; S.msg = '입력창을 못 찾았어요. 새로고침하거나 복사를 써주세요.'; }
    draw();
  }
  /* 안 보낸 장면이 있는 동안, 제타에 보냈는지 봄 (창이 열려 있거나 방금 넣었을 때만) */
  let looking = false;
  async function look() {
    const room = S.room; if (looking || job() || !room || room !== roomNow() || D.hidden || !wait().length || !(S.open || Date.now() < (S.hot || 0))) return;
    looking = true;
    try {
      const j = await zeta('/v1/rooms/' + room + '/messages?limit=40');
      const a = root.activeElement; if (room !== S.room || job() || (a && a.dataset && a.dataset.id && a.tagName === 'TEXTAREA')) return; // 고치는 중엔 안 건드림
      if (mark(S.log, flat(j.messages || []))) { keep(true); S.msg = ''; if (S.open && S.view === 'chat') draw(); else icon(''); }
    } catch (_) {} finally { looking = false; }
  }
  async function copy(id, b) {
    const t = find(id).text; S.hot = Date.now() + 300000;
    try { await navigator.clipboard.writeText(t); } catch (_) { const a = root.querySelector(`.s textarea[data-id="${id}"]`); a.select(); D.execCommand('copy'); }
    b.textContent = '복사됨'; setTimeout(() => { b.textContent = '복사'; }, 1200);
  }
  function link() {
    const c = readForm(); if (!c) return; if (!c.url) { S.err = true; S.msg = '챗지피티 방 주소를 붙여넣어주세요.'; return status(); }
    S.err = false; S.msg = ''; saveCfg(S.room, c); draw('top'); qbox.focus({ preventScroll: true });
  }
  function save() {
    const c = readForm(); if (!c) return;
    const v = id => root.getElementById(id); c.note = v('note').value; c.tone = v('tone').value; saveCfg(S.room, c);
    const w = root.querySelector('[name="writer"]:checked'); if (w) LS.set('writer', w.value); if (v('ckey').value.trim()) LS.set('ckey', v('ckey').value.trim()); LS.set('cmodel', v('cmodel').value);
    S.set = { common: v('common').value, updated: Date.now() }; LS.set('set', S.set); LS.set('back', v('back').checked); mac('/settings', { settings: S.set }).catch(() => {});
    S.err = false; S.msg = ''; S.view = 'chat'; draw('last');
  }

  root.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'q') grow(t, 150);
    else if (t.dataset.id && find(t.dataset.id)) { const x = find(t.dataset.id); x.text = t.value; if (x.alts) x.alts[x.at] = t.value; if (x.opts && x.pick != null && x.opts[x.pick] && !x.done) x.opts[x.pick].text = t.value; grow(t); const c = root.querySelector(`[data-c="${x.id}"]`); if (c) c.textContent = info(x); keep(); }
  });
  root.addEventListener('keydown', e => { if (e.target.id === 'url' && e.key === 'Enter' && S.view === 'chat') return link(); if (e.target.id === 'ckey' && e.key === 'Enter' && S.view === 'chat') { const b = root.querySelector('[data-a="ckey"]'); if (b) b.click(); return; } if (e.target.id === 'q' && e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); send(); } });
  body.addEventListener('wheel', () => { S.follow = atEnd(); }, { passive: true });
  body.addEventListener('touchmove', () => { S.follow = atEnd(); }, { passive: true });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const a = b.dataset.a, v = b.dataset.v, id = b.dataset.id;
    if (a === 'x') toggle(false);
    else if (a === 'go') send();
    else if (a === 'stop') finish(S.room, { s: 'stop' });
    else if (a === 'link') link();
    else if (a === 'ckey') { const k = root.getElementById('ckey').value.trim(); if (!k) { S.err = true; S.msg = 'API 키를 붙여넣어주세요.'; status(); } else { LS.set('ckey', k); S.err = false; S.msg = ''; draw('top'); qbox.focus({ preventScroll: true }); } }
    else if (a === 'ckeydel') { LS.set('ckey', ''); draw(); }
    else if (a === 'quick') { S.follow = true; ask(v); }
    else if (a === 'redo') { S.follow = true; ask('', v, id); }
    else if (a === 'opick') { const x = find(id), o = x && x.opts && x.opts[+b.dataset.k]; if (!o) return; x.pick = +b.dataset.k; x.text = o.text; delete x.done; keep(true); put(id, !!b.dataset.one); }
    else if (a === 'unpick') { const x = find(id); x.pick = null; S.swap = ''; S.msg = ''; keep(); draw(); }
    else if (a === 'olong') { S.follow = true; ask('', 'olong', id, +b.dataset.k); }
    else if (a === 'oexp') { const key = id + ':' + b.dataset.k; S.exp[key] = !S.exp[key]; draw(); }
    else if (a === 'oset') { const x = find(id); x.si = Math.max(0, Math.min(x.sets.length - 1, x.si + +v)); x.opts = x.sets[x.si]; x.pick = x.opts.length === 1 ? 0 : null; x.text = x.opts[0].text; delete x.done; S.swap = ''; S.msg = ''; keep(); draw(); }
    else if (a === 'ver') { const x = find(id); x.at = Math.max(0, Math.min(x.alts.length - 1, x.at + +v)); x.text = x.alts[x.at]; S.swap = ''; S.msg = ''; keep(); draw(); }
    else if (a === 'exp') { S.exp[id] = !S.exp[id]; draw(); }
    else if (a === 'drop') { const x = find(id); close(x, 'drop'); x.told = false; keep(true); draw(); icon(''); }
    else if (a === 'undo') { const x = find(id); delete x.st; delete x.told; delete x.old; x.keep = true; S.exp[id] = 0; keep(true); draw(); icon(''); }
    else if (a === 'undone') { const x = find(id); x.text = full(x); delete x.done; x.keep = true; keep(true); draw(); }
    else if (a === 'put') put(id, !!b.dataset.one);
    else if (a === 'swap') { if (v) put(S.swap.id, S.swap.one, v); else { S.swap = ''; draw(); } }
    else if (a === 'copy') copy(id, b);
    else if (a === 'wipe' || a === 'wipe0') { S.wipe = a === 'wipe'; draw(); body.scrollTop = body.scrollHeight; }
    else if (a === 'wipe2') { S.log = []; S.wipe = false; keep(true); S.view = 'chat'; draw('top'); }
    else if (a === 'reset') root.getElementById('common').value = COMMON;
    else if (a === 'save') save();
    else if (a === 'set') {
      S.view = S.view === 'set' ? 'chat' : 'set'; S.wipe = false; S.msg = ''; S.err = false; draw(S.view === 'set' ? 'top' : 'last');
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
  S.set = LS.get('set', null); tidy(); tick(); setInterval(tick, 700); setInterval(look, 5000);
  let hi = 0; const hello = setInterval(() => { if (loaderOk || ++hi > 20) return clearInterval(hello); toLoader({ type: 'hello' }); }, 500); toLoader({ type: 'hello' });
})();
