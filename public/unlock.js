/* Hiệu ứng mở khóa tính năng: nền tối nhẹ, thẻ nảy lên giữa màn hình, hướng dẫn nhanh, chữ "Chơi tiếp" ở dưới. */
(function (root) {
  'use strict';
  const T = (s) => (root.I18N && root.I18N.tr) ? root.I18N.tr(s) : s;
  const FEATS = {
    mg5: { lv: 5, icon: '🎮', name: 'Mini game', tip: 'Chơi mini game cùng bé để kiếm thêm xu và kinh nghiệm. Vào mục Mini game để thử nhé!' },
    mg8: { lv: 8, icon: '🃏', name: 'Lật hình ghép đôi', tip: 'Lật các thẻ để tìm cặp hình giống nhau. Ghép nhanh và ít lần sai sẽ được nhiều xu hơn.' },
    mg10c: { lv: 10, icon: '🐭', name: 'Bắt chuột nghịch ngợm', tip: 'Chạm vào chú chuột khi nó thò đầu ra để bắt. Đừng để chuột chạy mất nhé!', only: 'cat' },
    mg10d: { lv: 10, icon: '🐿️', name: 'Bắt sóc nghịch ngợm', tip: 'Chạm vào chú sóc khi nó thò ra để bắt. Đừng để sóc chạy mất nhé!', only: 'dog' },
    mg15: { lv: 15, icon: '👩‍🍳', name: 'Đầu bếp siêu cấp', tip: 'Nấu món theo yêu cầu của khách thật nhanh để nhận thưởng lớn.' },
    twin: { icon: '🐾', name: 'Đón bé thứ hai', tip: 'Làm một nhiệm vụ nhỏ để đón thêm một bé về nhà. Bấm nút chọn bé ở góc trái phía dưới để bắt đầu.' },
  };
  const CSS = `.unl{position:fixed;inset:0;z-index:9990;display:grid;place-items:center;background:rgba(40,22,20,.55);animation:unlbg .35s ease-out both;font-family:var(--font-b,inherit)}
.unl.out{animation:unlbgo .25s ease-in both}.unl.out .unc{animation:uncout .25s ease-in both}
.unc{position:relative;width:min(300px,82vw);background:#fffaf0;border:3px solid #4a2c2a;border-radius:26px;box-shadow:0 6px 0 #4a2c2a,0 18px 40px rgba(0,0,0,.35);padding:26px 20px 14px;text-align:center;color:#4a2c2a;animation:uncin .55s cubic-bezier(.2,1.4,.4,1) both}
.unc .ur{font-weight:800;font-size:12px;letter-spacing:.04em;color:#c0507a;margin-bottom:6px}
.unc .ui{width:84px;height:84px;margin:-68px auto 10px;border-radius:50%;background:linear-gradient(180deg,#ffe08a,#ffc94a);border:3px solid #4a2c2a;box-shadow:0 4px 0 #4a2c2a;display:grid;place-items:center;font-size:44px;animation:uniw 1.6s ease-in-out .5s infinite}
.unc h3{margin:0 0 8px;font-family:var(--font-h,inherit);font-size:22px;line-height:1.15}
.unc p{margin:0 0 16px;font-size:14px;line-height:1.4;opacity:.85}
.unc .us{font-size:12px;font-weight:800;opacity:.55;padding:6px 0 2px;animation:unlbl 1.6s ease-in-out infinite}
.unl .spk{position:absolute;left:50%;top:50%;font-size:18px;pointer-events:none;animation:unspk .9s ease-out both}
@keyframes unlbg{from{opacity:0}to{opacity:1}}@keyframes unlbgo{to{opacity:0}}
@keyframes uncin{from{opacity:0;transform:scale(.35) translateY(30px)}to{opacity:1;transform:none}}@keyframes uncout{to{opacity:0;transform:scale(.9) translateY(10px)}}
@keyframes uniw{50%{transform:rotate(-6deg) scale(1.06)}}@keyframes unlbl{50%{opacity:.25}}
@keyframes unspk{from{opacity:1;transform:translate(-50%,-50%) scale(.4)}to{opacity:0;transform:translate(calc(-50% + var(--sx)),calc(-50% + var(--sy))) scale(1.2) rotate(120deg)}}`;
  let queue = [], showing = false;
  function pump() {
    if (showing || !queue.length) return; showing = true; const f = FEATS[queue.shift()];
    if (!document.getElementById('unlcss')) { const s = document.createElement('style'); s.id = 'unlcss'; s.textContent = CSS; document.head.append(s); }
    const o = document.createElement('div'); o.className = 'unl';
    o.innerHTML = `<div class="unc"><div class="ui">${f.icon}</div><div class="ur">${T('Mở khóa tính năng mới!')}</div><h3>${T(f.name)}</h3><p>${T(f.tip)}</p><div class="us">${T('Chơi tiếp')}</div></div>`;
    for (let i = 0; i < 12; i++) { const k = document.createElement('i'), a = i / 12 * Math.PI * 2, r = 110 + Math.random() * 60; k.className = 'spk'; k.textContent = ['✨', '⭐', '💛'][i % 3]; k.style.cssText = `--sx:${Math.cos(a) * r}px;--sy:${Math.sin(a) * r}px;animation-delay:${.15 + Math.random() * .2}s`; o.append(k); }
    document.body.append(o); try { root.PDMusic && root.PDMusic.sfx && root.PDMusic.sfx('win', 1); } catch (e) {}
    let done = false; const end = () => { if (done) return; done = true; o.classList.add('out'); setTimeout(() => { o.remove(); showing = false; pump(); }, 260); };
    setTimeout(() => o.addEventListener('pointerdown', end), 500);
  }
  const show = (ids) => { queue.push(...[].concat(ids)); pump(); };
  /* gọi mỗi lần có trạng thái mới: hiện các tính năng vừa đạt cấp; phòng cũ chỉ đánh dấu đã thấy, không hiện dồn */
  function check(S) {
    if (!S || !S.code) return; const st = root.PD && root.PD.store; if (!st) return;
    const lv = S.maxLevel || 1, key = 'petduo.unl.' + S.code, seen = st.get(key, null), form = (root.PETS && root.PETS.BREED_BY_ID[S.pet && S.pet.breed] || {}).form;
    const now = Object.keys(FEATS).filter(id => FEATS[id].lv && lv >= FEATS[id].lv && (!FEATS[id].only || FEATS[id].only === form));
    if (seen === null) { st.set(key, lv > 1 ? now : []); if (lv > 1) return; return; }
    const fresh = now.filter(id => !seen.includes(id)); if (!fresh.length) return;
    st.set(key, seen.concat(fresh)); show(fresh);
  }
  root.Unlock = { check, show };
})(window);
