/* Hiệu ứng mở khóa tính năng: nền tối nhẹ, thẻ nảy lên giữa màn hình, hướng dẫn nhanh, chữ "Chơi tiếp" ở dưới. */
(function (root) {
  'use strict';
  const T = (s) => (root.I18N && root.I18N.tr) ? root.I18N.tr(s) : s;
  const FEATS = {
    mg5: { lv: 5, icon: '🎮', name: 'Mini game', tip: 'Chơi mini game cùng bé để kiếm thêm xu và kinh nghiệm. Vào mục Mini game để thử nhé!' },
    mg8: { lv: 8, icon: '🃏', name: 'Lật hình ghép đôi', tip: 'Lật các thẻ để tìm cặp hình giống nhau. Ghép nhanh và ít lần sai sẽ được nhiều xu hơn.' },
    mg10c: { lv: 10, icon: '🐭', name: 'Bắt chuột nghịch ngợm', tip: 'Chạm vào chú chuột khi nó thò đầu ra để bắt. Đừng để chuột chạy mất nhé!', only: 'cat' },
    mg10d: { lv: 10, icon: '🐿️', name: 'Bắt sóc nghịch ngợm', tip: 'Chạm vào chú sóc khi nó thò ra để bắt. Đừng để sóc chạy mất nhé!', only: 'dog' },
    mg12: { lv: 12, icon: '👩‍🍳', name: 'Đầu bếp siêu cấp', tip: 'Nấu món theo yêu cầu của khách thật nhanh để nhận thưởng lớn.' },
    twin: { icon: '🐾', name: 'Đón bé thứ hai', tip: 'Làm một nhiệm vụ nhỏ để đón thêm một bé về nhà. Bấm nút chọn bé ở góc trái phía dưới để bắt đầu.' },
  };
  const CSS = `.unl{position:fixed;inset:0;z-index:9990;display:grid;place-items:center;background:rgba(40,22,20,.28);animation:unlbg .35s ease-out backwards;font-family:var(--font-b,inherit)}
.unl.out{animation:unlbgo .25s ease-in both}.unl.out .unc{animation:uncout .25s ease-in both}
.unc{position:relative;width:min(300px,82vw);background:linear-gradient(135deg,rgba(255,255,255,.52),rgba(255,255,255,.2) 55%,rgba(255,236,200,.28));-webkit-backdrop-filter:blur(18px) saturate(1.7) brightness(1.08);backdrop-filter:blur(18px) saturate(1.7) brightness(1.08);border:1.5px solid rgba(255,255,255,.8);border-radius:26px;box-shadow:0 0 0 1px rgba(74,44,42,.35),0 18px 44px rgba(0,0,0,.35),inset 0 1.5px 0 rgba(255,255,255,.9),inset 0 -1px 0 rgba(255,255,255,.35),inset 0 0 24px rgba(255,255,255,.18);text-shadow:0 1px 0 rgba(255,255,255,.55);padding:26px 20px 14px;text-align:center;color:#4a2c2a;animation:uncin .55s cubic-bezier(.2,1.4,.4,1) backwards}
.unc .ur{font-weight:800;font-size:12px;letter-spacing:.04em;color:#b23d6c;margin-bottom:6px}
.unc .ui{width:84px;height:84px;margin:-68px auto 10px;border-radius:50%;background:linear-gradient(180deg,#ffe08a,#ffc94a);border:3px solid #4a2c2a;box-shadow:0 4px 0 #4a2c2a;display:grid;place-items:center;font-size:44px;animation:uniw 1.6s ease-in-out .5s infinite}
.unc .ui .tsv{display:block;width:54px;height:54px}.unc .ui .tsv svg{width:100%;height:100%;display:block}.unc h3{margin:0 0 8px;font-family:var(--font-h,inherit);font-size:22px;line-height:1.15}
.unc p{margin:0 0 16px;font-size:14px;line-height:1.4;opacity:.92;font-weight:700}
.unc .us{font-size:12px;font-weight:800;opacity:.85;padding:6px 0 2px;animation:unlbl 1.6s ease-in-out infinite}
.unl .spk{position:absolute;left:50%;top:50%;font-size:18px;pointer-events:none;animation:unspk .9s ease-out both}
@keyframes unlbg{from{opacity:0}to{opacity:1}}@keyframes unlbgo{to{opacity:0}}
@keyframes uncin{from{opacity:0;transform:scale(.35) translateY(30px)}to{opacity:1;transform:none}}@keyframes uncout{to{opacity:0;transform:scale(.9) translateY(10px)}}
@keyframes uniw{50%{transform:rotate(-6deg) scale(1.06)}}@keyframes unlbl{50%{opacity:.25}}
@keyframes unspk{from{opacity:1;transform:translate(-50%,-50%) scale(.4)}to{opacity:0;transform:translate(calc(-50% + var(--sx)),calc(-50% + var(--sy))) scale(1.2) rotate(120deg)}}`;
  const TOYTIP = 'Bạn vừa nhận được một món đồ chơi sưu tầm hiếm. Chọn nó ở phần đồ chơi để bé chơi nhé!';
  function feat(id) {
    if (typeof id === 'string' && id.startsWith('toy:')) {
      const t = id.slice(4), C = root.CATALOG, H = root.HOME, it = C && C.BY_ID && C.BY_ID[t];
      return { head: 'Đồ chơi hiếm mới!', icon: (H && H.toySvg) ? `<span class="tsv">${H.toySvg(t)}</span>` : '🧸', name: it ? it.name : 'Đồ chơi hiếm', tip: TOYTIP };
    }
    return Object.assign({ head: 'Mở khóa tính năng mới!' }, FEATS[id]);
  }
  let queue = [], showing = false;
  function pump() {
    if (showing || !queue.length) return; showing = true; const f = feat(queue.shift());
    if (!document.getElementById('unlcss')) { const s = document.createElement('style'); s.id = 'unlcss'; s.textContent = CSS; document.head.append(s); }
    const o = document.createElement('div'); o.className = 'unl';
    o.innerHTML = `<div class="unc"><div class="ui">${f.icon}</div><div class="ur">${T(f.head)}</div><h3>${T(f.name)}</h3><p>${T(f.tip)}</p><div class="us">${T('Chơi tiếp')}</div></div>`;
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
    if (seen === null) { st.set(key, lv > 1 ? now : []); const C0 = root.CATALOG; st.set('petduo.unlt.' + S.code, C0 && S.inv ? C0.items.filter(i => i.drop && S.inv[i.id]).map(i => 'toy:' + i.id) : []); return; }
    if (seen.includes('mg15') && !seen.includes('mg12')) seen.push('mg12');   // mini game cuối đã chuyển từ cấp 15 xuống 12
    const fresh = now.filter(id => !seen.includes(id));
    const C = root.CATALOG, owned = C && S.inv ? C.items.filter(i => i.drop && S.inv[i.id]).map(i => 'toy:' + i.id) : [], tk = 'petduo.unlt.' + S.code, tseen = st.get(tk, null);
    if (tseen === null) st.set(tk, owned); else { const nt = owned.filter(id => !tseen.includes(id)); if (nt.length) { st.set(tk, tseen.concat(nt)); fresh.push(...nt); } }
    if (!fresh.length) return;
    st.set(key, seen.concat(fresh.filter(id => !id.startsWith('toy:')))); show(fresh);
  }
  /* chỉ bản thử (Anthropic): nút xem thử các hiệu ứng mở khóa trong menu */
  function demoBtn() {
    if (!root.ADS_ENABLED) return; const tp = document.getElementById('tPanel'); if (!tp || document.getElementById('btnUnlDemo')) return;
    const b = document.createElement('button'); b.className = 'trow'; b.id = 'btnUnlDemo'; b.innerHTML = '<span class="ti">🎬</span><span class="tl">Xem thử hiệu ứng mở khóa</span>';
    b.onclick = () => { tp.hidden = true; const m = document.getElementById('btnMenu'); if (m) m.setAttribute('aria-expanded', false); show(['mg5', 'mg8', 'mg10c', 'mg10d', 'mg12', 'twin', 'toy:toy_fish', 'toy:toy_star', 'toy:toy_bell']); };
    tp.append(b);
  }
  if (typeof document !== 'undefined') { document.addEventListener('DOMContentLoaded', demoBtn); setTimeout(demoBtn, 800); }
  root.Unlock = { check, show };
})(window);
