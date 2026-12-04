/* Đa ngôn ngữ: chữ gốc trong game là tiếng Việt. Khi chọn ngôn ngữ khác, mọi chữ hiện ra (kể cả thông báo từ máy chủ)
   được dịch lúc hiển thị bằng từ điển: key = câu tiếng Việt, {0} {1}... = phần thay đổi (tên, số). */
(function (root) {
  const KEY = 'petduo.lang';
  const LANGS = { vi: { name: 'Tiếng Việt', short: '🇻🇳' } }, DICT = {};
  const I = root.I18N = { langs: LANGS, cur: 'vi', missing: new Set() };
  const VI = /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i;
  let exact = new Map(), tpls = [], on = false;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function build(code) {
    exact = new Map(); tpls = [];
    const src = DICT[code] || {}, d = {};
    const LEAD = /^[^\p{L}\p{N}{]+/u, TRAIL = /[^\p{L}\p{N}.!?)}…"”]+$/u;   // bỏ emoji đầu/cuối: chữ và icon thường nằm ở hai phần tử khác nhau
    for (const k of Object.keys(src)) {
      d[k] = src[k];
      for (const re of [LEAD, TRAIL]) {
        const k2 = k.replace(re, '').trim(), v2 = src[k].replace(re, '').trim();
        if (k2 && v2 && k2 !== k && !(k2 in src) && !(k2 in d)) d[k2] = v2;
      }
    }
    for (const k of Object.keys(d)) {
      if (/\{\d+\}/.test(k)) {
        const parts = k.split(/(\{\d+\})/), idx = [];
        const re = '^' + parts.map(p => { const m = /^\{(\d+)\}$/.exec(p); if (m) { idx.push(+m[1]); return '([\\s\\S]*?)'; } return esc(p); }).join('') + '$';
        tpls.push({ re: new RegExp(re), idx, out: d[k], len: k.replace(/\{\d+\}/g, '').length });
      } else exact.set(k, d[k]);
    }
    tpls.sort((a, b) => b.len - a.len);
  }
  function tr(s) {
    if (!on || !s || typeof s !== 'string') return s;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    if (!core) return s;
    let out = exact.get(core);
    if (out == null) {
      for (const t of tpls) {
        const r = t.re.exec(core); if (!r) continue;
        const g = {}; t.idx.forEach((n, i) => { g[n] = tr(r[i + 1]); });
        out = t.out.replace(/\{(\d+)\}/g, (_, n) => (g[n] == null ? '' : g[n])); break;
      }
    }
    if (out == null) { if (VI.test(core)) I.missing.add(core); return s; }
    return m[1] + out + m[3];
  }
  I.tr = tr;

  /* ---- áp dụng vào DOM ---- */
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const recs = new WeakMap(), tracked = [];   // node/phần tử -> {vi,out} (hoặc theo thuộc tính)
  const track = (n) => { tracked.push(new WeakRef(n)); if (tracked.length > 6000) { for (let i = tracked.length - 1; i >= 0; i--) if (!tracked[i].deref()) tracked.splice(i, 1); } };
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  function doText(n) {
    let r = recs.get(n);
    if (r && n.data === r.out) return;
    const vi = n.data, out = tr(vi);
    if (!r) track(n);
    recs.set(n, { vi, out }); if (out !== vi) n.data = out;
  }
  function doAttr(el, a) {
    const v = el.getAttribute(a); if (v == null) return;
    let r = recs.get(el); if (!r) { r = {}; recs.set(el, r); track(el); }
    if (r[a] && r[a].out === v) return;
    const out = tr(v); r[a] = { vi: v, out }; if (out !== v) el.setAttribute(a, out);
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) { if (!SKIP[node.parentNode && node.parentNode.nodeName]) doText(node); return; }
    if (node.nodeType !== 1 || SKIP[node.nodeName]) return;
    ATTRS.forEach(a => { if (node.hasAttribute(a)) doAttr(node, a); });
    for (let c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  /* chữ dịch dài hơn tiếng Việt thì thu nhỏ cho vừa nút */
  let ft = 0;
  function fitBtns() {
    ft = 0; if (!on) return;
    document.querySelectorAll('.btn, .tabs button, .chip').forEach(b => {
      if (!b.offsetParent) return;
      if (b.dataset.fz) { b.style.fontSize = ''; delete b.dataset.fz; }
      if (b.scrollWidth <= b.clientWidth + 1) return;
      const f0 = parseFloat(getComputedStyle(b).fontSize); let f = f0;
      while (f > 11 && b.scrollWidth > b.clientWidth + 1) { f -= 1; b.style.fontSize = f + 'px'; }
      b.dataset.fz = '1';
    });
  }
  const sched = () => { if (!ft) ft = setTimeout(fitBtns, 150); };
  let obs = null;
  function start() {
    if (obs || !root.MutationObserver) return;
    obs = new MutationObserver((ms) => {
      if (!on) return;
      sched();
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') { if (!SKIP[m.target.parentNode && m.target.parentNode.nodeName]) doText(m.target); }
        else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function restore() {   // về tiếng Việt: trả lại chữ gốc
    for (const w of tracked) {
      const n = w.deref(); if (!n) continue; const r = recs.get(n); if (!r) continue;
      if (n.nodeType === 3) { if (n.data === r.out) n.data = r.vi; }
      else Object.keys(r).forEach(a => { if (r[a] && n.getAttribute(a) === r[a].out) n.setAttribute(a, r[a].vi); });
      recs.delete(n);
    }
    tracked.length = 0;
  }
  function apply(code) {
    const had = on;
    if (had) restore();
    I.cur = code; on = code !== 'vi' && !!DICT[code];
    if (on) { build(code); I.missing.clear(); start(); walk(document.body); }
    document.documentElement.lang = on ? code : 'vi';
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    sched();
    paintBtns();
  }
  I.add = (code, meta, dict) => { LANGS[code] = meta; DICT[code] = dict; };
  I.set = (code) => { if (!LANGS[code]) code = 'vi'; try { localStorage.setItem(KEY, code); } catch (e) {} apply(code); };

  /* ---- nút chọn ngôn ngữ + menu ---- */
  /* cờ vẽ bằng SVG (emoji cờ không hiện trên Windows / một số máy) */
  const star = (cx, cy, R, rot) => { const r = R * 0.382, pts = []; for (let i = 0; i < 10; i++) { const a = (rot || -90) * Math.PI / 180 + i * Math.PI / 5, q = i % 2 ? r : R; pts.push((cx + q * Math.cos(a)).toFixed(2) + ',' + (cy + q * Math.sin(a)).toFixed(2)); } return pts.join(' '); };
  const FLAG = {
    vi: () => `<rect width="30" height="20" fill="#da251d"/><polygon points="${star(15, 10.6, 6.2)}" fill="#ffff00"/>`,
    en: () => '<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c8102e" stroke-width="3.4"/>',
    zh: () => `<rect width="30" height="20" fill="#de2910"/><polygon points="${star(6, 6, 3.8)}" fill="#ffde00"/><polygon points="${star(12, 2.6, 1.2, -60)}" fill="#ffde00"/><polygon points="${star(14.4, 5, 1.2, -30)}" fill="#ffde00"/><polygon points="${star(14.4, 8.4, 1.2, 0)}" fill="#ffde00"/><polygon points="${star(12, 11, 1.2, 30)}" fill="#ffde00"/>`,
    ko: () => '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="5" fill="#cd2e3a"/><path d="M10 10a5 5 0 0 0 10 0a2.5 2.5 0 0 0-5 0a2.5 2.5 0 0 1-5 0z" fill="#0047a0"/><g stroke="#000" stroke-width="1.1"><path d="M3 3l3.6-2.4M2 5l3.6-2.4M4 2l3.6-2.4" transform="translate(0 2.4)"/><path d="M26.4 17.4l3.6-2.4M24.4 16.4l3.6-2.4M25.4 18.6l3.6-2.4"/></g>',
    ja: () => '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>',
    th: () => '<rect width="30" height="20" fill="#a51931"/><rect y="3.3" width="30" height="13.4" fill="#f4f5f8"/><rect y="6.7" width="30" height="6.6" fill="#2d2a4a"/>'
  };
  const flagSvg = (c) => `<svg class="flag" viewBox="0 0 30 20" width="30" height="20" aria-hidden="true"><g>${(FLAG[c] || FLAG.vi)()}</g></svg>`;
  let pop = null;
  function paintBtns() {
    document.querySelectorAll('[data-langbtn]').forEach(b => { const t = b.querySelector('.lg-t'); if (t) t.innerHTML = flagSvg(I.cur); });
  }
  function closePop() { if (pop) { pop.remove(); pop = null; document.removeEventListener('pointerdown', outside, true); } }
  function outside(e) { if (pop && !pop.contains(e.target) && !e.target.closest('[data-langbtn]')) closePop(); }
  function openPop(btn) {
    if (pop) { closePop(); return; }
    pop = document.createElement('div'); pop.className = 'langpop'; pop.setAttribute('role', 'menu');
    pop.innerHTML = Object.keys(LANGS).map(c => `<button role="menuitem" data-l="${c}" class="${c === I.cur ? 'on' : ''}"><b>${flagSvg(c)}</b><span>${LANGS[c].name}</span></button>`).join('');
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.top = Math.round(r.bottom + 8) + 'px';
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, Math.round(r.left))) + 'px';
    pop.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (!b) return; I.set(b.dataset.l); closePop(); });
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  }
  I.openMenu = openPop;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-langbtn]'); if (b) { e.preventDefault(); openPop(b); } });

  function boot() {
    let c = 'vi'; try { c = localStorage.getItem(KEY) || 'vi'; } catch (e) {}
    if (c === 'vi' && !localStorage.getItem(KEY)) { try { const n = (navigator.language || '').slice(0, 2); if (n && n !== 'vi' && LANGS[n] && false) c = n; } catch (e) {} }
    apply(LANGS[c] ? c : 'vi');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0)); else setTimeout(boot, 0);
})(typeof window !== 'undefined' ? window : globalThis);
