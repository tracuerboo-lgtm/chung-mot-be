/* Cầm đồ chơi và ném cho bé: giữ món đồ chơi trên sàn → kéo đi → thả (vận tốc theo ngón tay) → món đồ bay, nảy, lăn; bé chạy tới nhặt. Cần câu lông vũ thì vẫy, bé chạy theo. */
(function (root) {
  'use strict';
  const H = root.HOME;
  let busy = false;
  const css = `.scene .prop.toy{pointer-events:auto;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none}.scene .prop.toy::before{content:"";position:absolute;inset:-16px}.scene.tt-away .prop.toy{visibility:hidden}.tt-fly{position:absolute;z-index:30;pointer-events:none;will-change:transform;left:0;top:0}.tt-fly .dc{width:100%;display:block;filter:none}.tt-gs{position:absolute;z-index:2;left:0;top:0;pointer-events:none;border-radius:50%;background:radial-gradient(ellipse,rgba(58,31,58,.6),rgba(58,31,58,.24) 55%,transparent 74%);will-change:transform,opacity}.tt-hint{position:absolute;z-index:31;left:50%;transform:translateX(-50%);padding:4px 10px;border:2.5px solid #4a2c2a;border-radius:12px;background:#fffaf0;color:#4a2c2a;font:800 12px 'Baloo 2',system-ui,sans-serif;pointer-events:none;white-space:nowrap}`;
  function ensureCss() { if (document.getElementById('ttCss')) return; const s = document.createElement('style'); s.id = 'ttCss'; s.textContent = css; document.head.append(s); }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const raf = () => new Promise(r => requestAnimationFrame(r));
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  function heart(scene, x, y) { const d = document.createElement('span'); d.className = 'ptc'; d.textContent = '💗'; d.style.cssText = `position:absolute;left:${x}px;top:${y}px;--dx:${(Math.random() - .5) * 40}px;--rot:0deg`; scene.appendChild(d); setTimeout(() => d.remove(), 1900); }

  async function grab(e, prop) {
    if (busy || e.button > 0) return; const scene = prop.closest('.scene'); if (!scene || !root.Stage) return;
    const eq = (root.petduoState && root.petduoState() && root.petduoState().equip) || {}, toyId = eq.toy || 'toy_ball'; if (!H.TOY[toyId]) return;
    busy = true; e.preventDefault(); e.stopPropagation();
    const S = scene.getBoundingClientRect(), pr = prop.getBoundingClientRect(), w = pr.width, wand = toyId === 'toy_wand';
    const fly = document.createElement('div'); fly.className = 'tt-fly'; fly.style.width = w + 'px'; fly.innerHTML = H.toySvg(toyId); fly.querySelectorAll('ellipse').forEach(el => { if ((el.getAttribute('fill') || '').toLowerCase() === '#3a1f3a') el.remove(); });   // bóng dẹt vẽ sẵn trong hình đồ chơi: bỏ khi đang cầm/bay
    scene.appendChild(fly);
    scene.classList.add('tt-away');
    let x = pr.left - S.left + w / 2, y = pr.top - S.top + pr.height / 2; const home = { x, y };
    // bóng chỉ nằm trên mặt sàn: ở đúng chỗ bên dưới món đồ, nhỏ và nhạt dần khi món đồ bay cao
    const fy0 = root.Stage.floorY && root.Stage.floorY(), gy = (fy0 == null ? S.height * .8 : fy0);
    const gs = document.createElement('i'); gs.className = 'tt-gs'; gs.style.width = (w * .95) + 'px'; gs.style.height = (w * .24) + 'px'; scene.appendChild(gs);
    let held = true;
    const place = (rot) => {
      fly.style.transform = `translate(${x - w / 2}px, ${y - w / 2}px) rotate(${rot || 0}deg)`;
      const h = Math.max(0, gy - w * .38 - y), k = 1 / (1 + h / (S.height * .35));
      gs.style.transform = `translate(${x - w * .475}px, ${gy - w * .14}px) scale(${(.55 + .45 * k).toFixed(3)})`; gs.style.opacity = held ? '0' : (Math.max(0, 1 - h / (w * .9)) * (.5 + .5 * k)).toFixed(3);   // cầm trên tay: không có bóng; chỉ hiện khi sát mặt đất
    };
    let rot = 0; place(0);
    const pts = []; let lastFetch = 0;
    const pid = e.pointerId, off = { x: e.clientX - S.left - x, y: e.clientY - S.top - y };
    const move = (ev) => {
      if (ev.pointerId !== pid) return; const s = scene.getBoundingClientRect();
      x = clamp(ev.clientX - s.left - off.x, w * .3, s.width - w * .3); y = clamp(ev.clientY - s.top - off.y, w * .3, s.height - w * .4);
      pts.push([performance.now(), x, y]); while (pts.length > 2 && pts[pts.length - 1][0] - pts[0][0] > 90) pts.shift();
      rot = clamp((x - home.x) * .12, -30, 30); place(rot);
      if (wand && performance.now() - lastFetch > 650) { lastFetch = performance.now(); root.Stage.fetchToy(x / s.width * 100, { slow: true, noJump: false }); }
      ev.preventDefault();
    };
    const done = await new Promise((resolve) => {
      const up = (ev) => { if (ev.pointerId !== pid) return; document.removeEventListener('pointermove', move, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); resolve(ev); };
      document.addEventListener('pointermove', move, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
    });
    held = false; const s = scene.getBoundingClientRect(), W = s.width, Hh = s.height;
    if (wand) { fly.remove(); gs.remove(); scene.classList.remove('tt-away'); busy = false; return; }
    // vận tốc thả (px/giây) từ ~90ms cuối
    let vx = 0, vy = 0; if (pts.length > 1) { const a = pts[0], b = pts[pts.length - 1], dt = Math.max(16, b[0] - a[0]); vx = (b[1] - a[1]) / dt * 1000; vy = (b[2] - a[2]) / dt * 1000; }
    const sp = Math.hypot(vx, vy), cap = W * 3.4; if (sp > cap) { vx *= cap / sp; vy *= cap / sp; }
    const fy = root.Stage.floorY && root.Stage.floorY(), floorY = (fy == null ? Hh * .8 : fy) - w * .38, g = Hh * 2.6, wallL = w * .5, wallR = W - w * .5;
    let t0 = performance.now(), last = t0, bounces = 0, fetched = false, spin = vx * .25, resting = false;
    while (!resting) {
      await raf(); const now = performance.now(), dt = Math.min(.034, (now - last) / 1000); last = now;
      vy += g * dt; x += vx * dt; y += vy * dt; rot += spin * dt;
      if (x < wallL) { x = wallL; vx = -vx * .6; } if (x > wallR) { x = wallR; vx = -vx * .6; }
      if (y > floorY) {
        y = floorY; if (Math.abs(vy) > Hh * .35) { vy = -vy * .52; vx *= .78; spin *= .7; bounces++; } else { vy = 0; vx *= .9; spin *= .9; if (Math.abs(vx) < W * .03) resting = true; }
        if (!fetched) { fetched = true; root.Stage.fetchToy(clamp(x / W * 100, 10, 90)); }
      }
      if (now - t0 > 5200) resting = true; place(rot);
    }
    // bé chạy tới chỗ món đồ nằm (nếu chưa đi) rồi "nhặt": món đồ biến mất rồi hiện lại chỗ cũ
    const ok = await root.Stage.fetchToy(clamp(x / W * 100, 10, 90));
    await wait(ok ? 120 : 600);
    heart(scene, x, y - w); fly.style.transition = 'opacity .35s, transform .35s'; fly.style.opacity = '0'; gs.style.transition = 'opacity .35s'; gs.style.opacity = '0'; await wait(380);
    fly.remove(); gs.remove(); scene.classList.remove('tt-away'); busy = false;
  }
  function init() { ensureCss(); document.addEventListener('pointerdown', (e) => { const p = e.target && e.target.closest && e.target.closest('.scene .prop.toy'); if (p) grab(e, p); }, true); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  root.ToyThrow = { grab };
})(typeof window !== 'undefined' ? window : globalThis);
