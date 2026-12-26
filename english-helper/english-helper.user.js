// ==UserScript==
// @name         제타 영어 도우미
// @namespace    zeta-english-helper
// @version      1.0.0
// @description  제타에서 영어로 대화하면서 배우기. 캐릭터 대사 뜻과 원어민 표현, 내 문장 봐주기, 답장 후보, 듣기·말하기, 오늘의 문장 외우기. Claude·ChatGPT·Gemini·Vertex·OpenRouter 중 내 API 키로 씀
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://vivianchoiey.github.io/zeta-scripts/english-helper/english-helper.user.js
// @downloadURL  https://vivianchoiey.github.io/zeta-scripts/english-helper/english-helper.user.js
// ==/UserScript==
(() => {
  'use strict';
  if (window.__ENG_HELPER__) return;
  window.__ENG_HELPER__ = 'share-1.0.0';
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
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, text);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    try { ta.focus({ preventScroll: true }); ta.setSelectionRange(text.length, text.length); } catch (_) {}
    return { ok: ta.value === text, cur: text };
  }
  /* 마지막 캐릭터 말풍선에서 한 문장만 바꿔 저장 (제타의 수정 버튼을 대신 눌러줌) */
  async function fixLast(from, to) {
    const wait = (fn, ms) => new Promise(res => { const t0 = Date.now(); const iv = setInterval(() => { let v = null; try { v = fn(); } catch (_) {} if (v || Date.now() - t0 > ms) { clearInterval(iv); res(v || null); } }, 80); });
    const saveBtn = () => D.querySelector('button[aria-label="Save edit"]');
    const editBox = () => { let p = saveBtn(); for (let i = 0; i < 8 && p; i++) { p = p.parentElement; const t = p && p.querySelector('textarea'); if (t) return t; } return null; };
    const cancel = () => { const c = D.querySelector('button[aria-label="Cancel editing"]'); if (c) c.click(); };
    from = String(from || '').trim(); to = String(to || '').trim();
    if (!from || !to) return { ok: false, why: 'empty' };
    if (saveBtn()) return { ok: false, why: 'editing' };
    const eb = [...D.querySelectorAll('button[aria-label="Edit message"]')].pop();
    if (!eb) return { ok: false, why: 'nobtn' };
    eb.click();
    const ta = await wait(() => { const t = editBox(); return t && t.value ? t : null; }, 3000);
    if (!ta) { cancel(); return { ok: false, why: 'nobox' }; }
    const rx = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['\u2018\u2019]/g, "['\u2018\u2019]").replace(/["\u201C\u201D]/g, '["\u201C\u201D]').replace(/\s+/g, '\\s+'), 'g');
    const hit = ta.value.match(rx);
    if (!hit || hit.length !== 1) { cancel(); return { ok: false, why: hit ? 'many' : 'nomatch' }; }
    const next = ta.value.replace(rx, () => to);
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, next);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 200));
    const sv = saveBtn();
    if (!sv || sv.disabled || ta.value !== next) { cancel(); return { ok: false, why: 'nosave' }; }
    sv.click();
    const gone = await wait(() => !saveBtn(), 6000);
    return gone ? { ok: true } : { ok: false, why: 'slow' };
  }
  if (location.origin === FRAME) {
    addEventListener('message', async e => {
      if (!ZETA.test(e.origin) || !e.data || (e.data.type !== 'engh-put' && e.data.type !== 'engh-fix')) return;
      let r;
      try { r = e.data.type === 'engh-fix' ? await fixLast(e.data.from, e.data.to) : putText(String(e.data.text || ''), e.data.how); } catch (_) { r = { ok: false }; }
      e.source.postMessage({ type: 'engh-put-result', id: e.data.id, ...r }, e.origin);
    });
    return;
  }
  if (window.top !== window || !ZETA.test(location.origin)) return;

  function toComposer(text, how, fix) {
    const f = [...D.querySelectorAll('iframe')].filter(x => /frame\.pingpong\.ai/.test(x.src || '') && !/warm\.html/.test(x.src)).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
    if (!f) return fix ? fixLast(fix.from, fix.to) : Promise.resolve(putText(text, how));
    const id = 'eh' + Date.now() + Math.random().toString(36).slice(2, 6);
    return new Promise(res => {
      const done = r => { removeEventListener('message', hd); clearTimeout(to); res(r); };
      const hd = e => { if (e.origin === FRAME && e.data && e.data.type === 'engh-put-result' && e.data.id === id) done(e.data); };
      const to = setTimeout(() => done({ ok: false, why: 'noframe' }), fix ? 12000 : 2500);
      addEventListener('message', hd);
      f.contentWindow.postMessage(fix ? { type: 'engh-fix', id, from: fix.from, to: fix.to } : { type: 'engh-put', id, text, how }, FRAME);
    });
  }

  /* ---------- 저장 (이 기기에만) ---------- */
  const raw = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const DEF = { cards: [], mine: [], sent: [], days: {}, said: 0, mistakes: [], best: 0, streak: 0, mode: 'uk', rooms: {}, plots: {}, okd: [], ai: 'claude', keys: {}, md: {}, url: '', lh: 0, study: {}, pool: [], today: null, daily: 3, helped: [], seen: {}, rev: [], key: '', ui: null, fab: null, fs: 1, win: true, del: [] };
  let DB = Object.assign({}, DEF, raw('enghp:data', {}));
  const saveLocal = () => { try { localStorage.setItem('enghp:data', JSON.stringify(DB)); } catch (_) {} };
  const save = () => { saveLocal(); };

  const sigOf = t => { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36) + t.length.toString(36); };
  const roomNow = () => (location.pathname.match(/\/rooms\/([0-9a-f-]{20,})/i) || [])[1] || '';
  const pad = n => String(n).padStart(2, '0');
  const ymd = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const md = s => String(s).slice(5).replace('-', '.');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const stamp = () => { DB.days[ymd()] = 1; };

  /* ---------- 제타 대화 읽기 (읽기만 함) ---------- */
  const API = 'https://api.zeta-ai.io';
  let seenAuth = '', goodAuth = '';
  try {
    const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.setRequestHeader;
    XMLHttpRequest.prototype.open = function (m, u) { this.__ehu = String(u); return XO.apply(this, arguments); };
    XMLHttpRequest.prototype.setRequestHeader = function (k, v) { try { if (/^authorization$/i.test(k) && this.__ehu.startsWith(API)) seenAuth = String(v); } catch (_) {} return XS.apply(this, arguments); };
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
  async function readRoom(room, n) {
    const j = await zeta('/v1/rooms/' + room + '/messages?limit=' + (n || 14));
    const msgs = (j.messages || []).slice().sort((a, b) => Date.parse(a.messageTime) - Date.parse(b.messageTime));
    return msgs.map(m => {
      const mine = !!m.sender && m.sender.type === 'USER';
      const parts = (m.contents || []).filter(c => c.type === 'TEXT' && c.text).map(c => ({ narr: c.position === 'NARRATOR', name: c.speakerName || '', text: c.text }));
      return { id: m.id, mine, t: Date.parse(m.messageTime) || 0, parts, name: (parts.find(p => !p.narr && p.name) || {}).name || '' };
    }).filter(m => m.parts.length);
  }

  /* ---------- AI (여러 회사 중에서 고름) ---------- */
  /* p: [입력, 출력] 100만 토큰당 달러. 대사 1번 읽는 값을 어림할 때만 씀 */
  const AIS = {
    claude: { n: 'Claude', ph: 'sk-ant-...', url: 'https://platform.claude.com/settings/keys', how: ['클로드 콘솔에 가입하고 Billing에서 잔액을 충전해요.', 'API Keys에서 키를 만들어 붙여넣어요.', '클로드 구독료와는 따로예요.'], cheap: 'claude-haiku-5-5',
      m: [['claude-sonnet-5-6', 'Claude Sonnet 5.6', [2, 10], '추천 · 정확함'], ['claude-haiku-5-5', 'Claude Haiku 5.5', [0.1, 0.5], '추천 · 저렴함'], ['claude-opus-5-6', 'Claude Opus 5.6', [4, 20]], ['claude-fable-5-2', 'Claude Fable 5.2', [8, 40]]] },
    openai: { n: 'ChatGPT', ph: 'sk-...', url: 'https://platform.openai.com/api-keys', how: ['OpenAI 개발자 사이트에 가입하고 Billing에서 잔액을 충전해요.', 'API keys에서 키를 만들어 붙여넣어요.', '챗지피티 구독료와는 따로예요.'], cheap: 'gpt-6-luna',
      m: [['gpt-6.2-sol', 'GPT-6.2 Sol', [2, 10], '추천 · 정확함'], ['gpt-6-luna', 'GPT-6 Luna', [0.1, 0.5], '추천 · 저렴함'], ['gpt-6.1-terra', 'GPT-6.1 Terra', [1, 5]], ['gpt-6.3-astra', 'GPT-6.3 Astra', [8, 40]]] },
    gemini: { n: 'Gemini', ph: 'API 키', url: 'https://aistudio.google.com/apikey', how: ['구글 AI 스튜디오에 로그인해서 API 키를 만들어요.', '무료로 쓸 수 있는 모델이 있어요. 대신 횟수 제한이 있고, 보낸 대화가 구글 AI 개선에 쓰일 수 있어요.'],
      m: [['gemini-3.8-flash', 'Gemini 3.8 Flash', [1.5, 7.5], '추천 · 정확함', 1], ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite', [0.3, 2.5], '추천 · 저렴함', 1], ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash-Lite', [0.25, 1.5], '', 1], ['gemini-3.6-flash', 'Gemini 3.6 Flash', [1.5, 7.5], '', 1], ['gemini-4-hydrogen', 'Gemini 4 Hydrogen', [1.5, 7.5], '', 1], ['gemini-4-neon', 'Gemini 4 Neon', [3, 15]], ['gemini-4-carbon', 'Gemini 4 Carbon', [4, 20]]] },
    vertex: { n: 'Vertex', ph: '익스프레스 모드 API 키', url: 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/express-mode/overview', how: ['구글 클라우드에서 "익스프레스 모드"로 만든 API 키만 돼요.', '회사 계정처럼 서비스 계정으로 로그인하는 버텍스는 안 돼요.', '요금은 구글 클라우드 기준이에요.'],
      m: [['gemini-3.8-flash', 'Gemini 3.8 Flash', null, '추천 · 정확함'], ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite', null, '추천 · 저렴함'], ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash-Lite', null], ['gemini-4-hydrogen', 'Gemini 4 Hydrogen', null], ['gemini-4-neon', 'Gemini 4 Neon', null], ['gemini-4-carbon', 'Gemini 4 Carbon', null]] },
    openrouter: { n: 'OpenRouter', ph: 'sk-or-...', url: 'https://openrouter.ai/keys', how: ['OpenRouter에 가입하고 충전한 뒤 키를 만들어요.', '키 하나로 여러 회사 모델을 골라 쓸 수 있어요.'], base: 'https://openrouter.ai/api/v1',
      m: [['anthropic/claude-sonnet-5.6', 'Anthropic: Claude Sonnet 5.6', [2, 10], '추천 · 정확함']] },
    custom: { n: '직접 입력', ph: '그 회사의 API 키', url: '', how: ['DeepSeek, Grok, Mistral처럼 OpenAI와 같은 방식을 쓰는 회사용이에요.', '그 회사 안내에 적힌 주소와 모델 이름을 넣어요.', '예: https://api.deepseek.com/v1'], m: [] },
  };
  const aiId = () => AIS[DB.ai] ? DB.ai : 'claude', AI = () => AIS[aiId()];
  const obj0 = k => (DB[k] && typeof DB[k] === 'object' ? DB[k] : (DB[k] = {}));
  const ckey = () => String(obj0('keys')[aiId()] || '').trim();
  const model = () => String(obj0('md')[aiId()] || (AI().m.find(x => /저렴/.test(x[3] || '')) || AI().m[0] || [''])[0]);
  const baseUrl = () => aiId() === 'custom' ? String(DB.url || '').trim().replace(/\/+(chat\/completions\/?)?$/, '') : AI().base || 'https://api.openai.com/v1';
  /* 가벼운 모델은 볼 때마다 답이 조금씩 달라서 두 번 물어봄. 제미나이는 무료 횟수를 아끼려고 한 번만 */
  const twice = () => !/^(gemini|vertex)$/.test(aiId()) && /haiku|luna|nano|mini\b|lite|flash/i.test(model());
  const ready = () => !!ckey() && !!model() && (aiId() !== 'custom' || /^https:\/\//.test(baseUrl()));
  const styleOf = () => DB.mode === 'us' ? '미국식 일상 구어' : '영국식 일상 구어(슬랭은 과하지 않게)';
  function request(sys, user, max, md, plain) {
    const id = aiId(), J = { 'content-type': 'application/json' };
    if (id === 'claude') return ['https://api.anthropic.com/v1/messages', { ...J, 'x-api-key': ckey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      { model: md, max_tokens: max, system: sys, messages: [{ role: 'user', content: user }], ...(plain || /haiku/.test(md) ? {} : { output_config: { effort: 'low' } }) }];
    if (id === 'gemini' || id === 'vertex') return [(id === 'gemini' ? 'https://generativelanguage.googleapis.com/v1beta/models/' : 'https://aiplatform.googleapis.com/v1/publishers/google/models/') + encodeURIComponent(md) + ':generateContent', { ...J, 'x-goog-api-key': ckey() },
      { systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: user }] }], ...(plain ? {} : { generationConfig: { maxOutputTokens: max, responseMimeType: 'application/json', ...(/gemini-[34]/.test(md) ? { thinkingConfig: { thinkingLevel: 'low' } } : {}) } }) }];
    const b = { model: md, messages: [{ role: 'system', content: sys }, { role: 'user', content: user }] };
    if (!plain) { if (id === 'openai') { b.max_completion_tokens = max; b.response_format = { type: 'json_object' }; if (/^(gpt-[5-9]|o\d)/.test(md)) b.reasoning_effort = 'low'; } else b.max_tokens = max; }
    return [baseUrl() + '/chat/completions', { ...J, authorization: 'Bearer ' + ckey() }, b];
  }
  function whyNot(st, m, code) {
    const n = AI().n === '직접 입력' ? 'AI' : AI().n;
    if (st === 401 || st === 403 || /api.?key not valid|incorrect api key|invalid api key|api keys are not supported/i.test(m)) return aiId() === 'vertex' ? '키가 맞지 않아요. 버텍스는 "익스프레스 모드"로 만든 키만 돼요.' : n + ' API 키가 맞지 않아요. 설정에서 키를 다시 넣어주세요.';
    if (st === 402 || /credit balance|insufficient.?(quota|balance|credit)|exceeded your current quota.*billing/i.test(m + ' ' + code) && aiId() !== 'gemini') return n + ' 잔액이 없어요. 충전하고 다시 눌러주세요.';
    if (st === 429) return aiId() === 'gemini' ? '제미나이 횟수 제한에 걸렸어요. 잠시 뒤에 다시 하거나 다른 모델로 바꿔 보세요.' : n + ' 쪽에서 잠깐 막았어요. 조금 뒤에 다시 눌러주세요.';
    if (st === 404 || /model.*(not found|not exist|not available)|no endpoints/i.test(m)) return '이 모델은 지금 키로 쓸 수 없어요. 설정에서 다른 모델을 골라주세요.';
    return n + '가 답을 못 줬어요. (' + st + ')';
  }
  async function ask(sys, user, max, eco) {
    if (!ready()) throw new Error('설정에서 AI를 고르고 API 키를 넣어주세요.');
    const md = eco && AI().cheap ? AI().cheap : model(), S0 = sys + '\n\n반드시 JSON 하나만 출력해. 코드블록, 설명, 머리말은 쓰지 마.';
    let r, j;
    for (const plain of [false, true]) {
      const [u, hd, b] = request(S0, user, max || 1500, md, plain);
      try { r = await fetch(u, { method: 'POST', cache: 'no-store', headers: hd, body: JSON.stringify(b) }); }
      catch (_) { throw new Error(aiId() === 'custom' ? '이 주소로 연결이 안 돼요. 주소를 확인하거나, 브라우저 연결을 막아 둔 회사인지 확인해주세요.' : AI().n + '에 연결이 안 돼요. 인터넷을 확인하고 다시 눌러주세요.'); }
      j = await r.json().catch(() => ({}));
      if (r.ok) break;
      const e = (Array.isArray(j) ? j[0] || {} : j).error || j, m = String((e && e.message) || (typeof e === 'string' ? e : '') || j.detail || '');
      /* 옵션을 못 알아듣는 모델이면 옵션 없이 한 번 더 */
      if (!plain && (r.status === 400 || r.status === 422) && !/api key|credit|billing|model.*not/i.test(m)) continue;
      throw new Error(whyNot(r.status, m, String((e && (e.code || e.type)) || '')));
    }
    let t = '';
    if (aiId() === 'claude') t = ((j.content || []).find(c => c.type === 'text') || {}).text || '';
    else if (aiId() === 'gemini' || aiId() === 'vertex') t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('');
    else { const c = (((j.choices || [])[0] || {}).message || {}).content; t = Array.isArray(c) ? c.map(x => x.text || '').join('') : String(c || ''); }
    if (!t.trim()) throw new Error('이 AI가 이 장면에는 답을 안 줬어요. 다른 모델이나 다른 AI로 바꿔 보세요.');
    t = t.replace(/<think>[\s\S]*?<\/think>/g, '');
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    try { return JSON.parse(t.slice(a, b + 1)); } catch (_) { throw new Error('AI 답을 읽지 못했어요. 다시 눌러주세요.'); }
  }
  /* 키로 쓸 수 있는 모델 목록 불러오기 (돈 안 듦) */
  const BADM = /embed|image|audio|realtime|tts|transcri|whisper|moderation|dall|sora|video|veo|imagen|lyria|live|robot|computer|search|codex|cyber|instruct|babbage|davinci|aqa|learnlm|gemma|nano-banana|:batch|deep-research/i;
  async function loadModels() {
    const id = aiId(), k = ckey(); if (id === 'vertex' || id === 'custom' && !ready() || id !== 'openrouter' && !k) return false;
    const u = { claude: 'https://api.anthropic.com/v1/models?limit=100', gemini: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200' }[id] || baseUrl() + '/models';
    const hd = id === 'claude' ? { 'x-api-key': k, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } : id === 'gemini' ? { 'x-goog-api-key': k } : k ? { authorization: 'Bearer ' + k } : {};
    let j; try { const r = await fetch(u, { headers: hd }); if (!r.ok) return false; j = await r.json(); } catch (_) { return false; }
    let L = (id === 'gemini' ? j.models : j.data) || []; if (!Array.isArray(L)) return false;
    if (id === 'gemini') L = L.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => ({ i: String(m.name).replace(/^models\//, ''), n: m.displayName }));
    else if (id === 'openrouter') L = L.filter(m => ((m.architecture || {}).output_modalities || ['text']).join() === 'text').map(m => ({ i: m.id, n: m.name, p: m.pricing ? [+m.pricing.prompt * 1e6, +m.pricing.completion * 1e6] : null, c: m.created || 0 }));
    else L = L.map(m => ({ i: m.id, n: m.display_name || m.id, c: m.created || 0 }));
    L = L.filter(m => m.i && !BADM.test(m.i) && (id !== 'openai' || /^(gpt-|o\d|chatgpt)/.test(m.i)));
    if (!L.length) return false;
    if (id !== 'claude' && id !== 'gemini') L.sort((a, b) => b.c - a.c);
    S.ml = S.ml || {}; S.ml[id] = L.slice(0, 600); return true;
  }
  /* 화면에 보일 목록: 추천이 맨 위, 나머지는 불러온 순서 */
  function models() {
    const id = aiId(), got = (S.ml || {})[id], base = AI().m.filter(x => !got || got.some(g => g.i === x[0]));
    const out = base.map(x => ({ i: x[0], n: x[1], p: x[2], tag: x[3] || '', free: !!x[4] }));
    (got || []).forEach(g => { if (!out.some(o => o.i === g.i)) out.push({ i: g.i, n: g.n || g.i, p: g.p || null, tag: '' }); });
    return out;
  }
  const won = m => { if (!m || !m.p || !(m.p[0] >= 0)) return ''; const two = !/^(gemini|vertex)$/.test(aiId()) && /haiku|luna|nano|mini\b|lite|flash/i.test(m.i), w = (950 * m.p[0] + 900 * m.p[1]) / 1e6 * 1500 * (two ? 2 : 1); const t = w === 0 ? '무료' : w < 1 ? '1원 미만' : '약 ' + (w < 10 ? Math.round(w) : Math.round(w / 5) * 5) + '원'; return m.free ? '무료 또는 ' + t : t; };
  const ODD = '알아듣지만 원어민은 보통 다르게 말함. 단어 선택이 한국어식(예: 현관 비밀번호를 password라고 함), 어색한 단어 짝, 딱딱한 말투, 흔히 쓰는 표현이 따로 있는데 풀어서 말한 경우';
  const NAT = '원어민이 실제로 가장 흔히 하는 말로 고쳐. 뜻과 호칭은 그대로, 과한 슬랭이나 지어낸 관용구는 금지. 이미 흔한 말을 비슷한 말로 바꾸기만 하는 거라면 지적하지 마. 미국식·영국식 철자 차이도 지적하지 마.';
  const P_ANALYZE = () => '너는 영어 원어민 드라마 대본 작가야. 롤플레이 채팅에서 캐릭터가 한 말을 받아. *별표* 안이나 한국어 지문은 장면을 이해하는 데만 쓰고, 입 밖으로 낸 영어 대사만 문장 단위로 나눠.\n문장마다 물어봐: ' + styleOf() + '를 쓰는 진짜 원어민이 이 장면에서 이 뜻을 말한다면, 정말 이 문장이 입에서 나올까?\ng 점수:\n3 = 그렇다. 원어민이 흔히 이대로 말함.\n2 = ' + ODD + '.\n1 = 문법이나 단어가 틀림.\ng가 1이나 2일 때만 n과 why를 써. n은 ' + NAT + '\n형식: {"s":[{"t":"원문 문장 그대로","c":"원어민이라면 뭐라고 할지 먼저 짧게 생각","g":3,"n":"","ko":"자연스러운 한국어 뜻","why":"왜 바꾸는지 한국어 한 문장","u":true}],"x":"이 대사가 나온 장면을 한국어 한 줄로(30자 안팎, 영어 정답은 쓰지 마)","w":[{"w":"B2 이상 단어나 표현","m":"한국어 뜻과 뉘앙스 한 줄"}]}\nu는 그 문장(n이 있으면 n)을 다른 일상 상황에서도 그대로 써먹을 만하면 true, 이 장면에서만 통하거나 너무 뻔한 말이면 false.\nw는 0~3개.';
  const P_CHECK = () => '너는 영어 회화 선생님이야. 학습자(B1~B2)가 롤플레이 채팅에 보낼 문장을 받아. 기준은 ' + styleOf() + '. 채팅 말투(소문자, 구두점 빠짐, 쉼표로 이은 짧은 문장, 말줄임표, 늘여 쓴 글자, oppa 같은 한국어 호칭)는 틀린 것도 어색한 것도 아니야. 절대 지적하지 마.\n판정 v: 문법이나 단어가 틀렸으면 "wrong", "odd"는 ' + ODD + ', 그대로 자연스러우면 "fine", 한국어로 쓴 문장이면 "ko".\n형식: {"v":"wrong|odd|fine|ko","fix":"고친 문장 또는 영어로 옮긴 문장(fine이면 빈 문자열)","ko":"fix의 한국어 뜻","why":"한국어 한 문장 설명(fine이면 빈 문자열)","tag":"wrong일 때 실수 종류를 8글자 안팎으로(예: didn\'t 뒤 동사, a/the 빼먹기). 아니면 빈 문자열"}\n뜻과 말투는 바꾸지 마. ' + NAT + ' 학습자 말투보다 지나치게 어려운 단어는 쓰지 마.';
  const P_SUGGEST = () => '너는 영어 회화 선생님이야. 롤플레이 채팅의 최근 대화를 받아. 학습자(B1~B2)가 캐릭터에게 할 만한 답장 3개를 써. 기준은 ' + styleOf() + '. 실제로 입에서 나오는 말투로, 지문 없이 대사만.\n형식: {"r":[{"k":"짧게","en":"","ko":""},{"k":"보통","en":"","ko":""},{"k":"살짝 어렵게","en":"","ko":""}]}';
  const P_REVIEW = () => '너는 영어 회화 선생님이야. 학습자(B1~B2)가 롤플레이 채팅에서 이미 보낸 문장들을 번호와 함께 받아. 기준은 ' + styleOf() + '. 채팅 말투(소문자, 구두점 빠짐, 쉼표로 이은 짧은 문장, 말줄임표, 늘여 쓴 글자, oppa 같은 한국어 호칭)는 틀린 것도 어색한 것도 아니야. 절대 지적하지 마.\n문장마다 판정해: 문법이나 단어가 틀렸으면 "wrong", "odd"는 ' + ODD + ', 자연스러우면 "fine". ' + NAT + '\n형식: {"r":[{"i":번호,"v":"wrong|odd|fine","fix":"고친 문장(fine이면 빈 문자열)","why":"한국어 한 문장(fine이면 빈 문자열)","tag":"wrong일 때 실수 종류 8글자 안팎, 아니면 빈 문자열"}],"sum":"전체를 보고 자주 보이는 버릇을 한국어 한두 문장으로"}\n뜻과 말투는 바꾸지 마.';
  const P_CARD = '영어 문장 하나를 받아. 학습 카드 정보를 만들어.\n형식: {"ko":"자연스러운 한국어 뜻","point":"핵심 표현 = 한국어 뜻 (한 줄)","key":"그 핵심 표현(영어 원형, 1~3단어)","tag":"설렘|다정|티격태격|일상 중 하나","wh":true 또는 false(해외 생활·알바·주문·집 구하기 등 실생활에서 그대로 쓸 만하면 true),"t":["친구한테 하는 말","직장에서 하는 말","처음 보는 사람에게 하는 말"]}';

  /* ---------- 소리 ---------- */
  const LANG = () => DB.mode === 'us' ? 'en-US' : 'en-GB';
  function speak(text) {
    try {
      const u = new SpeechSynthesisUtterance(text); u.lang = LANG(); u.rate = 0.95;
      const v = speechSynthesis.getVoices().find(x => x.lang === LANG()) || speechSynthesis.getVoices().find(x => x.lang.startsWith('en'));
      if (v) u.voice = v; speechSynthesis.cancel(); speechSynthesis.speak(u); return true;
    } catch (_) { return false; }
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function listen() {
    return new Promise((res, rej) => {
      if (!SR) return rej(new Error('이 브라우저에서는 말하기를 쓸 수 없어요. 키보드의 마이크 버튼을 써주세요.'));
      let got = '';
      try {
        try { speechSynthesis.cancel(); } catch (_) {}
        const r = new SR(); r.lang = LANG(); r.interimResults = false; r.maxAlternatives = 1;
        r.onresult = e => { got = e.results[0][0].transcript; };
        r.onerror = e => rej(new Error(e.error === 'not-allowed' ? '마이크 허용이 꺼져 있어요. 사파리 설정에서 마이크를 허용해주세요.' : '말을 못 들었어요. 다시 눌러주세요.'));
        r.onend = () => got ? res(got) : rej(new Error('말을 못 들었어요. 다시 눌러주세요.'));
        r.start();
      } catch (_) { rej(new Error('말하기를 시작하지 못했어요. 다시 눌러주세요.')); }
    });
  }
  const words = s => String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
  const match = (said, want) => { const w = words(want), s = words(said); if (!w.length) return 0; let hit = 0; const pool = s.slice(); w.forEach(x => { const i = pool.indexOf(x); if (i >= 0) { hit++; pool.splice(i, 1); } }); return Math.round(hit / w.length * 100); };
  /* 내가 추천해서 쓴 문장은 다시 지적하지 않음 */
  const nw = t => ' ' + words(String(t).replace(/[\u2018\u2019]/g, "'")).join(' ') + ' ';
  const okAdd = t => { const n = nw(t); if (n.trim()) DB.okd = [n, ...(DB.okd || []).filter(x => x !== n)].slice(0, 400); };
  const okHas = t => { const n = nw(t); return n.trim().includes(' ') ? (DB.okd || []).some(x => x.includes(n)) : (DB.okd || []).includes(n); };
  const settle = a => { a.s.forEach(x => { if (x && x.ok === false && (!x.n || nw(x.n) === nw(x.t) || okHas(x.t))) { x.ok = true; x.n = ''; x.why = ''; } }); return a; };
  const isEn = t => { const l = (String(t).match(/[A-Za-z]/g) || []).length, k = (String(t).match(/[가-힣]/g) || []).length; return l >= 4 && l > k; };
  /* 나레이션은 글 안에 이미 별표가 있어서, 한 겹만 남김 */
  const narrText = t => '*' + String(t).replace(/\*/g, '').trim() + '*';
  const spoken = t => String(t).replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim();

  /* ---------- 상태 ---------- */
  const S = { open: false, tab: 'chat', room: '', busy: '', msg: '', err: false, char: null, sel: -1, word: -1, win: '', check: null, sug: null, rv: null, draft: '', lastMine: null, shadow: '', set: false,
    dr: { filter: '전체', ko: false, open: '', show: false, tones: false, note: '' }, td: { id: '' }, force: false, pg: { note: '' } };
  /* 설명은 최근 8개를 이 기기에 남겨서, 새로고침해도 같은 대사를 AI에게 다시 묻지 않음 */
  const cache = { m: raw('enghp:last', []), find(k, t) { const x = (Array.isArray(this.m) ? this.m : []).find(x => x && x.k === k && x.t === t); return x && x.a; },
    put(k, t, a) { this.m = [{ k, t, a }, ...(Array.isArray(this.m) ? this.m : []).filter(x => x && x.k !== k)].slice(0, 8); try { localStorage.setItem('enghp:last', JSON.stringify(this.m)); } catch (_) {} }, };
  const say = (m, err) => { S.msg = m || ''; S.err = !!err; draw(); };
  const on = () => !!DB.rooms[S.room];

  /* 제타는 대화를 새로 시작하면 방 번호가 바뀜 → 켜짐은 플롯(캐릭터) 기준으로도 기억 */
  const showIfOn = () => { if (on() && DB.win && !S.open) { S.open = true; draw(); refresh(false); } };
  async function enterRoom(room) {
    Object.assign(S, { room, plot: '', touched: false, char: null, sel: -1, word: -1, win: '', lastMine: null, msg: '' });
    if (!room) return;
    showIfOn();
    for (let i = 0; i < 4 && S.room === room; i++) {
      let id = ''; try { const j = await zeta('/v1/rooms/' + room); id = (j.plot && j.plot.id) || ''; } catch (_) {}
      if (S.room !== room) return;
      if (id) {
        S.plot = id; const had = !!DB.plots[id];
        if (on()) DB.plots[id] = true; else if (S.touched) delete DB.plots[id]; else if (had) DB.rooms[room] = true;
        saveLocal(); if (!S.touched) showIfOn(); draw(); return;
      }
      await new Promise(f => setTimeout(f, 2500));
    }
  }
  async function refresh(manual) {
    const room = roomNow(); if (!room) return;
    if (S.room !== room) enterRoom(room);
    if (!on() && !manual) return;
    try {
      const msgs = await readRoom(room);
      const lastChar = [...msgs].reverse().find(m => !m.mine);
      const mine = msgs.filter(m => m.mine);
      const seen = DB.seen[room] || 0;
      let changed = false;
      if (!seen) { DB.seen[room] = mine.length ? mine[mine.length - 1].t : Date.now() - 1; changed = true; }
      else mine.filter(m => m.t > seen).forEach(m => {
        const text = spoken(m.parts.filter(p => !p.narr).map(p => p.text).join(' ')); DB.seen[room] = m.t; changed = true;
        if (!isEn(text)) return;
        const solo = !DB.helped.some(x => x && text.toLowerCase().includes(x.toLowerCase()));
        DB.sent.push({ d: ymd(m.t), solo, t: m.t }); if (DB.sent.length > 3000) DB.sent.splice(0, DB.sent.length - 3000);
        stamp();
        const low = ' ' + words(text).join(' ') + ' ';
        DB.cards.forEach(c => { if (c.key && low.includes(' ' + words(c.key).join(' ') + ' ')) c.used = (c.used || 0) + 1; });
        usedInChat(text);
        S.lastMine = { text, solo, t: m.t, saved: false };
      });
      if (changed) save();
      const lastText = lastChar ? lastChar.parts.map(p => (p.narr ? narrText(p.text) : p.text)).join('\n') : '';
      if (lastChar && (!S.char || S.char.id !== lastChar.id || S.char.text !== lastText)) {
        S.char = { id: lastChar.id, name: lastChar.name, text: lastText, a: null };
        S.sel = -1; S.word = -1; if (S.win === 'card') S.win = '';
        analyze();
      }
      if (manual) say('');
      else draw();
    } catch (e) { if (manual) say(e.message, true); }
  }
  /* 큰 모델은 한 번. 가벼운 모델은 볼 때마다 조금씩 달라서 두 번 물어보고 둘 다 지적한 문장만 표시 */
  async function judge(text) {
    const rs = await Promise.allSettled(!twice() ? [ask(P_ANALYZE(), text, 8000)] : [ask(P_ANALYZE(), text, 6000), ask(P_ANALYZE(), text, 6000)]);
    const good = rs.filter(x => x.status === 'fulfilled' && Array.isArray(x.value.s) && x.value.s.length).map(x => x.value);
    if (!good.length) { const bad = rs.find(x => x.status === 'rejected'); if (bad) throw bad.reason; return { s: [], w: [] }; }
    good.forEach(a => { a.w = Array.isArray(a.w) ? a.w : []; a.s = a.s.filter(x => x && x.t); a.s.forEach(x => { const bad = x.g != null ? +x.g < 3 : x.ok === false; x.sure = +x.g === 1; x.ok = !(bad && x.n); if (x.ok) { x.n = ''; x.why = ''; } delete x.c; }); });
    const [a, b] = good;
    if (b) a.s = a.s.map(x => { const y = b.s.find(z => nw(z.t) === nw(x.t)); if (!y || x.ok === y.ok) return x; const f = x.ok ? y : x; return f.sure ? f : { ...x, ok: true, n: '', why: '' }; });
    return a;
  }
  async function analyze() {
    const c = S.char; if (!c) return;
    const k = c.id + DB.mode + aiId() + model() + '5';
    { const a = cache.find(k, c.text); if (a) { c.a = settle(a); return draw(); } }
    if (!isEn(spoken(c.text))) { c.a = { s: [], w: [] }; return draw(); }
    if (!ready()) return draw();
    S.busy = 'analyze'; draw();
    try { const a = await judge(c.text); settle(a); collect(a, c.name); cache.put(k, c.text, a); if (S.char === c) c.a = a; S.busy = ''; draw(); }
    catch (e) { S.busy = ''; say(e.message, true); }
  }
  async function addCard(en, ko, from, ctx) {
    if (DB.cards.some(c => c.en === en)) return say('이미 서랍에 있어요.');
    const card = { id: uid(), en, ko: ko || '', date: ymd(), tag: '일상', point: '', key: '', used: 0, wh: false, t: [], char: from || '', ctx: ctx || '', room: S.room };
    DB.cards.unshift(card); stamp(); save(); say('어록 서랍에 담았어요. (' + DB.cards.length + '장)');
    try { const j = await ask(P_CARD, en, 3000, true); Object.assign(card, { ko: card.ko || j.ko || '', point: j.point || '', key: j.key || '', tag: ['설렘', '다정', '티격태격', '일상'].includes(j.tag) ? j.tag : '일상', wh: !!j.wh, t: Array.isArray(j.t) ? j.t.slice(0, 3) : [] }); save(); if (S.open) draw(); } catch (_) {}
  }
  const helped = t => { DB.helped.unshift(t); DB.helped = DB.helped.slice(0, 40); save(); };

  /* ---------- 숫자 계산 ---------- */
  const LVN = [0, 3, 8, 15, 25, 40, 60, 90];
  const lvAt = i => i < LVN.length ? LVN[i] : 90 + (i - LVN.length + 1) * 40; /* 레벨 i가 시작되는 혼자 쓴 문장 수 */
  function stats() {
    const solo = DB.sent.filter(x => x.solo).length;
    let lv = 0; while (solo >= lvAt(lv + 1)) lv++;
    const from = lvAt(lv), to = lvAt(lv + 1), pct = Math.min(99, Math.floor((solo - from) / (to - from) * 100));
    const mon = ymd().slice(0, 7), days = Object.keys(DB.days).filter(d => d.startsWith(mon)).length;
    const wk = n => { const out = []; for (let i = 0; i < 7; i++) out.push(ymd(Date.now() - (n * 7 + i) * 864e5)); return out; };
    const ratio = [3, 2, 1, 0].map(n => { const ds = wk(n), a = DB.sent.filter(x => ds.includes(x.d)); return { label: n ? n + '주 전' : '이번 주', n: a.length, pct: a.length ? Math.round(a.filter(x => x.solo).length / a.length * 100) : 0 }; });
    const w0 = wk(0), w1 = wk(1), tags = {};
    DB.mistakes.forEach(m => { if (!m.tag) return; const t = tags[m.tag] = tags[m.tag] || { tag: m.tag, now: 0, prev: 0 }; if (w0.includes(m.d)) t.now++; else if (w1.includes(m.d)) t.prev++; });
    const mist = Object.values(tags).filter(t => t.now + t.prev).sort((a, b) => (b.now + b.prev) - (a.now + a.prev)).slice(0, 3);
    const used = DB.cards.filter(c => c.used).length;
    const tagN = t => DB.cards.filter(c => c.tag === t).length, whN = DB.cards.filter(c => c.wh).length, cN = DB.cards.length;
    let run = 0, bestRun = 0; Object.keys(DB.days).sort().forEach((d, i, a) => { run = i && new Date(d) - new Date(a[i - 1]) === 864e5 ? run + 1 : 1; bestRun = Math.max(bestRun, run); });
    const tamed = Object.values(tags).some(t => t.prev >= 2 && t.now === 0);
    const Y = '#FFE14D', P = '#FFB3C6', G = '#B8F0D0', B = '#C9D4FF', O = '#FFC9A8';
    const stickers = [
      { name: '첫 문장', got: DB.sent.length >= 1, how: '영어로 첫 문장을 보내면 받아요.', color: Y },
      { name: '혼자서 10문장', got: solo >= 10, how: '도움 없이 10문장을 보내면 받아요. 지금 ' + solo + '문장.', color: G },
      { name: '혼자서 50문장', got: solo >= 50, how: '도움 없이 50문장을 보내면 받아요. 지금 ' + solo + '문장.', color: G },
      { name: '입이 트였다', got: (DB.mic || 0) >= 10, how: '"말하기"로 10번 입력하면 받아요. 지금 ' + (DB.mic || 0) + '번.', color: O },
      { name: '복붙 아님', got: (DB.perfect || 0) >= 1, how: '따라 말하기에서 100%가 한 번 나오면 받아요.', color: O },
      { name: '서랍 10장', got: cN >= 10, how: '대사 10장을 모으면 받아요. 지금 ' + cN + '장.', color: P },
      { name: '서랍 50장', got: cN >= 50, how: '대사 50장을 모으면 받아요. 지금 ' + cN + '장.', color: P },
      { name: '서랍 100장', got: cN >= 100, how: '대사 100장을 모으면 받아요. 지금 ' + cN + '장.', color: P },
      { name: '설렘 수집가', got: tagN('설렘') >= 10, how: '설렘 대사 10장을 모으면 받아요. 지금 ' + tagN('설렘') + '장.', color: P },
      { name: '티격태격 수집가', got: tagN('티격태격') >= 10, how: '티격태격 대사 10장을 모으면 받아요. 지금 ' + tagN('티격태격') + '장.', color: B },
      { name: '실생활 표현', got: whN >= 10, how: '실생활 표시가 붙은 대사 10장을 모으면 받아요. 지금 ' + whN + '장.', color: B },
      { name: '내 명대사 5개', got: DB.mine.length >= 5, how: '내 명대사를 5개 담으면 받아요. 지금 ' + DB.mine.length + '개.', color: Y },
      { name: '써먹음 1개', got: used >= 1, how: '주운 표현을 대화에서 처음 쓰면 받아요.', color: O },
      { name: '써먹음 10개', got: used >= 10, how: '주운 표현 10개를 대화에서 쓰면 받아요. 지금 ' + used + '개.', color: O },
      { name: '써먹음 30개', got: used >= 30, how: '주운 표현 30개를 대화에서 쓰면 받아요. 지금 ' + used + '개.', color: O },
      { name: '3일 연속', got: bestRun >= 3, how: '3일 연달아 대화하면 받아요. 최고 ' + bestRun + '일.', color: Y },
      { name: '7일 연속', got: bestRun >= 7, how: '7일 연달아 대화하면 받아요. 최고 ' + bestRun + '일.', color: Y },
      { name: '도장 20개', got: days >= 20, how: '한 달에 20일 대화하면 받아요. 이번 달 ' + days + '일.', color: Y },
      { name: '5연속 통과', got: DB.best >= 5, how: '"봐줘"에서 고칠 곳 없는 문장이 5번 연달아 나오면 받아요. 최고 ' + DB.best + '번.', color: G },
      { name: '10연속 통과', got: DB.best >= 10, how: '"봐줘"에서 고칠 곳 없는 문장이 10번 연달아 나오면 받아요. 최고 ' + DB.best + '번.', color: G },
      { name: '교정 선생님', got: (DB.fixed || 0) >= 10, how: '"대사 고치기"를 10번 누르면 받아요. 지금 ' + (DB.fixed || 0) + '번.', color: B },
      { name: '버릇 하나 잡음', got: tamed, how: '지난주에 2번 넘게 틀린 실수가 이번 주에 0번이면 받아요.', color: G },
    ];
    /* 한 번 받은 스티커는 계속 남김 */
    DB.got = DB.got || {}; let fresh = false;
    stickers.forEach(k => { if (k.got && !DB.got[k.name]) { DB.got[k.name] = 1; fresh = true; } k.got = !!DB.got[k.name]; });
    if (fresh) save();
    return { solo, lv, pct, to, days, ratio, mist, used, stickers };
  }

  /* ---------- 화면 ---------- */
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const btn = (a, label, extra, style) => `<button class="eh-bv eh-btn" data-a="${a}" ${extra || ''} style="${style || ''}">${label}</button>`;
  const win = (title, body, right) => `<div class="eh-bv eh-win"><div class="eh-tb"><div>${title}</div>${right == null ? '<button class="eh-bv eh-x" data-a="closeWin" aria-label="닫기">x</button>' : right}</div><div class="eh-in">${body}</div></div>`;
  const CSS = `
#engh,#engh *{scrollbar-width:thin;scrollbar-color:#808080 #DDF1EE;box-sizing:border-box;font-family:'Pretendard',-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;letter-spacing:0}
#engh{position:fixed;z-index:2147483000;right:10px;bottom:150px;color:#111;-webkit-text-fill-color:currentcolor;color-scheme:light;text-align:left;text-shadow:none;font-style:normal;font-weight:400;font-size:calc(13px*var(--ehf,1));line-height:1.45}
#engh button{cursor:pointer;color:#111;font-size:calc(14px*var(--ehf,1));margin:0}
#engh .eh-bv{background:#C0C0C0;border:2px solid;border-color:#FFF #404040 #404040 #FFF;border-radius:0}
#engh .eh-sk{background:#FFF;border:2px solid;border-color:#404040 #FFF #FFF #404040}
#engh .eh-fab{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;width:32px;height:32px;padding:0;display:flex;align-items:center;justify-content:center}
#engh .eh-fab svg{display:block}
#engh .eh-panel{position:fixed;right:10px;bottom:10px;width:390px;max-width:calc(100vw - 12px);max-height:min(86vh,760px);display:flex;flex-direction:column;padding:2px;background:#C0C0C0}
#engh .eh-tb{background:#000080;color:#FFF;font-size:calc(13px*var(--ehf,1));font-weight:700;padding:3px 6px;display:flex;justify-content:space-between;align-items:center;gap:6px}
#engh .eh-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:6px;display:flex;flex-direction:column;gap:6px;background:#DDF1EE}
#engh .eh-panel>.eh-tb{cursor:move;touch-action:none;user-select:none;-webkit-user-select:none}
#engh .eh-grip{position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;touch-action:none;background:linear-gradient(135deg,transparent 0 50%,#404040 50% 58%,transparent 58% 68%,#404040 68% 76%,transparent 76% 86%,#404040 86% 94%,transparent 94%)}
#engh .eh-lines{overflow-y:auto;flex:none}
#engh .eh-bar{height:16px;margin-top:-6px;flex:none;cursor:ns-resize;touch-action:none;user-select:none;-webkit-user-select:none;display:flex;align-items:center;justify-content:center}
#engh .eh-bar::before{content:'';width:44px;height:6px;border-top:2px solid #808080;border-bottom:2px solid #808080}
#engh .eh-btn{min-height:40px;padding:0 10px;font-weight:700;white-space:nowrap}
#engh .eh-x{width:auto;min-width:28px;height:auto;min-height:22px;white-space:nowrap;padding:0 6px;font-size:calc(12px*var(--ehf,1));font-weight:800;border-width:1px}
#engh .eh-win{padding:2px;display:flex;flex-direction:column}
#engh .eh-in{padding:6px;display:flex;flex-direction:column;gap:6px}
#engh .eh-row{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
#engh .eh-tabs{display:flex;gap:2px;padding:4px 4px 0}
#engh .eh-tabs button{flex:1;padding:0 2px;font-size:calc(13px*var(--ehf,1))}
#engh .eh-card{padding:6px 8px;display:flex;flex-direction:column;gap:2px;text-align:left;width:100%}
#engh .eh-en{font-weight:800;font-size:calc(15px*var(--ehf,1));line-height:1.4}
#engh .eh-ko{font-weight:700;font-size:calc(13px*var(--ehf,1));color:#000080}
#engh .eh-sm{font-size:calc(12px*var(--ehf,1))}
#engh .eh-line{display:block;width:100%;text-align:left;background:transparent;border:0;padding:6px 4px;font-weight:800;font-size:calc(15px*var(--ehf,1));line-height:1.45;min-height:40px}
#engh .eh-bad{text-decoration:underline wavy #D40000;text-underline-offset:4px}
#engh .eh-on{background:#FFFFE1}
#engh .eh-msg{font-size:calc(12px*var(--ehf,1));font-weight:700;color:#0B5D1E}
#engh .eh-err{color:#A30000}
#engh input,#engh textarea{font-size:calc(14px*var(--ehf,1));padding:6px;width:100%;border-radius:0}
#engh .eh-wd{display:flex;flex-wrap:wrap;gap:8px 6px;margin-top:10px;align-items:center}
#engh .eh-wg{display:flex;align-items:center;gap:2px;font-size:calc(15px*var(--ehf,1));max-width:100%}
#engh .eh-w{position:relative;display:flex;gap:2px;min-width:40px;min-height:calc(34px*var(--ehf,1));align-items:center;justify-content:center;padding:0 10px;border:1.5px solid #B4BCC8;border-radius:11px;background:#F5F7FA;font-weight:600}
#engh .eh-w:focus-within{border-color:#000080;background:#FFFFE1}
#engh .eh-w.eh-wok{border-color:#0B5D1E;background:#E9F6EC;color:#0B5D1E}
#engh .eh-w.eh-wbad{border-color:#D00000;background:#FFF1F1}
#engh .eh-ws{display:flex;gap:2px}
#engh .eh-l{min-width:calc(9px*var(--ehf,1));height:calc(22px*var(--ehf,1));line-height:calc(20px*var(--ehf,1));text-align:center;border-bottom:1.5px solid #8A93A0}
#engh .eh-ln{border-color:#111}
#engh .eh-lb{color:#D00000;border-color:#D00000}
#engh .eh-lp{line-height:calc(20px*var(--ehf,1))}
#engh input.eh-wi{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;border:0;padding:0;cursor:text}
#engh textarea.eh-wt{font-size:max(16px,calc(15px*var(--ehf,1)))}
#engh .eh-dd{display:flex;align-items:center;gap:6px;width:100%;min-height:40px;padding:0 2px 0 9px;text-align:left;font-weight:700}
#engh .eh-da{flex:none;width:30px;height:32px;display:flex;align-items:center;justify-content:center;font-size:10px}
#engh .eh-dl{background:#FFF;border:1px solid #111;border-top:0;max-height:300px;overflow-y:auto}
#engh .eh-dl button{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:40px;padding:5px 10px;background:#FFF;border:0;text-align:left;overflow-wrap:anywhere}
#engh .eh-dl button:hover,#engh .eh-dl button:focus-visible,#engh .eh-dl [aria-selected=true]{background:#000080;color:#FFF;outline:0}
#engh .eh-grid{display:grid;gap:4px}
#engh .eh-num{padding:6px;text-align:center}
#engh .eh-num b{display:block;font-size:calc(20px*var(--ehf,1))}
@media (max-width:480px){#engh .eh-panel{right:0;bottom:0;width:100vw;max-width:100vw;max-height:82vh}}
`;
  let root, host;
  function mount() {
    if (root && root.isConnected) return;
    /* 채팅 테마가 색·글씨·스크롤 막대를 덧칠하지 못하게 섀도 DOM 안에 그림 */
    if (host) host.remove();
    host = D.createElement('div'); host.id = 'engh-host'; host.style.cssText = 'display:contents';
    root = D.createElement('div'); root.id = 'engh'; host.attachShadow({ mode: 'open' }).appendChild(root);
    ['keydown', 'keypress', 'keyup'].forEach(t => root.addEventListener(t, e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.stopPropagation(); }));
    const st = D.createElement('style'); st.textContent = CSS; root.appendChild(st);
    try { const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css'; root.appendChild(l); } catch (_) {}
    const wrap = D.createElement('div'); wrap.className = 'eh-wrap'; root.appendChild(wrap);
    root.addEventListener('click', e => { if (Date.now() - noClick < 350) { noClick = 0; e.preventDefault(); return; } const b = e.target.closest('[data-a]'); if (!b || !root.contains(b)) return; const f = ACT[b.dataset.a]; if (f) { e.preventDefault(); S.force = true; try { Promise.resolve(f(b.dataset)).catch(er => say(er.message, true)); } catch (er) { say(er.message, true); } } });
    root.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.f; if (k === 'key' || k === 'url' || k === 'md') { if (S.ml) delete S.ml[aiId()]; S.char = null; } if (k === 'imp') importData(e.target.value); });
    root.addEventListener('pointerdown', grabStart);
    root.addEventListener('input', e => {
      const f = e.target.dataset && e.target.dataset.f, v = e.target.value.trim();
      if (f === 'key') { DB.keys = Object.assign({}, DB.keys, { [aiId()]: v }); saveLocal(); } else if (f === 'url') { DB.url = v; saveLocal(); } else if (f === 'md') { DB.md = Object.assign({}, DB.md, { [aiId()]: v }); saveLocal(); }
      if (/\beh-ds\b/.test(e.target.className)) { const q = v.toLowerCase(); e.target.parentNode.querySelectorAll('[data-a=md]').forEach(b => { b.style.display = !q || (b.textContent + b.dataset.m).toLowerCase().includes(q) ? '' : 'none'; }); } if (/\beh-w[it]\b/.test(e.target.className)) onBox(e); });
    root.addEventListener('compositionend', e => { if (/\beh-wi\b/.test(e.target.className)) onBox(e); });
    root.addEventListener('focusin', e => { if (e.target.classList.contains('eh-wi')) { S.td.cur = +e.target.dataset.i; setTimeout(fitKb, 60); } });
    root.addEventListener('focusout', () => setTimeout(fitKb, 120));
    root.addEventListener('keydown', e => {
      const c = e.target.classList; if (e.isComposing) return;
      if (c.contains('eh-wt') && e.key === 'Enter') { e.preventDefault(); checkWhole(); }
      if (c.contains('eh-wi')) { const i = +e.target.dataset.i; if (e.key === 'Enter') { e.preventDefault(); nextBox(i); } else if (e.key === 'Backspace' && !e.target.value && i > 0) { e.preventDefault(); focusBox(i - 1); } }
    });
    root.addEventListener('dblclick', e => { if (e.target.closest('.eh-bar')) { DB.lh = 0; saveLocal(); draw(); return; } if (e.target.closest('.eh-panel>.eh-tb') && !e.target.closest('button') && DB.ui) { DB.ui = null; save(); draw(); } });
    if (!mount.once) { mount.once = true; addEventListener('pointermove', grabMove, { passive: false }); addEventListener('pointerup', grabEnd); addEventListener('pointercancel', grabEnd); addEventListener('resize', () => { if (S.open ? DB.ui : DB.fab) draw(); }); if (window.visualViewport) { visualViewport.addEventListener('resize', () => fitKb()); visualViewport.addEventListener('scroll', () => { if (kbOn) fitKb(); }); } }
    (D.body || D.documentElement).appendChild(host);
  }
  const TABS = [['chat', '대화'], ['today', '오늘'], ['drawer', '서랍'], ['mine', '내 명대사'], ['prog', '진행']];
  /* 창 위치·크기 (이 기기에만 기억) */
  function geoFit(g) {
    const W = innerWidth, H = innerHeight;
    const w = Math.max(260, Math.min(g.w || 390, W)), hh = g.h ? Math.max(220, Math.min(g.h, H)) : 0;
    const x = Math.max(0, Math.min(g.x, W - w)), y = Math.max(0, Math.min(g.y, H - (hh || 120)));
    return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(hh) };
  }
  function geoCss() {
    if (!DB.ui) return '';
    const g = geoFit(DB.ui);
    return `left:${g.x}px;top:${g.y}px;right:auto;bottom:auto;width:${g.w}px;max-width:100vw;` + (g.h ? `height:${g.h}px;max-height:none` : `max-height:${Math.max(220, innerHeight - g.y)}px`);
  }
  /* 고양이 버튼 위치 */
  const fabFit = f => ({ x: Math.round(Math.max(0, Math.min(f.x, innerWidth - 32))), y: Math.round(Math.max(0, Math.min(f.y, innerHeight - 32))) });
  function fabCss() { if (!DB.fab) return ''; const f = fabFit(DB.fab); return `position:fixed;left:${f.x}px;top:${f.y}px`; }
  const FS = [0.85, 1, 1.15, 1.3, 1.5, 1.75];
  let grab = null, noClick = 0;
  function grabStart(e) {
    if (e.button) return;
    const fb = e.target.closest('.eh-fab');
    if (fb) { const r = fb.getBoundingClientRect(); grab = { how: 'fab', px: e.clientX, py: e.clientY, x: r.left, y: r.top, moved: false }; return; }
    if (e.target.closest('.eh-bar')) { const l = root.querySelector('.eh-lines'); if (l) { grab = { how: 'lines', px: e.clientX, py: e.clientY, h: l.offsetHeight, moved: false }; e.preventDefault(); } return; }
    const tb = e.target.closest('.eh-panel>.eh-tb'), gr = e.target.closest('.eh-grip');
    if ((!tb && !gr) || e.target.closest('button')) return;
    const p = root.querySelector('.eh-panel'); if (!p) return;
    const r = p.getBoundingClientRect();
    grab = { how: gr ? 'size' : 'move', px: e.clientX, py: e.clientY, x: r.left, y: r.top, w: r.width, h: r.height, hadH: !!(DB.ui && DB.ui.h), moved: false };
    e.preventDefault();
  }
  function grabMove(e) {
    if (!grab) return;
    const dx = e.clientX - grab.px, dy = e.clientY - grab.py;
    if (!grab.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    grab.moved = true;
    if (grab.how === 'fab') { DB.fab = fabFit({ x: grab.x + dx, y: grab.y + dy }); const b = root && root.querySelector('.eh-fab'); if (b) b.style.cssText = fabCss(); e.preventDefault(); return; }
    if (grab.how === 'lines') { const l = root && root.querySelector('.eh-lines'); if (l) { const full = l.scrollHeight + 4, v = Math.round(Math.max(90, grab.h + dy)); DB.lh = v >= full ? 0 : v; l.style.maxHeight = DB.lh ? DB.lh + 'px' : ''; } e.preventDefault(); return; }
    DB.ui = geoFit(grab.how === 'move' ? { x: grab.x + dx, y: grab.y + dy, w: grab.w, h: grab.hadH ? grab.h : 0 } : { x: grab.x, y: grab.y, w: grab.w + dx, h: grab.h + dy });
    const p = root && root.querySelector('.eh-panel'); if (p) p.style.cssText = geoCss();
    e.preventDefault();
  }
  function grabEnd() { if (!grab) return; const m = grab.moved; if (m && grab.how === 'fab') noClick = Date.now(); grab = null; if (m) saveLocal(); }
  function draw() {
    const view = S.open + S.tab + S.set + S.td.id; if (!S.force && typing() && view === draw.view) return; S.force = false; draw.view = view;
    if (!roomNow()) { if (host) host.remove(); return; }
    mount();
    const wrap = root.querySelector('.eh-wrap');
    root.style.setProperty('--ehf', DB.fs || 1);
    if (!S.open) { wrap.innerHTML = `<button class="eh-bv eh-fab" data-a="open" style="${fabCss()}" aria-label="영어 도우미 열기" title="영어 도우미"><svg viewBox="0 0 48 48" width="26" height="26" aria-hidden="true"><path d="M8 22l1-13 10 7a16 16 0 0 1 10 0l10-7 1 13a16 15 0 1 1-32 0z" fill="#fff" stroke="#111" stroke-width="2.4" stroke-linejoin="round"/><circle cx="17.5" cy="27" r="2.2" fill="#111"/><circle cx="30.5" cy="27" r="2.2" fill="#111"/><path d="M22 32l2 2 2-2" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12.5" cy="32" r="2.8" fill="#FFB3C6"/><circle cx="35.5" cy="32" r="2.8" fill="#FFB3C6"/></svg></button>`; return; }
    const keep = wrap.querySelector('.eh-body'), top = keep ? keep.scrollTop : 0, kl = wrap.querySelector('.eh-lines'), lt = kl ? kl.scrollTop : 0, who = S.char ? S.char.id + S.char.text : '';
    const body = S.set ? vSet() : ({ chat: vChat, drawer: vDrawer, today: vToday, mine: vMine, prog: vProg })[S.tab]();
    wrap.innerHTML = `<div class="eh-bv eh-panel" style="${geoCss()}"><div class="eh-tb" title="잡고 끌면 옮겨져요. 두 번 누르면 제자리로."><div>영어 도우미 · ${DB.mode === 'us' ? '미국식' : '영국식'}</div><div style="display:flex;gap:2px;flex:none"><button class="eh-bv eh-x" data-a="font" data-d="-1" aria-label="글씨 작게" title="글씨 작게">가-</button><button class="eh-bv eh-x" data-a="font" data-d="1" aria-label="글씨 크게" title="글씨 크게">가+</button><button class="eh-bv eh-x" data-a="toggleSet" aria-label="설정">설정</button><button class="eh-bv eh-x" data-a="close" aria-label="닫기">x</button></div></div>
<div class="eh-tabs">${TABS.map(t => `<button class="eh-bv eh-btn" data-a="tab" data-t="${t[0]}" style="background:${!S.set && S.tab === t[0] ? '#FFF' : '#C0C0C0'}">${t[1]}</button>`).join('')}</div>
<div class="eh-body">${body}${S.msg ? `<div class="eh-msg ${S.err ? 'eh-err' : ''}" role="status">${h(S.msg)}</div>` : ''}</div><div class="eh-grip" aria-hidden="true"></div></div>`;
    const nb = wrap.querySelector('.eh-body'); if (nb) nb.scrollTop = top;
    const nl = wrap.querySelector('.eh-lines'); if (nl && who === draw.who) nl.scrollTop = lt; draw.who = who;
  }
  /* 설명 창이 아래로 가려질 때만, 누른 문장이 안 사라지는 만큼 내림 */
  function reveal(a, i) {
    if (!S.win || !root) return;
    const b = root.querySelector('.eh-body'), w = b && b.querySelector('.eh-win'), t = b && b.querySelector(`[data-a="${a}"][data-i="${i}"]`); if (!w || !t) return;
    const B = b.getBoundingClientRect(), need = w.getBoundingClientRect().bottom - B.bottom + 6, room = t.getBoundingClientRect().top - B.top - 4;
    if (need > 0 && room > 0) b.scrollTop += Math.min(need, room);
  }
  const drop = (id, label, value, note, open, list) => `<div><div class="eh-sm" style="font-weight:700;margin-bottom:3px">${label}</div><button class="eh-sk eh-dd" data-a="dd" data-w="${id}" aria-haspopup="listbox" aria-expanded="${open}"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${h(value)}</span><span class="eh-sm" style="margin-left:auto;font-weight:400;flex:none">${h(note || '')}</span><span class="eh-bv eh-da" aria-hidden="true">${open ? '▲' : '▼'}</span></button>${open ? `<div class="eh-dl" role="listbox" aria-label="${label}">${list}</div>` : ''}</div>`;
  function vSet() {
    const A = AI(), id = aiId(), cur = model(), L = models(), me = L.find(x => x.i === cur), typed = S.mdt || id === 'custom';
    const ais = Object.keys(AIS).map(k => `<button role="option" data-a="ai" data-k="${k}" aria-selected="${k === id}"><span>${AIS[k].n}</span><span class="eh-sm">${(DB.keys || {})[k] ? '키 있음' : ''}</span></button>`).join('');
    const mds = (L.length > 12 ? '<input class="eh-sk eh-ds" placeholder="모델 이름 찾기" aria-label="모델 이름 찾기" autocomplete="off">' : '') + L.map(x => `<button role="option" data-a="md" data-m="${h(x.i)}" aria-selected="${x.i === cur}"><span style="min-width:0">${h(x.n)}${x.tag ? `<br><span class="eh-sm">${h(x.tag)}</span>` : ''}</span><span class="eh-sm" style="flex:none">${won(x)}</span></button>`).join('') + '<button data-a="mdType"><span>목록에 없어요. 이름 직접 쓰기</span></button>';
    return win('설정', `${drop('ai', 'AI', A.n, '', S.dd === 'ai', ais)}
${id === 'custom' ? `<div><label class="eh-sm" for="eh-url" style="font-weight:700">주소</label><input id="eh-url" class="eh-sk" data-f="url" placeholder="https://.../v1" autocomplete="off" value="${h(DB.url || '')}"></div>` : ''}
${typed ? `<div><label class="eh-sm" for="eh-md" style="font-weight:700">모델 이름</label><input id="eh-md" class="eh-sk" data-f="md" placeholder="회사 안내에 적힌 모델 이름" autocomplete="off" value="${h(cur)}">${id === 'custom' ? '' : `<div class="eh-row" style="margin-top:4px">${btn('mdType', '목록에서 고르기')}</div>`}</div>` : drop('md', '모델', (me && me.n) || cur, won(me), S.dd === 'md', mds) + `<div class="eh-sm">금액은 대사 한 번 읽을 때 어림값이에요.${id === 'vertex' ? ' 버텍스는 구글 클라우드 요금을 따라요.' : ''}</div>`}
<div><label class="eh-sm" for="eh-key" style="font-weight:700">${id === 'custom' ? 'API 키' : A.n + ' API 키'}</label><input id="eh-key" class="eh-sk" type="password" data-f="key" autocomplete="off" placeholder="${h(A.ph)}" value="${h(ckey())}"><div class="eh-row" style="margin-top:4px">${btn('testAi', S.busy === 'test' ? '확인하는 중...' : '연결 확인')}</div></div>
<div class="eh-sk eh-card eh-sm"><b>키 만드는 법</b>${A.how.map(x => `<div>· ${x}</div>`).join('')}${A.url ? `<div><a href="${A.url}" target="_blank" rel="noopener" style="color:#000080;font-weight:700">${id === 'vertex' ? '안내 보기' : A.n + ' 키 만들러 가기'}</a></div>` : ''}</div>
<div class="eh-sm">키는 이 브라우저에만 저장되고 고른 회사로만 보내요. 제타에 같이 깐 다른 스크립트가 읽을 수도 있으니, <b>사용 한도를 걸어 둔 키</b>를 쓰세요. 남에게 보여주지 마세요.</div>
<div class="eh-sm" style="font-weight:700">배우고 싶은 영어</div><div class="eh-row" style="justify-content:flex-start">${btn('mode', '영국식', 'data-m="uk"', 'background:' + (DB.mode === 'uk' ? '#FFF' : '#C0C0C0'))}${btn('mode', '미국식', 'data-m="us"', 'background:' + (DB.mode === 'us' ? '#FFF' : '#C0C0C0'))}</div>
<div class="eh-sm" style="font-weight:700">하루에 외울 새 문장</div><div class="eh-row" style="justify-content:flex-start">${[3, 5, 10].map(n => btn('daily', n + '개', `data-n="${n}"`, 'background:' + (perDay() === n ? '#FFF' : '#C0C0C0'))).join('')}</div>
<div class="eh-row">${btn('export', '기록 내보내기')}${btn('showImp', '기록 가져오기')}</div><div class="eh-sm">다른 기기로 옮길 때 써요. API 키는 같이 나가지 않아요.</div>
${S.imp ? '<label class="eh-sm" for="eh-imp">다른 기기에서 내보낸 글을 붙여넣으세요</label><textarea id="eh-imp" class="eh-sk" rows="3" data-f="imp"></textarea>' : ''}`, '<button class="eh-bv eh-x" data-a="toggleSet" aria-label="설정 닫기">x</button>');
  }
  function vChat() {
    let o = `<div class="eh-row" style="justify-content:space-between;align-items:center"><div class="eh-sm">서랍 ${DB.cards.length}장</div><div class="eh-row">${btn('roomOn', on() ? '이 방: 켜짐' : '이 방: 꺼짐', '', 'background:' + (on() ? '#FFFFE1' : '#C0C0C0'))}${btn('reload', '새로 읽기')}</div></div>`;
    if (!ready()) return `<div class="eh-sk eh-card" style="gap:8px;padding:12px"><div style="font-weight:800;font-size:calc(16px*var(--ehf,1))">제타로 영어 배우기</div><div>캐릭터가 한 영어 대사를 눌러 뜻을 보고, 내가 쓴 문장은 원어민처럼 고쳐 받고, 마음에 든 문장은 하루 몇 개씩 외워요.</div><div class="eh-sm">AI 회사에서 만든 <b>내 API 키</b>가 필요해요. 제미나이는 무료로 시작할 수 있어요.</div>${btn('toggleSet', 'AI 고르고 시작하기', '', 'color:#000080')}</div>`;
    if (!on()) return o + `<div class="eh-sk eh-card eh-sm">이 방에서 영어 도우미를 쓰려면 "이 방: 꺼짐"을 눌러 켜주세요. 켜둔 방에서만 대사를 읽어요.</div>`;
    const c = S.char;
    if (!c) o += `<div class="eh-sk eh-card eh-sm">아직 읽은 대사가 없어요. "새로 읽기"를 눌러주세요.</div>`;
    else if (!c.a) o += `<div class="eh-sk eh-card eh-sm">${S.busy === 'analyze' ? '대사를 읽는 중이에요...' : '대사를 아직 못 읽었어요. "새로 읽기"를 눌러주세요.'}</div>`;
    else if (!c.a.s.length) o += `<div class="eh-sk eh-card eh-sm">마지막 답변에 영어 대사가 없어요.</div>`;
    else {
      o += `<div class="eh-sk eh-lines" style="padding:4px 6px;${DB.lh ? `max-height:${DB.lh}px` : ''}"><div class="eh-sm" style="color:#4A4A4A">${h(c.name || '캐릭터')}의 마지막 말</div>${c.a.s.map((s, i) => `<button class="eh-line ${s.ok === false ? 'eh-bad' : ''} ${S.win === 'card' && S.sel === i ? 'eh-on' : ''}" data-a="pick" data-i="${i}">${h(s.t)}</button>`).join('')}
${c.a.w.length ? `<div class="eh-row" style="justify-content:flex-start">${c.a.w.map((w, i) => `<button class="eh-bv eh-btn" data-a="word" data-i="${i}" style="color:#000080">${h(w.w)}</button>`).join('')}</div>` : ''}</div>
<div class="eh-bar" title="잡고 끌면 문장 칸 길이가 바뀌어요. 두 번 누르면 전부 보여요."></div>
<div class="eh-sm" style="color:#A30000;font-weight:700">빨간 밑줄은 원어민이 잘 안 쓰는 문장이에요. 문장이나 단어를 눌러보세요.</div>`;
      const s = c.a.s[S.sel];
      if (S.win === 'card' && s) {
        const en = s.ok === false && s.n ? s.n : s.t;
        o += win(s.ok === false ? '원어민은 이렇게 말해요' : '자연스러운 문장이에요', `<div class="eh-sk eh-card"><div class="eh-en">${h(en)}</div><div class="eh-ko">${h(s.ko)}</div></div>${s.why ? `<div class="eh-sm">${h(s.why)}</div>` : ''}<div class="eh-row">${btn('speak', '듣기', `data-t="${h(en)}"`)}${btn('saveLine', '서랍에 담기')}${s.ok === false && s.n ? `<button class="eh-bv eh-btn" data-a="fixLine" ${S.busy === 'fix' ? 'disabled' : ''} style="color:#000080">${S.busy === 'fix' ? '고치는 중…' : '대사 고치기'}</button>` : ''}</div>`);
      }
      const w = c.a.w[S.word];
      if (S.win === 'word' && w) o += win(h(w.w), `<div class="eh-sm">${h(w.m)}</div><div class="eh-row">${btn('speak', '듣기', `data-t="${h(w.w)}"`)}${btn('saveWord', '서랍에 담기')}</div>`);
    }
    o += `<div class="eh-bv eh-win"><div class="eh-tb"><div>내 답장</div><div></div></div><div class="eh-in"><div class="eh-sm">제타 입력창에 쓴 글을 봐주거나, 답장 후보를 넣어줘요. 전송은 제타에서 직접 눌러요.</div><div class="eh-row">${btn('check', S.busy === 'check' ? '보는 중...' : '봐줘')}${btn('suggest', S.busy === 'suggest' ? '쓰는 중...' : '뭐라 하지?')}${btn('review', S.busy === 'review' ? '훑는 중...' : '지난 답장 봐줘')}${SR ? btn('talk', S.busy === 'talk' ? '듣는 중...' : '말하기') : ''}</div></div></div>`;
    const k = S.check;
    if (S.win === 'check' && k) {
      if (k.v === 'fine') o += win('맞는 문장이에요', `<div class="eh-msg">틀린 곳도 없고, 원어민도 이렇게 말해요. 그대로 보내세요.</div>`);
      else {
        const title = { wrong: '내 문장 고침', odd: '맞는 문장이에요', ko: '영어로는 이렇게 말해요' }[k.v] || '내 문장';
        o += win(title, `${k.v === 'odd' ? '<div class="eh-msg">틀린 곳은 없어요. 그대로 보내도 돼요.</div>' : ''}<div class="eh-sk eh-card">${k.v === 'odd' ? '<div class="eh-sm" style="color:#000080;font-weight:700">더 흔한 말</div>' : ''}<div class="eh-en">${h(k.fix)}</div><div class="eh-ko">${h(k.ko)}</div></div>${k.why ? `<div class="eh-sm">${h(k.why)}</div>` : ''}<div class="eh-row">${btn('useFix', '이걸로 바꾸기')}${btn('speak', '듣기', `data-t="${h(k.fix)}"`)}${btn('saveFix', '서랍에 담기')}</div>`);
      }
    }
    if (S.win === 'sug' && S.sug) o += win('뭐라고 답하지?', S.sug.map((r, i) => `<button class="eh-sk eh-card" data-a="useSug" data-i="${i}"><span class="eh-sm" style="color:#000080;font-weight:700">${h(r.k)}</span><span class="eh-en">${h(r.en)}</span><span class="eh-sm">${h(r.ko)}</span></button>`).join(''));
    if (S.win === 'review' && S.rv) {
      const V = { wrong: ['고칠 곳 있음', '#A30000'], odd: ['맞지만 어색함', '#8A5A00'], fine: ['자연스러움', '#0B5D1E'] };
      o += win('지난 답장 ' + S.rv.list.length + '개', (S.rv.sum ? `<div class="eh-sk eh-card eh-sm"><b>자주 보이는 버릇</b>${h(S.rv.sum)}</div>` : '') + S.rv.list.map((x, i) => `<div class="eh-sk eh-card"><div class="eh-sm" style="font-weight:800;color:${V[x.v][1]}">${V[x.v][0]}</div><div class="eh-sm" style="color:#4A4A4A">${h(x.src)}</div>${x.fix ? `<div class="eh-en">${h(x.fix)}</div>` : ''}${x.why ? `<div class="eh-sm">${h(x.why)}</div>` : ''}${x.fix ? `<div class="eh-row">${btn('speak', '듣기', `data-t="${h(x.fix)}"`)}${btn('saveRev', '서랍에 담기', `data-i="${i}"`)}</div>` : ''}</div>`).join(''));
    }
    const m = S.lastMine;
    if (m) o += `<div class="eh-sk eh-card" style="background:#FFFFE1"><div class="eh-sm">내가 방금 보낸 말 · ${m.solo ? '혼자 씀' : '도움받음'}</div><div class="eh-en">${h(m.text)}</div><div class="eh-row">${m.saved ? '<span class="eh-msg">내 명대사에 담았어요</span>' : btn('saveMine', '내 명대사로 담기')}</div></div>`;
    return o;
  }
  const curCard = () => DB.cards.find(c => c.id === S.dr.open);
  function vDrawer() {
    const d = S.dr, c = curCard();
    if (c) {
      const showEn = !d.ko || d.show;
      return win(`어록 서랍 · ${h(c.char || '대사')}`, `<div style="background:#FFF;border:2px solid #111;padding:4px;position:relative"><div style="border:1px solid #000080;padding:16px 10px;display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center"><div class="eh-sm" style="color:#000080;font-weight:700">${h(md(c.date))} · ${h(c.tag)}</div><div style="font-size:calc(17px*var(--ehf,1));font-weight:800">${h(c.ko || '뜻을 준비하는 중이에요')}</div>${showEn ? `<div style="font-size:calc(19px*var(--ehf,1));font-weight:800;color:#000080">${h(c.en)}</div>` : btn('drShow', '영어 보기')}</div>${c.used ? `<div style="position:absolute;top:8px;right:8px;transform:rotate(8deg);border:2px solid #0B5D1E;color:#0B5D1E;font-size:calc(12px*var(--ehf,1));font-weight:800;padding:1px 6px;background:#FFF">써먹음 ${c.used}번</div>` : ''}</div>
${c.point ? `<div class="eh-sk eh-card eh-sm"><div><b>표현</b> · ${h(c.point)}</div></div>` : ''}
${d.tones && c.t && c.t.length ? `<div class="eh-sk eh-card eh-sm">${['친구한테', '직장에서', '처음 보는 사람'].map((n, i) => c.t[i] ? `<div><b>${n}</b> · ${h(c.t[i])}</div>` : '').join('')}</div>` : ''}
<div class="eh-row">${btn('drSpeak', '듣기')}${SR ? btn('drShadow', S.busy === 'shadow' ? '듣는 중...' : '따라 말하기') : ''}${c.t && c.t.length ? btn('drTones', '톤') : ''}${btn('drTag', '분위기 바꾸기')}${btn('drDel', '빼기')}</div>
<div class="eh-row">${btn('drStep', '이전 카드', 'data-n="-1"', 'flex:1')}${btn('drBack', '목록', '', 'flex:1')}${btn('drStep', '다음 카드', 'data-n="1"', 'flex:1')}</div>${d.note ? `<div class="eh-msg">${h(d.note)}</div>` : ''}`, `<div>${DB.cards.length}장</div>`);
    }
    const chars = [...new Set(DB.cards.map(x => x.char).filter(Boolean))];
    const list = DB.cards.filter(x => d.filter === '전체' || (d.filter === '실생활' ? x.wh : x.tag === d.filter || x.char === d.filter));
    return win('어록 서랍', `<div class="eh-row" style="justify-content:flex-start">${['전체', '설렘', '다정', '티격태격', '실생활', ...chars].map(f => btn('drFilter', h(f), `data-f="${h(f)}"`, 'font-size:calc(13px*var(--ehf,1));padding:0 8px;background:' + (d.filter === f ? '#FFF' : '#C0C0C0'))).join('')}${btn('drKo', d.ko ? '한국어만: 켜짐' : '한국어만: 꺼짐', '', 'font-size:calc(13px*var(--ehf,1));padding:0 8px;background:' + (d.ko ? '#FFFFE1' : '#C0C0C0'))}</div>
${list.length ? list.map(x => `<button class="eh-sk eh-card" data-a="drOpen" data-id="${x.id}"><span class="eh-en" style="color:${d.ko ? '#6A6A6A' : '#111'}">${d.ko ? '눌러서 영어 보기' : h(x.en)}</span><span class="eh-ko">${h(x.ko)}</span><span class="eh-sm" style="display:flex;justify-content:space-between"><span style="color:#4A4A4A">${h(md(x.date))} · ${h(x.tag)}</span><span style="color:#0B5D1E;font-weight:800">${x.used ? '써먹음 ' + x.used + '번' : ''}</span></span></button>`).join('') : '<div class="eh-sk eh-card eh-sm">아직 담은 대사가 없어요. "대화" 탭에서 마음에 드는 문장을 눌러 "서랍에 담기"를 해보세요.</div>'}`, `<div>${DB.cards.length}장 · 써먹음 ${DB.cards.filter(x => x.used).length}장</div>`);
  }
  /* ---------- 오늘의 문장 (외우기. AI를 부르지 않음) ---------- */
  const PAIRS = 'mum/mom mums/moms mummy/mommy favourite/favorite favourites/favorites colour/color colours/colors grey/gray neighbour/neighbor neighbours/neighbors honour/honor honours/honors honest/honest humour/humor flavour/flavor flavours/flavors behaviour/behavior favour/favor favours/favors rumour/rumor rumours/rumors realise/realize realised/realized organise/organize organised/organized apologise/apologize apologised/apologized recognise/recognize recognised/recognized centre/center theatre/theater travelling/traveling travelled/traveled cancelled/canceled cancelling/canceling pyjamas/pajamas tyre/tire tyres/tires cosy/cozy jewellery/jewelry okay/ok programme/program defence/defense licence/license aeroplane/airplane'.split(' ').map(p => p.split('/'));
  const ALT = {}; PAIRS.forEach(([a, b]) => { if (a !== b) { ALT[a] = b; ALT[b] = a; } });
  const bare = t => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
  /* 단어 하나: 앞뒤 문장부호는 떼고, mum/mom처럼 둘 다 맞는 철자를 같이 가짐 */
  const toks = en => String(en).replace(/[\u2018\u2019]/g, "'").split(/\s+/).filter(Boolean).map(t => {
    const m = t.match(/^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/); if (!m || !m[2]) return null;
    const alt = ALT[m[2].toLowerCase()], cap = /^[A-Z]/.test(m[2]);
    return { pre: m[1], post: m[3], forms: alt ? [m[2], cap ? alt[0].toUpperCase() + alt.slice(1) : alt] : [m[2]] };
  }).filter(Boolean);
  const lead = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
  const formOf = (k, v) => k.forms.reduce((best, f) => lead(bare(f), bare(v)) > lead(bare(best), bare(v)) ? f : best, k.forms[0]);
  const hit = (k, v) => k.forms.some(f => bare(f) === bare(v));
  /* 문장 통째 비교: I'm = I am, gonna = going to, mum = mom */
  const wide = t => String(t).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\bcan't\b|\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/'re\b/g, ' are').replace(/'m\b/g, ' am').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/\bgonna\b/g, 'going to').replace(/\bwanna\b/g, 'want to').replace(/\bgotta\b/g, 'got to').replace(/'/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).map(w => { const a = ALT[w]; return a && a < w ? a : w; });
  function lcs(a, b) {
    const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    const A = new Array(n).fill(false), B = new Array(m).fill(false); let i = 0, j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { A[i] = B[j] = true; i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
    return { A, B, n: t[0][0] };
  }
  /* 정답 단어마다 맞았는지 + 남는 말이 있는지 */
  function compare(en, said) {
    const T = toks(en), flat = [], own = [];
    T.forEach((k, i) => wide(k.forms[0]).forEach(w => { flat.push(w); own.push(i); }));
    const s = wide(said), r = lcs(flat, s), ok = T.map(() => true); r.A.forEach((x, i) => { if (!x) ok[own[i]] = false; });
    return { ok, all: ok.every(Boolean), extra: said.trim().split(/\s+/).length && r.B.some(x => !x), hit: flat.length ? r.n / flat.length : 0, len: flat.length };
  }
  const STEP = [1, 3, 7, 14, 30, 60, 90];
  const dayOf = n => ymd(Date.now() + n * 864e5);
  const sid = en => 's' + sigOf(nw(en));
  const perDay = () => [3, 5, 10].includes(DB.daily) ? DB.daily : 3;
  /* 오늘 할 문장 고르기: 담은 문장 먼저, 모자라면 캐릭터가 한 말 중 쓸 만한 것 */
  function today() {
    const d = ymd(); let ch = false; DB.study = DB.study || {}; DB.pool = DB.pool || [];
    if (!DB.today || DB.today.d !== d) {
      const rv = Object.values(DB.study).filter(x => x && !x.x && x.due && x.due <= d).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : a.id < b.id ? -1 : 1).slice(0, 10).map(x => x.id);
      DB.today = { d, at: Date.now(), nw: [], rv }; ch = true;
    }
    const T = DB.today; T.nw = T.nw.filter(i => DB.study[i] && !DB.study[i].x); T.rv = T.rv.filter(i => DB.study[i] && !DB.study[i].x);
    const want = perDay();
    if (T.nw.length > want) { const done = T.nw.filter(isDone), left = T.nw.filter(i => !isDone(i)); T.nw = done.concat(left.slice(0, Math.max(0, want - done.length))); ch = true; }
    if (T.nw.length < want) {
      const fresh = x => x && x.en && x.ko && !DB.study[sid(x.en)];
      const src = DB.cards.filter(c => fresh(c) && toks(c.en).length <= 16).map(c => ({ en: c.en, ko: c.ko, ctx: c.ctx || '', name: c.char || '', from: c.date }))
        .concat(DB.pool.filter(fresh).map(p => ({ en: p.en, ko: p.ko, ctx: p.ctx || '', name: p.name || '', from: p.d })));
      const back = Object.values(DB.study).filter(x => x && !x.x && !x.due && !T.nw.includes(x.id)).sort((a, b) => a.id < b.id ? -1 : 1);
      while (T.nw.length < want && (back.length || src.length)) {
        if (back.length) { T.nw.push(back.shift().id); ch = true; continue; }
        const x = src.shift(), id = sid(x.en); if (DB.study[id]) continue;
        DB.study[id] = Object.assign({ id, n: 0, due: '', last: '', at: Date.now() }, x); T.nw.push(id); ch = true;
      }
    }
    if (ch) save();
    return T;
  }
  const isDone = id => { const x = DB.study[id]; return !!x && x.last === ymd(); };
  const allDone = T => T.nw.length + T.rv.length > 0 && T.nw.concat(T.rv).every(isDone);
  function grade(id, good, used) {
    const x = DB.study[id]; if (!x) return;
    if (used) x.used = ymd();
    if (x.last !== ymd()) { if (good) { x.due = dayOf(STEP[Math.min(x.n, STEP.length - 1)]); x.n++; } else { x.n = Math.max(0, x.n - 1); x.due = dayOf(1); } x.last = ymd(); }
    x.at = Date.now();
    if (used || allDone(DB.today || { nw: [], rv: [] })) stamp();
    save();
  }
  /* 채팅에서 오늘 문장을 썼는지 */
  function usedInChat(text) {
    const T = DB.today; if (!T || T.d !== ymd() || !DB.study) return;
    T.nw.concat(T.rv).forEach(id => { const x = DB.study[id]; if (!x || x.used === ymd()) return; const c = compare(x.en, text); if (c.len >= 2 && (c.all || (c.len >= 5 && c.hit >= 0.8))) { grade(id, true, true); if (S.td.id === id) S.td.phase = 'done'; } });
  }
  function collect(a, name) {
    const p = DB.pool || [], got = [];
    a.s.forEach(x => {
      const en = x.ok === false && x.n ? x.n : x.t, n = toks(en).length;
      if (!x.u || !x.ko || n < 3 || n > 9 || !isEn(en) || p.concat(got).some(y => nw(y.en) === nw(en))) return;
      got.push({ en, ko: x.ko, ctx: a.x || '', name: name || '', d: ymd() });
    });
    if (got.length) { DB.pool = got.concat(p).slice(0, 120); saveLocal(); }
  }
  const freshTd = id => ({ id: id || '', v: [], cur: 0, hint: 0, shown: false, phase: 'type', mic: false, heard: null, note: '', bad: false, whole: '', cmp: null, tried: false });
  const stage = x => Math.min(2, x.n);
  const boxIn = (k, v, st) => {
    const f = formOf(k, v), F = [...f]; let j = 0, o = '';
    if (hit(k, v)) return `<span>${h(k.forms.find(y => bare(y) === bare(v)))}</span>`;
    F.forEach(c => {
      if (!/[A-Za-z0-9]/.test(c)) { if (st === 0 || j < v.length) o += `<span class="eh-lp">${h(c)}</span>`; return; }
      const t = v[j]; if (st > 0 && t == null) { j++; return; }
      o += `<span class="eh-l ${t == null ? (j === v.length ? 'eh-ln' : '') : t.toLowerCase() === c.toLowerCase() ? '' : 'eh-lb'}">${t == null ? '' : h(t.toLowerCase() === c.toLowerCase() ? c : t)}</span>`; j++;
    });
    for (; j < v.length; j++) o += `<span class="eh-l eh-lb">${h(v[j])}</span>`;
    return o;
  };
  const wrongIn = (k, v) => { const f = bare(formOf(k, v)); return [...v.toLowerCase()].some((c, i) => c !== f[i]); };
  function paintBox(i) {
    const x = DB.study[S.td.id], k = x && toks(x.en)[i], el = root && root.querySelector(`.eh-w[data-i="${i}"]`); if (!k || !el) return;
    const v = S.td.v[i] || '', ok = hit(k, v);
    el.className = 'eh-w' + (ok ? ' eh-wok' : wrongIn(k, v) ? ' eh-wbad' : ''); el.querySelector('.eh-ws').innerHTML = boxIn(k, v, stage(x));
  }
  const focusBox = i => { const e = root && root.querySelector(`.eh-wi[data-i="${i}"]`); if (e) { e.focus({ preventScroll: true }); fitKb(); } };
  function nextBox(from) { const T = toks(DB.study[S.td.id].en); for (let k = 1; k <= T.length; k++) { const i = (from + k) % T.length; if (!hit(T[i], S.td.v[i] || '')) { focusBox(i); return; } } }
  function finish(good) {
    const t = S.td, x = DB.study[t.id]; if (!x || t.phase === 'done') return;
    t.phase = 'done'; t.note = good ? '맞았어요! ' + STEP[Math.min(x.n, STEP.length - 1)] + '일 뒤에 다시 나와요.' : '내일 한 번 더 나와요.'; t.bad = false; t.heard = null;
    if (x.last === ymd()) t.note = good ? '맞았어요!' : '오늘 한 번 더 봤어요.';
    grade(t.id, good); S.force = true; draw();
  }
  function onBox(e) {
    const el = e.target, t = S.td, x = DB.study[t.id]; if (!x) return;
    if (el.classList.contains('eh-wt')) { t.whole = el.value; return; }
    const i = +el.dataset.i, T = toks(x.en), k = T[i], raw0 = el.value; if (!k) return;
    if (/[ㄱ-힣]/.test(raw0)) { if (e.isComposing && e.type === 'input') { tdNote('한/영 키를 눌러 영어로 바꿔 주세요.', true); return; } el.value = t.v[i] || ''; tdNote('한/영 키를 눌러 영어로 바꿔 주세요.', true); return; }
    const max = Math.max(...k.forms.map(f => bare(f).length)) + (stage(x) ? 4 : 0);
    const v = raw0.replace(/[^A-Za-z0-9]/g, '').slice(0, max); t.v[i] = v; if (el.value !== v) el.value = v; t.tried = true; tdNote('');
    paintBox(i);
    if (T.every((q, j) => hit(q, t.v[j] || ''))) return finish(!t.shown && t.hint <= 2);
    if (hit(k, v)) { nextBox(i); const a = typing(); t.auto = a ? +a.dataset.i : -1; return; }
    if (/\s/.test(raw0)) { if (!v && t.auto === i) { t.auto = -1; return; } nextBox(i); } /* 저절로 넘어온 직후의 띄어쓰기는 무시 */
    if (v) t.auto = -1;
  }
  const tdNote = (m, bad) => { S.td.note = m; S.td.bad = !!bad; const e = root && root.querySelector('.eh-tdn'); if (e) { e.textContent = m; e.className = 'eh-msg eh-tdn' + (bad ? ' eh-err' : ''); } };
  function checkWhole() {
    const t = S.td, x = DB.study[t.id]; if (!x || t.phase === 'done') return;
    if (!isEn(t.whole) && !bare(t.whole)) return tdNote('영어로 써 주세요.', true);
    const c = compare(x.en, t.whole); t.tried = true;
    if (c.all && !c.extra) return finish(!t.shown && t.hint <= 2);
    t.cmp = c; t.note = c.all ? '필요 없는 말이 들어갔어요.' : '빨간 칸이 달라요. 고쳐서 다시 확인해 보세요.'; t.bad = true; S.force = true; draw();
    const e = root.querySelector('.eh-wt'); if (e) { e.focus({ preventScroll: true }); fitKb(); }
  }
  /* 폰 키보드가 창을 가리면, 보이는 만큼만 차지하게 하고 치는 칸을 가운데로 */
  const typing = () => { const a = host && host.shadowRoot && host.shadowRoot.activeElement; return !!a && (a.classList.contains('eh-wi') || a.classList.contains('eh-wt')) ? a : null; };
  let kbOn = false;
  function fitKb() {
    const vv = window.visualViewport, p = root && root.querySelector('.eh-panel'); if (!p) return;
    const a = typing();
    if (a && vv) {
      const r = p.getBoundingClientRect(), top = vv.offsetTop, bot = vv.offsetTop + vv.height;
      if (kbOn || r.bottom > bot + 4 || r.top < top - 4) { kbOn = true; const hh = Math.min(vv.height, p.scrollHeight + 8, 560); p.style.top = Math.round(bot - hh) + 'px'; p.style.bottom = 'auto'; p.style.height = Math.round(hh) + 'px'; p.style.maxHeight = 'none'; }
    } else if (kbOn) { kbOn = false; p.style.cssText = geoCss(); }
    if (a) { const b = root.querySelector('.eh-body').getBoundingClientRect(), q = (a.closest('.eh-w') || a).getBoundingClientRect(); if (q.top < b.top + 6 || q.bottom > b.bottom - 6) root.querySelector('.eh-body').scrollTop += q.top - b.top - Math.max(10, (b.height - q.height) / 2); }
  }
  function vToday() {
    const T = today(), ids = T.nw.concat(T.rv), t = S.td, x = t.id && ids.includes(t.id) ? DB.study[t.id] : null;
    if (x) {
      const K = toks(x.en), st = stage(x), done = t.phase === 'done', pos = ids.indexOf(x.id) + 1;
      const pills = (cls, inner) => `<div class="eh-wd">${K.map((k, i) => `<span class="eh-wg">${k.pre ? `<span>${h(k.pre)}</span>` : ''}${inner(k, i)}${k.post ? `<span>${h(k.post)}</span>` : ''}</span>`).join('')}</div>`;
      let mid;
      if (done) mid = `${pills('', (k, i) => `<span class="eh-w ${t.heard ? (t.heard.ok[i] ? 'eh-wok' : 'eh-wbad') : 'eh-wok'}">${h(k.forms[0])}</span>`)}`;
      else if (t.mic) mid = t.heard ? pills('', (k, i) => `<span class="eh-w ${t.heard.ok[i] ? 'eh-wok' : 'eh-wbad'}">${t.heard.ok[i] ? h(k.forms[0]) : '?'}</span>`) : `<div class="eh-sm" style="margin-top:8px">"누르고 말하기"를 누르고 영어로 말해 보세요.</div>`;
      else if (st === 2) mid = `${t.cmp ? pills('', (k, i) => `<span class="eh-w ${t.cmp.ok[i] ? 'eh-wok' : 'eh-wbad'}">${t.cmp.ok[i] ? h(k.forms[0]) : '?'}</span>`) : ''}<textarea class="eh-sk eh-wt" rows="2" aria-label="영어 문장 전체" placeholder="문장을 통째로 써 보세요" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" style="margin-top:8px;resize:none">${h(t.whole)}</textarea>`;
      else mid = pills('', (k, i) => { const v = t.v[i] || ''; return `<span class="eh-w${hit(k, v) ? ' eh-wok' : wrongIn(k, v) ? ' eh-wbad' : ''}" data-i="${i}"><span class="eh-ws" aria-hidden="true">${boxIn(k, v, st)}</span><input class="eh-wi" data-i="${i}" value="${h(v)}" aria-label="${i + 1}번째 단어${st ? '' : ', ' + bare(k.forms[0]).length + '글자'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></span>`; });
      const who = [x.name ? h(x.name) + (x.ctx ? '' : '이(가) 한 말') : '', x.from ? h(md(x.from)) : ''].filter(Boolean).join(' · ');
      const last = !ids.some(i => i !== x.id && !isDone(i));
      return win('오늘의 문장', `<div class="eh-sk eh-card" style="padding:10px;gap:4px">${x.ctx ? `<div class="eh-sm" style="color:#4A4A4A">${h(x.ctx)}</div>` : ''}<div style="font-size:calc(16px*var(--ehf,1));font-weight:800">${h(x.ko)}</div>${who ? `<div class="eh-sm" style="color:#4A4A4A">${who}</div>` : ''}${mid}</div>
<div class="eh-msg eh-tdn${t.bad ? ' eh-err' : ''}" aria-live="polite" style="min-height:18px">${h(t.note)}</div>
${done ? `<div class="eh-sk eh-card" style="gap:6px"><div style="font-weight:800">한 번 말해 보기</div><div class="eh-row" style="justify-content:flex-start">${SR ? btn('tdSay', S.busy === 'tdsay' ? '듣는 중...' : '누르고 말하기') : '<span class="eh-sm">이 브라우저에서는 마이크를 못 써요. 소리 내어 따라 해 보세요.</span>'}${btn('speak', '듣기', `data-t="${h(x.en)}"`)}</div></div><div class="eh-row">${btn('tdBack', '목록')}${last ? '' : btn('tdNext', '다음 문장', '', 'color:#000080')}</div>`
  : `<div class="eh-row" style="justify-content:flex-start">${t.mic ? btn('tdSay', S.busy === 'tdsay' ? '듣는 중...' : '누르고 말하기') + (t.heard ? btn('tdSure', '맞게 말했어요') : '') : (st === 2 ? btn('tdCheck', '확인') : '') + btn('tdHint', '힌트')}${btn('tdShow', '정답 보기')}${SR ? btn('tdMic', t.mic ? '치기' : '말하기') : ''}</div><div class="eh-row" style="justify-content:space-between">${btn('tdDrop', '이 문장 빼기')}<span style="display:flex;gap:4px">${btn('tdBack', '목록')}${last ? '' : btn('tdNext', '다음 문장')}</span></div>`}`, `<div>${pos} / ${ids.length}</div>`);
    }
    const row = id => { const y = DB.study[id], d = isDone(id); return `<button class="eh-sk eh-card" data-a="tdOpen" data-id="${id}" style="flex-direction:row;gap:8px;align-items:flex-start;padding:8px"><span aria-hidden="true" style="flex:none;width:18px;height:18px;border:2px solid #404040;background:#FFF;color:#0B5D1E;font-weight:800;line-height:14px;text-align:center">${d ? '✓' : ''}</span><span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-weight:800">${h(y.ko)}</span>${d ? `<span class="eh-ko">${h(y.en)}</span>` : ''}${y.used === ymd() ? '<span class="eh-sm" style="color:#0B5D1E;font-weight:700">채팅에서 썼어요</span>' : ''}</span></button>`; };
    const dn = T.nw.filter(isDone).length;
    if (!ids.length) return win('오늘의 문장', '<div class="eh-sk eh-card eh-sm">아직 외울 문장이 없어요. "대화" 탭에서 마음에 드는 문장을 서랍에 담거나, 영어로 대화를 이어가면 저절로 채워져요.</div>', '<div></div>');
    return win('오늘의 문장', `${T.nw.length ? T.nw.map(row).join('') : ''}${T.nw.length < perDay() ? `<div class="eh-sm">새 문장이 ${perDay() - T.nw.length}개 모자라요. 서랍에 담거나 대화를 이어가면 채워져요.</div>` : ''}
${T.rv.length ? `<div style="font-weight:800;margin-top:4px">다시 나온 문장</div>${T.rv.map(row).join('')}` : ''}
${allDone(T) ? '<div class="eh-msg" style="text-align:center">오늘 문장을 다 했어요. 도장이 찍혔어요.</div>' : `<div class="eh-row">${btn('tdNext', dn ? '이어서 하기' : '시작하기', '', 'color:#000080;flex:1')}</div><div class="eh-sm">채팅에서 이 문장을 쓰면 저절로 체크돼요.</div>`}`, `<div>${ids.filter(isDone).length} / ${ids.length}</div>`);
  }
  function vMine() {
    const solo = DB.mine.filter(x => x.solo).length;
    return win('내 명대사', `<div class="eh-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="eh-sk eh-num"><b style="color:#0B5D1E">${solo}</b>혼자 쓴 문장</div><div class="eh-sk eh-num"><b>${DB.mine.length - solo}</b>도움받은 문장</div></div>
${DB.mine.length ? DB.mine.map(x => `<div class="eh-sk eh-card"><div class="eh-en">${h(x.en)}</div><div class="eh-sm" style="display:flex;justify-content:space-between;align-items:center;color:${x.solo ? '#0B5D1E' : '#4A4A4A'};font-weight:${x.solo ? 700 : 400}"><span>${h(md(x.date))} · ${x.solo ? '혼자 씀' : '도움받음'}</span><span>${btn('speak', '듣기', `data-t="${h(x.en)}"`)}${btn('mineDel', '빼기', `data-id="${x.id}"`)}</span></div></div>`).join('') : '<div class="eh-sk eh-card eh-sm">"대화" 탭에서 내가 보낸 말 아래의 "내 명대사로 담기"를 누르면 여기에 쌓여요.</div>'}`, `<div>${DB.mine.length}개</div>`);
  }
  function vProg() {
    const s = stats(), now = new Date(), y = now.getFullYear(), m = now.getMonth(), first = new Date(y, m, 1).getDay(), last = new Date(y, m + 1, 0).getDate();
    let cal = '일월화수목금토'.split('').map(d => `<div class="eh-sm" style="text-align:center;font-weight:700;color:#4A4A4A">${d}</div>`).join('') + '<div></div>'.repeat(first);
    for (let d = 1; d <= last; d++) { const k = y + '-' + pad(m + 1) + '-' + pad(d); cal += DB.days[k] ? `<div style="height:30px;width:30px;justify-self:center;display:flex;align-items:center;justify-content:center;background:#000080;color:#FFF;font-weight:800;border-radius:50%">${d}</div>` : `<div style="height:30px;display:flex;align-items:center;justify-content:center;color:${d <= now.getDate() ? '#111' : '#6A6A6A'}">${d}</div>`; }
    const need = s.to - s.solo, fill = Math.round(s.pct / 5);
    return win('진행 상황', `<div class="eh-sk eh-card" style="gap:6px"><div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-size:calc(17px*var(--ehf,1));font-weight:800">Lv.${s.lv + 1}</div><div style="font-size:calc(17px*var(--ehf,1));font-weight:800;color:#000080">${s.pct}%</div></div><div role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.pct}" aria-label="다음 레벨까지" style="display:flex;gap:2px;padding:2px;border:2px solid;border-color:#404040 #FFF #FFF #404040;background:#FFF">${Array.from({ length: 20 }, (_, i) => `<div style="flex:1;height:16px;background:${i < fill ? '#000080' : 'transparent'}"></div>`).join('')}</div><div class="eh-sm">혼자 쓴 문장 ${s.solo} / ${s.to} · ${need}문장 더 쓰면 <b>Lv.${s.lv + 2}</b></div></div>
<div class="eh-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="eh-sk eh-num"><b>${DB.cards.length}</b>모은 대사</div><div class="eh-sk eh-num"><b style="color:#0B5D1E">${s.solo}</b>혼자 쓴 문장</div><div class="eh-sk eh-num"><b>${DB.said}</b>소리 내 말함</div></div>
<div class="eh-sk eh-card" style="gap:6px"><div style="font-weight:800">도장판 · 이번 달 ${s.days}일</div><div class="eh-grid" style="grid-template-columns:repeat(7,minmax(0,1fr));gap:2px">${cal}</div><div class="eh-sm">영어로 대화하거나 오늘의 문장을 다 하면 찍혀요. 빠진 날은 그냥 빈칸이에요.</div></div>
<div class="eh-sk eh-card" style="gap:6px"><div style="font-weight:800">혼자 쓴 문장 비율</div><div style="display:flex;gap:10px;align-items:flex-end;padding:0 6px">${s.ratio.map(r => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px"><div class="eh-sm" style="font-weight:800">${r.n ? r.pct + '%' : '-'}</div><div style="width:100%;height:${r.n ? Math.max(2, r.pct) : 2}px;background:#000080"></div><div class="eh-sm">${r.label}</div></div>`).join('')}</div></div>
<div class="eh-sk eh-card"><div style="font-weight:800">줄어든 실수</div>${s.mist.length ? s.mist.map(t => `<div>${h(t.tag)} · 지난주 ${t.prev}번 → <b style="color:#0B5D1E">이번 주 ${t.now}번</b></div>`).join('') : '<div class="eh-sm">"봐줘"를 쓰다 보면 자주 틀리는 것이 여기에 모여요.</div>'}</div>
<div class="eh-sk eh-card" style="gap:6px"><div style="font-weight:800">스티커 ${s.stickers.filter(k => k.got).length} / ${s.stickers.length}</div><div class="eh-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">${s.stickers.map((k, i) => `<button data-a="sticker" data-i="${i}" style="min-height:58px;padding:3px 1px;word-break:keep-all;line-height:1.2;background:${k.got ? '#FFF' : '#F2F2F2'};border:2px solid ${k.got ? '#111' : '#8A8A8A'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path d="M12 2.5l2.8 5.8 6.4.9-4.6 4.4 1.1 6.3L12 17l-5.7 2.9 1.1-6.3-4.6-4.4 6.4-.9z" fill="${k.got ? k.color : '#E4E4E4'}" stroke="${k.got ? '#111' : '#8A8A8A'}" stroke-width="1.6" stroke-linejoin="round"></path></svg><span style="font-size:calc(11px*var(--ehf,1));font-weight:700;color:${k.got ? '#111' : '#5A5A5A'}">${k.name}</span></button>`).join('')}</div><div class="eh-sm" style="color:#000080;font-weight:700;min-height:16px">${h(S.pg.note || '스티커를 눌러보세요.')}</div></div>`, `<div>${m + 1}월</div>`);
  }
  function importData(text) {
    try { const j = JSON.parse(text); if (!j || !Array.isArray(j.cards)) throw 0; const keep = { ai: DB.ai, keys: DB.keys, md: DB.md, url: DB.url }; DB = Object.assign({}, DEF, j, keep); save(); S.imp = false; say('기록을 가져왔어요.'); }
    catch (_) { say('가져올 글이 맞지 않아요. 내보낸 글을 통째로 붙여넣어 주세요.', true); }
  }
  const recent = async () => { const msgs = await readRoom(S.room); return msgs.slice(-6).map(m => (m.mine ? '[나] ' : '[' + (m.name || '캐릭터') + '] ') + m.parts.map(p => (p.narr ? narrText(p.text) : p.text)).join(' ')).join('\n'); };

  function startBox() { const x = DB.study[S.td.id]; if (!x || S.td.mic) return; if (stage(x) === 2) { const e = root.querySelector('.eh-wt'); if (e) { e.focus({ preventScroll: true }); fitKb(); } } else focusBox(0); }
  /* ---------- 버튼이 하는 일 ---------- */
  const ACT = {
    open() { S.open = true; if (!DB.win) { DB.win = true; saveLocal(); } S.msg = ''; draw(); refresh(false); },
    close() { S.open = false; DB.win = false; saveLocal(); draw(); },
    tab(d) { S.tab = d.t; S.set = false; S.td = freshTd(); S.msg = ''; draw(); },
    toggleSet() { S.set = !S.set; S.dd = ''; S.msg = ''; draw(); },
    mode(d) { DB.mode = d.m; DB.modeAt = Date.now(); save(); if (S.char) { S.char.a = null; S.sel = -1; } draw(); if (on()) analyze(); },
    dd(d) { S.dd = S.dd === d.w ? '' : d.w; draw(); if (S.dd === 'md' && !(S.ml || {})[aiId()]) loadModels().then(ok => { if (ok && S.set && S.dd === 'md') draw(); }); },
    ai(d) { DB.ai = d.k; S.dd = ''; S.mdt = false; S.char = null; S.check = null; S.win = ''; saveLocal(); say(''); },
    md(d) { DB.md = Object.assign({}, DB.md, { [aiId()]: d.m }); S.dd = ''; S.char = null; S.check = null; S.win = ''; saveLocal(); say(''); },
    mdType() { S.mdt = !S.mdt; S.dd = ''; draw(); },
    async testAi() {
      if (S.busy) return; if (!ready()) return say(aiId() === 'custom' && !/^https:\/\//.test(baseUrl()) ? '주소는 https:// 로 시작해야 해요.' : !model() ? '모델 이름을 넣어주세요.' : 'API 키를 먼저 넣어주세요.', true);
      S.busy = 'test'; S.msg = ''; draw();
      try { await ask('연결 확인이야. {"ok":true} 만 출력해.', '확인', 1500); S.busy = ''; loadModels(); say('연결됐어요. "대화" 탭에서 "이 방: 꺼짐"을 눌러 켜면 시작돼요.'); } catch (e) { S.busy = ''; throw e; }
    },
    export() { const o = Object.assign({}, DB, { key: '', keys: {}, md: {}, url: '', ui: null, fab: null, fs: 1 }); const t = JSON.stringify(o); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => say('기록을 복사했어요. 다른 기기의 "기록 가져오기"에 붙여넣으세요.'), () => say('복사를 못 했어요. 다시 눌러주세요.', true)); },
    font(d) { let i = FS.findIndex(v => v >= (DB.fs || 1) - 0.001); if (i < 0) i = 1; DB.fs = FS[Math.max(0, Math.min(FS.length - 1, i + (+d.d)))]; saveLocal(); draw(); },
    showImp() { S.imp = !S.imp; draw(); },
    roomOn() { DB.rooms[S.room] = !on(); if (!DB.rooms[S.room]) delete DB.rooms[S.room]; S.touched = true; if (S.plot) { if (on()) DB.plots[S.plot] = true; else delete DB.plots[S.plot]; } save(); draw(); if (on()) refresh(true); },
    reload() { S.msg = ''; S.char = null; return refresh(true).then(() => { if (S.char && S.char.a) say(S.char.a.s.length ? '새 대사가 없어서 결과가 그대로예요.' : '방금 다시 읽었어요.'); }); },
    closeWin() { S.win = ''; draw(); },
    pick(d) { const i = +d.i; S.win = S.win === 'card' && S.sel === i ? '' : 'card'; S.sel = i; draw(); reveal('pick', i); },
    word(d) { const i = +d.i; S.win = S.win === 'word' && S.word === i ? '' : 'word'; S.word = i; draw(); reveal('word', i); },
    speak(d) { if (!speak(d.t)) say('이 브라우저에서는 소리를 못 내요.', true); },
    saveLine() { const s = S.char.a.s[S.sel]; return addCard(s.ok === false && s.n ? s.n : s.t, s.ko, S.char.name, S.char.a.x); },
    async fixLine() {
      const s = S.char.a.s[S.sel]; if (!s || s.ok !== false || !s.n || S.busy) return;
      S.busy = 'fix'; S.msg = ''; draw();
      let r; try { r = await toComposer('', '', { from: s.t, to: s.n }); } catch (_) { r = { ok: false }; }
      S.busy = '';
      if (r && r.ok) { okAdd(s.n); s.t = s.n; s.ok = true; s.n = ''; DB.fixed = (DB.fixed || 0) + 1; save(); say('제타 대사를 고쳤어요.'); }
      else {
        const why = { nomatch: '제타 대사에서 이 문장을 못 찾았어요. "새로 읽기"를 누르고 다시 해보세요.', many: '같은 문장이 여러 번 있어서 안 고쳤어요.', nobtn: '고칠 수 있는 건 맨 마지막 캐릭터 말뿐이에요. 제타의 연필 버튼이 안 보여요.', editing: '제타에서 이미 수정 창이 열려 있어요. 닫고 다시 눌러주세요.', slow: '저장을 눌렀는데 확인을 못 했어요. 제타 화면을 확인해주세요.' }[r && r.why] || '못 고쳤어요. 제타 대사는 그대로예요.';
        say(why, true);
      }
      draw();
    },
    saveWord() { const w = S.char.a.w[S.word]; return addCard(w.w, w.m, S.char.name); },
    async check() {
      const r = await toComposer('', 'peek'); const text = (r.cur || '').trim();
      if (!r.ok) return say('제타 입력창을 못 찾았어요. 채팅 화면에서 다시 눌러주세요.', true);
      if (!text) return say('제타 입력창에 문장을 먼저 써주세요.');
      S.busy = 'check'; S.msg = ''; draw();
      try {
        const k = await ask(P_CHECK(), (S.char ? '[캐릭터의 마지막 말]\n' + S.char.text + '\n\n' : '') + '[내가 보낼 문장]\n' + text, 4000);
        k.v = ['wrong', 'odd', 'fine', 'ko'].includes(k.v) ? k.v : (k.fix ? 'odd' : 'fine'); k.src = text; if (k.v === 'odd' || k.v === 'wrong') { if (okHas(text) || nw(k.fix) === nw(text)) k.v = 'fine'; }
        if (k.v === 'fine') { DB.streak++; DB.best = Math.max(DB.best, DB.streak); } else if (k.v === 'wrong') { DB.streak = 0; DB.mistakes.push({ tag: String(k.tag || '').slice(0, 20), d: ymd(), i: uid() }); if (DB.mistakes.length > 1000) DB.mistakes.shift(); }
        stamp(); save(); S.check = k; S.win = 'check'; S.busy = ''; draw();
      } catch (e) { S.busy = ''; throw e; }
    },
    async useFix() { const k = S.check; const r = await toComposer(k.fix, 'replace'); if (!r.ok) return say('입력창에 넣지 못했어요. 문장을 길게 눌러 복사해주세요.', true); okAdd(k.fix); helped(k.fix); S.win = ''; say('입력창에 넣었어요.'); },
    saveFix() { return addCard(S.check.fix, S.check.ko, '', '내가 채팅에서 하려던 말'); },
    async suggest() {
      S.busy = 'suggest'; S.msg = ''; draw();
      try { const j = await ask(P_SUGGEST(), await recent(), 4000); S.sug = (Array.isArray(j.r) ? j.r : []).filter(x => x && x.en).slice(0, 3); S.win = 'sug'; S.busy = ''; if (!S.sug.length) throw new Error('답장 후보를 못 받았어요. 다시 눌러주세요.'); draw(); }
      catch (e) { S.busy = ''; throw e; }
    },
    async review() {
      S.busy = 'review'; S.msg = ''; draw();
      try {
        const msgs = (await readRoom(S.room, 80)).filter(m => m.mine).map(m => ({ id: m.id, t: m.t, text: spoken(m.parts.filter(p => !p.narr).map(p => p.text).join(' ')) })).filter(m => isEn(m.text)).slice(-10);
        if (!msgs.length) { S.busy = ''; return say('이 방에서 내가 영어로 보낸 말을 못 찾았어요.'); }
        const j = await ask(P_REVIEW(), msgs.map((m, i) => (i + 1) + '. ' + m.text).join('\n'), 10000);
        const by = {}; (Array.isArray(j.r) ? j.r : []).forEach(x => { by[+x.i] = x; });
        const list = msgs.map((m, i) => { const x = by[i + 1] || {}; const v = ['wrong', 'odd'].includes(x.v) && !okHas(m.text) && nw(x.fix || '') !== nw(m.text) ? x.v : 'fine'; return { id: m.id, src: m.text, v, fix: v === 'fine' ? '' : String(x.fix || ''), why: v === 'fine' ? '' : String(x.why || ''), tag: String(x.tag || '').slice(0, 20), d: ymd(m.t) }; });
        list.forEach(x => { if (x.v === 'wrong' && x.tag && !DB.rev.includes(x.id)) DB.mistakes.push({ tag: x.tag, d: x.d, i: 'r' + x.id }); if (!DB.rev.includes(x.id)) DB.rev.push(x.id); });
        DB.rev = DB.rev.slice(-500); save();
        S.rv = { list: list.reverse(), sum: String(j.sum || '') }; S.win = 'review'; S.busy = ''; draw();
      } catch (e) { S.busy = ''; throw e; }
    },
    saveRev(d) { const x = S.rv.list[+d.i]; return addCard(x.fix, '', ''); },
    async useSug(d) { const r = S.sug[+d.i]; const p = await toComposer(r.en, 'replace'); if (!p.ok) return say('입력창에 넣지 못했어요.', true); okAdd(r.en); helped(r.en); S.win = ''; say('입력창에 넣었어요.'); },
    async talk() { S.busy = 'talk'; S.msg = ''; draw(); try { const t = await listen(); S.busy = ''; DB.said++; DB.mic = (DB.mic || 0) + 1; save(); const p = await toComposer(t, 'replace'); say(p.ok ? '말한 걸 입력창에 넣었어요.' : '들은 말: ' + t); } catch (e) { S.busy = ''; throw e; } },
    saveMine() { const m = S.lastMine; if (!m || m.saved) return; DB.mine.unshift({ id: uid(), en: m.text, date: ymd(m.t), solo: m.solo }); m.saved = true; save(); draw(); },
    mineDel(d) { DB.mine = DB.mine.filter(x => x.id !== d.id); (DB.del = DB.del || []).push(d.id); save(); draw(); },
    drFilter(d) { S.dr.filter = d.f; draw(); },
    drKo() { S.dr.ko = !S.dr.ko; draw(); },
    drOpen(d) { Object.assign(S.dr, { open: d.id, show: false, tones: false, note: '' }); draw(); },
    drBack() { S.dr.open = ''; draw(); },
    drShow() { S.dr.show = true; draw(); },
    drStep(d) { const i = DB.cards.findIndex(c => c.id === S.dr.open), n = DB.cards.length; if (i < 0 || !n) return; Object.assign(S.dr, { open: DB.cards[(i + +d.n + n) % n].id, show: false, tones: false, note: '' }); draw(); },
    drSpeak() { S.dr.show = true; speak(curCard().en); draw(); },
    async drShadow() { const c = curCard(); S.busy = 'shadow'; draw(); try { const t = await listen(); DB.said++; if (match(t, c.en) >= 100) DB.perfect = (DB.perfect || 0) + 1; save(); S.busy = ''; S.dr.show = true; S.dr.note = match(t, c.en) + '% 맞게 말했어요. 들린 말: ' + t; draw(); } catch (e) { S.busy = ''; S.dr.note = e.message; draw(); } },
    drTones() { S.dr.tones = !S.dr.tones; S.dr.show = true; draw(); },
    drTag() { const c = curCard(), T = ['설렘', '다정', '티격태격', '일상']; c.tag = T[(T.indexOf(c.tag) + 1) % T.length]; save(); S.dr.note = '분위기를 "' + c.tag + '"(으)로 바꿨어요.'; draw(); },
    drDel() { (DB.del = DB.del || []).push(S.dr.open); DB.cards = DB.cards.filter(c => c.id !== S.dr.open); S.dr.open = ''; save(); draw(); },
    tdOpen(d) { S.td = freshTd(d.id); const x = DB.study[d.id]; if (isDone(d.id)) S.td.phase = 'done'; draw(); if (x && S.td.phase === 'type') startBox(); },
    tdNext() { const T = today(), ids = T.nw.concat(T.rv), from = ids.indexOf(S.td.id); for (let k = 1; k <= ids.length; k++) { const id = ids[(from + k + ids.length) % ids.length]; if (id !== S.td.id && !isDone(id)) return ACT.tdOpen({ id }); } S.td = freshTd(); draw(); },
    tdBack() { S.td = freshTd(); draw(); },
    tdDrop() { const x = DB.study[S.td.id]; if (x) { x.x = 1; x.at = Date.now(); } S.td = freshTd(); today(); save(); draw(); },
    tdHint() {
      const t = S.td, x = DB.study[t.id], K = toks(x.en); t.hint++;
      if (stage(x) === 2) { const c = compare(x.en, t.whole), i = c.ok.indexOf(false); t.note = i < 0 ? '다 들어 있어요. 남는 말이 없는지 보세요.' : (i + 1) + '번째 단어는 "' + (t.hint > 1 ? K[i].forms[0] : K[i].forms[0][0] + '…') + '"예요.'; t.bad = false; draw(); const e = root.querySelector('.eh-wt'); if (e) e.focus({ preventScroll: true }); return; }
      let i = t.cur; if (!K[i] || hit(K[i], t.v[i] || '')) i = K.findIndex((k, j) => !hit(k, t.v[j] || '')); if (i < 0) return;
      const f = formOf(K[i], t.v[i] || '').replace(/[^A-Za-z0-9]/g, ''), v = t.v[i] || '', j = lead(f.toLowerCase(), v.toLowerCase()); t.v[i] = f.slice(0, j + 1); t.note = '';
      if (K.every((q, n) => hit(q, t.v[n] || ''))) return finish(!t.shown && t.hint <= 2);
      draw(); if (hit(K[i], t.v[i])) nextBox(i); else focusBox(i);
    },
    tdShow() { S.td.shown = true; finish(false); },
    tdCheck() { checkWhole(); },
    tdMic() { const t = S.td; t.mic = !t.mic; t.heard = null; t.note = ''; t.bad = false; draw(); if (!t.mic) startBox(); },
    tdSure() { finish(!S.td.shown && S.td.hint <= 2); },
    async tdSay() {
      const t = S.td, x = DB.study[t.id]; if (!x || S.busy) return; S.busy = 'tdsay'; t.note = ''; t.bad = false; draw();
      try {
        const said = await listen(); S.busy = ''; DB.said++; const c = compare(x.en, said); if (c.all) DB.perfect = (DB.perfect || 0) + 1; save(); if (S.td !== t) { S.force = true; return draw(); }
        if (c.all && t.phase !== 'done') return finish(!t.shown && t.hint <= 2);
        t.heard = c; t.note = c.all ? '잘 말했어요! 단어가 다 들렸어요.' : '이렇게 들렸어요: ' + said; t.bad = false; S.force = true; draw();
      } catch (e) { S.busy = ''; t.note = e.message; t.bad = true; S.force = true; draw(); }
    },
    daily(d) { DB.daily = +d.n; DB.dailyAt = Date.now(); today(); save(); say('하루 새 문장을 ' + d.n + '개로 정했어요.'); },
    sticker(d) { S.pg.note = stats().stickers[+d.i].how; draw(); },
  };

  /* ---------- 돌리기 ---------- */
  let lastPath = '';
  setInterval(() => {
    try {
      if (location.pathname !== lastPath) { lastPath = location.pathname; if (roomNow() !== S.room) enterRoom(roomNow()); draw(); }
      if (roomNow() && (!root || !root.isConnected)) draw();
    } catch (_) {}
  }, 800);
  /* 다른 탭에서 바꾼 것을 이 탭이 옛 기록으로 덮어쓰지 않게 */
  addEventListener('storage', e => { try { if (e.key === 'enghp:data' && e.newValue) { DB = Object.assign({}, DEF, JSON.parse(e.newValue)); } } catch (_) {} });
  setInterval(() => { try { if (S.open && (S.tab === 'chat' || S.tab === 'today') && !S.set && !S.busy && on() && D.visibilityState === 'visible') refresh(false); } catch (_) {} }, 10000);
})();
