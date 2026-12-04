/* Bé thứ hai: nút chuyển bé (góc trái dưới), bé còn lại đi lại trong phòng, hai giường, thông báo mở khóa, nhiệm vụ & chọn bé mới.
   Dữ liệu từ server: st.p2 (bé thứ hai), st.twin ({unlocked, done, steps, days, both, lv, reward}). */
(function (root) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (s) => (root.I18N && root.I18N.tr) ? root.I18N.tr(s) : s;
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } } };
  const P = () => root.PETS, H = () => root.HOME;
  const low = (st) => st && st.stats && ['satiety', 'water', 'hygiene', 'mood', 'energy', 'affection'].some(k => st.stats[k] < 30);
  const bedW = (pet) => (pet && pet.form === 'dog' ? 1.2 : 1);   // giường chó lớn hơn giường mèo ~20%
  const BED_CENTER = [72, 28];   // bé 1 (đứng phải) · bé 2 (đứng trái)
  let ctx = null, ghost = null, ghostT = null, gx = 28, lastPi = -1, fab = null, fanOpen = false, lastKey = '';

  function css() {
    if ($('#twCss')) return; const s = document.createElement('style'); s.id = 'twCss';
    s.textContent = `.twin .petwrap > .pet-box{width:44%}
.petwrap > .pet-box.ghost{z-index:1;transition:left 2.6s linear}.petwrap > .pet-box.ghost .pet{pointer-events:none}
.twfab,.twop{position:absolute;left:10px;bottom:10px;z-index:14;width:49px;height:49px;border-radius:50%;border:2px solid var(--brown,#4a2c2a);background:linear-gradient(180deg,#ffe08a,#ffc94a);box-shadow:0 2.5px 0 var(--brown,#4a2c2a),0 6px 10px rgba(0,0,0,.25);display:grid;place-items:center;padding:0;font-family:inherit;font-weight:800;font-size:24px;line-height:1;color:var(--brown,#4a2c2a)}
.twfab .im,.twop .im{width:41px;height:41px;border-radius:50%;overflow:hidden;background:#fff;border:2px solid var(--brown,#4a2c2a);display:block}.twfab .im,.twop .im{position:relative}.twfab .im svg,.twop .im svg{position:absolute;left:50%;top:50%;width:100%;height:100%;margin:0;transform:translate(-50%,-50%);transform-origin:50% 50%;display:block}.twfab>.tx{display:block;width:22px;height:22px}
.twop{left:10px;bottom:10px;z-index:13;width:49px;height:49px;background:#fff;opacity:0;transform:translate(0,0) scale(.4);pointer-events:none;transition:transform .28s ease-out,opacity .2s}.twop .im{width:41px;height:41px}
.twop em{top:50%!important;left:100%!important;transform:translate(7px,-50%)!important}.twop.add{background:#fffaf0;border-style:dashed;font-size:28px;color:#b08a6a}.twop.on{background:#ffd27a;box-shadow:0 0 0 3px #ff8fb3,0 2.5px 0 var(--brown,#4a2c2a)}
.twop.lock{background:#fff;border-style:solid;opacity:0}.twop.lock .im.sil{background:radial-gradient(circle at 50% 38%,#f4f1ee,#d9d3ce)}.twop.lock .im.sil svg{filter:brightness(0);opacity:.38}.twop .qm{position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);font:900 19px/1 var(--font-h,inherit);color:#fff;-webkit-text-stroke:2.5px #8a7f78;paint-order:stroke fill;text-shadow:0 1px 0 rgba(0,0,0,.12);animation:twq 1.8s ease-in-out infinite}@keyframes twq{50%{transform:translate(-50%,-58%) scale(1.12)}}.twop .lk{width:26px;height:26px;display:block;margin:auto}.twfab.open ~ .twop.lock{opacity:.95}.twop{filter:url(#shade);transition:transform .42s cubic-bezier(.2,.9,.3,1.25),opacity .2s}.twfab.open ~ .twop:nth-of-type(n){transition-delay:0s}.twfab{filter:url(#shade)}.twglass{position:absolute;z-index:17;transform:translate(-50%,calc(-100% - 8px));padding:5px 12px;border-radius:14px;font-weight:800;font-size:13px;white-space:nowrap;color:#4a2c2a;background:rgba(255,246,230,.58);-webkit-backdrop-filter:blur(8px) saturate(1.1);backdrop-filter:blur(8px) saturate(1.1);border:1.5px solid rgba(74,44,42,.55);box-shadow:0 2px 0 rgba(74,44,42,.25),0 6px 14px rgba(0,0,0,.18);pointer-events:none;animation:twgin .28s cubic-bezier(.2,1.3,.4,1) both}.twglass i{position:absolute;left:50%;bottom:-6px;width:10px;height:10px;transform:translateX(-50%) rotate(45deg);background:rgba(255,246,230,.9);border-right:1.5px solid rgba(74,44,42,.55);border-bottom:1.5px solid rgba(74,44,42,.55)}.twglass.out{animation:twgout .4s ease-in both}@keyframes twgin{from{opacity:0;transform:translate(-50%,calc(-100% - 2px)) scale(.85)}to{opacity:1;transform:translate(-50%,calc(-100% - 8px))}}@keyframes twgout{to{opacity:0;transform:translate(-50%,calc(-100% - 14px))}}.twfab.spin{animation:twspin .38s cubic-bezier(.2,.9,.3,1.3)}@keyframes twspin{from{transform:rotate(-90deg) scale(.8)}to{transform:none}}.twfab.open ~ .twop{opacity:1;pointer-events:auto;transform:translate(var(--dx),var(--dy)) scale(1)}
.twop em{position:absolute;left:50%;top:100%;transform:translate(-50%,2px);font-family:inherit;font-weight:800;font-size:11px;line-height:1.3;font-style:normal;background:#fffaf0;border:2px solid var(--brown,#4a2c2a);border-radius:9px;padding:0 6px;white-space:nowrap}
.twbd{position:absolute;top:-4px;right:-4px;width:15px;height:15px;border-radius:50%;background:#ff6f91;border:1.5px solid var(--brown,#4a2c2a);color:#fff;font-family:inherit;font-weight:800;font-size:10px;line-height:12px;text-align:center}
.twfab.pulse{animation:twp 1.6s ease-in-out infinite}@keyframes twp{50%{transform:scale(1.08)}}
.twv{position:fixed;inset:0;z-index:80;background:rgba(40,20,20,.55);display:flex;align-items:center;justify-content:center;padding:18px}
.twc{width:100%;max-width:350px;max-height:92%;overflow:auto;background:linear-gradient(180deg,#fffaf0,#fbe9cf);border:3px solid #4a2c2a;border-radius:24px;padding:18px 16px;box-shadow:0 10px 0 rgba(74,44,42,.35);color:#4a2c2a}
.twc h3{margin:0 0 4px;font-size:21px}.twc p{margin:4px 0 10px;font-size:14px;line-height:1.4;color:#7a5a4a}
.twb{display:block;width:100%;height:50px;border:3px solid #4a2c2a;border-radius:18px;background:linear-gradient(180deg,#ffa95a,#e8803a);color:#fff;font-family:inherit;font-weight:800;font-size:18px;box-shadow:0 4px 0 #4a2c2a;text-shadow:0 2px 0 rgba(74,44,42,.5);margin-top:8px}.twb.alt{background:linear-gradient(180deg,#6fd0e6,#3a9bbb)}.twb[disabled]{filter:grayscale(.8);opacity:.6}
.tws{display:flex;gap:10px;align-items:center;padding:9px 10px;border:3px solid #4a2c2a;border-radius:16px;background:#fff;margin:8px 0}.tws .n{flex:none;width:30px;height:30px;border-radius:50%;background:#ffd27a;border:2.5px solid #4a2c2a;display:grid;place-items:center;font-weight:800}
.tws.done{background:#e8f8e4}.tws.done .n{background:#7ed87e}.tws b{display:block;font-size:15px}.tws small{color:#7a5a4a;font-weight:600;font-size:12.5px}
.twg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0;max-height:210px;overflow:auto}.twg button{border:3px solid #4a2c2a;border-radius:14px;background:#fff;padding:0;aspect-ratio:1;overflow:hidden}.twg button.on{background:#ffd27a;box-shadow:0 0 0 3px #ff8fb3}.twg svg{width:100%;height:100%;display:block;transform:scale(.86);transform-origin:50% 62%}
.twn{display:block;width:100%;height:46px;border:3px solid #4a2c2a;border-radius:16px;background:#fff;font-family:inherit;font-weight:800;font-size:16px;color:#4a2c2a;text-align:left;padding:0 14px}`;
    document.head.append(s);
  }
  function hintHead(st) {   // bóng bé bí ẩn: gợi ý một bé khác loài với bé hiện tại
    const Pe = P(), cur = Pe.BREEDS.find(b => b.id === st.pet.breed), other = Pe.BREEDS.find(b => !cur || b.form !== cur.form) || Pe.BREEDS[0];
    return head(Pe.defaultConfig(other.id, 0));
  }
  function cfgOf(st, i) { return i === 1 && st.p2 ? st.p2.pet : st.pet; }
  const head = (cfg) => P().renderPet(Object.assign({}, cfg, { growth: 1 }), { view: 'head', anim: false }).replace(/viewBox="[^"]*"/, 'viewBox="72 84 256 256"');   // khung vuông, mặt bé nằm đúng tâm hình tròn
  function overlay(inner) { css(); close(); const o = document.createElement('div'); o.className = 'twv'; o.id = 'twv'; o.innerHTML = '<div class="twc">' + inner + '</div>'; document.body.append(o); o.addEventListener('pointerdown', (e) => { if (e.target === o) close(); }); return o; }
  function close() { const o = $('#twv'); if (o) o.remove(); }

  /* ---- hai giường ---- */
  function beds(st, scene) {
    const two = !!st.p2, set = (el, c, w) => { el.style.left = (c - w / 2) + '%'; el.style.width = w + '%'; el.style.bottom = '33%'; };
    const b1 = scene.querySelector('.statics .prop.bed:not(.bed2)'), b2 = scene.querySelector('.statics .prop.bed2'), hb = H();
    if (!two) { if (b2) b2.remove(); if (b1) set(b1, 37, 36 * bedW(st.pet)); return; }
    const w0 = 32 * bedW(st.pet), w1 = 32 * bedW(st.p2.pet);
    if (b1) { if (st.equip && st.equip.bed != null) b1.innerHTML = hb.bedSvg(st.equip.bed); set(b1, BED_CENTER[0], w0); }
    let e2 = b2; if (!e2 && b1) { e2 = b1.cloneNode(false); e2.className = 'prop bed bed2'; b1.after(e2); }
    if (e2) { e2.innerHTML = hb.bedSvg(st.p2.equip.bed); set(e2, BED_CENTER[1], w1); }
  }

  /* ---- bé còn lại đi lại trong phòng ---- */
  function ghostSync(st, pi, scene) {
    const pw = scene.querySelector('.petwrap'); if (!pw) return;
    if (!st.p2) { if (ghost) { ghost.remove(); ghost = null; clearTimeout(ghostT); } return; }
    const oi = 1 - pi, oc = cfgOf(st, oi), os = oi === 1 ? st.p2 : st;
    if (!ghost || !pw.contains(ghost)) { ghost = document.createElement('div'); ghost.className = 'pet-box ghost'; ghost.innerHTML = '<div class="pet-art"></div>'; pw.append(ghost); gx = oi === 1 ? 28 : 72; ghost.style.left = gx + '%'; wander(); }
    const key = JSON.stringify([oc, oi]); if (ghost.dataset.k !== key) { ghost.dataset.k = key; ghost.querySelector('.pet-art').innerHTML = P().renderPet(oc, { anim: true }); gx = oi === 1 ? 28 : 72; ghost.style.left = gx + '%'; }
    const svg = ghost.querySelector('svg.pet'); if (svg) svg.classList.toggle('curled', !!os.sleeping);
    ghost.dataset.sleep = os.sleeping ? '1' : ''; ghost.style.opacity = os.sleeping ? '.92' : '';
    if (os.sleeping) { ghost.style.left = BED_CENTER[oi === 1 ? 1 : 0] + '%'; ghost.style.bottom = '36%'; } else if (ghost.style.bottom) ghost.style.bottom = '';
  }
  function wander() {
    clearTimeout(ghostT); if (!ghost) return;
    ghostT = setTimeout(() => {
      if (!ghost) return;
      if (!ghost.dataset.sleep) { const nx = Math.max(14, Math.min(86, gx + (Math.random() - .5) * 60)), svg = ghost.querySelector('svg.pet'); if (Math.abs(nx - gx) > 6) { if (svg) svg.classList.add('walking'); ghost.style.setProperty('--lean', (nx > gx ? 5 : -5) + 'deg'); gx = nx; ghost.style.left = gx + '%'; setTimeout(() => { if (svg) svg.classList.remove('walking'); if (ghost) ghost.style.setProperty('--lean', '0deg'); }, 2600); } }
      wander();
    }, 3500 + Math.random() * 4500);
  }

  /* ---- nút chuyển bé ---- */
  function glassNote(txt, anchor) {   // bóng thoại kính mờ ngay phía trên ô bé thứ hai, tự mờ đi sau ~2 giây
    const pf = ctx.pf; if (!pf || !anchor) return; css(); pf.querySelectorAll('.twglass').forEach(e => e.remove());
    const a = pf.getBoundingClientRect(), r = anchor.getBoundingClientRect();
    const g = document.createElement('div'); g.className = 'twglass'; g.innerHTML = esc(txt) + '<i></i>';
    g.style.left = (r.left - a.left + r.width / 2) + 'px'; g.style.top = (r.top - a.top) + 'px'; pf.append(g);
    setTimeout(() => g.classList.add('out'), 1900); setTimeout(() => g.remove(), 2300);
  }
  function toggleFan(st, pi) {   // đổi class tại chỗ để các nút xòe ra/thu vào có animation (không dựng lại)
    if (!fab) return; fanOpen = !fanOpen; const pf = ctx.pf, ops = [...pf.querySelectorAll('.twop')];
    ops.forEach((o, i) => { o.style.transitionDelay = (fanOpen ? i * .05 : (ops.length - 1 - i) * .03) + 's'; });
    fab.classList.toggle('open', fanOpen); fab.classList.remove('pulse');
    fab.dataset.h = fab.dataset.h || fab.innerHTML; fab.innerHTML = fanOpen ? '<svg class="tx" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" stroke="#4a2c2a" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>' : fab.dataset.h; fab.classList.remove('spin'); void fab.offsetWidth; fab.classList.add('spin');
  }
  function fabSync(st, pi) {
    const pf = ctx.pf; if (!pf) return;
    pf.querySelectorAll('.twfab,.twop').forEach(e => e.remove()); fab = null;
    const ti = st.twin || {};
    if (st.p2) {
      fab = document.createElement('button'); fab.className = 'twfab' + (fanOpen ? ' open' : ''); fab.setAttribute('aria-label', 'Chọn bé');
      const other = pi === 0 ? st.p2 : st; fab.innerHTML = fanOpen ? '<svg class="tx" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" stroke="#4a2c2a" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>' : `<span class="im">${head(cfgOf(st, pi))}</span>${low(other) ? '<span class="twbd">!</span>' : ''}`;
      fab.onclick = (e) => { e.stopPropagation(); toggleFan(st, pi); };
      pf.append(fab);
      [0, 1].forEach((i) => { const o = document.createElement('button'), th = [4, 62][i] * Math.PI / 180, R = 62, c = cfgOf(st, i), sx = i === 1 ? st.p2 : st; o.className = 'twop' + (i === pi ? ' on' : ''); o.style.setProperty('--dx', (R * Math.cos(th)).toFixed(1) + 'px'); o.style.setProperty('--dy', (-R * Math.sin(th)).toFixed(1) + 'px');
        o.innerHTML = `<span class="im">${head(c)}</span><em>${esc(c.name)}</em>${i !== pi && low(sx) ? '<span class="twbd">!</span>' : ''}`; o.onclick = (e) => { e.stopPropagation(); fanOpen = false; if (i !== pi) ctx.onPick(i); else fabSync(st, pi); }; pf.append(o); });
    } else {   // chưa có bé thứ hai: vẫn hiện nút chuyển bé, chỉ có bé hiện tại + ô "+" (bé thứ hai) để mở nhiệm vụ đón bé
      fab = document.createElement('button'); fab.className = 'twfab' + (fanOpen ? ' open' : '') + (ti.unlocked && !ti.done && !fanOpen ? ' pulse' : ''); fab.setAttribute('aria-label', 'Chọn bé');
      fab.innerHTML = fanOpen ? '<svg class="tx" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" stroke="#4a2c2a" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>' : `<span class="im">${head(cfgOf(st, 0))}</span>${ti.unlocked && !ti.done ? '<span class="twbd">!</span>' : ''}`;
      fab.onclick = (e) => { e.stopPropagation(); toggleFan(st, pi); };
      pf.append(fab);
      const o0 = document.createElement('button'); o0.className = 'twop on'; o0.style.setProperty('--dx', (62 * Math.cos(4 * Math.PI / 180)).toFixed(1) + 'px'); o0.style.setProperty('--dy', (-62 * Math.sin(4 * Math.PI / 180)).toFixed(1) + 'px');
      o0.innerHTML = `<span class="im">${head(cfgOf(st, 0))}</span><em>${esc(cfgOf(st, 0).name)}</em>`; o0.onclick = (e) => { e.stopPropagation(); fanOpen = false; fabSync(st, pi); }; pf.append(o0);
      const o1 = document.createElement('button'); o1.className = 'twop add'; o1.style.setProperty('--dx', (62 * Math.cos(62 * Math.PI / 180)).toFixed(1) + 'px'); o1.style.setProperty('--dy', (-62 * Math.sin(62 * Math.PI / 180)).toFixed(1) + 'px');
      if (!ti.unlocked) o1.classList.add('lock'); o1.innerHTML = ti.unlocked ? '<span>+</span>' : `<span class="im sil">${hintHead(st)}<b class="qm">?</b></span>`; o1.onclick = (e) => { e.stopPropagation(); if (ti.unlocked && ti.steps) { fanOpen = false; fabSync(st, pi); openMission(); } else glassNote(T('Đạt level 12'), o1); }; pf.append(o1);
    }
  }

  /* ---- thông báo mở khóa, nhiệm vụ, chọn bé mới ---- */
  function openUnlock() {
    const o = overlay(`<div style="text-align:center"><div style="font-size:54px;line-height:1">🎉</div><h3>${esc(T('Nhà mình có thể đón bé thứ hai!'))}</h3><p>${esc(T('Hai bạn đã chăm bé rất giỏi. Làm nhiệm vụ nhỏ để đón thêm một bé nữa về nhà.'))}</p></div><button class="twb" id="twGo">${esc(T('Xem nhiệm vụ'))}</button><button class="twb alt" id="twLater" style="height:42px;font-size:15px">${esc(T('Để sau'))}</button>`);
    $('#twGo', o).onclick = () => { close(); openMission(); }; $('#twLater', o).onclick = close;
  }
  function openMission() {
    const st = ctx && ctx.st(), ti = st && st.twin; if (!ti) return;
    const [a, b, c] = ti.steps, row = (n, ok, t, d, extra) => `<div class="tws ${ok ? 'done' : ''}" style="${!ok && n === 3 && !(a && b) ? 'opacity:.6' : ''}"><span class="n">${ok ? '✓' : n}</span><div style="flex:1"><b>${esc(T(t))}</b><small>${esc(T(d))}</small>${extra || ''}</div></div>`;
    const o = overlay(`<h3>🐾 ${esc(T('Đón bé thứ hai'))}</h3><p>${esc(T('Làm đủ 3 bước để bé mới về nhà.'))}</p>
      ${row(1, a, 'Chuẩn bị chỗ ở', 'Mua một chiếc giường nữa trong Cửa hàng')}
      ${row(2, b, 'Chăm bé thật tốt', 'Giữ các chỉ số ổn trong 2 ngày liền, cả hai cùng online ít nhất 1 lần', `<div style="height:9px;border:2px solid #4a2c2a;border-radius:6px;background:#fff;overflow:hidden;margin-top:4px"><i style="display:block;height:100%;width:${Math.min(100, ti.days * 50)}%;background:#4fbf6a"></i></div><small>${esc(T('Ngày'))} ${ti.days}/2 · ${esc(T('Cùng online'))}: ${ti.both ? '✓' : '—'}</small>`)}
      ${row(3, c, 'Chọn bé mới', 'Mở khóa khi xong bước 2')}
      <p style="margin:10px 0 0">${esc(T('Phần thưởng'))}: <b>${ti.reward} ${esc(T('xu'))}</b> + ${esc(T('Vòng cổ đôi'))} 🎀</p>
      <button class="twb" id="twPick" ${a && b ? '' : 'disabled'}>${esc(T('Chọn bé mới'))}</button><button class="twb alt" id="twX" style="height:42px;font-size:15px">${esc(T('Đóng'))}</button>`);
    $('#twX', o).onclick = close; $('#twPick', o).onclick = () => { if (a && b) { close(); openChoose(); } };
  }
  function openChoose() {
    const Pe = P(), ids = Pe.BREEDS.map(b => b.id); let sel = ids[0], name = 'Bé Cún';
    const o = overlay(`<h3>💞 ${esc(T('Đón bé thứ hai'))}</h3><p>${esc(T('Chọn giống và đặt tên cho bé mới. Vai của hai bạn giữ nguyên.'))}</p><div id="twPv" style="width:150px;height:130px;margin:0 auto"></div><div class="twg" id="twG">${ids.map(id => `<button type="button" data-b="${id}">${head(Pe.defaultConfig(id, 0))}</button>`).join('')}</div><button class="twn" id="twN"></button><button class="twb" id="twOk">${esc(T('Đón bé về nhà'))} 🏠</button><button class="twb alt" id="twX" style="height:42px;font-size:15px">${esc(T('Đóng'))}</button><div id="twE" style="color:#d0453f;font-weight:800;font-size:14px;min-height:18px;margin-top:6px"></div>`);
    const draw = () => { $('#twPv', o).innerHTML = Pe.renderPet(Object.assign(Pe.defaultConfig(sel, 0), { name }), {}); o.querySelectorAll('#twG button').forEach(b => b.classList.toggle('on', b.dataset.b === sel)); $('#twN', o).textContent = name; };
    draw();
    $('#twG', o).onclick = (e) => { const b = e.target.closest('button'); if (b) { sel = b.dataset.b; draw(); } };
    $('#twN', o).onclick = () => { if (root.KBD) root.KBD.open({ title: T('Tên bé mới'), text: name, bg: root.KBD.bgFn && root.KBD.bgFn(), max: 16, sendLabel: T('Lưu'), closeOnSend: true, onSend: (n) => { if (n && n.trim()) { name = n.trim().slice(0, 16); draw(); } } }); };
    $('#twX', o).onclick = close;
    $('#twOk', o).onclick = async () => { const b = $('#twOk', o); b.disabled = true; const r = await ctx.call('adopt2', { pet: Object.assign(Pe.defaultConfig(sel, 0), { name }) }); b.disabled = false; if (r && r.error) { $('#twE', o).textContent = T(r.error); return; } close(); if (root.PD && root.PD.toast) root.PD.toast(`${name} đã về nhà! 🎉`, 'good', 5000); };
  }

  /* ---- gọi mỗi lần vẽ lại màn chơi ---- */
  function sync(c) {
    ctx = c; css(); const st = c.st(), pi = c.pi();
    c.scene.classList.toggle('twin', !!st.p2);
    beds(st, c.scene); ghostSync(st, pi, c.scene);
    if (root.Stage) { root.Stage.setBedX(st.p2 ? BED_CENTER[pi] : 37); if (st.p2 && pi !== lastPi) root.Stage.place(BED_CENTER[pi]); }
    lastPi = st.p2 ? pi : -1;
    const k = JSON.stringify([!!st.p2, pi, fanOpen, st.twin && st.twin.unlocked, st.twin && st.twin.done, low(st), st.p2 ? low(st.p2) : 0, st.pet.name, st.p2 && st.p2.pet.name, st.pet.breed, st.p2 && st.p2.pet.breed]);
    if (k !== lastKey || !c.pf.querySelector('.twfab')) { lastKey = k; fabSync(st, pi); }
    if (st.twin && st.twin.unlocked && !st.twin.done && !store.get('petduo.twin.seen.' + st.code, 0) && !$('#twv')) { store.set('petduo.twin.seen.' + st.code, 1); setTimeout(() => { if (root.Unlock) root.Unlock.show('twin'); else openUnlock(); }, 1200); }
    if (!c.pf.dataset.twc) { c.pf.dataset.twc = 1; c.pf.addEventListener('click', (e) => { if (fanOpen && !e.target.closest('.twfab,.twop')) toggleFan(ctx.st(), ctx.pi()); }, true); }
  }
  function reset() { fanOpen = false; lastKey = ''; lastPi = -1; if (ghost) { ghost.remove(); ghost = null; } clearTimeout(ghostT); }
  root.Twin = { sync, reset, openMission, openChoose, close };
})(typeof window !== 'undefined' ? window : globalThis);
