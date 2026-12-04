/* Lớp quảng cáo thưởng. Hiện chỉ có bản THỬ NGHIỆM (đếm ngược 5 giây, không phải quảng cáo thật).
   Khi làm app iOS: thay showRewarded() bằng AdMob (Capacitor) và giữ nguyên phần còn lại. */
(function (root) {
  'use strict';
  const T = (s) => (root.I18N && root.I18N.t ? root.I18N.t(s) : s);
  const Ads = {
    enabled: !!root.ADS_ENABLED, provider: 'mock', MOCK_SECONDS: 5,
    /* trả về Promise<boolean>: true = đã xem hết, false = thoát giữa chừng */
    showRewarded() {
      return new Promise((resolve) => {
        const ov = document.createElement('div'); ov.className = 'adov';
        ov.innerHTML = `<div class="adcardx"><div class="adtag">${T('Quảng cáo thử nghiệm')}</div>
          <div class="adbody"><div class="adpet"></div><b>${T('Đây là quảng cáo giả để thử tính năng')}</b><small>${T('Xem hết để nhận xu cho cả nhà')}</small></div>
          <div class="adbar"><i></i></div>
          <div class="adrow"><button class="btn mini alt" data-x>${T('Thoát')}</button><span class="adcnt"></span><button class="btn mini" data-ok hidden>${T('Nhận thưởng')}</button></div></div>`;
        document.body.appendChild(ov);
        const cnt = ov.querySelector('.adcnt'), bar = ov.querySelector('.adbar i'), ok = ov.querySelector('[data-ok]'), x = ov.querySelector('[data-x]');
        const total = Ads.MOCK_SECONDS * 1000, t0 = performance.now(); let done = false;
        const tick = () => { if (!ov.isConnected) return; const p = Math.min(1, (performance.now() - t0) / total); bar.style.width = (p * 100) + '%'; cnt.textContent = p < 1 ? Math.ceil((1 - p) * Ads.MOCK_SECONDS) + 's' : ''; if (p >= 1) { done = true; ok.hidden = false; x.hidden = true; return; } requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
        const end = (v) => { ov.remove(); resolve(v); };
        x.onclick = () => end(false); ok.onclick = () => end(done);
      });
    },
  };
  root.Ads = Ads;
})(window);
