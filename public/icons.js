/* Bộ icon riêng của game (thay emoji của hệ điều hành): viền nâu, kiểu kẹo thạch 3D (filter icoJelly).
   Dùng:  ICON.svg('feed')  hoặc đặt emoji trong chữ, bộ quan sát DOM sẽ tự đổi emoji → icon của game. */
(function (root) {
  'use strict';
  const O = '#4a2c2a';
  const S = (w) => `stroke="${O}" stroke-width="${w || 3}" stroke-linejoin="round" stroke-linecap="round"`;
  const sh = (d, f, w) => `<path d="${d}" fill="${f}" ${S(w)}/><path d="${d}" fill="url(#dcOv)"/>`;
  const circ = (cx, cy, r, f, w) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${S(w)}/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#dcOv)"/>`;
  const ell = (cx, cy, rx, ry, f, w) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${S(w)}/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#dcOv)"/>`;
  const rect = (x, y, w, h, r, f, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${S(sw)}/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#dcOv)"/>`;
  // gộp nhiều hình thành một khối chỉ có viền ngoài
  const uni = (parts, f) => parts.map(p => p.replace('/>', ` fill="${O}" stroke="${O}" stroke-width="3.8" stroke-linejoin="round"/>`)).join('') + parts.map(p => p.replace('/>', ` fill="${f}"/>`)).join('') + parts.map(p => p.replace('/>', ' fill="url(#dcOv)"/>')).join('');
  const hl = (d, c) => `<path d="${d}" stroke="${c || '#fff'}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".75"/>`;

  const I = {
    broom: () => sh('M14 44 L14 30 C7.2 28.2 7 20.2 11.2 19.6 C13.9 19.3 15.2 23.4 16 26 L16 10 C16 6 21 6 21 10 L21 22 L22 6 C22 2 27 2 27 6 L27 22 L29 9 C29 5 34 6 34 10 L32 24 L34.3 14.8 C35.8 11.8 39.2 13.4 38.6 17.2 L36 34 L36 44Z', '#ffd24d') + `<path d="M14 40 H36" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/><path d="M6 8 l1.4 3.2 3.2 1.4 -3.2 1.4 -1.4 3.2 -1.4 -3.2 -3.2 -1.4 3.2 -1.4z" fill="#fff" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>`,
    flame: () => sh('M24 4 C27 12 38 17 38 29 C38 38 31 44 24 44 C17 44 10 38 10 29 C10 23 14 19 17 15 C17 20 20 22 22 22 C20 15 21 9 24 4Z', '#ff8a3d') + sh('M24 22 C26 27 31 29 31 34 C31 39 27 42 24 42 C21 42 17 39 17 34 C17 30 21 27 24 22Z', '#ffd24d', 2.4),
    camera: () => rect(5, 14, 38, 28, 7, '#9fc9d9') + sh('M15 14 L18 8 H30 L33 14Z', '#7bb8e8', 2.6) + circ(24, 28, 9, '#fff6e0') + circ(24, 28, 5, '#6aa6c8', 2.4) + circ(37, 20, 2, '#ff8fa3', 1.6),
    drop: () => sh('M24 5 C24 5 9 22 9 31 A15 15 0 0 0 39 31 C39 22 24 5 24 5Z', '#5fb3e8') + hl('M16 31 q0 -7 6 -12'),
    heart: () => sh('M24 42 C6 30 6 12 17 10 C21 9.5 24 12 24 15 C24 12 27 9.5 31 10 C42 12 42 30 24 42Z', '#f4607e') + hl('M13 17 q2 -4 6 -4'),
    star: () => sh('M24 5 L29.5 17.5 L43 18.5 L32.8 27.5 L36 41 L24 34 L12 41 L15.2 27.5 L5 18.5 L18.5 17.5Z', '#ffd24d') + hl('M20 16 l4 -7', '#fff'),
    sparkle: () => sh('M24 5 Q26 21 43 24 Q26 27 24 43 Q22 27 5 24 Q22 21 24 5Z', '#ffe07a') + `<path d="M38 6 q1 4 5 5 q-4 1 -5 5 q-1 -4 -5 -5 q4 -1 5 -5Z" fill="#fff" ${S(2)}/>`,
    coin: () => circ(24, 24, 18, '#ffd24d') + `<circle cx="24" cy="24" r="11" fill="#f0b02a" stroke="${O}" stroke-width="2.4"/>` + `<path d="M24 17 v14 M19.5 21 h9 M19.5 27 h9" stroke="${O}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>` + hl('M13 17 q3 -5 8 -6'),
    feed: () => `<path d="M10 24 Q10 9 24 9 Q38 9 38 24Z" fill="#b0773f" ${S()}/>` + [[17, 17], [24, 13], [31, 17], [21, 21], [28, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#8a5a2c" stroke="${O}" stroke-width="1.6"/>`).join('') + sh('M5 24 H43 Q41 41 24 41 Q7 41 5 24Z', '#e0524d'),
    treat: () => circ(24, 24, 18, '#e2a65c') + [[17, 17, 3], [30, 18, 3], [20, 30, 3], [32, 31, 2.6], [25, 24, 2.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6a3f26"/>`).join('') + hl('M12 18 q2 -5 7 -7'),
    water: () => I.drop(),
    bath: () => sh('M5 24 H43 V29 Q43 40 32 40 H16 Q5 40 5 29Z', '#8fd6f5') + `<path d="M12 40 v4 M36 40 v4" ${S(3.5)}/>` + [[14, 15, 5.5], [26, 11, 7], [37, 17, 4.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${O}" stroke-width="1.6"/><path d="M${x - r * .45} ${y - r * .1} q.6 -${r * .5} ${r * .6} -${r * .5}" stroke="#9fd0e6" stroke-width="1.8" fill="none" stroke-linecap="round"/>`).join(''),
    brush: () => rect(5, 7, 38, 15, 7, '#8a6fd6') + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${8 + i * 6.2}" y="22" width="4" height="17" rx="2" fill="#fff6e0" stroke="${O}" stroke-width="1.6"/>`).join('') + hl('M10 12 h14'),
    pate: () => `<path d="M8 13 H40 V38 Q40 43 35 43 H13 Q8 43 8 38Z" fill="#f4a6b8" ${S()}/><path d="M8 13 H40 V38 Q40 43 35 43 H13 Q8 43 8 38Z" fill="url(#dcOv)"/><ellipse cx="24" cy="13" rx="16" ry="5" fill="#d6dce8" ${S(2.8)}/><path d="M17 28 q7 -7 14 0 q-7 7 -14 0Z M31 28 l5 -4 v8Z" fill="#fff" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>`,
    bone: () => `<g transform="rotate(-38 24 24)">` + uni(['<rect x="9" y="19" width="30" height="10" rx="3"/>', '<circle cx="9" cy="17" r="6"/>', '<circle cx="9" cy="31" r="6"/>', '<circle cx="39" cy="17" r="6"/>', '<circle cx="39" cy="31" r="6"/>'], '#fff6e0') + '</g>',
    milk: () => uni(['<rect x="16" y="9" width="16" height="9" rx="3"/>', '<path d="M13 17 H35 V40 Q35 44 31 44 H17 Q13 44 13 40Z"/>'], '#fff') + `<rect x="15" y="4" width="18" height="8" rx="3" fill="#8fd6f5" stroke="${O}" stroke-width="1.8"/><rect x="13.5" y="26" width="21" height="9" fill="#f4a6b8" stroke="${O}" stroke-width="2.4"/>` + hl('M18 20 v5', '#9fd0e6'),
    tuna: () => `<path d="M8 15 H40 V38 Q40 43 35 43 H13 Q8 43 8 38Z" fill="#8fb8e8" ${S()}/><path d="M8 15 H40 V38 Q40 43 35 43 H13 Q8 43 8 38Z" fill="url(#dcOv)"/><ellipse cx="24" cy="15" rx="16" ry="5" fill="#d6dce8" ${S(2.8)}/><path d="M16 29 q8 -8 16 0 q-8 8 -16 0Z" fill="#fff" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="29" cy="28" r="1.6" fill="${O}"/>`,
    cake: () => sh('M8 26 H40 V38 Q40 43 35 43 H13 Q8 43 8 38Z', '#f9d9b8') + sh('M8 26 Q8 17 24 17 Q40 17 40 26 Q34 30 30 26 Q24 31 18 26 Q12 30 8 26Z', '#ff9ab8') + `<path d="M24 17 v-5" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/><circle cx="24" cy="10" r="3.4" fill="#e0524d" stroke="${O}" stroke-width="2.4"/>`,
    coconut: () => circ(24, 27, 15, '#8a5a3a') + `<path d="M13 24 Q24 12 35 24" stroke="#fff6e0" stroke-width="1.8" fill="none" opacity=".6"/><circle cx="19" cy="28" r="2" fill="${O}"/><circle cx="29" cy="28" r="2" fill="${O}"/><path d="M23 33 q2 2 4 0" stroke="${O}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M30 12 L38 3" stroke="#e0524d" stroke-width="2.2" stroke-linecap="round"/>`,
    pantry: () => `<path d="M10 14 H38 L41 40 Q24 45 7 40Z" fill="#f2a64d" ${S()}/><path d="M10 14 H38 L41 40 Q24 45 7 40Z" fill="url(#dcOv)"/><path d="M10 14 Q24 6 38 14 V19 H10Z" fill="#fff6e0" ${S(2.8)}/><circle cx="24" cy="30" r="7.5" fill="#fff6e0" stroke="${O}" stroke-width="1.6"/><path d="M20 30 q4 -5 8 0 q-4 5 -8 0Z" fill="#e0524d"/>`,
    play: () => circ(24, 24, 18, '#e0524d') + `<path d="M8 19 Q24 31 40 19 M9 32 Q24 21 39 32" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>` + hl('M14 14 q3 -4 8 -5'),
    cuddle: () => I.heart(),
    walk: () => ell(24, 31, 10.5, 9, '#f28c3c') + [[10, 21, 4.8], [18.5, 12, 4.8], [29.5, 12, 4.8], [38, 21, 4.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f28c3c" ${S(2.6)}/>`).join(''),
    bulb: () => `<g stroke="${O}" stroke-width="2.4" stroke-linecap="round"><path d="M24 3 v4 M8 9 l3 3 M40 9 l-3 3 M3 22 h4 M41 22 h4"/></g>` + sh('M24 9 C14 9 10 17 14 24 C16 27 17 29 17 32 H31 C31 29 32 27 34 24 C38 17 34 9 24 9Z', '#ffe27a') + sh('M18 33 H30 V39 Q30 42 24 42 Q18 42 18 39Z', '#c9c2b8') + hl('M17 16 q2 -4 6 -4'),
    bulboff: () => sh('M24 9 C14 9 10 17 14 24 C16 27 17 29 17 32 H31 C31 29 32 27 34 24 C38 17 34 9 24 9Z', '#cfd3dc') + sh('M18 33 H30 V39 Q30 42 24 42 Q18 42 18 39Z', '#a8a2b4') + hl('M17 16 q2 -4 6 -4', '#fff'),
    lock: () => `<path d="M16 21 V15 A8 8 0 0 1 32 15 V21" fill="none" stroke="${O}" stroke-width="3.4" stroke-linecap="round"/>` + sh('M10 21 H38 V40 Q38 43 35 43 H13 Q10 43 10 40Z', '#ffc94a') + `<circle cx="24" cy="31" r="3.2" fill="${O}"/><path d="M24 33 V37" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>`,
    sleep: () => sh('M31 5 A19 19 0 1 0 43 32 A15 15 0 0 1 31 5Z', '#ffd24d') + `<path d="M33 10 h8 l-8 8 h8" stroke="${O}" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`,
    wake: () => [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M24 5 v6" transform="rotate(${a} 24 24)" stroke="${O}" stroke-width="4.2" stroke-linecap="round"/><path d="M24 5 v6" transform="rotate(${a} 24 24)" stroke="#f2a03d" stroke-width="2" stroke-linecap="round"/>`).join('') + circ(24, 24, 11, '#ffd24d'),
    shop: () => sh('M8 16 H40 L38 43 H10Z', '#f4a6b8') + `<path d="M17 17 V13 A7 7 0 0 1 31 13 V17" stroke="${O}" stroke-width="2.2" fill="none" stroke-linecap="round"/><g fill="#fff6e0"><ellipse cx="24" cy="32" rx="6" ry="4.6"/><circle cx="16.5" cy="26" r="2.4"/><circle cx="21.5" cy="22.5" r="2.4"/><circle cx="26.5" cy="22.5" r="2.4"/><circle cx="31.5" cy="26" r="2.4"/></g>`,
    dress: () => sh('M18 5 H30 L29 14 Q36 18 40 43 H8 Q12 18 19 14Z', '#f28cb4') + `<path d="M17 24 Q24 29 31 24" stroke="${O}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` + rect(15, 21, 18, 5, 2, '#fff6e0', 2),
    bed: () => rect(5, 22, 38, 15, 5, '#f28cb4') + rect(5, 14, 12, 12, 5, '#fff6e0') + rect(5, 36, 5, 5, 1.5, '#c97f45', 2.4) + rect(38, 36, 5, 5, 1.5, '#c97f45', 2.4) + rect(19, 17, 22, 8, 4, '#ffd24d', 2.4),
    keyboard: () => rect(4, 13, 40, 24, 6, '#8a6fd6') + [[9, 18], [16, 18], [23, 18], [30, 18], [12, 25]].map(([x, y]) => rect(x, y, 5, 4.5, 1.2, '#fff6e0', 1.6)).join('') + rect(19, 29, 15, 4.5, 1.5, '#fff6e0', 1.6) + rect(35, 25, 5, 4.5, 1.2, '#fff6e0', 1.6) + rect(35, 18, 5, 4.5, 1.2, '#fff6e0', 1.6),
    wear: () => sh('M16 5 Q24 12 32 5 L44 13 L38 22 L34 19 V42 H14 V19 L10 22 L4 13Z', '#4aa3e8') + `<path d="M16 5 Q24 12 32 5" stroke="${O}" stroke-width="1.8" fill="#fff6e0"/>`,
    mission: () => rect(9, 8, 30, 36, 5, '#fff6e0') + rect(17, 3, 14, 9, 3, '#ffd24d') + `<path d="M15 21 l4 4 l7 -8" stroke="#4aa85a" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 34 H33 M29 24 H33" stroke="#b9a3a3" stroke-width="1.8" stroke-linecap="round"/>`,
    game: () => sh('M9 14 H39 Q46 14 45 26 L42 38 Q40 43 35 40 L31 33 H17 L13 40 Q8 43 6 38 L3 26 Q2 14 9 14Z', '#8a6fd6') + `<path d="M13 23 h9 M17.5 18.5 v9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>` + `<circle cx="32" cy="22" r="3.2" fill="#ffd24d" stroke="${O}" stroke-width="2"/><circle cx="38" cy="27" r="3.2" fill="#f4607e" stroke="${O}" stroke-width="2"/>`,
    home: () => sh('M9 22 V42 H39 V22', '#fff6e0') + `<path d="M9 22 V42 H39 V22 L24 10Z" fill="#fff6e0" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 22 V42 H39 V22 L24 10Z" fill="url(#dcOv)"/>` + sh('M3 25 L24 6 L45 25Z', '#e0524d') + rect(19, 29, 10, 13, 2.5, '#c97f45', 2.6) + `<rect x="31" y="26" width="5" height="5" rx="1" fill="#8fd6f5" stroke="${O}" stroke-width="2"/>`,
    gift: () => rect(8, 21, 32, 22, 3, '#f4a6b8') + rect(5, 14, 38, 9, 3, '#e0524d') + `<rect x="21.5" y="14" width="5" height="29" fill="#ffd24d" stroke="${O}" stroke-width="2.2"/><path d="M24 14 C16 4 9 8 14 13 Z M24 14 C32 4 39 8 34 13 Z" fill="#ffd24d" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>`,
    bowl: () => I.feed(),
    toy: () => circ(24, 24, 18, '#8a6fd6') + `<path d="M9 19 Q24 9 39 21 M7 28 Q24 17 41 30 M13 38 Q25 28 36 14" stroke="#cdb8f0" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
    bubbles: () => [[15, 29, 9], [31, 31, 7], [27, 14, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#cdeefb" stroke="${O}" stroke-width="1.7"/><path d="M${x - r * .5} ${y - r * .1} q.8 -${r * .6} ${r * .7} -${r * .5}" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>`).join(''),
    mood: () => circ(24, 24, 18, '#ffd24d') + `<ellipse cx="17" cy="21" rx="2.6" ry="3.4" fill="${O}"/><ellipse cx="31" cy="21" rx="2.6" ry="3.4" fill="${O}"/><path d="M15 30 Q24 39 33 30" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="12" cy="29" rx="3" ry="2" fill="#ff8aa0" opacity=".6"/><ellipse cx="36" cy="29" rx="3" ry="2" fill="#ff8aa0" opacity=".6"/>`,
    energy: () => sh('M27 4 L10 27 H22 L19 44 L38 19 H26Z', '#ffd24d'),
    tree: () => rect(21, 28, 7, 15, 2, '#a56f4f', 2.6) + circ(24, 20, 13, '#6cc57a') + circ(15, 29, 8, '#4bb08f', 2.6) + circ(34, 28, 8, '#4bb08f', 2.6),
    leaf: () => sh('M8 40 C6 18 20 6 42 6 C42 28 30 42 8 40Z', '#6cc57a') + `<path d="M10 38 Q22 26 34 14" stroke="${O}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    key: () => circ(15, 18, 10, '#ffd24d') + `<circle cx="15" cy="18" r="3.4" fill="#fff6e0" stroke="${O}" stroke-width="2.2"/>` + sh('M22 24 L42 44 M34 36 l5 -5 M39 41 l4 -4', 'none', 5).replace('fill="none"', 'fill="none"'),
    chili: () => sh('M30 8 C40 10 42 22 34 32 C28 40 16 44 8 42 C14 36 20 30 22 22 C23 14 25 9 30 8Z', '#e0524d') + `<path d="M30 8 C31 4 35 3 38 5" stroke="${O}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M24 9 Q27 6 31 8 L30 12 Q26 11 24 9Z" fill="#6cc57a" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>` + hl('M28 18 q-1 7 -6 13'),
    sound: () => sh('M6 18 H15 L26 9 V39 L15 30 H6Z', '#ffd24d') + `<path d="M32 17 q6 7 0 14 M37 12 q10 12 0 24" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    mute: () => sh('M6 18 H15 L26 9 V39 L15 30 H6Z', '#c9bbb8') + `<path d="M33 18 l11 12 M44 18 l-11 12" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>`,
    dice: () => rect(6, 6, 36, 36, 8, '#fff') + [[16, 16], [32, 16], [24, 24], [16, 32], [32, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${O}"/>`).join(''),
    clock: () => circ(24, 24, 18, '#fff6e0') + `<path d="M24 12 V24 L32 29" stroke="${O}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    paw: () => I.walk(),
    book: () => rect(7, 8, 34, 33, 4, '#2f93ad') + rect(11, 12, 26, 25, 3, '#fff6e0') + `<path d="M24 12 V37" stroke="${O}" stroke-width="1.6"/>`,
    cards: () => `<g transform="rotate(-14 24 26)">` + rect(7, 9, 22, 30, 4, '#8a6fd6') + `</g><g transform="rotate(12 26 26)">` + rect(17, 9, 22, 30, 4, '#fff6e0') + ell(28, 27, 3.6, 3, '#f28c3c') + [[22.5, 21, 1.8], [28, 19.5, 1.8], [33.5, 21, 1.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f28c3c" ${S(1.4)}/>`).join('') + `</g>`,
    squirrel: () => sh('M30 40 C44 40 46 22 38 12 C34 8 28 12 33 18 C37 24 34 31 26 31Z', '#d9873f') + ell(21, 31, 10, 11, '#e69a4d') + ell(21, 34, 5.5, 6.5, '#fff0d8', 2) + circ(19, 17, 9, '#e69a4d') + sh('M12 11 L13 3 L19 9Z', '#e69a4d', 2.6) + sh('M24 9 L27 3 L28 11Z', '#e69a4d', 2.6) + `<circle cx="16" cy="16" r="1.9" fill="${O}"/><circle cx="23" cy="16" r="1.9" fill="${O}"/><ellipse cx="19.5" cy="20.5" rx="2" ry="1.5" fill="#4a2c2a"/>`,
    mouse: () => circ(12, 14, 7, '#c9ced6') + circ(36, 14, 7, '#c9ced6') + `<circle cx="12" cy="14" r="3.6" fill="#f4a6b8"/><circle cx="36" cy="14" r="3.6" fill="#f4a6b8"/>` + ell(24, 28, 16, 14, '#c9ced6') + `<circle cx="18" cy="26" r="2.2" fill="${O}"/><circle cx="30" cy="26" r="2.2" fill="${O}"/><ellipse cx="24" cy="33" rx="3.2" ry="2.4" fill="#f4a6b8" ${S(1.8)}/>`,
    check: () => `<path d="M9 25 l10 10 l20 -22" stroke="${O}" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 25 l10 10 l20 -22" stroke="#6cc57a" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  const SOFT = { broom: 1 };   // icon này giảm highlight ~60%
  const svg = (name, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 48 48" aria-hidden="true"><g filter="url(#${SOFT[name] ? 'icoJellySoft' : 'icoJelly'})">${SOFT[name] ? I[name]().split('url(#dcOv)').join('url(#dcOvSoft)') : (I[name] || I.sparkle)()}</g></svg>`;   // phong cách B: kẹo thạch 3D (bộ lọc khai báo 1 lần trong index.html)

  /* emoji → tên icon */
  const MAP = {
    '🍖': 'feed', '🥩': 'feed', '🍗': 'feed', '🥣': 'bowl', '🍪': 'treat', '💧': 'water', '💦': 'water', '🛁': 'bath', '🪮': 'brush', '🐟': 'pate', '🦴': 'bone', '🥛': 'milk', '🥫': 'tuna', '🍱': 'pantry', '🧁': 'cake', '🥥': 'coconut',
    '🎾': 'play', '⚽': 'play', '🧸': 'toy', '🤗': 'heart', '💗': 'heart', '💕': 'heart', '💖': 'heart', '💞': 'heart', '❤': 'heart', '💌': 'heart', '🥰': 'heart', '😇': 'heart',
    '🌳': 'tree', '🌲': 'tree', '🌱': 'leaf', '🍃': 'leaf', '🌿': 'leaf', '🪴': 'leaf', '😴': 'sleep', '🛌': 'bed', '💤': 'sleep', '☀': 'wake', '🛍': 'shop', '🛒': 'shop', '👕': 'wear', '👗': 'dress', '🛏': 'bed', '⌨': 'keyboard',
    '💡': 'bulb', '🔒': 'lock', '📋': 'mission', '🎮': 'game', '🏠': 'home', '🏡': 'home', '🪙': 'coin', '⭐': 'star', '🌟': 'star', '🎯': 'star', '✨': 'sparkle', '🎉': 'sparkle', '🫧': 'bubbles',
    '😊': 'mood', '🙂': 'mood', '😄': 'mood', '⚡': 'energy', '🔑': 'key', '🔥': 'flame', '📸': 'camera', '📷': 'camera', '🧹': 'broom', '🎲': 'dice', '🔊': 'sound', '🔇': 'mute', '🔈': 'sound', '🎁': 'gift', '🐾': 'paw', '📖': 'book', '📕': 'book', '📜': 'book', '⏱': 'clock', '🕒': 'clock', '🃏': 'cards', '🐿': 'squirrel', '🐭': 'mouse', '🐁': 'mouse', '✅': 'check', '✔': 'check',
  };
  const RE = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:️|‍\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu;
  const key = (m) => m.replace(/[️‍]/g, '');
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'TITLE', 'OPTION', 'SELECT', 'INPUT', 'SVG', 'svg', 'text']);
  function conv(node) {
    if (node.nodeType === 3) {
      const t = node.nodeValue; if (!RE.test(t)) { RE.lastIndex = 0; return; } RE.lastIndex = 0;
      const p = node.parentNode; if (!p || SKIP.has(p.nodeName) || p.closest && p.closest('svg')) return;
      const frag = document.createDocumentFragment(); let last = 0, m;
      while ((m = RE.exec(t))) {
        if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
        const name = MAP[key(m[0])] || MAP[key(m[0])[0]];
        if (name) { const s = document.createElement('span'); s.className = 'ic'; s.innerHTML = svg(name); frag.appendChild(s); }
        last = m.index + m[0].length;
      }
      if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
      p.replaceChild(frag, node);
    } else if (node.nodeType === 1 && !SKIP.has(node.nodeName) && !(node.classList && node.classList.contains('ic'))) {
      if (node.nodeName === 'OPTION') { node.textContent = node.textContent.replace(RE, '').trim(); return; }
      if (node.placeholder) node.placeholder = node.placeholder.replace(RE, '').trim();
      [...node.childNodes].forEach(conv);
    }
  }
  function start() {
    if (typeof document === 'undefined') return;
    conv(document.body);
    new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(n => { if (n.nodeType === 1 || n.nodeType === 3) conv(n); }); if (ms.some(m => m.type === 'characterData')) ms.forEach(m => m.type === 'characterData' && conv(m.target)); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  root.ICON = { svg, names: Object.keys(I), conv, start, text: (s) => String(s).replace(RE, (m) => (MAP[key(m)] ? svg(MAP[key(m)]) : '')) };
})(typeof window !== 'undefined' ? window : globalThis);
