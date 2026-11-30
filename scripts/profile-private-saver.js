// ZETA 프로필 비캐 저장기 — 원작자 최신판(zetdal-secret-saver.netlify.app)을 그대로 불러옴.
// 바깥 제타 페이지에서만 실행(채팅 프레임 안에서는 안 띄움). 따로 깐 유저스크립트와 겹치면 버튼은 하나만 뜬다.
(function(){
  if(window.top!==window||!/(^|\.)zeta-ai\.io$/.test(location.hostname))return;
  if(window.__zsPrivateSaver)return;window.__zsPrivateSaver=1;
  var s=document.createElement('script');
  s.src='https://zetdal-secret-saver.netlify.app/zeta-profile-private-saver.user.js?v='+Date.now();
  s.dataset.zetaRuntime='1';
  s.dataset.zetaAutoUpdate='1';
  s.async=false;
  s.onerror=function(){console.error('[ZETA 프로필 비캐 저장기] 불러오기 실패');};
  (document.head||document.documentElement).appendChild(s);
})();
