/* Bản ONLINE cho artifact: hai người ở hai máy khác nhau nuôi chung một bé.
   - Giả lập /api/* và EventSource, dùng chung bộ luật public/core.js với server thật.
   - Trạng thái phòng nằm trong kho dữ liệu chung của artifact (capability `db`), mọi người xem thấy ngay.
   - Mỗi thao tác ghi đè qua "khóa ngắn" (acquire) để hai người bấm cùng lúc không mất lượt của nhau.
   Phải nạp SAU catalog.js + core.js và TRƯỚC app.js. */
(function () {
  'use strict';
  // mở link kèm #reset để xóa dữ liệu lưu trong trình duyệt và chơi lại từ đầu
  try { if (location.hash === '#reset') { localStorage.clear(); sessionStorage.clear(); history.replaceState(null, '', location.pathname + location.search); } } catch (e) { /* bỏ qua */ }
  const Core = window.PetCore;
  const SPEED = 1;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const rid = () => Math.random().toString(36).slice(2, 8);
  const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const newCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  const claude = window.claude;
  let db = null, uid = null;
  const ready = (async () => {
    try { db = claude && claude.use ? await claude.use('db') : null; } catch (e) { db = null; }
    try { const u = claude && claude.use ? await claude.use('user') : null; uid = u && u.id ? await u.id() : null; } catch (e) { uid = null; }
    if (!uid) { try { uid = localStorage.getItem('petduo.uid'); if (!uid) { uid = 'g' + rid() + rid(); localStorage.setItem('petduo.uid', uid); } } catch (e) { uid = 'g' + rid() + rid(); } }
    return !!db;
  })();

  const cache = {};     // code -> {room, ev, live:{0:t,1:t}}
  const watching = {};  // code -> {unsub, unsubLive, beat}
  const subs = new Set();
  const lastEv = {};
  const NODB = { error: 'Chưa kết nối được kho dữ liệu chung. Hãy mở bằng tài khoản có quyền "Contributor" (dùng trang và ghi dữ liệu chung).' };
  const ctxFor = (code, slot) => ({ now: Date.now(), speed: SPEED, gspeed: SPEED, online: (sl) => sl === slot || ((cache[code] && cache[code].live[sl]) || 0) > Date.now() - 90e3 });
  const clone = (o) => JSON.parse(JSON.stringify(o));
  document.documentElement.dataset.online = '1';

  /* ---------- mật khẩu phòng: dữ liệu phòng được MÃ HÓA (AES-GCM) bằng khóa sinh từ mật khẩu ---------- */
  const enc8 = new TextEncoder(), dec8 = new TextDecoder();
  const b64 = (buf) => { let s2 = ''; new Uint8Array(buf).forEach(x => { s2 += String.fromCharCode(x); }); return btoa(s2); };
  const unb64 = (t) => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const normAns = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
  const keys = {};     // code -> CryptoKey
  const PWK = (code) => 'petduo.pw.' + code;
  /* mật khẩu phòng lưu ở cả phiên và máy: thoát Safari / mở lại tab vẫn vào được phòng mà không phải nhập lại */
  const pwGet = (code) => { let v = null; try { v = sessionStorage.getItem(PWK(code)); } catch (e) { v = null; } if (!v) { try { v = localStorage.getItem(PWK(code)); } catch (e) { v = null; } } return v; };
  const pwSet = (code, pw) => { try { sessionStorage.setItem(PWK(code), pw); } catch (e) { /* bỏ qua */ } try { localStorage.setItem(PWK(code), pw); } catch (e) { /* bỏ qua */ } };
  window.petduoHasPw = (code) => !!pwGet(code);
  window.petduoPw = (code) => pwGet(code) || '';
  const pwDel = (code) => { try { sessionStorage.removeItem(PWK(code)); } catch (e) { /* bỏ qua */ } try { localStorage.removeItem(PWK(code)); } catch (e) { /* bỏ qua */ } };
  async function deriveKey(code, pw) {
    const base = await crypto.subtle.importKey('raw', enc8.encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc8.encode('petduo:v2:' + code), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function keyFor(code) {
    if (keys[code]) return keys[code];
    const pw = pwGet(code);
    if (!pw) return null; keys[code] = await deriveKey(code, pw); return keys[code];
  }
  async function setPassword(code, pw) { keys[code] = await deriveKey(code, pw); pwSet(code, pw); }
  async function seal(code, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, keys[code], enc8.encode(JSON.stringify(obj))); return { iv: b64(iv), ct: b64(ct) }; }
  async function open(code, d) { if (!d || !d.ct) throw new Error('old'); const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, keys[code], unb64(d.ct)); return JSON.parse(dec8.decode(pt)); }
  /* băm nhanh (không mật mã) chỉ để nhận ra "tên này có trong phòng" mà không lộ tên ra màn hình đăng nhập */
  const nameHash = (code, name) => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const t = 'petduo:nm:' + code + ':' + normAns(name); for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
  const metaOf = (room) => ({ pet: Object.assign({}, room.pet, { name: '', wear: room.equip.wear }), home: room.home, eq: { bed: room.equip.bed, food: room.equip.food, water: room.equip.water, toy: room.equip.toy }, hostName: room.players[0].name, hostRole: room.players[0].role, full: !!room.players[1], pn: room.players.filter(Boolean).map(p => nameHash(room.code, p.name)) });

  /* ===== Chế độ thử đã TẮT. Phòng nào từng được mở khóa để thử sẽ tự trả về như cũ (xu, cấp, đồ sở hữu, đồ đang mặc, nhà) ở lần xem/thao tác kế tiếp ===== */
  try { localStorage.removeItem('petduo.test'); } catch (e) { /* bỏ qua */ }
  function testPatch(room) {
    if (!room || !room.__orig) return;
    const o = room.__orig; room.coins = o.coins; room.inv = o.inv; room.equip = o.equip; room.home = o.home;
    room.players.forEach((p, i) => { if (p && o.xp[i] != null) p.xp = o.xp[i]; }); delete room.__orig;
  }

  /* ---------- khôi phục mật khẩu: không cần cài trước. Khi hai người đã vào phòng, máy tự lưu mật khẩu (mã hóa) bằng khóa sinh từ
     3 đáp án mà mỗi người biết: tên bé, tên người đồng hành, phần mình chăm. Quên mật khẩu → nhập tên mình + 3 đáp án → giải mã ra mật khẩu. ---------- */
  async function recKey(code, answers) {
    const base = await crypto.subtle.importKey('raw', enc8.encode(answers.map(normAns).join('|')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc8.encode('petduo:rec:' + code), iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function makeRecEntry(code, pw, myName, answers) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await recKey(code, answers), enc8.encode(pw));
    return { n: nameHash(code, myName), iv: b64(iv), ct: b64(ct) };
  }
  const recList = (meta) => (meta && Array.isArray(meta.rec) ? meta.rec : []);
  window.petduoRecInfo = async (code, name) => {   // {ok:true} | {none:true} | {error}
    try { if (!(await ready)) return { error: 'Chưa kết nối được kho dữ liệu.' }; code = String(code || '').toUpperCase().trim(); const s = await db.doc('rooms/' + code).get(); if (!s.exists) return { error: 'Không tìm thấy phòng này. Kiểm tra lại mã nhé.' };
      return recList(s.data().meta).some(x => x.n === nameHash(code, name)) ? { ok: true } : { none: true }; } catch (e) { return { error: 'Không đọc được dữ liệu phòng.' }; }
  };
  window.petduoRecover = async (code, name, answers) => {   // trả về mật khẩu nếu đúng hết, ngược lại null
    try { code = String(code || '').toUpperCase().trim(); const s = await db.doc('rooms/' + code).get(); const ent = s.exists && recList(s.data().meta).find(x => x.n === nameHash(code, name)); if (!ent) return null; if (answers.some(a => !normAns(a))) return null;
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(ent.iv) }, await recKey(code, answers), unb64(ent.ct)); return dec8.decode(pt); } catch (e) { return null; }
  };
  const BADPW = 'Sai mật khẩu hoặc tên đăng nhập của phòng này.';

  function viewFor(code, slot) {
    const c = cache[code]; if (!c || !c.room) return null;
    const room = clone(c.room); testPatch(room); Core.advance(room, Date.now(), SPEED, SPEED, true);
    const v = Core.view(room, slot, ctxFor(code, slot));
    if (v.partner) { const t = c.live[1 - slot]; if (t) v.partner.lastSeen = t; }
    return v;
  }
  function emitAll(code, extra) { subs.forEach(s => { if (s.code === code) s.emit(extra); }); }

  function watch(code) {
    if (watching[code] || !db) return; const w = watching[code] = {};
    cache[code] = cache[code] || { room: null, ev: null, live: {} };
    let seq = 0;
    w.unsub = db.doc('rooms/' + code).onSnapshot(async snap => {
      const my = ++seq;
      if (!snap.exists) { cache[code].gone = true; emitAll(code); return; }
      const d = snap.data(); let room; try { await keyFor(code); room = await open(code, d); } catch (e) { if (!keys[code]) { try { window.dispatchEvent(new CustomEvent('petduo:nokey', { detail: code })); } catch (e2) { /* bỏ qua */ } } return; }
      if (my !== seq) return; cache[code].room = room; cache[code].gone = false;
      const ev = d.ev; let extra = null;
      if (ev && ev.id !== lastEv[code]) { const first = lastEv[code] === undefined; lastEv[code] = ev.id; if (!first && ev.by !== mySlot(code)) extra = ev.e; }
      emitAll(code, extra);
    }, () => { /* lỗi đã đóng luồng; bỏ qua */ });
    w.unsubLive = db.collection('rooms/' + code + '/live').onSnapshot(q => { const live = {}; q.docs.forEach(d => { const x = d.data(); if (x && x.t) live[d.id.replace('s', '')] = x.t; }); cache[code].live = live; emitAll(code); }, () => {});
  }
  const mine = {}; const mySlot = (code) => (mine[code] == null ? -1 : mine[code]);
  function beat(code, slot) {
    mine[code] = slot; const w = watching[code]; if (!w || w.beat) return;
    const ping = () => { if (db) db.doc('rooms/' + code + '/live/s' + slot).set({ t: Date.now() }).catch(() => {}); };
    ping(); w.beat = setInterval(ping, 30000);
  }

  // có người vào phòng: bé đang ngủ tự động thì thức dậy (ghi lại để cả hai máy thấy), và tính mốc vắng người từ lúc này
  const entered = {};
  function enterRoom(code, slot) {
    const c = cache[code]; if (!c || !c.room || entered[code + slot]) return; entered[code + slot] = 1;
    if (!(c.room.sleeping && c.room.autoSleep) && Date.now() - c.room.t < 15 * 60e3) return;
    mutateFast(code, (room) => { Core.advance(room, Date.now(), SPEED, SPEED, true); (room.lastIn = room.lastIn || [0, 0])[slot] = Date.now(); return { save: true, by: slot, json: { ok: true } }; });
  }

  /* ---------- EventSource giả ---------- */
  class FakeES {
    constructor(url) {
      const q = new URL(url, 'http://x').searchParams; this.code = (q.get('room') || '').toUpperCase(); this.token = q.get('token'); this.l = {}; subs.add(this); this.slot = -1;
      ready.then(ok => {
        if (!ok) return; watch(this.code);
        const c = cache[this.code]; const room = c && c.room; if (room) this.bind(room);
        setTimeout(() => { if (!(cache[this.code] && cache[this.code].room)) { try { sessionStorage.removeItem('petduo.session'); } catch (e) { /* bỏ qua */ } location.reload(); } }, 9000);
      });
    }
    bind(room) { this.slot = room.players.findIndex(p => p && p.token === this.token); if (this.slot >= 0) { beat(this.code, this.slot); this.emit(); enterRoom(this.code, this.slot); } }
    addEventListener(t, f) { this.l[t] = f; } close() { subs.delete(this); }
    emit(extra) {
      const c = cache[this.code]; if (!c || !c.room || !this.l.state) return;
      if (this.slot < 0) { this.slot = c.room.players.findIndex(p => p && p.token === this.token); if (this.slot < 0) return; beat(this.code, this.slot); }
      const v = viewFor(this.code, this.slot); if (v) this.l.state({ data: JSON.stringify(Object.assign(v, extra ? { event: extra } : {})) });
    }
  }
  window.EventSource = FakeES;
  setInterval(() => subs.forEach(s => s.emit()), 15000);

  /* ---------- ghi trạng thái phòng có khóa ---------- */
  // chạy fn với bộ số ngẫu nhiên cố định theo seed → bản chạy "tạm" ở máy mình và bản chạy chính thức ra cùng kết quả (cùng món đồ chơi rơi ra…)
  function seeded(seed, f) { const old = Math.random; let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; try { return f(); } finally { Math.random = old; } }
  const q = {};
  // Ghi nhanh: áp dụng ngay lên bản trong máy (màn hình đổi tức thì), rồi mới ghi lên kho chung ở nền; nếu kết quả chính thức khác thì sửa lại.
  async function mutateFast(code, fn) {
    const c = cache[code], seed = (Math.random() * 4294967296) >>> 0;
    if (!c || !c.room) return mutate(code, (r, d) => seeded(seed, () => fn(r, d)));
    const local = clone(c.room); const res = seeded(seed, () => fn(local, null));
    if (!res || !res.save || (res.json && res.json.error)) return res || { json: { error: 'Không thực hiện được.' } };
    c.room = local; emitAll(code);
    q[code] = (q[code] || Promise.resolve()).then(async () => {
      let fin; try { fin = await mutate(code, (r, d) => seeded(seed, () => fn(r, d))); } catch (e) { fin = { json: { error: 'Không lưu được lên kho chung. Thử lại nhé.' } }; }
      if (!fin || (fin.json && fin.json.error)) { try { const snap = await db.doc('rooms/' + code).get(); if (snap.exists) { await keyFor(code); c.room = await open(code, snap.data()); } } catch (e) { /* bỏ qua */ } emitAll(code); if (window.PD && window.PD.toast) window.PD.toast((fin && fin.json && fin.json.error) || 'Thao tác chưa được lưu.', 'bad'); }
    });
    return res;
  }
  // gắn nhãn bước để lỗi kho dữ liệu nói rõ nó hỏng ở đâu (get / set / acquire)
  const tag = (label, p) => Promise.resolve(p).catch(e => { const m = (e && (e.code || e.message)) || String(e); const x = new Error(label + ': ' + m); x.code = label + ': ' + m; throw x; });
  async function mutate(code, fn) {
    if (!/^[A-Z0-9]{4,8}$/.test(String(code || ''))) return { json: { error: 'Mã phòng không hợp lệ. Hãy thoát ra và vào lại phòng.' } };
    for (let i = 0; i < 12; i++) {
      const ref = db.doc('rooms/' + code);
      let lk; try { lk = await ref.acquire({ holder: uid + ':' + rid(), ttlMs: 1000 }); } catch (e) { const why = (e && (e.code || e.message)) || '?'; return { json: { error: 'Không ghi được dữ liệu chung (' + why + '). ' + (/grant|perm|denied|forbid|write|role|auth/i.test(String(why)) ? 'Tài khoản này chưa có quyền ghi: nhờ chủ trang cấp quyền Contributor trong Share, rồi đăng nhập đúng tài khoản được mời.' : 'Thử lại nhé.') } }; }
      if (!lk.acquired) { await sleep(160 + Math.random() * 200); continue; }
      const snap = await tag('get', ref.get()); if (!snap.exists) return { json: { error: 'Phòng này không còn nữa.' } };
      const d = snap.data(); let room; try { await keyFor(code); room = await open(code, d); } catch (e) { return { json: { error: BADPW } }; }
      const res = fn(room, d);
      if (res && res.save) { const ev = res.event ? { id: Date.now() + '-' + rid(), by: res.by, e: res.event } : (d.ev || null); const sealed = await seal(code, room); await tag('set', ref.set(JSON.parse(JSON.stringify({ v: 2, iv: sealed.iv, ct: sealed.ct, meta: Object.assign(metaOf(room), (res.rec || (d.meta && d.meta.rec)) ? { rec: res.rec || d.meta.rec } : {}), ev })))); if (cache[code]) { cache[code].room = clone(room); } }
      return res;
    }
    return { json: { error: 'Đang có người thao tác cùng lúc, thử lại nhé.' } };
  }

  /* ---------- fetch giả ---------- */
  const realFetch = window.fetch ? window.fetch.bind(window) : null;
  const reply = (o) => ({ ok: true, json: () => Promise.resolve(o) });
  const ROUTES = ['action', 'chat', 'poke', 'rename', 'buy', 'equip', 'home', 'claim', 'goal', 'profile', 'game', 'album', 'adstart', 'adreward', 'adopt2'];
  const cleanName = (n) => (typeof n === 'string' ? n.trim().slice(0, 14) : '') || 'Bạn';
  // đếm số phòng đã tạo (dùng khi bộ đếm chung chưa có): thử get() của collection, không có thì đọc 1 lần qua onSnapshot
  async function countRooms() {
    const col = db.collection('rooms'), size = (q) => (q && q.size != null ? q.size : (q && q.docs ? q.docs.length : -1));
    if (typeof col.get === 'function') { try { const n = size(await col.get()); if (n >= 0) return n; } catch (e) { /* thử cách khác */ } }
    return new Promise(res => { let un = null, done = false; const fin = (n) => { if (done) return; done = true; try { un && un(); } catch (e) { /* bỏ qua */ } res(n); }; try { un = col.onSnapshot(q => fin(size(q)), () => fin(-1)); } catch (e) { fin(-1); } setTimeout(() => fin(-1), 4000); });
  }
  async function apiInner(path, opt) {
    const url = new URL(path, 'http://x'); let b = {}; try { b = opt && opt.body ? JSON.parse(opt.body) : {}; } catch (e) { b = {}; }
    const name = url.pathname.replace('/api/', ''); const ok = await ready; if (!ok) return reply(NODB);
    if (name === 'stats') {   // tổng số bé đã được nhận nuôi (đếm chung trong kho dữ liệu)
      try {
        const r = db.doc('stats/adopted'), s = await r.get(); let n = s.exists && s.data() && typeof s.data().n === 'number' ? s.data().n : -1;
        if (n < 0) { n = await countRooms(); if (n < 0) return reply({}); try { await r.set({ n }); } catch (e) { /* chỉ đọc */ } }
        return reply({ adopted: n });
      } catch (e) { return reply({}); }
    }
    if (name === 'create') {
      let code; for (let i = 0; i < 6; i++) { code = newCode(); const s = await db.doc('rooms/' + code).get(); if (!s.exists) break; }
      const role = b.role === 'heart' ? 'heart' : 'tummy';
      const pw = String(b.password || ''); if (pw.length < 4) return reply({ error: 'Mật khẩu phòng cần ít nhất 4 ký tự.' });
      const room = Core.newRoom({ code, pet: Core.cleanPet(b.pet), name: cleanName(b.name), role, token: uid, home: b.home, now: Date.now() });
      await setPassword(code, pw); const sealed = await seal(code, room);
      await db.doc('rooms/' + code).set({ v: 2, iv: sealed.iv, ct: sealed.ct, meta: metaOf(room), ev: null });
      try {   // cộng 1 vào bộ đếm số bé được nhận nuôi (lỗi thì bỏ qua, không ảnh hưởng việc tạo phòng)
        const r = db.doc('stats/adopted'), s = await r.get(); let n = s.exists && s.data() && typeof s.data().n === 'number' ? s.data().n + 1 : -1;
        if (n < 0) n = Math.max(1, await countRooms());
        await r.set({ n });
      } catch (e) { /* bỏ qua */ }
      return reply({ room: code, token: uid, slot: 0 });
    }
    if (name === 'peek') {
      const code = (url.searchParams.get('room') || '').toUpperCase().trim(); const s = await db.doc('rooms/' + code).get();
      if (!s.exists || !s.data().meta) return reply({ error: 'Không tìm thấy phòng.' });
      const m = clone(s.data().meta), nmq = url.searchParams.get('name') || ''; m.mine = (m.pn || []).includes(nameHash(code, nmq)); delete m.pn; delete m.rec; delete m.playerNames; if (m.pet) m.pet.name = '';
      return reply(m);
    }
    if (name === 'join') {
      const code = String(b.room || '').toUpperCase().trim(), nm = cleanName(b.name); const s = await db.doc('rooms/' + code).get();
      if (!s.exists) return reply({ error: 'Không tìm thấy phòng này. Kiểm tra lại mã nhé.' });
      const pw = String(b.password || '') || pwGet(code) || ''; if (!pw) return reply({ error: 'Nhập mật khẩu của phòng nhé.' });   // chọn phòng trong danh sách: dùng mật khẩu đã lưu trên máy
      await setPassword(code, pw);
      try { await open(code, s.data()); } catch (e) { pwDel(code); delete keys[code]; return reply({ error: BADPW }); }
      const res = await mutate(code, (room) => {
        const idx = room.players.findIndex(p => p && p.name.toLowerCase() === nm.toLowerCase());
        if (idx >= 0) { room.players[idx].token = uid; return { save: true, json: { room: code, token: uid, slot: idx, rejoin: true } }; }
        if (room.players[1]) return { json: { error: 'Phòng này đã đủ 2 người. Nếu bạn là một trong hai, hãy nhập đúng tên đã dùng.' } };
        room.players[1] = { name: nm, role: room.players[0].role === 'tummy' ? 'heart' : 'tummy', token: uid, lastSeen: Date.now() };
        Core.pushLog(room, Date.now(), { who: '', slot: -1, system: true, text: `${nm} đã vào nuôi chung với ${room.players[0].name} 💞` });
        return { save: true, by: 1, event: { type: 'join' }, json: { room: code, token: uid, slot: 1 } };
      });
      return reply(res.json);
    }
    if (name === 'autorec') {   // tự lưu dữ liệu khôi phục cho người đang đăng nhập (cần đủ 2 người trong phòng)
      let room; const code = String(b.room || '').toUpperCase().trim(); room = cache[code] && cache[code].room; if (!room) { try { const sn = await db.doc('rooms/' + code).get(); if (sn.exists) { await keyFor(code); room = await open(code, sn.data()); } } catch (e) { /* bỏ qua */ } } if (!room) return reply({ ok: true, skip: true });
      const slot = room.players.findIndex(p => p && p.token === b.token); if (slot < 0) return reply({ error: 'Phiên đã hết hạn, hãy vào lại phòng.' });
      const me = room.players[slot], pa = room.players[1 - slot], pw = pwGet(code); if (!pa || !pw) return reply({ ok: true, skip: true });
      const entry = await makeRecEntry(code, pw, me.name, [room.pet.name, me.role, pa.name]);
      const res = await mutate(code, (r, d) => { const list = recList(d && d.meta).filter(x => x && x.n !== entry.n); list.push(entry); return { save: true, rec: list, json: { ok: true } }; });
      return reply(res.json);
    }
    if (ROUTES.includes(name)) {
      const code = String(b.room || '').toUpperCase();
      const res = await mutateFast(code, (room) => {
        const slot = room.players.findIndex(p => p && p.token === b.token); if (slot < 0) return { json: { error: 'Phiên đã hết hạn, hãy vào lại phòng.' } };
        testPatch(room);
        const r = Core.handle(room, slot, name, b, ctxFor(code, slot)); r.by = slot; return r;
      });
      if (res && res.event && res.json && !res.json.error) setTimeout(() => emitAll(code, res.event), 0); // người thao tác thấy hiệu ứng ngay tại máy mình
      return reply(res.json);
    }
    return reply({ error: 'Không hỗ trợ.' });
  }
  async function api(path, opt) {
    try { if (!(window.crypto && crypto.subtle)) return reply({ error: 'Trình duyệt này không hỗ trợ mã hóa (crypto). Hãy mở link bằng Safari hoặc Chrome thay vì trình duyệt trong ứng dụng.' }); return await apiInner(path, opt); }
    catch (e) {
      const why = (e && (e.code || e.message)) || String(e);
      const perm = /grant|perm|denied|forbid|write|role|auth|rule|unauth/i.test(why);
      return reply({ error: 'Lỗi kho dữ liệu chung (' + why + '). ' + (perm ? 'Tài khoản này chưa có quyền: nhờ chủ trang cấp Contributor trong Share, đăng nhập đúng tài khoản được mời, và mở bằng Safari/Chrome.' : 'Thử lại, hoặc mở bằng Safari/Chrome thay vì trình duyệt trong ứng dụng.') });
    }
  }
  window.fetch = function (input, opt) { const u = typeof input === 'string' ? input : (input && input.url) || ''; if (u.indexOf('/api/') === 0) return api(u, opt); return realFetch ? realFetch(input, opt) : Promise.reject(new Error('no fetch')); };
})();
