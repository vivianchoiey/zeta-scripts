// 내 전용 줄 정리 (Vivian 전용) — 마지막 캐릭터 메시지를 수정창으로 열어 정리하고 저장
// 기능(켜고 끄기): 문단 나누기 · 나레이터(@:) 삭제 · 짧게 줄이기(맥 코냅샷 서버의 Codex 사용)
(()=>{'use strict';
if(location.hostname!=='frame.pingpong.ai')return;
if(window.__MY_CLEAN__)return;window.__MY_CLEAN__=1;
const KEY='my-clean-opts';
let opt={split:true,narr:true,short:false};try{Object.assign(opt,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(opt));}catch(_){}};
const ua=navigator.userAgent;const isMobile=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const SERVER=isMobile?'https://node.tail6a1536.ts.net/chat2img-codex':'http://127.0.0.1:5198';

function zsSplitParas(text){
  const fence=/```[\s\S]*?```/g;let out='',last=0,m;
  const splitItalic=body=>{
    const units=[];body.split(/(\[[^\]]*\][.]?)/).forEach(part=>{
      if(!part.trim())return;
      if(/^\[[^\]]*\][.]?$/.test(part.trim())){units.push({b:true,t:part.trim().replace(/\]\.$/,']')});return;}
      part.trim().split(/(?<=[.!?…])\s+/).forEach(s=>{if(s.trim())units.push({b:false,t:s.trim()});});
    });
    const paras=[];let cur=[],len=0;
    const flush=()=>{if(cur.length){paras.push(cur.join(' '));cur=[];len=0;}};
    for(const u of units){
      if(u.b){flush();paras.push(u.t);continue;}
      if(cur.length&&len>=35&&len+u.t.length>60)flush();
      cur.push(u.t);len+=u.t.length;
    }
    flush();return paras.map(p=>'*'+p+'*');
  };
  const doSeg=seg=>seg.split('\n').map(line=>{
    if(line.length<150)return line;
    const pm=line.match(/^([ \t]*(?:@[^:\n]*:[ \t]*)?)([\s\S]*)$/);
    const prefix=pm[1],rest=pm[2];
    if((rest.match(/\*/g)||[]).length%2)return line; // 별표 짝이 안 맞으면 손대지 않음
    const paras=[];const re=/\*([^*]+)\*|([^*]+)/g;let x;
    while((x=re.exec(rest))){
      if(x[1]!=null)paras.push(...splitItalic(x[1]));
      else if(x[2].trim())paras.push(x[2].trim()); // 대사(별표 밖)는 따로 한 문단
    }
    if(paras.length<2)return line;
    return prefix+paras.join('\n\n');
  }).join('\n');
  while((m=fence.exec(text))){out+=doSeg(text.slice(last,m.index))+m[0];last=m.index+m[0].length;}
  return out+doSeg(text.slice(last));
}

// 줄바꿈 하나만 있는 곳도 문단으로 띄우기 (코드블록 안은 그대로)
function spaceLines(text){
  return text.split(/(```[\s\S]*?```)/).map((seg,i)=>i%2?seg:seg.replace(/[ \t]*\r?\n[ \t]*\r?\n?/g,m=>/\n[\s]*\n/.test(m)?'\n\n':'\n\n').replace(/\n{3,}/g,'\n\n')).join('');
}
// @: 나레이터 구간을 내용까지 삭제 (다른 말머리 직전까지). 지우면 남는 게 없으면 그대로 둠
function dropNarrator(text){
  const re=/^[ \t]*@([^:\r\n]*):[ \t]*/gm;const marks=[];let m;
  const fences=[];text.replace(/```[\s\S]*?```/g,(x,o)=>{fences.push([o,o+x.length]);return x;});
  while((m=re.exec(text))){if(fences.some(f=>m.index>=f[0]&&m.index<f[1]))continue;marks.push({s:m.index,e:re.lastIndex,name:m[1].trim()});}
  if(!marks.some(k=>!k.name))return text;
  let out=text.slice(0,marks[0].s);
  marks.forEach((k,i)=>{const end=i+1<marks.length?marks[i+1].s:text.length;if(k.name)out+=text.slice(k.s,end);else{const body=text.slice(k.e,end);const keep=(body.match(/```[\s\S]*?```/g)||[]).join('\n\n');if(keep)out+=keep+'\n\n';}});
  out=out.replace(/\n{3,}/g,'\n\n').trim();
  return /[^\s@:]/.test(out.replace(/^[ \t]*@[^:\n]*:/gm,''))?out:text;
}
async function shorten(text){
  const r=await fetch(SERVER+'/shorten',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});
  const d=await r.json().catch(()=>({ok:false,error:'HTTP '+r.status}));
  if(!r.ok||!d.ok)throw new Error(d.error||('HTTP '+r.status));
  return d.text;
}

const isComposer=t=>!!t.closest('[data-sentry-component="ChatComposer"],[data-sentry-component="ChatInput"],[data-testid="composer-input-box"]')||t.matches('textarea[data-zeta-composer-inline="1"]');
const visible=e=>!!(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
const editAreas=()=>[...document.querySelectorAll('textarea')].filter(t=>!isComposer(t)&&visible(t));
const saveButtonFor=t=>{let box=t.parentElement;for(let i=0;i<7&&box;i++,box=box.parentElement){const btns=[...box.querySelectorAll('button')].filter(b=>visible(b)&&!b.disabled);if(btns.length<2)continue;const label=b=>((b.getAttribute('aria-label')||'')+' '+(b.title||'')+' '+(b.textContent||'')+' '+(b.dataset.testid||'')).toLowerCase();const named=btns.find(b=>/저장|save|확인|confirm|done|완료|submit|apply|적용/.test(label(b)));if(named)return named;const rest=btns.filter(b=>!/취소|cancel|close|닫기|삭제|delete|discard/.test(label(b)));return rest[rest.length-1]||null;}return null;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function toast(msg){let d=document.getElementById('my-clean-toast');if(d)d.remove();d=document.createElement('div');d.id='my-clean-toast';d.textContent=msg;d.style.cssText='position:fixed;left:0;right:0;margin:0 auto;width:max-content;max-width:80vw;bottom:110px;z-index:2147483647;background:#3b2f63;color:#fff;border-radius:12px;padding:8px 14px;font:600 13px -apple-system,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.2)';document.body.appendChild(d);setTimeout(()=>d.remove(),2600);}
function setVal(t,v){const set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;set.call(t,v);t.dispatchEvent(new Event('input',{bubbles:true}));}

let busy=false;
async function run(){
  if(busy)return;busy=true;btn.textContent='…';
  try{
    if(!opt.split&&!opt.narr&&!opt.short){toast('켜진 기능이 없어요 (⚙에서 켜기)');return;}
    const before=new Set(editAreas());
    const edits=[...document.querySelectorAll('button[data-testid="edit-button"],button[aria-label="Edit message"]')].filter(visible);
    if(!edits.length){toast('수정 버튼을 못 찾았어요');return;}
    edits[edits.length-1].click();
    let t=null;for(let i=0;i<30&&!t;i++){await sleep(150);t=editAreas().find(x=>!before.has(x))||null;}
    if(!t){toast('수정창이 안 열렸어요');return;}
    const orig=t.value;let v=orig;
    if(opt.narr)v=dropNarrator(v);
    if(opt.short){toast('줄이는 중… (코냅샷 서버)');try{v=await shorten(v);}catch(e){toast('줄이기 실패: '+e.message+' — 코냅샷 서버 켜져 있는지 확인');}}
    if(opt.split)v=spaceLines(zsSplitParas(v));
    v=v.replace(/\n{3,}/g,'\n\n').trim();
    if(v===orig.trim()){toast('바꿀 게 없어요');}
    else{setVal(t,v);await sleep(250);const b=saveButtonFor(t);if(b){b.click();toast('정리했어요');}else toast('저장 버튼을 못 찾았어요 — ✓ 눌러주세요');}
  }catch(e){console.error('[내 줄 정리]',e);toast('오류: '+e.message);}
  finally{busy=false;btn.textContent='¶';}
}

// 버튼: ¶ 누르면 정리, 옆 ⚙ 누르면 기능 켜고 끄기
const wrap=document.createElement('div');
wrap.style.cssText='position:fixed;right:14px;bottom:150px;z-index:2147483646;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font:600 13px -apple-system,BlinkMacSystemFont,sans-serif';
const panel=document.createElement('div');
panel.style.cssText='display:none;background:#fff;border:1px solid #ddd6f3;border-radius:14px;padding:8px 10px;box-shadow:0 6px 18px rgba(0,0,0,.14);color:#2a2340';
const mk=(k,label)=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:8px;padding:5px 2px;cursor:pointer;white-space:nowrap';const c=document.createElement('input');c.type='checkbox';c.checked=!!opt[k];c.onchange=()=>{opt[k]=c.checked;save();};l.append(c,document.createTextNode(label));panel.appendChild(l);};
mk('split','문단 나누기');mk('narr','나레이터(@:) 삭제');mk('short','짧게 줄이기 (코냅샷 서버)');
const row=document.createElement('div');row.style.cssText='display:flex;gap:4px';
const gear=document.createElement('button');gear.textContent='⚙';gear.title='기능 켜고 끄기';
const btn=document.createElement('button');btn.textContent='¶';btn.title='마지막 메시지 정리';
[gear,btn].forEach(b=>b.style.cssText='width:34px;height:34px;border-radius:50%;border:1px solid #cfc4f5;background:#f4f0ff;color:#4b3a9a;font:700 15px -apple-system,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)');
gear.style.width=gear.style.height='26px';gear.style.fontSize='12px';gear.style.alignSelf='center';
gear.onclick=e=>{e.stopPropagation();panel.style.display=panel.style.display==='none'?'block':'none';};
btn.onclick=e=>{e.stopPropagation();panel.style.display='none';run();};
row.append(gear,btn);wrap.append(panel,row);
const mount=()=>{if(!document.body)return setTimeout(mount,300);document.body.appendChild(wrap);};mount();
})();
