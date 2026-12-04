/* Quên mật khẩu phòng: trả lời đúng các câu hỏi bí mật về bé & bạn đồng hành thì hiện lại mật khẩu.
   Cài câu hỏi trong menu game (🔑) hoặc ngay lúc được nhắc sau khi tạo phòng. Dữ liệu xử lý ở demo/online-shim.js (petduoRecInfo / petduoRecover / route setrec). */
(function (root) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (s) => (root.I18N && root.I18N.tr) ? root.I18N.tr(s) : s;
  const ONLINE = () => document.documentElement.dataset.online === '1';
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } } };

  function css() {
    if ($('#rcvCss')) return; const s = document.createElement('style'); s.id = 'rcvCss';
    s.textContent = `.rcv{position:fixed;inset:0;z-index:70;background:rgba(40,20,20,.55);display:flex;align-items:flex-end;justify-content:center;padding:0 0 env(safe-area-inset-bottom,0)}
.rcv .rc{width:min(100%,520px);max-height:92%;overflow:auto;background:linear-gradient(180deg,#fffaf0,#fbe9cf);border:3px solid #4a2c2a;border-bottom:0;border-radius:24px 24px 0 0;padding:16px 16px 20px;box-shadow:0 -8px 30px rgba(0,0,0,.25)}
.rcv h3{margin:0 0 6px;font-size:20px;color:#4a2c2a}.rcv p{margin:6px 0 10px;font-size:14px;line-height:1.4;color:#7a5a4a}
.rcv .qrow{margin:10px 0}.rcv .qrow select,.rcv .qrow input,.rcv .f input{width:100%;box-sizing:border-box;height:46px;border:3px solid #4a2c2a;border-radius:16px;background:#fff;padding:0 14px;font:inherit;font-weight:700;color:#4a2c2a}
.rcv .qrow select{margin-bottom:6px;font-size:14px}.rcv .qrow .qt{font-weight:800;font-size:14px;color:#4a2c2a;margin-bottom:6px}
.rcv .acts{display:flex;gap:10px;margin-top:14px}.rcv .acts .btn{flex:1}.rcv .err{color:#d0453f;font-weight:800;font-size:14px;min-height:18px;margin-top:6px}
.rcv .ok{background:#e8f8e4;border:3px solid #4a2c2a;border-radius:16px;padding:12px;margin-top:10px}.rcv .ok b{display:block;margin-bottom:6px;color:#2e7a3a}
.rcv .chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.rcv .chips button{border:3px solid #4a2c2a;border-radius:14px;background:#fff;padding:6px 12px;font:inherit;font-weight:800;color:#4a2c2a}
.rcv .chips button.on{background:#ffd27a}.rcv .add{border:0;background:none;color:#e0702a;font:inherit;font-weight:800;padding:6px 0}
.forgot{float:right;border:0;background:none;color:#e0702a;font:inherit;font-weight:800;font-size:13px;text-decoration:underline;padding:0 2px;margin-top:1px}`;
    document.head.append(s);
  }
  function overlay(inner) {
    css(); close(); const o = document.createElement('div'); o.className = 'rcv'; o.id = 'rcv'; o.innerHTML = '<div class="rc">' + inner + '</div>'; document.body.append(o);
    o.addEventListener('pointerdown', (e) => { if (e.target === o) close(); }); return o;
  }
  function close() { const o = $('#rcv'); if (o) o.remove(); if (root.KBD && root.KBD.close) root.KBD.close(); }

  /* ---------- Quên mật khẩu (màn hình đăng nhập): 3 câu hỏi chung, không cần cài trước ---------- */
  function openForgot() {
    const recent = store.get('petduo.recent', []).slice(0, 4), pre = ($('#joinCode') && $('#joinCode').value) || (recent[0] && recent[0].room) || '';
    const myN = (($('#myName') && $('#myName').value) || store.get('petduo.name', '') || '').trim();
    const o = overlay(`<h3>🔑 ${esc(T('Quên mật khẩu phòng?'))}</h3><p>${esc(T('Nhập mã phòng và tên của bạn, rồi trả lời 3 câu hỏi về bé. Đúng hết thì mật khẩu sẽ hiện lên.'))}</p>
      <div class="f"><input class="code-in" id="rcCode" maxlength="5" placeholder="${esc(T('MÃ PHÒNG'))}" autocapitalize="characters" autocomplete="off" value="${esc(pre)}"></div>
      <div class="qrow"><input id="rcMe" maxlength="16" autocomplete="off" placeholder="${esc(T('Tên của bạn trong phòng'))}" value="${esc(myN)}"></div>
      ${recent.length ? `<div class="chips">${recent.map(r => `<button type="button" data-c="${esc(r.room)}" data-n="${esc(r.me || '')}">${esc(r.room)} · ${esc(r.me || '')}</button>`).join('')}</div>` : ''}
      <div id="rcBody"></div><div class="err" id="rcErr"></div>
      <div class="acts"><button class="btn alt" id="rcX">${esc(T('Đóng'))}</button><button class="btn" id="rcNext">${esc(T('Tiếp'))}</button></div>`);
    const err = (t) => { $('#rcErr', o).textContent = t ? T(t) : ''; };
    let step = 0, role = '';
    $('#rcX', o).onclick = close;
    o.querySelectorAll('.chips button').forEach(b => b.onclick = () => { $('#rcCode', o).value = b.dataset.c; if (b.dataset.n) $('#rcMe', o).value = b.dataset.n; });
    $('#rcNext', o).onclick = async () => {
      const btn = $('#rcNext', o), code = $('#rcCode', o).value.trim().toUpperCase(), me = $('#rcMe', o).value.trim();
      if (!step) {
        if (code.length < 4) return err('Nhập mã phòng trước nhé.'); if (!me) return err('Nhập tên của bạn trong phòng nhé.');
        btn.disabled = true; err(''); const r = await root.petduoRecInfo(code, me); btn.disabled = false;
        if (r.error) return err(r.error);
        if (r.none) return err('Chưa tìm thấy dữ liệu khôi phục cho tên này. Hãy nhờ bạn đồng hành xem mật khẩu trong game (menu → 🔑), hoặc vào phòng bằng máy cũ một lần.');
        step = 1; $('#rcCode', o).readOnly = true; $('#rcMe', o).readOnly = true; o.querySelectorAll('.chips').forEach(c => c.remove());
        $('#rcBody', o).innerHTML = `<div class="qrow"><div class="qt">1. ${esc(T('Bé tên là gì?'))}</div><input data-a="0" maxlength="20" autocomplete="off" placeholder="${esc(T('Câu trả lời của bạn'))}"></div>
          <div class="qrow"><div class="qt">2. ${esc(T('Bạn chăm phần nào?'))}</div><div class="chips" id="rcRole"><button type="button" data-r="tummy">🍖 ${esc(T('Quản gia bụng'))}</button><button type="button" data-r="heart">💗 ${esc(T('Bạn đồng hành'))}</button></div></div>
          <div class="qrow"><div class="qt">3. ${esc(T('Bạn đồng hành tên là gì?'))}</div><input data-a="2" maxlength="20" autocomplete="off" placeholder="${esc(T('Câu trả lời của bạn'))}"></div>`;
        $('#rcRole', o).querySelectorAll('button').forEach(b => b.onclick = () => { role = b.dataset.r; $('#rcRole', o).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
        btn.textContent = T('Xác nhận'); return;
      }
      const a0 = $('[data-a="0"]', o).value.trim(), a2 = $('[data-a="2"]', o).value.trim();
      if (!a0 || !a2 || !role) return err('Trả lời hết các câu hỏi nhé.');
      btn.disabled = true; err(''); const pw = await root.petduoRecover(code, me, [a0, role, a2]); btn.disabled = false;
      if (!pw) return err('Chưa đúng hết rồi, thử lại nhé.');
      $('#rcBody', o).innerHTML = `<div class="ok"><b>✅ ${esc(T('Đúng rồi! Mật khẩu phòng là:'))}</b><div class="f"><input id="rcPw" type="password" data-nokb="1" readonly value="${esc(pw)}"></div></div>`;
      if (root.addPwEye) root.addPwEye($('#rcPw', o));
      btn.textContent = T('Dùng mật khẩu này'); btn.onclick = () => { const f = $('#myPass'); if (f) { f.value = pw; f.dispatchEvent(new Event('input', { bubbles: true })); } const j = $('#jnPass'); if (j) j.value = pw; const jc = $('#joinCode'); if (jc) jc.value = code; close(); };
      err('');
    };
  }

  /* ---------- Xem mật khẩu trong game (menu 🔑) ---------- */
  function openView() {
    const me = root.petduoMe && root.petduoMe(); if (!me) return;
    const pw = (root.petduoPw && root.petduoPw(me.room)) || '';
    const o = overlay(`<h3>🔑 ${esc(T('Mật khẩu phòng'))}</h3>${pw ? `<p>${esc(T('Mật khẩu phòng đang lưu trên máy này:'))}</p><div class="f"><input id="rcPw" type="password" data-nokb="1" readonly value="${esc(pw)}"></div>` : `<p>${esc(T('Máy này chưa lưu mật khẩu phòng.'))}</p>`}
      <p>${esc(T('Quên mật khẩu? Ở màn hình đăng nhập, bấm “Quên mật khẩu?” rồi trả lời 3 câu: tên bé, phần bạn chăm và tên bạn đồng hành.'))}</p><div class="acts"><button class="btn" id="rcX">${esc(T('Đóng'))}</button></div>`);
    if (pw && root.addPwEye) root.addPwEye($('#rcPw', o)); $('#rcX', o).onclick = close;
  }

  /* ---------- Tự lưu dữ liệu khôi phục khi cả hai bạn đã vào phòng ---------- */
  let seedTimer = null;
  async function afterEnter(m) {
    if (!ONLINE() || !m) return; const row = $('#btnRec'); if (row) row.hidden = false;
    clearInterval(seedTimer); let tries = 0;
    const seed = async () => {
      const S = root.petduoState && root.petduoState(), me = root.petduoMe && root.petduoMe(); if (!S || !me || me.room !== m.room) { if (++tries > 60) clearInterval(seedTimer); return; }
      if (!S.partner || !S.partner.name || !S.pet || !S.pet.name) return;
      const key = [S.pet.name, S.partner.name, S.you.role].join('|'), k = 'petduo.rec.seed.' + m.room + '.' + S.you.name;
      if (store.get(k, '') === key) { clearInterval(seedTimer); return; }
      let r; try { r = await (await fetch('/api/autorec', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room: me.room, token: me.token }) })).json(); } catch (e) { return; }
      if (r && r.ok && !r.skip) { store.set(k, key); }
    };
    seedTimer = setInterval(seed, 5000); setTimeout(seed, 3000);
  }

  function init() {
    if (!ONLINE()) return;
    document.querySelectorAll('.pwrow > span:not(.pwwrap)').forEach(sp => { if (sp.querySelector('.forgot')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'forgot'; b.textContent = 'Quên mật khẩu?'; ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation())); b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openForgot(); }); sp.append(b); });
    const row = $('#btnRec'); if (row) row.onclick = () => { openView(); const t = $('#tPanel'); if (t) t.hidden = true; };
  }
  css(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  root.Recover = { openForgot, openView, afterEnter };
})(typeof window !== 'undefined' ? window : globalThis);
