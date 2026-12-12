// 원본캡처 — 익명 캡처(원작자) 창을 그대로 쓰되, 프사·이름을 안 가리는 모드로 여는 버튼.
// 원작자 캡처 엔진(capture-engine.js)을 받아서 "원본 모드일 때만 프사·이름 가림을 건너뛰게" 세 군데만 고쳐 끼움.
// 익명 캡처 📷 버튼은 원래대로(가림) 동작하고, 🖼️ 원본캡처 버튼으로 열 때만 안 가림.
(function(){'use strict';
if(window.__ZS_RAW_CAPTURE__)return;window.__ZS_RAW_CAPTURE__=1;
const IN_FRAME=location.hostname==='frame.pingpong.ai';
{
window.addEventListener('message',e=>{const d=e.data;if(d&&typeof d==='object'&&'__zsRaw' in d)window.__zpcRaw=!!d.__zsRaw;});
const ENGINE='https://zeta-capture.netlify.app/capture-engine.js';
const PATCH=[
  ['if(i==="LeftContentView"){let z=hn(t,o.characterNames)','if(i==="LeftContentView"&&!window.__zpcRaw){let z=hn(t,o.characterNames)'],
  ['if(!!(I||$)||!!(M&&fn(M,o.personaNames))){','if(!window.__zpcRaw&&(!!(I||$)||!!(M&&fn(M,o.personaNames)))){'],
  ['if(sr(m,k),','if(sr(m,window.__zpcRaw?[]:k),window.__zsUnfix&&window.__zsUnfix(m),'],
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
  let miss=0;PATCH.forEach(([a,b])=>{if(code.includes(a))code=code.split(a).join(b);else{miss++;console.warn('[원본캡처] 고칠 부분을 못 찾음:',a);}});
  if(miss){console.warn('[원본캡처] 원작자 캡처가 업데이트돼서 원본 모드를 못 씀');return;}
  loadingMine=true;
  try{const el=document.createElement('script');el.textContent=code+'\n//# sourceURL=zs-raw-capture-engine.js';(document.head||document.documentElement).appendChild(el);el.remove();}
  finally{loadingMine=false;}
  if(mine.__zpcCaptureEngineV1){ready=true;console.log('[원본캡처] 준비됨');}
}).catch(e=>console.warn('[원본캡처] 엔진 못 받음',e));

if(IN_FRAME)return;}
// ===== 바깥 화면(익명 캡처 📷 버튼이 있는 곳): 🖼️ 원본캡처 버튼 =====
if(window.top!==window)return;
const sendRaw=v=>{window.__zpcRaw=v;document.querySelectorAll('iframe').forEach(f=>{try{if(/frame\.pingpong\.ai/.test(f.src))f.contentWindow.postMessage({__zsRaw:v},'*');}catch(_){}});};
const launcherHost=()=>document.getElementById('zpc-userscript-launcher');
const launcherBtn=()=>{const h=launcherHost();return h&&(h.shadowRoot?h.shadowRoot.querySelector('button'):h.querySelector('button'));};
let toast;
const say=(t,ms)=>{if(!toast){toast=document.createElement('div');toast.style.cssText='position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483001;background:#fff4c2;color:#5a4300;border:1px solid #e3c96a;border-radius:10px;padding:7px 12px;font:600 13px -apple-system,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.18)';document.documentElement.appendChild(toast);}
  toast.textContent=t;toast.style.display='block';clearTimeout(toast._t);toast._t=setTimeout(()=>{toast.style.display='none';},ms||3000);};
function openRaw(ev){
  if(ev){ev.preventDefault();ev.stopPropagation();}
  const b=launcherBtn();if(!b){say('익명 캡처 버튼을 못 찾았어요. 익명 캡처가 켜져 있어야 해요');return;}
  sendRaw(true);setTimeout(()=>b.click(),150);
  say('🖼️ 원본 모드 — 프사·이름 안 가리고 찍어요',3500);
}
// 원래 📷 버튼을 직접 누르면 다시 익명(가림) 모드
let hooked=null;
const hookLauncher=()=>{const h=launcherHost();if(!h||h===hooked)return;hooked=h;
  h.addEventListener('pointerdown',()=>sendRaw(false),true);};
function mount(){
  hookLauncher();
  if(document.getElementById('zs-raw-capture')||!launcherHost())return;
  const btn=document.createElement('button');btn.id='zs-raw-capture';btn.type='button';btn.textContent='🖼️ 원본캡처';
  btn.title='익명 캡처 창을 프사·이름 안 가리는 모드로 열기';
  btn.style.cssText='position:fixed;left:10px;bottom:150px;z-index:2147483000;padding:6px 10px;border-radius:14px;border:1px solid #e3c96a;background:#fff4c2;color:#5a4300;font:600 12px -apple-system,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.15);cursor:pointer';
  btn.addEventListener('click',openRaw,true);btn.addEventListener('pointerdown',e=>e.stopPropagation(),true);
  document.documentElement.appendChild(btn);
}
setInterval(mount,1500);
})();
