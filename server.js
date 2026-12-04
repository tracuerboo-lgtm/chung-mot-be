/* Pet Duo — server (Node thuần, không cần cài thư viện)
   - Hai người nuôi chung 1 bé thú cưng, mỗi người giữ một vai.
   - Trạng thái tính theo ĐỒNG HỒ THẬT, kể cả lúc không ai online.
   - Đồng bộ real-time bằng Server-Sent Events (SSE).
   - Luật chơi nằm trong public/core.js (dùng chung với bản chơi thử trong trình duyệt).
   Chạy: node server.js   (PORT=3000, PET_SPEED=1 là tốc độ thật; PET_SPEED=60 để thử nhanh) */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Core = require('./public/core.js');

const PORT = +process.env.PORT || 3000;
const SPEED = +process.env.PET_SPEED || 1;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'rooms.json');
const PUBLIC = path.join(__dirname, 'public');

const rooms = new Map();
const clients = new Map(); // code -> Set<{res, slot}>
const now = () => Date.now();
const rid = (n) => crypto.randomBytes(n).toString('hex');
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode() { let c; do { c = Array.from({ length: 5 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join(''); } while (rooms.has(c)); return c; }
const cleanName = (n) => (typeof n === 'string' ? n.trim().slice(0, 14) : '') || 'Bạn';
const online = (room, slot) => { const set = clients.get(room.code); return !!(set && [...set].some(c => c.slot === slot)); };
const ctxFor = (room) => ({ now: now(), speed: SPEED, online: (sl) => online(room, sl) });

/* ---------- lưu / nạp ---------- */
function load() {
  try {
    const o = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    for (const r of o) {
      // nâng cấp phòng cũ (trước khi có cửa hàng)
      if (!r.equip) { const f = Core.newRoom({ code: r.code, pet: r.pet, name: r.players[0].name, role: r.players[0].role, token: r.players[0].token, now: now() }); r.coins = f.coins; r.inv = {}; r.equip = f.equip; r.home = f.home; r.day = null; }
      rooms.set(r.code, r);
    }
    console.log(`Đã nạp ${rooms.size} phòng`);
  } catch (e) { /* chưa có dữ liệu */ }
}
let saveTimer = null;
function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify([...rooms.values()])); fs.renameSync(DATA_FILE + '.tmp', DATA_FILE); } catch (e) { console.error('Lỗi lưu:', e.message); }
  }, 1500);
}

/* ---------- SSE ---------- */
function broadcast(room, extra) {
  Core.advance(room, now(), SPEED, SPEED, true);
  const set = clients.get(room.code); if (!set) return;
  const ctx = ctxFor(room);
  for (const c of set) {
    const payload = Object.assign(Core.view(room, c.slot, ctx), extra ? { event: extra } : {});
    c.res.write(`event: state\ndata: ${JSON.stringify(payload)}\n\n`);
  }
}

/* ---------- HTTP ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function body(req) {
  return new Promise((ok, no) => {
    let d = ''; req.on('data', c => { d += c; if (d.length > 30000) { no(new Error('Dữ liệu quá lớn')); req.destroy(); } });
    req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch (e) { no(e); } });
  });
}
const auth = (room, token) => room.players.findIndex(p => p && p.token === token);
const ROUTES = new Set(['action', 'chat', 'poke', 'rename', 'buy', 'equip', 'home', 'claim', 'goal', 'profile', 'game', 'album', 'adopt2', 'adstart', 'adreward']);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET' && url.pathname === '/api/events') {
      const room = rooms.get((url.searchParams.get('room') || '').toUpperCase());
      const slot = room ? auth(room, url.searchParams.get('token')) : -1;
      if (!room || slot < 0) { res.writeHead(401); return res.end('unauthorized'); }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 2000\n\n');
      const c = { res, slot }; if (!clients.has(room.code)) clients.set(room.code, new Set()); clients.get(room.code).add(c);
      room.players[slot].lastSeen = now(); (room.lastIn = room.lastIn || [0, 0])[slot] = now();
      Core.advance(room, now(), SPEED, SPEED, true);
      res.write(`event: state\ndata: ${JSON.stringify(Core.view(room, slot, ctxFor(room)))}\n\n`);
      broadcast(room); // báo cho người kia là mình vừa online
      req.on('close', () => { const set = clients.get(room.code); if (set) { set.delete(c); if (!set.size) clients.delete(room.code); } room.players[slot].lastSeen = now(); save(); broadcast(room); });
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/stats') {   // tổng số bé đã được nhận nuôi + số người đang online
      let online = 0; clients.forEach(set => { online += set.size; });
      return json(res, 200, { adopted: rooms.size, online });
    }
    if (req.method === 'POST' && url.pathname === '/api/create') {
      const b = await body(req);
      const role = b.role === 'heart' ? 'heart' : 'tummy', code = newCode(), token = rid(12);
      const room = Core.newRoom({ code, pet: Core.cleanPet(b.pet), name: cleanName(b.name), role, token, home: b.home, now: now() });
      rooms.set(code, room); save();
      return json(res, 200, { room: code, token, slot: 0 });
    }
    if (req.method === 'POST' && url.pathname === '/api/join') {
      const b = await body(req);
      const room = rooms.get(String(b.room || '').toUpperCase().trim());
      if (!room) return json(res, 404, { error: 'Không tìm thấy phòng này. Kiểm tra lại mã nhé.' });
      const name = cleanName(b.name);
      // vào lại: trùng tên với người đã có
      const idx = room.players.findIndex(p => p && p.name.toLowerCase() === name.toLowerCase());
      if (idx >= 0) return json(res, 200, { room: room.code, token: room.players[idx].token, slot: idx, rejoin: true });
      if (room.players[1]) return json(res, 409, { error: 'Phòng này đã đủ 2 người. Nếu bạn là một trong hai, hãy nhập đúng tên đã dùng.' });
      const role = room.players[0].role === 'tummy' ? 'heart' : 'tummy', token = rid(12);
      room.players[1] = { name, role, token, lastSeen: now() };
      Core.pushLog(room, now(), { who: '', slot: -1, system: true, text: `${name} đã vào nuôi chung với ${room.players[0].name} 💞` });
      save(); broadcast(room);
      return json(res, 200, { room: room.code, token, slot: 1 });
    }
    if (req.method === 'GET' && url.pathname === '/api/peek') { // xem thử phòng trước khi vào (chỉ lấy tên bé + vai còn trống)
      const room = rooms.get((url.searchParams.get('room') || '').toUpperCase().trim());
      if (!room) return json(res, 404, { error: 'Không tìm thấy phòng.' });
      return json(res, 200, { pet: Object.assign({}, room.pet, { wear: room.equip.wear }), home: room.home, eq: { bed: room.equip.bed, food: room.equip.food, water: room.equip.water, toy: room.equip.toy }, hostName: room.players[0].name, hostRole: room.players[0].role, full: !!room.players[1], playerNames: room.players.filter(Boolean).map(p => p.name) });
    }
    const m = /^\/api\/(\w+)$/.exec(url.pathname);
    if (req.method === 'POST' && m && ROUTES.has(m[1])) {
      const b = await body(req);
      const room = rooms.get(String(b.room || '').toUpperCase());
      const slot = room ? auth(room, b.token) : -1;
      if (!room || slot < 0) return json(res, 401, { error: 'Phiên đã hết hạn, hãy vào lại phòng.' });
      const r = Core.handle(room, slot, m[1], b, ctxFor(room));
      if (r.save) { save(); broadcast(room, r.event); }
      return json(res, 200, r.json);
    }
    // file tĩnh
    if (req.method === 'GET' || req.method === 'HEAD') {
      let p = decodeURIComponent(url.pathname); if (p === '/') p = '/index.html';
      const f = path.normalize(path.join(PUBLIC, p));
      if (!f.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
      fs.readFile(f, (e, d) => {
        if (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Không tìm thấy'); }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        res.end(req.method === 'HEAD' ? undefined : d);
      });
      return;
    }
    res.writeHead(404); res.end();
  } catch (e) {
    json(res, 400, { error: e.message || 'Lỗi' });
  }
});

// nhịp tim: đẩy trạng thái mới cho mọi người mỗi 15 giây + cộng điểm gắn kết khi cả hai cùng online
setInterval(() => {
  for (const [code, set] of clients) {
    const room = rooms.get(code); if (!room) continue;
    if (new Set([...set].map(c => c.slot)).size === 2) room.bond += 0.25;
    for (const c of set) c.res.write(': hb\n\n');
    broadcast(room);
  }
}, 15000);
// dọn phòng bị bỏ quên hơn 60 ngày
setInterval(() => { const lim = now() - 60 * 864e5; for (const [k, r] of rooms) if (Math.max(...r.players.filter(Boolean).map(p => p.lastSeen)) < lim) rooms.delete(k); save(); }, 6 * 3600e3);

load();
server.listen(PORT, '0.0.0.0', () => console.log(`Pet Duo chạy tại http://localhost:${PORT}  (tốc độ x${SPEED})`));
