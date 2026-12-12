// ==UserScript==
// @name         나냅샷 (NAI) — 코냅샷처럼 대화로 NAI 그림 뽑기
// @namespace    vivianchoiey-naisnap
// @version      1.0.0
// @description  제타 대화를 맥 Codex가 단부루 태그로 바꾸고, NovelAI로 그림을 뽑음. 방별 설정·이력은 맥 코냅샷 서버에 저장돼 모든 기기에서 같이 씀
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  if (location.hostname === 'frame.pingpong.ai' || window.top !== window) return;
  if (window.__NAISNAP__) return;
  const VERSION = '1.0.0';
  window.__NAISNAP__ = { version: VERSION };

  // ===== 서버 주소: 맥은 자기 자신, 아이폰·아이패드·윈도우는 테일스케일로 맥에 붙음 =====
  const MAC_URL = 'http://127.0.0.1:5198';
  const REMOTE_URL = 'https://node.tail6a1536.ts.net/chat2img-codex';
  // 코냅샷 참조사진(방별 동기화)이 저장된 곳 — 정밀 참조에 씀
  const SB_URL = 'https://jipedgzecalohcojanvr.supabase.co';
  const SB_KEY = 'sb_publishable_qbBFHHcybnNPVKMNTWU_eA_XuY5-ZDx';
  const SB_BUCKET = 'c2d';
  const C2I_ROOM_EXTRA = 'chat2img_codex_room_extra:'; // 코냅샷 방별 추가 지시

  const LSK = 'naisnap:';
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(LSK + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(LSK + k, JSON.stringify(v)); } catch (_) {} },
  };
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMac = !isIOS && /Mac/.test(navigator.platform || ua);
  const serverBase = () => String(ls.get('server', '') || '').trim().replace(/\/+$/, '') || (isMac ? MAC_URL : REMOTE_URL);
  const roomIdNow = () => (location.pathname.match(/\/rooms\/([0-9a-f-]{20,})/i) || [])[1] || '';

  // ===== NAI 기본값 (NAI 웹과 같은 품질 태그·UC 프리셋) =====
  const MODELS = [
    ['nai-diffusion-4-5-full', 'V4.5 Full (기본)'],
    ['nai-diffusion-4-5-curated', 'V4.5 Curated'],
    ['nai-diffusion-5-full', 'V5 Full'],
    ['nai-diffusion-5-curated', 'V5 Curated'],
  ];
  const SIZES = { portrait: [832, 1216, '세로 832×1216'], landscape: [1216, 832, '가로 1216×832'], square: [1024, 1024, '정사각 1024×1024'] };
  const QUALITY = {
    'nai-diffusion-4-5-full': 'very aesthetic, masterpiece, no text',
    'nai-diffusion-4-5-curated': 'very aesthetic, masterpiece, no text, -0.8::feet::, rating:general',
    'nai-diffusion-5-full': 'very aesthetic, masterpiece, no text',
    'nai-diffusion-5-curated': 'very aesthetic, masterpiece, no text',
  };
  const UC_HEAVY = 'lowres, artistic error, film grain, scan artifacts, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, dithering, halftone, screentone, multiple views, logo, too many watermarks, negative space, blank page';
  const UC = {
    v45f: {
      strong: UC_HEAVY,
      light: 'lowres, artistic error, scan artifacts, worst quality, bad quality, jpeg artifacts, multiple views, very displeasing, too many watermarks, negative space, blank page',
      human_focus: UC_HEAVY + ', @_@, mismatched pupils, glowing eyes, bad anatomy',
    },
    v45c: {
      strong: 'blurry, lowres, upscaled, artistic error, film grain, scan artifacts, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, halftone, multiple views, logo, too many watermarks, negative space, blank page',
      light: 'blurry, lowres, upscaled, artistic error, scan artifacts, jpeg artifacts, logo, too many watermarks, negative space, blank page',
      human_focus: 'blurry, lowres, upscaled, artistic error, film grain, scan artifacts, bad anatomy, bad hands, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, halftone, multiple views, logo, too many watermarks, @_@, mismatched pupils, glowing eyes, negative space, blank page',
    },
    v5: {
      strong: UC_HEAVY,
      light: 'lowres, bad hands, bad anatomy, artistic error, sepia, white haze, worst quality, very displeasing, jpeg artifacts, 0::ai-generated::',
      human_focus: UC_HEAVY + ', @_@, mismatched pupils, glowing eyes, bad anatomy',
    },
  };
  const SFW_MODELS = new Set(['nai-diffusion-4-5-curated', 'nai-diffusion-5-curated']);
  const isV5 = m => /^nai-diffusion-5/.test(m || '');

  const joinTags = (...parts) => parts.map(x => String(x || '').trim().replace(/^,+|,+$/g, '').trim()).filter(Boolean).join(', ');
  function negativeFor(model, preset, prompt, extra) {
    const table = isV5(model) ? UC.v5 : /curated$/.test(model) ? UC.v45c : UC.v45f;
    const p = preset === 'none' ? '' : (table[preset] || table.strong);
    const neg = joinTags(p, extra);
    const addNsfw = !SFW_MODELS.has(model) && p && !/nsfw/i.test(prompt);
    return addNsfw ? joinTags('nsfw', neg) : neg;
  }
  function countTags(chars) {
    const n = { girl: 0, boy: 0, other: 0 };
    chars.forEach(c => { n[c.gender] = (n[c.gender] || 0) + 1; });
    const out = [];
    const tag = (k, one, many) => { if (n[k] === 1) out.push(one); else if (n[k] > 1) out.push(n[k] >= 6 ? `6+${many}` : `${n[k]}${many}`); };
    tag('girl', '1girl', 'girls'); tag('boy', '1boy', 'boys'); tag('other', '1other', 'others');
    if (chars.length === 1) out.push('solo');
    return out.join(', ');
  }

  // ===== 상태 =====
  const S = {
    open: false, tab: 'draw', room: '', roomCfg: null, roomExists: false, roomLoading: false,
    settings: null, server: { ok: null, nai: null, tokenSet: false, account: null, msg: '' },
    busy: false, ctrl: null, startedAt: 0, timer: null,
    mode: ls.get('mode', 'scene'), turns: ls.get('turns', 2),
    last: null, history: [], historyMore: false, profiles: { char: '', persona: '' },
  };

  // ===== 맥 서버 호출 =====
  async function api(path, { method = 'GET', body, signal, timeout = 15000 } = {}) {
    const ctrl = new AbortController();
    const timer = timeout ? setTimeout(() => ctrl.abort(), timeout) : null;
    const onAbort = () => ctrl.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const r = await fetch(serverBase() + path, {
        method, cache: 'no-store', signal: ctrl.signal,
        headers: body ? { 'Content-Type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined,
      });
      const j = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }));
      if (!r.ok || j.ok === false) { const e = new Error(j.error || `HTTP ${r.status}`); e.status = r.status; throw e; }
      return j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error(signal?.aborted ? '취소했어요.' : '맥 서버가 너무 오래 답이 없어요.');
      if (e instanceof TypeError) throw new Error('맥 서버에 연결 못 했어요. 맥이 켜져 있고 코냅샷 서버가 돌아가는지 확인해주세요.');
      throw e;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  // ===== 대화 읽기 (채팅은 frame.pingpong.ai 프레임 안 → 코냅샷 프로필 다리가 읽어서 보내줌) =====
  function frameAsk(type, extra, resType, timeout = 3500) {
    const f = [...document.querySelectorAll('iframe')].find(x => /frame\.pingpong\.ai/.test(x.src || ''));
    if (!f) return Promise.resolve(null);
    const id = 'nai' + Date.now() + Math.random().toString(36).slice(2, 6);
    return new Promise(res => {
      const h = e => { if (e.origin === 'https://frame.pingpong.ai' && e.data && e.data.type === resType && e.data.id === id) { window.removeEventListener('message', h); res(e.data); } };
      window.addEventListener('message', h);
      try { f.contentWindow.postMessage({ type, id, ...extra }, 'https://frame.pingpong.ai'); } catch (_) {}
      setTimeout(() => { window.removeEventListener('message', h); res(null); }, timeout);
    });
  }
  const ROW_SEL = '[data-sentry-component="LeftTextContent"],[data-sentry-component="RightTextContent"],[data-sentry-component="NarratorBubble"],[data-sentry-component="InfoBoxContentView"]';
  function domRecords() {
    const all = [...document.querySelectorAll(ROW_SEL)];
    return all.filter(el => !all.some(o => o !== el && o.contains(el))).map(row => {
      const c = row.getAttribute('data-sentry-component') || '';
      const type = /^Right/.test(c) ? 'user' : /^Left/.test(c) ? 'ai' : /InfoBox/.test(c) ? 'status' : 'narration';
      const bub = row.querySelector('[data-sentry-component="ChatBubbleContainer"]') || row;
      return { type, name: (row.querySelector('img[alt]') || {}).alt || '', text: String(bub.innerText || '').trim() };
    }).filter(r => r.text);
  }
  async function readRecords() {
    const r = await frameAsk('c2i-frame-records', { max: 120 }, 'c2i-frame-records-result');
    if (r && Array.isArray(r.records) && r.records.length) return r.records;
    return domRecords();
  }
  // 최근 N턴 = 유저가 보낸 말 N개 전부터 끝까지
  function pickTurns(records, n) {
    if (!records.length) return [];
    if (!records.some(r => r.type === 'user')) return records.slice(-6);
    let idx = 0, count = 0;
    for (let i = records.length - 1; i >= 0; i--) {
      if (records[i].type === 'user' && ++count === n) { idx = i; break; }
    }
    // 첫 턴이면 바로 앞 캐릭터 말 하나는 같이 (상황 파악용)
    if (idx > 0 && records[idx - 1].type !== 'user') idx -= 1;
    return records.slice(idx).slice(-40);
  }
  window.addEventListener('message', e => {
    try {
      if (e.origin !== 'https://frame.pingpong.ai' || !e.data || e.data.type !== 'c2i-frame-profiles') return;
      if (e.data.char && !/default-profile/.test(e.data.char)) S.profiles.char = e.data.char;
      if (e.data.persona && !/default-profile/.test(e.data.persona)) S.profiles.persona = e.data.persona;
    } catch (_) {}
  });

  // ===== 제타 방 정보 (처음 들어간 방 이름 채우기) =====
  function zetaTokens() {
    const out = [];
    const add = v => { const m = String(v || '').match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g); if (m) m.forEach(t => { if (!out.includes(t)) out.push(t); }); };
    try { for (let i = 0; i < localStorage.length; i++) add(localStorage.getItem(localStorage.key(i))); } catch (_) {}
    try { add(decodeURIComponent(document.cookie)); } catch (_) {}
    return out;
  }
  async function fetchRoomInfo(room) {
    const auths = [];
    if (window.__ZETA_AUTH__) auths.push(window.__ZETA_AUTH__);
    zetaTokens().forEach(t => auths.push('Bearer ' + t));
    auths.push('');
    for (const a of auths.slice(0, 5)) {
      try {
        const r = await fetch('https://api.zeta-ai.io/v1/rooms/' + room, { headers: a ? { authorization: a } : {}, credentials: 'include' });
        if (!r.ok) continue;
        const j = await r.json(); const plot = (j && j.plot) || {};
        const nm = arr => String((arr || []).map(c => c && (c.name || c.displayName || c.nickname)).find(x => typeof x === 'string' && x.trim()) || '').trim();
        return { plotName: String(plot.name || plot.title || '').trim(), charName: nm(plot.characters), personaName: nm(plot.chatProfiles) };
      } catch (_) {}
    }
    return null;
  }

  // ===== 정밀 참조 사진: 코냅샷 방별 참조사진(Supabase) → NAI 규격(1024×1536, 검은 여백) PNG =====
  const refCache = new Map();
  async function sbBlob(room, slot) {
    const r = await fetch(`${SB_URL}/storage/v1/object/${SB_BUCKET}/${room}/${slot}.jpg?t=${Date.now()}`, { headers: { apikey: SB_KEY }, cache: 'no-store' });
    if (r.status === 400 || r.status === 404) return null;
    if (!r.ok) throw new Error('참조사진 불러오기 실패 HTTP ' + r.status);
    return r.blob();
  }
  async function blobToBitmap(blob) {
    if (window.createImageBitmap) { try { return await createImageBitmap(blob); } catch (_) {} }
    const url = URL.createObjectURL(blob);
    try {
      return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('사진을 읽지 못했어요')); im.src = url; });
    } finally { setTimeout(() => URL.revokeObjectURL(url), 3000); }
  }
  async function paddedPng(blob) {
    const bmp = await blobToBitmap(blob);
    const W = 1024, H = 1536, bw = bmp.width || bmp.naturalWidth, bh = bmp.height || bmp.naturalHeight;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const s = Math.min(W / bw, H / bh), w = Math.round(bw * s), h = Math.round(bh * s);
    g.imageSmoothingQuality = 'high';
    g.drawImage(bmp, (W - w) >> 1, (H - h) >> 1, w, h);
    return c.toDataURL('image/png');
  }
  async function refImage(room, slot) {
    const key = room + '/' + slot;
    const hit = refCache.get(key);
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.data;
    let blob = null;
    try { blob = await sbBlob(room, slot); } catch (_) {}
    if (!blob && (slot === 'char' || slot === 'persona') && S.profiles[slot]) {
      try { const r = await fetch(S.profiles[slot], { mode: 'cors' }); if (r.ok) blob = await r.blob(); } catch (_) {}
    }
    const data = blob ? await paddedPng(blob) : null;
    refCache.set(key, { at: Date.now(), data });
    return data;
  }
  async function gatherRefs(room, mode) {
    const cfg = S.roomCfg?.ref || {};
    const out = [], missing = [];
    if (cfg.on) {
      const slot = mode === 'solo-char' ? 'char' : mode === 'solo-persona' ? 'persona' : cfg.sceneSlot;
      const img = await refImage(room, slot);
      if (img) out.push({ slot, image: img, type: cfg.type, strength: cfg.strength, fidelity: isV5(S.settings?.model) ? 1 : cfg.fidelity });
      else missing.push(slot === 'char' ? '캐릭터' : '유저');
    }
    if (cfg.style) {
      const img = await refImage(room, 'style');
      if (img) out.push({ slot: 'style', image: img, type: 'style', strength: cfg.strength, fidelity: isV5(S.settings?.model) ? 1 : cfg.fidelity });
      else missing.push('화풍');
    }
    return { refs: out, missing };
  }

  // ===== 프롬프트 조립 (태그 결과 + 방 설정 + 전체 설정) =====
  function assemble(result) {
    const room = S.roomCfg, st = S.settings;
    const people = room.people || [];
    const find = c => people.find(p => p.key === c.key) || (c.key === 'other' ? null : people.find(p => p.name && p.name === c.name));
    const chars = (result.characters || []).map(c => {
      const p = find(c);
      const gender = c.gender || p?.gender || 'other';
      return { key: c.key, name: c.name || p?.name || '', gender, prompt: joinTags(gender, p?.looks, c.tags), uc: p?.uc || '' };
    });
    const base = joinTags(countTags(chars), room.artistTags, room.fixedTags, result.scene, st.quality ? QUALITY[st.model] : '');
    return { base, negative: negativeFor(st.model, st.ucPreset, base, st.extraNegative), characters: chars, summary: result.summary || '' };
  }

  // ===== 화면 =====
  const host = document.createElement('div');
  host.id = 'naisnap-host';
  host.style.cssText = 'position:fixed;inset:auto;z-index:2147483002;';
  const root = host.attachShadow({ mode: 'open' });
  const fab = document.createElement('button');
  fab.id = 'naisnap-fab';
  fab.title = '나냅샷 (NAI)';
  fab.setAttribute('aria-label', '나냅샷 (NAI)');
  fab.textContent = '🖌️';
  const fabPos = ls.get('fab', null);
  fab.style.cssText = 'position:fixed;z-index:2147483001;width:44px;height:44px;border-radius:50%;border:1px solid #e3ddf7;background:#fff;box-shadow:0 3px 12px rgba(60,40,120,.18);font-size:20px;line-height:1;cursor:pointer;touch-action:none;padding:0;display:flex;align-items:center;justify-content:center;'
    + (fabPos ? `left:${fabPos.x}px;top:${fabPos.y}px;` : 'right:14px;bottom:150px;');

  const CSS = `
  :host{all:initial}
  *{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
  .pnl{position:fixed;right:12px;bottom:12px;width:min(400px,calc(100vw - 16px));max-height:min(86vh,760px);display:flex;flex-direction:column;background:#fff;color:#222;border:1px solid #e6e1f5;border-radius:16px;box-shadow:0 10px 36px rgba(40,30,90,.22);overflow:hidden;font-size:13px;z-index:2147483002}
  .pnl.hide{display:none}
  .hd{display:flex;align-items:center;gap:8px;padding:10px 12px 8px;border-bottom:1px solid #f0edf8}
  .hd b{font-size:15px;color:#3b2f7a}
  .hd .ver{font-size:11px;color:#9a93b8}
  .hd .room{flex:1;min-width:0;font-size:12px;color:#6f6890;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}
  .x{border:0;background:#f4f2fb;color:#5a5180;width:28px;height:28px;border-radius:8px;font-size:14px;cursor:pointer}
  .tabs{display:flex;gap:4px;padding:6px 10px;background:#faf9fe;border-bottom:1px solid #f0edf8}
  .tabs button{flex:1;border:0;background:transparent;padding:7px 4px;border-radius:9px;font-size:13px;color:#6f6890;cursor:pointer}
  .tabs button.on{background:#fff;color:#3b2f7a;font-weight:700;box-shadow:0 1px 4px rgba(60,40,120,.12)}
  .body{overflow:auto;padding:10px 12px 14px;-webkit-overflow-scrolling:touch}
  section{display:none}
  section.on{display:block}
  .card{background:#faf9fe;border:1px solid #efecf8;border-radius:12px;padding:10px;margin-bottom:10px}
  .card h4{margin:0 0 8px;font-size:13px;color:#3b2f7a}
  label.f{display:block;font-size:12px;color:#5f5880;margin:8px 0 4px}
  label.f small{color:#9a93b8;font-weight:400}
  input[type=text],input[type=password],input[type=number],select,textarea{width:100%;border:1px solid #ddd8ee;border-radius:9px;padding:7px 9px;font-size:13px;background:#fff;color:#222;outline:none}
  textarea{resize:vertical;min-height:54px;line-height:1.45}
  textarea.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
  input:focus,select:focus,textarea:focus{border-color:#8f7ee6;box-shadow:0 0 0 3px rgba(143,126,230,.15)}
  @media (pointer:coarse){input[type=text],input[type=password],input[type=number],select,textarea{font-size:16px}}
  .row{display:flex;gap:8px;align-items:center}
  .row>*{flex:1}
  .seg{display:flex;background:#f1eefb;border-radius:10px;padding:3px;gap:3px}
  .seg button{flex:1;border:0;background:transparent;border-radius:8px;padding:7px 4px;font-size:13px;color:#5f5880;cursor:pointer}
  .seg button.on{background:#fff;color:#3b2f7a;font-weight:700;box-shadow:0 1px 3px rgba(60,40,120,.15)}
  .btn{border:1px solid #ddd8ee;background:#fff;color:#3b2f7a;border-radius:10px;padding:8px 10px;font-size:13px;cursor:pointer;white-space:nowrap}
  .btn.pri{background:#6d5ae6;border-color:#6d5ae6;color:#fff;font-weight:700}
  .btn.pri:disabled{background:#b9b0ee;border-color:#b9b0ee}
  .btn:disabled{opacity:.55;cursor:default}
  .btn.sm{padding:5px 8px;font-size:12px;border-radius:8px}
  .btn.warn{color:#b03a48;border-color:#f0cfd4}
  .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
  .acts .btn{flex:1}
  .st{margin-top:8px;font-size:12px;color:#6f6890;min-height:16px;white-space:pre-wrap;word-break:break-word}
  .st.ok{color:#2f7a4a}.st.err{color:#b03a48}.st.busy{color:#5a49c9}
  .cost{font-size:11.5px;color:#7d769c;margin-top:6px}
  .banner{background:#fff4f4;border:1px solid #f4d4d8;color:#9b2f3c;border-radius:10px;padding:8px 10px;font-size:12px;margin-bottom:10px;white-space:pre-wrap}
  .banner.info{background:#f3f1ff;border-color:#e0dbfa;color:#4a3fa0}
  .result img{width:100%;border-radius:12px;display:block;margin-top:10px;background:#f3f1fa;cursor:zoom-in}
  .sum{font-size:12px;color:#5f5880;margin-top:6px}
  details{margin-top:10px}
  details summary{cursor:pointer;font-size:12.5px;color:#4a3fa0;font-weight:600;padding:4px 0}
  .person{border:1px solid #ebe7f7;background:#fff;border-radius:10px;padding:8px;margin-top:8px}
  .person .ttl{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;color:#3b2f7a}
  .hint{font-size:11.5px;color:#8a84a8;margin-top:4px;line-height:1.45}
  .thumbs{display:flex;gap:6px;margin-top:6px}
  .thumbs div{flex:1;text-align:center;font-size:11px;color:#7d769c}
  .thumbs img,.thumbs .no{width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:8px;background:#f1eefb;display:flex;align-items:center;justify-content:center;font-size:11px;color:#a29cc0}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .grid img{width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:8px;background:#f1eefb;cursor:pointer;display:block}
  .chk{display:flex;align-items:center;gap:6px;font-size:12.5px;color:#4a4466;margin-top:8px}
  .chk input{width:16px;height:16px;accent-color:#6d5ae6}
  input[type=range]{width:100%;accent-color:#6d5ae6}
  .kv{font-size:12px;color:#5f5880;line-height:1.7}
  .view{position:fixed;inset:0;background:rgba(20,16,40,.72);display:none;align-items:center;justify-content:center;flex-direction:column;gap:10px;z-index:2147483003;padding:16px}
  .view.on{display:flex}
  .view img{max-width:100%;max-height:78vh;border-radius:12px}
  .view .acts{width:min(420px,100%)}
  .saved{font-size:11.5px;color:#2f7a4a;margin-left:6px}
  `;

  const opt = (v, t, cur) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${t}</option>`;
  root.innerHTML = `<style>${CSS}</style>
  <div class="pnl hide" role="dialog" aria-label="나냅샷">
    <div class="hd"><b>나냅샷</b><span class="ver">NAI · v${VERSION}</span><span class="room" id="roomName"></span><button class="x" id="close" title="닫기">✕</button></div>
    <div class="tabs">
      <button data-t="draw" class="on">그리기</button><button data-t="room">방 설정</button><button data-t="hist">이력</button><button data-t="set">설정</button>
    </div>
    <div class="body">
      <section data-p="draw" class="on">
        <div id="drawBanner"></div>
        <div class="seg" id="modeSeg">
          <button data-m="scene">장면</button><button data-m="solo-char">캐릭터만</button><button data-m="solo-persona">유저만</button>
        </div>
        <label class="f">읽을 대화 <small>(최근 몇 턴)</small></label>
        <select id="turns">${[1, 2, 3, 5, 8].map(n => opt(n, `최근 ${n}턴`, S.turns)).join('')}</select>
        <label class="f">추가 지시 <small>(이 방에서만 기억 · 한국어로)</small></label>
        <textarea id="extra" placeholder="예: 비 오는 밤 우산 같이 쓰는 장면 / 카야는 검정 슬립 원피스 / 위에서 내려다보는 구도"></textarea>
        <div class="cost" id="cost"></div>
        <div class="acts">
          <button class="btn pri" id="go">🖌️ 그리기</button>
          <button class="btn" id="tagsOnly">태그만 뽑기</button>
          <button class="btn warn" id="cancel" disabled>취소</button>
        </div>
        <div class="st" id="st"></div>
        <div class="result" id="result"></div>
        <details id="edWrap">
          <summary>보낸 프롬프트 보기 · 고쳐서 다시 그리기</summary>
          <label class="f">기본 프롬프트 (Base)</label>
          <textarea class="mono" id="edBase" rows="4"></textarea>
          <div id="edChars"></div>
          <label class="f">네거티브 (UC)</label>
          <textarea class="mono" id="edNeg" rows="3"></textarea>
          <label class="f">시드 <small>(비우면 매번 새로)</small></label>
          <input type="number" id="edSeed" placeholder="랜덤">
          <div class="acts">
            <button class="btn pri" id="edGo">이 프롬프트로 그리기</button>
            <button class="btn" id="edCopy">복사</button>
          </div>
        </details>
      </section>

      <section data-p="room">
        <div id="roomBanner"></div>
        <div class="card">
          <h4>화풍 <span class="saved" id="roomSaved"></span></h4>
          <label class="f">작가 태그 <small>(작태 조합 그대로)</small></label>
          <textarea class="mono" data-r="artistTags" rows="3" placeholder="예: artist:..., 1.2::artist:...::"></textarea>
          <label class="f">항상 넣을 태그 <small>(배경 결·분위기 등, 선택)</small></label>
          <textarea class="mono" data-r="fixedTags" rows="2"></textarea>
        </div>
        <div class="card">
          <h4>등장인물</h4>
          <div class="hint">외형 태그 칸 = 이 사람의 외형 전부(머리·눈·체형 등 안 바뀌는 것만). 옷·표정·동작은 대화를 보고 Codex가 매번 붙여요. 외형 칸이 비어 있으면 Codex가 대화를 보고 외형도 짐작해서 넣어요.</div>
          <div id="people"></div>
          <div class="acts">
            <button class="btn sm" id="addPerson">+ 인물 추가</button>
            <button class="btn sm" id="fillLooks">코냅샷 추가 지시로 외형 채우기</button>
          </div>
          <div class="st" id="fillSt"></div>
        </div>
        <div class="card">
          <h4>이 방 그림 규칙</h4>
          <textarea data-r="roomRules" rows="3" placeholder="한국어로. 예: 승재는 항상 어두운 수트에 보조 지팡이 / 배경은 부산 바닷가 마을"></textarea>
        </div>
        <div class="card">
          <h4>정밀 참조 (Precise Reference)</h4>
          <div class="hint">코냅샷에 이 방 참조사진으로 넣어둔 사진을 씀. 사진 1장당 매번 5 Anlas (오푸스도 추가로 듦).</div>
          <label class="chk"><input type="checkbox" data-ref="on"> 인물 사진 참조 켜기</label>
          <label class="f">장면 모드에서 쓸 사진 <small>(캐릭터만·유저만 모드는 자동)</small></label>
          <select data-ref="sceneSlot">${opt('char', '캐릭터 사진')}${opt('persona', '유저 사진')}</select>
          <div class="hint">장면에 둘이 같이 나오면 참조 얼굴이 둘 다에 섞일 수 있어요. 그럴 땐 캐릭터만/유저만 모드가 안전해요.</div>
          <label class="f">참조 방식</label>
          <select data-ref="type">${opt('character', '캐릭터만 (화풍은 작가 태그)')}${opt('character&style', '캐릭터+화풍')}</select>
          <label class="f">강도 <small id="refStrV"></small></label>
          <input type="range" min="0" max="1" step="0.05" data-ref="strength">
          <div id="fidWrap"><label class="f">충실도 <small id="refFidV"></small> <small>(V4.5만)</small></label>
          <input type="range" min="0" max="1" step="0.05" data-ref="fidelity"></div>
          <label class="chk"><input type="checkbox" data-ref="style"> 화풍 사진도 참조 (+5 Anlas)</label>
          <div class="thumbs" id="thumbs"></div>
        </div>
        <div class="card">
          <h4>다른 방 설정 가져오기</h4>
          <div class="row"><select id="copyFrom"><option value="">불러오는 중…</option></select><button class="btn sm" id="copyGo" style="flex:0 0 auto">가져오기</button></div>
          <div class="hint">작가 태그·외형·규칙·정밀 참조 설정을 복사해요. 이름은 이 방 그대로.</div>
        </div>
      </section>

      <section data-p="hist">
        <div class="row" style="margin-bottom:8px"><div class="kv" id="histInfo">이 방에서 뽑은 그림</div><button class="btn sm" id="histReload" style="flex:0 0 auto">새로고침</button></div>
        <div class="grid" id="grid"></div>
        <div class="acts"><button class="btn sm" id="histMore" style="display:none">더 보기</button></div>
      </section>

      <section data-p="set">
        <div class="card">
          <h4>맥 연결</h4>
          <div class="kv" id="srvInfo">확인 중…</div>
          <label class="f">서버 주소 <small>(비우면 자동: 맥은 이 맥, 나머지는 테일스케일)</small></label>
          <div class="row"><input type="text" id="srvUrl" placeholder="${isMac ? MAC_URL : REMOTE_URL}"><button class="btn sm" id="srvSave" style="flex:0 0 auto">저장</button></div>
        </div>
        <div class="card">
          <h4>NAI 토큰</h4>
          <div class="kv" id="tokInfo"></div>
          <div class="hint">NovelAI 사이트 → 왼쪽 위 톱니(설정) → Account → Get Persistent API Token → 복사해서 아래에 붙여넣기. 토큰은 맥에만 저장되고 브라우저에는 안 남아요. 한 번만 넣으면 모든 기기에서 써요.<br>새 토큰을 받으면 예전 토큰은 못 쓰게 돼요(다른 툴에 넣어둔 게 있으면 그것도 바꿔야 해요).</div>
          <div class="row" style="margin-top:8px"><input type="password" id="tok" placeholder="pst-..." autocomplete="off"><button class="btn sm pri" id="tokSave" style="flex:0 0 auto">맥에 저장</button></div>
          <div class="acts"><button class="btn sm warn" id="tokDel">맥에서 토큰 지우기</button><button class="btn sm" id="tokCheck">Anlas 확인</button></div>
          <div class="st" id="tokSt"></div>
        </div>
        <div class="card">
          <h4>그림 설정 <span class="saved" id="setSaved"></span></h4>
          <div class="hint">모든 기기·모든 방 공통 (맥에 저장)</div>
          <label class="f">모델</label><select data-s="model"></select>
          <label class="f">크기</label><select data-s="size"></select>
          <div class="row">
            <div><label class="f">스텝</label><input type="number" min="1" max="50" data-s="steps"></div>
            <div><label class="f">가이던스</label><input type="number" min="0" max="10" step="0.1" data-s="scale"></div>
          </div>
          <label class="f">샘플러</label>
          <select data-s="sampler">${[['k_euler_ancestral', 'Euler Ancestral (기본)'], ['k_euler', 'Euler'], ['k_dpmpp_2s_ancestral', 'DPM++ 2S Ancestral'], ['k_dpmpp_2m_sde', 'DPM++ 2M SDE'], ['k_dpmpp_2m', 'DPM++ 2M'], ['k_dpmpp_sde', 'DPM++ SDE']].map(([v, t]) => opt(v, t)).join('')}</select>
          <label class="chk"><input type="checkbox" data-s="quality"> 품질 태그 자동 추가 (NAI 기본)</label>
          <label class="chk"><input type="checkbox" data-s="varietyBoost"> 다양성 부스트 (Variety+)</label>
          <label class="f">UC 프리셋 <small>(NAI 기본 = Heavy)</small></label>
          <select data-s="ucPreset">${opt('strong', 'Heavy (기본)')}${opt('light', 'Light')}${opt('human_focus', 'Human Focus')}${opt('none', '없음')}</select>
          <label class="f">추가 네거티브 <small>(비워두면 NAI 기본 그대로)</small></label>
          <textarea class="mono" data-s="extraNegative" rows="2"></textarea>
          <label class="f">장면 태그 최대 개수</label>
          <select data-s="sceneTagCount">${[12, 16, 20, 25, 30].map(n => opt(n, n + '개')).join('')}</select>
          <label class="f">공통 옷 규칙 <small>(모든 방 · Codex가 옷 고를 때 따름)</small></label>
          <textarea data-s="outfitRules" rows="6"></textarea>
        </div>
      </section>
    </div>
  </div>
  <div class="view" id="view"><img id="viewImg" alt=""><div class="acts"><button class="btn" id="viewSave">저장</button><button class="btn" id="viewOpen">새 창</button><button class="btn" id="viewLoad">이 프롬프트 불러오기</button><button class="btn" id="viewClose">닫기</button></div></div>`;

  const $ = sel => root.querySelector(sel);
  const $$ = sel => [...root.querySelectorAll(sel)];
  const pnl = $('.pnl');
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function mount() {
    if (!document.body) return;
    if (!host.isConnected) document.body.appendChild(host);
    if (!fab.isConnected) document.body.appendChild(fab);
  }
  mount();
  setInterval(mount, 2000);

  // ----- 버튼 끌기 / 누르기 -----
  (() => {
    let start = null, moved = false;
    fab.addEventListener('pointerdown', e => {
      const r = fab.getBoundingClientRect();
      start = { x: e.clientX, y: e.clientY, l: r.left, t: r.top }; moved = false;
      try { fab.setPointerCapture(e.pointerId); } catch (_) {}
    });
    fab.addEventListener('pointermove', e => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      const x = Math.max(4, Math.min(innerWidth - 48, start.l + dx)), y = Math.max(4, Math.min(innerHeight - 48, start.t + dy));
      Object.assign(fab.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    });
    fab.addEventListener('pointerup', () => {
      if (!start) return;
      if (moved) { const r = fab.getBoundingClientRect(); ls.set('fab', { x: Math.round(r.left), y: Math.round(r.top) }); }
      else toggle();
      start = null;
    });
    addEventListener('resize', () => {
      const r = fab.getBoundingClientRect();
      if (r.left > innerWidth - 20 || r.top > innerHeight - 20) Object.assign(fab.style, { left: 'auto', top: 'auto', right: '14px', bottom: '150px' });
    });
  })();

  function setFab(state) {
    fab.textContent = state === 'busy' ? '⏳' : state === 'done' ? '✅' : state === 'err' ? '⚠️' : '🖌️';
  }
  function toggle(force) {
    S.open = force ?? !S.open;
    pnl.classList.toggle('hide', !S.open);
    if (S.open) { if (!S.busy) setFab(''); onOpen(); }
  }
  $('#close').onclick = () => toggle(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && S.open) toggle(false); });

  function showTab(t) {
    S.tab = t;
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    $$('section').forEach(s => s.classList.toggle('on', s.dataset.p === t));
    if (t === 'hist') loadHistory(false);
    if (t === 'set') refreshServer(true);
    if (t === 'room') { loadRoomList(); renderThumbs(); }
  }
  $$('.tabs button').forEach(b => { b.onclick = () => showTab(b.dataset.t); });

  function status(el, text, kind) { const e = typeof el === 'string' ? $(el) : el; e.className = 'st' + (kind ? ' ' + kind : ''); e.textContent = text || ''; }

  // ----- 맥 서버 상태 -----
  async function refreshServer(withAnlas) {
    try {
      const j = await api('/nai/status' + (withAnlas ? '?anlas=1' : ''), { timeout: withAnlas ? 15000 : 6000 });
      S.server = { ok: true, nai: true, tokenSet: j.tokenSet, account: j.account || S.server.account, version: j.version, msg: '' };
    } catch (e) {
      let msg = e.message;
      if (e.status === 404) msg = '맥 코냅샷 서버를 한 번 껐다 켜야 나냅샷 기능이 켜져요.\n(맥 터미널 창을 닫고 바탕화면 "코냅샷 서버 켜기" 더블클릭)';
      S.server = { ...S.server, ok: false, nai: false, msg };
    }
    renderServer();
  }
  function renderServer() {
    const sv = S.server;
    const acc = sv.account && sv.account.ok ? `${sv.account.tierName || ''} · Anlas ${Number(sv.account.anlas || 0).toLocaleString()}` : (sv.account && sv.account.error ? `계정 확인 실패: ${sv.account.error}` : '');
    $('#srvInfo').textContent = sv.ok ? `연결됨 ✓ (${serverBase()} · 나냅샷 ${sv.version || ''})` : `연결 안 됨 — ${sv.msg || ''}`;
    $('#tokInfo').textContent = !sv.ok ? '맥 연결부터 확인해주세요.' : sv.tokenSet ? `맥에 저장돼 있음 ✓ ${acc ? '· ' + acc : ''}` : '아직 없음 — 아래에 한 번만 넣어주세요.';
    $('#srvUrl').value = ls.get('server', '') || '';
    const b = $('#drawBanner');
    if (sv.ok === false) b.innerHTML = `<div class="banner">${esc(sv.msg)}</div>`;
    else if (sv.ok && !sv.tokenSet) b.innerHTML = '<div class="banner info">NAI 토큰이 아직 없어요. 설정 탭에서 한 번만 넣어주세요.</div>';
    else b.innerHTML = '';
  }

  // ----- 전체 설정 -----
  async function loadSettings() {
    try { const j = await api('/nai/settings'); S.settings = j.settings; ls.set('settings', j.settings); }
    catch (_) { S.settings = S.settings || ls.get('settings', null); }
    renderSettings(); renderCost();
  }
  function renderSettings() {
    const st = S.settings; if (!st) return;
    $('[data-s="model"]').innerHTML = MODELS.map(([v, t]) => opt(v, t, st.model)).join('');
    $('[data-s="size"]').innerHTML = Object.entries(SIZES).map(([k, v]) => opt(k, v[2], st.size)).join('');
    $$('[data-s]').forEach(el => {
      const k = el.dataset.s, v = st[k];
      if (el.type === 'checkbox') el.checked = !!v; else if (k !== 'model' && k !== 'size') el.value = v ?? '';
    });
    $('#fidWrap').style.display = isV5(st.model) ? 'none' : '';
  }
  let setTimer = null;
  $$('[data-s]').forEach(el => {
    const ev = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      if (!S.settings) return;
      const k = el.dataset.s;
      S.settings[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' || k === 'sceneTagCount' ? Number(el.value) : el.value;
      $('#fidWrap').style.display = isV5(S.settings.model) ? 'none' : '';
      renderCost();
      $('#setSaved').textContent = '저장 중…';
      clearTimeout(setTimer);
      setTimer = setTimeout(async () => {
        try { const j = await api('/nai/settings', { method: 'POST', body: { settings: S.settings } }); S.settings = j.settings; ls.set('settings', j.settings); $('#setSaved').textContent = '저장됨 ✓'; }
        catch (e) { $('#setSaved').textContent = '저장 실패: ' + e.message; }
      }, 900);
    });
  });
  $('#srvSave').onclick = () => { ls.set('server', $('#srvUrl').value.trim()); refreshServer(true); loadSettings(); };
  $('#tokSave').onclick = async () => {
    const token = $('#tok').value.trim();
    if (!token) return status('#tokSt', '토큰을 붙여넣어 주세요.', 'err');
    status('#tokSt', '맥에 저장하는 중…', 'busy');
    try {
      const j = await api('/nai/token', { method: 'POST', body: { token }, timeout: 20000 });
      $('#tok').value = '';
      S.server.tokenSet = true; S.server.account = j.account || null;
      status('#tokSt', '저장했어요 ✓ 이제 모든 기기에서 그릴 수 있어요.', 'ok');
    } catch (e) { status('#tokSt', e.message, 'err'); }
    renderServer();
  };
  $('#tokDel').onclick = async () => {
    if (!confirm('맥에 저장된 NAI 토큰을 지울까요?')) return;
    try { await api('/nai/token', { method: 'POST', body: { token: '' } }); S.server.tokenSet = false; S.server.account = null; status('#tokSt', '지웠어요.', 'ok'); }
    catch (e) { status('#tokSt', e.message, 'err'); }
    renderServer();
  };
  $('#tokCheck').onclick = () => refreshServer(true);

  // ----- 방 설정 -----
  const emptyRoom = () => ({ name: '', artistTags: '', fixedTags: '', roomRules: '', people: [{ key: 'char', name: '', gender: 'boy', looks: '', uc: '' }, { key: 'persona', name: '', gender: 'girl', looks: '', uc: '' }], ref: { on: false, sceneSlot: 'char', type: 'character', strength: 1, fidelity: 1, style: false } });
  async function loadRoom(room) {
    S.roomLoading = true;
    S.roomCfg = ls.get('room:' + room, null) || emptyRoom();
    renderRoom();
    try {
      const j = await api('/nai/room?roomId=' + room);
      if (roomIdNow() !== room) return;
      S.roomExists = j.exists;
      S.roomCfg = j.room;
      if (!j.exists) {
        const info = await fetchRoomInfo(room);
        if (roomIdNow() !== room) return;
        if (info) {
          S.roomCfg.name = info.plotName || '';
          if (info.charName) S.roomCfg.people[0].name = info.charName;
          if (info.personaName) S.roomCfg.people[1].name = info.personaName;
          if (info.charName || info.personaName) saveRoomSoon(0);
        }
      }
      ls.set('room:' + room, S.roomCfg);
      $('#roomBanner').innerHTML = '';
    } catch (e) {
      $('#roomBanner').innerHTML = `<div class="banner">방 설정을 맥에서 못 불러왔어요 — ${esc(e.message)}</div>`;
    } finally {
      S.roomLoading = false;
      renderRoom(); renderCost();
    }
  }
  function personHtml(p, i) {
    const title = p.key === 'char' ? '캐릭터' : p.key === 'persona' ? '유저 (휄소)' : `추가 인물 ${p.key.replace('extra', '')}`;
    return `<div class="person" data-i="${i}">
      <div class="ttl"><span>${title}</span>${/^extra/.test(p.key) ? `<button class="btn sm warn" data-del="${i}">빼기</button>` : ''}</div>
      <div class="row"><div><label class="f">이름</label><input type="text" data-p="name" value="${esc(p.name)}"></div>
      <div style="flex:0 0 92px"><label class="f">성별</label><select data-p="gender">${opt('boy', '남', p.gender)}${opt('girl', '여', p.gender)}${opt('other', '기타', p.gender)}</select></div></div>
      <label class="f">외형 태그 <small>(이 칸 전체가 외형)</small></label>
      <textarea class="mono" data-p="looks" rows="3" placeholder="${p.gender === 'girl' ? '예: brown hair, bob cut, brown eyes, slender' : '예: black hair, short hair, grey eyes, tall male, mature male'}">${esc(p.looks)}</textarea>
      <details><summary>이 인물만 빼고 싶은 태그 (캐릭터 네거티브)</summary><textarea class="mono" data-p="uc" rows="2">${esc(p.uc)}</textarea></details>
    </div>`;
  }
  function renderRoom() {
    const r = S.roomCfg; if (!r) return;
    $('#roomName').textContent = r.name || (S.room ? '방 ' + S.room.slice(0, 8) : '채팅방 밖');
    $$('[data-r]').forEach(el => { if (root.activeElement !== el) el.value = r[el.dataset.r] || ''; });
    if (!root.activeElement || !root.activeElement.closest || !root.activeElement.closest('#people')) $('#people').innerHTML = r.people.map(personHtml).join('');
    const ref = r.ref || {};
    $$('[data-ref]').forEach(el => { const k = el.dataset.ref; if (el.type === 'checkbox') el.checked = !!ref[k]; else el.value = ref[k] ?? ''; });
    $('#refStrV').textContent = Number(ref.strength ?? 1).toFixed(2);
    $('#refFidV').textContent = Number(ref.fidelity ?? 1).toFixed(2);
    $('#addPerson').disabled = r.people.length >= 5;
  }
  let roomTimer = null;
  function saveRoomSoon(delay = 900) {
    const room = S.room; if (!room || !S.roomCfg) return;
    ls.set('room:' + room, S.roomCfg);
    $('#roomSaved').textContent = '저장 중…';
    clearTimeout(roomTimer);
    roomTimer = setTimeout(async () => {
      try {
        const j = await api('/nai/room', { method: 'POST', body: { roomId: room, room: S.roomCfg } });
        if (room === S.room) { S.roomExists = true; $('#roomSaved').textContent = '저장됨 ✓ (모든 기기)'; }
      } catch (e) { $('#roomSaved').textContent = '저장 실패: ' + e.message; }
    }, delay);
  }
  $$('[data-r]').forEach(el => el.addEventListener('input', () => { if (!S.roomCfg) return; S.roomCfg[el.dataset.r] = el.value; saveRoomSoon(); }));
  $$('[data-ref]').forEach(el => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
    if (!S.roomCfg) return;
    const k = el.dataset.ref;
    S.roomCfg.ref[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
    $('#refStrV').textContent = Number(S.roomCfg.ref.strength ?? 1).toFixed(2);
    $('#refFidV').textContent = Number(S.roomCfg.ref.fidelity ?? 1).toFixed(2);
    renderCost(); saveRoomSoon();
  }));
  $('#people').addEventListener('input', e => {
    const el = e.target, box = el.closest('.person'); if (!box || !el.dataset.p || !S.roomCfg) return;
    S.roomCfg.people[Number(box.dataset.i)][el.dataset.p] = el.value; saveRoomSoon();
  });
  $('#people').addEventListener('change', e => {
    const el = e.target, box = el.closest('.person'); if (!box || el.dataset.p !== 'gender' || !S.roomCfg) return;
    S.roomCfg.people[Number(box.dataset.i)].gender = el.value; saveRoomSoon();
  });
  $('#people').addEventListener('click', e => {
    const b = e.target.closest('[data-del]'); if (!b || !S.roomCfg) return;
    const i = Number(b.dataset.del), p = S.roomCfg.people[i];
    if ((p.name || p.looks) && !confirm(`"${p.name || '추가 인물'}"을(를) 뺄까요?`)) return;
    S.roomCfg.people.splice(i, 1);
    let n = 1; S.roomCfg.people.forEach(x => { if (/^extra/.test(x.key)) x.key = 'extra' + (n++); });
    $('#people').innerHTML = S.roomCfg.people.map(personHtml).join(''); saveRoomSoon();
  });
  $('#addPerson').onclick = () => {
    if (!S.roomCfg || S.roomCfg.people.length >= 5) return;
    const n = S.roomCfg.people.filter(p => /^extra/.test(p.key)).length + 1;
    S.roomCfg.people.push({ key: 'extra' + n, name: '', gender: 'boy', looks: '', uc: '' });
    $('#people').innerHTML = S.roomCfg.people.map(personHtml).join(''); saveRoomSoon();
  };
  $('#fillLooks').onclick = async () => {
    const room = S.room; if (!room || !S.roomCfg) return;
    let text = '';
    try { text = localStorage.getItem(C2I_ROOM_EXTRA + room) || ''; } catch (_) {}
    if (!text.trim()) return status('#fillSt', '이 방 코냅샷 "추가 지시" 칸이 비어 있어요. 코냅샷에서 먼저 채워두면 그걸 보고 외형 태그를 만들어요.', 'err');
    const sources = S.roomCfg.people.filter(p => p.name || p.key === 'char' || p.key === 'persona').map(p => ({ key: p.key, name: p.name, gender: p.gender }));
    status('#fillSt', '맥 Codex가 코냅샷 추가 지시를 읽고 외형 태그 만드는 중…', 'busy');
    $('#fillLooks').disabled = true;
    try {
      const j = await api('/nai/tags', { method: 'POST', body: { roomId: room, room: S.roomCfg, mode: 'appearance', sources, text }, timeout: 300000 });
      const done = [];
      for (const c of j.result.characters || []) {
        const p = S.roomCfg.people.find(x => x.key === c.key); if (!p || !c.tags) continue;
        if (p.looks && p.looks !== c.tags && !confirm(`${p.name || p.key} 외형 태그가 이미 있어요. 바꿀까요?\n\n지금: ${p.looks}\n\n새로: ${c.tags}`)) continue;
        p.looks = c.tags; done.push(p.name || p.key);
      }
      $('#people').innerHTML = S.roomCfg.people.map(personHtml).join('');
      if (done.length) { saveRoomSoon(0); status('#fillSt', `채웠어요: ${done.join(', ')} — 확인하고 필요하면 고쳐주세요.`, 'ok'); }
      else status('#fillSt', '바꾼 게 없어요.', '');
    } catch (e) { status('#fillSt', e.message, 'err'); }
    finally { $('#fillLooks').disabled = false; }
  };
  async function loadRoomList() {
    const sel = $('#copyFrom');
    try {
      const j = await api('/nai/rooms');
      const list = j.rooms.filter(r => r.roomId !== S.room);
      sel.innerHTML = list.length ? '<option value="">방 고르기</option>' + list.map(r => opt(r.roomId, esc(r.name || r.charName || r.roomId.slice(0, 8)))).join('') : '<option value="">저장된 다른 방 없음</option>';
    } catch (_) { sel.innerHTML = '<option value="">맥 연결 안 됨</option>'; }
  }
  $('#copyGo').onclick = async () => {
    const from = $('#copyFrom').value; if (!from || !S.roomCfg) return;
    if (!confirm('그 방의 작가 태그·외형·규칙·정밀 참조 설정으로 이 방 설정을 덮어쓸까요?')) return;
    try {
      const j = await api('/nai/room?roomId=' + from);
      const src = j.room;
      const keepNames = S.roomCfg.people.map(p => [p.key, p.name]);
      S.roomCfg = { ...src, name: S.roomCfg.name, people: src.people.map(p => ({ ...p, name: (keepNames.find(k => k[0] === p.key) || [])[1] || p.name })) };
      renderRoom(); $('#people').innerHTML = S.roomCfg.people.map(personHtml).join(''); saveRoomSoon(0);
    } catch (e) { alert(e.message); }
  };
  const thumbUrls = [];
  async function renderThumbs() {
    const room = S.room, box = $('#thumbs');
    if (!room) { box.innerHTML = ''; return; }
    thumbUrls.splice(0).forEach(u => URL.revokeObjectURL(u));
    box.innerHTML = ['char', 'persona', 'style'].map(s => `<div><span class="no" id="th-${s}">…</span>${s === 'char' ? '캐릭터' : s === 'persona' ? '유저' : '화풍'}</div>`).join('');
    for (const slot of ['char', 'persona', 'style']) {
      let b = null; try { b = await sbBlob(room, slot); } catch (_) {}
      if (room !== S.room) return;
      const el = $('#th-' + slot); if (!el) continue;
      if (b) { const u = URL.createObjectURL(b); thumbUrls.push(u); el.outerHTML = `<img src="${u}" alt="">`; }
      else el.textContent = '사진 없음';
    }
  }

  // ----- 비용 표시 -----
  function renderCost() {
    const st = S.settings, r = S.roomCfg; if (!st) return;
    const [w, h] = SIZES[st.size] || SIZES.portrait;
    const free = w * h <= 1048576 && st.steps <= 28;
    const refs = (r?.ref?.on ? 1 : 0) + (r?.ref?.style ? 1 : 0);
    const parts = [free ? (isV5(st.model) ? '오푸스 무료 (V5는 사용량 한도 안에서)' : '오푸스 무료') : 'Anlas 듦 (크기·스텝이 무료 기준 넘음)'];
    if (refs) parts.push(`정밀 참조 +${refs * 5} Anlas`);
    $('#cost').textContent = `예상: ${parts.join(' · ')} · ${MODELS.find(m => m[0] === st.model)?.[1] || st.model} · ${SIZES[st.size]?.[2] || ''}`;
  }

  // ----- 그리기 -----
  const segBtns = $$('#modeSeg button');
  const renderMode = () => segBtns.forEach(b => b.classList.toggle('on', b.dataset.m === S.mode));
  segBtns.forEach(b => { b.onclick = () => { S.mode = b.dataset.m; ls.set('mode', S.mode); renderMode(); }; });
  renderMode();
  $('#turns').onchange = e => { S.turns = Number(e.target.value); ls.set('turns', S.turns); };
  $('#extra').addEventListener('input', e => { if (S.room) ls.set('extra:' + S.room, e.target.value); });

  function setBusy(on, text) {
    S.busy = on;
    $('#go').disabled = on; $('#tagsOnly').disabled = on; $('#edGo').disabled = on; $('#cancel').disabled = !on;
    clearInterval(S.timer);
    if (on) {
      S.startedAt = Date.now(); setFab('busy');
      const tick = () => status('#st', `${S.busyText || text} · ${((Date.now() - S.startedAt) / 1000).toFixed(0)}초`, 'busy');
      S.busyText = text; tick(); S.timer = setInterval(tick, 1000);
    }
  }
  const busyStep = t => { S.busyText = t; };
  $('#cancel').onclick = () => { S.ctrl?.abort(); };

  function renderEditor(prompt, seed) {
    $('#edBase').value = prompt.base;
    $('#edNeg').value = prompt.negative;
    $('#edSeed').value = seed || '';
    $('#edChars').innerHTML = (prompt.characters || []).map((c, i) => `<label class="f">인물 ${i + 1} <small>${esc(c.name)}</small></label><textarea class="mono" data-ci="${i}" rows="3">${esc(c.prompt)}</textarea><input type="hidden" data-cu="${i}" value="${esc(c.uc || '')}">`).join('');
  }
  function editorPrompt() {
    return {
      base: $('#edBase').value, negative: $('#edNeg').value,
      characters: $$('#edChars textarea[data-ci]').map(t => ({ prompt: t.value, uc: ($(`[data-cu="${t.dataset.ci}"]`) || {}).value || '', name: '' })).filter(c => c.prompt.trim()),
      summary: S.last?.prompt?.summary || '',
    };
  }
  function showResult(url, meta) {
    $('#result').innerHTML = `<img src="${esc(url)}" alt="나냅샷 결과"><div class="sum">${esc(meta.summary || '')}</div>
      <div class="acts"><button class="btn sm" id="rSave">저장</button><button class="btn sm" id="rOpen">새 창</button><button class="btn sm" id="rAgain">새 시드로 다시</button></div>`;
    $('#result img').onclick = () => openView(url, null);
    $('#rSave').onclick = () => saveImage(url, meta.filename || 'naisnap.png');
    $('#rOpen').onclick = () => window.open(url, '_blank');
    $('#rAgain').onclick = () => { $('#edSeed').value = ''; drawPrompt(editorPrompt()); };
  }
  async function saveImage(url, name) {
    try {
      const b = await (await fetch(url)).blob();
      const u = URL.createObjectURL(b);
      const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 8000);
    } catch (_) { window.open(url, '_blank'); }
  }

  async function ensureReady() {
    const room = roomIdNow();
    if (!room) throw new Error('채팅방 안에서 눌러주세요.');
    if (room !== S.room) await onRoomChange();
    if (!S.settings) await loadSettings();
    if (!S.settings) throw new Error('맥 서버에서 설정을 못 받았어요. 설정 탭에서 연결을 확인해주세요.');
    if (!S.roomCfg) throw new Error('방 설정을 불러오는 중이에요. 잠깐 뒤에 다시 눌러주세요.');
    return room;
  }

  async function runDraw(tagsOnly) {
    if (S.busy) return;
    let room;
    try { room = await ensureReady(); } catch (e) { return status('#st', e.message, 'err'); }
    S.ctrl = new AbortController();
    setBusy(true, '대화 읽는 중');
    try {
      const records = pickTurns(await readRecords(), S.turns);
      const extra = $('#extra').value.trim();
      if (!records.length && !extra) throw new Error('대화를 못 읽었어요. 채팅 화면이 보이는 상태에서 다시 눌러주세요. (코냅샷 프로필 다리 스크립트가 켜져 있어야 해요)');
      busyStep('맥 Codex가 태그 뽑는 중');
      const t = await api('/nai/tags', { method: 'POST', body: { roomId: room, room: S.roomCfg, mode: S.mode, records, extra }, signal: S.ctrl.signal, timeout: 300000 });
      if (!t.result.characters.length && S.mode !== 'scene') throw new Error('인물을 못 정했어요. 다시 눌러주세요.');
      const prompt = assemble(t.result);
      S.last = { prompt, tags: t.result, tagSec: (t.elapsedMs / 1000).toFixed(1) };
      renderEditor(prompt, '');
      if (tagsOnly) {
        $('#edWrap').open = true;
        setBusy(false); setFab(S.open ? '' : 'done');
        return status('#st', `태그 완료 (${S.last.tagSec}초) — 아래 프롬프트를 고친 뒤 "이 프롬프트로 그리기"\n${prompt.summary}`, 'ok');
      }
      await generate(room, prompt, undefined);
    } catch (e) {
      setBusy(false); setFab(S.open ? '' : 'err');
      status('#st', e.message, 'err');
    }
  }
  async function drawPrompt(prompt) {
    if (S.busy) return;
    let room;
    try { room = await ensureReady(); } catch (e) { return status('#st', e.message, 'err'); }
    if (!String(prompt.base || '').trim()) return status('#st', '기본 프롬프트가 비어 있어요. 먼저 "그리기"나 "태그만 뽑기"를 눌러주세요.', 'err');
    S.ctrl = new AbortController();
    setBusy(true, '준비 중');
    try {
      const seed = Number($('#edSeed').value) || undefined;
      S.last = { ...(S.last || {}), prompt };
      await generate(room, prompt, seed);
    } catch (e) {
      setBusy(false); setFab(S.open ? '' : 'err');
      status('#st', e.message, 'err');
    }
  }
  async function generate(room, prompt, seed) {
    let refs = [], missing = [];
    if (S.roomCfg?.ref?.on || S.roomCfg?.ref?.style) {
      busyStep('참조사진 준비 중');
      ({ refs, missing } = await gatherRefs(room, S.mode));
    }
    busyStep('NAI가 그리는 중');
    const g = await api('/nai/generate', {
      method: 'POST', signal: S.ctrl.signal, timeout: 300000,
      body: { roomId: room, base: prompt.base, negative: prompt.negative, characters: prompt.characters.map(c => ({ prompt: c.prompt, uc: c.uc })), seed, refs, summary: prompt.summary },
    });
    const url = serverBase() + g.imageUrl;
    S.last = { ...(S.last || {}), url, seed: g.seed, filename: g.filename };
    showResult(url, { summary: prompt.summary, filename: g.filename });
    $('#edSeed').placeholder = `랜덤 (방금: ${g.seed})`;
    setBusy(false); setFab(S.open ? '' : 'done');
    const sec = ((Date.now() - S.startedAt) / 1000).toFixed(1);
    status('#st', `완료 · ${sec}초${S.last.tagSec ? ` (태그 ${S.last.tagSec}초)` : ''} · 시드 ${g.seed}${g.refCount ? ` · 정밀 참조 ${g.refCount}장` : ''}${missing.length ? `\n참조사진 없음: ${missing.join(', ')} (코냅샷에서 이 방 참조사진을 넣어주세요)` : ''}`, missing.length ? '' : 'ok');
    if (S.tab === 'hist') loadHistory(false);
  }
  $('#go').onclick = () => runDraw(false);
  $('#tagsOnly').onclick = () => runDraw(true);
  $('#edGo').onclick = () => drawPrompt(editorPrompt());
  $('#edCopy').onclick = async () => {
    const p = editorPrompt();
    const text = [`[Base]\n${p.base}`, ...p.characters.map((c, i) => `[인물 ${i + 1}]\n${c.prompt}`), `[UC]\n${p.negative}`].join('\n\n');
    try { await navigator.clipboard.writeText(text); status('#st', '프롬프트를 복사했어요.', 'ok'); } catch (_) { status('#st', '복사 실패 — 직접 선택해서 복사해주세요.', 'err'); }
  };

  // ----- 이력 -----
  async function loadHistory(more) {
    const room = S.room;
    if (!room) { $('#grid').innerHTML = ''; $('#histInfo').textContent = '채팅방 안에서 볼 수 있어요.'; return; }
    try {
      const before = more && S.history.length ? S.history[S.history.length - 1].createdAt : 0;
      const j = await api(`/nai/history?roomId=${room}&limit=30${before ? '&before=' + before : ''}`);
      if (room !== S.room) return;
      S.history = more ? S.history.concat(j.items) : j.items;
      S.historyMore = j.hasMore;
      $('#histInfo').textContent = `이 방에서 뽑은 그림 ${j.total}장`;
      $('#grid').innerHTML = S.history.map((it, i) => `<img loading="lazy" data-h="${i}" src="${esc(serverBase() + it.imagePath)}" alt="">`).join('');
      $('#histMore').style.display = S.historyMore ? '' : 'none';
    } catch (e) { $('#histInfo').textContent = '이력을 못 불러왔어요 — ' + e.message; }
  }
  $('#grid').addEventListener('click', e => { const im = e.target.closest('[data-h]'); if (im) { const it = S.history[Number(im.dataset.h)]; openView(serverBase() + it.imagePath, it); } });
  $('#histReload').onclick = () => loadHistory(false);
  $('#histMore').onclick = () => loadHistory(true);
  let viewItem = null;
  function openView(url, item) {
    viewItem = { url, item };
    $('#viewImg').src = url;
    $('#viewLoad').style.display = item ? '' : 'none';
    $('#view').classList.add('on');
  }
  $('#viewClose').onclick = () => $('#view').classList.remove('on');
  $('#view').addEventListener('click', e => { if (e.target.id === 'view') $('#view').classList.remove('on'); });
  $('#viewOpen').onclick = () => viewItem && window.open(viewItem.url, '_blank');
  $('#viewSave').onclick = () => viewItem && saveImage(viewItem.url, viewItem.item?.filename || 'naisnap.png');
  $('#viewLoad').onclick = () => {
    const it = viewItem?.item; if (!it) return;
    S.last = { prompt: { base: it.base, negative: it.negative, characters: (it.characters || []).map(c => ({ ...c, name: '' })), summary: it.summary } };
    renderEditor(S.last.prompt, it.seed);
    $('#view').classList.remove('on'); showTab('draw'); $('#edWrap').open = true;
    status('#st', `이력의 프롬프트를 불러왔어요 (시드 ${it.seed}). 고친 뒤 "이 프롬프트로 그리기"`, 'ok');
  };

  // ----- 방 바뀜 / 패널 열림 -----
  async function onRoomChange() {
    const room = roomIdNow();
    if (room === S.room) return;
    S.room = room; S.roomCfg = null; S.history = [];
    $('#extra').value = room ? ls.get('extra:' + room, '') : '';
    $('#result').innerHTML = ''; status('#st', '');
    if (!room) { $('#roomName').textContent = '채팅방 밖'; return; }
    await loadRoom(room);
    if (S.tab === 'room') { renderThumbs(); loadRoomList(); }
    if (S.tab === 'hist') loadHistory(false);
  }
  let firstOpen = true;
  function onOpen() {
    onRoomChange();
    if (firstOpen || S.server.ok !== true) { refreshServer(false); loadSettings(); firstOpen = false; }
    renderCost();
  }
  setInterval(() => { if (roomIdNow() !== S.room && (S.open || S.room)) onRoomChange(); }, 1000);
})();
