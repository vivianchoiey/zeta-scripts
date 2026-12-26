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
