// ==UserScript==
// @name         Zeta Mobile View
// @namespace    zeta-mobile-view
// @version      2.0.6
// @description  데스크탑에서도 제타를 모바일 폭으로 가운데에 보기 · 양옆 여백에 다른 도구 버튼을 두고 쓰기 · Alt+Shift+M 켜기/끄기
// @match        https://zeta-ai.io/*
// @grant        none
// @run-at       document-start
// @noframes
// ==/UserScript==

(() => {
    'use strict';

    const RUN_KEY = '__ZETA_MOBILE_VIEW_V203__';
    if (window[RUN_KEY]) return;
    window[RUN_KEY] = true;
    if (window.top !== window.self) return;
    if (document.contentType && document.contentType !== 'text/html') return;
    /* 마스터 로더용: 휴대폰(짧은 쪽 화면이 600px 미만)에서는 원래 모바일 화면이라 실행하지 않음 */
    try { if (Math.min(screen.width, screen.height) < 600) return; } catch (_) {}

    const STORE_KEY = 'zeta_mobile_view_v2';
    const POS_KEY = 'zeta_mobile_view_pos';
    const WIDTHS = [360, 390, 430, 480, 540];
    const DEFAULTS = { on: true, width: 430 };
    const HOTKEY = (e) => e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyM';

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
            const width = Number(saved.width);
            return {
                on: typeof saved.on === 'boolean' ? saved.on : DEFAULTS.on,
                width: width >= 320 && width <= 900 ? width : DEFAULTS.width,
            };
        } catch (_) {
            return { ...DEFAULTS };
        }
    }

    function save(settings) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch (_) {}
    }

    const settings = load();

    try {
        const url = new URL(location.href);
        const flag = url.searchParams.get('zmv');
        if (flag === 'off' || flag === 'on') {
            settings.on = flag === 'on';
            save(settings);
            url.searchParams.delete('zmv');
            history.replaceState(history.state, '', url.href);
        }
    } catch (_) {}

    const toggle = () => {
        settings.on = !settings.on;
        save(settings);
        location.reload();
    };
    window.addEventListener('keydown', (e) => {
        if (!HOTKEY(e)) return;
        e.preventDefault();
        e.stopPropagation();
        toggle();
    }, true);

    const W = settings.width;
    whenRoot(() => mountControls());
    if (!settings.on) return;

    const toPx = (value, unit) => (unit === 'rem' || unit === 'em' ? value * 16 : value);

    function rewriteQueryList(list) {
        return String(list).split(',').map((query) => {
            let ok = true;
            const replaced = query.replace(
                /\(\s*(min|max)-(?:device-)?width\s*:\s*([\d.]+)(px|rem|em)\s*\)/gi,
                (_, kind, value, unit) => {
                    const px = toPx(parseFloat(value), unit.toLowerCase());
                    if (kind.toLowerCase() === 'min' && W < px) ok = false;
                    if (kind.toLowerCase() === 'max' && W > px) ok = false;
                    return '(min-width:0px)';
                },
            ).replace(
                /\(\s*width\s*(>=|<=|>|<)\s*([\d.]+)(px|rem|em)\s*\)/gi,
                (_, op, value, unit) => {
                    const px = toPx(parseFloat(value), unit.toLowerCase());
                    const pass = op === '>=' ? W >= px : op === '<=' ? W <= px : op === '>' ? W > px : W < px;
                    if (!pass) ok = false;
                    return '(min-width:0px)';
                },
            );
            return ok ? replaced : 'not all';
        }).join(',');
    }

    function rewriteCss(css) {
        return css
            .replace(/@media([^{;]+)\{/g, (whole, query) => (/width/i.test(query) && !/\\/.test(query) ? `@media ${rewriteQueryList(query)}{` : whole))
            .replace(/\{([^{}]*)\}/g, (_, body) => `{${body.replace(/(-?\d*\.?\d+)(?:d|s|l)?vw\b/g, (m, n) => `calc(${n} * var(--zmv-vw))`)}}`)
            .replace(/\[data-wide\]/g, '[data-zmv-never]');
    }

    try {
        const nativeMatchMedia = window.matchMedia.bind(window);
        window.matchMedia = (query) => nativeMatchMedia(/width/i.test(query) ? rewriteQueryList(query) : query);
    } catch (_) {}

    whenRoot(() => {
        try {
            Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, get() { return W; } });
        } catch (_) {}
    });

    const baseStyle = document.createElement('style');
    baseStyle.id = 'zmv-base';
    baseStyle.textContent = `
:root { --zmv-vw:${W / 100}px; --full-width:${W}px !important; }
html { background:var(--zmv-outer, #16161a) !important; }
body { width:${W}px !important; max-width:100vw !important; margin:0 auto !important;
  min-height:100dvh; box-shadow:0 0 0 1px var(--zmv-edge, #ffffff12), 0 0 40px var(--zmv-shade, #0008); }
`;
    whenRoot(() => document.documentElement.appendChild(baseStyle));

    function parseRgb(color) {
        const m = String(color).match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?/i);
        if (!m) return null;
        let a = m[4] === undefined ? 1 : parseFloat(m[4]);
        if (String(m[4]).endsWith('%')) a /= 100;
        return { r: +m[1], g: +m[2], b: +m[3], a };
    }

    function sampleBackground() {
        const root = document.documentElement;
        const pastel = getComputedStyle(root).getPropertyValue('--zeta-pastel-page').trim();
        if (pastel) return pastel;
        if (!document.body) return '';
        const x = Math.round(window.innerWidth / 2);
        const y = Math.round(window.innerHeight * 0.55);
        const stack = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [];
        const start = stack.find((el) => el !== root && el.tagName !== 'IFRAME' &&
            !el.closest('#portal-container, #page-portal-container, [role="dialog"]'));
        for (let el = start; el && el !== root; el = el.parentElement) {
            const c = parseRgb(getComputedStyle(el).backgroundColor);
            if (c && c.a >= 0.95) return `rgb(${c.r}, ${c.g}, ${c.b})`;
        }
        return getComputedStyle(document.body).backgroundColor || '';
    }

    let lastOuter = '';
    function paintOuter() {
        let color = sampleBackground();
        if (!color) return;
        if (color === lastOuter) return;
        lastOuter = color;
        const probe = document.createElement('i');
        probe.style.color = color;
        document.documentElement.appendChild(probe);
        const rgb = parseRgb(getComputedStyle(probe).color);
        probe.remove();
        const dark = rgb ? (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) < 128 : true;
        const root = document.documentElement.style;
        root.setProperty('--zmv-outer', dark ? `color-mix(in srgb, ${color} 94%, #fff)` : `color-mix(in srgb, ${color} 95%, #000)`);
        root.setProperty('--zmv-edge', dark ? '#ffffff14' : '#0000000f');
        root.setProperty('--zmv-shade', dark ? '#0008' : '#0000001f');
    }
    setInterval(paintOuter, 1500);
    document.addEventListener('DOMContentLoaded', () => setTimeout(paintOuter, 300), { once: true });

    const ZETA_CSS = /^https:\/\/(?:[\w-]+\.)?zeta-ai\.io\//;
    const handled = new WeakSet();

    function handleLink(link) {
        if (handled.has(link) || !/\bstylesheet\b/i.test(link.rel || '') || !ZETA_CSS.test(link.href || '')) return;
        handled.add(link);
        fetch(link.href, { credentials: 'omit', cache: 'force-cache' })
            .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
            .then((css) => {
                if (!link.isConnected) return;
                const copy = document.createElement('style');
                copy.dataset.zmvSource = link.href;
                copy.textContent = rewriteCss(css);
                link.after(copy);
                link.dataset.zmvMedia = link.media || '';
                link.media = 'not all';
                remeasureSoon();
            })
            .catch(() => {});
    }

    let remeasureTimer = 0;
    function remeasureSoon() {
        clearTimeout(remeasureTimer);
        remeasureTimer = setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
    }

    const observer = new MutationObserver((records) => {
        for (const record of records) {
            for (const node of record.addedNodes) {
                if (node.nodeType === 1 && node.tagName === 'LINK') handleLink(node);
            }
        }
    });
    observer.observe(document, { childList: true, subtree: true });
    const narrow = () => {
        observer.disconnect();
        if (document.head) observer.observe(document.head, { childList: true });
        if (document.body) observer.observe(document.body, { childList: true });
        document.querySelectorAll('link').forEach(handleLink);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', narrow, { once: true });
    else narrow();

    function whenRoot(fn) {
        if (document.documentElement) { fn(); return; }
        const wait = new MutationObserver(() => {
            if (!document.documentElement) return;
            wait.disconnect();
            fn();
        });
        wait.observe(document, { childList: true });
    }

    function makeDraggable(el, isHandle) {
        const place = (x, y) => {
            const r = el.getBoundingClientRect();
            const nx = Math.max(4, Math.min(window.innerWidth - r.width - 4, x));
            const ny = Math.max(4, Math.min(window.innerHeight - r.height - 4, y));
            el.style.left = `${Math.round(nx)}px`;
            el.style.top = `${Math.round(ny)}px`;
            el.style.right = 'auto';
            el.style.bottom = 'auto';
        };
        try {
            const saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
            if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
                setTimeout(() => place(saved.x, saved.y), 0);
            }
        } catch (_) {}

        let drag = null;
        let lastDragEnd = 0;
        el.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || !isHandle(e)) return;
            const r = el.getBoundingClientRect();
            drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, left: r.left, top: r.top, moved: false };
        });
        window.addEventListener('pointermove', (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            const dx = e.clientX - drag.sx;
            const dy = e.clientY - drag.sy;
            if (!drag.moved) {
                if (Math.hypot(dx, dy) < 4) return;
                drag.moved = true;
                try { el.setPointerCapture(e.pointerId); } catch (_) {}
            }
            e.preventDefault();
            place(drag.left + dx, drag.top + dy);
        });
        const end = (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            if (drag.moved) {
                lastDragEnd = Date.now();
                const r = el.getBoundingClientRect();
                try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (_) {}
            }
            drag = null;
        };
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
        window.addEventListener('resize', () => {
            if (!el.style.left) return;
            const r = el.getBoundingClientRect();
            if (r.width) place(r.left, r.top);
        });
        return {
            justDragged: () => Date.now() - lastDragEnd < 300,
            refit: () => {
                if (!el.style.left) return;
                const r = el.getBoundingClientRect();
                if (r.width) place(r.left, r.top);
            },
        };
    }

    function mountControls() {
        if (document.getElementById('zmv-controls')) return;
        const host = document.createElement('div');
        host.id = 'zmv-controls';
        host.style.cssText = 'position:fixed;inset:auto;width:0;height:0;z-index:2147483647';
        const shadow = host.attachShadow({ mode: 'open' });
        const font = "system-ui,-apple-system,'Segoe UI','Malgun Gothic',sans-serif";
        if (settings.on) {
            shadow.innerHTML = `
<style>
.bar { position:fixed; left:12px; bottom:12px; display:flex; align-items:center; gap:6px; padding:5px 6px;
  border-radius:999px; background:#2a2a31; color:#c9c9d2; font:600 11px/1 ${font}; opacity:.35; transition:opacity .15s; }
.bar:hover, .bar:focus-within { opacity:1; }
.bar { touch-action:none; user-select:none; cursor:grab; width:max-content; white-space:nowrap; }
.bar:active { cursor:grabbing; }
.fold { width:24px; padding:0; display:flex; align-items:center; justify-content:center; cursor:inherit; }
.fold svg { width:12px; height:12px; pointer-events:none; }
.bar.folded { padding:4px; }
.bar.folded .full { display:none; }
select, button { height:24px; border:1px solid #44444d; border-radius:999px; background:#1c1c21; color:#e4e4ea;
  font:inherit; padding:0 8px; cursor:pointer; }
select:hover, button:hover { border-color:#777782; }
@media (max-width:${W + 200}px) { .bar { display:none; } }
</style>
<div class="bar" title="모바일 보기 · 끌어서 옮기기 (Alt+Shift+M으로 켜기/끄기)">
  <button type="button" class="fold"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg></button>
  <span class="full">모바일 보기</span>
  <select class="full" aria-label="화면 폭"></select>
  <button type="button" class="full off">끄기</button>
</div>`;
            const select = shadow.querySelector('select');
            const widths = WIDTHS.includes(W) ? WIDTHS : [...WIDTHS, W].sort((a, b) => a - b);
            widths.forEach((w) => {
                const option = document.createElement('option');
                option.value = String(w);
                option.textContent = `${w}px`;
                option.selected = w === W;
                select.appendChild(option);
            });
            select.addEventListener('change', () => {
                settings.width = Number(select.value);
                save(settings);
                location.reload();
            });
            shadow.querySelector('.off').addEventListener('click', toggle);
            const bar = shadow.querySelector('.bar');
            const fold = shadow.querySelector('.fold');
            const drag = makeDraggable(bar, (e) => !e.target.closest('select, .off'));
            const setFolded = (folded) => {
                bar.classList.toggle('folded', folded);
                fold.title = folded ? '펼치기' : '작게 접기';
                fold.setAttribute('aria-label', fold.title);
                fold.setAttribute('aria-expanded', String(!folded));
                drag.refit();
            };
            setFolded(true);
            try { localStorage.removeItem('zeta_mobile_view_fold'); } catch (_) {}
            fold.addEventListener('click', () => {
                if (drag.justDragged()) return;
                setFolded(!bar.classList.contains('folded'));
            });
        } else {
            shadow.innerHTML = `
<style>
button { position:fixed; left:10px; bottom:10px; width:26px; height:26px; padding:0; border:1px solid #0002;
  border-radius:999px; background:#ffffffd9; color:#333; box-shadow:0 2px 8px #0002; display:flex; align-items:center;
  justify-content:center; opacity:.3; cursor:pointer; transition:opacity .15s; touch-action:none; }
button:hover, button:focus-visible { opacity:1; }
svg { width:13px; height:13px; }
</style>
<button type="button" title="모바일 보기 켜기 (Alt+Shift+M) · 끌어서 옮기기" aria-label="모바일 보기 켜기">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>
</button>`;
            const button = shadow.querySelector('button');
            const drag = makeDraggable(button, () => true);
            button.addEventListener('click', () => { if (!drag.justDragged()) toggle(); });
        }
        document.documentElement.appendChild(host);
    }
})();
