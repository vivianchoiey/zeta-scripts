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
    let source = await loadLatestSource();
    // [Vivian 패치] 문단 띄우기: 한 덩어리로 붙은 긴 지문을 [대화]·대사·문장 단위로 문단 나누기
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
    window.__zsSplitParas = zsSplitParas;
    const ANCHOR = 'if (mode === "paragraphs" && speakerOptions.mergeParagraphActions) {';
    if (source.includes(ANCHOR)) {
      source = source.replace(ANCHOR, 'if (mode === "paragraphs" && typeof window.__zsSplitParas === "function") { try { transformed = window.__zsSplitParas(transformed); } catch (e) {} }\n    ' + ANCHOR);
    } else console.warn("[ZETA 줄 정리] 문단 나누기 패치 위치를 못 찾음(원작자 업데이트)");
    // [Vivian 패치] 지문 합치기: 빈 줄(문단) 너머까지 몽땅 합치던 것 → 같은 문단 안에서 이어진 지문만 합치기
    source = source.replace('\\*[ \\t\\r\\n]+\\*(', '\\*(?:[ \\t]+|[ \\t]*\\r?\\n[ \\t]*)\\*(');
    // [Vivian 패치] *[카톡 대사]* 뒤에 마침표 붙이지 않기
    source = source.replace('!/[.!?…。！？,;:~]$/.test(content)', '!/[.!?…。！？,;:~\\]]$/.test(content)');
    (0, eval)(`${source}\n//# sourceURL=${cleanUrl}`);
  } catch (error) {
    showLoadError(error);
  }
})();
