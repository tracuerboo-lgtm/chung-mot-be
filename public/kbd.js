/* Bàn phím riêng trong game (Telex) + các nền họa tiết bán trong cửa hàng */
(function () {
  'use strict';
  const svgU = (w, h, body) => `url('data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`).replace(/'/g, '%27')}')`;
  const paw = (c, o) => `<g fill="${c}" opacity="${o}"><ellipse cx="10" cy="12" rx="3.2" ry="4"/><ellipse cx="18" cy="8" rx="3.2" ry="4"/><ellipse cx="26" cy="12" rx="3.2" ry="4"/><ellipse cx="18" cy="20" rx="6" ry="5"/></g>`;
  const star = (x, y, c, o) => `<path transform="translate(${x} ${y})" d="M0-6L1.6-1.6 6 0 1.6 1.6 0 6-1.6 1.6-6 0-1.6-1.6z" fill="${c}" opacity="${o}"/>`;
  const heart = (x, y, c, o) => `<path transform="translate(${x} ${y})" d="M0 6C-9-1-5-8 0-3 5-8 9-1 0 6z" fill="${c}" opacity="${o}"/>`;
  // id, tên, ảnh nền (lặp), cỡ ô, màu nền
  const BGS = [
    ['kb_paw', 'Dấu chân thú cưng', svgU(40, 40, paw('#f3b9a0', .55)), 40, '#fff3d8,#ffe2a8'],
    ['kb_dots', 'Chấm bi & sao nhỏ', svgU(36, 36, `<circle cx="9" cy="9" r="3.4" fill="#ffc3d6" opacity=".8"/>${star(27, 26, '#ffd24d', .9)}`), 36, '#fff6e6,#ffe9c4'],
    ['kb_gingham', 'Ca-rô & trái tim', svgU(48, 48, `<rect width="24" height="24" fill="#ffd0dc" opacity=".5"/><rect x="24" y="24" width="24" height="24" fill="#ffd0dc" opacity=".5"/>${heart(36, 12, '#ff8fb3', .8)}`), 48, '#fff4ec,#ffe6d6'],
    ['kb_cloud', 'Mây & cầu vồng', svgU(56, 40, `<path d="M8 28q-5-8 3-10 2-7 9-3 5-5 10 1 7 0 6 7 3 6-4 8H12q-6 0-4-3z" fill="#fff" stroke="#bfe3f5" stroke-width="1.5"/><path d="M40 12q5-7 11 0" stroke="#ff9db5" stroke-width="2" fill="none" opacity=".8"/><path d="M42 14q3-4 7 0" stroke="#ffd24d" stroke-width="2" fill="none" opacity=".8"/>`), 56, '#e6f5ff,#cfeafa'],
    ['kb_flower', 'Hoa cúc nhỏ', svgU(44, 44, `<g transform="translate(14 14)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-5" rx="3" ry="4.5" fill="#fff" stroke="#f2c25a" stroke-width=".8" transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#ffd24d"/></g><circle cx="34" cy="32" r="2.5" fill="#ffc3d6"/>`), 44, '#f0fadd,#dcf2bd'],
    ['kb_candy', 'Kẹo & bánh quy', svgU(52, 40, `<rect x="6" y="10" width="16" height="9" rx="4.5" fill="#ff9db5" opacity=".85"/><path d="M6 14.5l-4-3v6zM22 14.5l4-3v6z" fill="#ff9db5" opacity=".85"/><circle cx="38" cy="28" r="7" fill="#e8b878" opacity=".85"/><circle cx="36" cy="26" r="1.2" fill="#8a5a3a"/><circle cx="40" cy="30" r="1.2" fill="#8a5a3a"/><circle cx="39" cy="25" r="1.2" fill="#8a5a3a"/>`), 52, '#fff0f4,#ffdbe6'],
    ['kb_sea', 'Biển & cá nhỏ', svgU(56, 40, `<path d="M0 12q7-6 14 0t14 0 14 0 14 0" stroke="#9fd6ee" stroke-width="2" fill="none"/><path d="M10 30q6-6 12 0-6 6-12 0zM22 30l5-4v8z" fill="#ffb27a" opacity=".85"/><circle cx="40" cy="26" r="2" fill="#fff" stroke="#9fd6ee"/>`), 56, '#e4f6fb,#c9ecf5'],
    ['kb_leaf', 'Lá xanh rừng', svgU(44, 44, `<path d="M8 20q2-12 14-14 0 12-14 14zM8 20l8-8" fill="#8fd18a" stroke="#6cb36e" stroke-width="1" opacity=".85"/><path d="M30 40q2-9 11-10 0 9-11 10z" fill="#b6e39a" opacity=".85"/>`), 44, '#eef8d8,#d6efb4'],
    ['kb_star', 'Sao đêm', svgU(44, 44, `${star(10, 10, '#ffd24d', .95)}${star(32, 30, '#fff', .9)}<circle cx="30" cy="9" r="1.6" fill="#fff" opacity=".8"/><circle cx="8" cy="34" r="1.4" fill="#fff" opacity=".7"/>`), 44, '#6a5aa0,#3a2f78'],
  ];
  const BY = {}; BGS.forEach(b => { BY[b[0]] = b; });
  const bgCss = (id) => { const b = BY[id] || BGS[0]; return `background-image:${b[2]},linear-gradient(${b[4].split(',').map(x => x).join(',')});background-size:${b[3]}px,100% 100%`; };

  /* ---------- Telex tiếng Việt ---------- */
  const TONES = { s: '́', f: '̀', r: '̉', x: '̃', j: '̣' }, TONE_RE = /[̣̀́̃̉]/g;
  const VOW = 'aăâeêioôơuưy';
  const lowerNoTone = (ch) => ch.normalize('NFD').replace(TONE_RE, '').normalize('NFC');
  const isV = (ch) => VOW.includes(lowerNoTone(ch).toLowerCase());
  const keepCase = (src, out) => src !== src.toLowerCase() ? out.toUpperCase() : out;
  const MOD = { a: { a: 'â', w: 'ă' }, e: { e: 'ê' }, o: { o: 'ô', w: 'ơ' }, u: { w: 'ư' } };
  function placeTone(chars, tone) {   // chars: mảng ký tự không dấu thanh
    if (!tone) return chars.join('');
    const lw = chars.map(c => c.toLowerCase());
    let vs = []; lw.forEach((c, i) => { if (VOW.includes(c)) vs.push(i); });
    if (lw[0] === 'q' && lw[1] === 'u') vs = vs.filter(i => i !== 1);
    if (lw[0] === 'g' && lw[1] === 'i' && vs.length > 1) vs = vs.filter(i => i !== 1);
    if (!vs.length) return chars.join('');
    let k;
    const marked = vs.filter(i => 'ăâêôơư'.includes(lw[i]));
    if (marked.length) k = marked[marked.length - 1];
    else if (vs.length === 1) k = vs[0];
    else {
      const open = vs[vs.length - 1] === chars.length - 1, pair = lw.slice(vs[0], vs[vs.length - 1] + 1).join('');
      if (!open) k = vs.length === 2 ? vs[1] : vs[1];
      else if (vs.length === 2) k = ['oa', 'oe', 'uy'].includes(pair) ? vs[1] : vs[0];
      else k = vs[1];
    }
    return chars.map((c, i) => i === k ? (c + tone).normalize('NFC') : c).join('');
  }
  function telexAppend(text, ch) {
    const m = text.match(/([^\s]*)$/), word = m[1], pre = text.slice(0, text.length - word.length);
    const l = ch.toLowerCase();
    // tách dấu thanh
    let tone = ''; const bare = [...word.normalize('NFD')].reduce((a, c) => { if (TONES.s === c || TONES.f === c || TONES.r === c || TONES.x === c || TONES.j === c) tone = c; else a.push(c); return a; }, []).join('').normalize('NFC');
    const chars = [...bare], hasV = chars.some(isV);
    if (TONES[l] && hasV) { const same = tone === TONES[l]; return pre + placeTone(chars, same ? '' : TONES[l]) + (same ? ch : ''); }
    if (l === 'z' && tone) return pre + chars.join('');
    if (l === 'd') { for (let i = chars.length - 1; i >= 0; i--) { const c = chars[i].toLowerCase(); if (c === 'd') { chars[i] = keepCase(chars[i], 'đ'); return pre + placeTone(chars, tone); } if (c === 'đ') { chars[i] = keepCase(chars[i], 'd'); return pre + placeTone(chars, tone) + ch; } } }
    if ('aeo'.includes(l) || l === 'w') {
      for (let i = chars.length - 1; i >= 0; i--) {
        const c = chars[i].toLowerCase();
        if (l !== 'w' && c === l && MOD[c][l]) { if (chars.slice(i + 1).some(isV) && i < chars.length - 2) break; chars[i] = keepCase(chars[i], MOD[c][l]); return pre + placeTone(chars, tone); }
        if (l === 'w' && MOD[c] && MOD[c].w) {
          if (c === 'o' && i > 0 && ['u', 'ư'].includes(chars[i - 1].toLowerCase())) { chars[i - 1] = keepCase(chars[i - 1], 'ư'); }
          chars[i] = keepCase(chars[i], MOD[c].w); return pre + placeTone(chars, tone);
        }
        const rev = { â: 'a', ê: 'e', ô: 'o' }[c]; if (rev && l === rev) { chars[i] = keepCase(chars[i], rev); return pre + placeTone(chars, tone) + ch; }
        if (!isV(chars[i]) && i < chars.length - 3) break;
      }
      if (l === 'w') return pre + placeTone(chars, tone) + keepCase(ch, 'ư');
    }
    return text + ch;
  }

  /* ---------- Bàn phím ---------- */
  const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], NUM = ['1234567890', '-/:;()&@"', '.,?!\'#%+=*'];
  let el = null, st = null;
  const CSS = `.kbd{position:fixed;left:0;right:0;bottom:0;z-index:99999;padding:8px 6px calc(12px + env(safe-area-inset-bottom,0px));box-sizing:border-box;border-top:3px solid #4a2c2a;border-radius:22px 22px 0 0;font-family:inherit;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:contain;animation:kbup .18s ease-out}
@keyframes kbup{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}
.kbd .kin{display:flex;gap:6px;align-items:center;margin-bottom:6px}.kbd .kf{flex:1;min-height:38px;max-height:76px;overflow-y:auto;border-radius:19px;background:#fff;border:2.5px solid #4a2c2a;color:#4a2c2a;padding:7px 14px;font-size:16px;line-height:1.25;word-break:break-word}
.kbd .kf:empty:before{content:attr(data-ph);color:#4a2c2a88}.kbd .kf .cur{display:inline-block;width:2px;height:1em;background:#4a2c2a;vertical-align:-2px;animation:kbbl 1s steps(2) infinite}@keyframes kbbl{50%{opacity:0}}
.kbd .ks{min-width:44px;height:40px;border-radius:20px;background:#ff8fb3;border:2.5px solid #4a2c2a;color:#4a2c2a;font-weight:800;font-size:14px;padding:0 10px;font-family:inherit}
.kbd .kx{height:40px;border-radius:20px;background:#fff;border:2.5px solid #4a2c2a;color:#4a2c2a;font-weight:800;font-size:13px;padding:0 10px;font-family:inherit}
.kbd .kr{display:flex;gap:4px;justify-content:center;margin-top:6px;padding:0 2px}.kbd .kt{font-weight:800;font-size:13px;color:#4a2c2a;margin:0 4px 5px}.kbd .kk{-webkit-tap-highlight-color:transparent;touch-action:manipulation;flex:1;max-width:44px;height:clamp(38px,calc((100vw - 8px) / 10 * 1.3),46px);border-radius:10px;background:#fff;color:#4a2c2a;border:2.5px solid #4a2c2a;box-shadow:0 3px 0 #4a2c2a;font-size:19px;font-weight:700;display:flex;align-items:center;justify-content:center;font-family:inherit;padding:0}
.kbd .kk:active{transform:translateY(2px);box-shadow:0 1px 0 #4a2c2a}.kbd .kk.o{background:#ffcf4d}.kbd .kk.p{background:#ffb3c9}.kbd .kk.w{flex:1.6;max-width:58px;font-size:15px}.kbd .kk.sp{flex:5;max-width:none;font-size:15px}.kbd .kk.on{background:#ffb3c9}`;
    const CSS2 = `.kbd.inline{position:static;z-index:auto;left:auto;right:auto;bottom:auto;margin-top:6px;padding:2px 2px 6px;border:2.5px solid #4a2c2a;border-radius:16px;animation:none}.kbd.inline .kr{margin-top:5px}.kbd.inline .kk{height:clamp(30px,calc(var(--appH,100dvh)*.043),42px)}`;
  /* Android: nếu bàn phím hệ thống vẫn bật (một số bộ gõ bỏ qua inputmode=none) thì giữ bàn phím game nằm TRÊN nó, không bị che */
  function sync() { if (!el || (st && st.o.host)) return; const v = window.visualViewport; if (!v) return; const gap = Math.max(0, Math.round(window.innerHeight - (v.offsetTop + v.height))); el.style.bottom = gap > 60 ? gap + 'px' : '0'; document.documentElement.style.setProperty('--kbh', (el.offsetHeight + (gap > 60 ? gap : 0)) + 'px'); }
  if (window.visualViewport) { visualViewport.addEventListener('resize', sync); visualViewport.addEventListener('scroll', sync); }
  document.addEventListener('contextmenu', (e) => { if (el && e.target.closest && (e.target.closest('.kbd') || e.target.closest('input'))) e.preventDefault(); }, true);
  function ensureCss() { if (document.getElementById('kbdCss')) return; const s = document.createElement('style'); s.id = 'kbdCss'; s.textContent = CSS + CSS2; document.head.append(s); }
  const esc = (s) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function close() { const ap = document.getElementById('app'); if (ap && ap.style.transform) ap.style.transform = ''; if (el) { el.remove(); el = null; document.body.classList.remove('kbd-open', 'kbd-inline'); document.documentElement.style.removeProperty('--kbh'); } st = null; }
  function open(o) {   // o: {text, bg, placeholder, onChange(text), onSend(text) -> Promise|void, max}
    ensureCss(); close(); st = { text: o.text || '', caps: false, num: false, o };
    el = document.createElement('div'); el.className = 'kbd' + (o.host ? ' inline' : ''); el.style.cssText = bgCss(o.bg).replace(/;$/, '') + ';';
    if (o.host) { o.host.append(el); document.body.classList.add('kbd-inline'); draw(); return { close, set: (t) => { if (st) { st.text = t; draw(); } } }; }   // bàn phím nằm gọn trong khung (chat), không nổi lên
    document.body.append(el); document.body.classList.add('kbd-open'); draw();
    const bump = () => { if (el) document.documentElement.style.setProperty('--kbh', el.offsetHeight + 'px'); };
    bump(); setTimeout(() => { bump(); sync(); }, 220);
    return { close, set: (t) => { if (st) { st.text = t; draw(); } } };
  }
  function draw() {
    if (!el) return; const o = st.o;
    const rows = st.num ? NUM : ROWS, L = (c) => (st.caps || o.upper) && !st.num ? c.toUpperCase() : c, SL = esc(o.sendLabel || 'Gửi'), shown = o.mask ? '•'.repeat([...st.text].length) : st.text;
    const row = (r) => `<div class="kr">${[...r].map(c => `<button type="button" class="kk" data-k="${esc(L(c))}">${esc(L(c))}</button>`).join('')}</div>`;
    el.innerHTML = `${o.title ? `<div class="kt">${esc(o.title)}</div>` : ''}${o.host ? '' : `<div class="kin"><div class="kf" data-ph="${esc(o.placeholder || 'Nhắn tin…')}">${esc(shown)}<span class="cur"></span></div><button type="button" class="ks" data-a="send">${SL}</button><button type="button" class="kx" data-a="close">Đóng</button></div>`}
      ${row(rows[0])}${row(rows[1])}<div class="kr"><button type="button" class="kk p w ${st.caps ? 'on' : ''}" data-a="shift">${st.num ? '#+=' : 'Hoa'}</button>${[...rows[2]].map(c => `<button type="button" class="kk" data-k="${esc(L(c))}">${esc(L(c))}</button>`).join('')}<button type="button" class="kk p w" data-a="del">Xóa</button></div>
      <div class="kr"><button type="button" class="kk o w" data-a="num">${st.num ? 'ABC' : '123'}</button><button type="button" class="kk sp" data-a="space">${st.num ? 'dấu cách' : 'Tiếng Việt · Telex'}</button><button type="button" class="kk o w" data-a="send">${SL}</button></div>`;
    const f = el.querySelector('.kf'); if (f) f.scrollTop = f.scrollHeight;
  }
  let guardUntil = 0;   // sau khi bấm Đóng, bỏ qua cú chạm ma (click) rơi xuống ô chat bên dưới để bàn phím không bật lại
  function set(t) { const max = (st.o.max || 200); st.text = t.slice(0, max); st.o.onChange && st.o.onChange(st.text); draw(); }
  /* cú chạm vào Xong/Đóng không được lọt xuống nút nằm dưới bàn phím (vd. "Mở sách") sau khi bàn phím biến mất */
  document.addEventListener('click', (e) => { if (performance.now() < guardUntil && !(e.target.closest && e.target.closest('.kbd'))) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('touchend', (e) => { if (performance.now() < guardUntil || (e.target.closest && e.target.closest('.kbd'))) e.preventDefault(); }, { capture: true, passive: false });   // iPhone: không sinh click ma sau khi nhấc tay
  document.addEventListener('pointerdown', (e) => {
    if (!el) return; const b = e.target.closest('.kbd button'); if (!b) return; e.preventDefault();
    if (b.dataset.k != null) { set(st.num || st.o.plain ? st.text + b.dataset.k : telexAppend(st.text, b.dataset.k)); if (st.caps) { st.caps = false; draw(); } return; }
    const a = b.dataset.a;
    if (a === 'space') set(st.text + ' ');
    else if (a === 'del') set([...st.text].slice(0, -1).join(''));
    else if (a === 'shift') { if (!st.num) { st.caps = !st.caps; draw(); } }
    else if (a === 'num') { st.num = !st.num; st.caps = false; draw(); }
    else if (a === 'close') { guardUntil = performance.now() + 700; close(); }
    else if (a === 'send') { guardUntil = performance.now() + 700; const o = st.o, t = st.text.trim(), cb = o.onSend; if (o.allowEmpty ? !!cb : (t && cb)) { if (!o.keep) set(''); cb(o.allowEmpty ? st.text : t); if (o.closeOnSend) close(); } }
  }, true);

  /* mọi ô nhập chữ trong game dùng bàn phím riêng */
  const TXT = 'input:not([type]),input[type=text],input[type=password],input[type=search]';
  const DESK = !!(window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches);   // máy tính có chuột + phím thật: gõ thẳng vào ô, không dùng bàn phím ảo
  const pick = (e) => { if (DESK) return null; const t = e.target; const i = t && t.closest ? t.closest(TXT) : null; return i && !i.dataset.nokb ? i : null; };
  const prep = (e) => { const i = pick(e); if (i) { i.readOnly = true; i.setAttribute('inputmode', 'none'); } };
  document.addEventListener('pointerdown', prep, true); document.addEventListener('touchstart', prep, true); document.addEventListener('mousedown', prep, true);
  function lift(i) {   // đẩy cả màn hình lên nếu bàn phím che ô đang nhập
    const app = document.getElementById('app'); if (!app || !el) return;
    app.style.transition = 'transform .25s'; app.style.transform = '';
    const r = i.getBoundingClientRect(), top = el.getBoundingClientRect().top, d = r.bottom + 18 - top;
    if (d > 0) app.style.transform = 'translateY(' + -Math.min(d, Math.max(0, r.top - 70)) + 'px)';
  }
  function openFor(i) {
    const code = i.classList.contains('code-in'), pw = i.type === 'password' || i.dataset.pw === '1';
    open({ text: i.value, bg: window.KBD.bgFn && window.KBD.bgFn(), placeholder: i.placeholder || '', max: i.maxLength > 0 ? i.maxLength : 60, plain: code || pw, upper: code || i.getAttribute('autocapitalize') === 'characters', get mask() { return i.type === 'password'; }, sendLabel: 'Xong', allowEmpty: true, keep: true, closeOnSend: true, 
      onChange: (v) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); },
      onSend: () => { i.dispatchEvent(new Event('change', { bubbles: true })); } });
    setTimeout(() => lift(i), 60);
  }
  document.addEventListener('focusin', (e) => { const i = pick(e); if (!i) return; if (performance.now() < guardUntil) { i.blur(); return; } i.readOnly = true; i.setAttribute('inputmode', 'none'); if (!el) openFor(i); else if (st && st.o.__for !== i) openFor(i); if (st) st.o.__for = i; i.blur(); }, true);
  document.addEventListener('click', (e) => { const i = pick(e); if (performance.now() < guardUntil) return; if (i && (!el || st.o.__for !== i)) { openFor(i); st.o.__for = i; } }, true);
  document.addEventListener('pointerdown', (e) => { if (!el) return; const path = e.composedPath ? e.composedPath() : []; if (path.some(n => n.classList && (n.classList.contains('kbd') || n.classList.contains('pweye') || n.id === 'tabChat')) || pick(e)) return; close(); }, true);
  /* máy tính: bàn phím ảo đang mở (đổi tên bé…) vẫn gõ được bằng phím thật */
  document.addEventListener('keydown', (e) => {
    if (!el || !st || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const k = e.key;
    if (k === 'Escape') { e.preventDefault(); guardUntil = performance.now() + 300; close(); return; }
    if (k === 'Enter') { e.preventDefault(); const b = el.querySelector('[data-a=send]'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return; }
    if (k === 'Backspace') { e.preventDefault(); set([...st.text].slice(0, -1).join('')); return; }
    if (k.length === 1) { e.preventDefault(); set(st.num || st.o.plain ? st.text + (st.o.upper ? k.toUpperCase() : k) : telexAppend(st.text, k)); }
  }, true);
  window.KBD = { desk: DESK, guard: () => performance.now() < guardUntil, BGS, bgCss, open, close, redraw: () => { if (el) draw(); }, isOpen: () => !!el, telexAppend, thumb: (id) => `<div class="kbthumb" style="${bgCss(id)}"><i></i><i></i><i></i><i></i><i></i></div>` };
})();
