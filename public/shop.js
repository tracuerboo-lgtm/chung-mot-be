/* Cửa hàng · Tủ đồ · Chỉnh nhà · Nhiệm vụ · Mini game (giao diện) */
(function (root) {
  'use strict';
  const C = root.CATALOG, P = root.PETS, H = root.HOME;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COIN = '<span class="coin"></span>';
  const COLORS = ['#e0524d', '#f28c3c', '#ffc94a', '#6cc57a', '#3b9bb5', '#8a6fd6', '#f4a6b8', '#ffffff', '#4a2c2a'];
  let S = null, PD = null, panel = null, pressed = false, pend = false, scrolling = false, lastSig = '', scrollT = 0;
  const sigOf = (s) => { try { return JSON.stringify([s.coins, s.inv, s.equip, s.home, s.missions, s.goals, s.gameCoins, s.you, s.pet && [s.pet.name, s.pet.breed, s.pet.coat, s.pet.wear]]); } catch (e) { return String(Math.random()); } };
  const owned = (id) => { const it = C.BY_ID[id]; return !!it && (it.free || ((S.inv && S.inv[id]) || 0) > 0); };
  const count = (id) => (S.inv && S.inv[id]) || 0;
  const petCfg = (wear) => Object.assign({}, S.pet, { wear: wear || S.equip.wear });

  /* ---------- khung cửa sổ nổi ---------- */
  function openPanel(title, build, cls) {
    closePanel(); api.redraw = null;
    panel = document.createElement('div'); panel.className = 'modal';
    panel.innerHTML = `<div class="modal-card ${cls || ''}"><header><h2>${esc(title)}</h2><span class="wallet">${COIN}<b id="mCoins">${S.coins}</b></span><button class="icon-btn" id="mClose">✕</button></header><div class="modal-body" id="mBody"></div></div>`;
    document.body.appendChild(panel); document.body.classList.add('modal-open'); pressed = false; pend = false; scrolling = false; lastSig = sigOf(S); $('#mClose', panel).onclick = closePanel;
    const rel = () => { if (!pressed) return; pressed = false; if (pend) setTimeout(after, 450); };
    const after = () => { if (pend && panel && !pressed && !scrolling && api.redraw) { pend = false; lastSig = sigOf(S); api.redraw(); } };
    $('#mBody', panel).addEventListener('scroll', () => { scrolling = true; clearTimeout(scrollT); scrollT = setTimeout(() => { scrolling = false; after(); }, 220); }, { passive: true });
    panel.addEventListener('pointerdown', () => { pressed = true; }); panel.addEventListener('pointerup', rel); panel.addEventListener('pointercancel', rel); panel.addEventListener('pointerleave', rel); panel.addEventListener('pointerdown', e => { if (e.target === panel) closePanel(); });
    build($('#mBody', panel)); return panel;
  }
  function closePanel() { if (panel) { panel.remove(); panel = null; document.body.classList.remove('modal-open'); } if (api.onClose) api.onClose(); }
  const call = (route, body) => PD.call(route, body);
  async function act(route, body, okMsg) { const r = await call(route, body); if (r.error) PD.toast(r.error, 'bad'); else if (okMsg) PD.toast(okMsg, 'good'); return r; }

  /* ---------- xem trước ---------- */
  // góc nhìn gần theo từng hạng mục: mũ → đỉnh đầu, kính → mắt, đồ cổ → cổ, quần áo/lưng → cả bé
  const WEAR_VIEW = { head: '-25 8 450 250', face: '-25 70 450 250', neck: '-25 160 450 250', body: '-25 212 450 250', back: '-25 128 450 250' };
  function wearPreview(slot, id, color) { const w = Object.assign({}, S.equip.wear); if (id) w[slot] = { id, c: id === 'butterfly' ? '#7a5fd0' : (color || '#e0524d') }; else delete w[slot]; return `<div class="thumb wv-${slot}">${wearArt(w, slot)}</div>`; }
  // ảnh phóng to: lớp ảnh nét mờ dần ở mép (feather, không blur) → mép chuyển mềm, không cắt cứng
  // canh phụ kiện vào chính giữa khung xem trước (đo hộp bao của món rồi đặt viewBox quanh nó)
  function fitWear(root) { return;
    (root || document).querySelectorAll('.thumb[class*="wv-"] .zs svg, .stry .pv .zs svg').forEach(svg => {
      const wv = svg.closest('[class*="wv-"]'), slot = (wv.className.match(/wv-(\w+)/) || [])[1], g = svg.querySelector('.wacc-' + slot); if (!g) return;
      const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; if (!r.width || !r.height) return;
      let gr; try { gr = g.getBoundingClientRect(); } catch (e) { return; } if (!gr.width || !gr.height) return;
      const m = svg.getScreenCTM(); if (!m) return; const inv = m.inverse(), pt = (x, y) => { const q = svg.createSVGPoint(); q.x = x; q.y = y; return q.matrixTransform(inv); };
      const a = pt(gr.left, gr.top), b = pt(gr.right, gr.bottom), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, bw = Math.abs(b.x - a.x), bh = Math.abs(b.y - a.y);
      const asp = r.width / r.height, W = 450, H = W / asp;
      const val = `${cx - W / 2} ${cy - H / 2} ${W} ${H}`; svg.setAttribute('viewBox', val);
      const mate = wv.querySelectorAll('svg'); mate.forEach(x => x.setAttribute('viewBox', val));
    });
  }
  function wearArt(w, slot) { const wing = slot === 'back' && w.back && (w.back.id === 'wings' || w.back.id === 'butterfly'), v = WEAR_VIEW[slot] || WEAR_VIEW.body, mk = () => P.renderPet(petCfg(w), { view: v, anim: false }); return (!WEAR_VIEW[slot]) ? mk() : `<div class="zf"><div class="zs">${mk()}</div></div>`; }
  function itemArt(it) {
    if (it.cat === 'decor' && it.slot === 'theme') return `<div class="thumb tthumbwrap">${H.themeThumb(it.group + '1')}</div>`;
    if (it.cat === 'decor') return `<div class="thumb decor">${H.decorSvg(it.id)}</div>`;
    if (it.cat === 'wear') return wearPreview(it.slot, it.id, '#e0524d');
    if (it.cat === 'bowl') return `<div class="thumb">${H.bowlSvg(it.id, it.slot === 'water')}</div>`;
    if (it.cat === 'kbd') return window.KBD.thumb(it.id);
    if (it.cat === 'bed') return `<div class="thumb decor">${H.bedSvg(it.id)}</div>`;
    if (it.cat === 'toy') return `<div class="thumb">${H.toySvg(it.id)}</div>`;
    if (it.cat === 'food') return `<div class="thumb">${H.foodSvg(it)}</div>`;
    return `<div class="thumb big">${{ pate: '🐟', snack_bone: '🦴', milk: '🥛', tuna: '🥫', cake: '🧁', coconut: '🥥' }[it.id] || '🎁'}</div>`;
  }

  /* ---------- CỬA HÀNG ---------- */
  /* ---- CỬA HÀNG kiểu Audition: thanh danh mục bên trái, hạng mục nhỏ ở trên, có mặc thử ---- */
  const SHOP_CATS = [
    ['wear', '👗', 'Thời trang', [['head', 'Mũ', '🎩'], ['face', 'Kính', '🕶️'], ['body', 'Quần áo', '👕'], ['neck', 'Đồ đeo cổ', '🎀'], ['back', 'Phụ kiện lưng', '🎒']]],
    ['decor', '🏠', 'Nội thất', [['wallL', 'Tường trái', '🖼️'], ['wallR', 'Tường phải', '🪞'], ['ceil', 'Trần nhà', '💡'], ['floorL', 'Góc trái', '🪴'], ['floorR', 'Góc phải', '🛋️'], ['rug', 'Thảm', '🟫'], ['theme', 'Chủ đề', '🎌']]],
    ['bowl', '🥣', 'Bát ăn', [['food', 'Bát ăn', '🍖'], ['water', 'Bát uống', '💧']]],
    ['bed', '🛏️', 'Giường mèo', null],
    ['kbd', '⌨️', 'Bàn phím', null],
    ['toy', '🧸', 'Đồ chơi', null],
    ['food', '🍗', 'Đồ ăn', [['treat', 'Thanh thưởng', '🍢'], ['feed', 'Pate & túi hạt', '🥫']]],
    ['gift', '🎁', 'Quà', null],
  ];
  function openShop(tab, subStart) {
    let cat = SHOP_CATS.some(c => c[0] === tab) ? tab : 'decor'; const subs = {}; SHOP_CATS.forEach(c => { subs[c[0]] = c[3] ? c[3][0][0] : 'all'; }); if (subStart) subs[cat] = subStart;
    const tryOn = {};   // mặc thử (chưa mua cũng xem được)
    openPanel('Cửa hàng', body => {
      body.innerHTML = '<div class="shop2"><nav class="srail" id="sRail"></nav><div class="spane"><div class="stry" id="sTry" hidden></div><div class="ssub" id="sSub"></div><div class="sgrid" id="sGrid"></div></div></div>';
      const rail = $('#sRail', body), tryEl = $('#sTry', body), subEl = $('#sSub', body), grid = $('#sGrid', body);
      const drawRail = () => { rail.innerHTML = SHOP_CATS.map(([k, ic, nm]) => `<button data-c="${k}" class="${k === cat ? 'on' : ''}"><i>${ic}</i><span>${nm}</span></button>`).join(''); };
      const drawTry = () => {
        if (cat !== 'wear') { tryEl.hidden = true; return; } tryEl.hidden = false;
        const w = Object.assign({}, S.equip.wear); Object.keys(tryOn).forEach(sl => { w[sl] = { id: tryOn[sl], c: tryOn[sl] === 'butterfly' ? '#7a5fd0' : '#e0524d' }; });
        const n = Object.keys(tryOn).length;
        tryEl.innerHTML = `<div class="pv">${P.renderPet(petCfg(w), { anim: true })}</div><div class="pvi"><b>Phòng thử đồ</b><small>Chạm vào món để mặc thử lên bé${n ? ` · đang thử ${n} món` : ''}.</small>${n ? '<button class="btn mini alt" id="tryClear">Bỏ đồ thử</button>' : ''}</div>`;
      };
      const drawSub = () => {
        const c = SHOP_CATS.find(x => x[0] === cat), list = c[3];
        subEl.hidden = !list; subEl.innerHTML = list ? list.map(([k, nm]) => `<button data-s="${k}" class="${k === subs[cat] ? 'on' : ''}">${nm}</button>`).join('') : '';
      };
      const drawGrid = () => {
        const items = C.items.filter(i => i.cat === cat && !i.drop && (subs[cat] === 'all' || i.slot === subs[cat]));
        grid.innerHTML = items.length ? items.map(it => {
          const have = owned(it.id), cons = it.consumable, afford = S.coins >= it.price; let btn;
          if (it.free) btn = `<button class="btn mini" disabled>Tặng sẵn</button>`;
          else if (have && !cons) btn = `<button class="btn mini alt" disabled>Đã có</button>`;
          else if (it.quest) btn = `<button class="btn mini quest" disabled>🔒 Hoàn thành nhiệm vụ để nhận thưởng</button>`;
          else btn = `<button class="btn mini ${afford ? '' : 'poor'}" data-buy="${it.id}">${COIN}${it.price}</button>`;
          const on = cat === 'wear' && tryOn[it.slot] === it.id;
          return `<div class="item ${on ? 'try' : ''}" ${cat === 'wear' ? `data-try="${it.id}" data-slot="${it.slot}"` : ''}>${itemArt(it)}<b>${esc(it.name)}</b>${it.desc ? `<small>${esc(it.desc)}</small>` : ''}${it.fx ? `<small class="fxl">${foodLine(it)}</small>` : ''}${it.rest ? `<small class="fxl">⚡ Hồi năng lượng khi ngủ ×${it.rest}</small>` : ''}${cons ? `<small class="own">Đang có: ${count(it.id)}</small>` : ''}${btn}</div>`;
        }).join('') : '<p class="hint">Chưa có món nào ở mục này.</p>';
      };
      const all = () => { $('#mCoins', panel).textContent = S.coins; drawRail(); drawTry(); drawSub(); drawGrid(); requestAnimationFrame(() => fitWear(body)); };
      body.addEventListener('click', async (e) => {
        const c = e.target.closest('[data-c]'); if (c) { cat = c.dataset.c; all(); body.scrollTop = 0; return; }
        const sb = e.target.closest('[data-s]'); if (sb) { subs[cat] = sb.dataset.s; drawSub(); drawTry(); drawGrid(); requestAnimationFrame(() => fitWear(body)); return; }
        if (e.target.closest('#tryClear')) { Object.keys(tryOn).forEach(k => delete tryOn[k]); drawTry(); drawGrid(); requestAnimationFrame(() => fitWear(body)); return; }
        const buy = e.target.closest('[data-buy]'); if (buy) { if (buy.disabled) return; buy.disabled = true; const r = await act('buy', { item: buy.dataset.buy }, 'Đã mua! 🛍️'); if (!r.error) { PD.sfx && PD.sfx('buy'); } else buy.disabled = false; return; }
        const tr = e.target.closest('[data-try]'); if (tr) { const sl = tr.dataset.slot; if (tryOn[sl] === tr.dataset.try) delete tryOn[sl]; else tryOn[sl] = tr.dataset.try; PD.sfx && PD.sfx('pop'); drawTry(); drawGrid(); requestAnimationFrame(() => fitWear(body)); }
      });
      all(); api.redraw = () => { $('#mCoins', panel).textContent = S.coins; drawTry(); drawGrid(); requestAnimationFrame(() => fitWear(body)); };
    }, 'shop');
  }

  function foodLine(it) {   // điểm cộng cho loài của bé (mèo hoặc chó)
    const f = C.foodFx(it, S.pet.form), parts = [];
    if (f.sat) parts.push(`🍖 No +${f.sat}`); if (f.mood) parts.push(`😊 Vui +${f.mood}`); if (f.hyg) parts.push(`🫧 Sạch +${f.hyg}`); if (f.en) parts.push(`⚡ Năng lượng +${f.en}`); if (f.age) parts.push(`🌱 Lớn +${f.age}h`);
    const love = it.by && it.by[S.pet.form] && ((it.by[S.pet.form].mood || 0) + (it.by[S.pet.form].sat || 0)) > 0;
    return parts.join(' · ') + (love ? ' · 💖 bé mê món này' : '');
  }
  function openPantry() {
    openPanel('Kho đồ ăn', body => {
      const draw = () => {
        const mine = C.items.filter(i => i.cat === 'food' && (S.inv[i.id] || 0) > 0);
        body.innerHTML = mine.length ? '<div class="sgrid">' + mine.map(it => `<div class="item">${itemArt(it)}<b>${esc(it.name)}</b><small class="fxl">${foodLine(it)}</small><small class="own">Đang có: ${S.inv[it.id]}</small><button class="btn mini" data-eat="${it.id}">${it.kind === 'feed' ? 'Cho ăn' : 'Thưởng'}</button></div>`).join('') + '</div>' : '<p class="hint">Chưa có đồ ăn cao cấp. Ghé cửa hàng → mục Đồ ăn nhé!</p><button class="btn" id="pgo">Tới cửa hàng</button>';
      };
      draw(); api.redraw = draw;
      body.addEventListener('click', async (e) => {
        if (e.target.closest('#pgo')) { openShop('food'); return; }
        const b = e.target.closest('[data-eat]'); if (!b || b.disabled) return; b.disabled = true;
        const r = await call('action', { action: 'eat_' + b.dataset.eat }); if (r.error) { PD.toast(r.error, 'bad'); b.disabled = false; } else closePanel();
      });
    }, 'shop');
  }

  function slotName(it) { const f = (arr) => (arr.find(x => x[0] === it.slot) || [0, ''])[1]; return it.cat === 'decor' ? (it.slot === 'theme' ? 'Gồm 3 lựa chọn màu' : 'Ô: ' + f(C.DECOR_SLOTS)) : it.cat === 'wear' ? 'Đeo: ' + f(C.WEAR_SLOTS) : it.cat === 'bowl' ? (it.slot === 'food' ? 'Bát ăn' : 'Bát nước') : it.cat === 'bed' ? 'Giường mèo' : it.cat === 'kbd' ? 'Nền bàn phím chat' : ''; }

  /* ---------- TỦ ĐỒ ---------- */
  function openWardrobe(tab) {
    tab = tab || 'wear';
    let colors = {}; C.WEAR_SLOTS.forEach(([sl]) => { colors[sl] = (S.equip.wear[sl] && S.equip.wear[sl].c) || '#e0524d'; });
    openPanel('Tủ đồ của bé', body => {
      const draw = () => {
        $('#mCoins', panel).textContent = S.coins;
        const eq = S.equip;
        let inner = '';
        if (tab === 'wear') inner = C.WEAR_SLOTS.map(([sl, name]) => {
          const mine = C.items.filter(i => i.cat === 'wear' && i.slot === sl && owned(i.id)), cur = eq.wear[sl];
          return `<section><h4>${name}</h4><div class="row-items"><button class="chipi ${!cur ? 'on' : ''}" data-wear="${sl}" data-id="">Không</button>${mine.map(i => `<button class="chipi ${cur && cur.id === i.id ? 'on' : ''}" data-wear="${sl}" data-id="${i.id}">${wearPreview(sl, i.id, colors[sl])}<span>${esc(i.name)}</span></button>`).join('')}</div>
            <div class="swatches" data-sw="${sl}">${COLORS.map(c => `<i style="background:${c}" data-c="${c}" class="${colors[sl] === c ? 'on' : ''}"></i>`).join('')}</div></section>`;
        }).join('');
        else if (tab === 'bowl') inner = ['food', 'water'].map(k => `<section><h4>${k === 'food' ? 'Bát ăn' : 'Bát uống nước'}</h4><div class="row-items">${C.items.filter(i => i.cat === 'bowl' && i.slot === k && owned(i.id)).map(i => `<button class="chipi ${eq[k] === i.id ? 'on' : ''}" data-eq="${k}" data-id="${i.id}"><div class="thumb">${H.bowlSvg(i.id, k === 'water')}</div><span>${esc(i.name)}</span></button>`).join('')}</div></section>`).join('');
        else if (tab === 'bed') inner = `<section><h4>Giường của bé</h4><div class="row-items">${C.items.filter(i => i.cat === 'bed' && owned(i.id)).map(i => `<button class="chipi ${(eq.bed || 'bed_round') === i.id ? 'on' : ''}" data-eq="bed" data-id="${i.id}"><div class="thumb decor">${H.bedSvg(i.id)}</div><span>${esc(i.name)}</span></button>`).join('')}</div></section>`;
        else if (tab === 'kbd') inner = `<section><h4>Nền bàn phím chat</h4><div class="row-items">${C.items.filter(i => i.cat === 'kbd' && owned(i.id)).map(i => `<button class="chipi ${(eq.kb || 'kb_paw') === i.id ? 'on' : ''}" data-eq="kb" data-id="${i.id}">${window.KBD.thumb(i.id)}<span>${esc(i.name)}</span></button>`).join('')}</div></section>`;
        else inner = `<section><h4>Đồ chơi đang dùng</h4><div class="row-items">${C.items.filter(i => i.cat === 'toy' && owned(i.id)).map(i => `<button class="chipi ${eq.toy === i.id ? 'on' : ''}" data-eq="toy" data-id="${i.id}"><div class="thumb">${H.toySvg(i.id)}</div><span>${esc(i.name)}${i.bonus ? ` (+${i.bonus} vui)` : ''}</span></button>`).join('')}</div></section>`;
        body.innerHTML = `<div class="wardrobe-top"><div class="prev">${P.renderPet(petCfg(), { anim: false })}</div></div>
          <div class="tabs2">${[['wear', '👕 Mặc đồ'], ['bowl', '🥣 Bát'], ['bed', '🛏️ Giường'], ['kbd', '⌨️ Bàn phím'], ['toy', '🧸 Đồ chơi']].map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>${inner}
          <p class="hint">Chưa có món? Ghé <a href="#" id="toShop">cửa hàng</a> nhé.</p>`;
        $$('[data-t]', body).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        $$('[data-wear]', body).forEach(b => b.onclick = async () => { const sl = b.dataset.wear; await act('equip', { kind: 'wear', slot: sl, id: b.dataset.id || null, color: colors[sl] }); });
        $$('[data-sw] i', body).forEach(i => i.onclick = async () => { const sl = i.parentNode.dataset.sw; colors[sl] = i.dataset.c; const cur = S.equip.wear[sl]; if (cur) await act('equip', { kind: 'wear', slot: sl, id: cur.id, color: colors[sl] }); else draw(); });
        $$('[data-eq]', body).forEach(b => b.onclick = async () => { await act('equip', { kind: b.dataset.eq, id: b.dataset.id }); });
        const ts = $('#toShop', body); if (ts) ts.onclick = (e) => { e.preventDefault(); openShop(tab === 'bowl' ? 'bowl' : tab === 'bed' ? 'bed' : tab === 'toy' ? 'toy' : tab === 'kbd' ? 'kbd' : 'wear'); };
      };
      api.redraw = draw; draw();
    }, 'wardrobe');
  }

  /* ---------- CHỈNH NHÀ (dùng cả trước khi vào nuôi) ---------- */
  function homeEditor(opts) {
    // opts: {home, equip, ownedFn, pet, onChange}
    const h = JSON.parse(JSON.stringify(opts.home)), own = opts.ownedFn;
    const el = document.createElement('div'); el.className = 'home-editor';
    el.innerHTML = `<div class="hprev"><div class="scene" data-phase="day" id="hpScene"></div></div>
      <div class="hpopts">
      <section><h4>Chủ đề</h4><div class="theme-grid">${C.THEMES.filter(t => !t.hidden).map(t => `<button data-theme="${t.id}"><span class="tdots">${['fl1', 'base', 'curtain'].map(k => `<i style="background:${H.THEME[t.id][k]}"></i>`).join('')}</span><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></button>`).join('')}</div></section>
      <section class="tgsec"><h4>Chủ đề quốc gia</h4><div class="tgroups">${C.THEME_GROUPS.filter(g => own('th_' + g.id)).map(g => `<div class="tg"><b>${esc(g.name)}</b><small>${esc(g.desc)}</small><div class="tg-opts">${g.ids.map((id, i) => `<button data-theme="${id}" title="${esc(g.opts[i])}"><span class="tdots">${['wall', 'fl1', 'curtain'].map(k => `<i style="background:${H.THEME[id][k]}"></i>`).join('')}</span><em>${esc(g.opts[i])}</em></button>`).join('')}</div></div>`).join('')}</div></section>
      <section><h4>Màu tường</h4><div class="swatches" id="hpWall">${C.WALL_COLORS.map(c => `<i style="background:${c}" data-c="${c}"></i>`).join('')}</div></section>
      <section><h4>Sàn nhà</h4><div class="row-items" id="hpFloor">${C.FLOORS.map(([k, n]) => `<button class="chipi" data-fl="${k}">${n}</button>`).join('')}</div></section>
      <section><h4>Đồ trang trí</h4><div class="slots" id="hpSlots">${C.DECOR_SLOTS.map(([sl, name]) => `<label><span>${name}</span><select data-slot="${sl}"><option value="">Để trống</option>${C.items.filter(i => i.cat === 'decor' && i.slot === sl && own(i.id)).map(i => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select></label>`).join('')}</div></section></div>`;
    if (!$('.tg', el)) { const ts = $('.tgsec', el); ts && ts.remove(); }
    const scene = $('#hpScene', el);
    const render = () => {
      if (!scene.dataset.m) { const r = H.mount(scene, h, opts.equip); scene.dataset.m = 1; r.art.innerHTML = P.renderPet(opts.pet, { anim: false }); r.art.querySelector('svg').setAttribute('class', 'pet static ex-happy'); const bub = scene.querySelector('#bubble'); bub && bub.remove(); const c = scene.querySelector('#conn'); c && c.remove(); }
      else H.refresh(scene, h, opts.equip);
      $$('[data-theme]', el).forEach(b => b.classList.toggle('on', b.dataset.theme === h.theme));
      $$('#hpWall i', el).forEach(i => i.classList.toggle('on', i.dataset.c === h.wall));
      $$('[data-fl]', el).forEach(b => b.classList.toggle('on', b.dataset.fl === h.floor));
      $$('[data-slot]', el).forEach(s => { s.value = h.slots[s.dataset.slot] || ''; });
      opts.onChange && opts.onChange(h);
    };
    $$('[data-theme]', el).forEach(b => b.onclick = () => { h.theme = b.dataset.theme; const nt = H.THEME[h.theme]; if (nt && nt.group) { h.wall = nt.wall; h.floor = nt.floor; } render(); });
    $$('#hpWall i', el).forEach(i => i.onclick = () => { h.wall = i.dataset.c; render(); });
    $$('[data-fl]', el).forEach(b => b.onclick = () => { h.floor = b.dataset.fl; render(); });
    $$('[data-slot]', el).forEach(s => s.onchange = () => { h.slots[s.dataset.slot] = s.value || null; render(); });
    render(); el.getHome = () => h; return el;
  }
  function openHome() {
    openPanel('Chỉnh nhà cho bé', body => {
      const ed = homeEditor({ home: S.home, equip: S.equip, ownedFn: owned, pet: petCfg() });
      body.appendChild(ed);
      const b = document.createElement('button'); b.className = 'btn big'; b.textContent = '💾 Lưu nhà mới'; b.onclick = async () => { const r = await act('home', { home: ed.getHome() }, 'Nhà mới xinh quá! 🏠'); if (!r.error) closePanel(); }; body.appendChild(b);
      const p = document.createElement('p'); p.className = 'hint'; p.innerHTML = 'Muốn thêm đồ? Ghé <a href="#">cửa hàng</a> nhé.'; p.querySelector('a').onclick = (e) => { e.preventDefault(); openShop('decor'); }; body.appendChild(p);
    }, 'homed');
  }

  /* ---------- HỒ SƠ NGƯỜI CHĂM: nickname, avatar, khung, cấp độ ---------- */
  function openProfile() {
    const PF = C.PROFILE;
    openPanel('Hồ sơ của bạn', body => {
      const draw = () => {
        const y = S.you, lv = y.level, pct = y.xpTo > y.xpFrom ? Math.round((y.xp - y.xpFrom) / (y.xpTo - y.xpFrom) * 100) : 100;
        const nextU = [...PF.AVATARS.filter(a => a[2] > lv).map(a => [a[2], 'Avatar ' + a[1]]), ...PF.FRAMES.filter(f => f[2] > lv).map(f => [f[2], f[1]])].sort((a, b) => a[0] - b[0])[0];
        body.innerHTML = `<div class="prof-top">${root.AVATAR.html(y.avatar, y.frame, 92)}<div class="lvbig">${esc(y.nick)} · Lv.${lv}</div><div class="ttl">${esc(y.title)}</div>
          <div class="xpbar"><div class="bar mid"><i style="width:${pct}%"></i></div><small>${lv >= PF.MAX_LEVEL ? 'Cấp tối đa!' : `${y.xp - y.xpFrom}/${y.xpTo - y.xpFrom} kinh nghiệm để lên cấp ${lv + 1}`}${nextU ? ` · Cấp ${nextU[0]}: mở ${esc(nextU[1])}` : ''}</small></div></div>
          <p class="hint">Nhận kinh nghiệm khi chăm bé, hoàn thành nhiệm vụ và chơi mini game. Mỗi lần lên cấp được thưởng xu, thỉnh thoảng có thêm đồ chơi hiếm.</p>
          <section><h4>Nickname</h4><div class="nickrow"><input id="pfNick" maxlength="14" value="${esc(y.nick)}" autocomplete="off"><button class="btn mini" id="pfSave">Lưu</button></div><small class="hint">Tên đăng nhập phòng vẫn là <b>${esc(y.name)}</b>, nickname chỉ để hiển thị.</small></section>
          <section><h4>Avatar</h4><div class="avgrid">${PF.AVATARS.map(a => `<button class="avopt ${y.avatar === a[0] ? 'on' : ''} ${a[2] > lv ? 'lock' : ''}" data-av="${a[0]}">${root.AVATAR.html(a[0], y.frame, 48)}<span>${a[1]}</span>${a[2] > lv ? `<i class="lk">Lv.${a[2]}</i>` : ''}</button>`).join('')}</div></section>
          <section><h4>Khung avatar</h4><div class="avgrid">${PF.FRAMES.map(f => `<button class="avopt ${y.frame === f[0] ? 'on' : ''} ${f[2] > lv ? 'lock' : ''}" data-fr="${f[0]}">${root.AVATAR.html(y.avatar, f[0], 48)}<span>${f[1]}</span>${f[2] > lv ? `<i class="lk">Lv.${f[2]}</i>` : ''}</button>`).join('')}</div></section>`;
        $('#pfSave', body).onclick = async () => { const r = await act('profile', { nick: $('#pfNick', body).value }, 'Đã lưu nickname ✔'); if (r.error) return; };
        $$('[data-av]', body).forEach(b => b.onclick = async () => { if (b.classList.contains('lock')) { PD.toast('Cần lên cấp ' + (PF.AVATARS.find(a => a[0] === b.dataset.av) || [])[2] + ' để mở avatar này.', 'bad'); return; } await act('profile', { avatar: b.dataset.av }); });
        $$('[data-fr]', body).forEach(b => b.onclick = async () => { if (b.classList.contains('lock')) { PD.toast('Cần lên cấp ' + (PF.FRAMES.find(a => a[0] === b.dataset.fr) || [])[2] + ' để mở khung này.', 'bad'); return; } await act('profile', { frame: b.dataset.fr }); });
      };
      api.redraw = draw; draw();
    }, 'profile');
  }

  /* ---------- NHIỆM VỤ ---------- */
  function openMissions(startTab) {
    let tab = startTab || 'day';
    openPanel('Nhiệm vụ', body => {
      body.innerHTML = '<div class="tabs2" id="mtabs"></div><div id="pDay" class="mpane"></div><div id="pGoal" class="mpane"><p class="hint" id="gHint"></p><div id="gl"></div></div><div id="pCol" class="mpane"><p class="hint" id="cHint"></p><div id="cl"></div></div>';
      const tabsEl = $('#mtabs', body), pDay = $('#pDay', body), pGoal = $('#pGoal', body), gl = $('#gl', body), gHint = $('#gHint', body), pCol = $('#pCol', body), cl = $('#cl', body), cHint = $('#cHint', body);
      const mrHtml = (claimed, done, attr, id, reward) => claimed ? '<em>Đã nhận ✔</em>' : `<small class="xpchip">+${attr === 'data-goal' ? 25 : 12} XP</small><button class="btn mini ${done ? '' : 'alt'}" ${done ? '' : 'disabled'} ${attr}="${id}">${COIN}${reward}</button>`;
      const isCol = (g) => !!(g.wear || g.toy);
      const colCard = g => { const done = g.progress >= g.target, tag = g.wear ? `🎁 Phụ kiện hiếm: ${esc(g.wearName || '')}` : '🧸 Đồ chơi hiếm ngẫu nhiên'; return `<div class="mission goal ${g.claimed ? 'claimed' : ''} ${done && !g.claimed ? 'ready' : ''}"><div><b>${esc(g.label)}</b><small class="toytag">${tag}</small><div class="bar"><i style="width:${g.progress / g.target * 100}%"></i></div></div><div class="mr"><span>${g.progress}/${g.target}</span>${mrHtml(g.claimed, done, 'data-goal', g.id, g.reward)}</div></div>`; };
      const trackCard = ([m, emo, title], T) => {
        const N = T.length, got = T.filter(g => g.claimed).length, next = T.find(g => !g.claimed), val = Math.max(...T.map(g => g.progress));
        const done = !!next && next.progress >= next.target, all = !next;
        const tags = next ? (next.toy ? '<small class="toytag">🧸 Thưởng thêm đồ chơi hiếm</small>' : '') + (next.wear ? `<small class="toytag">🎁 Thưởng phụ kiện hiếm: ${esc(next.wearName || '')}</small>` : '') : '';
        const pips = T.map((g, i) => `<i class="${g.claimed ? 'on' : g === next ? 'cur' : ''}"></i>`).join('');
        return `<div class="mission goal track ${all ? 'claimed' : ''} ${done ? 'ready' : ''}"><div><b>${esc(title)}</b><small class="tk-s">${all ? 'Đã hoàn thành mọi mốc 🎉' : 'Mốc tiếp theo: ' + esc(next.label)}</small>${tags}<div class="bar"><i style="width:${all ? 100 : Math.min(100, val / next.target * 100)}%"></i></div><div class="tk-pips">${pips}</div></div><div class="mr"><span>${all ? `${N}/${N}` : `${Math.min(val, next.target)}/${next.target}`}</span>${all ? '<em>Đã nhận ✔</em>' : mrHtml(false, done, 'data-goal', next.id, next.reward)}<small class="tk-c">${got}/${N} mốc</small></div></div>`;
      };
      const drawTabs = () => {
        const rdy = (g) => g.progress >= g.target && !g.claimed, claimN = (S.goals || []).filter(g => !isCol(g) && rdy(g)).length, colN = (S.goals || []).filter(g => isCol(g) && rdy(g)).length, dayN = S.missions.filter(m => m.progress >= m.target && !m.claimed).length;
        tabsEl.innerHTML = [['day', 'Hôm nay', dayN], ['goal', 'Hành trình', claimN], ['col', 'Thu thập', colN]].map(([k, n, c]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}${c ? ` <i class="dotn">${c}</i>` : ''}</button>`).join('');
        pDay.hidden = tab !== 'day'; pGoal.hidden = tab !== 'goal'; pCol.hidden = tab !== 'col';
      };
      const drawDay = () => {
        const ad = S.ads, adOn = window.Ads && window.Ads.enabled && ad, adLeft = adOn ? ad.max - ad.n : 0;
        const adCard = adOn ? `<div class="mission adcard"><div><b>Xem quảng cáo nhận xu</b><small>Lượt hôm nay: ${ad.n}/${ad.max}</small></div><div class="mr">${adLeft > 0 ? `<button class="btn mini" data-ad>▶ ${COIN}${ad.coins}</button>` : '<em>Hết lượt</em>'}</div></div>` : '';
        pDay.innerHTML = adCard + `<p class="hint">Nhiệm vụ làm mới mỗi ngày. Hai người cùng làm, xu chung nhé!</p>` + S.missions.map(m => {
          const done = m.progress >= m.target, role = m.role === 'tummy' ? '🍖 Quản gia bụng' : m.role === 'heart' ? '💗 Bạn đồng hành' : '🤝 Cả hai';
          return `<div class="mission ${m.claimed ? 'claimed' : ''}"><div><b>${esc(m.label)}</b><small>${role}</small><div class="bar"><i style="width:${m.progress / m.target * 100}%"></i></div></div><div class="mr"><span>${m.progress}/${m.target}</span>${mrHtml(m.claimed, done, 'data-claim', m.id, m.reward)}</div></div>`;
        }).join('') + `<p class="hint">Xu từ mini game hôm nay: ${S.gameCoins}/${S.gameCap}</p>`;
      };
      // mỗi chỉ số một ô (≈17 ô), dựng lại gọn nhẹ khi trạng thái đổi
      let gSig = '';
      const setHint = () => { const G = (S.goals || []).filter(g => !isCol(g)); gHint.innerHTML = `Nhiệm vụ hành trình không reset: mỗi ô có nhiều mốc tăng dần, nhận thưởng từng mốc một. Đã nhận <b>${G.filter(g => g.claimed).length}/${G.length}</b> mốc.`; };
      const drawGoals = () => {
        const A = S.goals || [], G = A.filter(g => !isCol(g)), C2 = A.filter(isCol), sig = JSON.stringify(A.map(g => [g.id, g.progress, g.claimed ? 1 : 0])); setHint(); if (sig === gSig) return; gSig = sig;
        const crank = g => (g.claimed ? 2 : g.progress >= g.target ? 0 : 1); cHint.innerHTML = `Hoàn thành các nhiệm vụ khó để nhận phụ kiện và đồ chơi hiếm. Đã nhận <b>${C2.filter(g => g.claimed).length}/${C2.length}</b>.`; cl.innerHTML = C2.slice().sort((x, y) => crank(x) - crank(y)).map(colCard).join('');
        const rows = C.TRACKS.map(tr => ({ tr, T: G.filter(g => g.m === tr[0]) })).filter(x => x.T.length);
        const rank = ({ T }) => { const n = T.find(g => !g.claimed); return !n ? 2 : n.progress >= n.target ? 0 : 1; };
        rows.sort((x, y) => rank(x) - rank(y)); gl.innerHTML = rows.map(x => trackCard(x.tr, x.T)).join('');
      };
      const redraw = () => { $('#mCoins', panel).textContent = S.coins; drawTabs(); drawDay(); drawGoals(); };
      let busy = false;
      const claimGoal = async (b) => { if (busy) return; busy = true; b.disabled = true; const r = await act('goal', { goal: b.dataset.goal }); if (!r.error) { PD.sfx && PD.sfx('coin'); PD.toast(`+${r.coins} xu! 🏆${r.toy ? ' Nhận thêm đồ chơi hiếm: ' + ((C.BY_ID[r.toy] || {}).name || '') + '!' : ''}${r.wear ? ' Nhận phụ kiện hiếm: ' + ((C.BY_ID[r.wear] || {}).name || '') + '! 🎁' : ''}`, 'good', 4200); } else b.disabled = false; busy = false; };
      body.addEventListener('click', async (e) => {
        const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; drawTabs(); return; }
        const adb = e.target.closest('[data-ad]'); if (adb) { if (adb.disabled) return; adb.disabled = true; try { const st = await call('adstart', {}); if (st.error) { PD.toast(st.error, 'bad'); return; } const seen = await window.Ads.showRewarded(); if (!seen) { PD.toast('Cần xem hết quảng cáo để nhận xu nhé.', 'bad'); return; } const r = await call('adreward', { nonce: st.nonce }); if (r.error) PD.toast(r.error, 'bad'); else PD.toast(`+${r.coins} xu! ▶`, 'good'); } finally { adb.disabled = false; } return; }
        const cl = e.target.closest('[data-claim]'); if (cl) { if (cl.disabled) return; cl.disabled = true; const r = await act('claim', { mission: cl.dataset.claim }); if (!r.error) PD.toast(`+${r.coins} xu! 🎯`, 'good'); else cl.disabled = false; return; }
        const gb = e.target.closest('[data-goal]'); if (gb) { if (!gb.disabled) claimGoal(gb); return; }
        const card = e.target.closest('.mission.goal.ready'); if (card) { const b = card.querySelector('[data-goal]'); if (b && !b.disabled) claimGoal(b); }
      });
      $('#mCoins', panel).textContent = S.coins; drawTabs(); drawDay(); drawGoals();
      api.redraw = redraw;
    }, 'missions');
  }

  /* ---------- MINI GAME ---------- */
  function openGames() {
    openPanel('Mini game kiếm xu', body => {
      const left = S.gameCap - S.gameCoins;
      const mlv = S.maxLevel || 1, SYS = C.GAME_SYSTEM_LV;
      if (mlv < SYS) {
        body.innerHTML = `<div class="gl-lock"><div class="gl-ico">🔒</div><b>Mini game chưa mở</b><p>Hệ thống mini game sẽ mở khi <b>một trong hai người</b> chăm bé đạt <b>cấp ${SYS}</b>.</p><div class="gl-bar"><i style="width:${Math.min(100, Math.round(mlv / SYS * 100))}%"></i></div><small>Cấp cao nhất trong hai người hiện tại: <b>${mlv}/${SYS}</b>. Cho bé ăn, tắm, chơi và làm nhiệm vụ để lên cấp nhé!</small></div>`;
        return;
      }
      body.innerHTML = `<p class="hint">Xu mini game hôm nay: <b>${S.gameCoins}/${S.gameCap}</b>${left <= 0 ? ' — đã đủ cho hôm nay, vẫn chơi vui được nhé!' : ''}</p>` +
        Object.entries(C.GAMES).filter(([id, g]) => !g.only || g.only === S.pet.form).sort((a, b) => (a[1].lv || 0) - (b[1].lv || 0)).map(([id, g]) => { const lock = mlv < (g.lv || 0); return `<button class="gamecard${lock ? ' locked' : ''}" data-g="${id}"${lock ? ' data-lock="1"' : ''}><b>${{ catch: '🍪', memory: '🃏', whack: '🐭', squirrel: '🐿️', cook: '🥫' }[id]} ${esc(g.name)}</b><small>${{ catch: 'Kéo ngang để bé hứng bánh quy rơi, tránh ớt cay. 30 giây.', memory: 'Lật thẻ tìm các đôi thú cưng giống nhau. Càng nhanh càng nhiều xu.', whack: 'Chạm vào chuột nghịch ngợm trước khi nó chạy mất. 30 giây.', squirrel: 'Chạm vào sóc nghịch ngợm trước khi nó chạy mất. 30 giây.', cook: S.pet.form === 'dog' ? 'Nấu món cho khách chó theo thực đơn: chọn nguyên liệu, nấu, rồi phục vụ kịp giờ.' : 'Nấu pate theo thực đơn của khách mèo: chọn nguyên liệu, xay, rồi phục vụ kịp giờ.' }[id]}</small><span>${lock ? `🔒 Mở khóa ở cấp ${g.lv} (hiện cấp ${mlv})` : `Tối đa ${g.max} xu/ván`}</span></button>`; }).join('');
      $$('[data-g]', body).forEach(b => b.onclick = () => { const id = b.dataset.g; if (b.dataset.lock) { PD.toast(`${C.GAMES[id].name} mở khóa ở cấp ${C.GAMES[id].lv}.`, 'bad', 3000); return; } closePanel(); root.Games.start(id, { pet: petCfg(), drops: C.items.filter(i => i.drop && !owned(i.id)).map(i => i.id), left: Math.max(0, S.gameCap - S.gameCoins), onDone: async (score, toy) => { const r = await call('game', { game: id, score, toy }); if (r.error) PD.toast(r.error, 'bad'); else PD.toast(`Được ${score} điểm → +${r.coins} xu! 🎮${r.capped ? ' (đủ trần hôm nay)' : ''}${toy ? ' Có thêm đồ chơi mới trong kho!' : ''}`, 'good', 4200); } }); });
    }, 'games');
  }

  /* ---------- đồng bộ khi trạng thái đổi ---------- */
  function onState(st) { S = st; if (panel) { const c = $('#mCoins', panel); if (c) c.textContent = st.coins; if (api.redraw) { const sg = sigOf(st); if (sg === lastSig) return; if (pressed || scrolling) { pend = true; return; } lastSig = sg; api.redraw(); } } }
  const api = { init(pd, st) { PD = pd; S = st; }, onState, openShop, openPantry, openWardrobe, openHome, openMissions, openGames, openProfile, closePanel, homeEditor, redraw: null, onClose: null };
  root.Shop = api;
})(typeof window !== 'undefined' ? window : globalThis);
