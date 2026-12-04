/* Luật chơi dùng chung: server.js (Node) và bản chơi thử trong trình duyệt đều gọi vào đây.
   Không có I/O ở đây: chỉ nhận trạng thái phòng + yêu cầu, trả về kết quả. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./catalog.js'));
  else root.PetCore = factory(root.CATALOG);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C) {
  'use strict';

  const ROLES = {
    tummy: { name: 'Quản gia bụng', icon: '🍖', stats: ['satiety', 'water', 'hygiene'] },
    heart: { name: 'Bạn đồng hành', icon: '💗', stats: ['mood', 'energy', 'affection'] },
  };
  // mất bao nhiêu điểm mỗi PHÚT [thức, ngủ]
  const DECAY = {
    satiety: [100 / 600, 100 / 1500], water: [100 / 480, 100 / 1200], hygiene: [100 / 2160, 0],
    mood: [100 / 540, 100 / 5000], energy: [100 / 840, -100 / 180], affection: [100 / 720, 0],
  };
  // base: hành động gốc (dùng chung thời gian chờ / hoạt ảnh); item: đồ dùng 1 lần
  const ACTIONS = {
    feed: { role: 'tummy', cd: 60e3 }, treat: { role: 'tummy', cd: 180e3 }, water: { role: 'tummy', cd: 45e3 },
    bath: { role: 'tummy', cd: 300e3 }, brush: { role: 'tummy', cd: 90e3 },
    feed_pate: { role: 'tummy', base: 'feed', item: 'pate' }, treat_bone: { role: 'tummy', base: 'treat', item: 'snack_bone' }, water_milk: { role: 'tummy', base: 'water', item: 'milk' },
    feed_tuna: { role: 'tummy', base: 'feed', item: 'tuna' }, treat_cake: { role: 'tummy', base: 'treat', item: 'cake' }, water_coco: { role: 'tummy', base: 'water', item: 'coconut' },
    clean: { role: 'any', cd: 2e3 }, play: { role: 'heart', cd: 60e3 }, cuddle: { role: 'heart', cd: 30e3 }, walk: { role: 'heart', cd: 600e3 }, sleep: { role: 'heart', cd: 15e3 }, nap: { role: 'heart', cd: 15e3 },
  };
  C.items.filter(i => i.cat === 'food').forEach(i => { ACTIONS['eat_' + i.id] = { role: 'tummy', base: i.kind, item: i.id }; });
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const HEX = /^#[0-9a-fA-F]{6}$/;
  const dayKey = (t) => new Date(t + 7 * 3600e3).toISOString().slice(0, 10); // theo giờ Việt Nam

  /* ---------- phòng mới ---------- */
  function defaultHome() { return { theme: 'cozy', wall: C.WALL_COLORS[0], floor: 'wood', slots: { wallL: 'frame_sun', wallR: 'shelf_plant', ceil: 'lamp_pendant', floorL: 'plant_pot', floorR: 'lamp_floor', rug: 'rug_round' } }; }
  function newRoom(o) {
    const t = o.now;
    const room = {
      code: o.code, born: t, t, pet: o.pet, sleeping: false, forcedSleep: false,
      stats: { satiety: 58, water: 62, hygiene: 85, mood: 62, energy: 85, affection: 55 },
      trait: { tummy: 0, heart: 0 }, bond: 0, cd: {}, lastAct: [0, 0], log: [], chat: [],
      coins: C.START_COINS, inv: {}, equip: { wear: { neck: { id: 'collar', c: '#e0524d' } }, food: 'bowl_red', water: 'water_blue', toy: 'toy_ball', bed: 'bed_round', kb: 'kb_paw' },
      home: defaultHome(), day: null, stage: 0,
      players: [{ name: o.name, role: o.role, token: o.token, lastSeen: t }, null],
    };
    if (o.home) { const r = setHome(room, 0, o.home, true); if (r.error) room.home = defaultHome(); }
    pushLog(room, t, { who: '', slot: -1, system: true, text: `${room.pet.name} chào đời! 🎉` });
    return room;
  }
  function pushLog(room, t, e) { room.log.push(Object.assign({ t }, e)); if (room.log.length > 200) room.log.splice(0, room.log.length - 200); }
  function ensureDay(room, t) {
    const k = dayKey(t);
    if (!room.day || room.day.key !== k) room.day = { key: k, counts: {}, claimed: {}, gameCoins: 0, ads: 0, actors: [false, false] };
    return room.day;
  }

  /* ---------- lớn lên theo thời gian thật ---------- */
  function growthOf(room, t, speed) {
    const age = Math.max(0, (t - room.born) * speed + (room.bonusAge || 0)), g = Math.min(1, age / (C.GROW.days * 864e5));
    let i = 0; C.GROW.stages.forEach((st, k) => { if (g >= st[3]) i = k; });
    const st = C.GROW.stages[i], nx = C.GROW.stages[i + 1];
    return { g, id: st[0], name: st[1], icon: st[2], idx: i, pct: nx ? Math.round((g - st[3]) / (nx[3] - st[3]) * 100) : 100, nextName: nx ? nx[1] : null, daysLeft: nx ? Math.max(1, Math.ceil((nx[3] * C.GROW.days * 864e5 - age) / speed / 864e5)) : 0 };
  }

  /* ---------- mô phỏng theo thời gian thật ---------- */
  /* giờ bé tự ngủ (giờ Việt Nam): ngủ trưa 11h–14h, ngủ đêm 22h–6h. Không có ai trong phòng (quá 15 phút không ai thao tác) thì bé tự ngủ; có người vào thì bé thức dậy. */
  const restMul = (room) => { const b = C.BY_ID[room.equip && room.equip.bed]; return (b && b.rest) || 1; };   // giường càng xịn, ngủ hồi năng lượng càng nhanh
  const napWindow = (tm) => { const h = (((tm + 7 * 3600e3) % 864e5) + 864e5) % 864e5 / 3600e3; return (h >= 11 && h < 14) || h >= 22 || h < 6; };
  const IDLE_NAP = 15 * 60e3;
  const napKey = (tm) => { const x = tm + 7 * 3600e3, day = Math.floor(x / 864e5), h = (x % 864e5) / 3600e3; return h < 6 ? (day - 1) + 'n' : h >= 22 ? day + 'n' : day + 'd'; };   // mỗi khung ngủ một khoá, bé ngủ đủ rồi thì không ngủ lại trong cùng khung
  function advance1(room, t, speed, gspeed, present) {
    const gr = growthOf(room, t, gspeed || speed);
    if (room.stage != null && gr.idx > room.stage) { pushLog(room, t, { who: '', slot: -1, system: true, text: `${room.pet.name} đã lớn thành ${gr.name}! ${gr.icon}`, grow: gr.id }); room.stage = gr.idx; addAlbum(room, t, gr.g, { auto: true, cap: `${room.pet.name} lớn thành ${gr.name}` }); }
    room.stage = gr.idx;
    if (room.stage != null && gr.idx > room.stage) { /* ảnh kỷ niệm khi bé lớn */ }
    const wk = () => { if (present && room.autoSleep && room.sleeping) { room.sleeping = false; room.autoSleep = false; room.forcedSleep = false; } };   // có người vào thì bé thức dậy
    let mins = ((t - room.t) / 60000) * speed; if (mins <= 0) { wk(); return; }
    room.t = t; mins = Math.min(mins, 60 * 48); const sp = speed || 1;
    const s = room.stats; let left = mins;
    // chưa có người thứ 2: phần chỉ số của vai còn trống đứng yên (không phạt oan)
    const frozen = new Set(room.players[1] ? [] : ROLES[room.players[0].role === 'tummy' ? 'heart' : 'tummy'].stats);
    while (left > 0) {
      const tm = t - (left / sp) * 60e3;   // thời điểm đang mô phỏng (giờ thật)
      if (!room.sleeping && napWindow(tm) && room.napDone !== napKey(tm) && tm - Math.max(room.lastAct[0] || 0, room.lastAct[1] || 0, (room.lastIn || [])[0] || 0, (room.lastIn || [])[1] || 0) >= IDLE_NAP && !(present && t - tm < 20 * 60e3)) { room.sleeping = true; room.autoSleep = true; room.forcedSleep = false; }
      else if (room.sleeping && room.autoSleep && !napWindow(tm)) { room.sleeping = false; room.autoSleep = false; }
      const dt = Math.min(1, left); left -= dt; const i = room.sleeping ? 1 : 0;
      if (room.nap) { if (room.sleeping) { s.energy += 2.5 * restMul(room) * dt; room.nap.left -= dt; if (room.nap.left <= 0) { room.sleeping = false; room.nap = null; room.forcedSleep = false; } } else room.nap = null; }   // ngủ trưa ~10 phút: hồi nhanh +15
      for (const k of Object.keys(DECAY)) if (!frozen.has(k) || (k === 'energy' && room.sleeping)) s[k] -= DECAY[k][i] * (k === 'energy' && room.sleeping ? restMul(room) : 1) * dt;   // đang ngủ thì năng lượng luôn hồi, kể cả khi chưa có bạn đồng hành
      if (!frozen.has('mood')) for (const k of ['satiety', 'water', 'hygiene']) if (s[k] < 20) s.mood -= 0.09 * dt;
      const np = (room.poops || []).length;   // bé đi vệ sinh bậy: chưa dọn thì bé bẩn dần, để lâu thì bé ốm
      if (np) {
        let oldest = 0; for (const p of room.poops) { p.age = (p.age || 0) + dt; if (p.age > oldest) oldest = p.age; }
        if (!frozen.has('hygiene')) s.hygiene -= 0.05 * np * dt;
        if (np >= 2 && !frozen.has('mood')) s.mood -= 0.03 * dt;
        if (oldest >= 180) {   // để phân quá 3 tiếng bé mới bị ốm
          if (!room.unwell) { room.unwell = true; pushLog(room, t, { who: '', slot: -1, system: true, text: `${room.pet.name} thấy khó chịu vì nhà bẩn lâu quá, bé bắt đầu ốm… 🤒` }); }
          if (!room.sleeping && !frozen.has('energy')) s.energy -= 0.16 * dt;   // ốm thì mệt nhanh hơn
          if (!frozen.has('hygiene')) s.hygiene -= 0.08 * dt;
          if (!frozen.has('mood')) s.mood -= 0.1 * dt;
        }
      } else room.unwell = false;
      if (!room.sleeping && (room.pooDue || 0) >= 1) { room.digest = (room.digest || 0) + dt; if (room.digest >= 3) { room.digest = 0; spawnPoop(room); } }
      for (const k of Object.keys(s)) s[k] = clamp(s[k]);
      if (!room.sleeping && s.energy <= 0) { room.sleeping = true; room.forcedSleep = true; }
      if (room.sleeping && s.energy >= 100) { if (room.autoSleep) room.napDone = napKey(tm); room.sleeping = false; room.forcedSleep = false; room.autoSleep = false; room.nap = null; }
      const tBad = ['satiety', 'water', 'hygiene'].some(k => s[k] < 15), tGood = ['satiety', 'water', 'hygiene'].every(k => s[k] > 50);
      const hBad = ['mood', 'energy', 'affection'].some(k => s[k] < 15), hGood = ['mood', 'energy', 'affection'].every(k => s[k] > 50);
      if (!frozen.has('satiety')) room.trait.tummy = clamp(room.trait.tummy + (tBad ? -0.7 : tGood ? 0.25 : 0) * dt, -100, 100);
      if (!frozen.has('mood')) room.trait.heart = clamp(room.trait.heart + (hBad ? -0.7 : hGood ? 0.25 : 0) * dt, -100, 100);
    }
    wk();
  }
  /* ---------- bé thứ hai: các trường riêng từng bé được hoán đổi vào room để dùng lại toàn bộ luật cũ ---------- */
  const PET_KEYS = ['pet', 'stats', 'trait', 'bond', 'sleeping', 'forcedSleep', 'autoSleep', 'napDone', 'nap', 'poops', 'unwell', 'digest', 'pooDue', 'stage', 'born', 'bonusAge', 'cd'];
  const EQ_KEYS = ['wear', 'bed'];
  function withPet(room, i, fn) {
    if (!i || !room.p2) return fn();
    const p2 = room.p2, keep = {}, eqKeep = {};
    PET_KEYS.forEach(k => { keep[k] = room[k]; room[k] = p2[k]; });
    EQ_KEYS.forEach(k => { eqKeep[k] = room.equip[k]; room.equip[k] = p2.equip[k]; });
    try { return fn(); } finally {
      PET_KEYS.forEach(k => { p2[k] = room[k]; room[k] = keep[k]; });
      EQ_KEYS.forEach(k => { p2.equip[k] = room.equip[k]; room.equip[k] = eqKeep[k]; });
    }
  }
  function advance(room, t, speed, gspeed, present) {
    const t0 = room.t; advance1(room, t, speed, gspeed, present);
    if (room.p2) { const t1 = room.t; room.t = t0; withPet(room, 1, () => advance1(room, t, speed, gspeed, present)); room.t = t1; }
  }

  /* ---------- mở khóa bé thứ hai ---------- */
  const TWIN_LV = 12, TWIN_COINS = 150;
  const bedsOwned = (room) => C.items.filter(i => i.cat === 'bed' && owned(room, i.id)).length;
  function twinInfo(room) {
    const tw = room.twin || {}, unlocked = maxLevelOf(room) >= TWIN_LV && room.stage >= 2 && !!room.players[1];
    const s1 = bedsOwned(room) >= 2, s2 = (tw.days || 0) >= 2 && !!tw.both;
    return { unlocked, done: !!room.p2, lv: TWIN_LV, reward: TWIN_COINS, days: Math.min(2, tw.days || 0), both: !!tw.both, steps: [s1, s2, !!room.p2] };
  }
  function twinTick(room, ctx) {
    if (room.p2 || !room.players[1] || !twinInfo(room).unlocked) return;
    const tw = room.twin || (room.twin = { days: 0, last: null, bad: false, seen: false, both: false }), k = dayKey(ctx.now);
    if (tw.last !== k) { if (tw.last && tw.seen) tw.days = tw.bad ? 0 : (tw.days || 0) + 1; tw.last = k; tw.bad = false; tw.seen = false; }
    tw.seen = true; if (['satiety', 'water', 'hygiene', 'mood'].some(x => room.stats[x] < 25)) tw.bad = true;
    if (ctx.online && ctx.online(0) && ctx.online(1)) tw.both = true;
  }
  function adoptSecond(room, slot, b, ctx) {
    const ti = twinInfo(room);
    if (room.p2) return { error: 'Nhà mình đã có hai bé rồi.' };
    if (!ti.unlocked) return { error: 'Chưa mở khóa bé thứ hai.' };
    if (!ti.steps[0]) return { error: 'Hãy mua giường thứ hai trước nhé.' };
    if (!ti.steps[1]) return { error: 'Cần chăm bé thật tốt 2 ngày và cả hai bạn cùng online ít nhất một lần.' };
    const pet = cleanPet(b.pet), t = ctx.now;
    room.p2 = { pet, stats: { satiety: 58, water: 62, hygiene: 85, mood: 62, energy: 85, affection: 55 }, trait: { tummy: 0, heart: 0 }, bond: 0, cd: {}, sleeping: false, forcedSleep: false, stage: 0, born: t, poops: [], equip: { wear: { neck: { id: 'collar', c: '#e0524d' } }, bed: 'bed_round' } };
    room.coins += TWIN_COINS; room.inv.collar_duo = (room.inv.collar_duo || 0) + 2;
    pushLog(room, t, { who: '', slot: -1, system: true, text: `${pet.name} đã về nhà! Thêm một bé nữa, thưởng ${TWIN_COINS} xu 🎉` });
    return { coins: TWIN_COINS };
  }

  function spawnPoop(room) {
    room.poops = room.poops || [];
    if (room.poops.length >= 4) { room.pooDue = Math.min(room.pooDue, 1); return; }
    let x, y, ok, n = 0;
    do { x = Math.random() < .5 ? 10 + Math.random() * 20 : 70 + Math.random() * 20; y = 70 + Math.random() * 14; ok = room.poops.every(p => Math.hypot((p.x - x), (p.y - y) * 1.6) > 14); } while (!ok && ++n < 12);
    room.poops.push({ id: Math.floor(room.t) + '' + Math.floor(Math.random() * 1000), x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, age: 0 });
    room.pooDue -= 1;
  }
  function personality(tr) {
    const T = tr.tummy, H = tr.heart;
    if (Math.abs(T) < 25 && Math.abs(H) < 25) return { key: 'forming', title: 'Tính cách đang hình thành', icon: '🌱', desc: 'Bé còn nhỏ, cách hai bạn chăm sẽ định hình bé.' };
    if (T >= 25 && H >= 25) return { key: 'angel', title: 'Thiên thần ngoan ngoãn', icon: '😇', desc: 'No đủ, vui đủ — bé tin tưởng cả hai người.' };
    if (T >= 25 && H <= -25) return { key: 'noble', title: 'Quý tộc lạnh lùng', icon: '🧐', desc: 'Ăn sung mặc sướng nhưng thiếu tình cảm nên bé hơi kiêu kỳ.' };
    if (T <= -25 && H >= 25) return { key: 'glutton', title: 'Cậu ấm đòi ăn', icon: '🍪', desc: 'Được cưng chiều nhưng hay bị đói nên bé nhõng nhẽo, mè nheo.' };
    if (T <= -25 && H <= -25) return { key: 'wild', title: 'Nhóc hoang dã', icon: '🐾', desc: 'Bị bỏ bê cả hai mặt, bé tự lập... theo kiểu hơi dữ.' };
    if (T <= -25) return { key: 'scrappy', title: 'Ăn vụng gắt gỏng', icon: '😾', desc: 'Hay bị đói/khát/bẩn nên bé cục cằn, thấy gì cũng tha.' };
    if (T >= 25) return { key: 'neat', title: 'Sang chảnh sạch sẽ', icon: '✨', desc: 'Được chăm bụng và lông rất kỹ, bé khá điệu đà.' };
    if (H <= -25) return { key: 'gloomy', title: 'Ủ dột cô đơn', icon: '🌧️', desc: 'Thiếu người chơi cùng nên bé hay ngồi một góc.' };
    return { key: 'clingy', title: 'Bám người nhõng nhẽo', icon: '🥰', desc: 'Được chơi và ôm nhiều nên bé bám người lắm.' };
  }
  function look(room) {
    const s = room.stats, p = personality(room.trait), fx = [], hints = [];
    if (room.sleeping) fx.push('zzz');
    const dg = !!(room.pet && room.pet.form === 'dog'), V = (c, d) => dg ? d : c;   // mèo và chó có lời thoại riêng, không dùng chung
    if (room.unwell) { fx.push('stink'); hints.unshift({ role: 'tummy', text: V('Bé ốm vì nhà bẩn lâu quá… dọn giúp bé với 🧹', 'Bé ốm vì nhà bẩn lâu quá, gâu… dọn giúp bé với 🧹') }); }
    if (s.hygiene < 25) { fx.push('stink'); hints.push({ role: 'tummy', text: V('Bé hơi bốc mùi… 💨', 'Lông bé bết hết rồi, bốc mùi quá… 💨') }); }
    if (s.satiety < 25) { fx.push('growl', 'drool'); hints.push({ role: 'tummy', text: V('Bụng bé kêu ọt ọt, meo…', 'Bụng bé kêu ọt ọt, gâu…') }); }
    if (s.water < 25) hints.push({ role: 'tummy', text: V('Bé liếm môi, khát nước lắm…', 'Bé thè lưỡi thở hổn hển, khát nước lắm…') });
    if (s.mood < 25) { fx.push('tear'); hints.push({ role: 'heart', text: V('Bé buồn thiu, ai chơi với bé với… meo', 'Bé buồn thiu, đuôi cụp xuống, ai chơi với bé với…') }); }
    if (s.affection < 25) hints.push({ role: 'heart', text: V('Bé cứ dụi dụi vào chân, muốn được ôm…', 'Bé cứ vẫy đuôi nhìn quanh, muốn được ôm…') });
    if (s.energy < 20 && !room.sleeping) hints.push({ role: 'heart', text: V('Bé ngáp ngắn ngáp dài, mắt díp lại rồi…', 'Bé thở phì phò, buồn ngủ rồi…') });
    const vals = Object.values(s), min = Math.min(...vals), avg = vals.reduce((a, b) => a + b, 0) / 6;
    let face = 'normal';
    if (room.sleeping) face = 'sleep'; else if (min < 8 || room.unwell) face = 'sick'; else if (s.mood < 25) face = 'sad'; else if (s.energy < 20) face = 'sleepy';
    else if ((p.key === 'wild' || p.key === 'scrappy') && min < 40) face = 'grumpy'; else if (avg > 72 && s.mood > 60) face = 'happy';
    const speech = hints.length ? hints[0].text : (room.sleeping ? V('Rừ… rừ… khò…', 'Khìu… khìu…') : avg > 72 ? V('Meo! Hôm nay vui ghê!', 'Gâu! Hôm nay vui ghê!') : V('Bé ổn, nhưng đừng quên bé nhé, meo.', 'Bé ổn, nhưng đừng quên bé nhé, gâu.'));
    return { face, fx, speech, hints, personality: p };
  }

  /* ---------- sở hữu / đồ ---------- */
  const owned = (room, id) => { const it = C.BY_ID[id]; return !!it && (it.free || (room.inv[id] || 0) > 0); };
  const bondLevel = (b) => Math.floor(Math.sqrt(b / 8)) + 1;
  const bondNext = (b) => { const L = bondLevel(b); return { from: Math.pow(L - 1, 2) * 8, to: Math.pow(L, 2) * 8 }; };
  /* ---------- hồ sơ người chăm: nickname, avatar, kinh nghiệm, cấp độ ---------- */
  const PF = C.PROFILE;
  const dn = (p) => (p && (p.nick || p.name)) || 'Bạn';
  const prof = (room, slot) => { const p = room.players[slot]; if (!p) return null; if (p.xp == null) p.xp = 0; if (!p.avatar) p.avatar = slot ? 'bunny' : 'bear'; if (!p.frame) p.frame = 'plain'; if (p.nick == null) p.nick = ''; return p; };
  const profView = (room, slot) => { const p = prof(room, slot); if (!p) return null; const lv = PF.levelOf(p.xp), a = PF.xpTotal(lv), b = lv >= PF.MAX_LEVEL ? a : PF.xpTotal(lv + 1); return { nick: dn(p), avatar: p.avatar, frame: p.frame, level: lv, xp: p.xp, xpFrom: a, xpTo: b, title: PF.titleOf(lv) }; };
  const maxLevelOf = (room) => Math.max(...[0, 1].map(i => { const p = prof(room, i); return p ? PF.levelOf(p.xp) : 1; }));
  function addXp(room, slot, amount, ctx) {
    const p = prof(room, slot); if (!p || !(amount > 0)) return; if (ctx) ctx.xpg = (ctx.xpg || 0) + Math.round(amount);
    const before = PF.levelOf(p.xp); p.xp += Math.round(amount); const after = PF.levelOf(p.xp);
    for (let lv = before + 1; lv <= after; lv++) {
      const r = PF.levelReward(lv); room.coins += r.coins; let toyTxt = '';
      if (r.toy) { const L = C.items.filter(i => i.drop && !owned(room, i.id)); if (L.length) { const t = L[Math.floor(Math.random() * L.length)].id; room.inv[t] = 1; toyTxt = ` và đồ chơi ${C.BY_ID[t].name}`; } }
      const unl = [...PF.AVATARS.filter(x => x[2] === lv).map(x => 'avatar ' + x[1]), ...PF.FRAMES.filter(x => x[2] === lv).map(x => x[1])];
      pushLog(room, ctx.now, { who: '', slot: -1, system: true, text: `${dn(p)} lên cấp ${lv}! Thưởng ${r.coins} xu${toyTxt}${unl.length ? ' · mở khóa ' + unl.join(', ') : ''} 🌟`, levelup: lv, lvslot: slot });
    }
  }
  function setProfile(room, slot, b, ctx) {
    const p = prof(room, slot), lv = PF.levelOf(p.xp);
    if (b.nick != null) { const n = String(b.nick).replace(/\s+/g, ' ').trim().slice(0, 14); p.nick = n; }
    if (b.avatar) { const a = PF.AVATARS.find(x => x[0] === b.avatar); if (!a) return { error: 'Avatar không có.' }; if (a[2] > lv) return { error: `Avatar này mở ở cấp ${a[2]}.` }; p.avatar = a[0]; }
    if (b.frame) { const f = PF.FRAMES.find(x => x[0] === b.frame); if (!f) return { error: 'Khung không có.' }; if (f[2] > lv) return { error: `Khung này mở ở cấp ${f[2]}.` }; p.frame = f[0]; }
    return { ok: true };
  }

  /* ---------- nhiệm vụ tích lũy ---------- */
  const lifeOf = (room) => (room.life || (room.life = { counts: {}, claimed: {} }));
  const bump = (room, key) => { const l = lifeOf(room); l.counts[key] = (l.counts[key] || 0) + 1; };
  function goalValue(room, m, t, gs) {
    const l = lifeOf(room), cn = l.counts;
    switch (m) {
      case 'stage': return growthOf(room, t, gs).idx;
      case 'days': return Math.floor(Math.max(0, (t - room.born) * gs + (room.bonusAge || 0)) / 864e5);
      case 'bond': return bondLevel(room.bond);
      case 'wealth': return room.coins;
      case 'toys': return C.items.filter(i => i.drop && (room.inv[i.id] || 0) > 0).length;
      case 'care': return ['feed', 'water', 'bath', 'brush', 'play', 'cuddle', 'walk'].reduce((s, k2) => s + (cn[k2] || 0), 0);
      default: return cn[m] || 0;
    }
  }
  function claimGoal(room, slot, gid, ctx) {
    const g = C.GOALS.find(x => x.id === gid); if (!g) return { error: 'Không có nhiệm vụ này.' };
    const l = lifeOf(room); if (l.claimed[gid]) return { error: 'Đã nhận thưởng rồi.' };
    if (goalValue(room, g.m, ctx.now, ctx.gspeed || ctx.speed) < g.target) return { error: 'Chưa hoàn thành nhiệm vụ.' };
    l.claimed[gid] = true; room.coins += g.reward; addXp(room, slot, 25, ctx); let toy = null, extra = 0;
    let wear = null;
    if (g.wear && C.BY_ID[g.wear]) { wear = g.wear; room.inv[wear] = 1; }
    if (g.toy) {
      const L = C.items.filter(i => i.drop && !owned(room, i.id));
      if (L.length) { toy = L[Math.floor(Math.random() * L.length)].id; room.inv[toy] = 1; } else { extra = 60; room.coins += extra; }
    }
    const who = dn(room.players[slot]);
    pushLog(room, ctx.now, { who, slot, text: `${who} hoàn thành nhiệm vụ "${g.label}" 🏆${toy ? ` và nhận ${C.BY_ID[toy].name}` : ''}${wear ? ` và nhận phụ kiện hiếm ${C.BY_ID[wear].name}` : ''}` });
    return { ok: true, coins: g.reward + extra, toy, wear };
  }
  function missionProgress(room, m) {
    const d = room.day || { counts: {}, actors: [false, false] };
    if (m.type === 'both') return d.actors.filter(Boolean).length;
    return Math.min(m.target, d.counts[m.type] || 0);
  }

  /* ---------- view: mỗi người chỉ thấy số của vai mình ---------- */
  function view0(room, slot, ctx) {
    const me = room.players[slot], other = room.players[1 - slot], t = ctx.now;
    ensureDay(room, t);
    const myStats = {}, cd = {};
    for (const k of Object.keys(room.stats)) myStats[k] = Math.round(room.stats[k] * 10) / 10;   // thấy cả chỉ số của bạn kia để nhắc nhau (chỉ chăm được phần của vai mình)
    for (const [id, a] of Object.entries(ACTIONS)) if (a.role === me.role || a.role === 'any') cd[id] = Math.max(0, (room.cd[a.base || id] || 0) - t);
    return Object.assign({
      code: room.code, serverNow: t, speed: ctx.speed,
      pet: Object.assign({}, room.pet, { wear: room.equip.wear, growth: Math.round(growthOf(room, t, ctx.gspeed || ctx.speed).g * 100) / 100 }), stage: (({ id, name, icon, pct, nextName, g, daysLeft }) => ({ id, name, icon, pct, nextName, g, daysLeft }))(growthOf(room, t, ctx.gspeed || ctx.speed)), born: room.born, sleeping: room.sleeping, forcedSleep: !!room.forcedSleep,
      maxLevel: maxLevelOf(room),
      you: Object.assign({ slot, name: me.name, role: me.role }, profView(room, slot)),
      partner: other ? Object.assign({ name: other.name, role: other.role }, profView(room, 1 - slot), { online: ctx.online(1 - slot), lastSeen: other.lastSeen }) : null,
      stats: myStats, rates: Object.fromEntries(Object.keys(myStats).map(k => [k, -DECAY[k][room.sleeping ? 1 : 0] * (k === 'energy' && room.sleeping ? restMul(room) : 1) * ctx.speed])), cooldowns: cd,
      bond: Math.floor(room.bond), bondLevel: bondLevel(room.bond), bondNext: bondNext(room.bond),
      coins: room.coins, inv: room.inv, equip: room.equip, home: room.home, poops: room.poops || [], streak: streakView(room, slot, t), album: room.album || [],
      missions: C.MISSIONS.map(m => ({ id: m.id, role: m.role, label: m.label, target: m.target, reward: m.reward, progress: missionProgress(room, m), claimed: !!room.day.claimed[m.id] })),
      goals: C.GOALS.map(g => ({ id: g.id, m: g.m, label: g.label, target: g.target, reward: g.reward, toy: !!g.toy, wear: g.wear || null, wearName: g.wear && C.BY_ID[g.wear] ? C.BY_ID[g.wear].name : null, progress: Math.min(g.target, goalValue(room, g.m, t, ctx.gspeed || ctx.speed)), claimed: !!lifeOf(room).claimed[g.id] })),
      gameCoins: room.day.gameCoins, gameCap: C.GAME_DAILY_CAP, ads: { n: room.day.ads || 0, max: C.AD.daily, coins: C.AD.coins },
      log: room.log.slice(-40), chat: room.chat.slice(-60),
    }, look(room));
  }

  const P2_DROP = ['code', 'serverNow', 'speed', 'maxLevel', 'you', 'partner', 'coins', 'inv', 'home', 'streak', 'album', 'missions', 'goals', 'gameCoins', 'gameCap', 'ads', 'log', 'chat', 'twin'];
  function view(room, slot, ctx) {
    const v = view0(room, slot, ctx);
    v.twin = twinInfo(room);
    if (room.p2) { const w = withPet(room, 1, () => view0(room, slot, ctx)); P2_DROP.forEach(k => delete w[k]); v.p2 = w; }
    return v;
  }

  /* ---------- hành động chăm bé ---------- */
  function doAction(room, slot, id, ctx) {
    const a = ACTIONS[id], me = room.players[slot];
    if (!a) return { error: 'Hành động không tồn tại.' };
    if (a.role !== 'any' && a.role !== me.role && !((id === 'sleep' || id === 'nap') && !room.players[1])) return { error: `Việc này thuộc vai "${ROLES[a.role].name}" — hãy nhờ bạn đồng hành.` };
    const t = ctx.now; advance(room, t, ctx.speed, ctx.gspeed, true); ensureDay(room, t);
    const base = a.base || id, s = room.stats, left = (room.cd[base] || 0) - t;
    if (left > 0) return { error: 'Chờ chút nhé, chưa dùng lại được.', wait: left };
    if (a.item && (room.inv[a.item] || 0) < 1) return { error: `Bạn chưa có ${C.BY_ID[a.item].name}. Ghé cửa hàng nhé!` };
    const sl = room.sleeping, sat0 = s.satiety, wat0 = s.water; let msg = '', anim = base, fxmsg = '';
    const asleepErr = (txt) => ({ error: txt || 'Bé đang ngủ mà…' });
    switch (id) {
      case 'feed': case 'feed_pate': case 'feed_tuna': {
        if (sl) return asleepErr('Bé đang ngủ, đừng đánh thức! Nhờ bạn kia dỗ bé dậy trước.');
        if (s.satiety >= 96) return { error: 'Bé no căng rồi, không ăn nổi nữa!' };
        if (s.satiety > 70) { s.mood -= 6; fxmsg = 'Bé ăn hơi nhiều, no quá…'; }
        if (id === 'feed') { s.satiety += 32; msg = 'cho bé ăn'; } else if (id === 'feed_tuna') { s.satiety += 45; s.mood += 14; msg = 'mở hộp cá ngừ cho bé 🥫'; } else { s.satiety += 50; s.mood += 8; msg = 'cho bé ăn pate cá hồi 🐟'; }
        s.hygiene -= 1; break; }
      case 'treat': case 'treat_bone': case 'treat_cake': {
        if (sl) return asleepErr();
        if (id === 'treat') { s.satiety += 10; s.mood += 12; msg = 'ném bánh quy cho bé 🍪 (bé nhảy lên đớp luôn!)'; } else if (id === 'treat_cake') { s.satiety += 6; s.mood += 34; msg = 'thưởng bé bánh kem mini 🧁'; } else { s.satiety += 8; s.mood += 24; msg = 'thưởng bé xương gặm thơm 🦴'; }
        s.hygiene -= 1; break; }
      case 'water': case 'water_milk': case 'water_coco': {
        if (sl) return asleepErr();
        if (s.water >= 96) return { error: 'Bé uống no nước rồi.' };
        if (id === 'water') { s.water += 38; msg = 'cho bé uống nước'; } else if (id === 'water_coco') { s.water += 46; s.mood += 10; s.satiety += 4; msg = 'khui nước dừa mát cho bé 🥥'; } else { s.water += 50; s.mood += 5; msg = 'rót sữa dê ấm cho bé 🥛';
          const dm = ensureDay(room, t);   // sữa giúp bé lớn nhanh hơn một chút (tối đa 4 lần/ngày)
          if ((dm.milk || 0) < 4) { dm.milk = (dm.milk || 0) + 1; room.bonusAge = (room.bonusAge || 0) + 3 * 36e5; msg += ' — bé lớn nhanh hơn một chút 🍼'; } else msg += ' (hôm nay bé đã uống đủ sữa tăng trưởng)'; }
        break; }
      case 'clean':
        if (!(room.poops || []).length) return { error: 'Nhà sạch bong rồi, bé chưa đi bậy.' };
        { const was = room.unwell; room.poops = []; room.unwell = false; s.hygiene += 5; s.mood += 3; msg = 'dọn sạch chỗ bé đi bậy rồi xịt thơm nhà 🧹'; if (was) { s.mood += 6; fxmsg = `${room.pet.name} khỏe lại rồi, nhà thơm tho quá!`; } } break;
      case 'bath':
        if (sl) return asleepErr('Bé đang ngủ, tắm bây giờ là bé quạu đó!');
        if (s.hygiene > 85) return { error: 'Bé còn thơm tho lắm, chưa cần tắm.' };
        s.hygiene = clamp(s.hygiene + 55); s.mood -= 8; msg = 'tắm cho bé (bé hơi giận vì bị ướt 😤)'; break;
      case 'brush':
        if (sl) return asleepErr();
        s.hygiene += 14; s.affection += 6; s.mood += 3; msg = 'chải lông cho bé'; break;
      case 'play': {
        if (sl) return asleepErr('Bé đang ngủ, chơi sau nhé!');
        if (s.energy < 12) return { error: 'Bé kiệt sức rồi, cho bé ngủ đã!' };
        const toy = C.BY_ID[room.equip.toy], bonus = toy && toy.bonus ? toy.bonus : 0;
        s.mood += 26 + bonus; s.energy -= 12; s.satiety -= 5; s.water -= 7; msg = 'chơi đùa với bé' + (bonus ? ` bằng ${toy.name}` : ''); break; }
      case 'cuddle':
        if (sl) return asleepErr('Bé đang ngủ, đừng làm ồn.');
        s.affection += 22; s.mood += 6; s.energy += 5; msg = 'vuốt ve bé'; break;
      case 'walk':
        if (sl) return asleepErr();
        if (s.energy < 30) return { error: 'Bé mệt quá, chưa đi dạo nổi.' };
        s.mood += 38; s.affection += 8; s.energy -= 22; s.water -= 14; s.satiety -= 9; s.hygiene -= 18;
        msg = 'dắt bé đi dạo (bé khát nước và dính đầy bụi 🌳)'; break;
      case 'nap':
        if (sl) return { error: 'Bé đang ngủ rồi mà.' };
        if (s.energy >= 85) return { error: 'Bé còn khỏe re, chưa buồn ngủ trưa đâu!' };
        room.sleeping = true; room.autoSleep = false; room.forcedSleep = false; room.nap = { left: 10 }; msg = 'cho bé chợp mắt một lát 🛌 (khoảng 10 phút, hồi thêm năng lượng)'; anim = 'sleep'; break;
      case 'sleep':
        if (room.sleeping) {
          if (s.energy < 55 && !room.nap) { s.mood -= 10; fxmsg = 'Bé bị đánh thức sớm nên cáu ngủ…'; }
          room.sleeping = false; room.forcedSleep = false; room.autoSleep = false; room.nap = null; msg = 'đánh thức bé dậy'; anim = 'wake';
        } else { room.sleeping = true; room.autoSleep = false; msg = 'ru bé đi ngủ 😴'; anim = 'sleep'; }
        break;
      default: {   // đồ ăn cao cấp trong cửa hàng
        const fd = a.item && C.BY_ID[a.item]; if (!fd || fd.cat !== 'food') return { error: 'Hành động không tồn tại.' };
        if (sl) return asleepErr();
        if (fd.kind === 'feed') {
          if (s.satiety >= 96) return { error: 'Bé no căng rồi, không ăn nổi nữa!' };
          if (s.satiety > 70) { s.mood -= 6; fxmsg = 'Bé ăn hơi nhiều, no quá…'; }
        }
        const fx = C.foodFx(fd, room.pet.form); s.satiety += fx.sat; s.mood += fx.mood; s.energy += fx.en || 0; s.hygiene += fx.hyg - (fd.kind === 'feed' ? 1 : 0);
        msg = `cho bé ${fd.kind === 'feed' ? 'ăn' : 'thưởng'} ${fd.name} ${fd.em}`;
        if (fx.age) {   // đồ tăng trưởng: tối đa 4 lần/ngày
          const dm = ensureDay(room, t);
          if ((dm.grow || 0) < 4) { dm.grow = (dm.grow || 0) + 1; room.bonusAge = (room.bonusAge || 0) + fx.age * 36e5; msg += ` — bé lớn nhanh hơn (+${fx.age} giờ tuổi) 🌱`; } else msg += ' (hôm nay bé đã ăn đủ đồ tăng trưởng)';
        }
        break; }
    }
    room.pooDue = (room.pooDue || 0) + (Math.max(0, s.satiety - sat0) + Math.max(0, s.water - wat0)) / 60;
    for (const k of Object.keys(s)) s[k] = clamp(s[k]);
    if (a.item) room.inv[a.item] -= 1;
    room.cd[base] = t + (ACTIONS[base] || a).cd;
    // phối hợp: cả hai cùng chăm trong 10 phút thì cộng điểm gắn kết
    room.lastAct[slot] = t;
    const both = room.lastAct[0] && room.lastAct[1] && Math.abs(room.lastAct[0] - room.lastAct[1]) < 10 * 60e3;
    room.bond += both ? 1.5 : 0.4;
    // nhiệm vụ + xu
    const d = ensureDay(room, t); d.counts[base] = (d.counts[base] || 0) + 1; d.actors[slot] = true; streakTick(room, t, d, ctx); bump(room, base); addXp(room, slot, ({ feed: 6, water: 4, treat: 5, bath: 10, brush: 8, play: 8, cuddle: 5, walk: 14, sleep: 3 })[base] || 3, ctx);
    const gain = C.REWARD[id] || 0; room.coins += gain;
    pushLog(room, t, { who: dn(me), slot, role: me.role, action: id, text: `${dn(me)} ${msg}` });
    if (fxmsg) pushLog(room, t, { who: '', slot: -1, text: fxmsg, system: true });
    return { ok: true, anim, variant: id, coins: gain };
  }

  /* ---------- cửa hàng / tủ đồ / nhà ---------- */
  function buy(room, slot, id, ctx) {
    const it = C.BY_ID[id]; if (!it) return { error: 'Không có món này.' };
    if (it.free) return { error: 'Món này tặng sẵn rồi.' };
    if (it.quest) return { error: 'Món này chỉ nhận được khi hoàn thành nhiệm vụ.' };
    if (!it.consumable && owned(room, id)) return { error: 'Bạn đã có món này rồi.' };
    if (room.coins < it.price) return { error: `Chưa đủ xu (cần ${it.price}, đang có ${room.coins}).` };
    room.coins -= it.price; room.inv[id] = (room.inv[id] || 0) + 1; bump(room, 'buy');
    pushLog(room, ctx.now, { who: dn(room.players[slot]), slot, text: `${dn(room.players[slot])} mua ${it.name} (-${it.price} xu) 🛍️` });
    return { ok: true, item: id };
  }
  function equip(room, slot, b, ctx) {
    const who = dn(room.players[slot]), id = b.id || null;
    if (b.kind === 'wear') {
      if (!C.WEAR_SLOTS.some(x => x[0] === b.slot)) return { error: 'Vị trí không hợp lệ.' };
      if (!id) { delete room.equip.wear[b.slot]; }
      else {
        const it = C.BY_ID[id]; if (!it || it.cat !== 'wear' || it.slot !== b.slot) return { error: 'Món này không đeo ở vị trí đó.' };
        if (!owned(room, id)) return { error: 'Bạn chưa mua món này.' };
        room.equip.wear[b.slot] = { id, c: HEX.test(b.color || '') ? b.color.toLowerCase() : '#e0524d' };
      }
      pushLog(room, ctx.now, { who, slot, text: id ? `${who} mặc ${C.BY_ID[id].name} cho bé ✨` : `${who} cởi đồ cho bé` });
    } else if (b.kind === 'food' || b.kind === 'water') {
      const it = C.BY_ID[id]; if (!it || it.cat !== 'bowl' || it.slot !== b.kind || !owned(room, id)) return { error: 'Bát này chưa có.' };
      room.equip[b.kind] = id; pushLog(room, ctx.now, { who, slot, text: `${who} đổi sang ${it.name}` });
    } else if (b.kind === 'bed') {
      const it = C.BY_ID[id]; if (!it || it.cat !== 'bed' || !owned(room, id)) return { error: 'Giường này chưa có.' };
      room.equip.bed = id; pushLog(room, ctx.now, { who, slot, text: `${who} đổi giường cho bé: ${it.name}` });
    } else if (b.kind === 'kb') {
      const it = C.BY_ID[id]; if (!it || it.cat !== 'kbd' || !owned(room, id)) return { error: 'Nền bàn phím này chưa có.' };
      room.equip.kb = id; pushLog(room, ctx.now, { who, slot, text: `${who} đổi nền bàn phím: ${it.name}` });
    } else if (b.kind === 'toy') {
      const it = C.BY_ID[id]; if (!it || it.cat !== 'toy' || !owned(room, id)) return { error: 'Đồ chơi này chưa có.' };
      room.equip.toy = id; pushLog(room, ctx.now, { who, slot, text: `${who} lấy ${it.name} cho bé chơi` });
    } else return { error: 'Không rõ cần đổi gì.' };
    return { ok: true };
  }
  function setHome(room, slot, h, silent, ctx) {
    h = h || {};
    const thd = C.THEMES.find(x => x.id === h.theme); if (!thd) return { error: 'Chủ đề nhà không hợp lệ.' };
    if (thd.group && (silent || !owned(room, 'th_' + thd.group))) return { error: 'Bạn chưa mua chủ đề này trong cửa hàng.' };
    if (!HEX.test(h.wall || '')) return { error: 'Màu tường không hợp lệ.' };
    if (!C.FLOORS.some(x => x[0] === h.floor)) return { error: 'Kiểu sàn không hợp lệ.' };
    const slots = {};
    for (const [sk] of C.DECOR_SLOTS) {
      const id = h.slots && h.slots[sk]; if (!id) { slots[sk] = null; continue; }
      const it = C.BY_ID[id];
      if (!it || it.cat !== 'decor' || it.slot !== sk) return { error: 'Món trang trí không hợp lệ.' };
      if (!silent && !owned(room, id)) return { error: `Bạn chưa mua ${it.name}.` };
      if (silent && !it.free) return { error: 'Chỉ dùng được đồ tặng sẵn.' };
      slots[sk] = id;
    }
    room.home = { theme: h.theme, wall: h.wall.toLowerCase(), floor: h.floor, slots };
    if (!silent) pushLog(room, ctx.now, { who: dn(room.players[slot]), slot, text: `${dn(room.players[slot])} sắp xếp lại nhà cho bé 🏠` });
    return { ok: true };
  }

  /* ---------- nhiệm vụ + mini game ---------- */
  function claim(room, slot, mid, ctx) {
    const m = C.MISSIONS.find(x => x.id === mid); if (!m) return { error: 'Không có nhiệm vụ này.' };
    const d = ensureDay(room, ctx.now);
    if (d.claimed[mid]) return { error: 'Đã nhận thưởng rồi.' };
    if (missionProgress(room, m) < m.target) return { error: 'Chưa hoàn thành nhiệm vụ.' };
    d.claimed[mid] = true; room.coins += m.reward; addXp(room, slot, 12, ctx);
    pushLog(room, ctx.now, { who: dn(room.players[slot]), slot, text: `${dn(room.players[slot])} nhận ${m.reward} xu từ nhiệm vụ “${m.label}” 🎯` });
    return { ok: true, coins: m.reward };
  }
  /* ---------- quảng cáo thưởng: máy chủ cấp phiên (nonce) rồi chỉ cộng xu khi phiên hợp lệ + đã xem đủ thời gian ---------- */
  const adsOn = () => typeof window !== 'undefined' && !!window.ADS_ENABLED;   // chỉ bản thử (artifact) mới bật; máy chủ thật luôn tắt
  function adStart(room, slot, ctx) {
    if (!adsOn()) return { error: 'Tính năng này chưa mở.' };
    const d = ensureDay(room, ctx.now);
    if ((d.ads || 0) >= C.AD.daily) return { error: 'Hôm nay đã xem đủ quảng cáo rồi, mai quay lại nhé.' };
    if (room.adLast && ctx.now - room.adLast < C.AD.cooldownMs) return { error: 'Nghỉ một chút rồi xem tiếp nhé.' };
    const nonce = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
    room.adNonce = { id: nonce, t: ctx.now, slot }; return { ok: true, nonce };
  }
  function adReward(room, slot, b, ctx) {
    if (!adsOn()) return { error: 'Tính năng này chưa mở.' };
    const d = ensureDay(room, ctx.now), n = room.adNonce; room.adNonce = null;
    if (!n || n.id !== String(b.nonce || '') || n.slot !== slot) return { error: 'Phiên quảng cáo không hợp lệ.' };
    if (ctx.now - n.t < C.AD.minWatchMs) return { error: 'Cần xem hết quảng cáo mới nhận được xu.' };
    if ((d.ads || 0) >= C.AD.daily) return { error: 'Hôm nay đã xem đủ quảng cáo rồi.' };
    d.ads = (d.ads || 0) + 1; room.adLast = ctx.now; room.coins += C.AD.coins;
    pushLog(room, ctx.now, { who: dn(room.players[slot]), slot, text: `${dn(room.players[slot])} xem quảng cáo, cả nhà nhận ${C.AD.coins} xu ▶` });
    return { ok: true, coins: C.AD.coins };
  }
  function gameResult(room, slot, b, ctx) {
    const g = C.GAMES[b.game]; if (!g) return { error: 'Mini game không có.' }; if (g.only && room.pet.form !== g.only) return { error: 'Mini game này không dành cho bé nhà mình.' };
    const mlv = maxLevelOf(room); if (mlv < C.GAME_SYSTEM_LV) return { error: `Mini game mở khi một trong hai người đạt cấp ${C.GAME_SYSTEM_LV}.` }; if (mlv < (g.lv || 0)) return { error: `${g.name} mở khóa ở cấp ${g.lv}.` };
    const d = ensureDay(room, ctx.now), score = Math.max(0, Math.min(1000, Math.floor(+b.score || 0)));
    let gain = Math.min(g.max, Math.round(score * g.rate));
    gain = Math.max(0, Math.min(gain, C.GAME_DAILY_CAP - d.gameCoins));
    d.gameCoins += gain; room.coins += gain; addXp(room, slot, 5 + Math.round(gain * 0.5), ctx); d.counts.game = (d.counts.game || 0) + 1; bump(room, 'game'); bump(room, 'g_' + b.game); lifeOf(room).counts.gcoins = (lifeOf(room).counts.gcoins || 0) + gain;
    pushLog(room, ctx.now, { who: dn(room.players[slot]), slot, text: `${dn(room.players[slot])} chơi ${g.name}: ${score} điểm, nhận ${gain} xu 🎮` });
    let toy = null; const ti = b.toy && C.BY_ID[b.toy];
    if (ti && ti.drop && !owned(room, ti.id)) { room.inv[ti.id] = 1; toy = ti.id; pushLog(room, ctx.now, { who: dn(room.players[slot]), slot, text: `${dn(room.players[slot])} nhặt được đồ chơi mới: ${ti.name} 🧸` }); }
    return { ok: true, coins: gain, capped: d.gameCoins >= C.GAME_DAILY_CAP, toy };
  }

  /* ---------- một cửa vào cho server và bản chơi thử ---------- */
  /* ---------- chuỗi ngày cả hai cùng chăm + album khoảnh khắc ---------- */
  // thưởng chuỗi ngày: mốc 3 ngày = 200 xu, sau đó cứ 5 ngày một mốc (5, 10, 15, 20…) mỗi mốc 250 xu
  const streakBonus = (n) => (n === 3 ? 200 : (n >= 5 && n % 5 === 0 ? 250 : 0));
  const nextMilestone = (n) => (n < 3 ? 3 : (Math.floor(n / 5) + 1) * 5);
  function addAlbum(room, t, growth, o) {
    const al = room.album || (room.album = []), stg = C.GROW.stages[room.stage || 0] || C.GROW.stages[0], lk = look(room);
    al.push({ id: Math.floor(t) + '' + Math.floor(Math.random() * 1000), t, slot: o.slot == null ? -1 : o.slot, who: o.who || '', cap: String(o.cap || '').slice(0, 60), auto: !!o.auto,
      pet: Object.assign({}, room.pet, { wear: room.equip.wear, growth: growth == null ? 1 : Math.round(growth * 100) / 100 }), face: lk.face, stage: stg[1], icon: stg[2], wall: room.home.wall, floor: room.home.floor,
      home: JSON.parse(JSON.stringify(room.home)), eq: { bed: room.equip.bed, food: room.equip.food, water: room.equip.water, toy: room.equip.toy }, phase: ['day', 'dusk', 'night'].includes(o.phase) ? o.phase : 'day' });
    if (al.length > 80) al.splice(0, al.length - 80);
  }
  function streakTick(room, t, d, ctx) {
    if (!room.players[1] || !(d.actors[0] && d.actors[1])) return;
    const st = room.streak || (room.streak = { count: 0, best: 0, last: null, claimed: {} });
    if (st.last === d.key) return;
    st.count = st.last === dayKey(t - 864e5) ? st.count + 1 : 1; st.last = d.key; st.best = Math.max(st.best, st.count);
    const bonus = streakBonus(st.count);
    if (bonus && !st.claimed[st.count]) { st.claimed[st.count] = 1; room.coins += bonus; pushLog(room, t, { who: '', slot: -1, system: true, text: `🔥 Hai bạn đã cùng chăm bé ${st.count} ngày liền! Thưởng ${bonus} xu` }); addAlbum(room, t, growthOf(room, t, ctx.gspeed || ctx.speed).g, { auto: true, cap: `${st.count} ngày cùng chăm bé liền` }); }
    else pushLog(room, t, { who: '', slot: -1, system: true, text: `🔥 Chuỗi cùng chăm bé: ${st.count} ngày` });
  }
  function streakView(room, slot, t) {
    const st = room.streak || { count: 0, best: 0, last: null }, k = dayKey(t), d = room.day || { actors: [false, false] };
    const alive = st.last === k || st.last === dayKey(t - 864e5), n = alive ? st.count : 0;
    const nexts = nextMilestone(n);
    return { count: n, best: st.best || 0, doneToday: st.last === k, me: !!d.actors[slot], partner: !!d.actors[1 - slot], next: nexts, nextBonus: streakBonus(nexts), atRisk: alive && st.last !== k };
  }
  function albumRoute(room, slot, b, ctx) {
    const me = room.players[slot];
    if (b.act === 'del') { const i = (room.album || []).findIndex(e => e.id === String(b.id)); if (i < 0) return { error: 'Không thấy ảnh này.' }; room.album.splice(i, 1); return { ok: true }; }
    const cap = String(b.cap || '').trim().slice(0, 60), manual = (room.album || []).filter(e => !e.auto && e.slot === slot).length;
    if (manual >= 40) return { error: 'Album của bạn đầy rồi, hãy xóa bớt ảnh cũ nhé.' };
    advance(room, ctx.now, ctx.speed, ctx.gspeed, true);
    addAlbum(room, ctx.now, growthOf(room, ctx.now, ctx.gspeed || ctx.speed).g, { slot, who: dn(me), cap, phase: b.phase });
    room.bond += .5; return { ok: true };
  }

  const PET_ROUTES = ['action', 'rename', 'equip'];
  function handle(room, slot, route, b, ctx) {
    room.players[slot].lastSeen = ctx.now; advance(room, ctx.now, ctx.speed, ctx.gspeed, true); twinTick(room, ctx);
    if (route === 'adopt2') { const r = adoptSecond(room, slot, b || {}, ctx); return r.error ? { json: r } : { json: { ok: true, coins: r.coins }, event: { type: 'adopt2', slot }, save: true }; }
    const pi = b && +b.pi === 1 && room.p2 ? 1 : 0;
    return PET_ROUTES.includes(route) ? withPet(room, pi, () => handle1(room, slot, route, b, ctx)) : handle1(room, slot, route, b, ctx);
  }
  function handle1(room, slot, route, b, ctx) {
    const done = (r, ev) => (r.error ? { json: r } : { json: { ok: true, coins: r.coins, xp: ctx.xpg || 0, toy: r.toy, wear: r.wear }, event: ev, save: true });
    switch (route) {
      case 'action': { const r = doAction(room, slot, String(b.action), ctx); return done(r, { type: 'action', slot, action: String(b.action), anim: r.anim, variant: r.variant }); }
      case 'chat': {
        const text = String(b.text || '').trim().slice(0, 200); if (!text) return { json: { ok: true } };
        bump(room, 'chat'); room.chat.push({ t: ctx.now, slot, who: dn(room.players[slot]), text }); if (room.chat.length > 200) room.chat.shift();
        return { json: { ok: true }, event: { type: 'chat', slot }, save: true }; }
      case 'poke': {
        room.chat.push({ t: ctx.now, slot, who: dn(room.players[slot]), text: String(b.text || '👋').slice(0, 80), poke: true }); if (room.chat.length > 200) room.chat.shift();
        return { json: { ok: true }, event: { type: 'poke', slot, text: String(b.text || '').slice(0, 80) }, save: true }; }
      case 'rename': { room.pet.name = String(b.name || '').trim().slice(0, 16) || room.pet.name; return { json: { ok: true }, event: { type: 'rename' }, save: true }; }
      case 'buy': { const r = buy(room, slot, String(b.item), ctx); return done(r, { type: 'buy', slot, item: r.item }); }
      case 'equip': { const r = equip(room, slot, b, ctx); if (!r.error) bump(room, 'equip'); return done(r, { type: 'equip', slot, kind: b.kind }); }
      case 'home': { const r = setHome(room, slot, b.home, false, ctx); if (!r.error) bump(room, 'home'); return done(r, { type: 'home', slot }); }
      case 'profile': { const r = setProfile(room, slot, b, ctx); return done(r, { type: 'profile', slot }); }
      case 'goal': { const r = claimGoal(room, slot, String(b.goal), ctx); return done(r, { type: 'claim', slot }); }
      case 'claim': { const r = claim(room, slot, String(b.mission), ctx); return done(r, { type: 'claim', slot }); }
      case 'adstart': { const r = adStart(room, slot, ctx); return r.error ? { json: r } : { json: { ok: true, nonce: r.nonce }, save: true }; }
      case 'adreward': { const r = adReward(room, slot, b, ctx); return done(r, { type: 'claim', slot }); }
      case 'album': { const r = albumRoute(room, slot, b, ctx); return done(r, { type: 'album', slot }); }
      case 'game': { const r = gameResult(room, slot, b, ctx); return done(r, { type: 'game', slot }); }
    }
    return { json: { error: 'Không hỗ trợ.' } };
  }

  /* ---------- kiểm tra dữ liệu thú cưng khi tạo ---------- */
  const PATTERNS = ['solid', 'tabby', 'spots', 'rosette', 'patches', 'points', 'bicolor', 'saddle'];
  function cleanPet(p) {
    p = p || {};
    const hex = (v, d) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d);
    const str = (v, d, n) => (typeof v === 'string' ? v.slice(0, n || 40) : d);
    return {
      name: str(p.name, 'Bé Bông', 16).trim() || 'Bé Bông', form: p.form === 'dog' ? 'dog' : 'cat', breed: str(p.breed, 'meo-ta'), coat: str(p.coat, ''),
      base: hex(p.base, '#dca25f'), accent: hex(p.accent, '#a9692f'), accent2: hex(p.accent2, '#e58b3a'), light: hex(p.light, '#f6e4c6'), eye: hex(p.eye, '#6fb34a'),
      pattern: PATTERNS.includes(p.pattern) ? p.pattern : 'solid',
    };
  }

  return { ROLES, DECAY, ACTIONS, withPet, twinInfo, newRoom, advance, personality, look, view, doAction, handle, cleanPet, defaultHome, ensureDay, owned, pushLog, dayKey };
});
