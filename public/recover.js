/* Quên mật khẩu phòng: trả lời đúng các câu hỏi bí mật về bé & bạn đồng hành thì hiện lại mật khẩu.
   Cài câu hỏi trong menu game (🔑) hoặc ngay lúc được nhắc sau khi tạo phòng. Dữ liệu xử lý ở demo/online-shim.js (petduoRecInfo / petduoRecover / route setrec). */
(function (root) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (s) => (root.I18N && root.I18N.tr) ? root.I18N.tr(s) : s;
  const ONLINE = () => document.documentElement.dataset.online === '1';
  const QS = ['Bé thích ăn món gì nhất?', 'Đồ chơi bé hay nghịch nhất là gì?', 'Bé hay nằm ngủ ở chỗ nào?', 'Biệt danh bạn hay gọi bé là gì?', 'Bạn đồng hành hay gọi bạn bằng biệt danh gì?', 'Hai bạn nhận nuôi bé vào ngày nào? (ngày/tháng)', 'Lông bé có màu gì?', 'Món ăn bạn đồng hành thích nhất là gì?', 'Hai bạn quen nhau ở đâu?', 'Điều đáng yêu nhất bé từng làm là gì?'];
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
.rcv .add{border:0;background:none;color:#e0702a;font:inherit;font-weight:800;padding:6px 0}
.forgot{float:right;border:0;background:none;color:#e0702a;font:inherit;font-weight:800;font-size:13px;text-decoration:underline;padding:0 2px;margin-top:1px}`;
    document.head.append(s);
  }
  function overlay(inner) {
    css(); close(); const o = document.createElement('div'); o.className = 'rcv'; o.id = 'rcv'; o.innerHTML = '<div class="rc">' + inner + '</div>'; document.body.append(o);
    o.addEventListener('pointerdown', (e) => { if (e.target === o) close(); }); return o;
  }
  function close() { const o = $('#rcv'); if (o) o.remove(); if (root.KBD && root.KBD.close) root.KBD.close(); }
  const opts = (sel) => QS.map((q, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(T(q))}</option>`).join('');

  /* ---------- Quên mật khẩu (màn hình đăng nhập) ---------- */
  function openForgot() {
    const recent = store.get('petduo.recent', []).slice(0, 4), pre = ($('#joinCode') && $('#joinCode').value) || (recent[0] && recent[0].room) || '';
    const o = overlay(`<h3>🔑 ${esc(T('Quên mật khẩu phòng?'))}</h3><p>${esc(T('Nhập mã phòng, rồi trả lời đúng hết các câu hỏi về bé và bạn đồng hành mà bạn đã cài. Đúng hết thì mật khẩu sẽ hiện lên.'))}</p>
      <div class="f"><input class="code-in" id="rcCode" maxlength="5" placeholder="${esc(T('MÃ PHÒNG'))}" autocapitalize="characters" autocomplete="off" value="${esc(pre)}"></div>
      ${recent.length ? `<div class="chips">${recent.map(r => `<button type="button" data-c="${esc(r.room)}">${esc(r.petName || '')} · ${esc(r.room)}</button>`).join('')}</div>` : ''}
      <div id="rcBody"></div><div class="err" id="rcErr"></div>
      <div class="acts"><button class="btn alt" id="rcX">${esc(T('Đóng'))}</button><button class="btn" id="rcNext">${esc(T('Tiếp'))}</button></div>`);
    const err = (t) => { $('#rcErr', o).textContent = t ? T(t) : ''; };
    let qs = null, fails = 0, lockUntil = 0;
    $('#rcX', o).onclick = close;
    o.querySelectorAll('.chips button').forEach(b => b.onclick = () => { $('#rcCode', o).value = b.dataset.c; });
    $('#rcNext', o).onclick = async () => {
      const btn = $('#rcNext', o);
      if (!qs) {   // bước 1: lấy câu hỏi của phòng
        const code = $('#rcCode', o).value.trim().toUpperCase(); if (code.length < 4) return err('Nhập mã phòng trước nhé.');
        btn.disabled = true; err(''); const r = await root.petduoRecInfo(code); btn.disabled = false;
        if (r.error) return err(r.error);
        if (r.none) { $('#rcBody', o).innerHTML = `<p>${esc(T('Phòng này chưa cài câu hỏi bí mật nên em chưa thể tìm lại mật khẩu. Hãy nhờ bạn đồng hành mở game → menu → “Mật khẩu & khôi phục” để xem mật khẩu nhé.'))}</p>`; btn.hidden = true; return; }
        qs = r.q; $('#rcCode', o).readOnly = true; o.querySelectorAll('.chips').forEach(c => c.remove());
        $('#rcBody', o).innerHTML = qs.map((q, i) => `<div class="qrow"><div class="qt">${i + 1}. ${esc(T(QS[q] || ''))}</div><input data-a="${i}" maxlength="40" autocomplete="off" placeholder="${esc(T('Câu trả lời của bạn'))}"></div>`).join('');
        btn.textContent = T('Xác nhận'); return;
      }
      if (Date.now() < lockUntil) return err('Thử lại sau ít giây nhé.');
      const ans = [...o.querySelectorAll('[data-a]')].map(i => i.value);
      if (ans.some(a => !a.trim())) return err('Trả lời hết các câu hỏi nhé.');
      btn.disabled = true; err(''); const pw = await root.petduoRecover($('#rcCode', o).value, ans); btn.disabled = false;
      if (!pw) { fails++; if (fails >= 3) { lockUntil = Date.now() + 8000; return err('Chưa đúng hết rồi. Chờ 8 giây rồi thử lại nhé.'); } return err('Chưa đúng hết rồi, thử lại nhé.'); }
      $('#rcBody', o).innerHTML = `<div class="ok"><b>✅ ${esc(T('Đúng rồi! Mật khẩu phòng là:'))}</b><div class="f"><input id="rcPw" type="password" data-nokb="1" readonly value="${esc(pw)}"></div></div>`;
      if (root.addPwEye) root.addPwEye($('#rcPw', o));
      btn.textContent = T('Dùng mật khẩu này'); btn.onclick = () => { const f = $('#myPass'); if (f) { f.value = pw; f.dispatchEvent(new Event('input', { bubbles: true })); } const j = $('#jnPass'); if (j) j.value = pw; close(); };
      $('#rcX', o).textContent = T('Đóng'); err('');
    };
  }

  /* ---------- Cài câu hỏi bí mật (trong game) ---------- */
  function openSetup(opt) {
    const me = root.petduoMe && root.petduoMe(); if (!me) return;
    const pw = (root.petduoPw && root.petduoPw(me.room)) || '';
    const rows = (n) => Array.from({ length: n }, (_, i) => `<div class="qrow"><select data-q>${opts(i)}</select><input data-a maxlength="40" autocomplete="off" placeholder="${esc(T('Câu trả lời của bạn'))}"></div>`).join('');
    const o = overlay(`<h3>🔑 ${esc(T('Mật khẩu & khôi phục'))}</h3>
      ${pw ? `<p>${esc(T('Mật khẩu phòng đang lưu trên máy này:'))}</p><div class="f"><input id="rcPw" type="password" data-nokb="1" readonly value="${esc(pw)}"></div>` : ''}
      <p>${esc(T('Chọn từ 3 đến 5 câu hỏi và trả lời. Sau này nếu quên mật khẩu, trả lời đúng hết là xem lại được. Hãy chọn câu trả lời mà chỉ hai bạn biết!'))}</p>
      <div id="rcRows">${rows(3)}</div><button class="add" id="rcAdd" type="button">＋ ${esc(T('Thêm câu hỏi'))}</button><div class="err" id="rcErr"></div>
      <div class="acts"><button class="btn alt" id="rcX">${esc(opt && opt.later ? T('Để sau') : T('Đóng'))}</button><button class="btn" id="rcSave">${esc(T('Lưu'))}</button></div>`);
    if (pw && root.addPwEye) root.addPwEye($('#rcPw', o));
    const err = (t) => { $('#rcErr', o).textContent = t ? T(t) : ''; };
    const sync = () => { const sel = [...o.querySelectorAll('[data-q]')]; const used = sel.map(s => s.value); sel.forEach(s => [...s.options].forEach(op => { op.disabled = op.value !== s.value && used.includes(op.value); })); };
    o.addEventListener('change', (e) => { if (e.target.matches('[data-q]')) sync(); }); sync();
    $('#rcAdd', o).onclick = () => { const n = o.querySelectorAll('[data-q]').length; if (n >= 5) return; const free = QS.findIndex((_, i) => ![...o.querySelectorAll('[data-q]')].some(s => +s.value === i)); const d = document.createElement('div'); d.innerHTML = rows(1).replace('selected', ''); const row = d.firstChild; row.querySelector('select').value = String(free); $('#rcRows', o).append(row); sync(); if (n + 1 >= 5) $('#rcAdd', o).hidden = true; };
    $('#rcX', o).onclick = () => { if (opt && opt.later) opt.later(); close(); };
    $('#rcSave', o).onclick = async () => {
      const qs = [...o.querySelectorAll('[data-q]')].map(s => +s.value), an = [...o.querySelectorAll('[data-a]')].map(i => i.value.trim());
      if (an.some(a => !a)) return err('Trả lời hết các câu hỏi nhé.');
      const b = $('#rcSave', o); b.disabled = true; err('');
      let r; try { r = await (await fetch('/api/setrec', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room: me.room, token: me.token, qs, answers: an }) })).json(); } catch (e) { r = { error: 'Chưa lưu được, thử lại nhé.' }; }
      b.disabled = false; if (r.error) return err(r.error);
      store.set('petduo.rec.done.' + me.room, 1); if (root.PD && root.PD.toast) root.PD.toast('Đã lưu câu hỏi khôi phục mật khẩu 🔑', 'good'); close();
    };
  }

  /* ---------- nhắc cài câu hỏi sau khi vào phòng (tối đa 3 lần, cách nhau 1 ngày) ---------- */
  async function afterEnter(m) {
    if (!ONLINE() || !m || !root.petduoRecInfo) return; const row = $('#btnRec'); if (row) row.hidden = false;
    const k = 'petduo.rec.nag.' + m.room, st = store.get(k, { n: 0, t: 0 });
    if (store.get('petduo.rec.done.' + m.room, 0) || st.n >= 3 || Date.now() - st.t < 864e5) return;
    const r = await root.petduoRecInfo(m.room); if (!r || r.error) return; if (!r.none) { store.set('petduo.rec.done.' + m.room, 1); return; }
    if ($('#rcv') || document.body.classList.contains('modal-open')) return;
    openSetup({ later: () => store.set(k, { n: st.n + 1, t: Date.now() }) });
    store.set(k, { n: st.n + 1, t: Date.now() });
  }

  function init() {
    if (!ONLINE()) return;
    document.querySelectorAll('.pwrow > span:not(.pwwrap)').forEach(sp => { if (sp.querySelector('.forgot')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'forgot'; b.textContent = 'Quên mật khẩu?'; ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation())); b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openForgot(); }); sp.append(b); });
    const row = $('#btnRec'); if (row) row.onclick = () => { openSetup(); const t = $('#tPanel'); if (t) t.hidden = true; };
  }
  css(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  root.Recover = { openForgot, openSetup, afterEnter, QS };
})(typeof window !== 'undefined' ? window : globalThis);
