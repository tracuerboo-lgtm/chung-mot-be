/* Chung Một Bé — máy chủ thông báo đẩy (Cloudflare Worker + Durable Object, 1 đối tượng cho mỗi phòng).
   Không đọc được dữ liệu phòng (đã mã hoá): máy khách tự tính giờ cần nhắc rồi gửi lên đây. */
const enc = new TextEncoder();
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; a.forEach(x => { o.set(x, p); p += x.length; }); return o; };
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));

/* ---- Web Push: mã hoá nội dung (RFC 8291, aes128gcm) ---- */
export async function encryptPayload(sub, text) {
  const ua = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const prk = await hkdf(auth, secret, cat(enc.encode('WebPush: info\0'), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, prk, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, prk, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), asPub, ct);   // rs = 4096
}
/* ---- VAPID ---- */
export async function vapidHeader(env, endpoint) {
  const jwk = JSON.parse(env.VAPID_PRIVATE), pub = b64u(cat(new Uint8Array([4]), unb64u(jwk.x), unb64u(jwk.y)));
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || 'https://chungmotbe.vercel.app' })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body)));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${pub}`;
}
export async function sendPush(env, sub, msg) {
  const body = await encryptPayload(sub, JSON.stringify(msg));
  const r = await fetch(sub.endpoint, { method: 'POST', headers: { Authorization: await vapidHeader(env, sub.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' }, body });
  return r.status;
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: Object.assign({ 'Content-Type': 'application/json' }, CORS) });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    if (url.pathname === '/api/key') { const jwk = JSON.parse(env.VAPID_PRIVATE); return json({ key: b64u(cat(new Uint8Array([4]), unb64u(jwk.x), unb64u(jwk.y))) }); }
    if (req.method !== 'POST' || !url.pathname.startsWith('/api/')) return json({ ok: true, name: 'chung-mot-be-push' });
    let b; try { b = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
    const room = String(b.room || '').toUpperCase();
    if (!/^[A-Z0-9]{4,12}$/.test(room) || typeof b.auth !== 'string' || b.auth.length < 16 || b.auth.length > 128) return json({ error: 'bad request' }, 400);
    const stub = env.ROOM.get(env.ROOM.idFromName(room));
    return stub.fetch(new Request('https://do/' + url.pathname.slice(5), { method: 'POST', body: JSON.stringify(b) }));
  },
};

/* ---- mỗi phòng một Durable Object: lưu đăng ký nhận thông báo + lịch nhắc, báo thức đúng giờ ---- */
export class Room {
  constructor(state, env) { this.st = state; this.env = env; }
  async fetch(req) {
    const path = new URL(req.url).pathname.slice(1), b = await req.json(), S = this.st.storage;
    const auth = await S.get('auth');
    if (auth && auth !== b.auth) return json({ error: 'forbidden' }, 403);
    const who = b.who === 1 ? 1 : 0;
    if (path === 'sub') {
      const s = b.sub; if (!s || typeof s.endpoint !== 'string' || !s.endpoint.startsWith('https://') || !s.keys || !s.keys.p256dh || !s.keys.auth) return json({ error: 'bad sub' }, 400);
      if (!auth) await S.put('auth', b.auth);
      await S.put('sub' + who, { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } });
      return json({ ok: true });
    }
    if (!auth) return json({ error: 'no room' }, 404);
    if (path === 'unsub') { await S.delete(['sub' + who, 'sch' + who]); await this.rearm(); return json({ ok: true }); }
    if (path === 'sched') {
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 6).map(i => ({ k: String(i.k || '').slice(0, 20), at: +i.at, title: String(i.title || '').slice(0, 80), body: String(i.body || '').slice(0, 200) })).filter(i => i.k && isFinite(i.at) && i.at > Date.now() - 60000 && i.at < Date.now() + 36 * 3600 * 1000);
      await S.put('sch' + who, items); await this.rearm(); return json({ ok: true, n: items.length });
    }
    if (path === 'notify') {   // báo cho người kia (tối đa 1 lần / 4 phút để không làm phiền)
      const to = 1 - who, last = (await S.get('last' + to)) || 0;
      if (Date.now() - last < 4 * 60000) return json({ ok: true, skipped: 'throttle' });
      const sub = await S.get('sub' + to); if (!sub) return json({ ok: true, skipped: 'no sub' });
      await S.put('last' + to, Date.now());
      return json({ ok: true, status: await this.push(to, sub, { title: String(b.title || '').slice(0, 80), body: String(b.body || '').slice(0, 200), tag: 'mate' }) });
    }
    return json({ error: 'unknown' }, 404);
  }
  async push(who, sub, msg) {
    let st = 0; try { st = await sendPush(this.env, sub, msg); } catch (e) { st = 0; }
    if (st === 404 || st === 410) await this.st.storage.delete(['sub' + who, 'sch' + who]);
    return st;
  }
  async rearm() {
    const S = this.st.storage; let next = Infinity;
    for (const w of [0, 1]) for (const i of (await S.get('sch' + w)) || []) next = Math.min(next, i.at);
    if (next === Infinity) await S.deleteAlarm(); else await S.setAlarm(Math.max(next, Date.now() + 1000));
  }
  async alarm() {
    const S = this.st.storage, now = Date.now();
    for (const w of [0, 1]) {
      const items = (await S.get('sch' + w)) || [], due = items.filter(i => i.at <= now), rest = items.filter(i => i.at > now);
      if (!due.length) continue;
      await S.put('sch' + w, rest);
      const sub = await S.get('sub' + w); if (!sub) continue;
      for (const i of due.slice(0, 3)) await this.push(w, sub, { title: i.title, body: i.body, tag: i.k });
    }
    await this.rearm();
  }
}
