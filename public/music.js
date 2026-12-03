/* Nhạc nền cute tự sinh bằng WebAudio (không cần file nhạc).
   3 bản loop: 'intro' (sách → chọn bé), 'name' (đặt tên → chọn nhà), 'game' (chăm bé).
   PDMusic.play(name) chuyển bản có hòa nhạc mượt; setOn(false) tắt hẳn; duck(true) hạ nhỏ khi chơi mini game. */
(function (root) {
  'use strict';
  const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CH = { C: { b: 48, t: [60, 64, 67] }, Am: { b: 45, t: [57, 60, 64] }, F: { b: 41, t: [57, 60, 65] }, G: { b: 43, t: [59, 62, 67] }, Dm: { b: 50, t: [57, 62, 65] } };
  const N = null;
  const TRACKS = {
    intro: { bpm: 88, voice: 'box', perc: 'none',
      prog: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'],
      mel: [[76, N, 79, N, 84, N, 79, N], [81, N, 76, N, 72, N, 76, N], [77, N, 81, N, 84, N, 81, N], [79, N, 83, N, 86, N, 83, 79],
        [84, 83, 84, N, 79, N, 76, N], [81, 79, 76, N, 79, N, 72, N], [77, 81, 84, N, 81, 77, N, N], [79, N, 83, N, 79, N, 74, N]] },
    name: { bpm: 124, voice: 'pluck', perc: 'beat',
      prog: ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F'],
      mel: [[79, N, 84, 79, N, 76, 79, N], [83, N, 79, 83, N, 86, 83, N], [81, N, 84, 81, N, 76, 81, N], [77, 81, 84, N, 81, 77, N, N],
        [84, N, 86, 84, N, 79, 84, N], [83, 86, 83, N, 79, N, 83, N], [81, 84, 88, 84, 81, N, 76, N], [77, N, 81, 77, N, 72, N, N]] },
    game: { bpm: 100, voice: 'marimba', perc: 'shaker',
      prog: ['F', 'C', 'Dm', 'G', 'F', 'C', 'Dm', 'G'],
      mel: [[72, N, 77, N, 76, 72, N, 69], [67, N, 72, N, 76, N, 72, N], [74, N, 77, N, 81, 77, 74, N], [71, N, 74, N, 79, 74, N, N],
        [77, N, 81, N, 79, 77, N, 72], [76, N, 79, N, 84, 79, 76, N], [77, 74, 77, 81, N, 77, 74, N], [74, N, 79, N, 71, N, 67, N]] },
  };

  let ctx = null, master = null, comp = null, noiseBuf = null, on = true, fx = true, cur = null, timer = null, ducked = false, wanted = null;
  try { const f = localStorage.getItem('petduo.sfx'); fx = f == null ? true : JSON.parse(f) !== false; } catch (e) { fx = true; }
  try { const v = localStorage.getItem('petduo.sound'); on = v == null ? true : JSON.parse(v) !== false; } catch (e) { on = true; }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') { try { const r = ctx.resume(); r && r.catch && r.catch(() => {}); } catch (e) { /* bỏ qua */ } } return !!ctx; }
    try { ctx = new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { return false; }
    comp = ctx.createDynamicsCompressor(); master = ctx.createGain(); master.gain.value = on ? .55 : 0; master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function tone(dest, f, t, dur, type, vol, atk) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; atk = atk || .006;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dest, t, dur, vol, hp) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  function kick(dest, t) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .12);
    g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g); g.connect(dest); o.start(t); o.stop(t + .2);
  }

  function step(tr, i, t, dest) {
    const bar = Math.floor(i / 8) % 8, s = i % 8, ch = CH[tr.prog[bar]], m = tr.mel[bar][s], sd = 60 / tr.bpm / 2;
    if (tr.voice === 'box') {
      if (m != null) { tone(dest, mf(m), t, 1.1, 'sine', .11); tone(dest, mf(m) * 2, t, .5, 'sine', .03); }
      if (s % 2 === 0) tone(dest, mf(ch.t[(s / 2) % 3] - 12), t, .9, 'triangle', .05);
      if (s === 0) tone(dest, mf(ch.b), t, 1.6, 'sine', .12, .03);
    } else if (tr.voice === 'pluck') {
      if (m != null) { tone(dest, mf(m), t, .28, 'triangle', .13); tone(dest, mf(m) * 2, t, .12, 'square', .018); }
      if (s % 2 === 0) tone(dest, mf(ch.b + (s === 6 ? 7 : 0)), t, .28, 'sine', .17);
      if (s % 2 === 1) ch.t.forEach(n => tone(dest, mf(n - 12), t, .1, 'triangle', .028));
      if (s === 0 || s === 4) kick(dest, t); if (s % 2 === 1) noise(dest, t, .05, .05, 7500);
    } else {
      if (m != null) { tone(dest, mf(m), t, .5, 'sine', .15); tone(dest, mf(m) * 4, t, .12, 'sine', .035); }
      if (s === 0 || s === 4) tone(dest, mf(ch.b), t, .55, 'sine', .15);
      if (s === 0) ch.t.forEach(n => tone(dest, mf(n - 12), t, sd * 7.5, 'triangle', .02, .25));
      if (s === 2 || s === 6) noise(dest, t, .07, .04, 6500);
    }
  }

  function schedule() {
    if (!cur || !ctx) return; const tr = cur.tr, sd = 60 / tr.bpm / 2;
    while (cur.next < ctx.currentTime + .4) { step(tr, cur.i, cur.next, cur.gain); cur.next += sd; cur.i = (cur.i + 1) % 64; }
  }
  function play(name) {
    wanted = name; if (!TRACKS[name]) return; if (!init()) return;
    if (cur && cur.name === name) return;
    const now = ctx.currentTime;
    if (cur) { const old = cur; old.gain.gain.cancelScheduledValues(now); old.gain.gain.setValueAtTime(old.gain.gain.value, now); old.gain.gain.linearRampToValueAtTime(0, now + .9); setTimeout(() => { try { old.gain.disconnect(); } catch (e) { /* bỏ qua */ } }, 1200); }
    const g = ctx.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + .9); g.connect(master);
    cur = { name, tr: TRACKS[name], gain: g, next: now + .12, i: 0 };
    if (!timer) timer = setInterval(schedule, 100); schedule();
  }
  function stop() {
    wanted = null; if (!ctx || !cur) return; const old = cur; cur = null; const now = ctx.currentTime;
    old.gain.gain.setValueAtTime(old.gain.gain.value, now); old.gain.gain.linearRampToValueAtTime(0, now + .7); setTimeout(() => { try { old.gain.disconnect(); } catch (e) { /* bỏ qua */ } }, 1000);
  }
  const level = () => (on ? (ducked ? .2 : .55) : 0);
  function setOn(v) { on = !!v; try { localStorage.setItem('petduo.sound', JSON.stringify(on)); } catch (e) { /* bỏ qua */ } if (on) { init(); if (wanted && !cur) play(wanted); } if (master) master.gain.linearRampToValueAtTime(level(), ctx.currentTime + .25); }
  function duck(v) { ducked = !!v; if (master) master.gain.linearRampToValueAtTime(level(), ctx.currentTime + .3); }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });


  /* ================= HIỆU ỨNG ÂM THANH (SFX) + TIẾNG MÈO / CHÓ =================
     Tổng hợp bằng WebAudio: tiếng kêu dùng nguồn dạng sóng răng cưa + bộ lọc formant (như cổ họng thật),
     lượn cao độ giống tiếng "meo" / "gâu"; không cần file âm thanh. */
  let sfxGain = null, lastVoice = 0;
  const ready = () => fx && init() && ctx.state !== 'closed';
  function sg() { if (!sfxGain) { sfxGain = ctx.createGain(); sfxGain.gain.value = .95; sfxGain.connect(comp); } return sfxGain; }
  function sweep(f1, f2, t, dur, type, vol, atk) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (atk || .008)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(sg()); o.start(t); o.stop(t + dur + .05);
  }
  function nz(t, dur, vol, f, q, type) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), b = ctx.createBiquadFilter(); s.buffer = noiseBuf; b.type = type || 'bandpass'; b.frequency.value = f; b.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(g); g.connect(sg()); s.start(t, Math.random() * .4); s.stop(t + dur + .03);
  }
  // một "giọng": nguồn răng cưa lượn cao độ qua 2 bộ lọc formant
  function voice(t, dur, pitch, f1, f2, vol, o) {
    o = o || {}; const src = ctx.createOscillator(), env = ctx.createGain(), m1 = ctx.createBiquadFilter(), m2 = ctx.createBiquadFilter(), g1 = ctx.createGain(), g2 = ctx.createGain();
    src.type = 'sawtooth'; pitch.forEach(([k, f]) => src.frequency.linearRampToValueAtTime(f, t + dur * k)); src.frequency.setValueAtTime(pitch[0][1], t);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = o.vib || 6; lg.gain.value = o.vibD || 7; lfo.connect(lg); lg.connect(src.frequency); lfo.start(t); lfo.stop(t + dur + .05);
    env.gain.setValueAtTime(.0001, t); env.gain.linearRampToValueAtTime(vol, t + (o.atk || .05)); env.gain.setValueAtTime(vol, t + dur * (o.hold || .6)); env.gain.exponentialRampToValueAtTime(.0001, t + dur);
    m1.type = m2.type = 'bandpass'; m1.Q.value = o.q1 || 5; m2.Q.value = o.q2 || 8;
    f1.forEach(([k, f], i) => (i ? m1.frequency.linearRampToValueAtTime(f, t + dur * k) : m1.frequency.setValueAtTime(f, t)));
    f2.forEach(([k, f], i) => (i ? m2.frequency.linearRampToValueAtTime(f, t + dur * k) : m2.frequency.setValueAtTime(f, t)));
    g1.gain.value = 1; g2.gain.value = .55; src.connect(env); env.connect(m1); env.connect(m2); m1.connect(g1); m2.connect(g2); g1.connect(sg()); g2.connect(sg()); src.start(t); src.stop(t + dur + .05);
  }
  /* ---- tiếng mèo: nguồn xung thanh quản (nhiều họa âm) → 3 formant chuyển động "mi-a-ô" + hơi thở + rè cuối câu, mỗi lần một khác ---- */
  let catW = null;
  function catWave() {
    if (catW) return catW; const n = 56, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = Math.pow(k, -1.18) * (k % 2 === 0 ? 1.12 : 1) * (1 + .15 * Math.sin(k * 1.7));
    catW = ctx.createPeriodicWave(re, im); return catW;
  }
  const lerpK = (pts, k) => { for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) { const a = pts[i - 1], b = pts[i], u = (k - a[0]) / Math.max(.0001, b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } return pts[pts.length - 1][1]; };
  const rr = (a, b) => a + Math.random() * (b - a);
  function catCall(o) {
    const t = (o.at || 0) + ctx.currentTime + .01, d = o.d, N = Math.max(10, Math.round(d * 50));
    const osc = ctx.createOscillator(), env = ctx.createGain(), am = ctx.createGain(), out = ctx.createGain(), nz1 = ctx.createBufferSource(), ng = ctx.createGain();
    osc.setPeriodicWave(catWave());
    // đường cao độ + rung ngẫu nhiên (jitter) cho đỡ "máy"
    const wob = rr(0, 6.28); osc.frequency.setValueAtTime(o.f0 * lerpK(o.pitch, 0), t);
    for (let i = 1; i <= N; i++) { const k = i / N; osc.frequency.linearRampToValueAtTime(o.f0 * lerpK(o.pitch, k) * (1 + .014 * Math.sin(wob + k * 23) + (Math.random() - .5) * .016), t + d * k); }
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = rr(4.6, 6.6); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(o.f0 * .012, t + d * .6); vib.connect(vg); vg.connect(osc.frequency); vib.start(t); vib.stop(t + d + .1);
    // biên độ: vào nhanh, lên đỉnh giữa câu, tắt từ từ
    const atk = o.atk || .035, pk = o.vol; env.gain.setValueAtTime(.0001, t); env.gain.linearRampToValueAtTime(pk * .75, t + atk); env.gain.linearRampToValueAtTime(pk, t + d * .38); env.gain.linearRampToValueAtTime(pk * .8, t + d * .72); env.gain.exponentialRampToValueAtTime(.0001, t + d);
    // rè / trill: điều biên
    am.gain.value = 1; if (o.trill || o.rough) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.trill || rr(52, 70); lg.gain.setValueAtTime(o.trill ? o.trillD || .4 : 0, t); if (!o.trill) lg.gain.linearRampToValueAtTime(o.rough, t + d * .85); l.connect(lg); lg.connect(am.gain); l.start(t); l.stop(t + d + .1); }
    osc.connect(env); env.connect(am);
    // hơi thở
    nz1.buffer = noiseBuf; ng.gain.setValueAtTime(.0001, t); ng.gain.linearRampToValueAtTime((o.breath == null ? .1 : o.breath) * pk, t + .05); ng.gain.exponentialRampToValueAtTime(.0001, t + d * .8); nz1.connect(ng);
    // 3 formant chuyển động
    [[0, 1, 5], [1, .62, 7], [2, .3, 9]].forEach(([i, w, q]) => {
      const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q * (o.sharp || .75); const F = o.F[i]; f.frequency.setValueAtTime(F[0][1], t);
      for (let j = 1; j < F.length; j++) f.frequency.linearRampToValueAtTime(F[j][1], t + d * F[j][0]);
      g.gain.value = w; am.connect(f); ng.connect(f); f.connect(g); g.connect(out);
    });
    // chút "thân" thấp cho tiếng ấm
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const bg = ctx.createGain(); bg.gain.value = .22; am.connect(lp); lp.connect(bg); bg.connect(out);
    out.gain.value = 1; out.connect(sg()); osc.start(t); osc.stop(t + d + .1); nz1.start(t, Math.random() * .4); nz1.stop(t + d + .1);
  }
  function meow(baby, size, kind, at) {
    const sz = Math.max(.8, Math.min(1.25, size || 1)), k = (baby ? 1.5 : 1 / sz) * rr(.94, 1.07), fs = baby ? 1.12 : 1;
    const Fx = (a) => a.map(([x, f]) => [x, f * fs]);
    const MEOW = { F: [Fx([[0, 340], [.16, 460], [.36, 900], [.62, 700], [.86, 480], [1, 380]]), Fx([[0, 2250], [.18, 2350], [.38, 1750], [.64, 1250], [.9, 1000], [1, 950]]), [[0, 3000], [1, 2750]]] };
    if (kind === 'play') {  // "mrrp" ngắn, lên giọng, có rung lưỡi
      catCall({ at, d: rr(.24, .34), f0: 640 * k, vol: .4, pitch: [[0, .85], [.5, 1.22], [1, 1.38]], F: [[[0, 520], [1, 760]], [[0, 1500], [1, 2000]], [[0, 2800], [1, 3000]]], trill: rr(24, 32), trillD: .25, breath: .05, atk: .02 });
    } else if (kind === 'ouch') {  // tiếng kêu đau/giật mình: cao, gắt, tụt giọng
      catCall({ at, d: rr(.42, .55), f0: 760 * k, vol: .52, pitch: [[0, 1.35], [.25, 1.45], [1, .68]], F: [[[0, 800], [.5, 950], [1, 650]], [[0, 1500], [1, 1250]], [[0, 2900], [1, 2600]]], rough: .5, breath: .15, atk: .012, sharp: .6 });
    } else if (kind === 'call') {  // gọi chủ: kéo dài, lên cao rồi hạ
      catCall(Object.assign({ at, d: rr(.95, 1.2), f0: 540 * k, vol: .44, pitch: [[0, .8], [.2, 1.0], [.55, 1.22], [.8, 1.1], [1, .6]], rough: .22, breath: .1 }, MEOW));
    } else if (baby) {  // mew nhỏ xíu
      catCall(Object.assign({ at, d: rr(.3, .46), f0: 620 * k, vol: .36, pitch: [[0, .85], [.3, 1.15], [1, .8]], breath: .08 }, MEOW));
    } else {
      catCall(Object.assign({ at, d: rr(.6, .9), f0: 540 * k, vol: .44, pitch: [[0, .8], [.16, 1.0], [.42, 1.14], [.72, .98], [1, .62]], rough: rr(.1, .25), breath: .1 }, MEOW));
    }
  }
  function bark(baby, size, n) {
    const sz = Math.max(.7, size || 1); const f0 = (baby ? 330 : 150 / Math.sqrt(sz)), d = baby ? .13 : .2; n = n || (baby ? 2 : 2);
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + .01 + i * (baby ? .17 : .27);
      voice(t, d, [[0, f0 * 1.25], [.25, f0 * 1.05], [1, f0 * .72]], [[0, 450], [.3, 780], [1, 520]], [[0, 1000], [.3, 1350], [1, 1100]], .5, { vib: 0, vibD: 0, atk: .012, hold: .35, q1: 3.5, q2: 5 });
      nz(t, .07, baby ? .08 : .16, 1500, .9);
    }
  }
  function purr(d) {
    d = d || 1.4; const t = ctx.currentTime + .01, n = 40, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = 1 / Math.pow(k, .8);
    const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), env = ctx.createGain(), s2 = ctx.createBufferSource(), nl = ctx.createBiquadFilter(), ng = ctx.createGain(), br = ctx.createOscillator(), bg = ctx.createGain();
    o.setPeriodicWave(ctx.createPeriodicWave(re, im)); o.frequency.setValueAtTime(23, t); o.frequency.linearRampToValueAtTime(27, t + d * .5); o.frequency.linearRampToValueAtTime(24, t + d);
    bp.type = 'bandpass'; bp.frequency.value = 170; bp.Q.value = .9; lp.type = 'lowpass'; lp.frequency.value = 520;
    s2.buffer = noiseBuf; s2.loop = true; nl.type = 'bandpass'; nl.frequency.value = 260; nl.Q.value = .7; ng.gain.value = .35;
    br.frequency.value = .9; bg.gain.value = .18; br.connect(bg); bg.connect(env.gain);   // nhịp hít–thở
    env.gain.setValueAtTime(.0001, t); env.gain.linearRampToValueAtTime(.3, t + .25); env.gain.setValueAtTime(.3, t + d - .4); env.gain.linearRampToValueAtTime(.0001, t + d);
    o.connect(bp); bp.connect(lp); lp.connect(g); g.gain.value = 1.5; g.connect(env); s2.connect(nl); nl.connect(ng); ng.connect(env); env.connect(sg());
    o.start(t); s2.start(t); br.start(t); o.stop(t + d + .05); s2.stop(t + d + .05); br.stop(t + d + .05);
  }
  // kind: 'touch' | 'play' | 'cuddle' | 'call' | 'treat' | 'ouch'
  function petVoice(form, growth, size, kind) {
    if (!ready()) return; const now = performance.now(); if (now - lastVoice < 900 && kind !== 'ouch') return; lastVoice = now;
    const baby = growth != null && growth < .35;
    if (form === 'dog') { if (kind === 'cuddle') { bark(true, size, 1); } else if (kind === 'ouch') { sweep(700, 380, ctx.currentTime, .3, 'sawtooth', .16); } else bark(baby, size, kind === 'play' || kind === 'treat' ? 2 : 1); }
    else {
      if (kind === 'cuddle') meow(true, size, 'touch');
      else if (kind === 'ouch') meow(baby, size, 'ouch');
      else if (kind === 'play') { meow(baby, size, 'play'); if (Math.random() < .5) setTimeout(() => ready() && meow(baby, size, 'play'), 260); }
      else if (kind === 'treat') { meow(baby, size, 'touch'); setTimeout(() => ready() && meow(true, size, 'play'), 520); }
      else if (kind === 'call') meow(baby, size, 'call');
            else meow(baby, size, 'touch');
    }
  }

  const SFX = {
    spray: () => { const t = ctx.currentTime; nz(t, .9, .1, 5200, .7); nz(t + .05, .7, .06, 8000, .6); },
    pop: (p) => { const t = ctx.currentTime; sweep(520 * (p || 1), 900 * (p || 1), t, .09, 'triangle', .22); },
    yum: (c) => { const t = ctx.currentTime, k = 1 + Math.min(c || 0, 8) * .06; sweep(600 * k, 1000 * k, t, .08, 'triangle', .22); sweep(800 * k, 1500 * k, t + .07, .1, 'triangle', .2); },
    ouch: () => { const t = ctx.currentTime; sweep(420, 140, t, .32, 'square', .16); nz(t, .12, .08, 900, 1); },
    flip: () => { const t = ctx.currentTime; nz(t, .06, .09, 2600, 1.5, 'highpass'); sweep(500, 720, t, .06, 'triangle', .1); },
    match: (i) => { const t = ctx.currentTime, b = [523, 587, 659, 698, 784, 880][(i || 0) % 6]; [b, b * 1.26, b * 1.5].forEach((f, k) => sweep(f, f * 1.01, t + k * .07, .22, 'sine', .2)); },
    wrong: () => { const t = ctx.currentTime; sweep(300, 220, t, .2, 'square', .1); sweep(260, 180, t + .1, .22, 'square', .09); },
    boing: () => { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(760, t + .1); o.frequency.exponentialRampToValueAtTime(480, t + .3); l.frequency.value = 22; lg.gain.value = 30; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .34); o.connect(g); g.connect(sg()); o.start(t); l.start(t); o.stop(t + .36); l.stop(t + .36); },
    rumble: () => { const t = ctx.currentTime; nz(t, .26, .14, 140, 1.5, 'lowpass'); sweep(70, 55, t, .24, 'sine', .14); },
    bonk: () => { const t = ctx.currentTime; sweep(260, 80, t, .16, 'sine', .34); nz(t, .07, .22, 1800, .8); sweep(1200, 600, t + .02, .08, 'triangle', .12); },
    squeak: () => { const t = ctx.currentTime; sweep(1500, 2400, t, .07, 'triangle', .14); sweep(2200, 1700, t + .07, .07, 'triangle', .12); },
    tick: () => { const t = ctx.currentTime; sweep(1000, 900, t, .05, 'square', .09); },
    go: () => { const t = ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => sweep(f, f, t + i * .08, .16, 'triangle', .2)); },
    coin: () => { const t = ctx.currentTime; sweep(988, 988, t, .09, 'square', .1); sweep(1319, 1319, t + .08, .26, 'square', .1); },
    win: (stars) => { const t = ctx.currentTime, seq = stars >= 3 ? [523, 659, 784, 1047, 1319] : stars === 2 ? [523, 659, 784, 1047] : stars === 1 ? [440, 523, 659] : [330, 294]; seq.forEach((f, i) => { sweep(f, f, t + i * .13, .3, 'triangle', .22); sweep(f * 2, f * 2, t + i * .13, .22, 'sine', .08); }); },
  };
  function sfx(name, a, b) { if (!ready()) return; try { if (name === 'meow') meow(a, b, 'touch'); else if (name === 'bark') bark(a, b); else if (name === 'purr') purr(a); else if (SFX[name]) SFX[name](a, b); } catch (e) { /* bỏ qua lỗi âm thanh */ } }

  root.PDMusic = { sfx, voice: petVoice, play, stop, setOn, duck, isOn: () => on, setFx: (v) => { fx = !!v; try { localStorage.setItem('petduo.sfx', JSON.stringify(fx)); } catch (e) { /* bỏ qua */ } }, isFx: () => fx, unlock: init, state: () => (ctx ? ctx.state : 'none'), now: () => (cur ? cur.name : null), time: () => (ctx ? ctx.currentTime : 0) };
})(typeof window !== 'undefined' ? window : globalThis);
