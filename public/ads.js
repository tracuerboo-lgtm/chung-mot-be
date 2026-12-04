/* Lớp quảng cáo thưởng. Hiện chỉ có bản THỬ NGHIỆM: phát ngẫu nhiên một trong các video trailer của game
   (window.ADS_VIDEOS); không có video thì đếm ngược 5 giây. Khi làm app iOS: thay showRewarded() bằng AdMob (Capacitor). */
(function (root) {
  'use strict';
  const T = (s) => (root.I18N && root.I18N.t ? root.I18N.t(s) : s);
  let lastPick = -1;
  const Ads = {
    enabled: !!root.ADS_ENABLED, provider: 'mock', MOCK_SECONDS: 5,
    /* trả về Promise<boolean>: true = đã xem hết, false = thoát giữa chừng */
    showRewarded() {
      return new Promise((resolve) => {
        const vids = root.ADS_VIDEOS || []; let pick = -1;
        if (vids.length) { do { pick = (Math.random() * vids.length) | 0; } while (pick === lastPick && vids.length > 1); lastPick = pick; }
        const ov = document.createElement('div'); ov.className = 'adov';
        ov.innerHTML = `<div class="adcardx"><div class="adtag">${T('Quảng cáo thử nghiệm')}</div>
          <div class="adbody">${pick >= 0 ? `<video class="advid" playsinline webkit-playsinline preload="auto" src="${vids[pick]}"></video>` : `<div class="adpet"></div><b>${T('Đây là quảng cáo giả để thử tính năng')}</b><small>${T('Xem hết để nhận xu cho cả nhà')}</small>`}</div>
          <div class="adbar"><i></i></div>
          <div class="adrow"><button class="btn mini alt" data-x>${T('Thoát')}</button><span class="adcnt"></span><button class="btn mini" data-ok hidden>${T('Nhận thưởng')}</button></div></div>`;
        document.body.appendChild(ov);
        const cnt = ov.querySelector('.adcnt'), bar = ov.querySelector('.adbar i'), ok = ov.querySelector('[data-ok]'), x = ov.querySelector('[data-x]'), body = ov.querySelector('.adbody');
        let done = false; const finish = () => { done = true; ok.hidden = false; x.hidden = true; cnt.textContent = ''; bar.style.width = '100%'; };
        const mock = () => {   // không có/ lỗi video: đếm ngược giả
          body.innerHTML = `<div class="adpet"></div><b>${T('Đây là quảng cáo giả để thử tính năng')}</b><small>${T('Xem hết để nhận xu cho cả nhà')}</small>`;
          const total = Ads.MOCK_SECONDS * 1000, t0 = performance.now();
          const tick = () => { if (!ov.isConnected) return; const p = Math.min(1, (performance.now() - t0) / total); bar.style.width = (p * 100) + '%'; cnt.textContent = p < 1 ? Math.ceil((1 - p) * Ads.MOCK_SECONDS) + 's' : ''; if (p >= 1) { finish(); return; } requestAnimationFrame(tick); };
          requestAnimationFrame(tick);
        };
        const v = ov.querySelector('video');
        if (v) {
          v.addEventListener('timeupdate', () => { if (!v.duration) return; bar.style.width = (v.currentTime / v.duration * 100) + '%'; cnt.textContent = Math.max(0, Math.ceil(v.duration - v.currentTime)) + 's'; });
          v.addEventListener('ended', finish); v.addEventListener('error', () => { if (!done) mock(); });
          v.addEventListener('click', () => { v.muted = !v.muted; });   // chạm vào video để bật/tắt tiếng
          const p = v.play(); if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => mock()); });   // iPhone chặn tự phát có tiếng → phát im lặng
        } else mock();
        const end = (val) => { if (v) { try { v.pause(); } catch (e) { } } ov.remove(); resolve(val); };
        x.onclick = () => end(false); ok.onclick = () => end(done);
      });
    },
  };
  root.Ads = Ads;
})(window);
