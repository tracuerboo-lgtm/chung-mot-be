/* Bản chơi thử chạy HOÀN TOÀN trong trình duyệt (không cần server):
   - giả lập /api/* và EventSource, dùng chung bộ luật public/core.js với server thật
   - bạn đồng hành là bot "Bạn Mochi"
   - thời gian chạy nhanh x30 để thấy bé đói / mệt / buồn ngủ trong vài phút
   Phải nạp SAU catalog.js + core.js và TRƯỚC app.js. */
(function () {
  // mở link kèm #reset để xóa dữ liệu lưu trong trình duyệt và chơi lại từ đầu
  try { if (location.hash === '#reset') { localStorage.clear(); sessionStorage.clear(); history.replaceState(null, '', location.pathname + location.search); } } catch (e) { /* bỏ qua */ }
  'use strict';
  const Core = window.PetCore, C = window.CATALOG;
  const GROW_BOOST = 1; // tuổi bé chạy theo ngày thật (30 ngày để trưởng thành)
  const SPEED = 30, KEY = 'petduo.demo.v2', BOT = 'Bạn Mochi';
  const now = () => Date.now();
  const ctx = () => ({ now: now(), speed: SPEED, gspeed: GROW_BOOST, online: () => true });
  let room = null;
  try { room = JSON.parse(localStorage.getItem(KEY)); } catch (e) { room = null; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(room)); } catch (e) { /* bỏ qua */ } };

  /* ---------- EventSource giả ---------- */
  const subs = new Set();
  const broadcast = (extra) => { if (!room) return; Core.advance(room, now(), SPEED, GROW_BOOST, true); subs.forEach(s => s.emit(extra)); };
  class FakeES {
    constructor() { this.l = {}; subs.add(this); setTimeout(() => { if (!room) { try { sessionStorage.removeItem('petduo.session'); } catch (e) { /* bỏ qua */ } location.reload(); return; } this.emit(); }, 30); }
    addEventListener(t, f) { this.l[t] = f; } close() { subs.delete(this); }
    emit(extra) { if (!room || !this.l.state) return; this.l.state({ data: JSON.stringify(Object.assign(Core.view(room, 0, ctx()), extra ? { event: extra } : {})) }); }
  }
  window.EventSource = FakeES;

  /* ---------- bot ---------- */
  const botSay = (text, delay) => setTimeout(() => { if (!room) return; room.chat.push({ t: now(), slot: 1, who: BOT, text }); save(); broadcast({ type: 'chat', slot: 1 }); }, delay || 1400);
  const REPLIES = ['Ok nha, mình lo phần của mình rồi!', 'Để mình xem bé thế nào…', 'Bé đáng yêu quá trời ✨', 'Được luôn! Cứ để mình.', 'Mình vừa nhìn bé, bé ổn đó 😄'];
  let lastPoke = 0;
  function botTick() {
    if (!room) return; Core.advance(room, now(), SPEED, GROW_BOOST, true); const s = room.stats, r = room.players[1].role;
    const act = (id) => { const res = Core.handle(room, 1, 'action', { action: id }, ctx()); if (res.save) { save(); broadcast(res.event); return true; } return false; };
    if (r === 'tummy') {
      if (!room.sleeping) { if (s.satiety < 45 && act('feed')) return; if (s.water < 45 && act('water')) return; if (s.hygiene < 35 && act('bath')) return; if (s.hygiene < 75 && Math.random() < .25) act('brush'); }
    } else if (room.sleeping) { if (s.energy >= 85) act('sleep'); }
    else { if (s.energy < 20 && act('sleep')) return; if (s.affection < 45 && act('cuddle')) return; if (s.mood < 45 && act('play')) return; }
    const mine = Core.ROLES[room.players[0].role].stats, low = mine.find(k => s[k] < 25);
    if (low && now() - lastPoke > 150e3) { lastPoke = now(); botSay(({ satiety: 'Bé đói lắm rồi đó, bạn cho bé ăn đi!', water: 'Bé khát nước kìa, bạn cho bé uống nhé!', hygiene: 'Bé bốc mùi rồi, tắm cho bé đi!', mood: 'Bé buồn lắm, bạn chơi với bé đi!', energy: 'Bé buồn ngủ rồi, ru bé ngủ giúp mình!', affection: 'Bé muốn được ôm đó!' })[low], 200); }
  }
  setInterval(botTick, 12000); setInterval(() => broadcast(), 15000);

  /* ---------- fetch giả ---------- */
  const realFetch = window.fetch ? window.fetch.bind(window) : null;
  const reply = (o) => Promise.resolve({ ok: true, json: () => Promise.resolve(o) });
  const ROUTES = ['action', 'chat', 'poke', 'rename', 'buy', 'equip', 'home', 'claim', 'goal', 'profile', 'game', 'album', 'adstart', 'adreward'];
  function api(path, opt) {
    const url = new URL(path, 'http://x'); let b = {}; try { b = opt && opt.body ? JSON.parse(opt.body) : {}; } catch (e) { b = {}; }
    const name = url.pathname.replace('/api/', '');
    if (name === 'create') {
      const role = b.role === 'heart' ? 'heart' : 'tummy', t = now();
      room = Core.newRoom({ code: 'DEMO1', pet: Core.cleanPet(b.pet), name: String(b.name || 'Bạn').slice(0, 14), role, token: 'me', home: b.home, now: t });
      room.players[1] = { name: BOT, role: role === 'tummy' ? 'heart' : 'tummy', token: 'bot', lastSeen: t };
      Core.pushLog(room, t, { who: '', slot: -1, system: true, text: `${BOT} (bot của bản chơi thử) đã vào nuôi chung 💞` });
      room.chat.push({ t, slot: 1, who: BOT, text: 'Chào bạn! Mình là Bạn Mochi, bot đồng hành trong bản chơi thử 🤖 Mình sẽ lo phần của mình, bạn lo phần của bạn nhé.' });
      save(); return reply({ room: 'DEMO1', token: 'me', slot: 0 });
    }
    if (name === 'join') { const n = String(b.name || '').trim().toLowerCase(); if (room && String(b.room || '').toUpperCase() === 'DEMO1' && room.players[0].name.toLowerCase() === n) return reply({ room: 'DEMO1', token: 'me', slot: 0, rejoin: true }); return reply({ error: 'Đây là bản chơi thử: chỉ có 1 phòng với bạn đồng hành là bot. Hãy bấm "Mở sách" để tạo bé mới.' }); }
    if (name === 'stats') return reply({});
    if (name === 'peek') return reply({ error: 'Bản chơi thử không có phòng để vào. Hãy tạo bé mới nhé.' });
    if (ROUTES.includes(name)) {
      if (!room) return reply({ error: 'Phiên đã hết hạn.' });
      const r = Core.handle(room, 0, name, b, ctx());
      if (r.save) { save(); broadcast(r.event); if (name === 'chat') botSay(REPLIES[Math.floor(Math.random() * REPLIES.length)]); if (name === 'poke') botSay('Mình thấy rồi, đang lo đây! 👍', 1800); }
      return reply(r.json);
    }
    return reply({ error: 'Không hỗ trợ trong bản chơi thử.' });
  }
  window.fetch = function (input, opt) { const u = typeof input === 'string' ? input : (input && input.url) || ''; if (u.indexOf('/api/') === 0) return api(u, opt); return realFetch ? realFetch(input, opt) : Promise.reject(new Error('no fetch')); };
})();
