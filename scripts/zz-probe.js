// 임시 진단 (끝나면 지움): 글꼴 로딩
(function(){if(window.__zzProbe)return;window.__zzProbe=1;
if(location.hostname!=='frame.pingpong.ai'){addEventListener('message',function(e){if(e.data&&e.data.__zzprobe)window.__zzProbeOut=e.data.__zzprobe;});return;}
var viol=[];document.addEventListener('securitypolicyviolation',function(e){viol.push(e.violatedDirective+' '+String(e.blockedURI).slice(0,60));});
setInterval(function(){var o=[];
[].slice.call(document.querySelectorAll('link[rel=stylesheet],style[id^="wa-font"]')).forEach(function(l){var n=-1;try{n=l.sheet?l.sheet.cssRules.length:-2;}catch(e){n='x';}o.push('link '+(l.id||'-')+' '+String(l.href||'').replace(/^https?:\/\//,'').slice(0,50)+' rules '+n);});
var all=[].slice.call(document.fonts);o.push('faces '+all.length+' '+all.slice(0,12).map(function(f){return f.family+':'+f.weight+':'+f.status;}).join(','));
o.push('check '+document.fonts.check('500 16px Pretendard')+' ff '+getComputedStyle(document.documentElement).getPropertyValue('--wa-ff'));
var m=document.querySelector('meta[http-equiv="Content-Security-Policy"]');o.push('cspmeta '+(m?m.content.slice(0,200):'none'));
o.push('viol '+viol.slice(0,8).join(' | '));
parent.postMessage({__zzprobe:o},'*');},2000);})();
