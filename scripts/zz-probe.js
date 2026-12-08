// 임시 진단 (끝나면 지움): 말풍선 지문 글자 크기
(function(){if(window.__zzProbe)return;window.__zzProbe=1;
if(location.hostname!=='frame.pingpong.ai'){addEventListener('message',function(e){if(e.data&&e.data.__zzprobe)window.__zzProbeOut=e.data.__zzprobe;});return;}
setInterval(function(){var b=document.querySelector('[data-sentry-component="ChatBubbleContainer"] em');if(!b)return;var o=[];
function d(e,l){var cs=getComputedStyle(e);o.push(l+'|'+e.tagName+'|'+String(e.className).slice(0,80)+'|fs '+cs.fontSize+'|lh '+cs.lineHeight+'|ff '+cs.fontFamily.slice(0,60)+'|fw '+cs.fontWeight+'|zoom '+cs.zoom+'|tsa '+cs.webkitTextSizeAdjust+'|sc '+(e.getAttribute('data-sentry-component')||''));}
d(b,'em');var p=b.parentElement;for(var k=0;k<7&&p;k++,p=p.parentElement)d(p,'up'+k);
var bub=b.closest('[data-sentry-component="ChatBubbleContainer"]');var tx=bub&&[].slice.call(bub.querySelectorAll('*')).find(function(x){return x.children.length===0&&!x.closest('em')&&(x.textContent||'').trim().length>1;});if(tx)d(tx,'plain');
o.push('fonts '+[].slice.call(document.fonts).filter(function(f){return f.status==='loaded';}).map(function(f){return f.family;}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(','));
o.push('root '+getComputedStyle(document.documentElement).fontSize+' html.zoom '+getComputedStyle(document.documentElement).zoom+' body.zoom '+getComputedStyle(document.body).zoom+' dpr '+devicePixelRatio+' w '+innerWidth);
var ss=[].slice.call(document.querySelectorAll('style')).filter(function(s){return /\bem\b[^{]*\{[^}]*font-size|zoom/.test(s.textContent);}).map(function(s){return (s.id||'(noid)')+':'+s.textContent.length;});o.push('styles '+ss.join(' '));
parent.postMessage({__zzprobe:o},'*');},1500);})();
