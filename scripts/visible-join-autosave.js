// 보이는 메시지 줄 합치기 — 🧹 정리가 끝나면, 정리하면서 열린 수정창의 ✓(저장)를 자동으로 눌러줌.
// 원작자 코드는 그대로 두고 바깥에서만 붙임. 정리 전에 내가 직접 열어둔 수정창은 건드리지 않음.
(()=>{'use strict';
if(window.__VJ_AUTOSAVE__)return;window.__VJ_AUTOSAVE__=1;
const TAG='__vjAutosave';
const IN_FRAME=location.hostname==='frame.pingpong.ai';

if(!IN_FRAME){
  if(window.top!==window)return;
  // 바깥 화면: 🧹 버튼의 작업 중 표시(data-running)가 켜지고 꺼지는 걸 보고 채팅 프레임에 알림
  const send=kind=>{document.querySelectorAll('iframe').forEach(f=>{try{if(/frame\.pingpong\.ai/.test(f.src))f.contentWindow.postMessage({[TAG]:kind},'*');}catch(_){}});};
  let watched=null,last='false';
  const hook=()=>{const b=document.getElementById('zeta-visible-join-button');if(!b||b===watched)return;watched=b;last=b.dataset.running||'false';
    new MutationObserver(()=>{const now=b.dataset.running||'false';if(now===last)return;last=now;send(now==='true'?'start':'end');}).observe(b,{attributes:true,attributeFilter:['data-running']});};
  setInterval(hook,1000);hook();
  return;
}

// 채팅 프레임 안: 수정창 찾아서 ✓ 누르기
const isComposer=t=>!!t.closest('[data-sentry-component="ChatComposer"],[data-sentry-component="ChatInput"],[data-testid="composer-input-box"]')||t.matches('textarea[data-zeta-composer-inline="1"]');
const visible=e=>!!(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
const editAreas=()=>[...document.querySelectorAll('textarea')].filter(t=>!isComposer(t)&&visible(t));
const saveButtonFor=t=>{
  let box=t.parentElement;
  for(let i=0;i<7&&box;i++,box=box.parentElement){
    const btns=[...box.querySelectorAll('button')].filter(b=>visible(b)&&!b.disabled);
    if(btns.length<2)continue;
    const label=b=>((b.getAttribute('aria-label')||'')+' '+(b.title||'')+' '+(b.textContent||'')+' '+(b.dataset.testid||'')).toLowerCase();
    const named=btns.find(b=>/저장|save|확인|confirm|done|완료|submit|apply|적용/.test(label(b)));
    if(named)return named;
    const rest=btns.filter(b=>!/취소|cancel|close|닫기|삭제|delete|discard/.test(label(b)));
    return rest[rest.length-1]||null; // 수정창 오른쪽 끝 ✓
  }
  return null;
};
let before=new Set(),startedAt=0;
addEventListener('message',e=>{
  const kind=e.data&&e.data[TAG];if(!kind)return;
  if(!/(^|\.)zeta-ai\.io$/.test(new URL(e.origin||'https://x').hostname))return;
  if(kind==='start'){before=new Set(editAreas());startedAt=Date.now();return;}
  if(kind==='end'){
    if(!startedAt||Date.now()-startedAt>10*60*1000)return;startedAt=0;
    // 정리 끝 신호가 수정창보다 먼저 올 때가 있어서, 최대 8초 동안 새로 열린 수정창을 계속 찾아서 ✓를 누름
    const done=new Set();let tries=0,n=0;
    const tick=async()=>{
      tries++;
      const targets=editAreas().filter(t=>!before.has(t)&&!done.has(t));
      for(const t of targets){const b=saveButtonFor(t);if(!b)continue;done.add(t);b.click();n++;await new Promise(r=>setTimeout(r,350));}
      if(tries<27)setTimeout(tick,300);else console.log('[줄 합치기 자동 저장] 저장 누름:',n+'개');
    };
    setTimeout(tick,300);
  }
});
})();
