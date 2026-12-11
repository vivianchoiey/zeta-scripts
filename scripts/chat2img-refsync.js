// ==UserScript==
// @name         Chat2Img 참조사진·설정 방별 동기화
// @namespace    zeta-local
// @version      1.6.1
// @description  방 들어올 때 프로필 사진 자동 불러오기 + Chat2Img-Codex 참조사진(캐릭터·유저·스타일)과 생성 설정을 방마다 Supabase에 저장해 폰·윈도우·맥 어디서든 자동으로 채움 + 아이폰 사진 넣기 오류 보정
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @run-at       document-idle
// @inject-into  page
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // ===== 설정: Supabase 프로젝트 정보 (Project Settings → API) =====
  const SUPABASE_URL = 'https://jipedgzecalohcojanvr.supabase.co';   // 예: https://abcdefgh.supabase.co
  const SUPABASE_KEY = 'sb_publishable_qbBFHHcybnNPVKMNTWU_eA_XuY5-ZDx';   // anon public key
  const BUCKET = 'c2d';
  const MAX_SIDE = 1600;     // 올릴 때 긴 변 최대 픽셀 (아이폰 사진 용량 줄이기)
  // ================================================================

(() => {
    if (window.__C2I_REFSYNC__) return;
    const SB_URL = SUPABASE_URL.replace(/\/+$/, '');
    const SB_KEY = SUPABASE_KEY;


    const SLOTS = ['char', 'persona', 'style'];
    const cloudOn = !!(SB_URL && SB_KEY);
    const log = (...a) => console.log('[C2I 참조사진 동기화]', ...a);
    const toast = (msg, bad) => {
      try {
        let t = document.getElementById('c2i-refsync-toast');
        if (!t) { t = document.createElement('div'); t.id = 'c2i-refsync-toast'; document.body.appendChild(t); }
        t.textContent = '참조사진 동기화: ' + msg;
        t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147483647;padding:8px 14px;border-radius:12px;font:600 13px/1.4 -apple-system,sans-serif;box-shadow:0 4px 14px #0003;max-width:90vw;' + (bad ? 'background:#ffe5e5;color:#9b1c1c;' : 'background:#eef6ee;color:#1d5c2e;');
        clearTimeout(t._h); t._h = setTimeout(() => t.remove(), bad ? 8000 : 3000);
      } catch (e) {}
    };
    const headers = (extra = {}) => (/^sb_/.test(SB_KEY) ? { apikey: SB_KEY, ...extra } : { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, ...extra });

    const roomId = () => (location.pathname.match(/\/rooms\/([0-9a-f-]{20,})/i) || [])[1] || null;
    const objPath = (room, slot) => room + '/' + slot + '.jpg';
    const panel = () => document.getElementById('chat2img-codex-root')?.shadowRoot || null;

    // 사진 줄이기 (JPEG, 긴 변 MAX_SIDE)
    const shrink = (file) => new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        if (s === 1 && file.type === 'image/jpeg' && file.size < 1.5e6) { URL.revokeObjectURL(url); return resolve(file); }
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => resolve(b ? new File([b], (file.name || 'ref').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : file), 'image/jpeg', 0.9);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });

    // 덮어쓰기 전에 원래 사진을 room/backup/slot-시간.jpg 로 복사해 둠 (잘못 바꿔도 되살릴 수 있게)
    const backup = async (room, slot) => {
      try {
        await fetch(SB_URL + '/storage/v1/object/copy', { method: 'POST', headers: headers({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ bucketId: BUCKET, sourceKey: objPath(room, slot), destinationKey: room + '/backup/' + slot + '-' + Date.now() + '.jpg' }) });
      } catch (e) {}
    };
    const upload = async (room, slot, file, name) => {
      if (!cloudOn || !room) return;
      if (!name) await backup(room, slot);
      try {
        const r = await fetch(SB_URL + '/storage/v1/object/' + BUCKET + '/' + (name ? room + '/' + name : objPath(room, slot)), {
          method: 'POST', headers: headers({ 'x-upsert': 'true', 'Content-Type': 'image/jpeg', 'cache-control': 'no-cache' }), body: file
        });
        if (r.ok) { log('업로드 완료', name || slot); if (!name) { toast('저장 완료 (' + slot + ')'); mem[room] = mem[room] || {}; mem[room][slot] = file; mem[room]['cleared_' + slot] = false; } } else { const tx = await r.text().catch(() => ''); log('업로드 실패', r.status, tx); toast('저장 실패 ' + r.status + ' ' + tx.slice(0, 80), true); }
      } catch (e) { log('업로드 오류', e); toast('저장 실패: 연결 차단됨 (' + (e && e.message || e) + ')', true); }
    };
    // 지우기(X)를 눌러도 클라우드 사진은 절대 지우지 않음 — 지금 화면에서만 빠지고, 다시 들어오면 되살아남
    const remove = async (room, slot) => { log('지우기: 클라우드 사진은 보존', room, slot); if (mem[room]) mem[room]['cleared_' + slot] = true; };
    const mem = {};   // 방별로 받아 둔 사진 (화면에서 빠지면 다시 채움)
    // 받기: 네트워크가 잠깐 끊겨도 3번까지 다시 시도 (없는 사진이면 바로 null)
    const download = async (room, slot, name) => {
      if (!cloudOn || !room) return null;
      for (let k = 0; k < 3; k++) {
        try {
          const r = await fetch(SB_URL + '/storage/v1/object/' + BUCKET + '/' + (name ? room + '/' + name : objPath(room, slot)) + '?t=' + Date.now(), { headers: headers(), cache: 'no-store' });
          if (r.status === 400 || r.status === 404) return null;
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const b = await r.blob();
          if (!b.size) return null;
          return new File([b], slot + '.jpg', { type: 'image/jpeg' });
        } catch (e) { await new Promise(r => setTimeout(r, 1200 * (k + 1))); }
      }
      return null;
    };


    // ---- 새 방 기본 고정 프롬프트 ----
    const zetaTokens = () => { const out = []; const add = v => { const m = String(v || '').match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g); if (m) m.forEach(t => { if (!out.includes(t)) out.push(t); }); };
      try { for (let i = 0; i < localStorage.length; i++) add(localStorage.getItem(localStorage.key(i))); } catch (e) {}
      try { add(decodeURIComponent(document.cookie)); } catch (e) {} return out; };
    const roomNames = async (room) => {
      const auths = []; if (window.__ZETA_AUTH__) auths.push(window.__ZETA_AUTH__); zetaTokens().forEach(t => auths.push('Bearer ' + t)); auths.push('');
      for (const a of auths.slice(0, 5)) {
        try {
          const r = await fetch('https://api.zeta-ai.io/v1/rooms/' + room, { headers: a ? { authorization: a } : {}, credentials: 'include' });
          if (!r.ok) continue;
          const plot = (await r.json())?.plot || {};
          const nm = (arr) => String((arr || []).map(c => c && (c.name || c.displayName || c.nickname)).find(x => typeof x === 'string' && x.replace(/[\u3164\s]/g, '')) || '').replace(/\u3164/g, '').trim();
          return { char: nm(plot.characters) || String(plot.name || '').replace(/\u3164/g, '').trim(), persona: nm(plot.chatProfiles) };
        } catch (e) {}
      }
      let c = ''; try { c = localStorage.getItem('wa-cn:' + room) || ''; } catch (e) {}
      return { char: c, persona: '' };
    };
    const KAYA_BLOCK = '[최카야]\n- 170cm의 날씬하고 가녀린 체형. 새하얀 피부.\n- 얼굴은 유저 참고 사진대로 그린다.\n- 헤이즐넛색 눈. 웃을 때 양쪽 볼에 깊은 보조개가 들어가고 반달 눈웃음을 짓는다. 웃지 않을 때는 차가워 보이는 얼굴.\n- 의상은 장면에 맞게 그리되, 심플하고 깔끔한데 옷 잘 입는 프렌치시크·매니시 결로 그린다(크리스탈, 김나영, 미우미우 느낌). 시크한 부츠가 어울린다(앞코 뾰족한 부츠는 제외).\n- 카야 의상 금지: 러블리·청순 룩, 프릴·리본·레이스, 터틀넥+펑퍼짐한 롱스커트, 버킷햇, 볼캡, 블루종, 데님 재킷·데님 베스트·아가일 베스트, 진청을 제외한 연청·중청 데님.';
    const bat = (w) => { const c = String(w || '').trim().slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
    const ida = (w) => w + (bat(w) ? '이다' : '다'), gwa = (w) => w + (bat(w) ? '과' : '와');
    const buildDefaultPrompt = (charName, personaName) => {
      personaName = String(personaName || '').replace(/[\u3164\s]/g, ' ').trim(); if (/\{\{\s*user\s*\}\}/i.test(personaName)) personaName = '';
      const isKaya = !personaName || /카야/.test(personaName);
      const userName = isKaya ? '최카야' : personaName;
      const userBlock = isKaya ? KAYA_BLOCK : '[' + userName + ']\n- 얼굴은 유저 참고 사진대로 그린다.\n- 의상은 장면에 맞게 그린다.';
      const short = isKaya ? '카야' : userName;
      return '일본 만화·웹툰풍 컬러 일러스트. 깔끔하고 가는 검은 펜 선, 머리카락과 옷 주름에 잉크 해칭 선을 넣는다. 채색은 평평한 셀 채색에 부드러운 그림자, 따뜻하고 차분한 톤(아이보리·베이지·연한 우드톤). 볼과 코끝, 귀에 붉은 홍조를 넣는다. 머리카락은 까칠하거나 부스스하지 않게, 매끄럽고 윤기 있게 그린다. 사실적인 3D·실사 느낌은 금지.\n- 인체 비율은 성인 체형에 맞게 자연스럽게 표현하되 얼굴이나 턱의 길이는 과장하지 않는다. 인체오류 절대 금지, 손가락 오류 금지.\n\n'
        + '[참고 사진]\n- 캐릭터 참고 사진은 ' + ida(charName) + '.\n- 유저 참고 사진은 ' + ida(userName) + '.\n- 참고 사진은 얼굴, 머리 모양, 머리색, 눈 색을 확인하는 용도로만 사용한다. 사진 속 옷, 포즈, 구도, 배경, 머리카락의 거친 질감은 절대 따라 그리지 않는다.\n\n'
        + '[' + charName + ']\n- 얼굴은 캐릭터 참고 사진대로 그린다.\n- 의상은 장면에 맞게 그린다.\n\n'
        + userBlock + '\n\n'
        + '[두 사람]\n- 남성의 두상은 여성보다 약간 크게, 여성의 얼굴과 머리는 남성보다 작게 그린다. 원근감 때문에 여성의 머리가 더 커 보이지 않도록 한다.\n\n'
        + '[출력]\n대화 내용 중 가장 핵심이 되는 한 장면만 그린다. 글자, 말풍선, 효과음 글씨, 워터마크는 넣지 않는다. 장면에 맞는 자연스러운 조명과 배경을 표현한다. 대화에 ' + gwa(charName) + ' ' + short + ' 말고 다른 등장인물이 나오면 상황에 맞는 모습으로 함께 그리되 두 주인공보다 눈에 덜 띄게 하고, 대화에 나오지 않은 인물은 임의로 추가하지 않는다.';
    };
    // ---- 방별 생성 설정 ----
    const SET_IDS = ['soloTarget', 'genre', 'stylePreset', 'sizeHint', 'qualityHint', 'extraPrompt'];
    const setPath = (room) => room + '/settings.json';
    let applying = false, saveTimer = 0;
    const readSettings = (root) => {
      const o = { mode: root.getElementById('modeSolo')?.checked ? 'solo' : 'scene' };
      SET_IDS.forEach(id => { const el = root.getElementById(id); if (el) o[id] = el.value; });
      return o;
    };
    const saveSettings = async () => {
      const room = roomId(), root = panel();
      if (!cloudOn || !room || !root || applying) return;
      try {
        const r = await fetch(SB_URL + '/storage/v1/object/' + BUCKET + '/' + setPath(room), {
          method: 'POST', headers: headers({ 'x-upsert': 'true', 'Content-Type': 'application/json', 'cache-control': 'no-cache' }),
          body: JSON.stringify(readSettings(root))
        });
        if (r.ok) { log('설정 저장'); toast('설정 저장 완료'); } else { const tx = await r.text().catch(() => ''); toast('설정 저장 실패 ' + r.status + ' ' + tx.slice(0, 80), true); }
      } catch (e) { toast('설정 저장 실패: 연결 차단됨', true); }
    };
    const queueSave = () => { if (applying) return; clearTimeout(saveTimer); saveTimer = setTimeout(saveSettings, 1500); };
    const loadSettings = async (room) => {
      if (!cloudOn || !room) return false;
      try {
        const r = await fetch(SB_URL + '/storage/v1/object/' + BUCKET + '/' + setPath(room) + '?t=' + Date.now(), { headers: headers(), cache: 'no-store' });
        const root = panel(); if (!root) return false;
        if (!r.ok) {
          // 이 방에 저장된 설정이 아직 없으면, 지금 기기의 설정을 처음 한 번 올려 둔다 (추가 지시 글이 있을 때만)
          // 새 방(저장된 설정 없음): 앞 방 글을 그대로 옮기지 않고, 이 방 캐릭터·유저 이름으로 기본 고정 프롬프트를 자동으로 채워 저장
          if (r.status === 400 || r.status === 404) {
            const names = await roomNames(room);
            if (roomId() !== room) return false;
            const el = root.getElementById('extraPrompt');
            if (el && names.char) {
              el.value = buildDefaultPrompt(names.char, names.persona);
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
              await saveSettings();
              toast('새 방이라 기본 프롬프트를 채웠어요 (' + names.char + ')');
            }
          }
          return false;
        }
        const o = await r.json();
        applying = true;
        const radio = root.getElementById(o.mode === 'solo' ? 'modeSolo' : 'modeScene');
        if (radio && !radio.checked) radio.click();
        SET_IDS.forEach(id => {
          const el = root.getElementById(id);
          if (!el || o[id] == null || el.value === o[id]) return;
          if (o[id] === '' && (el.value || '').trim()) return;   // 비어 있는 값으로 내 글을 덮어쓰지 않음
          el.value = o[id];
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        });
        setTimeout(() => { applying = false; }, 300);
        log('설정 불러옴', room); toast('설정 불러옴');
        return true;
      } catch (e) { applying = false; return false; }
    };

    // ---- 파일 선택창 가로채기 ----
    // Chat2Img는 파일 입력칸을 화면에 붙이지 않고 눌러서, 아이폰에서 선택이 자주 씹힘 → 화면에 붙여서 유지
    let pending = null;       // 클라우드에서 받아 자동으로 넣을 파일
    let pickSlot = null;      // 사용자가 누른 슬롯
    const keep = new Set();
    const origClick = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      if (this.type !== 'file' || this.isConnected) return origClick.apply(this, arguments);
      const input = this;
      const handler = input.onchange;
      if (pending) {                       // 자동 채우기: 선택창 없이 바로 넣기
        const { file } = pending; pending = null; input.__c2iAuto = true;
        try { const dt = new DataTransfer(); dt.items.add(file); input.files = dt.files; } catch (e) { return; }
        handler && handler.call(input, new Event('change'));
        return;
      }
      const slot = pickSlot; pickSlot = null;
      input.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;';
      document.body.appendChild(input); keep.add(input);
      input.onchange = async (ev) => {
        const f = input.files?.[0];
        if (f) {
          const small = await shrink(f);
          try { const dt = new DataTransfer(); dt.items.add(small); input.files = dt.files; } catch (e) {}
          // 업로드는 코냅샷이 보내는 'c2i-ref-user-set' 신호로 처리 (파일·클립보드 둘 다)
        }
        try { handler && await handler.call(input, ev); } finally { input.remove(); keep.delete(input); }
      };
      return origClick.apply(this, arguments);
    };

    // 사용자가 사진을 넣으면(파일 선택·클립보드 붙여넣기) 그 방에 저장
    window.addEventListener('c2i-ref-user-set', async (e) => {
      try {
        const d = e.detail || {}; if (!d.slot || !d.file || !SLOTS.includes(d.slot)) return;
        const room = roomId(); if (!room) { toast('방 주소를 못 찾아서 저장 못 함', true); return; }
        const small = await shrink(d.file);
        upload(room, d.slot, small);
      } catch (err) { log('저장 오류', err); }
    });

    // 패널 버튼 감시 (사진 넣기 / 지우기)
    const hooked = new WeakSet();
    const hookPanel = () => {
      const root = panel();
      if (!root || hooked.has(root)) return;
      hooked.add(root);
      root.addEventListener('click', (e) => {
        const pick = e.target.closest?.('[data-pick]');
        if (pick && !pending) pickSlot = pick.getAttribute('data-pick');
        const clr = e.target.closest?.('[data-clear]');
        if (clr && e.isTrusted) remove(roomId(), clr.getAttribute('data-clear'));
      }, true);
      const onSet = (e) => {
        if (!e.isTrusted) return;
        const id = e.target && e.target.id;
        if (SET_IDS.includes(id) || id === 'modeSolo' || id === 'modeScene') queueSave();
      };
      root.addEventListener('input', onSet, true);
      root.addEventListener('change', onSet, true);
    };

    const slotSrc = (slot) => { const t = panel()?.getElementById(slot + 'Thumb'); return t && !t.classList.contains('hidden') ? (t.getAttribute('src') || '') : ''; };
    const srcToFile = async (src, slot) => {
      try { const r = await fetch(src); if (!r.ok) return null; const b = await r.blob(); if (!b.size) return null; return await shrink(new File([b], slot + '.jpg', { type: b.type || 'image/jpeg' })); } catch (e) { return null; }
    };
    const put = (slot, file) => {
      const btn = panel()?.querySelector('[data-pick="' + slot + '"]'); if (!btn) return false;
      pending = { file }; btn.click(); pending = null; return true;
    };
    // 지킴이: 채워 둔 사진이 화면에서 사라지면(제타·코냅샷이 비우거나 프로필로 덮으면) 바로 다시 채움
    const guard = () => {
      const room = roomId(); if (!room || busy || room !== lastRoom || !mem[room]) return;
      for (const slot of SLOTS) {
        const f = mem[room][slot]; if (!f || mem[room]['cleared_' + slot]) continue;
        const t = panel()?.getElementById(slot + 'Thumb');
        const meta = panel()?.getElementById(slot + 'Meta')?.textContent || '';
        if (t && (t.classList.contains('hidden') || /프로필|없음/.test(meta) && !/\.jpg/.test(meta))) { put(slot, f); log('사라진 사진 다시 채움', slot); }
      }
    };

    // 방이 바뀌면 그 방 사진을 받아서 채우기
    let lastRoom = null, busy = false;
    const fillRoom = async () => {
      const room = roomId(); const root = panel();
      if (!room || !root || busy || room === lastRoom) return;
      busy = true; lastRoom = room;
      await new Promise(r => setTimeout(r, 2000));   // 방 화면이 다 뜰 때까지 대기
      // 방에 들어올 때마다 캐릭터·유저 프로필 사진을 자동으로 불러옴 (안 잡히면 몇 번 더 시도)
      for (let k = 0; k < 7 && roomId() === room; k++) {
        const r2 = panel(); const lp = r2?.getElementById('loadProfiles');
        if (lp) lp.click();
        await new Promise(r => setTimeout(r, 800));
        const got = (id) => { const t = panel()?.getElementById(id); return t && !t.classList.contains('hidden') && t.getAttribute('src'); };
        if (got('charThumb') && got('personaThumb')) break;   // 유저 사진은 프레임에서 늦게 와서 둘 다 잡힐 때까지 기다림
        await new Promise(r => setTimeout(r, 1500));
      }
      if (roomId() === room) await loadSettings(room);
      mem[room] = mem[room] || {};
      for (const slot of SLOTS) {
        if (roomId() !== room) break;
        let file = await download(room, slot);
        if (!file && slot !== 'style') {
          // 직접 넣은 사진이 없는 방: 프로필 자동 불러오기가 됐으면 그 사진을 예비본(auto-슬롯)으로 저장,
          // 프로필을 못 불러왔으면 예비본으로 채움 → 제타 화면이 바뀌어 프로필을 못 찾아도 사진이 비지 않음
          const st = slotSrc(slot);
          if (st) { const f2 = await srcToFile(st, slot); if (f2) upload(room, slot, f2, 'auto-' + slot + '.jpg'); continue; }
          file = await download(room, slot, 'auto-' + slot + '.jpg');
        }
        if (!file || roomId() !== room) continue;
        mem[room][slot] = file;
        put(slot, file);
        await new Promise(r => setTimeout(r, 300));
        log('채움', room, slot); toast('불러옴 (' + slot + ')');
      }
      busy = false;
    };

    const tick = () => { hookPanel(); fillRoom(); try { guard(); } catch (e) {} };
    setInterval(tick, 1500);
    tick();
    window.__C2I_REFSYNC__ = { version: '1.6.1', cloud: cloudOn, refill: () => { lastRoom = null; tick(); } };
    log(cloudOn ? '켜짐 (클라우드 동기화)' : '켜짐 (Supabase 설정 없음: 아이폰 보정만 작동)'); setTimeout(() => toast(cloudOn ? '켜짐' : '켜짐 (클라우드 설정 없음)'), 1500);
  })();
})();