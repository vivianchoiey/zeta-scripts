// 제타킷 K 런처 (원작자 ZETAKIT Floating Launcher 2.0.0을 마스터 로더용으로 옮김)
// 런처 본체(launcher.js)는 제타킷 서버에서 매번 불러오므로 원작자 업데이트가 바로 반영됨
// 바뀐 점: 제타 채팅 프레임 주소가 v1 → v2로 바뀌어서 프레임 버전과 상관없이 돌게 함
(() => {
  'use strict';
  const LAUNCHER_URL = 'https://zetakit.pages.dev/launcher.js';
  const isScene = location.hostname === 'frame.pingpong.ai';
  if (isScene && !/\/index\.html/.test(location.pathname) && !/^\/v\d+\/?$/.test(location.pathname)) return;
  if (!isScene && window.parent !== window) return;
  if (document.querySelector('script[data-zetakit-launcher="1"]')) return;
  const script = document.createElement('script');
  script.src = LAUNCHER_URL;
  script.async = true;
  script.dataset.zetakitLauncher = '1';
  script.onerror = () => console.warn('[ZETAKIT] launcher.js를 불러오지 못했습니다:', LAUNCHER_URL);
  (document.head || document.documentElement).appendChild(script);
})();
