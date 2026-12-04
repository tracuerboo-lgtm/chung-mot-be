/* Chung Một Bé — client chính */
(function () {
  'use strict';
  const P = window.PETS, C = window.CATALOG;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } },
  };
  const sess = {   // nhớ phòng trên máy: sessionStorage (theo tab) + localStorage (sống qua khi đóng app)
    get() { for (const st of ['sessionStorage', 'localStorage']) { try { const v = JSON.parse(window[st].getItem('petduo.session')); if (v && v.room && v.token) return v; } catch (e) { /* bỏ qua */ } } return null; },
    set(v) { const j = JSON.stringify(v); try { sessionStorage.setItem('petduo.session', j); } catch (e) { /* bỏ qua */ } try { localStorage.setItem('petduo.session', j); } catch (e) { /* bỏ qua */ } },
    clear() { try { sessionStorage.removeItem('petduo.session'); } catch (e) { /* bỏ qua */ } try { localStorage.removeItem('petduo.session'); } catch (e) { /* bỏ qua */ } },
  };

  const api = (p, body) => fetch('/api/' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()).catch(() => ({ error: 'Không kết nối được máy chủ.' }));
  const get = (p) => fetch('/api/' + p).then(r => r.json()).catch(() => ({ error: 'Không kết nối được máy chủ.' }));
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v) => Math.max(0, Math.min(100, v));

  /* ---------------- chuyển màn hình ---------------- */
  async function loadStats() {   // đếm số bé đã được nhận nuôi (và số người đang chơi nếu máy chủ biết)
    const el = $('#adoptInfo'); if (!el) return; const r = await get('stats');
    if (r && typeof r.adopted === 'number') { el.hidden = false; el.innerHTML = `🐾 Đã có <b>${r.adopted.toLocaleString('vi-VN')}</b> bé thú cưng được nhận nuôi` + (r.online ? ` · <b>${r.online}</b> người đang chơi` : ''); }
  }
  function show(id) {
    if (id === 'home') loadStats();
    if ((id === 'home' || id === 'join') && window.PDMusic) window.PDMusic.play('intro');   // nhạc nền ngay từ màn hình đầu
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + id));
    window.scrollTo(0, 0); document.body.classList.toggle('in-game', id === 'game'); if (id !== 'game') document.title = 'Chung Một Bé';
  }
  const T = s => (window.I18N && I18N.tr) ? I18N.tr(s) : s;
  function toast(text, kind, ms) {
    const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = T(text); $('#toasts').appendChild(el);
    setTimeout(() => { el.style.transition = 'opacity .4s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 400); }, ms || 3200);
  }
  const petSvg = (cfg, opt) => P.renderPet(cfg, opt);

  /* ---------------- TRANG CHỦ ---------------- */
  /* nút mắt ẩn/hiện mật khẩu cho mọi ô mật khẩu */
  const EYE_ON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>', EYE_OFF = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.2"/><path d="M3 3l18 18"/></svg>';
  function addPwEye(inp) {
    if (inp.dataset.pw === '1') return; inp.dataset.pw = '1';
    const w = document.createElement('span'); w.className = 'pwwrap'; inp.parentNode.insertBefore(w, inp); w.append(inp);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pweye'; w.append(b);
    const paint = () => { const show = inp.type !== 'password'; b.innerHTML = show ? EYE_OFF : EYE_ON; b.classList.toggle('on', show); b.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); };
    const flip = (e) => { e.preventDefault(); e.stopPropagation(); if (b._t && performance.now() - b._t < 400) return; b._t = performance.now(); inp.type = inp.type === 'password' ? 'text' : 'password'; paint(); if (window.KBD) window.KBD.redraw(); };
    b.addEventListener('click', flip);   // chỉ xử lý ở "click" (không chặn touchstart/pointerdown, nếu không iOS sẽ không sinh ra click)
    paint();
  }
  window.addPwEye = addPwEye;
  $$('input[type=password]').forEach(addPwEye);
  const nameIn = $('#myName'); nameIn.value = store.get('petduo.name', '');
  function myName() { const n = nameIn.value.trim() || store.get('petduo.name', '') || 'Bạn'; if (nameIn.value.trim()) store.set('petduo.name', n); return n; }
  function renderHome() {
    loadStats();
    $('#homePets').innerHTML = '<div class="pet-box">' + petSvg(P.defaultConfig('meo-ta', 2), { view: 'head', anim: true }) + '</div><div class="pet-box">' + petSvg(P.defaultConfig('shiba', 0), { view: 'head', anim: true }) + '</d</div><svg class="lp-heart" viewBox="0 0 48 48"><path d="M24 42 C6 30 6 12 17 10 C21 9.5 24 12 24 15 C24 12 27 9.5 31 10 C42 12 42 30 24 42Z" fill="#ff5d7e" stroke="#4a2c2a" stroke-width="4" stroke-linejoin="round"/><path d="M14 16 q2 -4 6 -4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/></svg>';
    const box = $('#recent'); box.innerHTML = '';
    store.get('petduo.recent', []).slice(0, 4).forEach(r => {
      const btn = document.createElement('button');
      btn.innerHTML = '<span class="pet-box">' + petSvg(r.cfg, { view: 'head', anim: false }) + '</span><span>' + 'Bạn là ' + esc(r.me) + '</span><small>' + esc(r.room) + '</small><i class="rcx" role="button" aria-label="Xoá phòng khỏi danh sách">✕</i>';
      const x = btn.querySelector('.rcx');
      x.onclick = (e) => { e.stopPropagation(); if (!x.classList.contains('ask')) { x.classList.add('ask'); x.textContent = 'Xoá?'; setTimeout(() => { x.classList.remove('ask'); x.textContent = '✕'; }, 3000); return; } store.set('petduo.recent', store.get('petduo.recent', []).filter(q => q.room !== r.room)); if (sess.get() && sess.get().room === r.room) sess.clear(); renderHome(); };
      btn.onclick = () => { if (ONLINE() && !$('#myPass').value && !(window.petduoHasPw && window.petduoHasPw(r.room))) { $('#homeErr').textContent = 'Nhập mật khẩu phòng ' + r.room + ' rồi bấm lại nhé.'; $('#myPass').focus(); return; } joinRoom(r.room, r.me, true); }; box.appendChild(btn);
    });
    $('#homeErr').textContent = '';
  }
  const ONLINE = () => document.documentElement.dataset.online === '1', pass = () => ($('#jnPass').value || $('#myPass').value || '');
  $('#btnNew').onclick = () => { if (!nameIn.value.trim() && !store.get('petduo.name', '')) { $('#homeErr').textContent = 'Nhập tên của bạn trước nhé.'; nameIn.focus(); return; } if (ONLINE() && $('#myPass').value.length < 4) { $('#homeErr').textContent = 'Đặt mật khẩu cho phòng mới (ít nhất 4 ký tự).'; $('#myPass').focus(); return; } myName(); window.PDBook.start(); };
  $('#btnJoin').onclick = async () => {
    const code = $('#joinCode').value.trim().toUpperCase();
    if (!nameIn.value.trim() && !store.get('petduo.name', '')) { $('#homeErr').textContent = 'Nhập tên của bạn trước nhé.'; nameIn.focus(); return; }
    myName(); if (code.length < 4) { $('#homeErr').textContent = 'Nhập mã phòng (5 ký tự).'; return; }
    if (ONLINE() && !$('#myPass').value) { $('#homeErr').textContent = 'Nhập mật khẩu của phòng.'; $('#myPass').focus(); return; }
    const r = await get('peek?room=' + encodeURIComponent(code) + '&name=' + encodeURIComponent(myName()));
    if (r.error) { $('#homeErr').textContent = r.error; return; }
    const mine = r.mine !== undefined ? r.mine : (r.playerNames || []).some(n => n.toLowerCase() === myName().toLowerCase());
    if (mine || !r.full) showJoinPreview(code, r, !!mine); else $('#homeErr').textContent = 'Phòng này đã đủ 2 người. Nếu bạn là một trong hai, hãy nhập đúng tên đã dùng.';
  };
  $('#joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnJoin').click(); });
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { leaveGame(); show(b.dataset.go); if (b.dataset.go === 'home') renderHome(); }));

  /* ---------------- VÀO PHÒNG ---------------- */
  let joinTarget = null;
  function showJoinPreview(code, info, rejoin) {
    joinTarget = { code, rejoin, pet: info.pet };
    const pv = petSvg(info.pet, { anim: true });
    // nền = đúng căn phòng thật (tỉ lệ khung chơi trên máy này), bé vẫn to như cũ, có animation
    const rr = Math.max(.75, Math.min(1.3, (Math.min(window.innerWidth, 560) - 28) / ((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--appH')) || window.innerHeight) * .6)));
    $('#jnPet').innerHTML = info.home && window.HOME && window.HOME.sceneThumb ? `<div class="jnbg" style="--rr:${rr.toFixed(3)}">${window.HOME.sceneThumb(info.home, info.eq, phase())}</div>${pv}` : pv; $('#jnTitle').textContent = '';
    const other = info.hostRole === 'tummy' ? 'heart' : 'tummy', nm = (r) => r === 'tummy' ? '🍖 Quản gia bụng' : '💗 Bạn đồng hành';
    $('#jnRole').innerHTML = rejoin ? 'Bạn đã ở trong phòng này. Vào lại thôi!' : `${esc(info.hostName)} đang nuôi bé với vai <b>${nm(info.hostRole)}</b>.<br>Bạn sẽ giữ vai <b>${nm(other)}</b>.`;
    $('#jnName').value = myName(); $('#jnPass').value = $('#myPass').value; $('#jnErr').textContent = ''; show('join');
  }
  $('#btnJoinGo').onclick = async () => {
    const n = $('#jnName').value.trim(); if (!n) { $('#jnErr').textContent = 'Nhập tên nhé.'; return; }
    store.set('petduo.name', n); nameIn.value = n; const err = await joinRoom(joinTarget.code, n); if (err) $('#jnErr').textContent = err;
  };
  async function joinRoom(code, name, silent) {
    const r = await api('join', { room: code, name, password: pass() });
    if (r.error) { if (silent) toast(r.error, 'bad'); return r.error; }
    if (!r.rejoin && !silent && joinTarget && joinTarget.pet) await window.PDBook.guest(joinTarget.pet);
    enterGame({ room: r.room, token: r.token, slot: r.slot, name }); return null;
  }
  async function createRoom(pet, role, home) {
    const r = await api('create', { pet, name: myName(), role, home, password: $('#myPass').value });
    if (r.error) return r;
    enterGame({ room: r.room, token: r.token, slot: r.slot, name: myName() });
    toast('Bé đã về nhà! Gửi mã phòng ' + r.room + ' cho bạn đồng hành nhé 💌', 'good', 5200); return { ok: true };
  }
  const call = (route, body) => api(route, Object.assign({ room: me.room, token: me.token, pi }, body || {}));
  const effS = (st) => (pi === 1 && st.p2 ? Object.assign({}, st, st.p2) : st);   // bé thứ hai: phủ riêng chỉ số/đồ của bé đang chọn lên trạng thái chung
  const setPi = (i) => { if (!S0 || !S0.p2) return; pi = i; lastStage = null; if (me) store.set('petduo.pi.' + me.room, i); S = effS(S0); render(); };

  /* ---------------- TRONG GAME ---------------- */
  let lastLevel = null, lastStage = null, S = null, S0 = null, pi = 0, es = null, me = null, recvAt = 0, petKey = '', homeKey = '', refs = null, tab = 'log', unread = 0;
  const sceneEl = $('#scene');

  function enterGame(m) { pi = store.get('petduo.pi.' + m.room, 0) === 1 ? 1 : 0; setTimeout(() => { if (window.Recover) window.Recover.afterEnter(m); }, 3500); [200, 800, 2000].forEach(t => setTimeout(() => window.dispatchEvent(new Event('resize')), t)); window.PDMusic.play('game'); me = m; sess.set(m); S = null; lastLevel = null; lastStage = null; petKey = ''; homeKey = ''; refs = null; unread = 0; show('game'); setTab('mate', true); connect(); }
  function leaveGame() { if (window.Twin) window.Twin.reset(); S0 = null; pi = 0; lastStreak = null; lastBoth = null; window.PDMusic.stop(); if (es) { es.close(); es = null; } if (window.Stage) window.Stage.stop(); me = null; sess.clear(); S = null; refs = null; }
  { const mbtn = $('#btnMenu'), tp = $('#tPanel'), setMenu = on => { tp.hidden = !on; mbtn.setAttribute('aria-expanded', on); };
    mbtn.onclick = e => { e.stopPropagation(); setMenu(tp.hidden); };
    document.addEventListener('click', e => { if (!tp.hidden && !e.target.closest('#tPanel') && !e.target.closest('#btnMenu')) setMenu(false); }); }
  $('#btnInvite').onclick = () => { const url = location.origin + location.pathname, box = $('#tLink'); box.textContent = url; box.hidden = false; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Đã chép link game, gửi cho bạn bè nhé!', 'good')).catch(() => { const r = document.createRange(); r.selectNodeContents(box); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }); };
  $('#streakPill').onclick = () => { const st = S.streak || {}, ok = v => v ? '✔' : '✖'; toast(st.count ? [T(`🔥 ${st.count} ngày liền (kỷ lục ${st.best}).`), T(`Hôm nay: bạn ${ok(st.me)} · bạn ấy ${ok(st.partner)}.`), T(`Cả hai cùng chăm trong ngày thì chuỗi tăng, mốc ${st.next} ngày thưởng ${st.nextBonus} xu.`)].join(' ') : 'Cả hai cùng chăm bé trong một ngày để bắt đầu chuỗi 🔥. Chuỗi càng dài, thưởng càng to!', '', 6000); };
  if (window.Push) Push.bindMenu($('#btnNotif'), () => ({ S, me }), toast);
  $('#btnAlbum').onclick = () => { $('#tPanel').hidden = true; $('#btnMenu').setAttribute('aria-expanded', false); if (S) window.Album.open(S, { call, toast, petSvg, esc, phase }); };
  $('#btnHelp').onclick = () => { $('#tPanel').hidden = true; $('#btnMenu').setAttribute('aria-expanded', false);
    const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="modal-card"><header><h2>Hướng dẫn chơi</h2><button class="icon-btn" id="hpClose" aria-label="Đóng">✕</button></header><div class="modal-body helpbody"><p><b>🐾 Nuôi chung một bé</b><br>Hai người cùng chăm một bé thú cưng<br>Mỗi người giữ một nửa thanh trạng thái</p><p><b>🍖 Quản gia bụng</b> lo ăn, uống, tắm<br><b>💗 Bạn đồng hành</b> lo vui chơi, năng lượng, âu yếm</p><p><b>👆 Bấm vào icon trên thanh trạng thái</b><br>để biết bé đang cần gì</p><p><b>💤 Ru bé ngủ</b> để hồi năng lượng<br><b>🎮 Mini game</b> để kiếm xu<br><b>🛍️ Cửa hàng</b> để mua đồ cho bé<br>và trang trí không gian sống</p><p><b>🧹 Dọn vệ sinh</b> khi bé đi bậy<br>để nhà luôn sạch thơm</p><p><b>👥 Mời bạn bè</b> trong menu ☰<br>để gửi link vào phòng</p></div></div>';
    document.body.appendChild(m); const close = () => m.remove(); m.querySelector('#hpClose').onclick = close; m.addEventListener('click', e => { if (e.target === m) close(); }); };
  $('#btnLeave').onclick = () => { $('#tPanel').hidden = true; leaveGame(); show('home'); renderHome(); };
  $('#btnCode').onclick = () => {
    const url = location.origin + location.pathname + '#' + (S ? S.code : ''), text = `Vào nuôi ${S ? S.pet.name : 'bé'} cùng mình nhé! Mã phòng: ${S ? S.code : ''}\n${url}`;
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Đã chép mã phòng + link, gửi cho bạn đồng hành nhé!', 'good')).catch(() => toast('Mã phòng: ' + (S ? S.code : ''), 'good'));
  };

  function connect() {
    if (es) es.close();
    es = new EventSource(`/api/events?room=${me.room}&token=${me.token}`);
    es.addEventListener('state', ev => {
      sceneEl.classList.remove('offline');
      const st = JSON.parse(ev.data), evt = st.event; S0 = st; if (!st.p2) pi = 0; S = effS(st); recvAt = performance.now();
      if (!me.saved) { me.saved = true; rememberRoom(st); }
      render(); if (evt) onEvent(evt); if (window.Push) { Push.sync(S); const b = $('#btnNotif'); if (b && b._paint) b._paint(); }
    });
    es.onerror = () => sceneEl.classList.add('offline');
  }
  function rememberRoom(st) { const rec = store.get('petduo.recent', []).filter(r => r.room !== st.code); rec.unshift({ room: st.code, me: st.you.name, cfg: Object.assign({}, st.pet, { name: '' }) }); store.set('petduo.recent', rec.slice(0, 6)); }

  function onEvent(evt) {
    const mine = evt.slot === me.slot;
    if (mine && window.Push && S && S.partner) {   // báo cho bạn ấy biết mình vừa chăm bé / nhắn tin
      if (evt.type === 'action' && S.log.length) Push.notifyMate(S, S.pet.name, S.log[S.log.length - 1].text);
      else if (evt.type === 'chat') Push.notifyMate(S, S.pet.name, `💬 ${S.you.name} vừa nhắn tin cho bạn`);
    }
    if (evt.type === 'action') {
      const vk = { play: 'play', cuddle: 'cuddle', treat: 'treat', walk: 'play', wake: 'call', feed: 'call' }[evt.anim]; if (vk) setTimeout(() => petSound(vk), vk === 'treat' ? 900 : 350);
      if (evt.anim !== 'sleep' && evt.anim !== 'wake') window.Stage.play(evt.anim, evt.variant);
      if (!mine && S.log.length) toast(S.log[S.log.length - 1].text, '');
    } else if (evt.type === 'poke' && !mine) {
      toast(`💌 ${S.partner ? (S.partner.nick || S.partner.name) : 'Bạn ấy'}: ${evt.text}`, 'good', 5000); if (navigator.vibrate) navigator.vibrate([120, 60, 120]); if (document.hidden) bumpTitle();
    } else if (evt.type === 'chat' && !mine) { if (tab !== 'chat') $('#unread').hidden = false; if (document.hidden) bumpTitle(); }
    else if (evt.type === 'buy' || evt.type === 'equip' || evt.type === 'home') { if (!mine && S.log.length) toast(S.log[S.log.length - 1].text, ''); }
    else if (evt.type === 'claim' && !mine) toast('Bạn ấy vừa nhận thưởng nhiệm vụ 🎯', '');
  }
  // tiếng kêu của bé: mèo "meo", chó "gâu" (nhỏ thì kêu cao hơn)
  function petSound(kind) { if (!S || !window.PDMusic) return; const br = P.BREED_BY_ID[S.pet.breed] || { size: 1 }; window.PDMusic.voice(S.pet.form, S.pet.growth, br.size, kind); }
  const bumpTitle = () => { unread++; document.title = `(${unread}) Chung Một Bé`; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { unread = 0; document.title = 'Chung Một Bé'; } });
  const phase = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 6 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : h >= 19 || h < 5 ? 'night' : 'dusk'; };
  /* đèn phòng: chỉ có ban đêm; mặc định bật cho sáng, nhớ lựa chọn trên máy này */
  let lightsOn = store.get('petduo.lights', true) !== false;
  function applyLights() {
    const night = phase() === 'night';
    sceneEl.classList.toggle('lights-off', night && !lightsOn);
    const b = document.getElementById('tbLight');
    if (b) { b.hidden = !night; b.classList.toggle('off', !lightsOn); b.innerHTML = window.ICON ? window.ICON.svg(lightsOn ? 'bulb' : 'bulboff') : '💡'; b.setAttribute('aria-pressed', String(lightsOn)); b.title = lightsOn ? 'Tắt đèn phòng' : 'Bật đèn phòng'; }
  }

  /* ----- vẽ cảnh + bé ----- */
  function applyPetClasses() {
    const svg = refs && refs.art.querySelector('svg.pet'); if (!svg || !S) return;
    const ex = window.Stage.ex(), cl = ['pet', 'ex-' + (ex || S.face)];
    if (!(ex === 'eat')) S.fx.forEach(f => cl.push('fxs-' + f)); else S.fx.forEach(f => { if (f !== 'drool') cl.push('fxs-' + f); });
    window.Stage.extras().forEach(x => cl.push(x)); svg.setAttribute('class', cl.join(' '));
  }
  function mountScene() {
    refs = window.HOME.mount(sceneEl, S.home, S.equip); window.Stage.onChange = applyPetClasses; window.Stage.onVoice = petSound; window.Stage.mount(refs, sceneEl, S.equip, S);
    refs.art.innerHTML = petSvg(S.pet); placeBubble(); petKey = JSON.stringify(S.pet); homeKey = JSON.stringify([S.home, S.equip.food, S.equip.water, S.equip.toy, S.equip.bed]);
  }
  // bong bóng nói nằm ngay trên đầu bé (cao thấp theo tuổi/cỡ của bé)
  function placeBubble() {
    const bb = $('#bubble'); if (!bb || !S) return; const br = P.BREED_BY_ID[S.pet.breed] || { size: 1 };
    const gk = .56 + .44 * Math.max(0, Math.min(1, S.pet.growth == null ? 1 : S.pet.growth)), sc = br.size * .9 * gk, top = Math.max(2, (300 - 288 * sc) / 320 * 100 - 3);
    bb.style.top = top + '%';
  }
  // bong bóng nói: chỉ hiện thi thoảng (~15 giây một lần, vài giây rồi ẩn)
  const IDLE_CAT = ['Meo~ hôm nay trời đẹp ghê!', 'Meo meo, bé muốn được cưng nựng~', 'Ơ, ai đang nhìn bé đó? Meo?', 'Bé muốn cuộn tròn bên hai bạn…', 'Bé vừa rượt theo một cái bóng đó, meo!', 'Gãi cằm cho bé một chút nhé?', 'Bé vừa mơ thấy cả đĩa cá to bự!', 'Rừ rừ… ấm quá đi~'];
  const IDLE_DOG = ['Gâu! Hôm nay trời đẹp ghê!', 'Gâu gâu, đi dạo với bé đi~', 'Ơ, ai đang nhìn bé đó? Gâu?', 'Bé thích chạy quanh với hai bạn lắm!', 'Ném bóng cho bé đuổi đi nào!', 'Bé vẫy đuôi tít mù luôn nè!', 'Bé vừa mơ thấy khúc xương to bự!', 'Hửm? Có tiếng gì ngoài cửa… gâu!'];
  let sayLast = -1, sayT = null, lastStreak = null, lastBoth = null;
  function bubbleCycle() {
    const bb = $('#bubble'); if (!bb || !S) return;
    const h = S.hints && S.hints[0]; let t;
    const dg = S.pet && S.pet.form === 'dog', IDLE_SAY = dg ? IDLE_DOG : IDLE_CAT;
    if (S.sleeping) t = dg ? 'Khìu… khìu…' : 'Rừ… rừ… khò…'; else if (h) t = h.text; else { let i; do { i = (Math.random() * IDLE_SAY.length) | 0; } while (i === sayLast && IDLE_SAY.length > 1); sayLast = i; t = IDLE_SAY[i]; }
    bb.textContent = t; placeBubble(); bb.classList.add('show'); clearTimeout(sayT); sayT = setTimeout(() => bb.classList.remove('show'), 4500);
  }
  setTimeout(bubbleCycle, 3000); setInterval(bubbleCycle, 15000);
  /* đủ 2 người online: ngọn lửa bùng lên mạnh (nảy, sóng xung kích, tia lửa bay), rồi số ngày bật ra */
  function igniteStreak() {
    const pill = $('#streakPill'); if (!pill || pill.dataset.ign) return; const fl = pill.querySelector('.flk'), nb = pill.querySelector('.sf b'), sf = pill.querySelector('.sf'); if (!fl || !nb) return;
    pill.dataset.ign = '1'; pill.classList.remove('wait'); fl.style.animation = 'none'; nb.style.opacity = '0';
    const DUR = 1050, K = (o, s, r, b, g, ey) => ({ offset: o, transform: `scale(${s}) rotate(${r}deg)`, filter: `brightness(${b}) saturate(${1 + (b - 1) * .6}) drop-shadow(0 0 ${g}px #ffb347)`, easing: ey || 'ease-out' });
    fl.animate([K(0, .15, 0, 1.2, 0, 'ease-in'), K(.22, .55, -6, 1.5, 5, 'ease-in'), K(.42, 1.85, 5, 2.4, 18, 'cubic-bezier(.2,.8,.3,1)'), K(.58, 1.2, -5, 1.7, 11), K(.72, 1.38, 3, 1.5, 9), K(.86, 1.06, -2, 1.2, 4), K(1, 1, 0, 1, 0)], { duration: DUR, fill: 'forwards' });
    pill.animate([{ transform: 'translate(-50%,-50%) scale(1)', boxShadow: '0 2.5px 0 #4a2c2a, 0 0 0 0 rgba(255,179,71,0)', offset: 0, easing: 'ease-in' }, { transform: 'translate(-50%,-50%) scale(1.02)', offset: .3, easing: 'ease-out' }, { transform: 'translate(-50%,-50%) scale(1.1)', boxShadow: '0 2.5px 0 #4a2c2a, 0 0 22px 8px rgba(255,170,60,.9)', offset: .42, easing: 'ease-out' }, { transform: 'translate(-50%,-50%) scale(.98)', offset: .6 }, { transform: 'translate(-50%,-50%) scale(1.03)', offset: .75 }, { transform: 'translate(-50%,-50%) scale(1)', boxShadow: '0 2.5px 0 #4a2c2a, 0 0 0 0 rgba(255,179,71,0)', offset: 1 }], { duration: DUR + 250 });
    const ring = (delay, big, col) => { const r = document.createElement('i'); r.className = 'ring'; r.style.borderColor = col; sf.appendChild(r); r.animate([{ transform: 'scale(.3)', opacity: .95 }, { transform: `scale(${big})`, opacity: 0 }], { duration: 620, delay, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }).finished.then(() => r.remove()).catch(() => {}); };
    ring(DUR * .38, 3.4, '#ffd24d'); ring(DUR * .46, 2.4, '#fff');
    const cols = ['#ffd24d', '#fff', '#ff9d3d', '#ffe9a0', '#ff6a3d'];
    for (let k = 0; k < 16; k++) {
      const s = document.createElement('i'); s.className = 'spk'; s.style.background = cols[k % 5]; if (k % 4 === 0) s.classList.add('big'); sf.appendChild(s);
      const ang = (k / 16) * Math.PI * 2 + (k % 2) * .25, d = 20 + (k % 4) * 8, dx = Math.cos(ang) * d, dy = Math.sin(ang) * d - 8;
      s.animate([{ transform: 'translate(0,0) scale(0)', opacity: 0, offset: 0 }, { transform: 'translate(0,0) scale(1.4)', opacity: 1, offset: .12 }, { transform: `translate(${dx * .75}px,${dy * .75}px) scale(1)`, opacity: 1, offset: .6, easing: 'ease-in' }, { transform: `translate(${dx}px,${dy + 14}px) scale(0)`, opacity: 0 }], { duration: 640 + (k % 3) * 80, delay: DUR * .4, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).finished.then(() => s.remove()).catch(() => {});
    }
    setTimeout(() => { nb.style.opacity = '1'; nb.animate([{ transform: 'scale(0) translateY(8px)', offset: 0 }, { transform: 'scale(2.3) translateY(-3px)', offset: .5, easing: 'ease-in' }, { transform: 'scale(.85)', offset: .78 }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1)' }); }, DUR - 120);
    setTimeout(() => { fl.style.animation = ''; fl.getAnimations().forEach(x => x.cancel()); delete pill.dataset.ign; }, DUR + 520);
  }
  window.__igniteStreak = igniteStreak;
  function render() {
    if (!S) return;
    if (!refs || !sceneEl.querySelector('.statics')) mountScene();
    else {
      const hk = JSON.stringify([S.home, S.equip.food, S.equip.water, S.equip.toy, S.equip.bed]);
      if (hk !== homeKey) { homeKey = hk; window.HOME.refresh(sceneEl, S.home, S.equip); window.Stage.setEquip(S.equip); }
      const pk = JSON.stringify(S.pet); if (pk !== petKey) { petKey = pk; refs.art.innerHTML = petSvg(S.pet); }
    }
    if (window.Unlock && S0) window.Unlock.check(S0);
    if (window.Twin && S0) window.Twin.sync({ scene: sceneEl, pf: $('.playframe'), st: () => S0, pi: () => pi, onPick: setPi, call });
    if (window.Poop) window.Poop.sync(sceneEl, S.poops || []);
    if (lastStage != null && S.stage.id !== lastStage) { toast(`${S.pet.name} đã lớn thành ${S.stage.name}! ${S.stage.icon}`, 'good', 5500); if (refs) { const r = refs.petBox.getBoundingClientRect(), sr = sceneEl.getBoundingClientRect(); for (let i = 0; i < 6; i++) { const d = document.createElement('span'); d.className = 'ptc'; d.textContent = ['✨', '⭐', '💗'][i % 3]; d.style.cssText = `position:absolute;left:${r.left - sr.left + r.width / 2 + (Math.random() - .5) * 90}px;top:${r.top - sr.top + r.height * .3}px;--dx:${(Math.random() - .5) * 60}px;--rot:${(Math.random() - .5) * 40}deg;animation-delay:${i * .1}s`; sceneEl.appendChild(d); setTimeout(() => d.remove(), 2400); } } }
    lastStage = S.stage.id;
    window.Stage.setMood(S.face); window.Stage.syncSleep(S.sleeping); applyPetClasses();
    sceneEl.dataset.phase = phase(); applyLights(); sceneEl.classList.toggle('sleeping', S.sleeping);
    $('#roomCode').textContent = S.code;
    if (S.you.avatar) {
      const pb = $('#btnProfile'), pk2 = [S.you.avatar, S.you.frame, S.you.level].join('|'); if (pb.dataset.k !== pk2) { pb.dataset.k = pk2; pb.innerHTML = window.AVATAR.html(S.you.avatar, S.you.frame, 40) + `<span class="lvb">${S.you.level}</span>`; }
      if (lastLevel != null && S.you.level > lastLevel) { sceneEl.parentElement.insertAdjacentHTML('beforeend', `<div class="lvup">${window.AVATAR.html(S.you.avatar, S.you.frame, 84)}<b>Lên cấp ${S.you.level}!</b></div>`); const el = sceneEl.parentElement.querySelector('.lvup:last-child'); setTimeout(() => el && el.remove(), 2500); window.PDMusic.sfx('win', 3); toast(`🌟 ${S.you.title}! Nhận ${(window.CATALOG.PROFILE.levelReward(S.you.level)).coins} xu`, 'good', 4200); }
      lastLevel = S.you.level;
    }
    $('#petHead').innerHTML = `<b id="petNameB">${esc(S.pet.name)}</b><small id="stBadge">${S.stage.icon} ${esc(S.stage.name)}</small>`;
    $('#persRow').innerHTML = `<span class="ti">${S.personality.icon}</span><span class="tl">${esc(S.personality.title)}</span>`;
    const stTip = () => toast(`${S.stage.icon} ` + (S.stage.nextName ? T(`${S.stage.name} — ${S.stage.pct}%, còn khoảng ${S.stage.daysLeft} ngày nữa thành ${S.stage.nextName}.`) : T(S.stage.name) + '.'), '', 5000), persTip = () => toast(`${S.personality.icon} ${S.personality.desc}`, '', 5000);
    { const st = S.streak || { count: 0 }, pv = (who, ok) => `<span class="sav${ok ? ' ok' : ''}">${who ? window.AVATAR.html(who.avatar, 'plain', 19) : '<i class="ghost">+</i>'}<i class="tk"></i></span>`;
      $('#streakPill').innerHTML = `<span class="sf"><span class="flk">${window.ICON.svg('flame')}</span><b>${st.count}</b></span><span class="svs">${pv(S.you, st.me)}${pv(S.partner, st.partner)}</span>`;
      $('#streakPill').classList.toggle('cold', !st.count); $('#albCount').textContent = (S.album || []).length || '';
      if (lastStreak != null && st.count > lastStreak) toast(`🔥 Hai bạn cùng chăm bé ${st.count} ngày liền rồi!`, 'good', 4200);
      if (lastStreak == null && st.atRisk) setTimeout(() => toast(`🔥 Hôm nay hai bạn chưa cùng chăm bé — giữ chuỗi ${st.count} ngày nhé!`, '', 5200), 2500);
      { const both = !!(S.partner && S.partner.online), pl = $('#streakPill'); if (lastBoth === false && both) { pl.classList.add('wait'); igniteStreak(); } else if (!pl.dataset.ign) pl.classList.toggle('wait', !both); lastBoth = both; }
      lastStreak = st.count; }
    $('#petNameB').onclick = renamePet; $('#stBadge').onclick = stTip; $('#persRow').onclick = persTip;
    placeBubble();
    $('#mateDot').className = 'ond' + (S.partner && S.partner.online ? ' on' : '');
    $('#coinChip').innerHTML = `<span class="coin"></span><b>${S.coins}</b>`;
    const claimable = S.missions.some(m => m.progress >= m.target && !m.claimed) || (S.goals || []).some(g => g.progress >= g.target && !g.claimed); $('#dotMission').hidden = !claimable;
    window.Shop.onState(S); renderMine(); renderOther(); renderLog(); renderChat();
  }
  const ago = (t) => { const s = Math.max(0, (Date.now() - t) / 1000); if (s < 45) return 'vừa xong'; if (s < 3600) return Math.round(s / 60) + ' phút trước'; if (s < 86400) return Math.round(s / 3600) + ' giờ trước'; return Math.round(s / 86400) + ' ngày trước'; };
  const ageText = () => { const ms = Date.now() - S.born, d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60; return (d ? d + ' ngày ' : '') + h + 'g ' + m + 'p'; };

  /* ----- bảng chỉ số + nút chăm bé ----- */
  const STATS = { satiety: ['🍖', 'No bụng'], water: ['💧', 'Nước uống'], hygiene: ['🫧', 'Sạch sẽ'], mood: ['😊', 'Vui vẻ'], energy: ['⚡', 'Năng lượng'], affection: ['💗', 'Được yêu'] };
  const ROLE = { tummy: { name: 'Quản gia bụng', icon: '🍖', stats: ['satiety', 'water', 'hygiene'] }, heart: { name: 'Bạn đồng hành', icon: '💗', stats: ['mood', 'energy', 'affection'] } };
  const ACTS = {
    tummy: [['feed', '🍖', 'Cho ăn'], ['treat', '🍪', 'Ném bánh quy'], ['water', '💧', 'Uống nước'], ['bath', '🛁', 'Tắm'], ['brush', '🪮', 'Chải lông'], ['clean', '🧹', 'Dọn vệ sinh'], ['feed_pate', '🐟', 'Pate', 'pate'], ['treat_bone', '🦴', 'Xương', 'snack_bone'], ['water_milk', '🥛', 'Sữa', 'milk'], ['feed_tuna', '🥫', 'Cá ngừ', 'tuna'], ['treat_cake', '🧁', 'Bánh kem', 'cake'], ['water_coco', '🥥', 'Nước dừa', 'coconut'], ['pantry', '🍱', 'Đồ ăn', '*food']],
    heart: [['play', '🎾', 'Chơi đùa'], ['cuddle', '🤗', 'Vuốt ve'], ['walk', '🌳', 'Đi dạo'], ['sleep', '🛌', 'Đi ngủ'], ['clean', '🧹', 'Dọn vệ sinh']],
  };
  const POKES = {
    tummy: ['🍖 Bé đói rồi nè!', '💧 Cho bé uống nước giúp mình', '🛁 Bé bốc mùi, tắm giúp mình nha', '🍪 Thưởng bé miếng bánh đi'],
    heart: ['🎾 Chơi với bé đi!', '🤗 Bé cần được ôm kìa', '😴 Cho bé ngủ đi, bé ngáp rồi', '🌳 Dắt bé đi dạo nhé'],
  };
  const hasFood = () => window.CATALOG.items.some(i => i.cat === 'food' && (S.inv[i.id] || 0) > 0);
  function renderMine() {
    const r = S.you.role, R = ROLE[r], bar = $('#actbar'), hud = $('#hud'), key = r + '|' + JSON.stringify([S.inv.pate, S.inv.snack_bone, S.inv.milk, S.inv.tuna, S.inv.cake, S.inv.coconut, hasFood()].map(x => x > 0));
    if (bar.dataset.key !== key) {
      bar.dataset.key = key; bar.innerHTML = '';
      ACTS[r].forEach(([id, icon, label, item]) => {
        if (item === '*food' ? !hasFood() : (item && !(S.inv[item] > 0))) return;
        const b = document.createElement('button'); b.className = 'act'; b.dataset.id = id; b.title = label; b.setAttribute('aria-label', label);
        b.innerHTML = `<em>${icon}</em>${item ? '<i class="cnt"></i>' : ''}<div class="cd"></div>`; b.onclick = () => (id === 'pantry' ? window.Shop.openPantry() : doAct(id)); bar.appendChild(b);
      });
      (window.__barExtra || []).forEach(b => bar.appendChild(b));
      const row = k => `<div class="stat" data-k="${k}" title="${STATS[k][1]}"><span>${STATS[k][0]}</span><div class="bar"><i></i></div></div>`, oth = Object.keys(STATS).filter(k => !R.stats.includes(k));
      document.body.dataset.hud = 'b';
      if (!hud.dataset.tip) { hud.dataset.tip = '1'; hud.addEventListener('click', e => { const row = e.target.closest('.stat'); if (!row || !S) return; const k = row.dataset.k, mineK = ROLE[S.you.role].stats.includes(k), who = S.partner ? S.partner.name : 'bạn ấy', TIP = { satiety: 'Bé cần ăn — cho bé ăn nhé', water: 'Bé cần uống nước — đổ đầy bát nước nhé', hygiene: 'Bé cần đi tắm — tắm và chải lông cho bé nhé', mood: 'Bé cần được chơi cùng — chơi đùa với bé nhé', energy: 'Bé cần đi ngủ — ru bé ngủ để hồi năng lượng', affection: 'Bé cần được âu yếm — vuốt ve ôm ấp bé nhé' }; let tip = hud.querySelector('.hudtip'); if (!tip) { tip = document.createElement('div'); tip.className = 'hudtip'; hud.appendChild(tip); } tip.textContent = TIP[k] + (mineK ? '' : ` · nhờ ${who} nhé`); tip.classList.add('on'); clearTimeout(tip._t); tip._t = setTimeout(() => tip.classList.remove('on'), 3000); }); }
      hud.innerHTML = `<div class="hg mine">${R.stats.map(row).join('')}</div><div class="hg oth">${oth.map(row).join('')}</div>`;
    }
    updateBars();
    $$('.act', bar).forEach(b => {
      const id = b.dataset.id; b.dataset.ready = String(performance.now() + (S.cooldowns[id] || 0));
      if (id === 'sleep') { b.querySelector('em').textContent = S.sleeping ? '☀️' : '🛌'; b.title = S.sleeping ? 'Đánh thức' : 'Đi ngủ'; }
      const it = ACTS[r].find(x => x[0] === id); if (it && it[3]) { const c = b.querySelector('.cnt'); if (c) c.textContent = S.inv[it[3]] || 0; }
    });
    tickCooldowns();
  }
  function updateBars() {
    if (!S) return; const dt = (performance.now() - recvAt) / 60000;
    $$('#hud .stat').forEach(row => { const k = row.dataset.k, v = clamp(S.stats[k] + (S.rates ? S.rates[k] : 0) * dt), bar = row.querySelector('.bar'); row.querySelector('i').style.width = v + '%'; row.title = STATS[k][1] + ': ' + Math.round(v); bar.className = 'bar ' + (v < 25 ? 'low' : v < 50 ? 'mid' : ''); });
  }
  function tickCooldowns() { const t = performance.now(); $$('#actbar .act').forEach(b => { const left = Math.max(0, +b.dataset.ready - t); b.classList.toggle('wait', left > 0); b.querySelector('.cd').textContent = left > 0 ? (left > 59000 ? Math.ceil(left / 60000) + 'p' : Math.ceil(left / 1000) + 's') : ''; }); }
  setInterval(() => { if (S) { updateBars(); tickCooldowns(); const ag = $('#ageV'); if (ag) ag.textContent = ageText(); } }, 1000);
  setInterval(() => { if (S) { sceneEl.dataset.phase = phase(); applyLights(); } }, 60000);
  async function doAct(id) { const r = await call('action', { action: id }); if (r.error) toast(r.error, 'bad'); else if (r.coins || r.xp) floatCoins(r.coins, r.xp); }
  function floatCoins(n, xp) { const d = document.createElement('div'); d.className = 'coinpop'; d.innerHTML = (n ? `+${n} <span class="coin"></span>` : '') + (xp ? ` <span class="xpp">+${xp} XP</span>` : ''); sceneEl.appendChild(d); setTimeout(() => d.remove(), 1500); }

  function renderOther() {
    const card = $('#otherCard');
    if (!S.partner) { card.innerHTML = `<h3>💌 Chưa có bạn đồng hành</h3><p class="sub" style="margin:0">Gửi mã phòng <b>${S.code}</b> hoặc bấm 🔑 để chép link. Khi bạn ấy vào, hai người sẽ cùng chăm bé!</p>`; return; }
    const pr = S.partner.role, hints = S.hints.filter(h => h.role === pr), bn = S.bondNext, pct = clamp(((S.bond - bn.from) / (bn.to - bn.from)) * 100);
    card.innerHTML = `<div class="mateinfo"><span class="chip">${S.partner.avatar ? window.AVATAR.html(S.partner.avatar, S.partner.frame, 26) : ''}<span class="dot ${S.partner.online ? 'on' : ''}"></span>${esc(S.partner.nick || S.partner.name)} <small style="margin:0">Lv.${S.partner.level || 1}</small> ${S.partner.online ? 'đang online' : 'offline · ' + ago(S.partner.lastSeen)}</span><span class="chip bond">💞 Lv.${S.bondLevel}</span><span class="chip">Tuổi <span id="ageV">${ageText()}</span></span></div><div class="growrow"><span>${S.stage.icon} <b>${esc(S.stage.name)}</b></span><div class="bar mid"><i style="width:${S.stage.pct}%"></i></div><small>${S.stage.nextName ? 'còn ~' + S.stage.daysLeft + ' ngày → ' + esc(S.stage.nextName) : 'Đã lớn hẳn'}</small></div><h3>${ROLE[pr].icon} Phần của ${esc(S.partner.name)}: ${ROLE[pr].name}<small>không thấy số</small></h3><div class="hintbox">${hints.length ? hints.map(h => '👀 ' + esc(h.text)).join('<br>') : '👀 Bé có vẻ ổn ở phần này.'}</div><div class="pokes">${POKES[pr].map((t, i) => `<button data-i="${i}">${esc(t)}</button>`).join('')}</div>`;
    $$('.pokes button', card).forEach(b => b.onclick = async () => { await call('poke', { text: POKES[pr][+b.dataset.i] }); toast('Đã nhắc ' + (S.partner.nick || S.partner.name) + ' 📣', 'good', 1800); b.disabled = true; setTimeout(() => b.disabled = false, 8000); });
  }
  function renderLog() { $('#tabLog').innerHTML = S.log.slice().reverse().map(e => `<div class="log-i ${e.system ? 'sys' : ''}"><span>${e.system ? '✨' : ROLE[e.role] ? ROLE[e.role].icon : '•'}</span><span>${esc(T(e.text))}</span><time>${ago(e.t)}</time></div>`).join('') || '<p class="sub">Chưa có gì.</p>'; }
  function renderChat() {
    const c = $('#chatList'), last = S.chat[S.chat.length - 1], mineLast = !!last && last.slot === me.slot;
    const stick = c.scrollTop + c.clientHeight >= c.scrollHeight - 80;   // đang xem tin mới nhất thì tự cuộn theo; tin mình vừa gửi luôn cuộn tới
    c.innerHTML = S.chat.map(m => `<div class="msg ${m.slot === me.slot ? 'me' : ''} ${m.poke ? 'poke' : ''}"><small>${esc(m.who)} · ${ago(m.t)}</small>${esc(m.text)}</div>`).join('');
    if (stick || mineLast) c.scrollTop = c.scrollHeight;
  }
  const TABS = ['mate', 'log', 'chat'], pager = $('#pager'); let scrollT = null;
  function setTab(t, instant) {
    tab = t; $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    const i = TABS.indexOf(t); if (pager.clientWidth) pager.scrollTo({ left: i * pager.clientWidth, behavior: instant ? 'auto' : 'smooth' });
    if (t === 'chat') { $('#unread').hidden = true; const f = $('#chatList'); setTimeout(() => { f.scrollTop = f.scrollHeight; }, 60); }
  }
  pager.addEventListener('scroll', () => { clearTimeout(scrollT); scrollT = setTimeout(() => { const i = Math.round(pager.scrollLeft / Math.max(1, pager.clientWidth)); if (TABS[i] && TABS[i] !== tab) { tab = TABS[i]; $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); if (tab === 'chat') $('#unread').hidden = true; } }, 80); });
  const sheet = $('#sheet'), setOpen = (o) => { sheet.classList.toggle('open', o); if (!o) window.KBD.close(); };
  $$('.tabs button').forEach(b => b.onclick = () => { setTab(b.dataset.tab); setOpen(true); });
  $('#grab').onclick = () => setOpen(!sheet.classList.contains('open'));
  let dragY = null; sheet.addEventListener('pointerdown', e => { if (e.target.closest('.grab, .tabs')) dragY = e.clientY; });
  document.addEventListener('pointerup', e => { if (dragY == null) return; const dy = e.clientY - dragY; dragY = null; if (dy < -28) setOpen(true); else if (dy > 28) setOpen(false); });
  $('.playframe').addEventListener('pointerdown', () => { if (sheet.classList.contains('open')) setOpen(false); });
  const chatIn = $('#chatIn'); chatIn.dataset.nokb = '1'; window.KBD.bgFn = () => (S && S.equip && S.equip.kb) || 'kb_paw'; if (!window.KBD.desk) { chatIn.readOnly = true; chatIn.setAttribute('inputmode', 'none'); }
  const sendChat = async (t) => { t = (t || '').trim(); if (!t) return; chatIn.value = ''; await call('chat', { text: t }); };
  $('#chatForm').addEventListener('submit', async e => { e.preventDefault(); await sendChat(chatIn.value); });
  const openKb = () => { chatIn.blur(); if (window.KBD.guard()) return; if (window.KBD.isOpen()) return; sheet.classList.add('open'); window.KBD.open({ host: $('#chatKb'), text: chatIn.value, bg: (S && S.equip && S.equip.kb) || 'kb_paw', placeholder: chatIn.placeholder, max: 200, onChange: v => { chatIn.value = v; }, onSend: async t => { await sendChat(t); } }); chatIn.classList.add('typing'); $('#chatDock').style.cssText = window.KBD.bgCss((S && S.equip && S.equip.kb) || 'kb_paw'); { const need = $('#chatDock').offsetHeight + $('#tabs').offsetHeight + 175; document.documentElement.style.setProperty('--kbSheetMin', need + 'px'); }   // máy ngắn: khung tự cao thêm vừa đủ để còn thấy ~2 tin
    setTimeout(() => { const l = $('#chatList'); l.scrollTop = l.scrollHeight; }, 60); };
  $('#chatList').addEventListener('click', () => { if (window.KBD.isOpen()) { window.KBD.close(); chatIn.classList.remove('typing'); } });
  if (!window.KBD.desk) chatIn.addEventListener('focus', openKb); window.openChatKb = openKb;
  $$('.tabs button').forEach(b => b.addEventListener('click', () => { if (b.dataset.tab !== 'chat') window.KBD.close(); }));   // vào tab Chat KHÔNG tự bật bàn phím: chạm ô soạn tin ở đáy mới bật
  $('.playframe').addEventListener('pointerdown', () => { if (window.KBD.isOpen()) window.KBD.close(); });
  async function renamePet() { window.KBD.open({ title: 'Đổi tên bé', text: S.pet.name, bg: window.KBD.bgFn(), max: 16, sendLabel: 'Lưu', closeOnSend: true, onSend: async (n) => { if (n && n.trim()) await call('rename', { name: n.trim() }); } }); }

  /* ----- thanh công cụ: cửa hàng · tủ đồ · nhiệm vụ · mini game · nhà ----- */
  const withState = (f) => () => { if (S) { window.Shop.init(PD, S); f(); } };
  $('#tbShop').onclick = withState(() => window.Shop.openShop()); $('#tbWear').onclick = withState(() => window.Shop.openWardrobe());
  $('#btnProfile').onclick = withState(() => window.Shop.openProfile());
  $('#tbLight').onclick = () => { lightsOn = !lightsOn; store.set('petduo.lights', lightsOn); applyLights(); try { sfx.tap && sfx.tap(); } catch (e) { /* bỏ qua */ } };
  /* kéo quá mép trang (iPhone): phần trống phía trên giữ màu kem, phía dưới tiếp màu tím của nền, không bị cắt màu */
  { const root = document.documentElement, mauve = (getComputedStyle(root).getPropertyValue('--mauve') || '').trim() || '#a79396';
    const paint = () => { const y = window.scrollY, max = Math.max(0, root.scrollHeight - window.innerHeight); root.style.backgroundColor = y <= 1 ? '#fff2dc' : mauve; };
    paint(); window.addEventListener('scroll', paint, { passive: true }); window.addEventListener('resize', paint); }
  /* chiều cao thật đang nhìn thấy của màn hình (Safari iPhone: thanh địa chỉ co/giãn) — mọi khung chơi tính theo giá trị này */
  { const fit = () => { const vv = window.visualViewport, ch = document.documentElement.clientHeight || 1e5; let pr = 1e5; try { let pe = document.getElementById('vhProbe'); if (!pe) { pe = document.createElement('div'); pe.id = 'vhProbe'; pe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100dvh;visibility:hidden;pointer-events:none'; document.body.appendChild(pe); } pr = pe.getBoundingClientRect().height || 1e5; } catch (e) { pr = 1e5; }
      let h = Math.round(Math.min(vv && vv.height ? vv.height : 1e5, window.innerHeight, ch, pr)); /* Safari iOS 26: thanh công cụ nổi đè lên đáy trang mà không co viewport → chừa chỗ để ô chat/nút ở đáy không bị che */
      try { const ua = navigator.userAgent, ios = /iP(hone|od)/.test(ua) && !navigator.standalone && !(window.matchMedia && matchMedia('(display-mode: standalone)').matches); if (ios && window.innerHeight > window.innerWidth && window.innerHeight / Math.max(screen.width, screen.height) > .88) h -= 140; } catch (e) { /* bỏ qua */ }
      document.documentElement.style.setProperty('--appH', h + 'px'); if (document.body.classList.contains('in-game')) window.scrollTo(0, 0); };   // chỉ khoá cuộn khi đang chơi; màn đăng nhập cuộn tự do
    fit(); [300, 900, 2200, 4500].forEach(t => setTimeout(fit, t)); setInterval(() => { if (!document.hidden) fit(); }, 1000); window.addEventListener('pageshow', () => { fit(); setTimeout(fit, 400); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { fit(); setTimeout(fit, 400); } }); window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 250)); if (window.visualViewport) window.visualViewport.addEventListener('resize', fit); }
  /* bố cục nút: side (cột hai bên) | combo (dải chăm bé dưới khung + nút tròn xổ vòng cung) */
  {
    const pf = $('.playframe'), fab = $('#menuFab'), bar = $('#actbar'), tools = $('.tools');
    const q = new URLSearchParams(location.search).get('layout');
    const L = ['side', 'combo'].includes(q) ? q : store.get('petduo.layout', 'combo');
    if (['side', 'combo'].includes(q)) store.set('petduo.layout', q);
    document.body.dataset.layout = L;
    if (L === 'combo') { pf.after(bar); window.__barExtra = [$('#tbLight')]; window.__barExtra.forEach(b => b.classList.add('xt')); }
    const fan = () => {
      /* một vòng cung, các nút tách nhau một chút */
      const bs = [...tools.children].filter(b => !b.hidden), n = bs.length, CH = 42 * .935, stepMax = n > 1 ? 2 * Math.asin(CH / 2 / 96) * 180 / Math.PI : 0, step = Math.min(stepMax, 90 / Math.max(1, n - 1)), R = n > 1 ? Math.max(72, CH / (2 * Math.sin(step * Math.PI / 360))) : 84;   // các nút nằm trên một đường cung, chồng lên nhau ~6,5%
      bs.forEach((b, i) => {
        const th = (n > 1 ? i * step : 45) * Math.PI / 180;
        b.style.setProperty('--dx', (-R * Math.cos(th)).toFixed(1) + 'px'); b.style.setProperty('--dy', (-R * Math.sin(th)).toFixed(1) + 'px');
        b.style.zIndex = String(i + 1); b.style.transitionDelay = (i * 0.03) + 's';
      });
    };
    const setOpen = (o) => { if (o) fan(); pf.classList.toggle('menu-open', o); fab.setAttribute('aria-expanded', String(o)); };
    fab.onclick = (e) => { e.stopPropagation(); setOpen(!pf.classList.contains('menu-open')); };
    pf.addEventListener('click', (e) => { if (pf.classList.contains('menu-open') && !e.target.closest('#menuFab')) setOpen(false); }, true);
    const dm = $('#dotMission'); if (dm) { const sync = () => { $('#fabDot').hidden = dm.hidden; }; sync(); new MutationObserver(sync).observe(dm, { attributes: true, attributeFilter: ['hidden'] }); }
  }
  $('#tbMission').onclick = withState(() => window.Shop.openMissions()); $('#tbGame').onclick = withState(() => window.Shop.openGames()); $('#tbHome').onclick = withState(() => window.Shop.openHome());

  sceneEl.addEventListener('click', e => { if (!refs) return; const r = refs.petBox.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { petSound('touch'); const d = document.createElement('span'); d.className = 'ptc'; d.textContent = '💗'; d.style.cssText = `position:absolute;left:${e.clientX - sceneEl.getBoundingClientRect().left}px;top:${e.clientY - sceneEl.getBoundingClientRect().top}px;--dx:0px;--rot:0deg`; sceneEl.appendChild(d); setTimeout(() => d.remove(), 1900); } });

  const PD = { store, show, toast, petSvg, createRoom, call, myName, get state() { return S; } };
  window.PD = PD; window.petduoMe = () => me; window.petduoState = () => S; window.Shop.init(PD, null);

  /* ----- khởi động ----- */
  const mb = $('#btnMusic'), fb = $('#btnFx'), hb = $('#homeSnd'), paintMusic = () => { const on = window.PDMusic.isOn(), fx = window.PDMusic.isFx(); if (hb) { hb.innerHTML = window.ICON.svg(on ? 'sound' : 'mute'); hb.title = on ? 'Tắt nhạc' : 'Bật nhạc'; }
    [[mb, on, 'sound', 'mute'], [fb, fx, 'sparkle', 'sparkle']].forEach(([b, v, i1, i0]) => { b.querySelector('.ti').innerHTML = window.ICON.svg(v ? i1 : i0); b.classList.toggle('on', v); b.setAttribute('aria-checked', v); b.querySelector('.ti').style.opacity = v ? 1 : .55; }); };
  const toggleMusic = () => { window.PDMusic.setOn(!window.PDMusic.isOn()); paintMusic(); };
  fb.onclick = () => { window.PDMusic.setFx(!window.PDMusic.isFx()); paintMusic(); if (window.PDMusic.isFx()) window.PDMusic.sfx('win', 1); }; mb.onclick = toggleMusic; if (hb) hb.onclick = toggleMusic; paintMusic();
  /* nhạc từ màn hình đầu: trình duyệt chỉ cho phát sau lần chạm đầu tiên, nên xếp hàng sẵn và mở ngay khi người chơi chạm/bấm */
  window.PDMusic.play('intro');
  const wake = () => { window.PDMusic.unlock(); if (window.PDMusic.state && window.PDMusic.state() === 'running') { ['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => document.removeEventListener(ev, wake, true)); } };
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, wake, true));
  window.ICON.start();
  renderHome();
  const hash = location.hash.replace('#', '').toUpperCase(), saved = sess.get();
  window.addEventListener('petduo:nokey', (e) => { if (me && me.room === e.detail && !S) { leaveGame(); show('home'); renderHome(); } });   // máy này chưa có mật khẩu phòng: về màn hình chính để nhập lại
  // mở lại link: luôn vào màn hình đăng nhập; phòng đã vào trước đó nằm trong danh sách, bấm vào là vào luôn (mật khẩu đã lưu trên máy)
  if (/^[A-Z0-9]{4,6}$/.test(hash)) { $('#joinCode').value = hash; if (nameIn.value) $('#btnJoin').click(); }
})();
