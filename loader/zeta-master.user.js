// ==UserScript==
// @name         제타 스크립트 마스터 로더
// @namespace    vivianchoiey-zeta-scripts
// @version      1.8.0
// @description  GitHub(vivianchoiey/zeta-scripts)에 있는 제타 스크립트들을 불러옴 — 스크립트 켜고 끄기는 Tampermonkey 메뉴에서
// @match        https://zeta-ai.io/*
// @match        https://www.zeta-ai.io/*
// @match        https://*.zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @match        https://chatgpt.com/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addElement
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_openInTab
// @grant        window.close
// @connect      vivianchoiey.github.io
// @connect      raw.githubusercontent.com
// @connect      clean-theme-js.netlify.app
// @connect      simple-memory.netlify.app
// @connect      zeta-capture.netlify.app
// @connect      zeta-line-clean.netlify.app
// @updateURL    https://vivianchoiey.github.io/zeta-scripts/loader/zeta-master.user.js
// @downloadURL  https://vivianchoiey.github.io/zeta-scripts/loader/zeta-master.user.js
// ==/UserScript==

(()=>{'use strict';
/* ===== 다음 턴: 챗지피티 왕복 =====
   제타 화면의 "다음 턴"이 부탁을 남기면 → 연결해둔 챗지피티 방을 새 탭으로 열고 → 거기서 글을 넣고 보내고 → 답이 다 써지면 제타로 돌려주고 탭을 닫음.
   챗지피티 화면에서는 이 일 말고는 아무것도 안 함 (제타에서 연 탭에서만 움직임) */
function nxtGpt(store){
  const D=document,sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const vis=e=>!!e&&e.isConnected&&e.getClientRects().length>0;
  const label=b=>((b.getAttribute('aria-label')||'')+' '+(b.getAttribute('data-testid')||'')+' '+(b.id||'')).toLowerCase();
  const composer=()=>[...D.querySelectorAll('#prompt-textarea,form [contenteditable="true"],form textarea')].filter(vis).pop()||null;
  const form=()=>{const c=composer();return c&&(c.closest('form')||c.parentElement)};
  const buttons=()=>{const f=form();return f?[...f.querySelectorAll('button')].filter(vis):[]};
  const stopBtn=()=>buttons().find(b=>/stop|중지|중단|멈추/.test(label(b)));
  const sendBtn=()=>buttons().find(b=>!/stop|중지|중단|멈추|음성|voice|dictat|speech|추가|모델|model|attach|plus/.test(label(b))&&(/send|submit|보내기|전송/.test(label(b))||b.type==='submit'));
  const answers=()=>{const a=[...D.querySelectorAll('[data-turn-response="answer"]')];return a.length?a:[...D.querySelectorAll('[data-message-author-role="assistant"]')]};
  const turnOf=a=>a.closest('[data-turn-key],[data-turn-id],[data-testid^="conversation-turn-"],article')||a;
  const idOf=a=>{const t=turnOf(a);return t.getAttribute('data-turn-key')||t.getAttribute('data-turn-id')||a.getAttribute('data-message-id')||t.getAttribute('data-testid')||''};
  const ser=n=>{
    if(n.nodeType===3)return n.nodeValue;if(n.nodeType!==1)return '';
    const t=n.tagName,c=String(n.className||'');if(/^(BUTTON|SVG|STYLE|SCRIPT|TIME)$/i.test(t)||/sr-only/.test(c))return '';
    if(t==='BR')return '\n';const s=[...n.childNodes].map(ser).join('');
    if(t==='EM'||t==='I')return '*'+s+'*';if(/^(P|DIV|LI|H[1-6]|PRE)$/.test(t))return s+'\n\n';return s};
  const AT=/@[^:\n]{0,30}:/;
  const textOf=a=>{
    const codes=[...a.querySelectorAll('code')].filter(c=>c.hasAttribute('data-language')||c.closest('pre,[data-code-block-source]')||/\n/.test(c.textContent)).map(c=>c.textContent.replace(/\s+$/,'')).filter(t=>t.trim());
    const blocks=[...a.querySelectorAll('[data-testid="chatgpt-writing-block"] .ProseMirror,[data-writing-block="true"] .ProseMirror')].map(ser);
    const all=[...codes,...blocks],rp=all.filter(t=>AT.test(t)||/^\s*\*/.test(t));
    if(rp.length)return rp.join('\n\n').trim();
    const t=ser(a).replace(/^\s*ChatGPT[^\n]{0,12}:\s*/,'').replace(/\n{3,}/g,'\n\n').trim();
    return t||all.join('\n\n').trim()};
  const inBox=c=>('value' in c&&typeof c.value==='string'?c.value:c.innerText||'').trim();
  async function type(c,text){
    c.focus();
    if('value' in c&&typeof c.value==='string'){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(c),'value').set.call(c,text);c.dispatchEvent(new Event('input',{bubbles:true}));return}
    const sel=getSelection(),r=D.createRange();r.selectNodeContents(c);sel.removeAllRanges();sel.addRange(r);
    D.execCommand('insertText',false,text);await sleep(250);
    if(inBox(c).length<Math.min(text.trim().length*.6,40)){c.replaceChildren(...text.split('\n').map(l=>{const p=D.createElement('p');if(l)p.textContent=l;else p.append(D.createElement('br'));return p}));c.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));await sleep(250)}
  }
  let busy=false;
  async function run(job){
    if(busy)return;busy=true;const say=(s,x)=>store.out({id:job.id,at:Date.now(),s,...x});
    try{
      let seen;
      if(job.sent)seen=new Set(job.seen||[]);
      else{
        say('open');
        let c=null;for(let i=0;i<150&&!(c=composer());i++)await sleep(200);
        // 지워진 방이면 챗지피티가 새 채팅으로 보내버림 → 엉뚱한 데 보내지 않게 멈춤
        if(c)for(let i=0;i<12&&!location.pathname.includes(job.cid);i++)await sleep(250);
        const here=()=>{if(!location.pathname.includes(job.cid))throw new Error('연결된 챗지피티 방이 안 열려요. 지워졌거나 다른 계정 방인지 확인해주세요.')};if(c)here();
        if(c)for(let i=0;i<40&&!answers().length;i++)await sleep(250);
        if(!c)throw new Error(/\/(auth|login)/.test(location.pathname)||D.querySelector('[data-testid="login-button"]')?'챗지피티에 로그인이 안 돼 있어요.':'챗지피티 입력창을 못 찾았어요.');
        // 예전 답이 다 불러와질 때까지 기다림 (예전 답을 새 답으로 착각하지 않게)
        let n=-1,same=0;for(let i=0;i<40&&same<4;i++){const k=answers().length+'|'+(answers().pop()||{textContent:''}).textContent.length;if(k===n)same++;else{same=0;n=k}await sleep(250)}
        for(let i=0;i<600&&stopBtn();i++)await sleep(500);
        if(inBox(c)&&inBox(c)!==job.text.trim())throw new Error('챗지피티 입력창에 쓰던 글이 있어서 멈췄어요. 비우고 다시 보내주세요.');
        here();seen=new Set(answers().map(idOf));await type(composer(),job.text);
        let b=null;for(let i=0;i<60&&!((b=sendBtn())&&!b.disabled&&b.getAttribute('aria-disabled')!=='true');i++)await sleep(150);
        if(!b)throw new Error('챗지피티 보내기 버튼을 못 찾았어요.');
        here();job={...job,sent:true,seen:[...seen]};store.save(job);b.click();say('sent');
      }
      const t0=Date.now();let last='',since=Date.now(),told=0;
      for(;;){
        await sleep(400);
        const cur=store.load();if(!cur||cur.stop){stopBtn()?.click();return true}
        const a=answers().filter(x=>!seen.has(idOf(x))).pop(),text=a?textOf(a):'';
        if(text!==last){last=text;since=Date.now();if(Date.now()-told>600){told=Date.now();say('write',{text})}}
        const st=a&&(a.closest('[data-talvt-turn-state]')||{getAttribute(){return ''}}).getAttribute('data-talvt-turn-state'),quiet=Date.now()-since;
        if(text&&!stopBtn()&&quiet>(st==='complete'?900:st?6000:2500)){say('done',{text});store.drop();return true}
        if(!text&&Date.now()-t0>1000*60*6)throw new Error('챗지피티가 6분 넘게 답이 없어요.');
        if(Date.now()-t0>1000*60*15)throw new Error('너무 오래 걸려서 멈췄어요.');
      }
    }catch(e){const error=String(e&&e.message||e);say('fail',{error});store.drop();return error}
    finally{busy=false}
  }
  return {run};
}
if(location.hostname==='chatgpt.com'){
  if(window.top!==window)return;
  let id='';try{const m=location.hash.match(/nxt=([\w-]{6,40})/);if(m){id=m[1];sessionStorage.setItem('nxt:id',id);history.replaceState(history.state,'',location.pathname+location.search);}else id=sessionStorage.getItem('nxt:id')||'';}catch(_){}
  if(!id||!GM_getValue('nxt:job:'+id,null))return;
  const start=async()=>{
    const job=GM_getValue('nxt:job:'+id,null);if(!job)return;
    const tag=document.createElement('div');tag.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:2147483647;background:#fff;color:#5b2a18;border:1.5px solid #e2a78f;border-radius:999px;padding:8px 16px;font:600 13px/1.4 -apple-system,BlinkMacSystemFont,"Malgun Gothic",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.14);max-width:92vw;text-align:center';
    const note=t=>{tag.textContent=t;if(!tag.isConnected)(document.body||document.documentElement).appendChild(tag)};
    note('✍️ 다음 턴 · 다 써지면 제타로 돌아가요');const hold=setInterval(()=>{if(!tag.isConnected)note(tag.textContent)},1000);
    const r=await nxtGpt({out:o=>GM_setValue('nxt:out:'+id,o),load:()=>GM_getValue('nxt:job:'+id,null),save:j=>GM_setValue('nxt:job:'+id,j),drop:()=>GM_deleteValue('nxt:job:'+id)}).run(job);
    try{sessionStorage.removeItem('nxt:id')}catch(_){}
    if(r===true){note('다 썼어요. 제타로 돌아가는 중…');setTimeout(()=>{try{window.close()}catch(_){}},400);setTimeout(()=>{clearInterval(hold);if(/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1)return location.replace(job.from);note('다 썼어요. 제타 탭으로 돌아가면 들어와 있어요.');tag.onclick=()=>tag.remove()},2500);}
    else{clearInterval(hold);note(String(r||'멈췄어요.'));tag.onclick=()=>tag.remove();}
  };
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
  return;
}
if(window.top===window&&/(^|\.)zeta-ai\.io$/.test(location.hostname)){
  const tabs={},last={};
  const say=o=>window.postMessage({__nxt:'loader',...o},location.origin);
  const watch=id=>{
    if(last[id]!==undefined)return;last[id]=0;
    const push=o=>{if(!o||o.id!==id||o.at<=last[id])return;last[id]=o.at;say({type:'out',out:o});if(o.s==='done'){const t=tabs[id];delete tabs[id];setTimeout(()=>{try{t&&t.close()}catch(_){}},700);}};
    try{GM_addValueChangeListener('nxt:out:'+id,(k,a,b)=>push(b))}catch(_){}
    const iv=setInterval(()=>{if(!(id in last))return clearInterval(iv);push(GM_getValue('nxt:out:'+id,null))},1500);push(GM_getValue('nxt:out:'+id,null));
  };
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||!e.data||e.data.__nxt!=='page')return;const d=e.data,id=String(d.id||'');
    if(d.type==='hello')return say({type:'hello',version:1});
    if(!/^[\w-]{6,40}$/.test(id))return;
    if(d.type==='start'){
      const m=String(d.url||'').match(/^https:\/\/chatgpt\.com(\/(?:g\/[\w-]+\/)?c\/([\w-]{8,80}))$/);if(!m||!d.text)return say({type:'out',out:{id,at:Date.now(),s:'fail',error:'챗지피티 방 주소를 확인해주세요.'}});
      GM_setValue('nxt:job:'+id,{id,cid:m[2],text:String(d.text).slice(0,120000),from:location.href.split('#')[0],at:Date.now()});watch(id);
      // no_universal_links: 아이폰에서 챗지피티 앱으로 넘어가지 않게
      tabs[id]=GM_openInTab('https://chatgpt.com'+m[1]+'?no_universal_links=1#nxt='+id,{active:!d.back,insert:true,setParent:true});
    }
    else if(d.type==='watch')watch(id);
    else if(d.type==='stop'){const j=GM_getValue('nxt:job:'+id,null);if(j)GM_setValue('nxt:job:'+id,{...j,stop:true});delete last[id];setTimeout(()=>{try{tabs[id]&&tabs[id].close()}catch(_){}delete tabs[id];GM_deleteValue('nxt:job:'+id);GM_deleteValue('nxt:out:'+id)},2500);}
    else if(d.type==='clear'){delete last[id];delete tabs[id];GM_deleteValue('nxt:out:'+id);GM_deleteValue('nxt:job:'+id);}
  });
}
const BASE='https://vivianchoiey.github.io/zeta-scripts/';
const d=document;

/* ===== 받기 (1.8.0) =====
   받기에 실패하면 잠깐 뒤 다시 받고, 그래도 안 되면 저번에 받아둔 것을 씀.
   받아둔 것은 GM 저장소가 아니라 IndexedDB에 둠 (GM 저장소는 페이지마다 통째로 메모리에 올라가서 아이폰에 부담) */
const nap=ms=>new Promise(r=>setTimeout(r,ms));
const stamp=u=>u+(u.includes('?')?'&':'?')+'v='+Date.now();
const KEEP_EVERY=12*3600e3,KEEP_MAX=2e6;
let dbp=null;
const db=()=>dbp||(dbp=new Promise(res=>{
  setTimeout(()=>res(null),3000);
  try{const q=indexedDB.open('zeta-scripts-loader',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('f');
    q.onsuccess=()=>res(q.result);q.onerror=()=>res(null);
  }catch(_){res(null)}
}));
const dbGet=async k=>{const b=await db();if(!b)return null;
  return new Promise(res=>{try{const q=b.transaction('f').objectStore('f').get(k);q.onsuccess=()=>res(q.result??null);q.onerror=()=>res(null)}catch(_){res(null)}})};
const needKeep=async u=>Date.now()-((await dbGet(u+'#at'))||0)>KEEP_EVERY;
const keep=async(u,text)=>{
  if(!text||text.length>KEEP_MAX)return;
  const b=await db();if(!b)return;
  try{const t=b.transaction('f','readwrite').objectStore('f');t.put(text,u);t.put(Date.now(),u+'#at')}catch(_){}
};
// 한 번 받기. 탬퍼몽키가 대답을 아예 안 하는 경우도 있어서 시간을 따로 잼
const getOnce=(u,ms)=>new Promise((res,rej)=>{
  const no=()=>rej(new Error('fail'));
  setTimeout(no,ms+2000);
  try{GM_xmlhttpRequest({method:'GET',url:stamp(u),timeout:ms,
    onload:r=>r.status>=200&&r.status<300&&r.responseText?res(r.responseText):no(),onerror:no,ontimeout:no,onabort:no});}catch(_){no()}
});
const getText=async(u,ms,name)=>{
  for(let i=0;i<2;i++){
    if(i)await nap(1200);
    try{const t=await getOnce(u,i?6000:ms);needKeep(u).then(y=>{if(y)keep(u,t)});return t}catch(_){}
  }
  // 탬퍼몽키를 거치지 않고 한 번 더
  if(u.startsWith(BASE))try{const c=new AbortController();setTimeout(()=>c.abort(),6000);const r=await fetch(stamp(u),{signal:c.signal});if(r.ok)return await r.text()}catch(_){}
  const old=await dbGet(u);
  if(old){console.warn('[제타 마스터 로더] 새로 못 받아서 저번에 받아둔 것으로 실행:',name);return old}
  console.warn('[제타 마스터 로더] 불러오기 실패:',name);
  return null;
};

const getManifest=()=>new Promise(resolve=>{
  const cached=GM_getValue('manifest',null);
  const parse=t=>{try{const m=JSON.parse(t);return m&&Array.isArray(m.scripts)?m:null}catch(_){return null}};
  const ok=m=>{GM_setValue('manifest',m);resolve(m)};
  getOnce(BASE+'manifest.json',cached?6000:8000).then(parse).catch(()=>null).then(m=>{
    if(m)return ok(m);
    if(cached)return resolve(cached);
    getText(BASE+'manifest.json',8000,'스크립트 목록').then(t=>{const n=t&&parse(t);n?ok(n):resolve(null)});
  });
});

const getEnabled=m=>{
  const saved=GM_getValue('enabled',{})||{};
  const out={};
  m.scripts.forEach(s=>{out[s.id]=Object.prototype.hasOwnProperty.call(saved,s.id)?!!saved[s.id]:!!s.default});
  return out;
};

// 2026-11: 제타가 채팅방을 frame.pingpong.ai 안(iframe)에서 그리도록 바뀜 → 그 안에서도 스크립트를 돌림
const IN_FRAME=location.hostname==='frame.pingpong.ai';
const IS_TOP=window.top===window;
const injectText=(s,code)=>{
  try{GM_addElement('script',{textContent:code+'\n//# sourceURL=zeta-scripts/'+s.file});}
  catch(e){const el=d.createElement('script');el.textContent=code;(d.head||d.documentElement).appendChild(el);el.remove();}
};
const inject=s=>{
  if(s.userscript){
    // 남이 만든 유저스크립트(GM 기능 필요)를 원본 그대로 받아서 로더 안에서 실행. 원작자 업데이트가 자동 반영됨
    getText(s.userscript,15000,s.name).then(code=>{if(!code)return;
        try{new Function('GM_xmlhttpRequest','GM_registerMenuCommand','GM_getValue','GM_setValue','GM_addElement',code+'\n//# sourceURL='+s.userscript)(GM_xmlhttpRequest,GM_registerMenuCommand,GM_getValue,GM_setValue,GM_addElement);}
        catch(e){console.warn('[제타 마스터 로더] 실행 오류:',s.name,e);}});
    return;
  }
  if(s.remotePatched&&!s.__rp){
    // 남이 만든 원격 스크립트를 받아서 manifest 의 patch([찾을 글, 바꿀 글]) 대로 숫자 등만 바꿔 넣음. 원작자 업데이트는 그대로 반영됨
    s.__rp=1;
    try{GM_addElement('script',{textContent:'window.__zsPatched_'+s.id.replace(/\W/g,'_')+'=1;'});}catch(e){const el=d.createElement('script');el.textContent='window.__zsPatched_'+s.id.replace(/\W/g,'_')+'=1;';(d.head||d.documentElement).appendChild(el);el.remove();}
    getText(s.remotePatched,15000,s.name).then(code=>{if(!code)return;
        (s.patch||[]).forEach(p=>{if(code.includes(p[0]))code=code.split(p[0]).join(p[1]);else console.warn('[제타 마스터 로더] 고칠 부분을 못 찾음:',s.name,p[0]);});
        injectText(s,code);});
  }
  if(s.remote){
    // 남이 만든 원격 스크립트를 그대로(수정 없이) 바깥 페이지·대화 창 둘 다에 넣음
    if(s.remoteWhere==='frame'&&!IN_FRAME)return;
    getText(s.remote,15000,s.name).then(code=>{if(code)injectText(s,code)});
    return;
  }
  if(IN_FRAME&&s.frameRemote){
    // 남이 만든 원격 테마: zeta-ai.io 에서만 돌게 막혀 있어서 주소 검사만 통과시키고 넣음
    getText(s.frameRemote,10000,s.name).then(code=>{if(code)injectText(s,code.replace(/location\.hostname/g,'"zeta-ai.io"').replace(/location\.host\b/g,'"zeta-ai.io"'));});
  }
  if(IN_FRAME){
    // 프레임 안은 다른 도메인이라 <script src>가 막힐 수 있어서 코드를 받아 직접 넣음
    getText(BASE+s.file,10000,s.name).then(code=>{if(code)injectText(s,code)});
    return;
  }
  const el=d.createElement('script');
  el.src=stamp(BASE+s.file);
  el.async=false;
  el.onload=()=>{el.remove();keepLater(BASE+s.file,el.src)};
  el.onerror=()=>{el.remove();nap(800).then(()=>getText(BASE+s.file,10000,s.name)).then(code=>{if(code)injectText(s,code)})};
  (d.head||d.documentElement).appendChild(el);
};
// 잘 받아진 스크립트를 다음에 못 받을 때를 대비해 천천히 하나씩 받아둠 (방금 받은 것을 다시 씀, 12시간에 한 번)
let queue=nap(10000);
const keepLater=(u,src)=>{queue=queue.then(async()=>{
  if(!await needKeep(u))return;
  try{const r=await fetch(src,{cache:'force-cache'});if(r.ok)await keep(u,await r.text())}catch(_){}
  await nap(300);
})};

const whenReady=fn=>{
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',fn,{once:true});
  else fn();
};

getManifest().then(m=>{
  if(!m){console.warn('[제타 마스터 로더] 스크립트 목록을 불러오지 못했습니다');return}
  const enabled=getEnabled(m);

  if(IS_TOP)m.scripts.forEach(s=>{
    GM_registerMenuCommand((enabled[s.id]?'✅ ':'⬜ ')+s.name,()=>{
      const next={...enabled,[s.id]:!enabled[s.id]};
      if(next[s.id]&&s.group)m.scripts.forEach(o=>{if(o.id!==s.id&&o.group===s.group)next[o.id]=false});
      GM_setValue('enabled',next);
      location.reload();
    });
  });

  if(IN_FRAME)setTimeout(()=>{try{
    const sc=[...new Set([...d.querySelectorAll('[data-sentry-component]')].map(e=>e.dataset.sentryComponent))];
    const cls=[...new Set([...d.querySelectorAll('[class]')].flatMap(e=>String(e.className).split(/\s+/)).filter(c=>/bubble|bg-gray|chat|message|narrat/i.test(c)))].slice(0,80);
    console.log('[ZMLDIAG] frame',location.pathname,'sentry:',sc.join(','),'classes:',cls.join(' '));
  }catch(e){console.log('[ZMLDIAG] err',e)}},6000);
  m.scripts.forEach(s=>{
    if(!enabled[s.id])return;
    if(!IS_TOP&&!IN_FRAME)return;
    if(IN_FRAME&&/^chat2img/.test(s.id))return; // 코냅샷은 아직 바깥 화면에서만 (프레임 대응은 따로 확인 후)
    if(s.runAt==='start')inject(s);
    else whenReady(()=>inject(s));
  });
});
})();
