/* Bể cá tương tác: chạm vào bể cá: một chú cá nhảy khỏi bể, nước tung tóe */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', OL = '#4a2c2a';
  let busy = false, lastKind = '', token = 0, cleanup = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(k => n.setAttribute(k, attrs[k])); if (parent) parent.appendChild(n); return n; };
  const tankOf = (scene) => scene.querySelector('svg.dc.ft');
  const fxLayer = (t) => { let g = t.querySelector('.ft-fx'); if (!g) g = el('g', { class: 'ft-fx' }, t); return g; };
  const anim = (n, kf, o) => { try { return n.animate(kf, Object.assign({ fill: 'forwards' }, o)); } catch (e) { return null; } };
  const done = (ms, fn) => { const my = token; setTimeout(() => { if (my === token) fn(); }, ms); };
  const reset = () => { token++; if (cleanup) { try { cleanup(); } catch (e) { /* bỏ qua */ } cleanup = null; } busy = false; };
  const fishes = (t) => [...t.querySelectorAll('.ft-s')].map(s => ({ s, outer: s.parentNode }));

  /* 2. một chú cá nhảy vọt khỏi bể, nước văng tung tóe */
  // Tư thế hiện tại của một chú cá, đo bằng toạ độ màn hình (đúng trên mọi trình duyệt, kể cả khi đang animation CSS):
  // tâm thân cá (theo toạ độ của bể), hướng bơi (±1, hoặc giá trị giữa khi đang quay đầu) và kích thước cố định của cá.
  const poseOf = (t, o) => {
    const ctm = t.getScreenCTM(); if (!ctm) return null;
    const r = o.s.getBoundingClientRect(); if (!r.width && !r.height) return null;
    const c = new DOMPoint(r.left + r.width / 2, r.top + r.height / 2).matrixTransform(ctm.inverse());
    let sx = 1; try { const m = new DOMMatrix(getComputedStyle(o.s).transform); if (isFinite(m.a) && Math.abs(m.a) > .001) sx = Math.max(-1, Math.min(1, m.a)); else sx = (m.a < 0 ? -1 : 1) * .001; } catch (e) { /* mặc định hướng phải */ }
    const mm = /scale\(\s*([\d.]+)/.exec(o.outer.getAttribute('transform') || ''), sc = mm ? +mm[1] : 1, bb = o.s.getBBox();
    return { x: c.x, y: c.y, sx, sg: sx < 0 ? -1 : 1, sc, bx: bb.x + bb.width / 2, by: bb.y + bb.height / 2 };
  };
  function jump(t, tap) {
    reset(); busy = true;
    const list = fishes(t).map(o => Object.assign(o, { m: poseOf(t, o) })).filter(o => o.m); if (!list.length) { busy = false; return; }
    // chọn chú cá gần chỗ bấm nhất (không có toạ độ bấm thì chọn ngẫu nhiên)
    let src = list[Math.floor(Math.random() * list.length)];
    if (tap) { const ctm = t.getScreenCTM(); if (ctm) { const pt = new DOMPoint(tap.x, tap.y).matrixTransform(ctm.inverse()); src = list.reduce((best, o) => (Math.hypot(o.m.x - pt.x, o.m.y - pt.y) < Math.hypot(best.m.x - pt.x, best.m.y - pt.y) ? o : best), list[0]); } }
    const m = src.m, sg = m.sg, g = fxLayer(t), clone = src.outer.cloneNode(true);
    clone.removeAttribute('transform'); clone.style.transformOrigin = '0 0'; clone.querySelector('.ft-s').setAttribute('class', '');
    g.appendChild(clone); src.outer.style.visibility = 'hidden'; src.s.style.animationPlayState = 'paused';   // cá thật đứng yên chờ, nhảy xong bơi tiếp từ đúng chỗ cũ
    const back = () => { clone.remove(); src.outer.style.visibility = ''; src.s.style.animationPlayState = ''; };
    cleanup = () => { back(); g.querySelectorAll('circle,ellipse').forEach(n => n.remove()); };
    const surf = 12 - m.y, apex = Math.max(-82, -26 - m.y);                 // dy so với chỗ cá đang bơi
    // [dx, dy, độ nghiêng, độ lật ngang (±1), tốc độ tới mốc kế]: lên nhanh dần, chậm lại ở đỉnh, rơi nhanh dần, lao xuống nước rồi êm lại
    const K = [[0, 0, 0, m.sx, 'ease-in'], [5, surf - 4, -62, sg, 'ease-out'], [14, apex, -5, sg, 'ease-in'], [8, surf - 4, 56, sg, 'ease-out'], [3, surf + 8, 76, sg, 'ease-in-out'], [0, 0, 0, m.sx, 'linear']];
    // quay quanh tâm thân cá; kích thước luôn là đúng kích thước cá trong bể (m.sc), không đổi suốt cú nhảy
    anim(clone, K.map(([dx, dy, r, fx, easing], i) => ({ transform: `translate(${m.x + dx}px, ${m.y + dy}px) rotate(${r * sg}deg) scale(${fx * m.sc}, ${m.sc}) translate(${-m.bx}px, ${-m.by}px)`, offset: [0, .2, .5, .72, .86, 1][i], easing })), { duration: 1500 });
    const drops = (cx, cy, n, dir) => { for (let i = 0; i < n; i++) {
      const c = el('circle', { cx: 0, cy: 0, r: rnd(1.1, 2.6), fill: '#bfeaff', stroke: '#fff', 'stroke-width': '.8' }, g), vx = rnd(-16, 16) + dir * 6, vy = -rnd(14, 30);
      anim(c, [{ transform: `translate(${cx}px,${cy}px)`, opacity: 1 }, { transform: `translate(${cx + vx * .5}px,${cy + vy}px)`, opacity: 1, offset: .45 }, { transform: `translate(${cx + vx}px,${cy + 26 + rnd(0, 10)}px)`, opacity: 0 }], { duration: rnd(650, 1000), easing: 'ease-in' });
      done(1500, () => c.remove()); } };
    const ring = (cx, cy) => { const r = el('ellipse', { cx, cy, rx: 3, ry: 1.2, fill: 'none', stroke: '#fff', 'stroke-width': '1.6', opacity: 0 }, g); anim(r, [{ opacity: .9, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(3.2)' }], { duration: 700 }); done(900, () => r.remove()); };
    done(300, () => { drops(m.x + 3, 12, 9, -1); ring(m.x + 3, 14); });
    done(1150, () => { drops(m.x + 5, 14, 11, 1); ring(m.x + 5, 16); });
    done(1520, () => { back(); busy = false; });
  }

  function onTap(scene, e) {
    const t = tankOf(scene); if (!t) return;
    if (busy) return;
    jump(t, e && { x: e.clientX, y: e.clientY });
  }

  function bind() {
    const scene = document.getElementById('scene'); if (!scene || scene._ft) return; scene._ft = true;
    let sx = 0, sy = 0, st = 0;
    const inTank = (e) => { const t = tankOf(scene); if (!t) return false; const r = t.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    scene.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = performance.now(); }, true);
    scene.addEventListener('pointerup', e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) < 10 && performance.now() - st < 500 && inTank(e)) onTap(scene, e); }, true);
  }
  /* bé ra xem bể cá thì có chú cá nhảy lên chào */
  function poke() { const sc = document.getElementById('scene'); const t = sc && tankOf(sc); if (t && !busy) jump(t); return !!t; }
  root.FishTank = { bind, poke };
  if (document.readyState !== 'loading') bind(); else document.addEventListener('DOMContentLoaded', bind);
})(window);
