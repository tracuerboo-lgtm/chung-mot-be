/* Thông báo đẩy: bé cần chăm · bạn ấy vừa chăm bé · sắp mất chuỗi. Máy chủ nhắc không đọc được dữ liệu phòng,
   nên máy khách tự tính giờ cần nhắc rồi gửi lịch lên (worker/push-worker.js). */
(function (root) {
  'use strict';
  const API = root.PETDUO_PUSH_API || '', VAPID = root.PETDUO_VAPID || '';
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* bỏ qua */ } }, del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* bỏ qua */ } } };
  const supported = () => !!(API && VAPID && /^https:/.test(location.protocol) && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => navigator.standalone === true || (root.matchMedia && matchMedia('(display-mode: standalone)').matches);
  const T = (s) => (root.I18N && I18N.tr) ? I18N.tr(s) : s;
  const key = (room) => 'petduo.push.' + room;
  const enabled = (room) => ls.get(key(room)) === '1' && supported() && Notification.permission === 'granted';
  const b64uBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
  const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map(b => b.toString(16).padStart(2, '0')).join('');
  const authOf = async (room) => { const pw = root.petduoPw ? root.petduoPw(room) : ''; return pw ? sha('cmb-push:' + room + ':' + pw) : null; };
  const post = async (path, body) => { try { const r = await fetch(API + '/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }); return r.ok ? await r.json() : null; } catch (e) { return null; } };

  const NEED = {
    satiety: ['đói rồi 🍖', 'Vào cho bé ăn nhé!'], water: ['khát nước 💧', 'Vào cho bé uống nước nhé!'], hygiene: ['bẩn rồi 🫧', 'Vào tắm cho bé nhé!'],
    mood: ['buồn chán 😢', 'Vào chơi với bé nhé!'], energy: ['buồn ngủ 😴', 'Vào ru bé ngủ nhé!'], affection: ['cần được ôm 💗', 'Vào vuốt ve bé nhé!'],
  };
  const ROLE_STATS = { tummy: ['satiety', 'water', 'hygiene'], heart: ['mood', 'energy', 'affection'] };
  const THRESH = 25;

  function plan(S) {
    const items = [], now = Date.now(), pet = S.pet && S.pet.name || 'Bé';
    for (const k of ROLE_STATS[S.you.role] || []) {
      const v = S.stats && S.stats[k], r = S.rates && S.rates[k];
      if (typeof v !== 'number' || typeof r !== 'number' || r >= 0 || v <= THRESH) continue;
      items.push({ k: 'n-' + k, at: now + ((v - THRESH) / -r) * 60000, title: T(`${pet} ${NEED[k][0]}`), body: T(NEED[k][1]) });
    }
    const st = S.streak;
    if (st && st.count > 0 && !(st.me && st.partner)) {   // nhắc 20:00 giờ Việt Nam nếu hôm nay chưa đủ hai người chăm
      const d = new Date(Date.now() + 7 * 3600e3), at = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 13, 0, 0);
      if (at > now + 5 * 60000) items.push({ k: 'streak', at, title: T(`🔥 Giữ chuỗi ${st.count} ngày nhé!`), body: T(st.me ? 'Bạn ấy chưa chăm bé hôm nay, nhắc bạn ấy vào cùng chăm nhé!' : 'Hôm nay bạn chưa chăm bé, vào chăm để giữ chuỗi nhé!') });
    }
    return items;
  }

  let last = {}, timer = 0, subSent = '';
  async function register() {
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uBytes(VAPID) });
    return sub;
  }
  async function pushSub(S) {
    const auth = await authOf(S.code); if (!auth) return false;
    const sub = await register(); const j = sub.toJSON();
    const r = await post('sub', { room: S.code, auth, who: S.you.slot, sub: { endpoint: j.endpoint, keys: j.keys } });
    subSent = S.code + ':' + j.endpoint; return !!r;
  }
  function sync(S) {
    if (!S || !S.code || !enabled(S.code)) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const auth = await authOf(S.code); if (!auth) return;
        if (!subSent.startsWith(S.code + ':')) await pushSub(S);
        const items = plan(S), sig = JSON.stringify(items.map(i => [i.k, Math.round(i.at / 180000), i.title]));
        if (last[S.code] === sig) return;
        const r = await post('sched', { room: S.code, auth, who: S.you.slot, items }); if (r) last[S.code] = sig;
      } catch (e) { /* bỏ qua */ }
    }, 2500);
  }
  async function notifyMate(S, title, body) {
    if (!S || !S.partner || !supported() || Notification.permission !== 'granted' || ls.get(key(S.code)) !== '1') return;
    const auth = await authOf(S.code); if (auth) post('notify', { room: S.code, auth, who: S.you.slot, title: T(title), body: T(body) });
  }
  async function enable(S) {
    if (!supported()) return { status: 'unsupported' };
    if (isIOS && !standalone()) return { status: 'install' };
    const p = await Notification.requestPermission(); if (p !== 'granted') return { status: 'denied' };
    ls.set(key(S.code), '1'); last = {}; subSent = '';
    if (!(await pushSub(S))) { ls.del(key(S.code)); return { status: 'error' }; }
    sync(S); return { status: 'on' };
  }
  async function disable(S) {
    ls.del(key(S.code)); last = {}; subSent = '';
    const auth = await authOf(S.code); if (auth) post('unsub', { room: S.code, auth, who: S.you.slot });
    try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) { /* bỏ qua */ }
    return { status: 'off' };
  }
  function status(S) {
    if (!supported()) return 'unsupported';
    if (isIOS && !standalone()) return 'install';
    if (Notification.permission === 'denied') return 'denied';
    return S && enabled(S.code) ? 'on' : 'off';
  }
  /* nút trong menu ☰ */
  function bindMenu(btn, ctx, toast) {
    if (!btn) return;
    const label = btn.querySelector('.cp'), paint = () => { const c = ctx(); if (!supported()) { btn.hidden = true; return; } btn.hidden = false; if (label) label.textContent = c.S && enabled(c.S.code) ? T('Bật') : T('Tắt'); };
    btn.onclick = async () => {
      const c = ctx(); if (!c.S) return; const s = status(c.S);
      if (s === 'install') { toast(T('Muốn nhận thông báo trên iPhone: bấm nút Chia sẻ → “Thêm vào Màn hình chính”, rồi mở game từ biểu tượng đó nhé.'), '', 7000); return; }
      if (s === 'denied') { toast(T('Thông báo đang bị chặn. Bật lại trong Cài đặt của điện thoại/trình duyệt nhé.'), '', 6000); return; }
      const r = s === 'on' ? await disable(c.S) : await enable(c.S);
      if (r.status === 'on') toast(T('Đã bật thông báo 🔔'), 'good'); else if (r.status === 'off') toast(T('Đã tắt thông báo'), ''); else if (r.status === 'denied') toast(T('Bạn chưa cho phép thông báo.'), ''); else toast(T('Chưa bật được thông báo, thử lại sau nhé.'), '');
      paint();
    };
    paint(); root.addEventListener('focus', paint); btn._paint = paint;
  }
  root.Push = { supported, enabled, sync, notifyMate, enable, disable, status, bindMenu, plan };
})(window);
