/* Phân của bé trên sàn nhà: hiện khi bé đi bậy, và hoạt ảnh dọn (hốt đi) + xịt chai khử mùi ~1 giây.
   Chỉ vẽ lại theo danh sách S.poops, nên cả hai người chơi cùng thấy. */
(function (root) {
  'use strict';
  const POOP = '<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#4a2c2a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M8 40 C4 40 4 30 12 29 C10 22 18 19 22 21 C21 14 28 9 31 10 C30 14 34 16 33 21 C40 21 41 28 38 30 C45 30 45 40 40 40Z" fill="#9a6a45"/><path d="M13 29 C17 31 25 31 29 28 M17 21 C21 24 28 24 31 21" fill="none" stroke="#6b4429" stroke-width="2"/></g><ellipse cx="19" cy="34" rx="2.2" ry="2.8" fill="#4a2c2a"/><ellipse cx="29" cy="34" rx="2.2" ry="2.8" fill="#4a2c2a"/><circle cx="19.8" cy="33" r=".8" fill="#fff"/><circle cx="29.8" cy="33" r=".8" fill="#fff"/><path d="M21.5 37.5 Q24 39.5 26.5 37.5" fill="none" stroke="#4a2c2a" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const SCOOP = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M6 24 L42 24 L58 14 L60 18 L46 32 L10 34Z" fill="#7bb8e8" stroke="#4a2c2a" stroke-width="2.6" stroke-linejoin="round"/><path d="M44 8 L62 4" stroke="#4a2c2a" stroke-width="3.4" stroke-linecap="round"/></svg>';
  const STAR = (c, o) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 l3 7.6 7.6 3.4 -7.6 3.4 -3 7.6 -3 -7.6 -7.6 -3.4 7.6 -3.4z" fill="${c}" stroke="${o || '#4a2c2a'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const BOTTLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#4a2c2a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M17 6H32Q35 6 35 9V16H17Z" fill="#ff8fa3"/><path d="M17 9L8 10V14L17 14Z" fill="#ff8fa3"/><rect x="21" y="15" width="8" height="8" rx="2" fill="#fff"/><rect x="14" y="22" width="22" height="23" rx="7" fill="#9fe0d0"/><path d="M25 30q-4-4-6 0q0 4 6 8q6-4 6-8q-2-4-6 0z" fill="#ff8fa3" stroke-width="1.8"/></g><path d="M18 26q0 -2 2 -2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>';
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const an = (e, k, o) => { try { return e.animate(k, Object.assign({ fill: 'forwards', easing: 'ease-in-out' }, o)).finished.catch(() => {}); } catch (x) { return wait((o && o.duration) || 0); } };
  let known = null, layerEl = null;

  function layerFor(scene) {
    let l = scene.querySelector('.poopl');
    if (!l) { l = document.createElement('div'); l.className = 'poopl'; const pw = scene.querySelector('.petwrap'); if (pw) scene.insertBefore(l, pw); else scene.appendChild(l); known = null; }
    layerEl = l; return l;
  }
  function spot(p) { return `left:${p.x}%;top:${p.y}%`; }

  async function plop(el) {
    await an(el, [{ transform: 'translate(-50%,-100%) translateY(-60px) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-100%) translateY(0) scale(1.15,.8)', opacity: 1, offset: .55 }, { transform: 'translate(-50%,-100%) scale(1)', opacity: 1 }], { duration: 520 });
  }
  async function cleanUp(layer, p, el, delay) {
    await wait(delay);
    const hand = document.createElement('div'); hand.className = 'poopfx scoop'; hand.innerHTML = SCOOP; hand.style.cssText = spot(p); layer.appendChild(hand);
    // lưỡi xẻng nằm ở góc dưới-trái hình (~37% ngang, ~72% dọc) → đặt đúng dưới đống phân, trượt vào sát mặt sàn rồi xúc lên
    const B = 'translate(-33%,-76%)', P = 'translate(-50%,-100%)';
    await an(hand, [{ transform: `${B} translateX(150px)`, opacity: 0 }, { transform: `${B} translateX(90px)`, opacity: 1, offset: .3 }, { transform: `${B} translateX(6px)`, opacity: 1 }], { duration: 900, easing: 'ease-out' });
    await an(hand, [{ transform: `${B} translateX(6px)` }, { transform: `${B} translateX(-4px) rotate(-3deg)` }], { duration: 300 });      // luồn lưỡi xẻng vào sát phân
    an(el, [{ transform: P }, { transform: `${P} translate(-4px,-5px) scale(1.04,.92)` }], { duration: 300 });                              // phân bị đẩy lên xẻng
    await wait(300);
    // nhấc xẻng lên, phân nằm trên xẻng, rồi đưa ra ngoài khung
    an(el, [{ transform: `${P} translate(-4px,-5px) scale(1.04,.92)`, opacity: 1 }, { transform: `${P} translate(-6px,-30px) rotate(-8deg) scale(.95)`, opacity: 1, offset: .35 }, { transform: `${P} translate(150px,-62px) rotate(-14deg) scale(.6)`, opacity: 0 }], { duration: 1200, easing: 'ease-in-out' });
    await an(hand, [{ transform: `${B} translateX(-4px) rotate(-3deg)`, opacity: 1 }, { transform: `${B} translate(-6px,-30px) rotate(-8deg)`, opacity: 1, offset: .35 }, { transform: `${B} translate(150px,-62px) rotate(-14deg)`, opacity: 0 }], { duration: 1200, easing: 'ease-in-out' });
    hand.remove(); el.remove();
    // chai xịt: xịt ~1 giây, hạt sương + tia sáng lấp lánh
    const bt = document.createElement('div'); bt.className = 'poopfx bottle'; bt.innerHTML = BOTTLE; bt.style.cssText = spot(p); layer.appendChild(bt);
    const base = `translate(36%,-175%) rotate(`;
    if (root.PDMusic) root.PDMusic.sfx('spray');
    const sc = layer.getBoundingClientRect().width || 300;
    an(bt, [{ transform: base + '-6deg)', opacity: 0 }, { transform: base + '-20deg)', opacity: 1, offset: .14 }, { transform: base + '-26deg)', opacity: 1, offset: .86 }, { transform: base + '-12deg)', opacity: 0 }], { duration: 1150 });
    const fxs = [], R = sc * .075;
    for (let k = 0; k < 16; k++) {
      const d = document.createElement('i'); d.className = 'poopfx drop'; d.style.cssText = `${spot(p)};width:${7 + Math.random() * 6}px;height:${7 + Math.random() * 6}px`; layer.appendChild(d); fxs.push(d);
      const ang = Math.PI * (.55 + Math.random() * .55), dist = R * (.5 + Math.random() * 1.1), dx = Math.cos(ang) * dist + sc * .02, dy = -Math.sin(ang) * dist * .35 + 4 - R * .2;
      an(d, [{ transform: `translate(${sc * .045}px,-${sc * .075}px) scale(.3)`, opacity: 0 }, { transform: `translate(${dx * .55}px,${dy * .4 - sc * .04}px) scale(1)`, opacity: 1, offset: .35 }, { transform: `translate(${dx}px,${dy + 6}px) scale(.8)`, opacity: 0 }], { duration: 800, delay: 120 + k * 35, easing: 'ease-out' });
    }
    for (let k = 0; k < 5; k++) {
      const st = document.createElement('div'); st.className = 'poopfx spark'; st.innerHTML = STAR(k % 2 ? '#ffd24d' : '#fff'); st.style.cssText = `${spot(p)};width:${17 + Math.random() * 10}px`; layer.appendChild(st); fxs.push(st);
      const dx = (Math.random() - .5) * sc * .12, dy = -(Math.random() * sc * .09 + sc * .01);
      an(st, [{ transform: `translate(${dx}px,${dy + 8}px) scale(0) rotate(0deg)`, opacity: 0 }, { transform: `translate(${dx}px,${dy}px) scale(1.15) rotate(40deg)`, opacity: 1, offset: .4 }, { transform: `translate(${dx}px,${dy - 10}px) scale(0) rotate(90deg)`, opacity: 0 }], { duration: 650, delay: 260 + k * 110 });
    }
    await wait(1250); bt.remove(); fxs.forEach(f => f.remove());
  }
  function sync(scene, poops) {
    if (!scene) return; const layer = layerFor(scene), first = known === null, cur = new Map(); (poops || []).forEach(p => cur.set(p.id, p));
    if (known === null) known = new Map();
    // đã có trong danh sách nhưng chưa vẽ
    cur.forEach((p, id) => { if (known.has(id)) return; const el = document.createElement('div'); el.className = 'poop'; el.innerHTML = POOP; el.style.cssText = spot(p); layer.appendChild(el); known.set(id, el); if (first) el.style.transform = 'translate(-50%,-100%)'; else { if (root.PDMusic) root.PDMusic.sfx('pop', .8); plop(el); } });
    cur.forEach((p, id) => { const el = known.get(id); if (el) el.classList.toggle('old', (p.age || 0) >= 180); });
    // bị dọn đi
    let i = 0; known.forEach((el, id) => { if (cur.has(id)) return; known.delete(id); const p = { x: parseFloat(el.style.left), y: parseFloat(el.style.top) }; cleanUp(layer, p, el, (i++) * 1500); });
  }
  root.Poop = { sync };
})(typeof window !== 'undefined' ? window : globalThis);
