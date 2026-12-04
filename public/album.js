/* Album kỷ niệm chung: ảnh "polaroid" dựng lại từ dữ liệu lúc chụp (bé, đồ đang mặc, biểu cảm, giai đoạn). */
(function (root) {
  'use strict';
  const FLOOR = { wood: '#e9b86b', tile: '#e6dcc8', carpet: '#d9a9b8', grass: '#9bd08a' };
  const dt = (t) => { const d = new Date(t + 7 * 3600e3); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; };
  function shutter() {
    const f = document.createElement('div'); f.className = 'shutter'; f.innerHTML = '<i class="sh-t"></i><i class="sh-b"></i><i class="sh-l"></i>'; document.body.appendChild(f);
    try { window.PDMusic && window.PDMusic.sfx && window.PDMusic.sfx('win', 1); } catch (e) {}
    setTimeout(() => f.remove(), 700);
  }
  function open(S, H) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="modal-card"><header><h2>Album kỷ niệm</h2><button class="icon-btn" id="alClose" aria-label="Đóng">✕</button></header><div class="modal-body albbody"><button class="btn" id="alSnap">📸 Chụp ảnh khoảnh khắc này</button><div class="albgrid" id="alGrid"></div></div></div>';
    document.body.appendChild(m);
    const close = () => m.remove(), grid = m.querySelector('#alGrid'); let armed = null;
    m.querySelector('#alClose').onclick = close; m.addEventListener('click', e => { if (e.target === m) close(); });
    const draw = () => {
      const list = (root.PD && root.PD.state ? root.PD.state.album : S.album) || [];
      if (!list.length) { grid.innerHTML = '<p class="hint">Chưa có ảnh nào. Bấm "Chụp ảnh" để chụp bé cùng bộ đồ và biểu cảm hôm nay. Bé lớn lên hay giữ chuỗi ngày dài, game cũng tự lưu ảnh.</p>'; return; }
      grid.innerHTML = [...list].reverse().map(e => `<figure class="pola" data-id="${e.id}">${e.home && root.HOME && root.HOME.sceneThumb ? `<div class="pic scn">${root.HOME.sceneThumb(e.home, e.eq, e.phase)}${H.petSvg(e.pet, { anim: false })}</div>` : `<div class="pic" style="background:linear-gradient(180deg,${e.wall || '#cdeaf0'} 0 66%,${FLOOR[e.floor] || '#e9b86b'} 66%)">${H.petSvg(e.pet, { anim: false })}</div>`}<figcaption><b>${H.esc(e.cap || e.stage + ' ' + e.icon)}</b><small>${dt(e.t)}${e.who ? ' · ' + H.esc(e.who) : ''}</small></figcaption><button class="pdel" title="Xóa ảnh">🗑</button></figure>`).join('');
      grid.querySelectorAll('.pola').forEach(f => { const e = list.find(x => x.id === f.dataset.id), sv = f.querySelector('svg.pet'); if (sv && e) sv.classList.add('ex-' + (e.face || 'normal')); });
    };
    grid.addEventListener('click', async ev => {
      const b = ev.target.closest('.pdel'); if (!b) return; const f = b.closest('.pola');
      if (armed !== f.dataset.id) { armed = f.dataset.id; grid.querySelectorAll('.pdel').forEach(x => x.classList.remove('arm')); b.classList.add('arm'); b.textContent = 'Xóa?'; return; }
      await H.call('album', { act: 'del', id: f.dataset.id }); armed = null; setTimeout(draw, 250);
    });
    m.querySelector('#alSnap').onclick = async () => { const b = m.querySelector('#alSnap'); if (b.disabled) return; b.disabled = true; shutter(); const r = await H.call('album', { act: 'add', cap: '', phase: H.phase ? H.phase() : 'day' }); b.disabled = false; if (r.error) H.toast(r.error, 'bad'); else { H.toast('Đã chụp ảnh vào album 📸', 'good'); setTimeout(draw, 300); } };
    draw();
    // làm mới khi dữ liệu phòng đổi (bạn kia cũng chụp)
    const iv = setInterval(() => { if (!document.body.contains(m)) clearInterval(iv); else draw(); }, 4000);
  }
  root.Album = { open };
})(window);
