/* Kho dữ liệu Firebase (Firestore + đăng nhập ẩn danh) cho bản CÔNG KHAI trên GitHub Pages.
   Cung cấp đúng giao diện window.claude.use('db' | 'user') mà online-shim.js đã dùng trên claude.ai:
   db.doc(path).get/set/onSnapshot/acquire, db.collection(path).get/onSnapshot.
   Mọi đường dẫn đều được thêm tiền tố "petduo_" ở đoạn đầu để không đụng dữ liệu của game khác trong cùng project.
   Phải nạp TRƯỚC online-shim.js (đồng bộ: chỉ tạo window.claude, SDK được nạp lười khi cần). */
(function () {
  'use strict';
  const CFG = window.PETDUO_FIREBASE;
  const V = '10.14.1', BASE = 'https://www.gstatic.com/firebasejs/' + V + '/';
  const P = (path) => { const a = String(path).split('/'); a[0] = 'petduo_' + a[0]; return a.join('/'); };
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  let boot = null;
  const start = () => boot || (boot = (async () => {
    const [A, AU, F] = await Promise.all([import(BASE + 'firebase-app.js'), import(BASE + 'firebase-auth.js'), import(BASE + 'firebase-firestore.js')]);
    const app = A.initializeApp(CFG), auth = AU.getAuth(app);
    const fs = F.initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
    const user = await new Promise((res, rej) => {
      const off = AU.onAuthStateChanged(auth, u => { if (u) { off(); res(u); } });
      AU.signInAnonymously(auth).catch(rej);
      setTimeout(() => rej(new Error('auth-timeout')), 15000);
    });
    return { F, fs, user };
  })());

  const wrapDoc = (s) => ({ id: s.id, exists: s.exists(), data: () => s.data() });
  const wrapQuery = (s) => ({ docs: s.docs.map(wrapDoc), size: s.size });
  const lazyUnsub = (setup) => { let off = null, dead = false; setup().then(o => { if (dead) o(); else off = o; }).catch(() => {}); return () => { dead = true; if (off) off(); }; };

  const db = {
    doc(path) {
      const p = P(path);
      return {
        id: p.split('/').pop(), path,
        get: async () => { const { F, fs } = await start(); const ref = F.doc(fs, p); try { return wrapDoc(await F.getDocFromServer(ref)); } catch (e) { if (e && e.code === 'permission-denied') throw e; return wrapDoc(await F.getDoc(ref)); } },
        set: async (data) => { const { F, fs } = await start(); return F.setDoc(F.doc(fs, p), data); },
        onSnapshot: (next, err) => lazyUnsub(async () => { const { F, fs } = await start(); return F.onSnapshot(F.doc(fs, p), s => next(wrapDoc(s)), e => err && err(e)); }),
        // khóa ngắn bằng giao dịch: hai người ghi cùng lúc sẽ lần lượt, không mất lượt của nhau
        acquire: async (o) => {
          const { F, fs } = await start(), lock = F.doc(fs, 'petduo_locks/' + p.replace(/\//g, '_').slice(0, 120)), now = Date.now(), ttl = (o && o.ttlMs) || 1000, holder = (o && o.holder) || 'x';
          return F.runTransaction(fs, async (tx) => {
            const s = await tx.get(lock), d = s.exists() ? s.data() : null;
            if (d && d.until > now && d.holder !== holder) return { acquired: false };
            tx.set(lock, { holder, until: now + ttl }); return { acquired: true };
          });
        },
      };
    },
    collection(path) {
      const p = P(path);
      return {
        get: async () => { const { F, fs } = await start(); return wrapQuery(await F.getDocs(F.collection(fs, p))); },
        onSnapshot: (next, err) => lazyUnsub(async () => { const { F, fs } = await start(); return F.onSnapshot(F.collection(fs, p), s => next(wrapQuery(s)), e => err && err(e)); }),
      };
    },
  };
  const user = { id: async () => (await start()).user.uid };
  window.claude = { use: async (name) => { if (!CFG || !CFG.apiKey) return null; if (name === 'db') return db; if (name === 'user') return user; return null; } };
})();
