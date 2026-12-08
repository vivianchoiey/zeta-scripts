// Zeta GPT Memory (대화 요약·서사 정리) — 원작자 배포본을 그대로 불러옴.
// 마스터 로더 1.3.0 이상은 원격 주소에서 직접 받아 넣고, 그 전 로더는 이 파일이 대신 불러온다.
// 색만 밝게 덮어씀 (원작자 기본: 검정 버튼·검정 반투명 배경)
(function(){
  if(window.__zsSimpleMemory)return;window.__zsSimpleMemory=1;
  var css=document.createElement('style');
  css.id='zgm-light-skin';
  css.textContent=
    '#zgm-simple-trigger{background:#ffffff!important;color:#4a4a4a!important;border:1px solid #e3e0da!important;box-shadow:0 4px 14px rgba(0,0,0,.12)!important;}'+
    '#zgm-simple-trigger:hover{box-shadow:0 6px 18px rgba(0,0,0,.16)!important;}'+
    '#zgm-simple-overlay{background:rgba(0,0,0,.25)!important;}'+
    '#zgm-simple-overlay button.primary{background:#efebe4!important;color:#2b2b2b!important;border-color:#ddd7cd!important;}'+
    '#zgm-simple-overlay button.primary:hover{background:#e6e0d6!important;}';
  (document.head||document.documentElement).appendChild(css);
  // 2026-12-08: 한 번에 불러오는 대화를 50턴 → 100턴으로 늘림 (원작자 코드를 받아서 숫자만 바꿔 넣음, 실패하면 원본 그대로)
  if(window.__zsPatched_simple_memory)return; // 마스터 로더 1.5.0 이상: 로더가 100턴으로 고친 원본을 따로 넣어줌
  var SRC='https://simple-memory.netlify.app/simple-memory.js?v='+Date.now();
  var plain=function(){var s=document.createElement('script');s.src=SRC;s.async=false;s.onerror=function(){console.error('[Zeta GPT Memory] simple-memory.js 불러오기 실패');};(document.head||document.documentElement).appendChild(s);};
  fetch(SRC,{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(code){
    code=code.replace('const MAX_TURNS = 50;','const MAX_TURNS = 100;').replace('Math.min(70, Math.ceil(requested * 1.25))','Math.min(140, Math.ceil(requested * 1.25))');
    var s=document.createElement('script');s.textContent=code+'\n//# sourceURL=simple-memory.netlify.app/simple-memory.js';(document.head||document.documentElement).appendChild(s);s.remove();
  }).catch(plain);
})();
