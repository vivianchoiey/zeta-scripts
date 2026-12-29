// 원본캡처 — 익명 캡처(원작자) 창을 그대로 쓰되, 프사·이름을 안 가리는 모드로 여는 버튼.
// 원작자 캡처 엔진(capture-engine.js)을 받아서 "원본 모드일 때만 프사·이름 가림을 건너뛰게" 세 군데만 고쳐 끼움.
// 익명 캡처 📷 버튼은 원래대로(가림) 동작하고, 🖼️ 원본캡처 버튼으로 열 때만 안 가림.
(function(){'use strict';
if(window.__ZS_RAW_CAPTURE__)return;window.__ZS_RAW_CAPTURE__=1;
const IN_FRAME=location.hostname==='frame.pingpong.ai';
{
window.addEventListener('message',e=>{const d=e.data;if(d&&typeof d==='object'&&'__zsRaw' in d)window.__zpcRaw=!!d.__zsRaw;});
const ENGINE='https://zeta-capture.netlify.app/capture-engine.js';
// 원작자 엔진은 압축본이라 업데이트 때마다 변수 이름이 바뀜 → 이름이 바뀌어도 찾게 모양(정규식)으로 찾음. 각각 딱 한 군데만 맞아야 함
const I='[\\w$]+';
const PATCH=[
  [new RegExp('if\\(('+I+')==="LeftContentView"\\)(\\{let '+I+'='+I+','+I+'='+I+'\\('+I+','+I+'\\)\\|\\|)'),'if($1==="LeftContentView"&&!window.__zpcRaw)$2'],
  [new RegExp('if\\((!!\\('+I+'\\|\\|'+I+'\\)\\|\\|!!\\('+I+'&&'+I+'\\('+I+','+I+'\\.personaNames\\)\\))\\)\\{'),'if(!window.__zpcRaw&&($1)){'],
  [new RegExp('if\\(('+I+')\\(('+I+'),('+I+')\\),(?='+I+'&&'+I+'\\.textContent\\.includes\\("\\{\\{char\\}\\}"\\))'),'if($1($2,window.__zpcRaw?[]:$3),window.__zsUnfix&&window.__zsUnfix($2),'],
];
window.__zpcRaw=false;
// 이름을 {{user}}·{{char}}로 바꾸면 글이 길어지는데 말풍선 높이는 원래 높이로 고정돼 있어서 마지막 줄이 칸 밖으로 삐져나옴 → 글자 칸 높이 고정만 풀어줌(사진·그림 칸은 그대로)
window.__zsUnfix=function(root){try{
  const els=[root,...root.querySelectorAll('*')];
  els.forEach(el=>{const st=el.style;if(!st||!(st.height||st.maxHeight||st.minHeight))return;
    if(el.matches('img,svg,canvas,video,picture')||el.querySelector('img,svg,canvas,video,picture'))return;
    if(st.height&&st.height!=='auto')st.setProperty('height','auto','important');
    if(st.maxHeight&&st.maxHeight!=='none')st.setProperty('max-height','none','important');});
}catch(e){}};

// 엔진 자리를 지켜서, 원작자 원본 엔진이 늦게 들어와도 고친 엔진이 쓰이게 함
let mine={},theirs={},loadingMine=false,ready=false;
['__zpcCaptureEngineV1','__zetaPrivateCaptureV1'].forEach(k=>{
  try{theirs[k]=window[k];
    Object.defineProperty(window,k,{configurable:true,
      get(){if(loadingMine)return mine[k];return ready&&mine[k]?mine[k]:theirs[k];},
      set(v){if(loadingMine)mine[k]=v;else theirs[k]=v;}});
  }catch(e){console.warn('[원본캡처] 자리 잡기 실패',k,e);}
});
fetch(ENGINE+'?v='+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.text();}).then(code=>{
  let miss=0;PATCH.forEach(([a,b])=>{const n=(code.match(new RegExp(a.source,'g'))||[]).length;if(n===1)code=code.replace(a,b);else{miss++;console.warn('[원본캡처] 고칠 부분을 못 찾음('+n+'곳):',a.source);}});
  if(miss){window.__zsRawFail=1;console.warn('[원본캡처] 원작자 캡처가 업데이트돼서 원본 모드를 못 씀');return;}
  loadingMine=true;
  try{const el=document.createElement('script');el.textContent=code+'\n//# sourceURL=zs-raw-capture-engine.js';(document.head||document.documentElement).appendChild(el);el.remove();}
  finally{loadingMine=false;}
  if(mine.__zpcCaptureEngineV1){ready=true;console.log('[원본캡처] 준비됨');}
}).catch(e=>{window.__zsRawFail=1;console.warn('[원본캡처] 엔진 못 받음',e);});

if(IN_FRAME)return;}
// ===== 바깥 화면: 📸 누르면 펼쳐지는 메뉴에 "이름 캡쳐" 버튼 추가 = 원본 모드 =====
// (예전의 "길게 누르기·오른쪽 클릭 = 원본 모드"는 헷갈려서 뺌. "캡쳐"는 항상 가림, "이름 캡쳐"만 안 가림)
if(window.top!==window)return;
const sendRaw=v=>{window.__zpcRaw=v;document.querySelectorAll('iframe').forEach(f=>{try{if(/frame\.pingpong\.ai/.test(f.src))f.contentWindow.postMessage({__zsRaw:v},'*');}catch(_){}});};
const launcherHost=()=>document.getElementById('zpc-userscript-launcher');
let toast;
const say=(t,ms)=>{if(!toast){toast=document.createElement('div');toast.style.cssText='position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483001;background:#fff4c2;color:#5a4300;border:1px solid #e3c96a;border-radius:10px;padding:7px 12px;font:600 13px -apple-system,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.18)';document.documentElement.appendChild(toast);}
  toast.textContent=t;toast.style.display='block';clearTimeout(toast._t);toast._t=setTimeout(()=>{toast.style.display='none';},ms||3000);};
let hooked=null,mineClick=false,skipT=0;
// 이름 캡쳐는 가릴 게 없으니 "가림 설정" 창을 건너뛰고 바로 말풍선 범위 고르기로 넘어감
const findStart=()=>{for(const el of document.body.children){const r=el.shadowRoot,b=r&&r.querySelector('#zpc-start-pick');if(b)return b;}return document.querySelector('#zpc-start-pick');};
function skipPanel(){clearInterval(skipT);const t0=Date.now();let host=null;
  const show=()=>{if(host){host.style.removeProperty('visibility');host=null;}};
  skipT=setInterval(()=>{
    if(Date.now()-t0>15000){clearInterval(skipT);show();return;}
    const b=findStart();if(!b||b.closest('[hidden]'))return;
    if(!host){const r=b.getRootNode();host=r&&r.host||null;if(host)host.style.setProperty('visibility','hidden','important');}
    if(b.disabled)return;
    clearInterval(skipT);b.click();show();
  },60);}
function mount(){const old=document.getElementById('zs-raw-capture');if(old)old.remove();
  const h=launcherHost(),root=h&&h.shadowRoot;if(!root)return;
  // 원래 메뉴 버튼(캡쳐·대화 저장·저장함·동기화)을 누르면 항상 가림 모드로 되돌림
  if(h!==hooked){hooked=h;h.addEventListener('click',()=>{if(!mineClick)sendRaw(false);},true);}
  const actions=root.querySelector('.actions'),cap=root.querySelector('[data-action="capture"]');
  if(!actions||!cap||root.querySelector('#zs-raw-btn'))return;
  const st=document.createElement('style');st.textContent='.dock.is-expanded .actions{max-width:340px!important}#zs-raw-btn{min-width:62px}';root.appendChild(st);
  const b=document.createElement('button');b.id='zs-raw-btn';b.className='action';b.type='button';b.textContent='이름 캡쳐';b.title='프사·이름 안 가리고 캡쳐';
  b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();
    if(window.__zsRawFail){say('⚠️ 원작자 캡처가 업데이트돼서 이름 캡쳐가 지금 안 돼요 (가려져서 나와요)',5000);return;}
    sendRaw(true);say('🖼️ 이름 캡쳐 — 프사·이름 안 가리고 찍어요',3500);
    setTimeout(()=>{mineClick=true;try{cap.click();}finally{mineClick=false;}skipPanel();},120);});
  cap.after(b);
}
setInterval(mount,1500);
})();
