// Zeta GPT Memory (대화 요약·서사 정리) — 원작자 배포본을 그대로 불러옴.
// 마스터 로더 1.3.0 이상은 원격 주소에서 직접 받아 넣고, 그 전 로더는 이 파일이 대신 불러온다.
(function(){
  if(window.__zsSimpleMemory)return;window.__zsSimpleMemory=1;
  var s=document.createElement('script');
  s.src='https://simple-memory.netlify.app/simple-memory.js?v='+Date.now();
  s.async=false;
  s.onerror=function(){console.error('[Zeta GPT Memory] simple-memory.js 불러오기 실패');};
  (document.head||document.documentElement).appendChild(s);
})();
