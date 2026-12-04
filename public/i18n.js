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
  const LEAD2 = /^[^\p{L}\p{N}{]+/u, TRAIL2 = /[^\p{L}\p{N}.!?)}…"”]+$/u;
  function look(core) {
    let out = exact.get(core);
    if (out == null) {
      for (const t of tpls) {
        const r = t.re.exec(core); if (!r) continue;
        const g = {}; t.idx.forEach((n, i) => { g[n] = tr(r[i + 1]); });
        out = t.out.replace(/\{(\d+)\}/g, (_, n) => (g[n] == null ? '' : g[n])); break;
      }
    }
    return out;
  }
  function tr(s) {
    if (!on || !s || typeof s !== 'string') return s;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    if (!core) return s;
    let out = null;
    // ưu tiên bản dịch của chuỗi đã bỏ emoji đầu/cuối (bản dịch tay), rồi mới tới chuỗi nguyên
    const ld = (LEAD2.exec(core) || [''])[0], core1 = core.slice(ld.length), tl = (TRAIL2.exec(core1) || [''])[0], core2 = core1.slice(0, core1.length - tl.length);
    if (core2 && core2 !== core) { const o = look(core2); if (o != null) out = ld + o + tl; }
    if (out == null) out = look(core);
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
  const star = (cx, cy, R, rot) => { const r = R * 0.382, pts = []; for (let i = 0; i < 10; i++) { const a = (rot == null ? -90 : rot) * Math.PI / 180 + i * Math.PI / 5, q = i % 2 ? r : R; pts.push((cx + q * Math.cos(a)).toFixed(2) + ',' + (cy + q * Math.sin(a)).toFixed(2)); } return pts.join(' '); };
  const smallStar = (cx, cy, R) => star(cx, cy, R, Math.atan2(5 - cy, 5 - cx) * 180 / Math.PI);   // Trung Quốc: một đỉnh ngôi sao nhỏ hướng về tâm sao lớn
  const bars = (kinds) => kinds.map((k, i) => { const y = -25 + i * 3; return k ? `<rect x="-6" y="${y - 1}" width="12" height="2"/>` : `<rect x="-6" y="${y - 1}" width="5" height="2"/><rect x="1" y="${y - 1}" width="5" height="2"/>`; }).join('');
  const tri = (top, bottom) => `<g fill="#000">${bars(top)}<g transform="translate(0 44) scale(1 1)">${bars(bottom).replace(/y="(-?[\d.]+)"/g, (m, v) => `y="${v}"`)}</g></g>`;
  const FLAG = {
    /* Việt Nam: nền đỏ, sao vàng 5 cánh nằm giữa, đường kính đường tròn ngoại tiếp = 2/3 chiều cao */
    vi: { vb: '0 0 30 20', d: () => `<rect width="30" height="20" fill="#da251d"/><polygon points="${star(15, 10, 20 / 3)}" fill="#ffff00"/>` },
    /* Vương quốc Anh (Union Jack) */
    en: { vb: '0 0 60 40', d: () => '<clipPath id="fl_uk"><path d="M30 20h30v20zv20h-30zh-30v-20zv-20h30z"/></clipPath><rect width="60" height="40" fill="#012169"/><path d="M0 0L60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0L60 40M60 0L0 40" clip-path="url(#fl_uk)" stroke="#c8102e" stroke-width="5.3"/><path d="M30 0V40M0 20H60" stroke="#fff" stroke-width="13.3"/><path d="M30 0V40M0 20H60" stroke="#c8102e" stroke-width="8"/>' },
    /* Trung Quốc: sao lớn tâm (5,5) R=3; bốn sao nhỏ R=1 tại (10,2) (12,4) (12,7) (10,9) */
    zh: { vb: '0 0 30 20', d: () => `<rect width="30" height="20" fill="#ee1c25"/><g fill="#ffff00"><polygon points="${star(5, 5, 3)}"/><polygon points="${smallStar(10, 2, 1)}"/><polygon points="${smallStar(12, 4, 1)}"/><polygon points="${smallStar(12, 7, 1)}"/><polygon points="${smallStar(10, 9, 1)}"/></g>` },
    /* Hàn Quốc (Thái Cực kỳ): nền trắng, thái cực đỏ-xanh đường kính 1/2 chiều cao, tứ quái ở bốn góc */
    ko: { vb: '-36 -24 72 48', d: () => `<rect x="-36" y="-24" width="72" height="48" fill="#fff"/><g transform="rotate(-56.3099325)"><circle r="12" fill="#cd2e3a"/><path d="M0-12A12 12 0 0 0 0 12A6 6 0 0 0 0 0A6 6 0 0 1 0-12Z" fill="#0047a0"/>${tri([1, 1, 1], [0, 0, 0])}</g><g transform="rotate(56.3099325)">${tri([0, 1, 0], [1, 0, 1])}</g>` },
    /* Nhật Bản: nền trắng, hình tròn đỏ đường kính 3/5 chiều cao */
    ja: { vb: '0 0 30 20', d: () => '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>' },
    /* Thái Lan: 5 sọc đỏ - trắng - xanh (gấp đôi) - trắng - đỏ, tỉ lệ 1:1:2:1:1 */
    th: { vb: '0 0 30 20', d: () => '<rect width="30" height="20" fill="#a51931"/><rect y="10/3" width="30" height="40/3" fill="#f4f5f8"/><rect y="20/3" width="30" height="20/3" fill="#2d2a4a"/>'.replace(/"(\d+)\/(\d+)"/g, (m, a, b) => `"${(a / b).toFixed(4)}"`) }
  };
  const flagSvg = (c) => { const f = FLAG[c] || FLAG.vi; return `<svg class="flag" viewBox="${f.vb}" width="30" height="20" aria-hidden="true"><g>${f.d()}</g></svg>`; };
  I.flagSvg = flagSvg;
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
