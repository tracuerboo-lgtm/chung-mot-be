/* Bể cá tương tác: chạm vào bể cá có 3 kiểu (ngẫu nhiên): cá bơi loạn · cá nhảy khỏi bể, nước tung tóe · chạm 3 lần liền, 3 chú cá quay ra nhìn bạn */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', OL = '#4a2c2a';
  let busy = false, lastKind = '', taps = [], token = 0, cleanup = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(k => n.setAttribute(k, attrs[k])); if (parent) parent.appendChild(n); return n; };
  const tankOf = (scene) => scene.querySelector('svg.dc.ft');
  const fxLayer = (t) => { let g = t.querySelector('.ft-fx'); if (!g) g = el('g', { class: 'ft-fx' }, t); return g; };
  const anim = (n, kf, o) => { try { return n.animate(kf, Object.assign({ fill: 'forwards' }, o)); } catch (e) { return null; } };
  const done = (ms, fn) => { const my = token; setTimeout(() => { if (my === token) fn(); }, ms); };
  const reset = () => { token++; if (cleanup) { try { cleanup(); } catch (e) { /* bỏ qua */ } cleanup = null; } busy = false; };
  const fishes = (t) => [...t.querySelectorAll('.ft-s')].map(s => ({ s, outer: s.parentNode }));

  /* 1. cá bơi tung tăng loạn xạ */
  function scatter(t) {
    reset(); busy = true; const run = [], bubs = [];
    fishes(t).forEach(({ s, outer }, i) => {
      const ty = outer.getAttribute('transform') || '', pts = [], N = 9; let px = 0;
      for (let k = 0; k < N; k++) { const x = rnd(-30, 30), y = rnd(-16, 20); pts.push({ x, y, f: x >= px ? 1 : -1 }); px = x; }
      const kf = pts.map((p, k) => ({ transform: `translate(${p.x}px, ${p.y}px) scaleX(${p.f})`, offset: k / (N - 1), easing: 'ease-in-out' }));
      run.push(anim(s, kf, { duration: 2000 + i * 120, easing: 'linear' }));
    });
    const g = fxLayer(t);
    for (let i = 0; i < 9; i++) {
      const c = el('circle', { cx: rnd(18, 92), cy: rnd(52, 70), r: rnd(1.2, 2.6), fill: '#fff', 'fill-opacity': '.4', stroke: '#fff', 'stroke-opacity': '.9', 'stroke-width': '.9' }, g);
      anim(c, [{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${rnd(-4, 4)}px,-${rnd(30, 48)}px) scale(1.15)`, opacity: 0 }], { duration: rnd(900, 1500), delay: rnd(0, 700) });
      bubs.push(c); done(2400, () => c.remove());
    }
    cleanup = () => { run.forEach(a => a && a.cancel()); bubs.forEach(c => c.remove()); };
    anim(t.querySelector('.ft-wave'), [{ opacity: .35 }, { opacity: .7 }, { opacity: .35 }], { duration: 700, iterations: 3, fill: 'none' });
    done(2300, () => { run.forEach(a => a && a.cancel()); busy = false; });
  }

  /* 2. một chú cá nhảy vọt khỏi bể, nước văng tung tóe */
  function jump(t) {
    reset(); busy = true;
    const src = fishes(t)[0]; if (!src) { busy = false; return; }
    const g = fxLayer(t), clone = src.outer.cloneNode(true);
    clone.removeAttribute('transform'); clone.style.transformOrigin = '0 0'; clone.querySelector('.ft-s').setAttribute('class', '');
    g.appendChild(clone); src.outer.style.visibility = 'hidden';
    cleanup = () => { clone.remove(); src.outer.style.visibility = ''; g.querySelectorAll('circle,ellipse').forEach(n => n.remove()); };
    const P = [[36, 40, -70], [46, 12, -62], [57, -26, -8], [70, -12, 40], [78, 14, 72], [82, 40, 84]];
    anim(clone, P.map(([x, y, r], i) => ({ transform: `translate(${x}px,${y}px) rotate(${r}deg)`, offset: [0, .22, .5, .72, .86, 1][i] })), { duration: 1500, easing: 'ease-in-out' });
    const drops = (cx, cy, n, dir) => { for (let i = 0; i < n; i++) {
      const c = el('circle', { cx: 0, cy: 0, r: rnd(1.1, 2.6), fill: '#bfeaff', stroke: '#fff', 'stroke-width': '.8' }, g), vx = rnd(-16, 16) + dir * 6, vy = -rnd(14, 30);
      anim(c, [{ transform: `translate(${cx}px,${cy}px)`, opacity: 1 }, { transform: `translate(${cx + vx * .5}px,${cy + vy}px)`, opacity: 1, offset: .45 }, { transform: `translate(${cx + vx}px,${cy + 26 + rnd(0, 10)}px)`, opacity: 0 }], { duration: rnd(650, 1000), easing: 'ease-in' });
      done(1500, () => c.remove()); } };
    const ring = (cx, cy) => { const r = el('ellipse', { cx, cy, rx: 3, ry: 1.2, fill: 'none', stroke: '#fff', 'stroke-width': '1.6', opacity: 0 }, g); anim(r, [{ opacity: .9, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(3.2)' }], { duration: 700 }); done(900, () => r.remove()); };
    done(330, () => { drops(47, 12, 9, -1); ring(47, 14); });
    done(1170, () => { drops(78, 14, 11, 1); ring(78, 16); });
    done(1600, () => { clone.remove(); src.outer.style.visibility = ''; busy = false; });
  }

  /* 3. chạm 3 lần liền: 3 chú cá quay mặt ra nhìn người chơi rồi bơi lại như cũ */
  function look(t) {
    reset(); busy = true; const g = fxLayer(t), svg = t, pt = svg.createSVGPoint(), made = [];
    const cols = [['#f28c3c', '#e5702a'], ['#ffd24d', '#f0b020'], ['#7fb8ff', '#4f8de0']];
    fishes(t).forEach(({ s, outer }, i) => {
      const r = s.getBoundingClientRect(), m = svg.getScreenCTM(); if (!m) return;
      pt.x = r.left + r.width / 2; pt.y = r.top + r.height / 2; const q = pt.matrixTransform(m.inverse()), p = { x: Math.min(86, Math.max(24, q.x)), y: Math.min(60, Math.max(30, q.y)) };
      const sc = parseFloat(((outer.getAttribute('transform') || '').match(/scale\(([\d.]+)\)/) || [0, 1])[1]) || 1, [c1, c2] = cols[i % 3];
      const f = el('g', {}, g); f.style.transformOrigin = '0 0';
      f.innerHTML = `<path d="M-4 -7 Q0 -14 4 -7Z" fill="${c2}" stroke="${OL}" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<ellipse cx="-10" cy="1" rx="3.4" ry="2.2" fill="${c2}" stroke="${OL}" stroke-width="1.8"/><ellipse cx="10" cy="1" rx="3.4" ry="2.2" fill="${c2}" stroke="${OL}" stroke-width="1.8"/>` +
        `<circle cx="0" cy="0" r="9.4" fill="${c1}" stroke="${OL}" stroke-width="2.6"/><circle cx="0" cy="0" r="9.4" fill="url(#dcOv)"/>` +
        `<circle cx="-3.6" cy="-2" r="3.3" fill="#fff" stroke="${OL}" stroke-width="1.4"/><circle cx="3.6" cy="-2" r="3.3" fill="#fff" stroke="${OL}" stroke-width="1.4"/>` +
        `<circle class="pl" cx="-3.6" cy="-1.9" r="1.7" fill="${OL}"/><circle class="pr" cx="3.6" cy="-1.9" r="1.7" fill="${OL}"/>` +
        `<ellipse cx="0" cy="4.6" rx="2" ry="1.5" fill="#f4607e" stroke="${OL}" stroke-width="1.2"/>`;
      outer.style.visibility = 'hidden'; made.push({ f, outer });
      anim(f, [{ transform: `translate(${p.x}px,${p.y}px) scale(0)`, opacity: 0 }, { transform: `translate(${p.x}px,${p.y}px) scale(${sc * 1.5})`, opacity: 1, offset: .2 }, { transform: `translate(${p.x}px,${p.y}px) scale(${sc * 1.3}) rotate(-6deg)`, offset: .45 }, { transform: `translate(${p.x}px,${p.y}px) scale(${sc * 1.3}) rotate(6deg)`, offset: .7 }, { transform: `translate(${p.x}px,${p.y}px) scale(${sc * 1.3}) rotate(0deg)`, opacity: 1, offset: .88 }, { transform: `translate(${p.x}px,${p.y}px) scale(${sc * .1})`, opacity: 0 }], { duration: 2100 });
    });
    cleanup = () => { made.forEach(({ f, outer }) => { f.remove(); outer.style.visibility = ''; }); };
    done(2150, () => { made.forEach(({ f, outer }) => { f.remove(); outer.style.visibility = ''; }); busy = false; });
  }

  function onTap(scene) {
    const t = tankOf(scene); if (!t) return;
    const now = performance.now(); taps = taps.filter(x => now - x < 2800); taps.push(now);
    if (taps.length >= 3) { taps = []; lastKind = 'look'; look(t); return; }
    if (busy) return;
    const k = Math.random() < .5 ? 'scatter' : 'jump'; const kind = k === lastKind ? (k === 'jump' ? 'scatter' : 'jump') : k; lastKind = kind;
    kind === 'jump' ? jump(t) : scatter(t);
  }

  function bind() {
    const scene = document.getElementById('scene'); if (!scene || scene._ft) return; scene._ft = true;
    let sx = 0, sy = 0, st = 0;
    const inTank = (e) => { const t = tankOf(scene); if (!t) return false; const r = t.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    scene.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = performance.now(); }, true);
    scene.addEventListener('pointerup', e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) < 10 && performance.now() - st < 500 && inTank(e)) onTap(scene); }, true);
  }
  root.FishTank = { bind };
  if (document.readyState !== 'loading') bind(); else document.addEventListener('DOMContentLoaded', bind);
})(window);
