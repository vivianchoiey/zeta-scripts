#!/usr/bin/env python3
"""scripts/english-helper.js(내 전용)에서 배포용 english-helper.user.js를 만든다.
내 것을 고친 뒤:  python3 english-helper/build.py <배포 버전>"""
import re, sys, pathlib
H = pathlib.Path(__file__).parent; V = sys.argv[1]
s = (H.parent / 'scripts/english-helper.js').read_text('utf-8')
def r(a, b, n=1):
    global s
    if s.count(a) != n: sys.exit(f'안 맞음 ({s.count(a)}번): {a[:90]}')
    s = s.replace(a, b)
def cut(a, b, new=''):
    global s
    if s.count(a) != 1: sys.exit(f'안 맞음: {a[:90]}')
    i = s.index(a); s = s[:i] + new + s[s.index(b, i):]
U = 'https://vivianchoiey.github.io/zeta-scripts/english-helper/english-helper.user.js'
cut('// ==UserScript==', '(() => {', f'''// ==UserScript==
// @name         제타 영어 도우미
// @namespace    zeta-english-helper
// @version      {V}
// @description  제타에서 영어로 대화하면서 배우기. 캐릭터 대사 뜻과 원어민 표현, 내 문장 봐주기, 답장 후보, 듣기·말하기, 오늘의 문장 외우기. Claude·ChatGPT·Gemini·Vertex·OpenRouter 중 내 API 키로 씀
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// @updateURL    {U}
// @downloadURL  {U}
// ==/UserScript==
''')
s = re.sub(r"__ENG_HELPER__ = '[^']+'", f"__ENG_HELPER__ = 'share-{V}'", s)
for k in ('data', 'last'): s = s.replace(f"'engh:{k}'", f"'enghp:{k}'")
# 기기끼리 맞추기 빼기 (내 저장소라서)
r("  let syT = 0;\n", ""); r("if (SY.pass) { clearTimeout(syT); syT = setTimeout(() => sync(), 5000); } };", "};")
cut("  /* ---------- 기기끼리 맞추기", "  const sigOf = "); cut("  async function rpc(body)", "  const ckey = "); cut("  const ckey = ", "  const roomNow = ")
r(" if (SY.pass && Date.now() - SY.ok > 30000) sync();", ""); cut("    async syncOn() {", "    roomOn() {")
r("  setTimeout(() => { if (SY.pass) sync(); }, 2500);\n", ""); cut("  D.addEventListener('visibilitychange'", "  setInterval(() => { try { if (S.open")
# AI 고르기
cut("  /* ---------- 클로드 ---------- */", "  const ODD = ", (H / 'ai.js').read_text('utf-8')); cut("  function vSet() {", "  function vChat() {", (H / 'settings.js').read_text('utf-8'))
r("brain: 'eco',", "ai: 'claude', keys: {}, md: {}, url: '',")
r("Promise.allSettled(pro() ? [", "Promise.allSettled(!twice() ? ["); r("DB.mode + DB.brain +", "DB.mode + aiId() + model() +")
r("  /* 정확: Sonnet 한 번. 절약: Haiku가 볼 때마다", "  /* 큰 모델은 한 번. 가벼운 모델은 볼 때마다"); r("    if (!ckey()) return draw();", "    if (!ready()) return draw();")
r("""    if (!ckey()) o += `<div class="eh-sk eh-card eh-sm">클로드 API 키가 없어요. 위의 "설정"에서 키를 넣어주세요.</div>`;""",
  """    if (!ready()) return `<div class="eh-sk eh-card" style="gap:8px;padding:12px"><div style="font-weight:800;font-size:calc(16px*var(--ehf,1))">제타로 영어 배우기</div><div>캐릭터가 한 영어 대사를 눌러 뜻을 보고, 내가 쓴 문장은 원어민처럼 고쳐 받고, 마음에 든 문장은 하루 몇 개씩 외워요.</div><div class="eh-sm">AI 회사에서 만든 <b>내 API 키</b>가 필요해요. 제미나이는 무료로 시작할 수 있어요.</div>${btn('toggleSet', 'AI 고르고 시작하기', '', 'color:#000080')}</div>`;""")
cut("    brain(d) {", "    export() {", """    dd(d) { S.dd = S.dd === d.w ? '' : d.w; draw(); if (S.dd === 'md' && !(S.ml || {})[aiId()]) loadModels().then(ok => { if (ok && S.set && S.dd === 'md') draw(); }); },
    ai(d) { DB.ai = d.k; S.dd = ''; S.mdt = false; S.char = null; S.check = null; S.win = ''; saveLocal(); say(''); },
    md(d) { DB.md = Object.assign({}, DB.md, { [aiId()]: d.m }); S.dd = ''; S.char = null; S.check = null; S.win = ''; saveLocal(); say(''); },
    mdType() { S.mdt = !S.mdt; S.dd = ''; draw(); },
    async testAi() {
      if (S.busy) return; if (!ready()) return say(aiId() === 'custom' && !/^https:\\/\\//.test(baseUrl()) ? '주소는 https:// 로 시작해야 해요.' : !model() ? '모델 이름을 넣어주세요.' : 'API 키를 먼저 넣어주세요.', true);
      S.busy = 'test'; S.msg = ''; draw();
      try { await ask('연결 확인이야. {"ok":true} 만 출력해.', '확인', 1500); S.busy = ''; loadModels(); say('연결됐어요. "대화" 탭에서 "이 방: 꺼짐"을 눌러 켜면 시작돼요.'); } catch (e) { S.busy = ''; throw e; }
    },
""")
r("Object.assign({}, DB, { key: '', ui: null,", "Object.assign({}, DB, { key: '', keys: {}, md: {}, url: '', ui: null,")
r("const key = DB.key; DB = Object.assign({}, DEF, j, { key });", "const keep = { ai: DB.ai, keys: DB.keys, md: DB.md, url: DB.url }; DB = Object.assign({}, DEF, j, keep);")
r("if (k === 'key') { DB.key = e.target.value.trim(); save(); say('키를 저장했어요.'); }", "if (k === 'key' || k === 'url' || k === 'md') { if (S.ml) delete S.ml[aiId()]; S.char = null; }")
r("    root.addEventListener('input', e => {", """    root.addEventListener('input', e => {
      const f = e.target.dataset && e.target.dataset.f, v = e.target.value.trim();
      if (f === 'key') { DB.keys = Object.assign({}, DB.keys, { [aiId()]: v }); saveLocal(); } else if (f === 'url') { DB.url = v; saveLocal(); } else if (f === 'md') { DB.md = Object.assign({}, DB.md, { [aiId()]: v }); saveLocal(); }
      if (/\\beh-ds\\b/.test(e.target.className)) { const q = v.toLowerCase(); e.target.parentNode.querySelectorAll('[data-a=md]').forEach(b => { b.style.display = !q || (b.textContent + b.dataset.m).toLowerCase().includes(q) ? '' : 'none'; }); }""")
r("#engh .eh-grid{display:grid;gap:4px}", """#engh .eh-dd{display:flex;align-items:center;gap:6px;width:100%;min-height:40px;padding:0 2px 0 9px;text-align:left;font-weight:700}
#engh .eh-da{flex:none;width:30px;height:32px;display:flex;align-items:center;justify-content:center;font-size:10px}
#engh .eh-dl{background:#FFF;border:1px solid #111;border-top:0;max-height:300px;overflow-y:auto}
#engh .eh-dl button{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:40px;padding:5px 10px;background:#FFF;border:0;text-align:left;overflow-wrap:anywhere}
#engh .eh-dl button:hover,#engh .eh-dl button:focus-visible,#engh .eh-dl [aria-selected=true]{background:#000080;color:#FFF;outline:0}
#engh .eh-grid{display:grid;gap:4px}""")
r("toggleSet() { S.set = !S.set;", "toggleSet() { S.set = !S.set; S.dd = '';")
s = s.replace("'워홀 준비물'", "'실생활 표현'").replace('워홀 표시가 붙은', '실생활 표시가 붙은').replace("'워홀'", "'실생활'")
for bad in ('SY.', 'supabase', 'nxt:ckey', '워홀', 'DB.brain', 'pro()', '다음 턴', "DB.key ", '클로드가', 'Vivian', 'vivianchoiey-'):
    if bad in s: sys.exit('남아 있음: ' + bad + ' … ' + s[max(0, s.index(bad) - 60):s.index(bad) + 60])
(H / 'english-helper.user.js').write_text(s, 'utf-8'); print('ok', len(s))
