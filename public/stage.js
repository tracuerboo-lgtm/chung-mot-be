/* Stage: điều khiển bé trong căn nhà — đi lại, ăn, uống, đớp bánh, chải lông, tắm, chơi, ngủ, làm nũng… */
(function (root) {
  'use strict';
  const H = root.HOME;
  const POS = { food: 19, water: 81, bed: 37, center: 50, toy: 62, outR: 135, outL: -35 };
  let R = null, el = null, cur = 50, running = false, held = false, inScene = false, q = [], sleeping = false, idleT = null, mood = 'normal', equip = {}, stopped = false;
  const ext = new Set(); let exOverride = '';
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const anim = (e, k, o) => { try { return e.animate(k, Object.assign({ fill: 'forwards', easing: 'ease-in-out' }, o)).finished.catch(() => {}); } catch (err) { return wait((o && o.duration) || 0); } };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const svgEl = () => R && R.art.querySelector('svg.pet');

  /* ----- lớp CSS bổ sung trên <svg> của bé (app.js đọc lại mỗi lần vẽ) ----- */
  function setExt(c, on) { on ? ext.add(c) : ext.delete(c); const s = svgEl(); if (s) s.classList.toggle(c, !!on); }
  function setEx(e) { exOverride = e || ''; Stage.onChange && Stage.onChange(); }

  /* ----- hình học ----- */
  const sceneRect = () => el.getBoundingClientRect();
  function rel(node) { const a = node.getBoundingClientRect(), s = sceneRect(); return { left: a.left - s.left, top: a.top - s.top, width: a.width, height: a.height, cx: a.left - s.left + a.width / 2, cy: a.top - s.top + a.height / 2, bottom: a.bottom - s.top }; }
  const petRect = () => rel(R.petBox);
  const mouth = () => { const p = petRect(); return { x: p.left + p.width * .535, y: p.top + p.height * .5 }; };
  function fxAdd(inner, w, x, y, cls) { const d = document.createElement('div'); d.className = 'fxe ' + (cls || ''); d.style.cssText = `width:${w}px;left:${x}px;top:${y}px`; d.innerHTML = inner; R.fx.appendChild(d); return d; }
  const holder = (itemSvg) => (itemSvg ? `<div class="hnd gb">${H.FX.gripBack()}</div><div class="itm ${/fxcomb/.test(itemSvg) ? 'comb' : /fxcookie|toy-bone|class="dc toy/.test(itemSvg) ? 'small' : ''}">${itemSvg}</div><div class="hnd gf">${H.FX.gripFront()}</div><div class="hnd ho">${H.FX.handOpen()}</div>` : `<div class="hnd ho solo">${H.FX.handOpen()}</div>`);
  const release = (hand) => { hand.classList.add('open'); };
  function crumbs(x, y, n, col) { for (let i = 0; i < n; i++) { const d = fxAdd(H.FX.crumb(), 7, x, y); anim(d, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${rnd(-26, 26)}px, ${rnd(8, 26)}px)`, opacity: 0 }], { duration: 520 }).then(() => d.remove()); } }
  function emoji(list, x, y, n) { for (let i = 0; i < (n || 3); i++) { const d = document.createElement('span'); d.className = 'ptc'; d.textContent = list[i % list.length]; d.style.cssText = `left:${x + rnd(-30, 30)}px;top:${y}px;--dx:${rnd(-40, 40)}px;--rot:${rnd(-30, 30)}deg;animation-delay:${i * .12}s`; d.style.position = 'absolute'; R.fx.appendChild(d); setTimeout(() => d.remove(), 2300); } }

  /* ----- di chuyển ----- */
  async function walkTo(x, o) {
    o = o || {}; if (held) return; const dist = Math.abs(x - cur); if (dist < 1.2 || stopped) { cur = x; R.petBox.style.left = x + '%'; return; }
    const dir = x > cur ? 1 : -1, dur = dist / (o.run ? 38 : 17) * 1000;
    R.petBox.style.setProperty('--lean', (dir * 5) + 'deg'); setExt('walking', true); if (o.run) setExt('running', true);
    await anim(R.petBox, [{ left: cur + '%' }, { left: x + '%' }], { duration: dur, easing: 'linear' });
    if (held) return;
    R.petBox.style.left = x + '%'; cur = x; setExt('walking', false); setExt('running', false); R.petBox.style.setProperty('--lean', '0deg');
  }
  async function jump(h, ms) { if (held) return; await anim(R.petBox, [{ transform: 'translateX(-50%) translateY(0) scale(1.04,.92)' }, { transform: `translateX(-50%) translateY(${-h}px) scale(.96,1.06)`, offset: .5 }, { transform: 'translateX(-50%) translateY(0) scale(1.05,.9)' }], { duration: ms || 600, easing: 'ease-out' }); if (held) return; unsquash(); }
  // anim() giữ khung cuối (fill:forwards) nên bé có thể bị dẹt mãi sau khi nhảy: hủy hẳn rồi trả về dáng chuẩn
  function unsquash() { if (!R || held) return; R.petBox.getAnimations().forEach(a => { try { a.cancel(); } catch (e) { /* bỏ qua */ } }); R.petBox.style.transform = 'translateX(-50%)'; }
  const bowlEl = (k) => el.querySelector(k === 'food' ? '.bowl-food' : '.bowl-water');
  const setBowl = (k, full) => bowlEl(k).classList.toggle('full', !!full);
  async function emptyBowl(k, ms) { const f = bowlEl(k).querySelector(k === 'food' ? '.food' : '.water'); if (f) await anim(f, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.05)' }], { duration: ms }); setBowl(k, false); if (f) f.getAnimations().forEach(a => a.cancel()); }

  /* ----- đổ đồ ăn / nước vào bát ----- */
  async function pour(kind) {
    const b = rel(bowlEl(kind)), w = sceneRect().width * .16; let x = b.cx + w * .46; const flip = x + w * 1.05 > sceneRect().width, sg = flip ? -1 : 1;
    if (flip) x = b.cx - w * 1.46;   // miệng bình/túi (góc trên-trái) nằm đúng trên bát sau khi nghiêng
    const it = kind === 'food' ? H.FX.bag() : H.FX.jug();
    const f = fxAdd(holder(it), w, x, b.top - w * 2.3, 'arm'); const itm = f.querySelector('.itm'); if (flip && itm) itm.style.transform = 'translateX(-50%) scaleX(-1)';
    await anim(f, [{ transform: 'translateY(-260px)' }, { transform: 'translateY(0)' }], { duration: 480 });
    f.style.transformOrigin = '50% 88%';
    await anim(f, [{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(0) rotate(${sg * -68}deg)` }], { duration: 320 });
    const col = kind === 'food' ? '#8a5a2c' : '#8fd6f5';
    for (let i = 0; i < 7; i++) { const d = fxAdd(`<svg class="dc" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.2" fill="${col}" stroke="#4a2c2a" stroke-width="1.2"/></svg>`, 9, b.cx - 4 + rnd(-3, 3), b.top - w * .42); anim(d, [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${w * .5}px)`, opacity: .9 }], { duration: 330, delay: i * 70 }).then(() => d.remove()); }
    await wait(300); setBowl(kind, true); await wait(300);
    await anim(f, [{ transform: `translateY(0) rotate(${sg * -68}deg)` }, { transform: 'translateY(0) rotate(0)' }], { duration: 260 });
    await anim(f, [{ transform: 'translateY(0)' }, { transform: 'translateY(-260px)' }], { duration: 420 });
    f.remove();
  }

  /* ----- các màn diễn ----- */
  async function sEat(v) {
    const pate = v === 'feed_pate' || v === 'feed_tuna' || /^eat_f_/.test(v || '');
    await Promise.all([pour('food'), walkTo(POS.food)]);
    setExt('act-eat', true); setEx('eat'); await emptyBowl('food', pate ? 3200 : 2600);
    setExt('act-eat', false); setEx(''); const p = petRect(); emoji(['💗'], p.cx, p.top, 2); await wait(300); await walkTo(POS.center);
  }
  async function sDrink(v) {
    await Promise.all([pour('water'), walkTo(POS.water)]);
    setExt('act-drink', true); setEx('eat'); await emptyBowl('water', 2400);
    setExt('act-drink', false); setEx(''); const p = petRect(); emoji(['💧'], p.cx, p.top, 2); await wait(300); await walkTo(POS.center);
  }
  async function sTreat(v) {
    await walkTo(POS.center);
    const W = sceneRect().width, w = W * .15, p = petRect(), m = mouth();
    const hand = fxAdd(holder(v === 'treat_bone' ? H.toySvg('toy_bone') : H.FX.cookie()), w, W * .8, -w * 2.2, 'arm');
    await anim(hand, [{ transform: 'translateY(0)' }, { transform: `translateY(${w * 1.6}px)` }], { duration: 420 });
    const hx = W * .8 + w * .5, hy = w * 1.6 + w * .6, jumpH = p.height * .62, tx = m.x, ty = m.y - jumpH;
    await anim(hand, [{ transform: `translateY(${w * 1.6}px) rotate(0)` }, { transform: `translateY(${w * 1.6}px) rotate(-22deg)` }], { duration: 160 });
    release(hand);
    const ck = fxAdd(v === 'treat_bone' ? H.toySvg('toy_bone') : H.FX.cookie(), w * .42, hx, hy, 'cookie');
    const N = 10, kf = []; for (let i = 0; i <= N; i++) { const t = i / N; kf.push({ transform: `translate(${(tx - hx) * t}px, ${(ty - hy) * t - 4 * w * .9 * t * (1 - t)}px) rotate(${t * 540}deg)` }); }
    const flight = anim(ck, kf, { duration: 650, easing: 'linear' });
    anim(hand, [{ transform: `translateY(${w * 1.6}px) rotate(-22deg)` }, { transform: `translateY(-${w * 3}px) rotate(0)` }], { duration: 600, delay: 150 }).then(() => hand.remove());
    await wait(330); setEx('happy'); const jp = jump(jumpH, 640); await flight; ck.getAnimations().forEach(a => a.cancel());
    // đớp được rồi: bánh dính ở miệng, rơi theo bé xuống đất
    ck.style.left = tx + 'px'; ck.style.top = ty + 'px'; await anim(ck, [{ transform: 'translateY(0)' }, { transform: `translateY(${jumpH}px)` }], { duration: 300, easing: 'ease-in' }); await jp;
    const fl = petRect(); const fx0 = fl.cx + fl.width * .16, fy0 = fl.bottom - w * .55;
    await anim(ck, [{ transform: `translate(0,${jumpH}px)` }, { transform: `translate(${fx0 - tx}px, ${fy0 - ty - 28}px) rotate(180deg)` }, { transform: `translate(${fx0 - tx}px, ${fy0 - ty}px) rotate(200deg)` }], { duration: 380 });
    setEx('eat'); setExt('act-eat', true);
    for (let b = 1; b <= 4; b++) { await anim(ck, [{ transform: `translate(${fx0 - tx}px, ${fy0 - ty}px) rotate(200deg) scale(${1 - (b - 1) * .25})` }, { transform: `translate(${fx0 - tx}px, ${fy0 - ty}px) rotate(200deg) scale(${1 - b * .25})` }], { duration: 520 }); crumbs(fx0, fy0, 3); }
    ck.remove(); setExt('act-eat', false); setEx('love'); emoji(['💗', '🍪'], fl.cx, fl.top, 3); await wait(900); setEx('');
  }
  async function sBrush() {
    await walkTo(POS.center);
    const W = sceneRect().width, w = W * .18, p = petRect();
    const hand = fxAdd(holder(H.FX.comb()), w, p.cx - w * .2, p.top - w * 2.2, 'arm');
    setEx('love'); setExt('act-pet', true);
    await anim(hand, [{ transform: 'translateY(-200px)' }, { transform: 'translateY(0)' }], { duration: 420 });
    for (let i = 0; i < 4; i++) { await anim(hand, [{ transform: 'translate(0,0) rotate(-6deg)' }, { transform: `translate(${-w * .25 + i * w * .16}px, ${p.height * .55}px) rotate(8deg)` }], { duration: 520 }); emoji(['✨'], p.cx + (i - 1.5) * 18, p.top + p.height * .4, 1); const d = fxAdd(`<svg class="dc" viewBox="0 0 30 12"><path d="M2 6 q12 -8 26 0" stroke="#fff6e0" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`, 26, p.cx + rnd(-40, 40), p.top + p.height * .5); anim(d, [{ opacity: 1, transform: 'translate(0,0)' }, { opacity: 0, transform: `translate(${rnd(-30, 30)}px, 30px) rotate(${rnd(-40, 40)}deg)` }], { duration: 700 }).then(() => d.remove()); await anim(hand, [{ transform: `translate(${-w * .25 + i * w * .16}px, ${p.height * .55}px)` }, { transform: 'translate(0,0)' }], { duration: 260 }); }
    await anim(hand, [{ transform: 'translateY(0)' }, { transform: 'translateY(-260px)' }], { duration: 420 }); hand.remove(); setExt('act-pet', false); await wait(500); setEx('');
  }
  async function sBath() {
    await walkTo(POS.center);
    const pa = R.art.querySelector('.pet-all') || R.petBox, a = rel(pa), P = { x: a.left, y: a.top, w: a.width, h: a.height }, S = sceneRect();
    const f = root.BathFX.frame(P, Math.floor(rnd(1, 1e6)));
    const lay = (html) => { const d = document.createElement('div'); d.className = 'bathl'; d.style.cssText = 'position:absolute;inset:0;pointer-events:none'; d.innerHTML = `<svg viewBox="0 0 ${S.width} ${S.height}" width="${S.width}" height="${S.height}" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">${html}</svg>`; return d; };
    const g = (h, cls) => `<g class="${cls}" style="transform-box:fill-box;transform-origin:center">${h}</g>`;
    const back = lay(f.back); back.style.zIndex = 1; el.insertBefore(back, el.querySelector('.layer.petwrap'));
    const front = lay(g(f.tubF, 'bt-f') + f.foams.map(h => g(h, 'bt-foam')).join('') + g(f.sponge, 'bt-sp') + f.bubs.map(h => g(h, 'bt-bub')).join('') + f.sparks.map(h => g(h, 'bt-spk')).join('')); front.style.zIndex = 30; R.fx.appendChild(front);
    const q$ = (c) => [...front.querySelectorAll('.' + c)], tubB = back.querySelector('.bt-tub'), tubF = front.querySelector('.bt-f');
    [tubB, tubF].forEach(t => { t.style.opacity = 0; });
    q$('bt-foam').concat(q$('bt-sp'), q$('bt-bub'), q$('bt-spk')).forEach(n => { n.style.opacity = 0; });
    const pop = (n, d) => anim(n, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.12)', offset: .7 }, { opacity: 1, transform: 'scale(1)' }], { duration: 320, delay: d });
    await Promise.all([tubB, tubF].map(t => anim(t, [{ opacity: 0, transform: 'translateY(16px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 380 })));
    setEx('sad');
    q$('bt-foam').forEach((n, i) => pop(n, i * 220)); pop(q$('bt-sp')[0], 300);
    q$('bt-bub').forEach((n, i) => { anim(n, [{ opacity: 0, transform: 'translateY(8px) scale(.4)' }, { opacity: 1, transform: 'translateY(-4px) scale(1)', offset: .3 }, { opacity: .85, transform: 'translateY(-26px) scale(1.05)' }], { duration: 1800, delay: 400 + i * 220, iterations: 1 }); });
    q$('bt-spk').forEach((n, i) => anim(n, [{ opacity: 0, transform: 'scale(.2) rotate(0)' }, { opacity: 1, transform: 'scale(1.2) rotate(40deg)', offset: .5 }, { opacity: 0, transform: 'scale(.2) rotate(80deg)' }], { duration: 900, delay: 900 + i * 380 }));
    setExt('act-bath', true);
    await wait(400); anim(q$('bt-sp')[0], [{ transform: 'translate(-16px,3px) rotate(-7deg)' }, { transform: 'translate(16px,-3px) rotate(7deg)' }], { duration: 380, iterations: 6, direction: 'alternate', easing: 'ease-in-out' }); await wait(2300);
    setExt('act-bath', false);
    setExt('act-shake', true); setEx('happy');
    q$('bt-foam').concat(q$('bt-sp'), q$('bt-bub')).forEach((n, i) => anim(n, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.35) translateY(-12px)' }], { duration: 520, delay: i * 40 }));
    await wait(700);
    await Promise.all([tubB, tubF].map(t => anim(t, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(14px) scale(.92)' }], { duration: 380 })));
    back.remove(); front.remove();
    const p = petRect(); await wait(500); setExt('act-shake', false); emoji(['✨'], p.cx, p.top, 3); await wait(400); setEx('');
  }
  async function sPlay() {
    const toy = equip.toy || 'toy_ball', W = sceneRect().width, w = W * .09;
    await walkTo(POS.center);
    if (toy === 'toy_wand') {
      const p = petRect(), hand = fxAdd(holder(H.toySvg('toy_wand')), W * .2, p.cx - W * .02, p.top - W * .38, 'arm'); setEx('happy');
      await anim(hand, [{ transform: 'translateY(-240px)' }, { transform: 'translateY(0)' }], { duration: 420 });
      for (let i = 0; i < 4; i++) { anim(hand, [{ transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-14deg)' }], { duration: 640, transformOrigin: '50% 0' }); await jump(petRect().height * .45, 640); }
      await anim(hand, [{ transform: 'translateY(0)' }, { transform: 'translateY(-260px)' }], { duration: 400 }); hand.remove(); setEx(''); return;
    }
    const hand = fxAdd(holder(H.toySvg(toy)), W * .15, W * .8, -W * .32, 'arm');
    await anim(hand, [{ transform: 'translateY(0)' }, { transform: `translateY(${W * .3}px)` }], { duration: 420 });
    release(hand);
    anim(hand, [{ transform: `translateY(${W * .3}px)` }, { transform: `translateY(-${W * .4}px)` }], { duration: 500, delay: 160 }).then(() => hand.remove());
    setEx('happy'); const floorY = petRect().bottom - w * .9;
    for (let round = 0; round < 2; round++) {
      const from = round ? POS.toy - 24 : 88, to = round ? 28 : POS.toy - 24;
      const t = fxAdd(H.toySvg(toy), w, W * from / 100 - w / 2, W * .12, 'toyfly');
      const dx = W * (to - from) / 100, N = 12, kf = [];
      for (let i = 0; i <= N; i++) { const s = i / N, bounce = Math.abs(Math.sin(s * Math.PI * 2.5)) * (1 - s) * W * .18; kf.push({ transform: `translate(${dx * s}px, ${(floorY - W * .12 - w * .4) * Math.min(1, s * 2.2) - bounce}px) rotate(${s * 720}deg)` }); }
      const fl = anim(t, kf, { duration: 1500, easing: 'linear' });
      await wait(260); await walkTo(Math.max(10, Math.min(90, to)), { run: true }); await fl; await jump(petRect().height * .3, 420); t.remove();
    }
    emoji(['⭐', '💗'], petRect().cx, petRect().top, 3); setEx('');
  }
  async function sCuddle() {
    await walkTo(POS.center);
    const W = sceneRect().width, w = W * .16, p = petRect();
    const hand = fxAdd(holder(), w, p.cx - w * .5, p.top - w * 1.5, 'arm'); setEx('love'); setExt('act-pet', true);
    await anim(hand, [{ transform: 'translateY(-260px)' }, { transform: `translateY(${w * .15}px)` }], { duration: 420 });
    for (let i = 0; i < 4; i++) { await anim(hand, [{ transform: `translateX(${i % 2 ? w * .3 : -w * .3}px) translateY(${w * .15}px)` }, { transform: `translateX(${i % 2 ? -w * .3 : w * .3}px) translateY(${w * .22}px)` }], { duration: 430 }); emoji(['💗'], p.cx + rnd(-20, 20), p.top + 10, 1); }
    await anim(hand, [{ transform: `translateY(${w * .2}px)` }, { transform: 'translateY(-260px)' }], { duration: 420 }); hand.remove(); setExt('act-pet', false); setEx('');
  }
  async function sWalk() {
    const p = petRect(); emoji(['🌳'], p.cx, p.top, 1); setEx('happy');
    // dây dắt: một đầu ở cổ bé, đầu kia kéo ra khỏi khung hình (người dắt ở ngoài) — không còn đầu dây lơ lửng giữa khung
    const leash = document.createElement('div'); leash.className = 'fxe leash'; const len = Math.max(80, sceneRect().width - (p.left + p.width * .62) + 70);
    leash.style.cssText = `position:absolute;left:62%;top:44%;width:${len}px;height:34px;pointer-events:none;z-index:3`;
    leash.innerHTML = '<svg viewBox="0 0 100 34" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true" style="overflow:visible;display:block"><path d="M0 4 Q50 34 100 -2" stroke="#4a2c2a" stroke-width="4.5" fill="none" vector-effect="non-scaling-stroke" stroke-linecap="round"/><path d="M0 4 Q50 34 100 -2" stroke="#e0524d" stroke-width="2.2" fill="none" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>';
    R.petBox.appendChild(leash); anim(leash, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    await walkTo(POS.outR, { run: true }); leash.remove();
    await wait(1400); emoji(['🍃', '☀️'], sceneRect().width * .8, sceneRect().height * .5, 3);
    R.petBox.style.left = POS.outL + '%'; cur = POS.outL; await wait(100); await walkTo(POS.center, { run: true });
    const q2 = petRect(); emoji(['🍃', '✨'], q2.cx, q2.top, 3); await wait(400); setEx('');
  }
  const bedPose = (on) => { R.petBox.style.bottom = on ? '36%' : ''; R.petBox.style.width = on ? '30%' : ''; };
  async function sSleep() {
    await walkTo(POS.bed); bedPose(true); await wait(500); setExt('curled', true); await wait(500);
  }
  async function sWake() {
    bedPose(false); setExt('curled', false); setEx('happy'); await anim(R.petBox, [{ transform: 'translateX(-50%) scale(1,1)' }, { transform: 'translateX(-50%) scale(.94,1.14)', offset: .5 }, { transform: 'translateX(-50%) scale(1,1)' }], { duration: 900 }); R.petBox.style.transform = 'translateX(-50%)'; setEx('');
    await walkTo(POS.center);
  }
  const SCENES = { feed: sEat, water: sDrink, treat: sTreat, brush: sBrush, bath: sBath, play: sPlay, cuddle: sCuddle, walk: sWalk, sleep: sSleep, wake: sWake };


  /* ----- tương tác với đồ vật trong phòng: bé thỉnh thoảng ra xem, nhảy lên, nằm vào, cào… (càng nhiều đồ càng nhiều trò) ----- */
  let stRef = null;
  const isCat = () => !!(stRef && stRef.pet && stRef.pet.form === 'cat');
  const decEl = (id) => el && el.querySelector('.dec.' + id);
  const clampX = (x, a, b) => Math.max(a, Math.min(b, x));
  const stop_ = () => held || stopped || q.length;                      // có việc khác thì bỏ dở
  async function holdFor(ms) { const t0 = Date.now(); while (Date.now() - t0 < ms && !stop_()) await wait(150); }
  // đứng cạnh đồ vật (phía trong phòng) và quay đầu nhìn nó
  async function nearItem(n) {
    const r = rel(n), W = sceneRect().width, p = petRect(), left = r.cx < W / 2;
    const x = clampX((r.cx + (left ? 1 : -1) * (r.width + p.width) * .32) / W * 100, 16, 84);
    await walkTo(x); if (held) return left;
    setExt(left ? 'lookl' : 'lookr', true); return left;
  }
  const unlook = () => { setExt('lookl', false); setExt('lookr', false); };
  // nhảy lên đồ vật (mặt trên ở `frac` chiều cao đồ vật, lệch ngang `dxf`), ngồi một lúc rồi nhảy xuống
  async function climbOn(n, frac, dxf, stay, em) {
    const r = rel(n), W = sceneRect().width;
    await walkTo(clampX((r.cx + (dxf || 0) * r.width) / W * 100, 14, 86)); if (stop_()) return;
    const r2 = rel(n), p = petRect(), dy = p.bottom - (r2.top + frac * r2.height);
    if (dy < 10) { await jump(p.height * .3, 480); return; }
    const T = (y, sc) => `translateX(-50%) translateY(${y}px) scale(${sc || '1,1'})`;
    setEx('happy');
    await anim(R.petBox, [{ transform: T(0, '1.05,.9') }, { transform: T(-dy * 1.28, '.96,1.07'), offset: .55 }, { transform: T(-dy, '1.06,.92') }], { duration: 640, easing: 'ease-out' });
    if (held) return;
    await anim(R.petBox, [{ transform: T(-dy, '1.06,.92') }, { transform: T(-dy, '1,1') }], { duration: 160 });
    if (em) { const q2 = petRect(); emoji(em, q2.cx, q2.top, 2); }
    setEx('love'); await holdFor(stay || 4200); if (held) return; setEx('happy');
    await anim(R.petBox, [{ transform: T(-dy, '1,1') }, { transform: T(-dy * 1.12, '.97,1.05'), offset: .25 }, { transform: T(0, '1.08,.88') }], { duration: 560, easing: 'ease-in' });
    R.petBox.getAnimations().forEach(a => a.cancel()); R.petBox.style.transform = 'translateX(-50%)';
    await anim(R.petBox, [{ transform: T(0, '1.08,.86') }, { transform: T(0, '.97,1.05'), offset: .55 }, { transform: T(0, '1,1') }], { duration: 300 });
    R.petBox.getAnimations().forEach(a => a.cancel()); R.petBox.style.transform = 'translateX(-50%)'; setEx('');
  }
  // nằm cuộn tròn ngay tại đồ vật
  async function restAt(n, ms) {
    const r = rel(n), W = sceneRect().width; await walkTo(clampX(r.cx / W * 100, 14, 86)); if (stop_()) return;
    setExt('curled', true); setEx('love'); const p = petRect(); emoji(['💤'], p.cx, p.top, 2); await holdFor(ms || 4000); setExt('curled', false); setEx('');
  }
  async function peek(n, em, fish) {
    await nearItem(n); if (held) { unlook(); return; }
    const p = petRect(); emoji(em, p.cx, p.top, 2); setEx('happy');
    if (fish && root.FishTank) { await wait(500); root.FishTank.poke(); }
    await holdFor(2200); unlook(); setEx('');
  }
  async function scratch(n) {
    await nearItem(n); if (held) { unlook(); return; }
    unlook(); setExt('stretch', true); setEx('happy');
    for (let i = 0; i < 6 && !stop_(); i++) await anim(R.petBox, [{ transform: 'translateX(-50%) rotate(-5deg) scale(1,1.05)' }, { transform: 'translateX(-50%) rotate(5deg) scale(1,1.05)' }], { duration: 170 });
    R.petBox.getAnimations().forEach(a => a.cancel()); R.petBox.style.transform = 'translateX(-50%)'; setExt('stretch', false);
    const p = petRect(); emoji(['✨'], p.cx, p.top, 2); setEx('');
  }
  async function toybox(n) {
    await nearItem(n); if (held) { unlook(); return; } unlook();
    for (let i = 0; i < 2 && !stop_(); i++) await jump(petRect().height * .28, 420);
    const p = petRect(); emoji(['🧸', '⚽', '💗'], p.cx, p.top, 3); setEx('');
  }
  // bảng: id đồ vật -> trò (w: độ hay gặp). Mèo mới leo được cây; bé khác chỉ ra ngó
  const INTER = {
    cat_tree: { w: 4, f: (n) => isCat() ? climbOn(n, .24, .14, 5200, ['😸']) : peek(n, ['👀']) },
    armchair: { w: 3, f: (n) => climbOn(n, .42, 0, 4600, ['💗']) },
    beanbag: { w: 3, f: (n) => climbOn(n, .2, 0, 4600, ['💗']) },
    chest: { w: 2, f: (n) => climbOn(n, .1, 0, 3600, ['✨']) },
    cushion: { w: 2, f: (n) => restAt(n, 4200) },
    basket: { w: 3, f: (n) => restAt(n, 4600) },
    tent: { w: 2, f: (n) => restAt(n, 4200) },
    dog_house: { w: 3, f: (n) => restAt(n, 4600) },
    fishtank: { w: 4, f: (n) => peek(n, ['🐟', '💧'], true) },
    scratcher: { w: 3, f: (n) => isCat() ? scratch(n) : peek(n, ['❓']) },
    toybox: { w: 3, f: (n) => toybox(n) },
    plant_pot: { w: 1, f: (n) => peek(n, ['🌿']) }, cactus: { w: 1, f: (n) => peek(n, ['🌵']) },
    globe: { w: 2, f: (n) => peek(n, ['🌍']) }, bookcase: { w: 1, f: (n) => peek(n, ['📚']) },
    lamp_floor: { w: 1, f: (n) => peek(n, ['💡']) }, xmas_tree: { w: 2, f: (n) => peek(n, ['🎄', '✨']) },
    vase_flower: { w: 1, f: (n) => peek(n, ['🌸']) }, trophy: { w: 1, f: (n) => peek(n, ['🏆']) },
    rocking_horse: { w: 3, f: (n) => climbOn(n, .3, 0, 3800, ['🎠']) },
    mirror: { w: 2, f: (n) => peek(n, ['😚', '💗']) }, mirror_heart: { w: 2, f: (n) => peek(n, ['😚', '💗']) },
    frame_cat: { w: 1, f: (n) => peek(n, ['🐱']) }, frame_dog: { w: 1, f: (n) => peek(n, ['🐶']) },
  };
  function itemIdles() {
    const out = [];
    for (const id of Object.keys(INTER)) { const n = decEl(id); if (n) out.push({ w: INTER[id].w, f: () => INTER[id].f(decEl(id) || n) }); }
    return out;
  }

  /* ----- hành vi khi rảnh ----- */
  const IDLE = [
    { w: 5, f: async () => { await walkTo(rnd(26, 74)); } },
    { w: 3, f: async () => { await walkTo(rnd(26, 74)); await walkTo(rnd(26, 74)); } },
    { w: 3, f: async () => { setExt('look' + (Math.random() < .5 ? 'l' : 'r'), true); await wait(1800); setExt('lookl', false); setExt('lookr', false); } },
    { w: 3, f: async () => { Stage.onVoice && Stage.onVoice('call'); setExt('begging', true); const p = petRect(); R.bubble.dataset.say = 'Chơi với bé đi~'; emoji(['💗'], p.cx, p.top, 2); await wait(2600); setExt('begging', false); } },
    { w: 2, f: async () => { const t = Math.random() < .5 ? POS.food + 7 : POS.water - 7; await walkTo(t); setExt('lookl', true); await wait(1400); setExt('lookl', false); await walkTo(rnd(30, 70)); } },
    { w: 2, f: async () => { await walkTo(POS.toy); await jump(petRect().height * .25, 480); await jump(petRect().height * .25, 480); } },
    { w: 2, f: async () => { setExt('stretch', true); await wait(1600); setExt('stretch', false); } },
    { w: 1, f: async () => { setExt('act-shake', true); await wait(700); setExt('act-shake', false); } },
    { w: 2, f: async () => { await jump(petRect().height * .35, 520); } },
  ];
  function pickIdle() { const m = mood; const list = IDLE.filter((x, i) => !(m === 'sad' && (i === 5 || i === 8)) && !(m === 'sick' && i !== 2)); if (m !== 'sick') itemIdles().forEach(x => { if (!(m === 'sad' && x.w > 2)) list.push(Object.assign({ w: x.w * 1.4 }, { f: x.f })); }); const tot = list.reduce((a, b) => a + b.w, 0); let r = Math.random() * tot; for (const x of list) { if ((r -= x.w) <= 0) return x; } return list[0]; }
  function scheduleIdle() { clearTimeout(idleT); if (stopped) return; idleT = setTimeout(async () => { if (!running && !q.length && !sleeping && R) { running = true; try { await pickIdle().f(); } catch (e) { /* bỏ qua */ } unsquash(); running = false; } scheduleIdle(); }, rnd(2800, 6500)); }

  /* ----- hàng đợi ----- */
  async function pump() {
    if (running || held) return; running = true;
    while (q.length && !stopped && !held) { const [name, v] = q.shift(); const f = SCENES[name]; if (f) { inScene = true; try { await f(v); } catch (e) { console.error(e); } inScene = false; } }
    unsquash(); running = false; setExt('walking', false); setEx('');
  }


  /* ----- nhấc bé lên: ấn giữ → bé bay theo ngón tay, chân tay đung đưa theo hướng kéo; thả ra bé rơi xuống sàn ----- */
  function bindGrab(scene) {
    if (scene._grab) return; scene._grab = true;
    let tm = 0, pid = null, sx = 0, sy = 0, g = null, justHeld = false;
    const pt = (e) => { const s = scene.getBoundingClientRect(); return { x: e.clientX - s.left, y: e.clientY - s.top, W: s.width, H: s.height }; };
    const inPet = (e) => { if (!R || !R.petBox) return false; const r = R.petBox.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; return px > .12 && px < .88 && py > .05 && py < .98; };
    const endTimer = () => { clearTimeout(tm); tm = 0; };
    function lift(e) {
      if (!R || stopped || inScene || q.length || sleeping || g) return;
      const p = petRect(), P = pt(e);
      R.petBox.getAnimations().forEach(a => a.cancel());
      ['walking', 'running', 'begging', 'stretch', 'lookl', 'lookr', 'act-shake'].forEach(c => setExt(c, false));
      held = true; setExt('held', true); setEx('happy'); scene.classList.add('holding');
      const b = R.petBox.style; b.left = p.cx + 'px'; b.bottom = 'auto'; b.top = p.top + 'px'; b.transformOrigin = '50% 18%';
      g = { dx: P.x - p.cx, dy: P.y - p.top, x: p.cx, y: p.top, tx: p.cx, ty: p.top, ground: p.top, w: p.width, h: p.height, vx: 0, vy: 0, raf: 0, last: performance.now() };
      try { scene.setPointerCapture(pid); } catch (err) { /* bỏ qua */ }
      try { navigator.vibrate && navigator.vibrate(18); } catch (err) { /* bỏ qua */ }
      Stage.onVoice && Stage.onVoice('touch'); emoji(['💗'], p.cx, p.top, 1);
      const tick = (now) => {
        if (!g) return; const dt = Math.min(48, now - g.last) || 16; g.last = now;
        const ox = g.x, oy = g.y, k = 1 - Math.pow(.0009, dt / 1000);
        g.x += (g.tx - g.x) * k; g.y += (g.ty - g.y) * k;
        const vx = (g.x - ox) / dt * 16, vy = (g.y - oy) / dt * 16;      // px mỗi khung ~60fps
        g.vx += (Math.max(-1, Math.min(1, vx / 9)) - g.vx) * .22; g.vy += (Math.max(-1, Math.min(1, vy / 9)) - g.vy) * .22;
        const bs = R.petBox.style; bs.left = g.x + 'px'; bs.top = g.y + 'px';
        bs.transform = `translateX(-50%) rotate(${(g.vx * 13).toFixed(2)}deg) scale(${(1 - Math.abs(g.vx) * .03).toFixed(3)}, ${(1.03 + Math.abs(g.vy) * .03).toFixed(3)})`;
        bs.setProperty('--vx', g.vx.toFixed(3)); bs.setProperty('--vy', g.vy.toFixed(3));
        g.raf = requestAnimationFrame(tick);
      };
      g.raf = requestAnimationFrame(tick);
    }
    async function drop() {
      if (!g) return; const d = g; g = null; cancelAnimationFrame(d.raf);
      const W = scene.getBoundingClientRect().width, bs = R.petBox.style, from = d.y, dist = Math.max(0, d.ground - from);
      bs.setProperty('--vx', 0); bs.setProperty('--vy', 0);
      const xPct = Math.max(12, Math.min(88, d.x / W * 100));
      bs.left = (xPct / 100 * W) + 'px';
      if (dist > 3) await anim(R.petBox, [{ top: from + 'px', transform: bs.transform }, { top: d.ground + 'px', transform: 'translateX(-50%) rotate(0deg) scale(1,1)' }], { duration: Math.min(620, 200 + dist * .9), easing: 'cubic-bezier(.5,0,.9,.6)' });
      R.petBox.getAnimations().forEach(a => a.cancel());
      bs.left = xPct + '%'; bs.top = ''; bs.bottom = ''; bs.transformOrigin = ''; bs.transform = 'translateX(-50%)'; cur = xPct;
      held = false; setExt('held', false); scene.classList.remove('holding');
      const p = petRect(); emoji(['✨'], p.cx, p.bottom - p.height * .1, 2);
      if (dist > 3) await anim(R.petBox, [{ transform: 'translateX(-50%) scale(1.08,.86)' }, { transform: 'translateX(-50%) scale(.97,1.06)', offset: .55 }, { transform: 'translateX(-50%) scale(1,1)' }], { duration: 360, easing: 'ease-out' });
      R.petBox.getAnimations().forEach(a => a.cancel()); bs.transform = 'translateX(-50%)'; setEx('');
      pump();
    }
    scene.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || !inPet(e) || tm || g) return; pid = e.pointerId; sx = e.clientX; sy = e.clientY;
      tm = setTimeout(() => { tm = 0; lift(e); }, 380);
    });
    scene.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      if (tm) { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) endTimer(); return; }
      if (!g) return; const P = pt(e);
      g.tx = Math.max(g.w * .3, Math.min(P.W - g.w * .3, P.x - g.dx + g.w * 0)); g.ty = Math.max(-g.h * .15, Math.min(g.ground + g.h * .02, P.y - g.dy));
      if (e.cancelable) e.preventDefault();
    });
    const up = (e) => { if (e.pointerId !== pid) return; endTimer(); pid = null; if (g) { justHeld = true; setTimeout(() => { justHeld = false; }, 350); try { scene.releasePointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ } drop(); } };
    scene.addEventListener('pointerup', up); scene.addEventListener('pointercancel', up);
    scene.addEventListener('click', (e) => { if (justHeld) { e.stopPropagation(); e.preventDefault(); justHeld = false; } }, true);
    scene.addEventListener('contextmenu', (e) => { if (inPet(e)) e.preventDefault(); });
  }

  const Stage = {
    onChange: null, POS,
    mount(refs, scene, eq, state) { stop(); stRef = state; R = refs; el = scene; held = false; inScene = false; bindGrab(scene); equip = eq || {}; stopped = false; cur = 50; q = []; running = false; ext.clear(); exOverride = ''; sleeping = !!(state && state.sleeping); if (sleeping) { cur = POS.bed; R.petBox.style.left = POS.bed + '%'; bedPose(true); ext.add('curled'); } scheduleIdle(); },
    setEquip(eq) { equip = eq || {}; },
    setBedX(x) { POS.bed = x; },
    place(x) { if (!R || held) return; R.petBox.getAnimations().forEach(a => { try { a.cancel(); } catch (e) { /* bỏ qua */ } }); R.petBox.style.left = x + '%'; cur = x; },
    interact(id) { const n = decEl(id), d = INTER[id]; if (!R || !d || !n || running) return Promise.resolve(); running = true; return Promise.resolve(d.f(n)).catch(() => {}).then(() => { running = false; }); },
    play(name, variant) { if (!R) return; if (q.length > 5) q.shift(); q.push([name === 'sleep' ? 'sleep' : name, variant]); pump(); },
    // đồng bộ trạng thái ngủ/thức (kể cả khi vào lại phòng)
    syncSleep(s) { if (!R) return; if (s === sleeping) return; sleeping = s; if (!q.length && !running) { if (s) { q.push(['sleep']); } else { q.push(['wake']); } pump(); } },
    // bé chạy theo món đồ chơi vừa được ném / vẫy tới vị trí x (% bề ngang phòng); trả về true nếu bé nhận việc
    async fetchToy(x, o) {
      o = o || {}; if (!R || held || sleeping || stopped || running) return false; running = true;
      try { setEx('happy'); await walkTo(clampX(x, 10, 90), { run: !o.slow }); if (!held && !o.noJump) { await jump(petRect().height * .3, 420); } } catch (e) { /* bỏ qua */ }
      setEx(''); running = false; return true;
    },
    petX() { return cur; },
    floorY() { return R ? petRect().bottom : null; },
    setMood(m) { mood = m; },
    extras() { return [...ext]; }, ex() { return exOverride; },
    bubbleSay() { const t = R && R.bubble.dataset.say; if (t) { R.bubble.dataset.say = ''; } return t; },
    stop,
  };
  function stop() { stopped = true; clearTimeout(idleT); q = []; }
  root.Stage = Stage;
})(typeof window !== 'undefined' ? window : globalThis);
