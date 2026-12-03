/* Tranh toàn trang cho quyển sách mở đầu — phong cách MÀU NƯỚC vẽ tay: mảng màu loang, mép đậm dần như thuốc màu khô, không có nét viền.
   Không có hình người. Một vài chi tiết (mây, cây, hoa, đuôi thú, bóng bay) nhúc nhích nhẹ ở khoảng 5 khung hình/giây (CSS steps trong book.css). */
(function (root) {
  'use strict';
  const P = root.PETS;
  const FONT = 'font-family="Baloo 2, Nunito, Segoe UI, sans-serif" font-weight="800"';
  const f1 = (n) => Math.round(n * 10) / 10;

  /* màu đậm hơn ~40%: tăng độ bão hòa 1.4 lần, tối nhẹ */
  const deep = (hex) => {
    const h = hex.replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
    let r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let hh = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh /= 6; }
    s = Math.min(1, s * 1.4); l = Math.max(0, l * .94);
    const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, k = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    const x = s === 0 ? [l, l, l] : [k(hh + 1 / 3), k(hh), k(hh - 1 / 3)];
    return '#' + x.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  };
  const raw = { sky: '#cfe6f2', sun: '#fbe08a', cl: '#ffffff', hill: '#b9dcc4', b1: '#f0b9c4', b2: '#f7dc9a', b3: '#cdbfe8', shop: '#fbeccd', awn1: '#e98f86', awn2: '#fff6e4', roof: '#c9917a', door: '#8fb7c9', gr: '#f2e6cc', path: '#fff8ea', tree: '#7cc0a0', tree2: '#5faa8d', trunk: '#b58564', bush: '#6fb896', cat: '#f0b36a', cat2: '#fff3df', dog: '#d9a066', dog2: '#fff0d8', ear: '#a9703f', wall: '#f7e0d0', bun: '#eadccb', bun2: '#fff6ec', ham: '#e8b878', ham2: '#fff0d8', wood: '#e8c58a', sign: '#7a5a9a', pink: '#f4a6b8', red: '#e0524d', blue: '#3b9bb5', gold: '#ffd24d', mint: '#cfe9e4', lav: '#e2d6f5', lime: '#d8efd0', grass: '#bfe6a8', peach: '#fbe9c8' };
  const c = {}; Object.keys(raw).forEach(k => { c[k] = (k === 'cl' || k === 'awn2' || k === 'cat2' || k === 'dog2' || k === 'path') ? raw[k] : deep(raw[k]); });
  const FL = [deep('#f29bb0'), deep('#ffd45e'), '#ffffff'];

  const DEFS = `<filter id="wc" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="d"/><feMorphology in="d" operator="erode" radius="1.6" result="e"/><feComposite in="d" in2="e" operator="out" result="edge"/><feColorMatrix in="edge" type="matrix" values=".66 0 0 0 0  0 .66 0 0 0  0 0 .66 0 0  0 0 0 .7 0" result="edge2"/><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="9" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .4 .76" result="ba"/><feComposite in="d" in2="ba" operator="in" result="pig"/><feMerge><feMergeNode in="pig"/><feMergeNode in="edge2"/></feMerge></filter>
    <filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" seed="8"/><feColorMatrix type="matrix" values="0 0 0 0 .55  0 0 0 0 .5  0 0 0 0 .45  0 0 0 1.3 -.2"/></filter>`;
  const wrap = (inner) => `<svg class="scn-svg" viewBox="0 0 470 700" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>${DEFS}</defs>${inner}<rect width="470" height="700" filter="url(#paper)" opacity=".3" style="mix-blend-mode:multiply" pointer-events="none"/></svg>`;
  /* o(): một vật được "tô màu nước". cls: lớp nhúc nhích (tùy chọn) */
  const o = (inner, cls) => `<g filter="url(#wc)">${cls ? `<g class="${cls}">${inner}</g>` : inner}</g>`;

  const R = (x, y, w, h, f, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 0}" fill="${f}"/>`;
  const E = (x, y, rx, ry, f, rot) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
  const Pa = (d, f) => `<path d="${d}" fill="${f}"/>`;

  /* ---- thú cưng vẽ tay đơn giản (trang trí) ---- */
  const dog = (x, y, s, cls, v) => { const d = v ? { a: '#f7f3ec', b: '#ffffff', e: '#3b3440' } : { a: c.dog, b: c.dog2, e: c.ear }; return `<g transform="translate(${x} ${y}) scale(${s})">
    <g class="${cls ? 'tailw' : ''}">${Pa('M44 98 Q82 90 78 52 Q70 70 46 70Z', d.a)}</g>
    ${E(0, 70, 52, 58, d.a)}${E(0, 90, 32, 38, d.b)}${E(-22, 128, 16, 9, d.a)}${E(22, 128, 16, 9, d.a)}
    ${E(0, -6, 46, 42, d.a)}${v ? E(-24, -22, 13, 12, d.e) + E(30, 70, 14, 16, d.e) + E(-30, 84, 12, 14, d.e) + E(14, 54, 9, 9, d.e) : ''}${E(-40, -14, 17, 30, d.e, 12)}${E(40, -14, 17, 30, d.e, -12)}
    ${E(0, 10, 26, 19, d.b)}<g class="blk">${E(-17, -10, 5.5, 6.5, '#2e2230')}${E(17, -10, 5.5, 6.5, '#2e2230')}</g><g class="hap"><path d="M-24 -8 Q-17 -18 -10 -8 M10 -8 Q17 -18 24 -8" fill="none" stroke="#2e2230" stroke-width="3.4" stroke-linecap="round"/></g>${E(0, 2, 8, 6, '#2e2230')}${Pa('M-8 14 Q0 24 8 14 Q0 18 -8 14Z', '#8a4a4a')}${E(-28, 6, 8, 5, '#f2a0a8')}${E(28, 6, 8, 5, '#f2a0a8')}</g>`; };
  const cat = (x, y, s, cls, v) => { const k = v ? { a: '#6d7586', b: '#f4f4f6' } : { a: c.cat, b: c.cat2 }; return `<g transform="translate(${x} ${y}) scale(${s})">
    <g class="${cls ? 'tailw' : ''}">${Pa('M30 120 Q92 120 92 66 Q92 40 76 44 Q84 70 60 96 Q44 108 30 104Z', k.a)}</g>
    ${E(0, 70, 44, 52, k.a)}${E(0, 88, 26, 32, k.b)}${E(-20, 120, 14, 8, k.b)}${E(20, 120, 14, 8, k.b)}
    ${Pa('M-44 -22 L-38 -62 L-12 -40Z', k.a)}${Pa('M44 -22 L38 -62 L12 -40Z', k.a)}${Pa('M-37 -30 L-34 -52 L-20 -41Z', '#f2a0a8')}${Pa('M37 -30 L34 -52 L20 -41Z', '#f2a0a8')}
    ${E(0, -10, 45, 38, k.a)}${E(0, 2, 22, 15, k.b)}<g class="blk">${E(-17, -12, 5.5, 7, '#2e2230')}${E(17, -12, 5.5, 7, '#2e2230')}</g><g class="hap"><path d="M-24 -10 Q-17 -20 -10 -10 M10 -10 Q17 -20 24 -10" fill="none" stroke="#2e2230" stroke-width="3.4" stroke-linecap="round"/></g>${Pa('M-4 -2 L4 -2 L0 3Z', '#e0788a')}${E(-30, 0, 8, 5, '#f2a0a8')}${E(30, 0, 8, 5, '#f2a0a8')}
    ${Pa('M-12 -22 Q0 -30 12 -22 Q0 -26 -12 -22Z', c.ear)}${Pa('M-5 -34 Q0 -44 5 -34 Q0 -38 -5 -34Z', c.ear)}</g>`; };

  const rabbit = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    ${E(0, 70, 46, 54, c.bun)}${E(0, 88, 28, 34, c.bun2)}${E(-20, 122, 15, 8, c.bun)}${E(20, 122, 15, 8, c.bun)}${E(42, 104, 12, 12, c.bun2)}
    ${E(-20, -58, 12, 34, c.bun, -8)}${E(20, -58, 12, 34, c.bun, 8)}${E(-20, -56, 6, 24, '#f2a0a8', -8)}${E(20, -56, 6, 24, '#f2a0a8', 8)}
    ${E(0, -6, 42, 38, c.bun)}${E(0, 8, 22, 16, c.bun2)}${E(-15, -10, 5, 6.5, '#2e2230')}${E(15, -10, 5, 6.5, '#2e2230')}${Pa('M-4 0 L4 0 L0 5Z', '#e0788a')}${E(-28, 4, 7, 4.5, '#f2a0a8')}${E(28, 4, 7, 4.5, '#f2a0a8')}</g>`;
  const hamster = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    ${E(0, 76, 50, 48, c.ham)}${E(0, 90, 32, 32, c.ham2)}${E(-20, 122, 14, 8, c.ham2)}${E(20, 122, 14, 8, c.ham2)}
    ${E(-32, -24, 13, 13, c.ham)}${E(32, -24, 13, 13, c.ham)}${E(-32, -24, 7, 7, '#f2a0a8')}${E(32, -24, 7, 7, '#f2a0a8')}
    ${E(0, -2, 46, 36, c.ham)}${E(-24, 10, 18, 14, c.ham2)}${E(24, 10, 18, 14, c.ham2)}${E(0, 4, 14, 10, c.ham2)}${E(-16, -10, 5, 6.5, '#2e2230')}${E(16, -10, 5, 6.5, '#2e2230')}${E(0, 0, 4.5, 3.5, '#e0788a')}</g>`;
  /* thú của người chơi (bản vẽ thật của game): làm mờ nét viền để hợp tranh màu nước */
  const petC = (cfg, x, y, w, ex) => `<g class="wpet">${P.renderPet(cfg, { anim: false }).replace(/^<svg class="pet[^"]*"/, `<svg class="pet static ${ex || 'ex-happy'}" x="${x}" y="${y}" width="${w}" height="${f1(w * .8)}"`)}</g>`;

  /* ---- đồ vật cảnh ---- */
  const cloud = (x, y, s, cls) => o(`<g transform="translate(${x} ${y}) scale(${s})">${E(30, 26, 34, 16, c.cl)}${E(60, 16, 28, 18, c.cl)}${E(82, 28, 28, 13, c.cl)}</g>`, cls || 'drift');
  const tree = (x, y, s, cls) => o(`<g transform="translate(${x} ${y}) scale(${s})">${R(-6, 40, 12, 50, c.trunk)}<g class="${cls || 'sway'}">${E(0, 20, 36, 32, c.tree)}${E(-20, 34, 22, 18, c.tree2)}${E(18, 32, 22, 20, c.tree2)}</g></g>`);
  const palm = (x, y, s, flip) => o(`<g transform="translate(${x} ${y}) scale(${(flip ? -1 : 1) * s} ${s})">${Pa('M-7 130 Q0 66 5 0 L14 0 Q12 66 17 130Z', c.trunk)}<g class="sway">${[-85, -50, -15, 22, 58, 92].map((a, i) => `<path transform="translate(9 2) rotate(${a})" d="M0 0 Q30 -24 70 -4 Q36 -4 0 0Z" fill="${i % 2 ? c.tree : c.tree2}"/>`).join('')}</g></g>`);
  const bush = (x, y, s, f) => `<g transform="translate(${x} ${y}) scale(${s})">${o(E(40, 28, 46, 22, f || c.bush) + E(70, 30, 30, 18, c.tree2))}</g>`;
  const building = (x, y, w, h, f) => { let wn = ''; for (let r = 0; r < Math.floor((h - 24) / 44); r++) for (let q = 0; q < Math.floor((w - 14) / 34); q++) wn += R(x + 12 + q * 34, y + 16 + r * 44, 20, 28, '#fff2c8', 3); return o(R(x, y, w, h, f) + wn); };
  const sign = (x, y, w, h, t, fs, post) => o(`${R(x + w / 2 - 5, y + h - 2, 10, post == null ? 26 : post, c.trunk)}${R(x, y, w, h, '#fffaf0', 9)}<text x="${x + w / 2}" y="${y + h / 2 + fs * .34}" text-anchor="middle" ${FONT} font-size="${fs}" fill="#4a3a58">${t}</text>`);
  const flowers = (x, y, cls) => o([0, 20, 40].map((dx, i) => `<g transform="translate(${x + dx} ${y - (i % 2) * 8})">${R(-1.5, 0, 3, 20, c.tree2)}<g class="${cls || (i === 1 ? 'sway2' : 'sway')}">${[0, 72, 144, 216, 288].map(a => E(0, -6, 4.5, 6.5, FL[i], a)).join('')}${E(0, 0, 3.4, 3.4, c.gold)}</g></g>`).join(''));
  const heart = (x, y, s, f, cls) => o(`<g transform="translate(${x} ${y}) scale(${s})">${Pa('M0 30 C-34 6 -26 -22 -10 -22 C-3 -22 0 -16 0 -12 C0 -16 3 -22 10 -22 C26 -22 34 6 0 30Z', f)}${E(-10, -8, 4, 6, '#fff', -30)}</g>`, cls || 'bob');
  let bfn = 0;
  const butterfly = (x, y, f) => `<g class="fly f${(bfn++ % 3) + 1}">` + o(`<g transform="translate(${x} ${y})"><g class="flap">${E(-8, -3, 9, 7, f, -20)}${E(8, -3, 9, 7, f, 20)}${E(-6, 6, 6, 5, f, 20)}${E(6, 6, 6, 5, f, -20)}</g>${R(-1.2, -6, 2.4, 14, '#4a3a58', 1)}</g>`) + '</g>';
  const shopBody = (x, y, w) => { const k = w / 220; return `<g transform="translate(${x} ${y}) scale(${k})">${o(R(0, 36, 220, 190, c.shop) + Pa('M-8 40 L110 -6 L228 40Z', c.roof) + [0, 1, 2, 3].map(i => Pa(`M${i * 55} 36 h55 v34 q-27.5 14 -55 0Z`, i % 2 ? c.awn2 : c.awn1)).join('') + R(18, 100, 70, 126, c.door, 35) + R(110, 90, 92, 72, '#fff2c8', 8) + E(78, 170, 4, 4, c.gold))}</g>`; };

  const S = {};
  S.street = () => wrap(`${R(0, 0, 470, 700, c.sky)}${o(E(388, 96, 34, 34, c.sun), 'pulse')}${cloud(34, 66, 1)}${cloud(196, 138, .8, 'drift2')}${cloud(318, 34, .7)}
    ${o(Pa('M0 330 Q90 262 180 316 T360 306 T470 290 V430 H0Z', c.hill))}${building(8, 196, 112, 172, c.b1)}${building(126, 164, 100, 204, c.b2)}${building(232, 222, 100, 146, c.b3)}${tree(430, 296, 1)}${tree(358, 312, .8, 'sway2')}
    ${o(R(0, 366, 470, 334, c.gr))}${o(Pa('M-20 700 C60 600 190 650 220 548 S320 470 350 452 L420 462 C360 530 310 570 300 630 C284 690 130 728 0 724Z', c.path))}
    ${shopBody(250, 214, 210)}${o(rabbit(284, 326, .5))}${o(hamster(352, 336, .46))}${palm(60, 424, 1.1)}${bush(200, 392, .9)}${bush(30, 470, 1.1, c.tree)}${flowers(400, 470)}${flowers(60, 480, 'sway2')}
    ${o(dog(130, 398, .74, 1))}${o(cat(290, 414, .66, 1))}${butterfly(240, 300, deep('#f6a0b8'))}`);
  S.think = () => wrap(`${R(0, 0, 470, 700, c.wall)}${R(0, 500, 470, 200, c.wood)}<path d="M0 560 H470 M0 620 H470 M0 680 H470" stroke="#a56f4f" stroke-width="2" opacity=".3"/>
    ${o(R(290, 90, 150, 190, '#e8a95e', 10) + R(300, 100, 130, 170, '#bfe3f0') + R(360, 100, 10, 170, '#e8a95e') + R(300, 175, 130, 10, '#e8a95e') + E(400, 140, 12, 12, c.sun))}
    ${o(Pa('M270 80 H300 Q292 180 304 290 H270Z M470 80 H440 Q448 180 436 290 H470Z', c.pink))}
    ${o(R(50, 470, 190, 90, c.red, 30) + R(34, 400, 60, 140, deep('#d4453f'), 26) + R(196, 400, 60, 140, deep('#d4453f'), 26) + R(70, 396, 150, 110, deep('#e0605a'), 28))}${o(E(170, 640, 130, 30, '#f2a64d') + E(170, 640, 100, 20, '#ffe9a8'))}
    ${o(`<g transform="translate(52 0)">${E(150, 360, 9, 9, '#fff')}${E(130, 336, 14, 14, '#fff')}${Pa('M18 150 Q10 70 80 60 Q100 20 170 32 Q250 10 280 60 Q344 80 330 150 Q340 230 270 250 Q240 290 180 280 Q110 300 70 250 Q8 240 18 150Z', '#fff')}</g>`, 'bob')}
    ${o(cat(172, 112, .66, 1))}${o(dog(296, 108, .66, 1))}${bush(370, 560, 1.2, c.tree)}`);
  S.shopfront = () => wrap(`${R(0, 0, 470, 700, c.sky)}${cloud(40, 40, 1)}${cloud(300, 80, .8, 'drift2')}${o(Pa('M0 330 Q100 260 200 320 T400 300 L470 300 V430 H0Z', c.hill))}
    ${R(0, 470, 470, 230, c.gr)}${o(Pa('M60 700 C110 640 170 600 200 560 L330 560 C320 620 290 660 300 700Z', c.path))}
    ${shopBody(20, 120, 430)}${o(R(48, 304, 172, 130, '#fff2c8', 10))}<clipPath id="wclip"><rect x="48" y="304" width="172" height="96"/></clipPath><g clip-path="url(#wclip)">${o(cat(100, 384, .6, 1))}${o(dog(176, 374, .56, 1))}</g>${o(R(36, 398, 196, 38, deep('#c98f6a'), 8) + R(30, 391, 208, 14, deep('#e0b07a'), 6))}
    ${palm(442, 400, 1.2, true)}${bush(10, 470, 1.1, c.tree)}${flowers(60, 570)}${flowers(330, 600, 'sway2')}
    ${o(`<g transform="translate(246 346)">${Pa('M0 0 q20 -14 40 0 v18 h-40Z', c.gold)}${E(20, 22, 5, 5, c.gold)}</g>`, 'bob')}${sign(300, 40, 150, 40, 'Leng keng!', 20)}${butterfly(330, 520, deep('#f6a0b8'))}`);
  S.hall = () => wrap(`${R(0, 0, 470, 700, c.mint)}${R(0, 470, 470, 30, c.wood)}${R(0, 500, 470, 200, '#f2d9a0')}<path d="M0 560 H470 M0 620 H470 M0 680 H470" stroke="#d9b574" stroke-width="2" opacity=".6"/>
    ${o(R(110, 36, 250, 52, c.sign, 10) + `<text x="235" y="71" text-anchor="middle" ${FONT} font-size="22" fill="#fff3c4">Tiệm Thú Cưng Bé Nhỏ</text>`)}
    ${o(Pa('M62 560 V360 Q62 250 142 250 Q222 250 222 360 V560Z', deep('#ffe3b0')))}${o(Pa('M248 560 V360 Q248 250 328 250 Q408 250 408 360 V560Z', deep('#d9e6ff')))}${o(`<path d="M62 560 V360 Q62 250 142 250 Q222 250 222 360 V560Z" fill="#ffffff" fill-opacity=".5" stroke="#ffffff" stroke-opacity=".85" stroke-width="12"/><path d="M71 560 V360 Q71 259 142 259 Q213 259 213 360 V560Z" fill="none" stroke="#a8643c" stroke-opacity=".38" stroke-width="5" stroke-dasharray="9 7" stroke-linecap="round" transform="translate(0 1.2)"/><path d="M71 560 V360 Q71 259 142 259 Q213 259 213 360 V560Z" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-dasharray="9 7" stroke-linecap="round"/>`, 'dg g0')}${o(`<path d="M248 560 V360 Q248 250 328 250 Q408 250 408 360 V560Z" fill="#ffffff" fill-opacity=".5" stroke="#ffffff" stroke-opacity=".85" stroke-width="12"/><path d="M257 560 V360 Q257 259 328 259 Q399 259 399 360 V560Z" fill="none" stroke="#a8643c" stroke-opacity=".38" stroke-width="5" stroke-dasharray="9 7" stroke-linecap="round" transform="translate(0 1.2)"/><path d="M257 560 V360 Q257 259 328 259 Q399 259 399 360 V560Z" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-dasharray="9 7" stroke-linecap="round"/>`, 'dg g1')}
    ${o(dog(142, 392, .86, 1), 'pd')}${o(cat(328, 402, .8, 1), 'pc')}${bush(190, 500, .8, c.tree)}
    ${sign(82, 508, 120, 36, 'Khu Chó', 19)}${sign(268, 508, 120, 36, 'Khu Mèo', 19)}${heart(235, 330, .8, deep('#f29bb0'))}`);
  S.cages = (zone) => wrap(`${R(0, 0, 470, 700, zone === 'cat' ? c.lav : c.lime)}${R(0, 640, 470, 60, c.wood)}${sign(110, 20, 250, 48, zone === 'cat' ? 'Khu Mèo' : 'Khu Chó', 26, 0)}${palm(26, 90, .7)}${palm(448, 90, .7, true)}`);
  S.how1 = (cfg) => wrap(`${R(0, 0, 470, 700, c.sky)}${cloud(40, 70, 1)}${cloud(320, 120, .8, 'drift2')}${o(Pa('M0 360 Q100 300 220 350 T470 330 V460 H0Z', c.hill))}${o(R(0, 430, 470, 270, c.grass))}${tree(60, 330, 1.3)}${tree(420, 340, 1.1, 'sway2')}
    ${heart(80, 270, 1.5, deep('#e8a95e'), 'bob')}${heart(390, 270, 1.5, deep('#6fc2d6'), 'bob2')}${o(`<path d="M80 310 Q130 380 200 420 M390 310 Q340 380 270 420" stroke="#7a5a6a" stroke-width="2" fill="none" opacity=".5"/>`)}
    ${petC(cfg, 150, 350, 170)}${flowers(60, 485)}${flowers(380, 490, 'sway2')}${heart(235, 310, 1.1, deep('#f4a6b8'), 'bob')}`);
  S.how2 = (cfg) => wrap(`${R(0, 0, 470, 700, c.wall)}${o(R(0, 470, 470, 230, c.grass))}${cloud(40, 70, 1)}${cloud(300, 100, .9, 'drift2')}
    ${o(R(34, 190, 170, 60, '#fff', 12) + `<text x="119" y="216" text-anchor="middle" ${FONT} font-size="17" fill="#4a3a58">Quản gia bụng</text><text x="119" y="236" text-anchor="middle" ${FONT} font-size="13" fill="#7b6a7c">ăn · uống · tắm</text>`)}
    ${o(R(266, 190, 170, 60, '#fff', 12) + `<text x="351" y="216" text-anchor="middle" ${FONT} font-size="17" fill="#4a3a58">Bạn đồng hành</text><text x="351" y="236" text-anchor="middle" ${FONT} font-size="13" fill="#7b6a7c">chơi · ôm · ngủ</text>`)}
    ${o(`<g transform="translate(30 350)">${Pa('M0 40 H110 L96 100 H14Z', c.red)}${E(55, 40, 55, 14, deep('#c63f3b'))}${E(35, 36, 6, 6, '#8a5a2c')}${E(58, 40, 6, 6, '#9a6a38')}${E(78, 36, 6, 6, '#8a5a2c')}</g>`, 'bob')}
    ${heart(380, 370, 1.6, deep('#f4a6b8'), 'bob2')}${petC(cfg, 150, 320, 190)}${flowers(30, 495)}${flowers(410, 495, 'sway2')}`);
  S.role = (cfg) => wrap(`${R(0, 0, 470, 700, c.sky)}${cloud(34, 56, 1)}${cloud(300, 90, .8, 'drift2')}${o(R(0, 400, 470, 300, c.grass))}${tree(40, 300, 1.2)}${tree(436, 310, 1.1, 'sway2')}${petC(cfg, 130, 330, 210)}${flowers(40, 480)}${flowers(380, 486, 'sway2')}${butterfly(120, 330, deep('#f6a0b8'))}`);
  S.counter = () => wrap(`${R(0, 0, 470, 700, '#f6e6cf')}${R(0, 520, 470, 180, c.wood)}<path d="M0 580 H470 M0 640 H470" stroke="#a56f4f" stroke-width="2" opacity=".3"/>
    ${o(R(60, 120, 350, 14, c.trunk, 4) + R(60, 260, 350, 14, c.trunk, 4))}
    ${o(`<g transform="translate(80 60)">${R(0, 20, 60, 50, c.blue, 8)}${E(30, 16, 12, 12, c.blue)}</g><g transform="translate(180 70)">${E(30, 36, 28, 28, c.red)}</g><g transform="translate(290 56)">${R(0, 14, 70, 56, deep('#f4c542'), 8)}</g>`, 'bob')}
    ${o(`<g transform="translate(90 200)">${Pa('M0 30 H70 L62 66 H8Z', '#8fd6f5')}</g><g transform="translate(220 196)">${E(32, 34, 28, 28, deep('#8a6fd6'))}</g><g transform="translate(320 204)">${R(0, 12, 60, 54, '#fff6e0', 8)}${E(30, 40, 10, 10, deep('#f29bb0'))}</g>`, 'bob2')}
    ${o(R(40, 420, 390, 150, deep('#c98f6a'), 16) + R(30, 410, 410, 26, deep('#e0b07a'), 10))}${o(E(235, 404, 26, 7, '#fff2c8') + Pa('M220 400 q15 -28 30 0Z', c.gold) + E(235, 374, 4, 4, c.gold), 'bob')}
    ${o(cat(130, 392, .52, 1))}${o(dog(340, 396, .5, 1))}${bush(30, 470, 1, c.tree)}${flowers(380, 480, 'sway2')}${butterfly(250, 330, deep('#f6a0b8'))}`);
  S.play = (zone) => wrap(`${R(0, 0, 470, 700, c.sky)}${o(E(110, 92, 30, 30, c.sun), 'pulse')}${cloud(220, 60, 1)}${cloud(330, 150, .7, 'drift2')}${o(Pa('M0 330 Q100 270 220 320 T470 300 V440 H0Z', c.hill))}${tree(60, 300, 1.2)}${tree(420, 310, 1.1, 'sway2')}
    ${o(R(0, 430, 470, 270, c.grass))}
    ${o(dog(150, 380, .8, 1))}${o(cat(330, 392, .7, 1))}${o(cat(78, 416, .42, 1, 1))}${o(dog(392, 422, .4, 1, 1))}
    ${o(E(235, 462, 22, 22, c.red) + `<path d="M213 462 Q235 450 257 462" stroke="#fff" stroke-width="4" fill="none"/>`, 'bob')}${flowers(150, 490)}${flowers(330, 490, 'sway2')}${butterfly(250, 340, deep('#f6a0b8'))}${butterfly(80, 380, deep('#ffd45e'))}`);
  S.write = () => wrap(`${R(0, 0, 470, 700, c.wood)}<g>${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 90} H470" stroke="#c9a05a" stroke-width="3" opacity=".45"/>`).join('')}</g>
    <g transform="translate(0 -110)">${o(Pa('M60 300 L235 270 L410 300 L410 560 L235 590 L60 560Z', '#fffdf5') + Pa('M235 270 L235 590', 'none') + `<path d="M235 272 V588" stroke="#d9b98a" stroke-width="3"/>` + `<path d="M100 340 H215 M100 380 H215 M100 420 H215 M255 340 H370 M255 380 H370 M255 420 H370" stroke="#b9c8e0" stroke-width="3"/>`)}
    ${o(`<g transform="translate(300 450)">${Pa('M0 0 l20 -80 l12 4 l-14 80Z', '#4a7fd0')}${Pa('M0 0 l-4 14 l12 -8Z', '#35303f')}</g>`, 'bob')}</g>
    ${o(R(70, 90, 60, 70, '#35303f', 12) + R(80, 70, 40, 24, '#4a3a58', 6) + `<path d="M120 80 q60 -70 90 -50 q-30 10 -60 60Z" fill="#f4a6b8"/>`, 'bob2')}${bush(360, 80, .9, c.tree)}${flowers(30, 660)}`);
  S.desk = () => wrap(`${R(0, 0, 470, 700, c.wood)}<g>${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 90} H470" stroke="#c9a05a" stroke-width="3" opacity=".45"/>`).join('')}</g>${bush(380, 40, .8, c.tree)}${flowers(30, 660)}`);

  /* Trang kiếm xu: giấc mơ kho báu, phong cách màu nước */
  S.how3 = (cfg) => wrap(`${R(0, 0, 470, 700, deep('#cdbfe8'))}${o(R(0, 250, 470, 260, deep('#f7dc9a')))}${o(R(0, 360, 470, 160, deep('#f0b9c4')))}
    ${o(E(385, 96, 40, 40, c.sun), 'pulse')}${o(E(150, 70, 5, 5, '#fff8e0'), 'pulse')}${o(E(250, 120, 4, 4, '#fff8e0'), 'pulse2')}${o(E(60, 150, 4, 4, '#fff8e0'), 'pulse')}${o(E(320, 200, 4, 4, '#fff8e0'), 'pulse2')}
    ${cloud(30, 90, 1)}${cloud(280, 180, .85, 'drift2')}${cloud(60, 270, .7)}
    ${o(R(0, 480, 470, 220, c.grass))}
    ${heart(82, 250, 1.6, deep('#f29bb0'), 'bob')}${o('<path d="M82 282 Q96 340 110 420" stroke="#a88a98" stroke-width="2" fill="none" opacity=".6"/>')}
    ${o(`<g transform="translate(352 250)">${R(0, 14, 64, 54, deep('#8a6fd6'), 8)}${R(26, 14, 12, 54, '#fff6e4')}${R(-4, 4, 72, 16, deep('#8a6fd6'), 6)}${E(24, -2, 12, 8, '#fff6e4', -20)}${E(42, -2, 12, 8, '#fff6e4', 20)}</g>`, 'bob2')}${o('<path d="M384 322 Q380 380 372 430" stroke="#a88a98" stroke-width="2" fill="none" opacity=".6"/>')}
    ${o(`<g transform="translate(250 190)">${Pa('M0 44 L7 8 L22 26 L32 2 L42 26 L57 8 L64 44Z', c.gold)}${R(0, 40, 64, 10, deep('#e0a020'), 4)}</g>`, 'bob')}
    ${o(R(78, 450, 314, 100, deep('#c98f6a'), 16) + R(68, 436, 334, 30, deep('#e0b07a'), 12) + E(235, 482, 15, 15, c.gold))}
    ${[[118, 440, 20], [160, 430, 22], [210, 428, 20], [262, 430, 22], [312, 432, 20], [352, 440, 20], [186, 412, 18], [286, 412, 18]].map(([x, y, r], i) => o(E(x, y, r, r, c.gold) + E(x, y, r * .55, r * .55, deep('#e0a020')), i % 3 === 0 ? 'bob' : i % 3 === 1 ? 'bob2' : '')).join('')}
    ${petC(cfg, 142, 292, 190)}
    ${flowers(34, 560)}${flowers(396, 566, 'sway2')}${butterfly(120, 330, deep('#f6a0b8'))}`);

  root.SCN = { S, sign, wrap, c };
})(typeof window !== 'undefined' ? window : globalThis);
