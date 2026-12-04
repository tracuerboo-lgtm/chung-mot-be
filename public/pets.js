/* ============================================================
   pets.js — dữ liệu giống loài + bộ vẽ thú cưng bằng SVG
   Mọi thứ đều vẽ bằng code: đổi màu, hoa văn, tai, đuôi... tự do.
   ============================================================ */
(function (root) {
  'use strict';

  /* ---------- tiện ích màu ---------- */
  function h2r(h) {
    h = (h || '#888888').replace('#', '');
    if (h.length === 3) h = h.split('').map(x => x + x).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function r2h(r, g, b) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  // amt âm = tối đi, dương = sáng lên
  function shade(h, amt) {
    const [r, g, b] = h2r(h);
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    return r2h(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
  }
  function mix(a, b, t) {
    const A = h2r(a), B = h2r(b);
    return r2h(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }
  function lum(h) { const [r, g, b] = h2r(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const f1 = n => Math.round(n * 10) / 10;

  /* viền lông: đường khép kín quanh hình elip, có "tua" lông */
  function furEdge(cx, cy, rx, ry, n, amp, style) {
    let d = '';
    const P = (a, k) => [cx + Math.cos(a) * (rx + k), cy + Math.sin(a) * (ry + k)];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2, am = (a0 + a1) / 2;
      const p0 = P(a0, 0), p1 = P(a1, 0);
      if (i === 0) d += `M${f1(p0[0])} ${f1(p0[1])}`;
      if (style === 'bump') { const c = P(am, amp * 1.9); d += `Q${f1(c[0])} ${f1(c[1])} ${f1(p1[0])} ${f1(p1[1])}`; }
      else { const m = P(am, amp); d += `L${f1(m[0])} ${f1(m[1])}L${f1(p1[0])} ${f1(p1[1])}`; }
    }
    return d + 'Z';
  }

  /* ============================================================
     DỮ LIỆU GIỐNG LOÀI
     coat: base (màu lông chính) • accent (vằn/đốm/mảng/đầu mút)
           accent2 (màu phụ: mảng cam của mèo tam thể…) • light (mõm, ngực, bàn chân)
           pattern: solid|tabby|spots|rosette|patches|points|bicolor|saddle
     ============================================================ */
  const EYE = { amber: '#e0a02a', gold: '#f2c230', green: '#6fb34a', blue: '#4ba3f0', brown: '#6b3f22', copper: '#d9782b', hazel: '#8a6a2a', ice: '#a9dcf2', dark: '#2a1a14', odd: '#4ba3f0' };
  const cat = (o) => Object.assign({ form: 'cat', size: 1, bodyType: 'normal', headScale: [1, 1], ears: 'cat', earScale: [1, 1], muzzle: 'cat', fur: 'short', tail: 'long', legs: 'normal', eyeY: 178, eyeGap: 40, eyeR: 13, slit: true, nose: '#e69aa4', whiskers: true, marks: ['chest'], wrinkles: false, blurb: '' }, o);
  const dog = (o) => Object.assign({ form: 'dog', size: 1, bodyType: 'normal', headScale: [1, 1], ears: 'prick', earScale: [1, 1], muzzle: 'normal', fur: 'short', tail: 'curl', legs: 'normal', eyeY: 176, eyeGap: 36, eyeR: 12, slit: false, nose: '#26262a', whiskers: false, marks: ['chest'], wrinkles: false, blurb: '' }, o);

  const BREEDS = [
    /* ---------------- MÈO ---------------- */
    cat({
      id: 'meo-ta', name: 'Mèo ta (mướp, vằn)', origin: 'Việt Nam', blurb: 'Nhanh nhẹn, bắt chuột giỏi, sống dai và rất khôn.',
      coats: [
        { id: 'muop-vang', name: 'Mướp vàng', base: '#dca25f', accent: '#a9692f', light: '#f6e4c6', pattern: 'tabby', eye: EYE.green },
        { id: 'muop-xam', name: 'Mướp xám', base: '#9c9ca3', accent: '#5c5d66', light: '#e9e9ec', pattern: 'tabby', eye: EYE.gold },
        { id: 'tam-the', name: 'Tam thể', base: '#f6f1e8', accent: '#7a4a32', accent2: '#f0a83c', light: '#ffffff', pattern: 'patches', eye: EYE.amber },
        { id: 'den', name: 'Mèo đen', base: '#2d2d33', accent: '#1a1a1e', light: '#3b3b43', pattern: 'solid', eye: EYE.gold },
        { id: 'tuxedo', name: 'Tuxedo đen trắng', base: '#2d2d33', accent: '#1a1a1e', light: '#f8f8f8', pattern: 'bicolor', marks: ['blaze', 'chest', 'socks', 'cheeks'], eye: EYE.green },
        { id: 'cam', name: 'Vàng cam', base: '#ec9a43', accent: '#c76d1d', light: '#fbe3c0', pattern: 'tabby', eye: EYE.copper },
      ],
    }),
    cat({
      id: 'anh-long-ngan', name: 'Mèo Anh lông ngắn', origin: 'Anh Quốc', blurb: 'Mặt tròn bánh bao, thân tròn, tính tình điềm đạm.',
      size: 1.04, bodyType: 'chubby', ears: 'round', muzzle: 'catShort', tail: 'short', headScale: [1.07, 1], fur: 'plush',
      coats: [
        { id: 'xam-xanh', name: 'Xám xanh', base: '#8f9db1', accent: '#6c7a8f', light: '#b6c1d1', pattern: 'solid', eye: EYE.copper },
        { id: 'kem', name: 'Kem', base: '#ead4b3', accent: '#caa879', light: '#f7ead3', pattern: 'solid', eye: EYE.copper },
        { id: 'bac-van', name: 'Tabby bạc', base: '#b6bac2', accent: '#60646d', light: '#e5e7eb', pattern: 'tabby', eye: EYE.green },
        { id: 'trang-xam', name: 'Trắng xám', base: '#e9ebef', accent: '#8f9db1', light: '#ffffff', pattern: 'bicolor', marks: ['blaze', 'chest', 'socks'], eye: EYE.gold },
        { id: 'socola', name: 'Sô-cô-la', base: '#7a5240', accent: '#573828', light: '#a47a63', pattern: 'solid', eye: EYE.amber },
      ],
    }),
    cat({
      id: 'ba-tu', name: 'Mèo Ba Tư', origin: 'Ba Tư / Iran', blurb: 'Mặt tịt, lông dài mượt như mây, quý tộc và hơi lười.',
      size: 1.05, bodyType: 'chubby', ears: 'round', earScale: [0.85, 0.85], muzzle: 'flat', fur: 'fluffy', tail: 'plume', eyeY: 180, eyeR: 14,
      coats: [
        { id: 'trang', name: 'Trắng tuyết', base: '#fbf8f2', accent: '#e8e0d2', light: '#ffffff', pattern: 'solid', eye: EYE.copper },
        { id: 'kem', name: 'Kem', base: '#f0d9b6', accent: '#d5b27c', light: '#fbefd9', pattern: 'solid', eye: EYE.copper },
        { id: 'xam-khoi', name: 'Xám khói', base: '#8a8f9b', accent: '#5f6470', light: '#c3c7cf', pattern: 'solid', eye: EYE.amber },
        { id: 'cam', name: 'Cam', base: '#eaa561', accent: '#c47a30', light: '#f8d9b0', pattern: 'solid', eye: EYE.copper },
        { id: 'himalaya', name: 'Himalaya', base: '#f4ead9', accent: '#6e5143', light: '#fff8ec', pattern: 'points', eye: EYE.blue },
      ],
    }),
    cat({
      id: 'xiem', name: 'Mèo Xiêm', origin: 'Thái Lan (Xiêm)', blurb: 'Mắt xanh, tai to, thích nói chuyện và bám chủ.',
      size: 0.97, bodyType: 'slim', ears: 'cat', earScale: [1.1, 1.12], eyeGap: 41, tail: 'rat', headScale: [0.95, 1], muzzle: 'catLong',
      coats: [
        { id: 'seal', name: 'Seal point', base: '#efe3cf', accent: '#5a4033', light: '#f6ecda', pattern: 'points', eye: EYE.blue },
        { id: 'blue', name: 'Blue point', base: '#eceff2', accent: '#7d8ba0', light: '#f7f8fa', pattern: 'points', eye: EYE.blue },
        { id: 'choco', name: 'Chocolate point', base: '#f3eadb', accent: '#8d6548', light: '#faf3e6', pattern: 'points', eye: EYE.blue },
        { id: 'flame', name: 'Flame point', base: '#f7ead8', accent: '#dc8f50', light: '#fdf4e6', pattern: 'points', eye: EYE.blue },
      ],
    }),
    cat({
      id: 'maine-coon', name: 'Mèo Maine Coon', origin: 'Mỹ (bang Maine)', blurb: 'Mèo nhà to nhất thế giới, tai có chùm lông, hiền như chó.',
      size: 1.08, bodyType: 'wide', ears: 'tuft', fur: 'fluffy', tail: 'plume', muzzle: 'catLong', headScale: [1.02, 1.05],
      coats: [
        { id: 'nau-van', name: 'Nâu vằn', base: '#8c6c4b', accent: '#4f3b29', light: '#d3b996', pattern: 'tabby', eye: EYE.gold },
        { id: 'do-van', name: 'Cam vằn', base: '#dc8c47', accent: '#a5581c', light: '#f5d2a3', pattern: 'tabby', eye: EYE.gold },
        { id: 'den-khoi', name: 'Đen khói', base: '#3c3c45', accent: '#23232a', light: '#6a6a76', pattern: 'solid', eye: EYE.copper },
        { id: 'trang-nau', name: 'Nâu trắng', base: '#9b7650', accent: '#5b4128', light: '#fbf5ea', pattern: 'bicolor', marks: ['blaze', 'chest', 'socks', 'cheeks'], eye: EYE.green },
      ],
    }),
    cat({
      id: 'scottish-fold', name: 'Mèo tai cụp Scotland', origin: 'Scotland', blurb: 'Đôi tai cụp xuống, mặt tròn như cú mèo, rất dễ thương.',
      ears: 'fold', muzzle: 'catShort', bodyType: 'chubby', tail: 'short', headScale: [1.05, 1.02], fur: 'plush',
      coats: [
        { id: 'bac', name: 'Xám bạc vằn', base: '#aeb2ba', accent: '#5f636c', light: '#e4e6ea', pattern: 'tabby', eye: EYE.copper },
        { id: 'kem', name: 'Kem', base: '#f0dcbb', accent: '#cfae7e', light: '#fbf1dd', pattern: 'solid', eye: EYE.copper },
        { id: 'trang', name: 'Trắng', base: '#f7f5f1', accent: '#ddd6ca', light: '#ffffff', pattern: 'solid', eye: EYE.odd },
        { id: 'cam-trang', name: 'Cam trắng', base: '#ea9d52', accent: '#c4701f', light: '#fffaf1', pattern: 'bicolor', marks: ['blaze', 'chest', 'socks', 'cheeks'], eye: EYE.amber },
      ],
    }),
    cat({
      id: 'bengal', name: 'Mèo Bengal', origin: 'Mỹ (lai mèo báo)', blurb: 'Bộ lông đốm hoa mai như báo, nghịch như quỷ nhỏ.',
      ears: 'round', earScale: [0.95, 0.95], bodyType: 'normal', tail: 'long', muzzle: 'cat',
      coats: [
        { id: 'nau-rosette', name: 'Nâu hoa mai', base: '#d79a52', accent: '#5a3720', accent2: '#eab978', light: '#f8e9ce', pattern: 'rosette', eye: EYE.green },
        { id: 'snow', name: 'Snow (tuyết)', base: '#f1e2c8', accent: '#a07f58', accent2: '#f7edd9', light: '#fbf5e8', pattern: 'rosette', eye: EYE.blue },
        { id: 'bac', name: 'Silver (bạc)', base: '#d6d7da', accent: '#47474d', accent2: '#ececee', light: '#f5f5f7', pattern: 'rosette', eye: EYE.green },
        { id: 'charcoal', name: 'Charcoal', base: '#6c5a48', accent: '#2c2218', accent2: '#85705a', light: '#b9a58d', pattern: 'rosette', eye: EYE.gold },
      ],
    }),
    cat({
      id: 'ragdoll', name: 'Mèo Ragdoll', origin: 'Mỹ (California)', blurb: 'Mềm nhũn như búp bê vải khi được bế, mắt xanh biển.',
      size: 1.13, bodyType: 'wide', ears: 'round', fur: 'fluffy', tail: 'plume', muzzle: 'cat', marks: ['blaze', 'chest', 'socks'],
      coats: [
        { id: 'blue-bicolor', name: 'Blue bicolor', base: '#eef0f4', accent: '#8995a9', light: '#ffffff', pattern: 'points', ragdoll: true, eye: EYE.blue },
        { id: 'seal-mitted', name: 'Seal mitted', base: '#f1e8da', accent: '#6b4d3c', light: '#ffffff', pattern: 'points', ragdoll: true, eye: EYE.blue },
        { id: 'lilac', name: 'Lilac', base: '#f2eeee', accent: '#b7a3ae', light: '#ffffff', pattern: 'points', ragdoll: true, eye: EYE.blue },
        { id: 'flame', name: 'Flame', base: '#f6ede0', accent: '#d9924f', light: '#ffffff', pattern: 'points', ragdoll: true, eye: EYE.blue },
      ],
    }),
    cat({
      id: 'sphynx', name: 'Mèo Sphynx (không lông)', origin: 'Canada', blurb: 'Không lông, da nhăn, tai khổng lồ và cực kỳ thích sưởi ấm.',
      ears: 'big', fur: 'none', whiskers: false, wrinkles: true, tail: 'rat', bodyType: 'normal', muzzle: 'catLong', headScale: [0.98, 1],
      coats: [
        { id: 'hong', name: 'Hồng da', base: '#e8c2b0', accent: '#b98a78', light: '#f3d6c8', pattern: 'solid', eye: EYE.green },
        { id: 'xam', name: 'Xám', base: '#aaa5a3', accent: '#7a7573', light: '#c4bfbd', pattern: 'solid', eye: EYE.gold },
        { id: 'nau', name: 'Nâu sô-cô-la', base: '#9b7561', accent: '#6e5040', light: '#b89481', pattern: 'solid', eye: EYE.green },
        { id: 'tuxedo', name: 'Trắng đốm xám', base: '#f1d9cf', accent: '#9d9795', light: '#f8e8e0', pattern: 'patches', eye: EYE.blue },
      ],
    }),
    cat({
      id: 'munchkin', name: 'Mèo chân ngắn Munchkin', origin: 'Mỹ', blurb: 'Chân ngắn tũn nhưng chạy vèo vèo, đáng yêu muốn xỉu.',
      legs: 'short', size: 0.95, bodyType: 'wide', ears: 'cat', tail: 'long',
      coats: [
        { id: 'nau-van', name: 'Nâu vằn', base: '#b08760', accent: '#6a4a2e', light: '#ecd9bd', pattern: 'tabby', eye: EYE.amber },
        { id: 'cam-trang', name: 'Cam trắng', base: '#ee9f4d', accent: '#c4701f', light: '#fffaf0', pattern: 'bicolor', marks: ['blaze', 'chest', 'socks', 'cheeks'], eye: EYE.hazel },
        { id: 'xam', name: 'Xám', base: '#9aa0aa', accent: '#666b75', light: '#d4d7dc', pattern: 'solid', eye: EYE.green },
        { id: 'tam-the', name: 'Tam thể', base: '#f6f1e8', accent: '#7a4a32', accent2: '#f0a83c', light: '#ffffff', pattern: 'patches', eye: EYE.copper },
      ],
    }),

    /* ---------------- CHÓ ---------------- */
    dog({
      id: 'shiba', name: 'Chó Shiba Inu', origin: 'Nhật Bản', blurb: 'Mặt cười tinh nghịch, kiêu kỳ, "4 mắt" nổi tiếng.',
      ears: 'prick', fur: 'medium', tail: 'curl', marks: ['cheeks', 'brows', 'chest', 'socks'], muzzle: 'normal',
      coats: [
        { id: 'do', name: 'Đỏ (cam)', base: '#e48a3d', accent: '#a65a1f', light: '#fff4e2', pattern: 'bicolor', eye: EYE.dark },
        { id: 'me', name: 'Mè (sesame)', base: '#b98757', accent: '#4a3626', light: '#f6e8d2', pattern: 'bicolor', eye: EYE.dark },
        { id: 'den-nau', name: 'Đen nâu', base: '#2a2a2f', accent: '#1a1a1d', light: '#c9843a', pattern: 'bicolor', eye: EYE.dark },
        { id: 'kem', name: 'Kem trắng', base: '#f1d8ac', accent: '#cfa86d', light: '#fffaf0', pattern: 'bicolor', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'corgi', name: 'Chó Corgi', origin: 'Xứ Wales', blurb: 'Chân ngắn, mông tròn như bánh bao, tai dơi khổng lồ.',
      ears: 'corgi', legs: 'short', bodyType: 'wide', size: 0.95, tail: 'stub', fur: 'medium', marks: ['blaze', 'cheeks', 'chest', 'socks'], muzzle: 'normal',
      coats: [
        { id: 'do-trang', name: 'Đỏ trắng', base: '#e49a47', accent: '#b0702a', light: '#ffffff', pattern: 'bicolor', eye: EYE.dark },
        { id: 'tam-sac', name: 'Tam sắc', base: '#2a2a2f', accent: '#1a1a1d', light: '#ffffff', pattern: 'bicolor', tan: '#c98a45', eye: EYE.dark },
        { id: 'sable', name: 'Sable', base: '#c58b4d', accent: '#7c5226', light: '#fff6e6', pattern: 'bicolor', eye: EYE.dark },
        { id: 'fawn', name: 'Vàng nhạt', base: '#ebc189', accent: '#c99a5c', light: '#ffffff', pattern: 'bicolor', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'golden', name: 'Chó Golden Retriever', origin: 'Scotland', blurb: 'Hiền lành, thân thiện với tất cả mọi người.',
      size: 1.12, ears: 'floppy', fur: 'long', tail: 'plume', muzzle: 'normal', marks: ['chest'],
      coats: [
        { id: 'vang', name: 'Vàng', base: '#e5ae58', accent: '#b57d2a', light: '#f7dc9f', pattern: 'solid', eye: EYE.dark },
        { id: 'kem', name: 'Vàng kem', base: '#f0d79c', accent: '#d2b068', light: '#fbefcb', pattern: 'solid', eye: EYE.dark },
        { id: 'do', name: 'Đỏ đồng', base: '#b45f2b', accent: '#7e3d17', light: '#d98c52', pattern: 'solid', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'labrador', name: 'Chó Labrador', origin: 'Canada', blurb: 'Lông ngắn, đuôi như cái chổi quét, mê bơi và mê ăn.',
      size: 1.1, ears: 'floppy', earScale: [0.9, 0.9], fur: 'short', tail: 'otter', muzzle: 'normal', bodyType: 'wide', marks: ['chest'],
      coats: [
        { id: 'vang', name: 'Vàng', base: '#ebc27a', accent: '#c29445', light: '#f7e0ae', pattern: 'solid', eye: EYE.dark },
        { id: 'socola', name: 'Sô-cô-la', base: '#6d4630', accent: '#4a2c1c', light: '#8e6347', pattern: 'solid', eye: EYE.hazel },
        { id: 'den', name: 'Đen', base: '#2b2b30', accent: '#18181b', light: '#3e3e45', pattern: 'solid', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'husky', name: 'Chó Husky Siberia', origin: 'Siberia (Nga)', blurb: 'Mắt băng giá, tru như sói, thích kéo xe tuyết.',
      ears: 'prick', fur: 'fluffy', tail: 'curl', muzzle: 'normal', eyeR: 12.5, marks: ['cheeks', 'chest', 'socks', 'mask', 'brows'],
      coats: [
        { id: 'xam-trang', name: 'Xám trắng', base: '#6f7783', accent: '#3d434c', light: '#ffffff', pattern: 'bicolor', eye: EYE.ice },
        { id: 'den-trang', name: 'Đen trắng', base: '#2c2c33', accent: '#16161a', light: '#ffffff', pattern: 'bicolor', eye: EYE.blue },
        { id: 'do-trang', name: 'Đỏ trắng', base: '#b5663a', accent: '#7c3f1e', light: '#ffffff', pattern: 'bicolor', eye: EYE.hazel },
        { id: 'trang', name: 'Trắng tinh', base: '#f1f1f2', accent: '#cfd3d8', light: '#ffffff', pattern: 'bicolor', eye: EYE.ice },
      ],
    }),
    dog({
      id: 'pug', name: 'Chó Pug (Mặt xệ)', origin: 'Trung Quốc', blurb: 'Mặt nhăn, mắt tròn xoe, ngáy khò khè và rất ham vui.',
      size: 0.9, bodyType: 'chubby', ears: 'rose', muzzle: 'flat', tail: 'curl', wrinkles: true, headScale: [1.06, 0.98], eyeR: 14, fur: 'short', marks: ['chest'],
      coats: [
        { id: 'fawn', name: 'Vàng nâu (fawn)', base: '#dcb685', accent: '#2d2928', light: '#f0d9b4', pattern: 'solid', muzzleColor: 'accent', eye: EYE.dark },
        { id: 'den', name: 'Đen tuyền', base: '#2b2b30', accent: '#2b2b30', light: '#3d3d44', pattern: 'solid', muzzleColor: 'accent', eye: EYE.dark },
        { id: 'bac', name: 'Bạc', base: '#cfcac3', accent: '#3a3634', light: '#e5e1da', pattern: 'solid', muzzleColor: 'accent', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'poodle', name: 'Chó Poodle', origin: 'Pháp / Đức', blurb: 'Lông xoăn như mây, thông minh bậc nhất trong các loài chó.',
      size: 0.95, ears: 'poodle', fur: 'curly', tail: 'pom', muzzle: 'long', bodyType: 'normal', marks: [],
      coats: [
        { id: 'trang', name: 'Trắng', base: '#fbf9f5', accent: '#e4ded2', light: '#ffffff', pattern: 'solid', eye: EYE.dark },
        { id: 'socola', name: 'Nâu sô-cô-la', base: '#6f4b39', accent: '#4a2f22', light: '#8a6450', pattern: 'solid', eye: EYE.dark },
        { id: 'apricot', name: 'Apricot', base: '#e8b27e', accent: '#c4864d', light: '#f5d3ab', pattern: 'solid', eye: EYE.dark },
        { id: 'den', name: 'Đen', base: '#2b2b30', accent: '#18181b', light: '#3a3a42', pattern: 'solid', eye: EYE.dark },
        { id: 'bac', name: 'Bạc', base: '#a9abb2', accent: '#7c7e86', light: '#cfd0d5', pattern: 'solid', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'chihuahua', name: 'Chó Chihuahua', origin: 'Mexico', blurb: 'Bé nhất thế giới chó nhưng tính cách như chúa sơn lâm.',
      size: 0.78, headScale: [1.14, 1.12], ears: 'bat', earScale: [1.15, 1.2], muzzle: 'short', tail: 'whip', eyeR: 14, fur: 'short', marks: ['chest'],
      coats: [
        { id: 'vang', name: 'Vàng nâu', base: '#dba46a', accent: '#a9743a', light: '#f3dcb5', pattern: 'solid', eye: EYE.dark },
        { id: 'den-nau', name: 'Đen nâu', base: '#2a2a2f', accent: '#1a1a1d', light: '#bf7d3c', pattern: 'bicolor', marks: ['cheeks', 'brows', 'chest'], eye: EYE.dark },
        { id: 'kem', name: 'Kem', base: '#f0dcb8', accent: '#cfb688', light: '#fbf0d6', pattern: 'solid', eye: EYE.dark },
        { id: 'socola', name: 'Sô-cô-la', base: '#7a5240', accent: '#573828', light: '#a47a63', pattern: 'solid', eye: EYE.hazel },
      ],
    }),
    dog({
      id: 'dalmatian', name: 'Chó Đốm (Dalmatian)', origin: 'Croatia', blurb: 'Trắng đốm đen như bò sữa, chạy bền và rất năng động.',
      size: 1.08, ears: 'floppy', earScale: [0.85, 0.85], fur: 'short', tail: 'whip', muzzle: 'normal', marks: [],
      coats: [
        { id: 'den', name: 'Đốm đen', base: '#faf8f4', accent: '#27272b', light: '#ffffff', pattern: 'spots', eye: EYE.dark },
        { id: 'gan', name: 'Đốm gan', base: '#faf8f4', accent: '#7a4b30', light: '#ffffff', pattern: 'spots', eye: EYE.hazel },
      ],
    }),
    dog({
      id: 'gsd', name: 'Chó Béc-giê Đức', origin: 'Đức', blurb: 'Dũng cảm, trung thành, giỏi làm chó nghiệp vụ.',
      size: 1.06, ears: 'prick', earScale: [1.1, 1.18], muzzle: 'long', fur: 'medium', tail: 'plume', bodyType: 'wide', marks: ['chest'],
      coats: [
        { id: 'den-vang', name: 'Đen vàng (saddle)', base: '#c98d48', accent: '#27272b', light: '#e3b97d', pattern: 'saddle', eye: EYE.dark },
        { id: 'den', name: 'Đen tuyền', base: '#2a2a2f', accent: '#17171a', light: '#3b3b42', pattern: 'solid', eye: EYE.dark },
        { id: 'sable', name: 'Sable', base: '#8d6b46', accent: '#3b2a1b', light: '#c7a273', pattern: 'saddle', eye: EYE.dark },
        { id: 'trang', name: 'Trắng', base: '#f6f3ee', accent: '#e0d8cb', light: '#ffffff', pattern: 'solid', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'phu-quoc', name: 'Chó Phú Quốc (xoáy lưng)', origin: 'Đảo Phú Quốc, Việt Nam', blurb: 'Giống chó quý của Việt Nam, có xoáy lông trên lưng, lanh lợi.',
      ears: 'prick', earScale: [1.05, 1.05], muzzle: 'normal', tail: 'saber', fur: 'short', bodyType: 'normal', marks: ['chest'],
      coats: [
        { id: 'van', name: 'Vện', base: '#8d6c49', accent: '#3a2a1c', light: '#d1b48b', pattern: 'tabby', eye: EYE.dark },
        { id: 'vang', name: 'Vàng đất', base: '#c3874a', accent: '#8b5628', light: '#e9c898', pattern: 'solid', eye: EYE.dark },
        { id: 'den', name: 'Đen', base: '#2b2b30', accent: '#18181b', light: '#44444c', pattern: 'solid', eye: EYE.dark },
        { id: 'trang-dom', name: 'Trắng đốm vàng', base: '#f6f0e4', accent: '#c78b4a', light: '#ffffff', pattern: 'patches', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'samoyed', name: 'Chó Samoyed', origin: 'Siberia (Nga)', blurb: 'Luôn "cười", lông trắng như tuyết, thân thiện cực kỳ.',
      size: 1.05, ears: 'prick', earScale: [0.78, 0.8], fur: 'fluffy', tail: 'curlFluffy', muzzle: 'normal', smile: true, marks: [],
      coats: [
        { id: 'trang', name: 'Trắng tuyết', base: '#fbfbfa', accent: '#e5e3df', light: '#ffffff', pattern: 'solid', eye: EYE.dark },
        { id: 'bisc', name: 'Biscuit (kem)', base: '#f1e1c6', accent: '#d9be90', light: '#fbf1dc', pattern: 'solid', eye: EYE.dark },
      ],
    }),
    dog({
      id: 'bulldog-phap', name: 'Chó Bulldog Pháp', origin: 'Pháp', blurb: 'Tai dơi, mũi tẹt, thân vạm vỡ và hay làm nũng.',
      size: 0.95, bodyType: 'wide', ears: 'bat', muzzle: 'flat', tail: 'stub', wrinkles: true, fur: 'short', headScale: [1.08, 0.98], eyeR: 13.5, marks: ['chest'],
      coats: [
        { id: 'kem', name: 'Kem', base: '#ead3ac', accent: '#cdae7e', light: '#f7ead0', pattern: 'solid', muzzleColor: 'base', eye: EYE.dark },
        { id: 'brindle', name: 'Vện đen', base: '#4a4443', accent: '#1d1b1b', light: '#8d8684', pattern: 'tabby', muzzleColor: 'base', eye: EYE.dark },
        { id: 'pied', name: 'Trắng nâu', base: '#f6f1e8', accent: '#a9733f', light: '#ffffff', pattern: 'patches', muzzleColor: 'base', eye: EYE.dark },
        { id: 'xanh', name: 'Xám xanh', base: '#7d8794', accent: '#59616d', light: '#a9b1bc', pattern: 'solid', muzzleColor: 'base', eye: EYE.hazel },
      ],
    }),
    dog({
      id: 'beagle', name: 'Chó Beagle', origin: 'Anh Quốc', blurb: 'Mũi thính nhất nhì, tai cụp dài, mê đánh hơi và đồ ăn.',
      size: 0.97, ears: 'floppy', earScale: [1, 1.05], fur: 'short', tail: 'whip', muzzle: 'normal', marks: ['blaze', 'cheeks', 'chest', 'socks', 'saddle'],
      coats: [
        { id: 'tricolor', name: 'Ba màu', base: '#b8763c', accent: '#2a2a2f', light: '#fffaf0', pattern: 'bicolor', eye: EYE.hazel },
        { id: 'chanh', name: 'Chanh trắng', base: '#e8c88f', accent: '#cfa96a', light: '#fffaf0', pattern: 'bicolor', marks: ['blaze', 'cheeks', 'chest', 'socks'], eye: EYE.hazel },
      ],
    }),
    dog({
      id: 'cho-ta', name: 'Chó ta (chó cỏ)', origin: 'Việt Nam', blurb: 'Lanh lợi, trung thành, ăn gì cũng ngon, giữ nhà cực giỏi.',
      ears: 'semi', muzzle: 'normal', tail: 'saber', fur: 'short', size: 1, marks: ['chest'],
      coats: [
        { id: 'vang', name: 'Vàng', base: '#d9a05a', accent: '#a9702f', light: '#f2d6a6', pattern: 'solid', eye: EYE.dark },
        { id: 'den-trang', name: 'Đen đốm trắng', base: '#2d2d33', accent: '#2d2d33', light: '#fbf8f2', pattern: 'bicolor', marks: ['blaze', 'chest', 'socks', 'cheeks'], eye: EYE.dark },
        { id: 'van', name: 'Vện', base: '#9a7a52', accent: '#44301f', light: '#d9c19c', pattern: 'tabby', eye: EYE.dark },
        { id: 'tam-the', name: 'Đốm tam thể', base: '#f6f1e8', accent: '#7a4a32', accent2: '#f0a83c', light: '#ffffff', pattern: 'patches', eye: EYE.dark },
      ],
    }),
  ];
  const BREED_BY_ID = {}; BREEDS.forEach(b => BREED_BY_ID[b.id] = b);

  const PATTERNS = [
    ['solid', 'Trơn một màu'], ['tabby', 'Vằn (tabby)'], ['spots', 'Đốm tròn'], ['rosette', 'Hoa mai'],
    ['patches', 'Mảng loang'], ['points', 'Đầu mút sẫm (point)'], ['bicolor', 'Hai màu (có mảng trắng)'], ['saddle', 'Yên ngựa'],
  ];
  const ACCESSORIES = [['none', 'Không']];

  function defaultConfig(breedId, coatIdx) {
    const b = BREED_BY_ID[breedId] || BREEDS[0];
    const c = b.coats[coatIdx || 0];
    return {
      form: b.form, breed: b.id, coat: c.id,
      base: c.base, accent: c.accent, accent2: c.accent2 || mix(c.accent, c.base, .35), light: c.light,
      pattern: c.pattern, eye: c.eye, wear: { neck: { id: 'collar', c: '#e0524d' } },
    };
  }

  /* ============================================================
     BỘ VẼ — phong cách nhân vật "mập tròn như hạt đậu":
     viền nâu đậm đều nét • màu phẳng • tô bóng 1 tông • mắt chấm nhỏ • tay chân ngắn cũn
     ============================================================ */
  const OL = '#4a2c2a';
  let _uid = 0;

  /* thân + đầu liền một khối hình quả trứng mập (giống nhân vật mẫu); k = độ bè ngang */
  function headPath(hs) {
    const hx = 128 * hs[0], ht = 200 - 92 * hs[1], hb = 200 + 92 * hs[1], ys = 232;
    return `M${f1(200 - hx)} ${ys} C${f1(200 - hx)} ${f1(ht + 38)} ${f1(200 - hx * .66)} ${f1(ht)} 200 ${f1(ht)} C${f1(200 + hx * .66)} ${f1(ht)} ${f1(200 + hx)} ${f1(ht + 38)} ${f1(200 + hx)} ${ys} C${f1(200 + hx)} ${f1(hb - 14)} ${f1(200 + hx * .52)} ${f1(hb)} 200 ${f1(hb)} C${f1(200 - hx * .52)} ${f1(hb)} ${f1(200 - hx)} ${f1(hb - 14)} ${f1(200 - hx)} ${ys}Z`;
  }
  function bodyPath(k) {
    const X = (x) => f1(200 - (200 - x) * k);
    return `M${X(124)} 268 C${X(112)} 300 ${X(94)} 340 ${X(96)} 374 Q${X(98)} 394 ${X(124)} 394 Q${X(143)} 402 ${X(162)} 394 Q${X(200)} 404 ${X(238)} 394 Q${X(257)} 402 ${X(276)} 394 Q${X(302)} 394 ${X(304)} 374 C${X(306)} 340 ${X(288)} 300 ${X(276)} 268 C${X(250)} 254 ${X(150)} 254 ${X(124)} 268Z`;
  }

  // tai (toạ độ bên trái; bên phải lật gương). back = vẽ sau thân; front = vẽ trước thân
  function earSpec(type) {
    switch (type) {
      case 'cat': return { back: ['M90 152 Q78 100 108 82 Q148 90 176 112Z', 'M102 138 Q96 108 112 98 Q134 104 152 118Z'] };
      case 'tuft': return { back: ['M88 154 Q70 96 100 62 Q148 78 178 112Z', 'M100 138 Q90 100 106 80 Q134 94 154 118Z'], tuft: 'M100 62 L92 42 M104 66 L106 40 M110 70 L120 48' };
      case 'big': return { back: ['M84 160 Q56 94 82 44 Q140 62 182 112Z', 'M96 142 Q76 96 90 64 Q124 80 160 116Z'] };
      case 'round': return { back: ['M92 150 Q74 110 100 92 Q146 94 176 114Z', 'M104 136 Q92 112 108 104 Q136 106 156 118Z'] };
      case 'fold': return { front: ['M88 140 Q114 96 184 108 Q188 130 166 138 Q128 134 106 168Z', ''] };
      case 'prick': return { back: ['M92 150 Q80 98 112 74 Q152 82 178 112Z', 'M104 136 Q96 104 116 90 Q140 98 158 118Z'] };
      case 'corgi': return { back: ['M86 152 Q62 92 100 56 Q152 70 182 112Z', 'M98 136 Q82 96 106 74 Q138 86 164 116Z'] };
      case 'semi': return { back: ['M90 150 Q76 104 106 86 Q134 82 170 110 Q128 100 120 138Z', ''] };
      case 'bat': return { back: ['M92 152 Q68 100 100 72 Q146 66 180 114Z', 'M104 138 Q86 102 106 86 Q136 84 160 116Z'] };
      case 'floppy': return { front: ['M110 118 C70 122 54 206 66 252 C78 278 112 266 118 236 C124 196 128 140 110 118Z', ''] };
      case 'rose': return { front: ['M104 124 Q74 118 68 152 Q76 190 112 180 Q128 162 130 142Z', 'M106 138 Q88 138 86 156 Q92 170 112 164Z'] };
      case 'poodle': return { front: ['__poodle__', ''] };
      default: return { back: ['', ''] };
    }
  }
  // đuôi (vẽ bên phải rồi lật sang trái cho giống mẫu)
  function tailSpec(b) {
    switch (b.tail) {
      case 'long': return { d: 'M236 386 C300 404 350 376 338 330', w: 30 };
      case 'plume': return { d: 'M236 386 C304 406 356 370 338 318', w: 40 };
      case 'rat': return { d: 'M238 388 C296 404 344 384 344 340', w: 15 };
      case 'short': return { d: 'M238 386 C298 400 330 384 326 354', w: 32 };
      case 'curl': return { d: 'M244 382 C302 396 340 360 318 338 C304 326 290 340 302 350', w: 22 };
      case 'curlFluffy': return { d: 'M244 382 C304 396 344 356 318 332 C300 318 286 340 302 352', w: 34 };
      case 'stub': return { d: 'M262 388 L284 386', w: 26 };
      case 'pom': return { d: 'M250 388 C292 392 308 378 310 364', w: 14, pom: [310, 350, 20] };
      case 'whip': return { d: 'M238 388 C300 402 352 384 350 342', w: 15 };
      case 'otter': return { d: 'M244 390 C296 400 334 394 344 372', w: 22 };
      case 'saber': return { d: 'M238 388 C304 402 350 366 344 318', w: 22 };
      default: return { d: 'M238 386 C298 400 330 384 326 354', w: 32 };
    }
  }

  /* hoa văn (cắt theo khối thân+đầu): bbox x 60..340, y 100..390 */
  function patternAll(c, b, rnd, eyeY, gap) {
    const A = c.accent, A2 = c.accent2, L = c.light; let s = '';
    const m = c.marks || b.marks || [];
    switch (c.pattern) {
      case 'tabby':
        s += `<path d="M200 102 V140 M180 106 L184 138 M220 106 L216 138 M62 216 L98 224 M64 240 L98 244 M338 216 L302 224 M336 240 L302 244 M64 300 Q92 300 108 322 M66 330 Q94 330 112 350 M72 360 Q96 358 118 374 M336 300 Q308 300 292 322 M334 330 Q306 330 288 350 M328 360 Q304 358 282 374" stroke="${A}" stroke-width="8" stroke-linecap="round" fill="none"/>`; break;
      case 'spots': for (let i = 0; i < 20; i++) { const x = 84 + rnd() * 232, y = 110 + rnd() * 270, r = 4 + rnd() * 8; if (Math.abs(x - 200) < 58 && y > 196 && y < 276) continue; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${A}"/>`; } break;
      case 'rosette': { s += `<path d="M200 102 V138 M182 106 L186 136 M218 106 L214 136 M62 218 L98 226 M338 218 L302 226" stroke="${A}" stroke-width="7" stroke-linecap="round"/>`; for (let i = 0; i < 9; i++) { const x = 90 + rnd() * 220, y = 292 + rnd() * 84, r = 10 + rnd() * 5; s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r)}" ry="${f1(r * .8)}" fill="${A2}" stroke="${A}" stroke-width="5" transform="rotate(${f1(rnd() * 360)} ${f1(x)} ${f1(y)})"/>`; } break; }
      case 'patches': s += `<ellipse cx="128" cy="150" rx="64" ry="54" fill="${A}" transform="rotate(-20 128 150)"/><ellipse cx="292" cy="334" rx="48" ry="52" fill="${A2 || A}"/><ellipse cx="306" cy="232" rx="28" ry="28" fill="${A2 || A}"/><ellipse cx="104" cy="352" rx="32" ry="26" fill="${A}"/>`; break;
      case 'points': if (c.ragdoll) s += `<ellipse cx="92" cy="330" rx="40" ry="54" fill="${A}" opacity=".5"/><ellipse cx="308" cy="330" rx="40" ry="54" fill="${A}" opacity=".5"/>`; else s += `<ellipse cx="200" cy="250" rx="${b.muzzle === 'flat' ? 70 : 62}" ry="${b.muzzle === 'flat' ? 50 : 44}" fill="${A}"/>`; break;
      case 'bicolor': {
        if (m.includes('saddle')) s += `<path d="M84 286 Q200 252 316 286 L318 338 Q200 304 82 338Z" fill="${A}"/>`;
        if (m.includes('cheeks')) s += `<path d="M62 232 Q130 212 200 240 Q270 212 338 232 L346 300 Q270 306 200 306 Q130 306 54 300Z" fill="${L}"/>`;
        if (m.includes('mask')) s += `<path d="M200 102 L170 184 Q200 206 230 184Z" fill="${L}"/><ellipse cx="${200 - gap}" cy="${eyeY}" rx="30" ry="26" fill="${L}"/><ellipse cx="${200 + gap}" cy="${eyeY}" rx="30" ry="26" fill="${L}"/>`;
        if (m.includes('blaze')) s += `<path d="M200 102 L182 176 Q200 222 218 176Z" fill="${L}"/>`;
        if (c.tan) s += `<ellipse cx="${200 - gap}" cy="${eyeY - 30}" rx="12" ry="7" fill="${c.tan}"/><ellipse cx="${200 + gap}" cy="${eyeY - 30}" rx="12" ry="7" fill="${c.tan}"/><path d="M62 232 Q130 212 200 240 Q270 212 338 232 L346 300 Q270 306 200 306 Q130 306 54 300Z" fill="${c.tan}" opacity=".95"/>`;
        if (m.includes('chest') || true) s += `<path d="M96 262 Q200 236 304 262 Q330 330 302 396 H98 Q70 330 96 262Z" fill="${L}"/>`;
        break; }
      case 'saddle': s += `<path d="M82 282 Q200 246 318 282 L322 346 Q200 308 78 346Z" fill="${A}"/><path d="M200 108 L180 170 Q200 198 220 170Z" fill="${A}" opacity=".9"/><path d="M92 150 Q110 120 150 112 Q120 140 112 176Z M308 150 Q290 120 250 112 Q280 140 288 176Z" fill="${A}" opacity=".85"/>`; break;
    }
    return s;
  }


  /* nét lông: các vệt ngắn mọc theo hướng lông (đầu: toả ra từ mặt; thân: xuôi xuống) */
  function furStrokes(rf, base, n, kind, len) {
    const dark = shade(base, -.2), light = shade(base, .24); let d1 = '', d2 = '';
    for (let i = 0; i < n; i++) {
      let x, y, dx, dy;
      if (kind === 'head') {
        const a = rf() * Math.PI * 2, r = 46 + rf() * 78; x = 200 + Math.cos(a) * r * 1.05; y = 208 + Math.sin(a) * r * .8;
        if (Math.abs(x - 200) < 66 && y > 186 && y < 272) continue;
        dx = Math.cos(a) * len; dy = Math.sin(a) * len * .8;
      } else {
        x = 104 + rf() * 192; y = 274 + rf() * 112; dx = (x < 200 ? -1 : 1) * (2 + rf() * 4); dy = len * (.8 + rf() * .6);
      }
      const seg = `M${f1(x)} ${f1(y)} q${f1(dx * .25 + dy * .18)} ${f1(dy * .5 - dx * .18)} ${f1(dx)} ${f1(dy)} `;
      if (i % 3 === 0) d2 += seg; else d1 += seg;
    }
    return `<path d="${d1}" stroke="${dark}" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".62"/><path d="${d2}" stroke="${light}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".65"/>`;
  }

  /* ---- quần áo & phụ kiện: cfg.wear = {head, face, neck, body, back: {id, c}} ---- */
  const X = root.PETS_X = root.PETS_X || { head: {}, face: {}, neck: {}, body: {}, back: {} };   // phụ kiện bổ sung (wear2.js)
  const wearId = (cfg, slot) => (cfg.wear && cfg.wear[slot] && cfg.wear[slot].id) || '';
  const wearCol = (cfg, slot) => (cfg.wear && cfg.wear[slot] && cfg.wear[slot].c) || '#e0524d';

  const featherWing = (fill, shd) => {   // cánh thiên thần phải, vẽ theo hình mẫu (toạ độ ảnh gốc, gốc ở góc trong-dưới 478,430)
    const o = `<path d="M478 398 C480 330 530 240 600 165 C635 128 685 112 710 128 C732 148 724 190 698 232 C726 226 742 250 722 282 C708 304 690 318 676 328 C690 334 678 372 640 400 C606 432 540 440 500 428 C484 420 476 410 478 398Z" fill="url(#angG_%UID%)" stroke="#a9b8c0" stroke-width="12" stroke-linejoin="round"/>`;
    const l = `<g fill="none" stroke="${shd}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M604 182 C588 206 596 236 630 254 M630 254 C642 246 654 244 664 250"/><path d="M612 262 C596 290 608 318 640 330 M640 330 C652 326 662 326 672 332"/><path d="M586 330 C572 356 586 384 620 392 M620 392 C634 392 646 394 654 398"/></g>`;
    return `<g transform="translate(-478 -430)">${o}<path d="M478 398 C480 330 530 240 600 165 C635 128 685 112 710 128 C732 148 724 190 698 232 C726 226 742 250 722 282 C708 304 690 318 676 328 C690 334 678 372 640 400 C606 432 540 440 500 428 C484 420 476 410 478 398Z" fill="url(#angS_%UID%)"/>${l}<path d="M628 140 C655 120 690 114 708 128" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/></g>`;
  };
  const angelHalo = () => `<g transform="translate(200 99)"><g class="hglow" fill="none" stroke="#ffe27a" stroke-linecap="round"><ellipse rx="35" ry="11.5" stroke-width="30" opacity=".10"/><ellipse rx="35" ry="11.5" stroke-width="22" opacity=".16"/><ellipse rx="35" ry="11.5" stroke-width="15" opacity=".26"/></g><ellipse rx="35" ry="11.5" fill="none" stroke="#e39a62" stroke-width="10.6"/><ellipse rx="35" ry="11.5" fill="none" stroke="#fbbd5f" stroke-width="6.8"/><path d="M-26 -4 Q-10 -9 10 -9" stroke="#fff59a" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="12" cy="-9" rx="4" ry="2.8" fill="#fff"/></g>`;
  function accBack(cfg) {   // vẽ SAU đuôi, TRƯỚC thân
    const k = wearId(cfg, 'back'), col = wearCol(cfg, 'back'), dk = OL;
    if (X.back[k]) return X.back[k](col, dk);
    if (k === 'cape') return `<path d="M128 286 Q76 322 82 366 Q100 378 118 368 Q140 382 160 370 Q180 382 200 372 Q220 382 240 370 Q260 382 282 368 Q300 378 318 366 Q324 322 272 286Z" fill="url(#wg_back_%UID%)" stroke="${dk}" stroke-width="5" stroke-linejoin="round"/><path d="M130 292 Q96 324 100 372 L116 368 Q112 332 140 296Z M170 300 Q158 334 160 372 L178 372 Q176 338 186 304Z M230 300 Q242 334 240 372 L222 372 Q224 338 214 304Z M270 292 Q304 324 300 372 L284 368 Q288 332 260 296Z" fill="${shade(col, -.3)}" opacity=".38"/><path d="M146 296 Q126 332 128 372 M200 306 Q198 340 200 374 M254 296 Q274 332 272 372" stroke="${shade(col, .3)}" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/><path d="M170 300 Q158 334 160 370 M230 300 Q242 334 240 370 M118 310 Q104 340 108 366 M282 310 Q296 340 292 366" stroke="${shade(col, -.4)}" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/><path d="M128 286 Q200 312 272 286 Q200 296 128 286Z" fill="#000" opacity=".22"/>`;
    if (k === 'wings') return `<defs><linearGradient id="angG_%UID%" gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="440"><stop offset="0" stop-color="#fffefa"/><stop offset=".55" stop-color="#fdf3de"/><stop offset="1" stop-color="#ecdcc2"/></linearGradient><linearGradient id="angS_%UID%" gradientUnits="userSpaceOnUse" x1="478" y1="0" x2="620" y2="0"><stop offset="0" stop-color="#b9a58a" stop-opacity=".45"/><stop offset="1" stop-color="#b9a58a" stop-opacity="0"/></linearGradient></defs>` + `<g transform="translate(0 -26)"><g transform="translate(262 356) scale(.38)"><g class="wing wr">${featherWing('#fdf6e6', '#d9d0dc')}</g></g></g><g transform="translate(400 0) scale(-1 1)"><g transform="translate(0 -26)"><g transform="translate(262 356) scale(.38)"><g class="wing wr">${featherWing('#fdf6e6', '#d9d0dc')}</g></g></g></g>`;
    if (k === 'backpack') return `<rect x="268" y="292" width="62" height="92" rx="18" fill="url(#wg_back_%UID%)" stroke="${dk}" stroke-width="5"/><rect x="274" y="332" width="28" height="26" rx="7" fill="${shade(col, -.2)}" stroke="${dk}" stroke-width="3.5"/>`;
    if (k === 'butterfly') return `<g transform="translate(264 300)"><g class="bfw" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"><path d="M0 6 Q36 -50 76 -34 Q96 0 54 16 Q24 20 0 10Z" fill="url(#wg_back_%UID%)"/><path d="M2 10 Q44 10 70 28 Q74 50 44 52 Q12 46 2 16Z" fill="${shade(col, -.12)}"/><g fill="none" stroke="${shade(col, -.35)}" stroke-width="2.2" opacity=".6" stroke-linecap="round"><path d="M6 8 Q34 -20 68 -24 M6 10 Q40 -4 82 -6 M8 14 Q34 16 50 10"/></g><g fill="#fff" stroke="none" opacity=".85"><circle cx="50" cy="-16" r="6.5"/><circle cx="68" cy="-4" r="4"/><circle cx="46" cy="34" r="4"/></g></g></g><g transform="translate(400 0) scale(-1 1)"><g transform="translate(264 300)"><g class="bfw" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"><path d="M0 6 Q36 -50 76 -34 Q96 0 54 16 Q24 20 0 10Z" fill="url(#wg_back_%UID%)"/><path d="M2 10 Q44 10 70 28 Q74 50 44 52 Q12 46 2 16Z" fill="${shade(col, -.12)}"/><g fill="none" stroke="${shade(col, -.35)}" stroke-width="2.2" opacity=".6" stroke-linecap="round"><path d="M6 8 Q34 -20 68 -24 M6 10 Q40 -4 82 -6 M8 14 Q34 16 50 10"/></g><g fill="#fff" stroke="none" opacity=".85"><circle cx="50" cy="-16" r="6.5"/><circle cx="68" cy="-4" r="4"/><circle cx="46" cy="34" r="4"/></g></g></g></g>`;
    if (k === 'balloons') return `<g class="bln"><path d="M256 304 Q322 296 332 244 M256 304 Q344 300 364 262 M256 304 Q318 270 346 196" stroke="${dk}" stroke-width="3" fill="none"/><g stroke="${dk}" stroke-width="4.5">${[[332, 220, 'url(#wg_back_%UID%)'], [364, 240, '#ffd24d'], [346, 172, '#5fb3d8']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="27" fill="${c}"/><path d="M${x - 4} ${y + 27} l4 6 l4 -6Z" fill="${c}"/>`).join('')}</g><g fill="#fff" opacity=".6"><ellipse cx="324" cy="210" rx="4" ry="8"/><ellipse cx="356" cy="230" rx="4" ry="8"/><ellipse cx="338" cy="162" rx="4" ry="8"/></g></g>`;
    if (k === 'sword') return `<g transform="translate(22 8) rotate(50 200 340)"><rect x="189" y="258" width="22" height="122" rx="9" fill="#2b2b3a" stroke="${dk}" stroke-width="5"/><path d="M194 290 V366" stroke="#5a5a72" stroke-width="3" stroke-linecap="round"/><rect x="190" y="206" width="20" height="56" rx="6" fill="url(#wg_back_%UID%)" stroke="${dk}" stroke-width="5"/><path d="M190 218 l20 12 M190 230 l20 12 M190 242 l20 12 M210 218 l-20 12 M210 230 l-20 12 M210 242 l-20 12" stroke="${dk}" stroke-width="2.4" opacity=".55"/><rect x="180" y="254" width="40" height="10" rx="5" fill="#ffd24d" stroke="${dk}" stroke-width="4"/><rect x="194" y="198" width="12" height="12" rx="4" fill="#ffd24d" stroke="${dk}" stroke-width="3.5"/></g>`;
    return '';
  }
  function accBody(cfg) {   // áo: vẽ trên thân, dưới tay/chân (đã được cắt theo thân, riêng váy thì xòe ra ngoài)
    const k = wearId(cfg, 'body'), col = wearCol(cfg, 'body'), dk = OL;
    const strap = wearId(cfg, 'back') === 'backpack' ? `<path d="M150 292 Q142 330 150 366M250 292 Q258 330 250 366" stroke="${dk}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M150 292 Q142 330 150 366M250 292 Q258 330 250 366" stroke="${wearCol(cfg, 'back')}" stroke-width="6" fill="none" stroke-linecap="round"/>` : '';
    const bk = wearId(cfg, 'back'), bc = wearCol(cfg, 'back');
    const front = bk === 'cape' ? `<path d="M128 286 Q76 322 82 366 Q104 380 124 368 Q144 380 160 360 Q150 324 156 298Z" fill="${bc}" stroke="${dk}" stroke-width="5" stroke-linejoin="round"/><path d="M272 286 Q324 322 318 366 Q296 380 276 368 Q256 380 240 360 Q250 324 244 298Z" fill="${bc}" stroke="${dk}" stroke-width="5" stroke-linejoin="round"/><path d="M128 286 Q76 322 82 366 Q104 380 124 368 Q144 380 160 360 Q150 324 156 298Z M272 286 Q324 322 318 366 Q296 380 276 368 Q256 380 240 360 Q250 324 244 298Z" fill="url(#wg_back_%UID%)"/><path d="M142 300 Q118 330 124 366 L138 364 Q134 334 152 302Z M258 300 Q282 330 276 366 L262 364 Q266 334 248 302Z" fill="${shade(bc, -.32)}" opacity=".4"/><path d="M112 306 Q96 336 104 362 M130 300 Q112 332 114 368 M288 306 Q304 336 296 362 M270 300 Q288 332 286 368" stroke="${shade(bc, .3)}" stroke-width="3.4" fill="none" opacity=".55" stroke-linecap="round"/><path d="M150 304 Q140 332 144 360 M250 304 Q260 332 256 360" stroke="${shade(bc, -.45)}" stroke-width="2.8" fill="none" opacity=".6" stroke-linecap="round"/><path d="M156 298 Q200 322 244 298 Q200 308 156 298Z" fill="#000" opacity=".25"/><path d="M156 298 Q200 316 244 298" stroke="${dk}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="200" cy="312" r="8" fill="#ffd24d" stroke="${dk}" stroke-width="3.5"/><circle cx="197" cy="309" r="2.4" fill="#fff" opacity=".8"/>`
      : bk === 'sword' ? `<path d="M262 290 L140 390" stroke="${dk}" stroke-width="15" stroke-linecap="round"/><path d="M262 290 L140 390" stroke="#6b4a2e" stroke-width="8" stroke-linecap="round"/><rect x="190" y="326" width="22" height="18" rx="4" fill="#ffd24d" stroke="${dk}" stroke-width="3.5" transform="rotate(-40 201 335)"/>` : '';
    return `<clipPath id="fl_%UID%"><rect x="-100" y="0" width="600" height="399"/></clipPath><g clip-path="url(#fl_%UID%)">` + strap + accBodyCore(cfg, k, col, dk) + front + '</g>';
  }
  function accBodyCore(cfg, k, col, dk) {
    if (X.body[k]) return X.body[k](col, dk);
    if (k === 'tshirt') return `<g clip-path="url(#cb_%UID%)"><path d="M100 288 Q200 312 300 288 L304 360 Q200 376 96 360Z" fill="url(#wg_body_%UID%)"/><path d="M98 318 Q200 340 302 318M98 340 Q200 362 302 340" stroke="#fff" stroke-width="7" fill="none" opacity=".55"/></g><path d="M150 288 Q200 318 250 288" stroke="${dk}" stroke-width="5" fill="${shade(col, -.2)}"/>`;
    if (k === 'hoodie') return `<path d="M120 290 Q200 340 280 290 Q262 270 200 272 Q138 270 120 290Z" fill="${shade(col, -.15)}" stroke="${dk}" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#cb_%UID%)"><path d="M98 290 Q200 322 302 290 L306 394 L94 394Z" fill="url(#wg_body_%UID%)"/><rect x="156" y="344" width="88" height="36" rx="12" fill="${shade(col, -.15)}" stroke="${dk}" stroke-width="4"/></g><path d="M186 316 V346M214 316 V346" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
    if (k === 'overalls') return `<g clip-path="url(#cb_%UID%)"><path d="M120 330 Q200 344 280 330 L300 400 L100 400Z" fill="url(#wg_body_%UID%)"/></g><path d="M146 294 L158 334M254 294 L242 334" stroke="${col}" stroke-width="14" stroke-linecap="round"/><path d="M146 294 L158 334M254 294 L242 334" stroke="${dk}" stroke-width="3" stroke-linecap="round" opacity=".5"/><circle cx="160" cy="338" r="6" fill="#ffd24d" stroke="${dk}" stroke-width="3"/><circle cx="240" cy="338" r="6" fill="#ffd24d" stroke="${dk}" stroke-width="3"/>`;
    if (k === 'dress') return `<g transform="translate(0 304) scale(1 .9) translate(0 -304)"><path d="M128 312 Q200 332 272 312 Q320 360 306 396 Q290 404 270 394 Q250 404 230 394 Q210 404 190 394 Q170 404 150 394 Q130 404 94 396 Q80 360 128 312Z" fill="url(#wg_body_%UID%)" stroke="${dk}" stroke-width="5" stroke-linejoin="round"/><path d="M138 322 Q200 340 262 322" stroke="${shade(col, -.25)}" stroke-width="6" fill="none"/><circle cx="200" cy="334" r="7" fill="#fff" stroke="${dk}" stroke-width="3"/></g>`;
    if (k === 'sailor') return `<g clip-path="url(#cb_%UID%)"><path d="M98 290 Q200 322 302 290 L306 372 Q200 388 94 372Z" fill="#fff"/><path d="M96 352 Q200 372 304 352M96 366 Q200 386 304 366" stroke="${col}" stroke-width="6" fill="none"/></g><path d="M134 290 L200 346 L266 290 Q200 312 134 290Z" fill="url(#wg_body_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M200 330 L186 366 L200 358 L214 366Z" fill="#e0524d" stroke="${dk}" stroke-width="3.5" stroke-linejoin="round"/>`;
    if (k === 'sweater') return `<g clip-path="url(#cb_%UID%)"><path d="M98 290 Q200 322 302 290 L306 392 Q200 408 94 392Z" fill="url(#wg_body_%UID%)"/><path d="M110 330 L130 316 L150 330 L170 316 L190 330 L210 316 L230 330 L250 316 L270 330 L290 316 M106 360 L126 346 L146 360 L166 346 L186 360 L206 346 L226 360 L246 346 L266 360 L286 346 L306 360" stroke="#fff" stroke-width="5" fill="none" opacity=".55" stroke-linejoin="round"/><path d="M96 384 Q200 402 304 384" stroke="${shade(col, -.25)}" stroke-width="12" fill="none"/></g><path d="M136 290 Q200 336 264 290" stroke="${dk}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M136 290 Q200 336 264 290" stroke="${shade(col, -.15)}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    if (k === 'raincoat') return `<g clip-path="url(#cb_%UID%)"><path d="M98 290 Q200 322 302 290 L308 396 Q200 412 92 396Z" fill="#ffd24d"/><path d="M98 290 Q200 322 302 290 L308 396 Q200 412 92 396Z" fill="url(#wg_body_%UID%)" opacity=".55"/><path d="M200 318 V404" stroke="${dk}" stroke-width="4"/>${[338, 362, 386].map(y => `<circle cx="188" cy="${y}" r="5" fill="#fff" stroke="${dk}" stroke-width="3"/>`).join('')}<path d="M122 352 h44 v26 h-44Z" fill="${shade(col, -.1)}" fill-opacity=".5" stroke="${dk}" stroke-width="3.5"/></g><path d="M126 290 Q200 340 274 290 Q258 270 200 272 Q142 270 126 290Z" fill="#e8b830" stroke="${dk}" stroke-width="5" stroke-linejoin="round"/>`;
    if (k === 'tuxedo') return `<g clip-path="url(#cb_%UID%)"><path d="M98 290 Q200 322 302 290 L306 390 Q200 404 94 390Z" fill="url(#wg_body_%UID%)"/><path d="M168 298 L200 372 L232 298Z" fill="#fff" stroke="${dk}" stroke-width="3.5"/><path d="M150 296 L186 370 L170 392 L130 340Z M250 296 L214 370 L230 392 L270 340Z" fill="${shade(col, -.28)}" stroke="${dk}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="200" cy="350" r="3" fill="${dk}"/><circle cx="200" cy="368" r="3" fill="${dk}"/></g><path d="M200 312 l-22 -12 q-6 12 0 24 Z M200 312 l22 -12 q6 12 0 24Z" fill="#e0524d" stroke="${dk}" stroke-width="4" stroke-linejoin="round"/><circle cx="200" cy="312" r="6" fill="#e0524d" stroke="${dk}" stroke-width="3.5"/>`;
    if (k === 'hero') return `<g clip-path="url(#cb_%UID%)"><path d="M98 290 Q200 322 302 290 L306 392 Q200 408 94 392Z" fill="url(#wg_body_%UID%)"/><path d="M96 366 Q200 388 304 366 L306 394 Q200 410 94 394Z" fill="#3b7fd0" stroke="${dk}" stroke-width="3.5"/><path d="M96 360 Q200 382 304 360" stroke="#ffd24d" stroke-width="9" fill="none"/><path d="M96 360 Q200 382 304 360" stroke="${dk}" stroke-width="2.4" fill="none" opacity=".4"/><rect x="188" y="364" width="24" height="16" rx="4" fill="#ffd24d" stroke="${dk}" stroke-width="3.5"/><g transform="translate(200 342) scale(.58) translate(-200 -347)"><path d="M200 314 L232 324 V348 Q232 368 200 380 Q168 368 168 348 V324Z" fill="#ffd24d" stroke="${dk}" stroke-width="5.5" stroke-linejoin="round"/><path d="M206 326 L190 350 H202 L194 370 L216 342 H204Z" fill="#e0524d" stroke="${dk}" stroke-width="3" stroke-linejoin="round"/></g></g><path d="M150 288 Q200 320 250 288" stroke="${dk}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    if (k === 'pajama') return `<g clip-path="url(#cb_%UID%)"><path d="M98 290 Q200 322 302 290 L306 392 Q200 408 94 392Z" fill="url(#wg_body_%UID%)"/>${[[130, 326], [172, 352], [236, 330], [272, 362], [150, 380], [220, 382]].map(([x, y], i) => `<path d="M${x} ${y - 9} l3 6 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1Z" fill="${i % 2 ? '#fff' : '#ffe07a'}" stroke="${dk}" stroke-width="2" stroke-linejoin="round"/>`).join('')}<path d="M98 372 Q200 392 302 372" stroke="#fff" stroke-width="8" fill="none" opacity=".6"/></g><path d="M150 288 Q200 320 250 288" stroke="${dk}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    return '';
  }
  function accNeck(cfg) {   // cổ: vẽ trên cùng của thân
    const k = wearId(cfg, 'neck'), col = wearCol(cfg, 'neck'), dk = OL;
    if (X.neck[k]) return X.neck[k](col, dk);
    if (k === 'collar') return `<g><path d="M112 290 Q200 324 288 290" stroke="${dk}" stroke-width="19" fill="none" stroke-linecap="round"/><path d="M112 290 Q200 324 288 290" stroke="${col}" stroke-width="11" fill="none" stroke-linecap="round"/><circle cx="200" cy="318" r="11" fill="#ffd24d" stroke="${dk}" stroke-width="4"/><path d="M195 316h10" stroke="${dk}" stroke-width="2.5" stroke-linecap="round"/></g>`;
    if (k === 'bow') return `<path d="M122 288 Q200 322 278 288" stroke="${dk}" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M122 288 Q200 322 278 288" stroke="${shade(col, -.08)}" stroke-width="9" fill="none" stroke-linecap="round"/><g transform="translate(200 312) scale(1.08)"><path d="M0 0 L-40 -20 Q-50 0 -40 20Z M0 0 L40 -20 Q50 0 40 20Z" fill="url(#wg_neck_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><circle r="11" fill="${shade(col, -.12)}" stroke="${dk}" stroke-width="4.5"/></g>`;
    if (k === 'bandana') return `<g><path d="M122 286 Q200 322 278 286 L200 362Z" fill="url(#wg_neck_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><circle cx="158" cy="304" r="4" fill="#fff"/><circle cx="242" cy="304" r="4" fill="#fff"/><circle cx="184" cy="324" r="4" fill="#fff"/><circle cx="216" cy="324" r="4" fill="#fff"/><circle cx="200" cy="348" r="4" fill="#fff"/></g>`;
    if (k === 'scarf') return `<g stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"><path d="M118 286 Q200 326 282 286 L286 312 Q200 352 114 312Z" fill="url(#wg_neck_%UID%)"/><path d="M240 322 L266 384 L240 388 L226 334Z" fill="${shade(col, -.15)}"/><path d="M124 296 Q200 334 276 296M120 306 Q200 344 280 306" stroke="#fff" stroke-width="3.5" fill="none" opacity=".6"/></g>`;
    if (k === 'bell') return `<g><path d="M120 288 Q200 332 280 288" stroke="${dk}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M120 288 Q200 332 280 288" stroke="${col}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M186 326 q14 -16 28 0 v10 h-28Z" fill="#ffd24d" stroke="${dk}" stroke-width="4"/><circle cx="200" cy="338" r="4" fill="${dk}"/></g>`;
    if (k === 'tie') return `<g stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"><path d="M122 290 Q200 324 278 290" fill="none" stroke-width="17" stroke-linecap="round"/><path d="M122 290 Q200 324 278 290" fill="none" stroke="#fff" stroke-width="9.5" stroke-linecap="round"/><path d="M188 308 L212 308 L208 322 L192 322Z" fill="url(#wg_neck_%UID%)"/><path d="M192 322 L208 322 L218 366 L200 380 L182 366Z" fill="url(#wg_neck_%UID%)"/><path d="M190 340 L210 334 M188 354 L212 348" stroke="#fff" stroke-width="3.5" opacity=".6" fill="none"/></g>`;
    if (k === 'pearls') return `<g>${Array.from({ length: 11 }, (_, i) => { const t = i / 10; return `<circle cx="${(120 + 160 * t).toFixed(1)}" cy="${(290 + 58 * t * (1 - t)).toFixed(1)}" r="9" fill="#fff6f0" stroke="${dk}" stroke-width="3.5"/><circle cx="${(117 + 160 * t).toFixed(1)}" cy="${(287 + 58 * t * (1 - t)).toFixed(1)}" r="2.6" fill="#fff"/>`; }).join('')}<circle cx="200" cy="340" r="11" fill="url(#wg_neck_%UID%)" stroke="${dk}" stroke-width="3.5"/></g>`;
    if (k === 'medal') return `<g><path d="M124 288 L200 338 M276 288 L200 338" stroke="${dk}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M124 288 L200 338 M276 288 L200 338" stroke="url(#wg_neck_%UID%)" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="200" cy="352" r="20" fill="#ffd24d" stroke="${dk}" stroke-width="4.5"/><path d="M200 338 l5 10 l11 1 l-8 7 l2 11 l-10 -6 l-10 6 l2 -11 l-8 -7 l11 -1Z" fill="url(#wg_neck_%UID%)" stroke="${dk}" stroke-width="2.4" stroke-linejoin="round"/></g>`;
    if (k === 'lei') return `<g>${Array.from({ length: 10 }, (_, i) => { const t = i / 9, x = 122 + 156 * t, y = 292 + 56 * t * (1 - t), c = ['#ff8fb0', '#ffd24d', 'url(#wg_neck_%UID%)', '#fff'][i % 4]; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-8" rx="5.6" ry="8" fill="${c}" stroke="${dk}" stroke-width="2.8" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#ffe07a" stroke="${dk}" stroke-width="2.4"/></g>`; }).join('')}</g>`;
    if (k === 'tag') return `<g><path d="M120 288 Q200 332 280 288" stroke="${dk}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M120 288 Q200 332 280 288" stroke="#d6d0e0" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M178 332 a8 8 0 0 1 4 -14 a8 8 0 0 1 12 -2 H206 a8 8 0 0 1 12 2 a8 8 0 0 1 4 14 a8 8 0 0 1 -4 14 a8 8 0 0 1 -12 2 H194 a8 8 0 0 1 -12 -2 a8 8 0 0 1 -4 -14Z" transform="translate(0 4)" fill="url(#wg_neck_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><circle cx="200" cy="336" r="3.5" fill="${dk}"/></g>`;
    return '';
  }
  function accHead(cfg, eyeX, eyeY, noseY) {   // mũ + kính: trả về {hat, face}
    const dk = OL; let out = '', fout = '';
    const k = wearId(cfg, 'head'), col = wearCol(cfg, 'head');
    if (X.head[k]) out += X.head[k](col, dk);
    if (k === 'crown') out += `<g transform="translate(200 112)"><path d="M-36 8 L-40 -26 L-20 -8 L0 -32 L20 -8 L40 -26 L36 8Z" fill="#ffd24d" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><circle cx="-40" cy="-26" r="5" fill="url(#wg_head_%UID%)"/><circle cx="0" cy="-32" r="5.5" fill="url(#wg_head_%UID%)"/><circle cx="40" cy="-26" r="5" fill="url(#wg_head_%UID%)"/></g>`;
    if (k === 'flower') out += `<g transform="translate(140 130)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-12" rx="9" ry="12" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="3.5" transform="rotate(${a})"/>`).join('')}<circle r="7" fill="#ffe07a" stroke="${dk}" stroke-width="3.5"/></g>`;
    if (k === 'hat_noel') out += `<g transform="translate(208 116) rotate(8)"><path d="M-48 6 Q-34 -54 16 -60 Q34 -62 40 -38 Q44 -10 52 6Z" fill="#e0443f" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-54 8 Q0 -2 56 8 Q56 22 0 20 Q-54 22 -54 8Z" fill="#fff" stroke="${dk}" stroke-width="4.5"/><circle cx="40" cy="-44" r="10" fill="#fff" stroke="${dk}" stroke-width="4.5"/></g>`;
    if (k === 'cap') out += `<g transform="translate(200 120)"><path d="M-62 4 Q-60 -52 0 -54 Q60 -52 62 4Q0 -8 -62 4Z" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M40 -2 Q86 -2 92 14 Q64 20 36 10Z" fill="${shade(col, -.18)}" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><circle cx="0" cy="-54" r="6" fill="${shade(col, -.18)}" stroke="${dk}" stroke-width="3.5"/></g>`;
    if (k === 'propeller') out += `<g transform="translate(200 116)"><path d="M-54 6 Q-52 -42 0 -44 Q52 -42 54 6Z" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-30 -36 Q-26 6 -24 6M0 -44 V6M30 -36 Q26 6 24 6" stroke="${dk}" stroke-width="3" fill="none" opacity=".35"/><rect x="-3" y="-60" width="6" height="18" fill="${dk}"/><g class="prop"><ellipse cx="-22" cy="-62" rx="24" ry="6" fill="#ffd24d" stroke="${dk}" stroke-width="3.5"/><ellipse cx="22" cy="-62" rx="24" ry="6" fill="#e0524d" stroke="${dk}" stroke-width="3.5"/></g></g>`;
    if (k === 'sleepcap') out += `<g transform="translate(176 118) rotate(-14)"><path d="M-52 6 Q-40 -50 0 -52 Q40 -52 70 12 Q20 -4 -52 6Z" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-30 -22 L-18 4M-4 -44 L8 -2M22 -34 L34 -2" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/><circle cx="72" cy="14" r="12" fill="#fff" stroke="${dk}" stroke-width="4.5"/></g>`;
    if (k === 'party') out += `<g transform="translate(200 116) rotate(-6)"><path d="M-34 8 L0 -66 L34 8Z" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-22 -8 L-8 6M-8 -30 L12 4M10 -50 L24 -10" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/><circle cx="0" cy="-68" r="9" fill="#ffd24d" stroke="${dk}" stroke-width="4"/></g>`;
    if (k === 'chef') out += `<g transform="translate(200 114)"><path d="M-40 8 L-36 -22 Q-60 -34 -40 -56 Q-24 -74 0 -64 Q24 -74 40 -56 Q60 -34 36 -22 L40 8Z" fill="#fff" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-40 -6 Q0 4 40 -6" stroke="${dk}" stroke-width="3.5" fill="none" opacity=".35"/></g>`;
    if (k === 'beret') out += `<g transform="translate(184 116) rotate(-10)"><path d="M-56 8 Q-62 -30 -10 -40 Q50 -46 62 -6 Q64 8 50 8Z" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-56 8 Q-4 18 50 8" stroke="${dk}" stroke-width="4.5" fill="none"/><path d="M-8 -40 q2 -8 8 -8" stroke="${dk}" stroke-width="5" stroke-linecap="round" fill="none"/></g>`;
    if (k === 'cowboy') out += `<g transform="translate(200 118)"><path d="M-30 6 Q-36 -44 -16 -50 Q0 -42 16 -50 Q36 -44 30 6Z" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-86 2 Q-84 -14 -50 -2 Q0 12 50 -2 Q84 -14 86 2 Q60 22 0 18 Q-60 22 -86 2Z" fill="${shade(col, -.12)}" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-30 -4 Q0 4 30 -4" stroke="#ffd24d" stroke-width="5" fill="none"/></g>`;
    if (k === 'witch') out += `<g transform="translate(200 118) rotate(6)"><path d="M-30 6 L-4 -66 Q0 -72 8 -60 L14 -40 Q34 -28 30 6Z" fill="#3a2f55" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-70 8 Q0 -6 70 8 Q70 20 0 18 Q-70 20 -70 8Z" fill="#3a2f55" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-30 -2 Q0 6 32 -2 L30 6 Q0 14 -30 6Z" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-4 -66 Q10 -78 22 -62" stroke="${dk}" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>`;
    if (k === 'tophat') out += `<g transform="translate(200 118)"><rect x="-34" y="-62" width="68" height="64" rx="5" fill="#2f2a3a" stroke="${dk}" stroke-width="4.5"/><rect x="-34" y="-20" width="68" height="14" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="4"/><path d="M-62 4 Q0 -8 62 4 Q62 16 0 14 Q-62 16 -62 4Z" fill="#2f2a3a" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/></g>`;
    if (k === 'bunnyears') out += `<g transform="translate(200 120)">${[-1, 1].map(s => `<g transform="translate(${s * 28} 0) rotate(${s * 8})"><path d="M-14 6 Q-20 -50 -6 -78 Q10 -84 14 -50 Q16 -20 14 6Z" fill="#fff" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-6 -4 Q-10 -44 -2 -66 Q6 -66 6 -44 Q8 -20 6 -4Z" fill="url(#wg_head_%UID%)"/></g>`).join('')}<path d="M-52 10 Q0 24 52 10" stroke="${dk}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-52 10 Q0 24 52 10" stroke="${col}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
    if (k === 'halo') out += `<g transform="translate(200 76)"><ellipse rx="38" ry="12" fill="none" stroke="${dk}" stroke-width="13"/><ellipse rx="38" ry="12" fill="none" stroke="#ffe07a" stroke-width="7"/><path d="M-26 -4 Q-10 -9 8 -9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
    if (k === 'strawhat') out += `<g transform="translate(200 120)"><path d="M-34 6 Q-36 -40 0 -42 Q36 -40 34 6Z" fill="#f2d089" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-80 6 Q-70 -4 -34 2 Q0 8 34 2 Q70 -4 80 6 Q70 22 0 20 Q-70 22 -80 6Z" fill="#f2d089" stroke="${dk}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-34 -4 Q0 6 34 -4 L34 4 Q0 14 -34 4Z" fill="url(#wg_head_%UID%)" stroke="${dk}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-60 8 Q-30 14 0 14M-50 14 Q-20 18 10 18" stroke="#c9a05a" stroke-width="2.6" fill="none" opacity=".7"/></g>`;
    if (k === 'wreathhead') out += `<g transform="translate(200 118)"><path d="M-62 6 Q0 -34 62 6" stroke="${dk}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M-62 6 Q0 -34 62 6" stroke="#6cc57a" stroke-width="9" fill="none" stroke-linecap="round"/>${[-52, -30, -8, 14, 36, 54].map((x, i) => `<circle cx="${x}" cy="${6 - 34 * (1 - Math.pow(x / 62, 2)) * 0.74 + 0}" r="7" fill="${['#f4a6b8', '#ffd24d', 'url(#wg_head_%UID%)'][i % 3]}" stroke="${dk}" stroke-width="3"/>`).join('')}</g>`;
    const f = wearId(cfg, 'face'), fc = wearCol(cfg, 'face');
    if (f === 'glasses') fout += `<g fill="rgba(255,255,255,.4)" stroke="${dk}" stroke-width="5"><circle cx="${eyeX[0]}" cy="${eyeY}" r="26"/><circle cx="${eyeX[1]}" cy="${eyeY}" r="26"/><path d="M${eyeX[0] + 26} ${eyeY - 4} Q200 ${eyeY - 12} ${eyeX[1] - 26} ${eyeY - 4}" fill="none"/></g>`;
    if (f === 'sunglasses') fout += `<g stroke="${dk}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M${eyeX[0] - 30} ${eyeY - 8} L${eyeX[0] - 58} ${eyeY - 14}M${eyeX[1] + 30} ${eyeY - 8} L${eyeX[1] + 58} ${eyeY - 14}" fill="none"/><path d="M${eyeX[0] - 30} ${eyeY - 14} H${eyeX[0] + 30} Q${eyeX[0] + 30} ${eyeY + 24} ${eyeX[0]} ${eyeY + 24} Q${eyeX[0] - 30} ${eyeY + 24} ${eyeX[0] - 30} ${eyeY - 14}Z" fill="#23202b"/><path d="M${eyeX[1] - 30} ${eyeY - 14} H${eyeX[1] + 30} Q${eyeX[1] + 30} ${eyeY + 24} ${eyeX[1]} ${eyeY + 24} Q${eyeX[1] - 30} ${eyeY + 24} ${eyeX[1] - 30} ${eyeY - 14}Z" fill="#23202b"/><path d="M${eyeX[0] + 30} ${eyeY - 10} Q200 ${eyeY - 20} ${eyeX[1] - 30} ${eyeY - 10}" fill="none"/><path d="M${eyeX[0] - 20} ${eyeY - 4} l12 -2 M${eyeX[0] - 20} ${eyeY + 6} l6 -1 M${eyeX[1] - 20} ${eyeY - 4} l12 -2 M${eyeX[1] - 20} ${eyeY + 6} l6 -1" stroke="#fff" stroke-width="4" opacity=".55" fill="none"/></g>`;
    if (f === 'heartglasses') fout += `<g stroke="${dk}" stroke-width="4.5" stroke-linejoin="round" fill="url(#wg_face_%UID%)" fill-opacity=".85">${eyeX.map(cx => `<path d="M${cx} ${eyeY + 22} C${cx - 36} ${eyeY - 2} ${cx - 22} ${eyeY - 30} ${cx} ${eyeY - 12} C${cx + 22} ${eyeY - 30} ${cx + 36} ${eyeY - 2} ${cx} ${eyeY + 22}Z"/>`).join('')}<path d="M${eyeX[0] + 24} ${eyeY - 6} H${eyeX[1] - 24}" fill="none"/></g>`;
    if (f === 'monocle') fout += `<g fill="rgba(255,255,255,.4)" stroke="${dk}" stroke-width="5"><circle cx="${eyeX[1]}" cy="${eyeY}" r="28"/></g><path d="M${eyeX[1] + 20} ${eyeY + 20} Q${eyeX[1] + 34} ${eyeY + 50} ${eyeX[1] + 26} ${eyeY + 80}" stroke="${dk}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M${eyeX[1] - 14} ${eyeY - 14} q8 -8 18 -6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    if (f === 'starglasses') fout += `<g stroke="${dk}" stroke-width="4.5" stroke-linejoin="round" fill="url(#wg_face_%UID%)" fill-opacity=".9">${eyeX.map(cx => { const y = eyeY, r = 32, pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .5 : r; return `${(cx + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`; }); return `<path d="M${pts.join(' L')}Z"/>`; }).join('')}<path d="M${eyeX[0] + 22} ${eyeY - 2} H${eyeX[1] - 22}" fill="none"/></g>`;
    if (f === 'mustache') fout += `<g transform="translate(200 ${(noseY == null ? eyeY + 12 : noseY + 8)}) scale(.92)"><path d="M0 -2 Q-16 -16 -34 -4 Q-42 2 -48 -8 Q-50 10 -30 12 Q-12 12 0 4 Q12 12 30 12 Q50 10 48 -8 Q42 2 34 -4 Q16 -16 0 -2Z" fill="url(#wg_face_%UID%)" stroke="${dk}" stroke-width="4" stroke-linejoin="round"/></g>`;
    if (X.face[f]) fout += X.face[f](eyeX, eyeY, fc, dk);
    return { hat: out, face: fout };
  }

  /* ============================================================
     renderPet(cfg, opt) → chuỗi SVG
     Phong cách "nhân vật mập tròn": thân+đầu liền một khối trứng, tai nhỏ, mắt chấm bé xíu,
     tay chân ngắn cũn, đuôi cong bên trái, viền nâu, màu phẳng + một mảng bóng.
     cfg: {form, breed, coat, base, accent, accent2, light, pattern, wear:{head,face,neck,body,back:{id,c}}}
     opt: {view: 'full'|'head', anim: true|false}
     ============================================================ */
  function renderPet(cfg, opt) {
    opt = opt || {};
    const b = BREED_BY_ID[cfg.breed] || BREEDS[0];
    const coatDef = b.coats.find(x => x.id === cfg.coat) || b.coats[0];
    const c = {
      base: cfg.base || coatDef.base, accent: cfg.accent || coatDef.accent, accent2: cfg.accent2 || coatDef.accent2 || mix(coatDef.accent, coatDef.base, .35),
      light: cfg.light || coatDef.light, pattern: cfg.pattern || coatDef.pattern, marks: coatDef.marks, tan: coatDef.tan, ragdoll: coatDef.ragdoll, muzzleColor: coatDef.muzzleColor,
    };
    const uid = 'u' + (++_uid);
    const gr = cfg.growth == null ? 1 : Math.max(0, Math.min(1, +cfg.growth));
    const gk = { scale: .56 + .44 * gr, head: 1.2 - .2 * gr, body: .76 + .24 * gr, eye: 1.55 - .55 * gr, ear: 1.2 - .2 * gr };
    const rnd = mulberry(hashStr(b.id + (cfg.coat || '')));
    const isCat = b.form === 'cat', hairless = b.fur === 'none';
    const base = c.base, light = c.light, accent = c.accent;
    const sh = shade(base, -.17);
    const S = () => 'stroke="none"';   // kiểu nhãn dán: không viền từng phần, chỉ có một viền nâu dày quanh cả hình
    const HW = 12, HALO = `fill="${OL}" stroke="${OL}" stroke-width="${HW}" stroke-linejoin="round" stroke-linecap="round"`;
    const TL = (col) => `stroke="${shade(col, -.3)}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"`;
    const fluffy = b.fur === 'fluffy' || b.fur === 'long', curly = b.fur === 'curly';
    const hasSocks = c.pattern === 'bicolor' && (c.marks || b.marks || []).includes('socks');
    const pointsDark = c.pattern === 'points' && !c.ragdoll;
    const limbCol = hasSocks || c.ragdoll ? light : (pointsDark ? accent : base);
    const kx = gk.body * 1.1 * (b.bodyType === 'wide' ? 1.06 : b.bodyType === 'chubby' ? 1.03 : b.bodyType === 'slim' ? .94 : 1);
    const BODY_D = bodyPath(kx), HEAD_D = headPath([b.headScale[0] * gk.head, b.headScale[1] * gk.head]);

    /* ----- khuôn mặt: bé xíu, đặt thấp, cách xa nhau ----- */
    const eyeY = isCat ? 228 : 212, gap = b.eyeGap * (isCat ? .9 : 1.25), er = b.eyeR * 1.05 * gk.eye, eyeX = [200 - gap, 200 + gap];
    /* phụ kiện tự co giãn theo đầu / mắt / thân của từng giống và từng giai đoạn lớn */
    const hsx = b.headScale[0] * gk.head, hsy = b.headScale[1] * gk.head, headTop = 200 - 92 * hsy, bwk = kx / 1.1;
    const faceK = Math.max(.9, Math.min(1.45, .5 * hsx + .5 * er / 13)), eyeXs = eyeX.map(x => 200 + (x - 200) / faceK);
    const muz = b.muzzle, flat = muz === 'flat';
    const noseY = isCat ? 240 : (flat ? 228 : muz === 'long' ? 234 : muz === 'short' ? 232 : 230);
    const mouthY = noseY + (isCat ? 13 : flat ? 16 : muz === 'long' ? 22 : 17);
    const noseCol = isCat ? (hairless ? '#e48b98' : (lum(base) < .22 ? '#8a5a64' : '#e58c98')) : (lum(base) < .2 && c.muzzleColor !== 'accent' ? '#4b3a3e' : '#2b1a1a');

    /* ----- đuôi ----- */
    const T = tailSpec(b); let tail = '';
    tail += `<path d="${T.d}" fill="none" stroke="${OL}" stroke-width="${T.w + HW}" stroke-linecap="round" stroke-linejoin="round"/><path d="${T.d}" fill="none" stroke="${base}" stroke-width="${T.w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const TP = (dash, col, wd, cap) => `<path d="${T.d}" pathLength="100" fill="none" stroke="${col}" stroke-width="${wd || T.w}" stroke-linecap="${cap || 'butt'}" stroke-dasharray="${dash}"/>`;
    if (c.pattern === 'tabby') tail += TP('7 10', accent, T.w - 2);
    else if (c.pattern === 'rosette' || c.pattern === 'spots') tail += TP('.1 11', accent, T.w * .5, 'round');
    else if (c.pattern === 'patches') tail += TP('0 62 38', accent, T.w);
    else if (c.pattern === 'points') tail += TP('100 0', accent, T.w);
    else if (hasSocks) tail += TP('0 80 20', light, T.w);
    else if (c.pattern === 'saddle') tail += TP('0 50 50', accent, T.w);
    else if (c.pattern === 'bicolor') tail += TP('0 78 22', light, T.w);
    tail += `<path d="${T.d}" fill="none" stroke="url(#ov_${uid})" stroke-width="${T.w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (T.pom) tail += `<path d="${furEdge(T.pom[0], T.pom[1], T.pom[2], T.pom[2], 9, 6, 'bump')}" fill="${base}" ${S(5)}/>`;
    const tailG = `<g transform="translate(0 -30)"><g class="tail-g">${tail}</g></g>`;   // đuôi nâng lên, mọc từ lưng-mông chứ không nằm dưới chân

    /* ----- tai ----- */
    const EK = isCat ? .74 : 1, EPx = isCat ? 140 : 150, EPy = isCat ? 134 : 150, es = [b.earScale[0] * gk.ear * EK, b.earScale[1] * gk.ear * EK], spec = earSpec(b.ears);
    const innerCol = hairless ? '#f1aab0' : (pointsDark || (c.pattern === 'bicolor' && b.id === 'husky') ? mix(accent, '#f2a9b3', .35) : mix(base, '#f6a2ae', .72));
    const mirror = (inner) => [false, true].map(m => `<g transform="${m ? 'translate(400 0) scale(-1 1)' : ''} translate(150 130) scale(${m ? 1.08 : .94}) translate(-150 -130)"><g class="earw ${m ? 'er' : 'el'}" style="transform-origin:${EPx}px ${EPy}px">${inner(m)}</g></g>`).join('');
    const earBack = !spec.back ? '' : mirror((m) => `<g transform="translate(${EPx} ${EPy}) scale(${es[0]} ${es[1]}) translate(${-EPx} ${-EPy})">
        <path d="${spec.back[0]}" fill="${pointsDark ? accent : (c.pattern === 'saddle' && !isCat ? accent : (c.pattern === 'patches' && !m ? accent : base))}" ${S(5.5)}/><path d="${spec.back[0]}" fill="url(#ov_${uid})"/>
        ${spec.back[1] ? `<path d="${spec.back[1]}" fill="${innerCol}"/>` : ''}
        ${spec.tuft ? `<path d="${spec.tuft}" stroke="${OL}" stroke-width="4" stroke-linecap="round" fill="none"/>` : ''}
      </g>`);
    const earFront = !spec.front ? '' : mirror((m) => {
      if (spec.front[0] === '__poodle__') return `<path d="${furEdge(84, 204, 40, 62, 11, 7, 'bump')}" fill="${base}" ${S(5.5)}/><path d="${furEdge(84, 204, 24, 42, 8, 5, 'bump')}" fill="${shade(base, -.08)}" opacity=".6"/>`;
      const f = b.ears === 'rose' ? (c.muzzleColor === 'accent' ? accent : base) : (c.pattern === 'points' ? accent : (b.id === 'beagle' ? '#8a4f24' : (c.pattern === 'saddle' ? accent : (b.id === 'dalmatian' ? accent : (c.pattern === 'patches' && !m ? accent : base)))));
      return `<g transform="translate(${EPx} ${EPy}) scale(${es[0]} ${es[1]}) translate(${-EPx} ${-EPy})"><path d="${spec.front[0]}" fill="${f}" ${S(5.5)}/><path d="${spec.front[0]}" fill="url(#ov_${uid})"/>${spec.front[1] ? `<path d="${spec.front[1]}" fill="${shade(f, .18)}" opacity=".7"/>` : ''}${b.ears === 'fold' ? `<path d="M104 152 Q122 120 176 118" stroke="${shade(base, -.25)}" stroke-width="3" fill="none" stroke-linecap="round"/>` : ''}</g>`;
    });
    const earHalo = mirror(() => `<g transform="translate(${EPx} ${EPy}) scale(${es[0]} ${es[1]}) translate(${-EPx} ${-EPy})">${spec.back ? `<path d="${spec.back[0]}" ${HALO}/>` : ''}${spec.front ? (spec.front[0] === '__poodle__' ? '' : `<path d="${spec.front[0]}" ${HALO}/>`) : ''}</g>`) + (spec.front && spec.front[0] === '__poodle__' ? mirror(() => `<path d="${furEdge(84, 204, 40, 62, 11, 7, 'bump')}" ${HALO}/>`) : '');
    const cheekTufts = true ? '' : !fluffy ? mirror(() => `<path d="M90 226 L76 230 L88 240 L78 250 L94 250Z" fill="${base}" ${S(4.2)}/>`) : mirror(() => `<path d="M86 226 L66 232 L84 244 L70 256 L92 256Z" fill="${base}" ${S(5)}/>`);
    const topPuff = curly ? [[170, 108, 30], [200, 98, 32], [230, 108, 30]].map(([x, y, r]) => `<path d="${furEdge(x, y, r, r, 9, 5, 'bump')}" fill="${base}" ${S(5.5)}/>`).join('') : '';

    /* ----- thân ----- */
    const shortLegs = b.legs === 'short';
    const showBib = !hairless && c.pattern !== 'points' && c.pattern !== 'bicolor' && (b.marks || []).includes('chest');
    const bodyBump = curly ? [[78, 340, 22], [322, 340, 22], [124, 388, 20], [276, 388, 20]].map(([x, y, r]) => `<path d="${furEdge(x, y, r, r, 8, 5, 'bump')}" fill="${base}" ${S(5)}/>`).join('') : '';
    const chestTuft = fluffy ? `<path d="M150 292 L166 334 L186 306 L200 346 L214 306 L234 334 L250 292Z" fill="${c.pattern === 'points' && !c.ragdoll ? base : light}" ${S(5)}/>` : '';
    const armX = 38 * kx, armY = 336, fe = 66 * kx;
    const wearBody = accBody(cfg).replace(/cb_%UID%/g, 'cbs_' + uid).replace(/%UID%/g, uid);
    const pat = patternAll(c, b, rnd, eyeY, gap);
    const rf = mulberry(hashStr(b.id + 'fur' + (cfg.coat || '')));
    const furLen = fluffy || curly ? 18 : b.fur === 'medium' ? 14 : 11, furN = fluffy ? 90 : curly ? 50 : b.fur === 'medium' ? 66 : 52;
    const furHead = '', furBody = '';
    const aR = shortLegs ? 20 : 24;
    const bodyG = `
      <g class="body-g" style="transform-origin:200px 392px">
        <g>${curly ? [[78, 340, 22], [322, 340, 22], [124, 388, 20], [276, 388, 20]].map(([x, y, r]) => `<path d="${furEdge(x, y, r, r, 8, 5, 'bump')}" ${HALO}/>`).join('') : ''}<path d="${BODY_D}" ${HALO}/><ellipse cx="${200 - fe}" cy="392" rx="${shortLegs ? 30 : 28}" ry="12" ${HALO}/><ellipse cx="${200 + fe}" cy="392" rx="${shortLegs ? 30 : 28}" ry="12" ${HALO}/></g>
        ${bodyBump}
        <path d="${BODY_D}" fill="${base}"/>
        <g clip-path="url(#cbd_${uid})">
          ${pat}${furBody}
          ${showBib ? `<ellipse cx="200" cy="338" rx="64" ry="44" fill="${light}"/>` : ''}
          ${hairless ? `<path d="M110 322q18 6 34-4M246 318q16 10 36 4M130 366q14 6 30 0M240 366q14 6 30 0" stroke="${accent}" stroke-width="3" fill="none" opacity=".5"/>` : ''}
          <path d="${BODY_D}" fill="url(#ov_${uid})"/>
          <ellipse cx="322" cy="356" rx="96" ry="120" fill="url(#sh_${uid})"/>
          <ellipse cx="200" cy="296" rx="130" ry="30" fill="url(#ao_${uid})"/>
          <ellipse cx="156" cy="336" rx="56" ry="36" fill="url(#hl_${uid})" opacity=".8"/>
          </g>
        <g transform="translate(200 330) scale(${f1(1.15 * bwk)} 1.15) translate(-200 -330)">${wearBody}</g>
        <ellipse class="foot f1" cx="${200 - fe}" cy="392" rx="${shortLegs ? 30 : 28}" ry="12" fill="${limbCol}"/><ellipse class="foot f2" cx="${200 + fe}" cy="392" rx="${shortLegs ? 30 : 28}" ry="12" fill="${limbCol}"/>
        <g class="arm a1"><path d="M${200 - armX} 338 Q${200 - armX - 5} 368 ${200 - armX} 394" fill="none" stroke="${shade(limbCol === base ? base : limbCol, -.32)}" stroke-width="3.6" stroke-linecap="round"/></g>
        <g class="arm a2"><path d="M${200 + armX} 338 Q${200 + armX + 5} 368 ${200 + armX} 394" fill="none" stroke="${shade(limbCol === base ? base : limbCol, -.32)}" stroke-width="3.6" stroke-linecap="round"/></g>
        <g class="wacc-neck" transform="translate(200 296) scale(${f1(1.15 * bwk)} 1) translate(-200 -296)">${accNeck(cfg).replace(/%UID%/g, uid)}</g>
      </g>`;

    /* ----- mặt ----- */
    let muzzleSvg;
    if (isCat) muzzleSvg = `<ellipse cx="200" cy="${noseY + 7}" rx="${muz === 'catLong' ? 29 : 27}" ry="20" fill="${hairless ? shade(base, .1) : (c.pattern === 'points' ? mix(accent, base, .2) : light)}" opacity="${c.pattern === 'bicolor' ? 0 : .95}"/>`;
    else {
      const mm = { normal: [200, 248, 44, 30], long: [200, 254, 38, 36], short: [200, 246, 42, 26], flat: [200, 244, 46, 26] }[muz] || [200, 248, 44, 30];
      const mf = c.muzzleColor === 'accent' ? accent : (c.muzzleColor === 'base' ? shade(base, .1) : (c.pattern === 'saddle' ? accent : light));
      muzzleSvg = `<ellipse cx="${mm[0]}" cy="${mm[1]}" rx="${mm[2]}" ry="${mm[3]}" fill="${mf}" ${S(4.5)}/>`;
    }
    const eyeOpen = (cx) => { const r = f1(er * 1.14); return `<g class="eye-open" style="transform-origin:${cx}px ${eyeY}px"><circle cx="${cx}" cy="${eyeY}" r="${r}" fill="#2e1c1e"/><circle cx="${f1(cx - r * .3)}" cy="${f1(eyeY - r * .34)}" r="${f1(r * .26)}" fill="#fff" opacity=".9"/></g>`; };
    const eyeHappy = (cx) => `<path d="M${f1(cx - er * 1.1)} ${eyeY + 5} Q${cx} ${f1(eyeY - er * 1.3)} ${f1(cx + er * 1.1)} ${eyeY + 5}" stroke="#2b1a1a" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    const eyeSleep = (cx) => `<path d="M${f1(cx - er * 1.05)} ${eyeY - 1} Q${cx} ${f1(eyeY + er * 1.0)} ${f1(cx + er * 1.05)} ${eyeY - 1}" stroke="#2b1a1a" stroke-width="4.6" fill="none" stroke-linecap="round"/>`;
    const brow = (cx, side) => `<g class="brow brow-${side}" style="transform-origin:${cx}px ${eyeY - er - 10}px"><path d="M${cx - 13} ${f1(eyeY - er - 10)} Q${cx} ${f1(eyeY - er - 16)} ${cx + 13} ${f1(eyeY - er - 10)}" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
    const browDots = ((b.marks || []).includes('brows') && c.pattern === 'bicolor') ? eyeX.map(cx => `<ellipse cx="${cx}" cy="${eyeY - er - 18}" rx="11" ry="7" fill="${c.tan || light}" ${S(3)}/>`).join('') : '';
    const blush = eyeX.map((cx, i) => { const sg = i ? 1 : -1, bx = cx + sg * (isCat ? 36 : 28), by = eyeY + (isCat ? 11 : 22), rx = isCat ? 23 : 17, ry = isCat ? 17 : 10; const w = isCat && b.whiskers ? [[-9, -13], [0, 0], [9, 12]].map(([dy, da]) => `<path d="M${f1(bx - sg * 12)} ${f1(by + dy * .6)} L${f1(bx + sg * 32)} ${f1(by + dy * .6 + da * .55)}" stroke="#4b3532" stroke-width="2.7" stroke-linecap="round" fill="none"/>`).join('') : ''; return `<ellipse cx="${bx}" cy="${by}" rx="${rx}" ry="${ry}" fill="${isCat ? '#eaa1a6' : '#f5a3a8'}" opacity="${isCat ? .9 : .8}"/>${w}`; }).join('');

    let noseSvg, mouthSvg;
    const mc = (lum(c.muzzleColor === 'accent' ? accent : light) < .25) ? '#f3e8e4' : '#2b1a1a';
    if (isCat) {
      noseSvg = `<ellipse cx="200" cy="${noseY}" rx="5.2" ry="3.6" fill="${hairless ? '#e48b98' : '#5b3a36'}"/>`;
      mouthSvg = `
        <g class="ms ms-smile"><path d="M190 ${mouthY - 3} Q195 ${mouthY + 7} 200 ${mouthY - 1} Q205 ${mouthY + 7} 210 ${mouthY - 3}" stroke="#d9505e" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
        <g class="ms ms-open"><path d="M187 ${mouthY - 2} Q200 ${mouthY + 24} 213 ${mouthY - 2}Z" fill="#8a2a38" stroke="#2b1a1a" stroke-width="3" stroke-linejoin="round"/><ellipse cx="200" cy="${mouthY + 12}" rx="7" ry="4.6" fill="#f27a8c"/></g>
        <g class="ms ms-frown"><path d="M200 ${noseY + 7} V${mouthY} M200 ${mouthY} Q191 ${mouthY - 8} 182 ${mouthY + 2} M200 ${mouthY} Q209 ${mouthY - 8} 218 ${mouthY + 2}" stroke="#2b1a1a" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>
        <g class="ms ms-flat"><path d="M200 ${noseY + 7} V${mouthY} M190 ${mouthY + 4} H210" stroke="#2b1a1a" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>
        <g class="ms ms-munch"><ellipse cx="200" cy="${mouthY + 4}" rx="9" ry="7" fill="#8a2a38" stroke="#2b1a1a" stroke-width="3"/></g>`;
    } else {
      const nw = flat ? 17 : 19, nh = flat ? 11 : 13;
      noseSvg = `<ellipse cx="200" cy="${noseY}" rx="${nw}" ry="${nh}" fill="${noseCol}" ${S(3)}/><ellipse cx="193" cy="${noseY - 4}" rx="6" ry="3" fill="#fff" opacity=".5"/>`;
      const my = mouthY;
      mouthSvg = `
        <g class="ms ms-smile"><path d="M200 ${noseY + nh} V${my - 2} M200 ${my - 2} Q187 ${my + 13} ${flat ? 170 : 174} ${my - 4} M200 ${my - 2} Q213 ${my + 13} ${flat ? 230 : 226} ${my - 4}" stroke="${mc}" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>
        <g class="ms ms-open"><path d="M178 ${my - 4} Q200 ${my + 44} 222 ${my - 4} Q200 ${my + 8} 178 ${my - 4}Z" fill="#8a2a38" stroke="#2b1a1a" stroke-width="3" stroke-linejoin="round"/><path d="M188 ${my + 20} Q200 ${my + 46} 212 ${my + 20} Q200 ${my + 13} 188 ${my + 20}Z" fill="#f27a8c" stroke="#c4525f" stroke-width="2"/></g>
        <g class="ms ms-frown"><path d="M200 ${noseY + nh} V${my} M200 ${my} Q187 ${my - 11} 174 ${my + 2} M200 ${my} Q213 ${my - 11} 226 ${my + 2}" stroke="${mc}" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>
        <g class="ms ms-flat"><path d="M200 ${noseY + nh} V${my - 2} M188 ${my + 3} H212" stroke="${mc}" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>
        <g class="ms ms-munch"><path d="M183 ${my - 4} Q200 ${my + 26} 217 ${my - 4}Z" fill="#8a2a38" stroke="#2b1a1a" stroke-width="3" stroke-linejoin="round"/></g>`;
    }
    const smileLine = b.smile ? `<path d="M176 ${mouthY - 2} Q170 ${mouthY - 14} 163 ${mouthY - 9}M224 ${mouthY - 2} Q230 ${mouthY - 14} 237 ${mouthY - 9}" stroke="#2b1a1a" stroke-width="3" fill="none" stroke-linecap="round"/>` : '';
    const wrinkle = b.wrinkles ? `<path d="M176 140 Q200 132 224 140 M184 152 Q200 146 216 152" stroke="${hairless ? accent : shade(base, -.4)}" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".6"/>` : '';
    const worn = accHead(cfg, eyeXs, eyeY, noseY); worn.hat = worn.hat.replace(/%UID%/g, uid); worn.face = worn.face.replace(/%UID%/g, uid);

    const whiskers = '';
    const headG = `
      <g class="head-g" style="transform-origin:200px 292px">
        <g clip-path="url(#nb_${uid})"><g>${earHalo}<path d="${HEAD_D}" ${HALO}/></g></g>
        ${earBack}${cheekTufts}${topPuff}
        <path d="${HEAD_D}" fill="${base}"/>
        <g clip-path="url(#chd_${uid})">
          ${pat}${furHead}
          <path d="${HEAD_D}" fill="url(#ov_${uid})"/>
          <ellipse cx="344" cy="256" rx="96" ry="126" fill="url(#sh_${uid})"/>
          <ellipse cx="200" cy="322" rx="160" ry="50" fill="url(#sh_${uid})" opacity=".7"/>
          <ellipse cx="146" cy="150" rx="86" ry="52" fill="url(#hl_${uid})"/>
        </g>
        <g clip-path="url(#cbd_${uid})"><path d="${HEAD_D}" fill="none" stroke="${shade(base, -.24)}" stroke-width="3.6" stroke-linecap="round"/></g>
        ${earFront}
        <g>
          ${muzzleSvg}${wrinkle}${browDots}
          <g class="eyes-set"><g class="es es-open">${eyeX.map((x, i) => eyeOpen(x, i)).join('')}</g><g class="es es-happy">${eyeX.map(eyeHappy).join('')}</g><g class="es es-sleep">${eyeX.map(eyeSleep).join('')}</g></g>
          ${brow(eyeX[0], 'l')}${brow(eyeX[1], 'r')}
          ${noseSvg}${mouthSvg}${smileLine}${whiskers}
          <g class="blush">${blush}</g>
          <g class="wacc-face"><g transform="translate(200 ${eyeY}) scale(${f1(faceK)}) translate(-200 -${eyeY})">${worn.face}</g></g>
        </g>
        <g class="wacc-head" transform="translate(200 ${f1(headTop + 12)}) scale(${f1(1.32 * hsx)}) translate(-200 -120)">${worn.hat}</g>
      </g>`;

    const fx = `
      <g class="fx fx-stink" fill="none" stroke="#7fc25c" stroke-width="5" stroke-linecap="round"><path class="st1" d="M70 270 q-10 -14 0 -26 q10 -12 0 -26"/><path class="st2" d="M200 86 q-10 -14 0 -26 q10 -12 0 -26"/><path class="st3" d="M330 270 q-10 -14 0 -26 q10 -12 0 -26"/></g>
      <g class="fx fx-drool"><path class="dr" d="M${200 + 26} ${mouthY + 8} q-7 14 0 20 q7 -6 0 -20Z" fill="#9fd8ff" stroke="${OL}" stroke-width="3"/></g>
      <g class="fx fx-tear"><path class="tr1" d="M${eyeX[0] - 6} ${eyeY + 14} q-7 13 0 18 q8 -5 0 -18Z" fill="#9fd8ff" stroke="${OL}" stroke-width="3"/><path class="tr2" d="M${eyeX[1] + 6} ${eyeY + 14} q-7 13 0 18 q8 -5 0 -18Z" fill="#9fd8ff" stroke="${OL}" stroke-width="3"/></g>
      <g class="fx fx-zzz" fill="#6a78ff" stroke="${OL}" stroke-width="1.5" font-family="system-ui,sans-serif" font-weight="900"><text class="z1" x="318" y="132" font-size="38">Z</text><text class="z2" x="344" y="98" font-size="30">z</text><text class="z3" x="362" y="70" font-size="22">z</text></g>
      <g class="fx fx-growl"><path d="M110 350 q-10 -8 0 -16 M290 350 q10 -8 0 -16" stroke="#d0506a" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;

    const sc = f1(b.size * .9 * gk.scale);
    const defs = `<defs>
      <clipPath id="cbd_${uid}"><path d="${BODY_D}"/></clipPath><clipPath id="nb_${uid}"><path clip-rule="evenodd" d="M-300 -300H700V800H-300Z ${BODY_D}"/></clipPath><clipPath id="chd_${uid}"><path d="${HEAD_D}"/></clipPath>
      <clipPath id="ce_${uid}"><rect x="40" y="40" width="160" height="130"/></clipPath>
      <linearGradient id="ov_${uid}" x1=".15" y1=".05" x2=".9" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#5a3050" stop-opacity="0"/><stop offset="1" stop-color="#5a3050" stop-opacity=".24"/></linearGradient>
      <radialGradient id="hl_${uid}"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".6" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="ao_${uid}"><stop offset="0" stop-color="#3a1f3a" stop-opacity=".42"/><stop offset="1" stop-color="#3a1f3a" stop-opacity="0"/></radialGradient>
      <radialGradient id="sh_${uid}"><stop offset="0" stop-color="#5a3050" stop-opacity=".22"/><stop offset=".7" stop-color="#5a3050" stop-opacity=".14"/><stop offset="1" stop-color="#5a3050" stop-opacity="0"/></radialGradient>
      <radialGradient id="gs_${uid}"><stop offset="0" stop-color="#3a1f3a" stop-opacity=".55"/><stop offset=".6" stop-color="#3a1f3a" stop-opacity=".25"/><stop offset="1" stop-color="#3a1f3a" stop-opacity="0"/></radialGradient>
      <linearGradient id="rim_${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6dc" stop-opacity=".38"/><stop offset=".3" stop-color="#fff6dc" stop-opacity="0"/><stop offset=".72" stop-color="#8fe0ff" stop-opacity="0"/><stop offset="1" stop-color="#8fe0ff" stop-opacity=".3"/></linearGradient>
      ${['head', 'face', 'neck', 'body', 'back'].map(sl => { const col = wearCol(cfg, sl); return `<linearGradient id="wg_${sl}_${uid}" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${shade(col, .32)}"/><stop offset=".5" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -.3)}"/></linearGradient>`; }).join('')}
      <clipPath id="cbs_${uid}"><path d="${BODY_D}" transform="translate(200 330) scale(${f1(1 / (1.15 * bwk))} 0.8696) translate(-200 -330)"/></clipPath>
    </defs>`;
    const wingBack = false;
    /* đồ đeo lưng: cánh giữ nguyên hình dạng (không bị bóp theo thân), chỉ dời gốc cánh vào đúng vai; cape/ba lô/bóng bay thì co theo thân */
    const backInner = accBack(cfg).replace(/%UID%/g, uid), bkId = wearId(cfg, 'back');
    const backG = !backInner ? '' : ['wings', 'butterfly', 'dragonwing', 'firefly'].includes(bkId)
      ? (() => { const S = 1.15 * Math.max(1, hsx * 1.12), dx = f1(68 * (S - 1.15 * bwk)), th = f1(Math.max(0, hsx - 1) * 80), cp = (id, x) => `<clipPath id="${id}_${uid}"><rect x="${x}" y="-600" width="600" height="1600"/></clipPath>`;
        return `<g transform="translate(200 330) scale(${f1(S)}) translate(-200 -330)">${cp('bkl', -400)}${cp('bkr', 200)}<g clip-path="url(#bkl_${uid})" transform="translate(${dx} 0) rotate(${-th} 134 318)">${backInner}</g><g clip-path="url(#bkr_${uid})" transform="translate(${-dx} 0) rotate(${th} 266 318)">${backInner}</g></g>`; })()
      : `<g transform="translate(200 330) scale(${f1(1.15 * bwk)} 1.15) translate(-200 -330)">${backInner}</g>`;
    const view = opt.view === 'head' ? '50 88 300 232' : /^[-\d. ]+$/.test(opt.view || '') ? ((v, k) => `${f1(200 + (v[0] - 200) * k)} ${f1(396 + (v[1] - 396) * k)} ${f1(v[2] * k)} ${f1(v[3] * k)}`)(opt.view.trim().split(/\s+/).map(Number), sc / .9) : '0 96 400 320';
    return `<svg class="pet ${opt.anim === false ? 'static' : ''} ex-normal" viewBox="${view}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${b.name}">
      ${defs}
      <ellipse class="pet-shadow" cx="200" cy="402" rx="${f1(160 * sc)}" ry="${f1(19 * sc)}" fill="url(#gs_${uid})"/>
      <g class="pet-all" style="transform-origin:200px 396px"><g transform="translate(200 396) scale(${sc}) translate(-200 -396)">
        ${wingBack ? backG : ''}${opt.view === 'head' ? '' : tailG}${wingBack ? '' : backG}${bodyG}${headG}${fx}
      </g></g>
    </svg>`;
  }

  root.PETS = { BREEDS, BREED_BY_ID, PATTERNS, ACCESSORIES, EYE, renderPet, defaultConfig, shade, mix, lum };
})(typeof window !== 'undefined' ? window : globalThis);
