/* Mở đầu: quyển sách "Chung Một Bé" — trang ảnh tĩnh, lật trang, chọn khu → chọn bé → hướng dẫn → bút viết tên → gập sách → chọn nhà */
(function (root) {
  'use strict';
  const PD = root.PD, P = root.PETS, C = root.CATALOG, H = root.HOME;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const INK = '#4a2c2a';

  /* ---------- âm thanh nhỏ ---------- */
  let actx = null, soundOn = PD.store.get('petduo.sound', true);
  function tone(f, dur, type, vol, when) {
    if (!soundOn) return; try { actx = actx || new (root.AudioContext || root.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { return; }
    const t = actx.currentTime + (when || 0), o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol || .06, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + .05);
  }
  const sfx = { flip() { tone(300, .08, 'triangle', .05); tone(220, .16, 'triangle', .04, .06); }, pop() { tone(520, .12, 'triangle', .07); tone(780, .14, 'triangle', .06, .06); }, yay() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .06, i * .09)); }, write() { tone(180 + Math.random() * 90, .05, 'sawtooth', .012); }, thump() { tone(90, .25, 'sine', .12); }, shut() { tone(130, .2, 'sine', .1); tone(80, .3, 'sine', .08, .08); } };
  root.PDsfx = sfx;

  const SCN = root.SCN;
  let vbH = 600; /* chiều cao (đơn vị tranh) hiện ra ở phần tranh của trang */
  const hit = (x, y, w, h) => `left:calc(50cqw + (${x} - 235) * var(--s));top:calc(${y} * var(--s));width:calc(${w} * var(--s));height:calc(${h} * var(--s))`;

  /* ---------- sổ sách: dữ liệu + trang ---------- */
  const NAMES = { cat: ['Bông', 'Mướp', 'Kem', 'Su Su', 'Mochi', 'Bơ', 'Xíu', 'Mít', 'Cốm', 'Nhím', 'Pudding', 'Tắc'], dog: ['Đậu', 'Gạo', 'Bánh Bao', 'Lu', 'Vàng', 'Cà Phê', 'Nâu', 'Bo', 'Heo', 'Sữa', 'Khoai', 'Mực'] };
  const lineups = {};
  const newLineup = (zone) => P.BREEDS.filter(b => b.form === zone).sort(() => Math.random() - .5).slice(0, 6).map(b => ({ breed: b.id, coatIdx: Math.floor(Math.random() * b.coats.length) }));
  const headSvg = (cfg, cls) => P.renderPet(cfg, { view: 'head', anim: false }).replace(/^<svg class="pet[^"]*"/, `<svg class="pet static ${cls || 'ex-happy'}"`);
  const liveSvg = (cfg, cls) => P.renderPet(cfg, { anim: false }).replace(/^<svg class="pet[^"]*"/, `<svg class="pet ${cls || 'ex-normal'}"`);
  const fullSvg = (cfg, cls) => P.renderPet(cfg, { anim: false }).replace(/^<svg class="pet[^"]*"/, `<svg class="pet static ${cls || 'ex-happy'}"`);

  function makePages(st, mode) {
    const pg = (o) => o;
    const scn = (svg, cap, extra) => `<div class="scn part">${svg.replace('viewBox="0 0 470 700"', `viewBox="0 0 470 ${vbH}"`).replace('xMidYMid slice', 'xMidYMin meet')}${extra || ''}</div>${cap ? `<div class="cap"><div class="ct">${cap}</div></div>` : ''}`;
    const cfg = () => st.cfg || P.defaultConfig('meo-ta', 2);
    const story = [
      pg({ html: () => scn(SCN.S.street(), 'Chiều nay, thành phố yên ắng hơn thường lệ…'), next: true }),
      pg({ html: () => scn(SCN.S.think(), 'Bạn đã nghĩ về điều này suốt cả tháng nay: một người bạn nhỏ để cùng về nhà mỗi tối.'), next: true }),
      pg({ html: () => scn(SCN.S.shopfront(), 'Và rồi bạn dừng lại trước một tiệm thú cưng nhỏ xíu, ánh đèn vàng ấm áp. Leng keng! Bạn đẩy cửa bước vào.'), next: true }),
      pg({ html: () => scn(SCN.S.counter(), 'Trong tiệm thơm mùi bánh quy và nắng sớm. Chuông cửa vẫn còn khe khẽ rung…'), next: true }),
      pg({ html: () => scn(SCN.S.hall(), '<b>Tiệm Thú Cưng:</b> “Chào mừng bạn! Hôm nay bạn muốn làm quen với bạn nhỏ nào?”<br><small>Chạm vào cánh cửa để chọn khu.</small>', `<button class="hit" id="goDog" style="${hit(62, 250, 160, 310)}" aria-label="Khu Chó"></button><button class="hit" id="goCat" style="${hit(248, 250, 160, 310)}" aria-label="Khu Mèo"></button>`),
        mount(el, b) { const sv = el.querySelector('.scn-svg'); let locked = false; ['goDog', 'goCat'].forEach((id, i) => { const bt = $('#' + id, el), on = () => { if (!locked) sv.classList.add('d' + i); }, off = () => { if (!locked) sv.classList.remove('d' + i); }; ['pointerenter', 'pointerdown', 'focus'].forEach((ev) => bt.addEventListener(ev, on)); ['pointerleave', 'pointercancel', 'blur'].forEach((ev) => bt.addEventListener(ev, off)); bt.onclick = () => { if (locked) return; locked = true; sv.classList.add('d' + i); st.zone = i ? 'cat' : 'dog'; sfx.pop(); setTimeout(() => { b.refresh(); b.next(); setTimeout(() => { locked = false; sv.classList.remove('d0', 'd1'); }, 1600); }, 650); }; }); } }),
      pg({ html: () => scn(SCN.S.play(st.zone || 'cat'), 'Phía sau cánh cửa là khu vui chơi nhộn nhịp. Bạn nhỏ nào cũng muốn làm quen với bạn.'), next: true }),
      pg({ html: () => cagesHtml(st), mount: (el, b) => cagesMount(el, b, st) }),
    ];
    const how = [
      pg({ html: () => scn(SCN.S.how1(cfg()), 'Bé thú cưng này là của chung. Hai bạn cùng nuôi bé <b>trong thời gian thật</b>: tắt máy bé vẫn đói, vẫn buồn ngủ, và bé sẽ <b>lớn dần</b> từ sơ sinh đến trưởng thành.'), next: true }),
      pg({ html: () => scn(SCN.S.how2(cfg()), '<b>Quản gia bụng</b> lo ăn, uống, tắm. <b>Bạn đồng hành</b> lo chơi, ôm, ru ngủ. Mỗi người chỉ thấy số liệu của vai mình, hãy nhìn bé và nhắn tin cho nhau nhé.'), next: true }),
      pg({ html: () => scn(SCN.S.how3(cfg()), 'Chăm bé, làm nhiệm vụ và chơi mini game để <b>kiếm xu</b>. Dùng xu mua đồ trang trí nhà, quần áo, bát ăn, đồ chơi và quà cho bé!'), next: true }),
    ];
    const role = pg({ html: () => scn(SCN.S.role(cfg()), 'Bạn muốn giữ vai nào? Bạn của bạn sẽ nhận vai còn lại.', `<button class="rolebtn l" data-r="tummy" style="${hit(62, 110, 165, 150)}"><b>Quản gia bụng</b><small>ăn · uống · tắm rửa</small></button><button class="rolebtn r" data-r="heart" style="${hit(243, 110, 165, 150)}"><b>Bạn đồng hành</b><small>chơi · ôm · ru ngủ</small></button>`),
      mount(el, b) { const draw = () => $$('.rolebtn', el).forEach(x => x.classList.toggle('on', x.dataset.r === st.role)); $$('.rolebtn', el).forEach(x => x.onclick = () => { st.role = x.dataset.r; sfx.pop(); draw(); b.setNext(true); }); draw(); b.setNext(!!st.role); }, needs: () => !!st.role });
    const namePg = pg({ html: () => nameHtml(st), mount: (el, b) => nameMount(el, b, st) });
    const guestEnd = pg({ html: () => scn(SCN.S.how1(cfg()), 'Sẵn sàng rồi! Cùng chăm bé nào.', '<button class="btn big" id="gGo" style="position:absolute;left:10%;right:10%;bottom:6%;z-index:5">📕 Gập sách, vào nhà bé</button>'), mount: (el, b) => { $('#gGo', el).onclick = () => b.closeBook(); } });
    const writeIntro = pg({ html: () => scn(SCN.S.write(), 'Chọn xong bé rồi, bạn mở quyển sổ nhận nuôi và cầm bút lên…'), next: true });
    return mode === 'guest' ? how.concat([guestEnd]) : story.concat(how, [role, writeIntro, namePg]);
  }

  /* ----- trang chọn bé (6 lồng) ----- */
  function cagesHtml(st) {
    const zone = st.zone || 'cat'; if (!lineups[zone]) lineups[zone] = newLineup(zone);
    return `<div class="scn">${SCN.S.cages(zone)}<div class="cages" id="cages"></div><div class="rowb cagebtns"><button class="btn mini alt" id="cBack">‹ Về sảnh</button><button class="btn mini alt" id="cShuf">🔄 Lô khác</button></div><div class="cap">Các bạn nhỏ ở đây còn bé xíu. Bé sẽ <b>lớn dần theo thời gian thật</b>.</div></div><div class="pick-sheet" id="pickSheet" hidden></div>`;
  }
  function cagesMount(el, b, st) {
    const zone = st.zone || 'cat'; if (!lineups[zone]) lineups[zone] = newLineup(zone); const items = lineups[zone]; let chosen = -1, smile = 0;
    const grid = $('#cages', el), sheet = $('#pickSheet', el);
    const paint = () => {
      grid.innerHTML = items.map((it, i) => { const br = P.BREED_BY_ID[it.breed], cfg = Object.assign(P.defaultConfig(br.id, it.coatIdx), { growth: .08 }); return `<button class="cage ${i === chosen ? 'pick' : ''}" data-i="${i}"><div class="cin"><div class="cpet">${i === chosen ? liveSvg(cfg, 'ex-normal') : headSvg(cfg, 'ex-normal')}</div></div><div class="cbars"></div><span class="tag">${esc(br.name.replace(/\s*\(.*\)/, ''))}</span></button>`; }).join('');
      clearInterval(smile); if (chosen >= 0) { const pe = $('.cage.pick .pet', grid); let h = false; smile = setInterval(() => { if (!pe || !pe.isConnected) return clearInterval(smile); h = !h; pe.classList.toggle('ex-happy', h); pe.classList.toggle('ex-normal', !h); }, 900); }
      $$('.cage', grid).forEach(c => c.onclick = () => { chosen = +c.dataset.i; sfx.pop(); paint(); show(); });
    };
    const show = () => {
      if (chosen < 0) { sheet.hidden = true; return; } const it = items[chosen], br = P.BREED_BY_ID[it.breed], coat = br.coats[it.coatIdx];
      sheet.hidden = false; sheet.innerHTML = `<b>${esc(br.name)}</b><small>${esc(br.origin)} · lông ${esc(coat.name)}</small><p>${esc(br.blurb)}</p><div class="rowb"><button class="btn mini alt" id="pNo">Xem tiếp</button><button class="btn mini" id="pYes">💞 Chọn bé này</button></div>`;
      $('#pNo', sheet).onclick = () => { chosen = -1; paint(); show(); }; $('#pYes', sheet).onclick = () => { st.pick = { breed: it.breed, coatIdx: it.coatIdx }; st.cfg = P.defaultConfig(it.breed, it.coatIdx); st.cfg.growth = .08; st.cfg.wear = { neck: { id: 'collar', c: '#e0524d' } }; sfx.yay(); b.refresh(); b.next(); };
    };
    $('#cBack', el).onclick = () => b.prev(); $('#cShuf', el).onclick = () => { sfx.pop(); lineups[zone] = newLineup(zone); items.length = 0; lineups[zone].forEach(x => items.push(x)); chosen = -1; paint(); show(); };
    paint();
  }

  /* ----- trang đặt tên + cây bút ----- */
  function nameHtml(st) {
    return `<div class="scn">${SCN.S.desk()}<div class="deskwrap"><h3 class="ph">Sổ nhận nuôi</h3><div class="cert"><div class="photo" id="photo">${fullSvg(st.cfg, 'ex-happy')}</div><p class="growhint">🍼 Bé còn nhỏ xíu, sẽ lớn dần theo thời gian thật.</p>
      <div class="lines"><label>Bé là:</label><div class="written-wrap"><input id="nName" maxlength="16" placeholder="Viết tên bé…" autocomplete="off"><div class="written" id="written"></div><svg class="penu" id="penu" viewBox="0 0 200 10" preserveAspectRatio="none"><path d="M2 6 Q50 1 100 6 T198 5" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><div class="pen" id="pen"><svg viewBox="0 0 40 90"><path d="M20 88 L10 62 L30 62Z" fill="#ffe0b0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M20 88 L17 78 L23 78Z" fill="${INK}"/><rect x="10" y="10" width="20" height="54" rx="6" fill="#e0524d" stroke="${INK}" stroke-width="3.5"/><rect x="10" y="10" width="20" height="54" rx="6" fill="url(#dcOv)"/><rect x="13" y="2" width="14" height="12" rx="4" fill="#8a6fd6" stroke="${INK}" stroke-width="3"/></svg></div></div><button class="dice" id="nDice" title="Gợi ý tên">🎲</button></div>
      <div class="lines2"><label>Người nuôi:</label><span class="owner">${esc(PD.myName())}</span></div><div class="stampd" id="stamp"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="none" stroke="#e0524d" stroke-width="5"/><g fill="#e0524d"><ellipse cx="40" cy="48" rx="13" ry="10"/><circle cx="25" cy="36" r="5.5"/><circle cx="34" cy="28" r="5.5"/><circle cx="46" cy="28" r="5.5"/><circle cx="55" cy="36" r="5.5"/></g></svg></div></div>
      <div class="chips" id="nCoats"></div>
      <div class="rowb"><button class="btn big" id="nWrite">✒️ Viết tên bé</button></div></div></div>`;
  }
  function nameMount(el, b, st) {
    const br = P.BREED_BY_ID[st.cfg.breed]; let coatIdx = st.pick.coatIdx, written = false;
    const draw = () => { $('#photo', el).innerHTML = fullSvg(st.cfg, 'ex-happy'); };
    const chips = () => { const box = $('#nCoats', el); box.innerHTML = br.coats.map((c, i) => `<button class="${i === coatIdx ? 'on' : ''}" data-i="${i}"><i style="background:${c.base}"></i>${esc(c.name)}</button>`).join(''); $$('button', box).forEach(x => x.onclick = () => { if (written) return; coatIdx = +x.dataset.i; st.cfg = Object.assign(P.defaultConfig(br.id, coatIdx), { wear: st.cfg.wear, growth: .08 }); chips(); draw(); }); };
    chips(); const input = $('#nName', el);
    $('#nDice', el).onclick = () => { if (written) return; sfx.pop(); input.value = NAMES[st.zone][Math.floor(Math.random() * NAMES[st.zone].length)]; };
    {   // chỉ bật bàn phím khi trang đặt tên THẬT SỰ đang hiện (trang này được dựng sẵn ở lớp dưới khi còn đứng ở trang trước)
      let live = false, ticks = 0;
      const iv = setInterval(() => {
        if (++ticks > 4000) { clearInterval(iv); return; }
        const leaf = el.closest('.leaf'); if (!leaf || !el.isConnected) return;
        const now = !leaf.classList.contains('under') && !leaf.classList.contains('cover');
        if (now && !live) { live = true; setTimeout(() => { if (el.isConnected && !leaf.classList.contains('under') && !written) input.focus({ preventScroll: true }); }, 450); }
        else if (!now && live) { live = false; try { input.blur(); if (window.KBD && window.KBD.isOpen()) window.KBD.close(); } catch (e) { } }
      }, 150);
    }
    const btn = $('#nWrite', el); b.setNext(false);
    btn.onclick = async () => {
      if (written) { await b.closeBook(); return; }
      const n = input.value.trim(); if (!n) { PD.toast('Đặt tên cho bé trước nhé 🐾', 'bad'); input.focus(); return; }
      written = true; st.name = n; btn.disabled = true; input.blur();
      const w = $('#written', el), pen = $('#pen', el), wrap = input.parentNode, ul = $('#penu path', el);
      w.textContent = n; input.style.visibility = 'hidden'; w.style.display = 'block';
      const total = Math.min(3600, 1500 + n.length * 140), t0 = performance.now(); pen.classList.add('go');
      // chữ nằm giữa ô: đo đúng vị trí & bề rộng chữ để ngòi bút bám sát nét đang viết
      const tx = w.offsetLeft, tw = w.offsetWidth, base = w.offsetTop + w.offsetHeight * .82;
      await new Promise(done => { const step = (now) => { const p = Math.min(1, (now - t0) / total); w.style.clipPath = `inset(-10% ${100 - p * 100}% -10% 0)`; pen.style.left = (tx + p * tw - 4) + 'px'; pen.style.top = (base - 58 + Math.sin(p * 44) * 3) + 'px'; if (Math.random() < .35) sfx.write(); if (p < 1) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
      ul.style.transition = 'stroke-dashoffset .5s'; ul.style.strokeDashoffset = 0; await new Promise(r => setTimeout(r, 500));
      pen.classList.remove('go'); pen.classList.add('away'); const stamp = $('#stamp', el); stamp.classList.add('on'); sfx.thump(); await new Promise(r => setTimeout(r, 600));
      btn.disabled = false; btn.textContent = '📕 Gập sách lại'; btn.classList.add('alt');
    };
  }

  /* ---------- máy lật trang ---------- */
  function run(mode, startPet) {
    return new Promise((resolve) => {
      const st = { zone: null, pick: null, cfg: startPet || null, name: '', role: null };
      const root_ = $('#s-intro'); PD.show('intro');
      root_.innerHTML = `<div class="bk-desk"><button class="cine-btn exit" id="bkExit">‹ Thoát</button><button class="cine-btn snd" id="bkSnd">${soundOn ? '🔊' : '🔇'}</button>
        <div class="bk-shift" id="shift"><div class="bk-book" id="bk"><div class="bk-shadow"></div><i class="bk-lc"></i><i class="bk-lb"></i><div class="bk-cb"></div><div class="bk-blk"><div class="bk-stack" id="stack"></div></div><i class="bk-gut"></i><i class="bk-rings"><b style="top:11%"></b><b style="top:29%"></b><b style="top:47%"></b><b style="top:65%"></b><b style="top:83%"></b></i></div></div><div class="bk-hint" id="hint"></div></div>`;
      const bk = $('#bk'), shift = $('#shift'), stack = $('#stack'), hint = $('#hint'), pages = makePages(st, mode);
      let s = 0, busy = false, cancelled = false, opened = false, mounting = null; const cache = new Map();
      // nhạc: 'intro' từ bìa đến hết chọn bé, 'name' từ lúc đã chọn bé đến khi đặt tên/chọn nhà
      const tuneFor = (n) => (mode === 'guest' || n >= 7 ? 'name' : 'intro'); root.PDMusic.play('intro');
      $('#bkExit').onclick = () => { cancelled = true; root.PDMusic.stop(); PD.show('home'); resolve(null); };
      $('#bkSnd').onclick = (e) => { soundOn = !soundOn; PD.store.set('petduo.sound', soundOn); root.PDMusic.setOn(soundOn); e.currentTarget.textContent = soundOn ? '🔊' : '🔇'; };

      /* kích thước: một trang lớn, tỉ lệ 0.52–0.67 (cảnh vẽ 470x700 được cắt hai bên nếu trang hẹp); trang đã lật ló ra bên trái */
      const place = () => {
        const vw = root_.clientWidth || innerWidth, vh = root_.clientHeight || innerHeight;
        const pw = Math.max(200, Math.min(340, vw - 56)), ph = Math.min(Math.max(vh - 150, pw / .67), pw / .52), a = pw / ph, visW = Math.min(470, 700 * a);
        bk.style.setProperty('--pw', pw + 'px'); bk.style.setProperty('--ph', ph + 'px'); bk.style.setProperty('--vw', visW.toFixed(1)); vbH = Math.round(Math.max(520, Math.min(620, (ph - 40) * .72 / (pw / 470)))); bk.style.setProperty('--vb', vbH); bk.querySelectorAll('.scn.part .scn-svg').forEach((v) => v.setAttribute('viewBox', `0 0 470 ${vbH}`)); bk.style.setProperty('--cl', ((470 - visW) / 2).toFixed(1));
        bk.style.fontSize = Math.max(11, pw / 330 * 14) + 'px';
        shift.style.transform = 'none';
      };
      addEventListener('resize', place);

      /* ---- tờ giấy: mặt trước = trang phải, mặt sau = trang trái ---- */
      const DUR = 1400, LIFT = 70, SKEW = 4.5, SQ = .07, ease = (t) => t * t * (3 - 2 * t);
      const setP = (l, p) => { const sn = Math.sin(Math.PI * p); l._p = p; l.style.transform = `translateZ(${((l._z || 0) + LIFT * sn).toFixed(2)}px) rotateY(${-180 * p}deg) skewY(${(SKEW * sn * (p < .5 ? -1 : 1)).toFixed(2)}deg) scaleX(${(1 - SQ * sn).toFixed(3)})`; const o = (.5 * sn).toFixed(3); l.querySelectorAll('.shade').forEach(x => x.style.opacity = o); };
      const tween = (l, from, to, dur) => new Promise(res => { const t0 = performance.now(); const step = (n) => { const k = Math.min(1, (n - t0) / dur); setP(l, from + (to - from) * ease(k)); k < 1 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); });
      const frames = (k) => new Promise(r => { const f = (i) => (i <= 0 ? r() : requestAnimationFrame(() => f(i - 1))); f(k); });
      const ctl = { next() { go(1, true); }, prev() { go(-1); }, setNext(on) { const f = mounting || (leafK(s) && $('.front', leafK(s))); const n = f && $('.pnext', f); if (n) n.disabled = !on; }, refresh() { [...cache.keys()].forEach(k => { if (k > s) cache.delete(k); }); if (opened) mount(); }, closeBook };

      function face(i) {
        const p = pages[i], f = document.createElement('div'); f.className = 'face front';
        f.innerHTML = `<div class="pgin">${p.html()}</div><footer class="pgnav">${i > 0 ? '<button class="pprev" aria-label="Trang trước">‹</button>' : '<span></span>'}<span class="pno">${i + 1}/${pages.length}</span>${i < pages.length - 1 ? '<button class="pnext" aria-label="Lật trang">›</button>' : '<span></span>'}</footer><i class="shade"></i>`;
        const pn = $('.pnext', f), pv = $('.pprev', f); if (pn) pn.onclick = () => ctl.next(); if (pv) pv.onclick = () => ctl.prev();
        if (p.mount) { mounting = f; try { p.mount($('.pgin', f), ctl); } catch (e) { console.error(e); } mounting = null; }
        if (pn && !p.next && !p.needs) pn.disabled = true; if (pn && p.needs) pn.disabled = !p.needs();
        return f;
      }
      const verso = () => { const f = document.createElement('div'); f.className = 'face back'; f.innerHTML = '<div class="endp"><svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice"><g fill="#f4c9d2" opacity=".6">' + [[28, 40, -20], [70, 78, 15], [36, 118, -8]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(.28)"><ellipse cx="0" cy="26" rx="34" ry="28"/><ellipse cx="-34" cy="-12" rx="13" ry="17"/><ellipse cx="-12" cy="-30" rx="13" ry="17"/><ellipse cx="14" cy="-30" rx="13" ry="17"/><ellipse cx="36" cy="-12" rx="13" ry="17"/></g>`).join('') + '</g></svg></div><i class="shade"></i>'; return f; };
      const newLeaf = () => { const l = document.createElement('div'); l.className = 'leaf'; l._p = 0; l._z = 0; return l; };
      function leafK(k) { if (cache.has(k)) return cache.get(k); const l = newLeaf(); l._k = k; if (pages[k]) l.appendChild(face(k)); l.appendChild(verso()); cache.set(k, l); return l; }
      const ensureBack = () => { };
      const coverLeaf = newLeaf(); coverLeaf._cover = true; coverLeaf.classList.add('cover'); coverLeaf.innerHTML = `<div class="face front"><div class="pgin">${coverHtml()}</div><i class="shade"></i></div><div class="face back"><div class="endp"></div><i class="shade"></i></div>`;

      function mount() {
        stack.innerHTML = '';
        const add = (l, z, p, under) => { l._z = z; l.classList.toggle('under', !!under); l.style.zIndex = Math.round(z * 10) + 3; setP(l, p); stack.appendChild(l); };
        if (!opened) { add(leafK(0), .3, 0); add(coverLeaf, 1, 0); }
        else {
          add(coverLeaf, -.3, 1);
          if (s > 0) { const f = leafK(s - 1); ensureBack(f); add(f, .2, 1); }
          if (s + 1 < pages.length) add(leafK(s + 1), .1, 0, true);
          if (s < pages.length) add(leafK(s), .3, 0);
        }
        [...cache.keys()].forEach(k => { if (opened && (k < s - 1 || k > s + 1)) cache.delete(k); });
        bk.classList.toggle('opened', opened); place();
      }
      const canNext = () => { if (!opened || busy) return false; const t = cache.get(s), n = t && $('.pnext', t); return !!n && !n.disabled; };

      async function go(d, force) {
        if (busy || !opened || cancelled) return;
        if (d > 0) {
          if (!force && !canNext()) return; if (!leafK(s).firstChild) return; busy = true; sfx.flip(); const top = leafK(s); ensureBack(top); await frames(2);
          top._z = 1; s++; place(); root.PDMusic.play(tuneFor(s)); await tween(top, 0, 1, DUR); mount();
        } else {
          if (s <= 0) return; busy = true; sfx.flip(); const back = leafK(s - 1); ensureBack(back); back._z = 1; back.classList.remove('under'); back.style.zIndex = 20;
          if (s >= 2) { const ex = leafK(s - 2); ensureBack(ex); ex._z = 0; ex.style.zIndex = 4; setP(ex, 1); stack.insertBefore(ex, stack.firstChild); }
          s--; place(); root.PDMusic.play(tuneFor(s)); await frames(1); await tween(back, 1, 0, DUR); mount();
        }
        window.scrollTo(0, 0); busy = false;
      }
      async function openNow(from) {
        if (opened || busy) return; busy = true; hint.innerHTML = ''; sfx.flip(); bk.classList.add('opened'); opened = true; place(); opened = false;
        await tween(coverLeaf, from || 0, 1, DUR * (1 - (from || 0)) * .9 + 200); opened = true; s = 0; mount(); busy = false;
      }
      async function closeBook() {
        busy = true; const prev = s > 0 ? leafK(s - 1) : null, wait = (ms) => new Promise(r => setTimeout(r, ms));
        // đóng sách thật: các trang bên trái được cuốn theo bìa sang phải, rồi gáy và bìa khép lại
        coverLeaf._z = 1.4; coverLeaf.style.zIndex = 40; setP(coverLeaf, 1); stack.appendChild(coverLeaf);
        if (prev) { prev._z = 1; prev.style.zIndex = 30; }
        await frames(2); sfx.flip(); opened = false; bk.classList.remove('opened'); place();
        await Promise.all([prev ? tween(prev, 1, 0, 1000) : null, wait(220).then(() => tween(coverLeaf, 1, 0, 1100))]);
        await wait(150); sfx.shut(); bk.classList.add('closed'); await wait(800);
        if (cancelled) return; busy = false;
        if (mode === 'guest') { PD.store.set('petduo.guestTutorialSeen', true); root_.innerHTML = ''; resolve({ done: true }); return; }
        homePick();
      }
      function coverHtml() { return `<div class="cov"><div class="cov-in"><div class="cov-pets"><div>${headSvg(P.defaultConfig('meo-ta', 2))}</div><div>${headSvg(P.defaultConfig('shiba', 0))}</div></div><h1>Chung Một Bé</h1><p>Nhật ký tôi và bé</p></div></div>`; }

      /* kéo trang theo ngón tay: kéo trái = lật tới, kéo phải = lật lại; bấm bìa để mở */
      let drag = null;
      bk.addEventListener('pointerdown', e => { if (busy || e.target.closest('button,input,select,textarea,.cage,.hit,.rolebtn,.chips')) return; drag = { x: e.clientX, w: bk.clientWidth - 20, dir: 0, p: 0, id: e.pointerId }; });
      bk.addEventListener('pointermove', e => {
        if (!drag) return; const dx = e.clientX - drag.x;
        if (!drag.dir) {
          if (Math.abs(dx) < 8) return; drag.dir = dx < 0 ? 1 : -1;
          if (!opened) { if (drag.dir < 0) { drag = null; return; } drag.leaf = coverLeaf; coverLeaf.style.zIndex = 30; }
          else if (drag.dir > 0) { if (!canNext()) { drag = null; return; } const t = leafK(s); ensureBack(t); t._z = 1; drag.leaf = t; }
          else { if (s <= 0) { drag = null; return; } const f = leafK(s - 1); ensureBack(f); f._z = 1; f.style.zIndex = 20; if (s >= 2) { const ex = leafK(s - 2); ensureBack(ex); ex._z = 0; ex.style.zIndex = 4; setP(ex, 1); stack.insertBefore(ex, stack.firstChild); } drag.leaf = f; }
          try { bk.setPointerCapture(drag.id); } catch (er) { }
        }
        const p = drag.dir > 0 ? Math.min(1, Math.max(0, -dx / (drag.w * .85))) : Math.min(1, Math.max(0, 1 + dx / (drag.w * .85))); drag.p = p; setP(drag.leaf, p);
      });
      const endDrag = async (e) => {
        const d = drag; drag = null; if (!d) return;
        if (!d.leaf) { if (!opened && e.type === 'pointerup' && !busy) openNow(); return; }
        const fwd = d.dir > 0, commit = fwd ? d.p > .3 : d.p < .7, to = commit ? (fwd ? 1 : 0) : (fwd ? 0 : 1); busy = true; sfx.flip();
        if (d.leaf === coverLeaf) { bk.classList.toggle('opened', commit); if (commit) { opened = true; place(); opened = false; } }
        else if (commit) { if (fwd) { s++; } else { s--; } place(); root.PDMusic.play(tuneFor(s)); }
        await tween(d.leaf, d.p, to, DUR * Math.abs(to - d.p) * .9 + 160);
        if (d.leaf === coverLeaf) { opened = commit; if (commit) { hint.innerHTML = ''; s = 0; } }
        mount(); busy = false;
      };
      bk.addEventListener('pointerup', endDrag); bk.addEventListener('pointercancel', endDrag);
      document.addEventListener('keydown', function kd(e) { if (!document.body.contains(bk)) { document.removeEventListener('keydown', kd); return; } if (e.key === 'ArrowRight') { if (!opened) openNow(); else go(1); } if (e.key === 'ArrowLeft' && opened) go(-1); });

      /* mở đầu: sách đóng, vuốt/bấm bìa để mở (chế độ khách: mở sẵn) */
      if (mode === 'guest') { opened = true; mount(); } else {
        mount();
        hint.innerHTML = `<div class="swipe"><svg viewBox="0 0 90 40"><path d="M80 20 H14 M30 8 L14 20 L30 32" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><i></i></div><b>Vuốt sang trái để mở sách</b>`;
      }

      /* sau khi gập sách: chọn nhà rồi đón bé về */
      function homePick() {
        const free = (id) => { const it = C.BY_ID[id]; return !!it && it.free; };
        const pet = Object.assign({}, st.cfg, { name: st.name });
        root_.innerHTML = `<div class="bk-desk hp"><div class="hp-card card"><h2>Chọn nơi ở cho ${esc(st.name)}</h2><p class="sub">Chọn chủ đề, màu tường, sàn nhà và vài món đồ trang trí tặng sẵn. Sau này mua thêm đồ ở cửa hàng nhé!</p><div id="hpEd"></div><button class="btn big" id="hpGo">🏠 Đưa ${esc(st.name)} về nhà</button><button class="mini-link" id="hpBack">‹ Quay lại sổ</button></div></div>`;
        const home = Object.assign({}, PDCore.defaultHome());
        const ed = root.Shop.homeEditor({ home, equip: { wear: pet.wear, food: 'bowl_red', water: 'water_blue', toy: 'toy_ball' }, ownedFn: free, pet, onChange: () => {} });
        $('#hpEd', root_).appendChild(ed);
        $('#hpGo', root_).onclick = async () => { const b2 = $('#hpGo', root_); b2.disabled = true; sfx.yay(); const r = await PD.createRoom(pet, st.role, ed.getHome()); if (r && r.error) { PD.toast(r.error, 'bad', 4500); b2.disabled = false; } else resolve({ done: true }); };
        $('#hpBack', root_).onclick = () => { run(mode, startPet).then(resolve); };
      }
    });
  }
  const PDCore = root.PetCore;
  root.PDBook = { start: () => run('story'), guest: async (pet) => { if (PD.store.get('petduo.guestTutorialSeen', false)) return; await run('guest', pet); } };
})(typeof window !== 'undefined' ? window : globalThis);
