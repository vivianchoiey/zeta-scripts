// ==UserScript==
// @name         ZETA 보이는 메시지 줄 합치기
// @namespace    local.zeta.tools
// @version      2.6.0
// @description  Stay·템퍼몽키·유저스크립트 앱에서 실행할 때마다 최신 정리 기능을 불러옵니다.
// @match        https://zeta-ai.io/*
// @match        https://*.zeta-ai.io/*
// @match        https://frame.pingpong.ai/v*/*
// @run-at       document-idle
// @inject-into  content
// @downloadURL  https://zeta-line-clean.netlify.app/zeta-visible-join.user.js
// @updateURL    https://zeta-line-clean.netlify.app/zeta-visible-join.meta.js
// @connect      zeta-line-clean.netlify.app
// @grant        GM.xmlHttpRequest
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(async () => {
  "use strict";

  const cleanUrl = "https://zeta-line-clean.netlify.app/clean.js";
  const requestUrl = `${cleanUrl}?runtime=${Date.now()}`;
  const details = {
    method: "GET",
    url: requestUrl,
    responseType: "text",
    timeout: 15000,
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
  };

  function requestWithApi(request) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        callback(value);
      };
      const requestDetails = {
        ...details,
        onload: (response) => finish(resolve, response),
        onerror: (error) =>
          finish(reject, error instanceof Error ? error : new Error("clean.js 네트워크 요청 실패")),
        ontimeout: () => finish(reject, new Error("clean.js 네트워크 요청 시간 초과")),
      };

      try {
        const result = request(requestDetails);
        if (result && typeof result.then === "function") {
          result.then(
            (response) => finish(resolve, response),
            (error) => finish(reject, error),
          );
        }
      } catch (error) {
        finish(reject, error);
      }
    });
  }

  async function loadLatestSource() {
    let response;

    if (typeof GM_xmlhttpRequest === "function") {
      response = await requestWithApi((requestDetails) => GM_xmlhttpRequest(requestDetails));
    } else if (typeof GM !== "undefined" && typeof GM.xmlHttpRequest === "function") {
      response = await requestWithApi((requestDetails) => GM.xmlHttpRequest(requestDetails));
    } else {
      const fetched = await fetch(requestUrl, { cache: "no-store" });
      response = { status: fetched.status, responseText: await fetched.text() };
    }

    const status = Number(response?.status || 0);
    if (status < 200 || status >= 300) {
      throw new Error(`clean.js 응답 오류: ${status || "상태 없음"}`);
    }

    const source = response.responseText || response.response;
    if (typeof source !== "string" || !source.includes("__ZETA_TEXT_CLEANER__")) {
      throw new Error("clean.js 응답 내용이 올바르지 않습니다.");
    }
    return source;
  }

  function showLoadError(error) {
    console.error("[ZETA 줄 정리] 최신 clean.js 로드 실패", error);
    document.getElementById("zeta-runtime-loader-error")?.remove();

    const notice = document.createElement("div");
    notice.id = "zeta-runtime-loader-error";
    notice.textContent = "ZETA 줄 정리 최신 코드를 불러오지 못했습니다.";
    Object.assign(notice.style, {
      position: "fixed",
      right: "16px",
      bottom: "16px",
      zIndex: "2147483647",
      padding: "10px 12px",
      border: "1px solid rgba(255,255,255,.2)",
      borderRadius: "10px",
      background: "rgba(25,25,28,.96)",
      color: "#fff",
      font: "600 13px/1.4 -apple-system,BlinkMacSystemFont,sans-serif",
    });
    document.body?.appendChild(notice);
  }

  try {
    const source = await loadLatestSource();
    (0, eval)(`${source}\n//# sourceURL=${cleanUrl}`);
  } catch (error) {
    showLoadError(error);
  }
})();
