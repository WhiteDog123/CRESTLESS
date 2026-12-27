/* 소리 엔진. 효과음(중요한 소리가 나머지를 누름), 이어지는 소리, 층으로 쌓는 음악, 뜰의 울림과 여러 길의 필터
     const A = Sound({ list: { hit: [{ file: 'hit-1.ogg' }] }, songs: {}, tuning, load: f => fetch('sound/' + f).then(r => r.arrayBuffer()) });
     await A.loadAll(); A.play('hit', { x, y }); A.hold('engine', 달리는 중); A.Music.play('2', { lv: 1 }); A.Music.level(2);
   언제 낼지는 부르는 쪽이 정함. 규칙의 Math.random 은 쓰지 않음. 브라우저는 누르기 전에 소리를 막으므로 첫 클릭에 wake 를 부름 */
import { courtyard, harmonics, softCurve } from './room.js';

/* list  이름 → 변형들 [{ file, pad 앞의 빈 시간, sec 이어지는 소리의 길이, gone 파일이 없으니 조용히 건너뜀 }]. less 는 단계를 모두 껐을 때 불러올 것
   songs 이름 → { beats 한 마디의 박, bpm, files 층들 }, stems 곡에 얹는 층 { air, theme }, next 곡 → 다음에 쓸 곡들
   tuning 크기와 필터의 수치(이 게임의 예: data/sound.js), on 켤 길의 스위치. 비우면 모두 꺼진 가장 단순한 길
   ranks  소리의 무리: one, two 나머지를 누르는 중요한 소리, quiet 그중 누르지 않는 것, exact 빠르기를 바꾸면 안 되는 것, warn 눌리지 않는 예고, tuned 음정이 있는 것, crowd 겹치면 커지는 것, shape 단계를 켜면 바꿔 쓰는 이름
   place(소리의 o) → [좌우 -1~1, 크기 dB, 멀어진 정도 0~1], stage() 지금 몇 번째 판인지, now() 기록에 적을 시각
   load(파일) → ArrayBuffer, keys 크기를 적어 둘 저장소의 이름들(첫째에 적음), silent 소리 없이 이름만 log 에 적음(검사), rec 이 길이(초)를 계산으로 그려 냄(녹음) */
export function Sound({ list: LIST, less = LIST, songs: SONGS = {}, stems: STEMS = {}, next: NEXT = {}, tuning = {}, on: ON = {}, ranks = {}, place = () => [0, 0, 0], stage = () => 0, now: clock = () => performance.now() / 1000, load: bytes, keys = ['volume'], silent = false, rec: REC = 0 }) {
  const Q = { all: 0, trim: {}, music: 1, effects: 1, thin: [16000, 3000], ...tuning }, { one: ONE = [], two: TWO = [], quiet: QUIET = [], exact: EXACT = [], warn: WARN = [], tuned: TUNED = [], crowd: CROWD = [], shape: SHAPE = {} } = ranks;
  const dB = v => 10 ** (v / 20), { max, min, abs } = Math;
  const filesOf = id => LIST[ON.shape && SHAPE[id] || id];
  const layer = id => ONE.includes(id) ? 1 : TWO.includes(id) ? 2 : LIST[id][0].pad ? 4 : 3;
  const SAME = 0.03, MANY = 4; /* 같은 소리는 이 간격 안에 겹치지 않고, 한꺼번에 이만큼까지만 */

  let seed = 1; const rnd = (a, b) => { seed = seed * 16807 % 2147483647; return a + seed / 2147483647 * (b - a); };
  /* 검사용 기록. 검사 중에는 소리를 내지 않고 이름만 적음 */
  const log = silent && !REC ? [] : null;
  const loops = new Map();
  const ac = REC ? new OfflineAudioContext(2, REC * 48000, 48000) : silent || !window.AudioContext ? null : new AudioContext({ latencyHint: 'interactive' });
  const bufs = new Map(), live = new Set(), lastAt = {}, lastTake = {};
  let out, fx, music, dip, bus = {}, song = null;
  const way = {}; /* 켜진 단계가 놓은 부품들 */
  const filt = (type, frequency, o = {}) => new BiquadFilterNode(ac, { type, frequency, ...o });
  /* 기본 리미터는 늘 1.77dB를 키우고 out 0.8이 그것을 지움. 비상용 리미터가 키우는 양은 0.68dB라 그만큼 낮춰 작은 소리의 크기를 맞춤 */
  const LIFT = 0.68, LOUD = ON.clip ? 0.8 * dB(1.77 - LIFT) : 0.8;
  if (ac) {
    const lim = new DynamicsCompressorNode(ac, ON.clip ? { threshold: -2, knee: 2, ratio: 20, attack: 0.001, release: 0.1 } : { threshold: -4, knee: 3, ratio: 20, attack: 0.002, release: 0.12 }), gain = (to, v = 1) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
    out = gain(ac.destination); lim.connect(out);
    const last = ON.gap ? way.air = gain(lim) : lim; let end = last;
    if (ON.clip) { const s = new WaveShaperNode(ac, { curve: softCurve(Q.clip.knee), oversample: '2x' }); s.connect(last); end = gain(s, 0.5); /* 표는 절반으로 줄인 값을 받아 본래 크기로 돌려줌 */ }
    fx = gain(end); dip = gain(last);
    /* 음악: 크기 → 위쪽 채우기 → 어두워짐 → 먹먹함 → 저음 비키기 → 예고에 비키기 → dip */
    let m = dip; const put = n => { n.connect(m); m = n; return n; };
    if (ON.yield) way.yieldM = put(ac.createGain());
    if (ON.lowduck) way.low = put(filt('lowshelf', Q.lowduck.hz));
    if (ON.muffle) way.shutM = put(filt('lowpass', 20000, { Q: 0 }));
    if (ON.dark) way.dark = put(filt('lowpass', 20000, { Q: 0 }));
    if (ON.arc) way.arc = put(ac.createGain());
    if (ON.bright) {
      const { low, mid, high, body, all } = Q.bright, sum = m = gain(m, dB(all));
      const a = filt('lowshelf', low[0], { gain: low[1] }), b = filt('peaking', mid[0], { gain: mid[1], Q: 0.8 }), c = filt('highshelf', high[0], { gain: high[1] }), head = ac.createGain(); head.connect(a); a.connect(b); b.connect(c); c.connect(sum);
      spice(head, sum, body); m = head;
    }
    music = gain(m);
    for (const k of [1, 2, 3, 4, 5]) {
      let to = fx; if (k > 2 && k < 5 && ON.muffle) { const f = filt('lowpass', 20000, { Q: 0 }); f.connect(to); (way.shut ??= []).push(f); to = f; }
      if (k > 1 && k < 5 && ON.yield) (way.yield ??= []).push(to = gain(to)); bus[k] = gain(to);
    }
    if (ON.room) {
      way.room = ac.createGain(); const cut = filt('highpass', 180), c = new ConvolverNode(ac, { buffer: courtyard(ac, Q.room) }); way.back = gain(fx, dB(Q.room.all)); way.room.connect(cut); cut.connect(c); c.connect(way.back);
      if (ON.wall) { way.slap = [-1, 1].map(s => { const d = new DelayNode(ac, { maxDelayTime: 0.3, delayTime: 0.05 }), g = gain(fx, 0), p = new StereoPannerNode(ac, { pan: s * 0.5 }), f = filt('lowpass', 4200, { Q: 0 }); cut.connect(d); d.connect(f); f.connect(p); p.connect(g); return { d, g, s, at: 0, v: 0 }; }); }
    }
    if (ON.small) { way.small = ac.createGain(); spice(way.small, fx, dB(Q.small.db)); }
  }
  /* 150Hz 아래에서 그 배음(170~700Hz)을 만들어 덧붙임 */
  function spice(from, to, v) { const a = filt('lowpass', 150, { Q: 0 }), b = filt('lowpass', 150, { Q: 0 }), s = new WaveShaperNode(ac, { curve: harmonics(), oversample: '2x' }), c = filt('highpass', 170), d = filt('lowpass', 700, { Q: 0 }), g = ac.createGain(); g.gain.value = v * 0.4; from.connect(a); a.connect(b); b.connect(s); s.connect(c); c.connect(d); d.connect(g); g.connect(to); }

  /* 소리마다의 크기 */
  const plan = id => !ON.arc || WARN.includes(id) ? 0 : Q.arc.big[id] ?? Q.arc.waves[min(stage(), Q.arc.waves.length - 1)];
  const trim = id => Q.all + (Q.trim[id] || 0) + plan(id);

  /* ---------- 불러오기 ---------- */
  const asked = new Map();
  function load(file) {
    if (!ac) return Promise.resolve();
    if (!asked.has(file)) asked.set(file, bytes(file).then(b => ac.decodeAudioData(b)).then(b => { bufs.set(file, b); }).catch(e => { asked.delete(file); console.warn('소리를 불러오지 못했습니다: ' + e.message); }));
    return asked.get(file);
  }
  /* 곡에 얹는 층: air 는 늘, theme 은 알려 줄 때만 */
  const extra = k => ['air', 'theme'].filter(n => STEMS[k] && STEMS[k][n] && ON[n === 'air' ? 'bright' : 'theme']).map(n => ({ n, ...STEMS[k][n] })), stems = k => [...SONGS[k].files, ...extra(k)];
  const loadSong = k => Promise.all(stems(k).filter(f => !f.gone).map(f => load(f.file)));
  const some = () => Object.values(ON).some(v => v);
  const loadAll = () => Promise.all(Object.values(some() ? LIST : less).flat().filter(f => !f.gone).map(f => load(f.file)));
  /* 다음에 쓸 곡만 남기고 놓아 줌 */
  function forget(k) { for (const q in SONGS) if (q !== k && !(NEXT[k] || []).includes(q)) for (const f of stems(q)) if (asked.has(f.file) && bufs.has(f.file)) { asked.delete(f.file); bufs.delete(f.file); } }

  /* ---------- 크기 ---------- */
  const saved = (() => { for (const k of keys) try { const v = JSON.parse(localStorage.getItem(k)); if (v) return v; } catch {} return {}; })();
  const volume = { music: Q.music, effects: Q.effects, off: false, ...saved };
  function setVolume(o = {}) {
    Object.assign(volume, o); if (Object.keys(o).length) try { localStorage.setItem(keys[0], JSON.stringify(volume)); } catch {}
    if (!ac) return; const t = ac.currentTime; music.gain.setTargetAtTime(volume.music, t, 0.02); fx.gain.setTargetAtTime(volume.effects, t, 0.02); out.gain.setTargetAtTime(volume.off ? 0 : LOUD, t, 0.02); out.channelCount = volume.mono ? 1 : 2; out.channelCountMode = volume.mono ? 'explicit' : 'max';
  }
  if (REC) Object.assign(volume, { music: Q.music, effects: Q.effects, off: false, mono: false });
  setVolume();

  /* 중요한 소리가 날 때 덜 중요한 소리와 음악을 잠깐 낮춤 */
  const cut = new Map();
  function press(node, db, at, time, back, one = 1) {
    const c = cut.get(node), on = c && at < c.end, low = on ? min(c.db, db) : db, end = on ? max(c.end, at + time) : at + time; cut.set(node, { db: low, end });
    node.gain.cancelScheduledValues(at); node.gain.setTargetAtTime(node === way.low ? low : dB(low) * one, at, 0.007); node.gain.setTargetAtTime(node === way.low ? 0 : one, end, back);
  }
  /* ---------- 상태에 따라 바뀌는 길. 모두 값이 달라질 때만 부름 ---------- */
  const kept = {}, glide = (k, p, v, sec) => { if (!p || kept[k] === v) return; kept[k] = v; const t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, sec); };
  /* 예고가 끝나 갈 때 나머지가 비킴 */
  function yieldTo(on) { if (!way.yield) return; way.yield.forEach((g, i) => glide('y' + i, g.gain, on ? dB(Q.yield.fx) : 1, on ? 0.02 : 0.08)); glide('yM', way.yieldM.gain, on ? dB(Q.yield.music) : 1, on ? 0.02 : 0.12); }
  /* 크게 맞은 순간: 음악과 보통 소리만 물속처럼 닫혔다 열림 */
  function shut(on = true) { if (!way.shutM) return; const t = ac.currentTime, q = Q.muffle; for (const f of [way.shutM, ...way.shut]) { const p = f.frequency; p.cancelScheduledValues(t); p.setTargetAtTime(on ? q.hz : 20000, t, 0.02); if (on) { p.setValueAtTime(q.hz, t + q.wait); p.exponentialRampToValueAtTime(20000, t + q.wait + q.back); } } }
  /* 위태로운 정도 0~1 */
  const gloom = u => way.dark && glide('dark', way.dark.frequency, Math.round(20000 * (Q.dark.hz / 20000) ** u), u ? 0.15 : 0.35);
  /* 큰 폭발 직전에 모든 소리를 비움 */
  const vacuum = on => way.air && glide('air', way.air.gain, on ? 0 : 1, on ? 0.008 : 0.001);
  /* 왼쪽과 오른쪽에서 가장 가까운 담까지의 거리(m) */
  function walls(sides) { if (way.slap) way.slap.forEach((o, i) => { const d = sides[i], v = d < Q.wall.near ? dB(Q.wall.db) * (1 - d / Q.wall.near) : 0; if (abs(v - o.v) < 0.02 && abs(d - o.at) < 0.4) return; const t = ac.currentTime; o.v = v; o.at = d; o.g.gain.setTargetAtTime(v, t, 0.08); if (v) o.d.delayTime.setTargetAtTime(min(0.29, 0.008 + d * 2 / 343), t, 0.1); }); }
  let green = false; const onGrass = v => { green = v; };

  /* ---------- 효과음 ----------
     at 몇 초 뒤, x y 나는 곳, take 몇 번째 변형, off 앞을 건너뜀, end 이만큼 뒤에 끊음, fade 끊는 시간, db 크기, rev 앞부분을 이만큼 거꾸로,
     rate 빠르기, low 이 Hz 아래만 남김(다른 소리를 누르지 않음), cut 이 Hz 아래를 자름, back 뒤로 물러난 적의 소리 */
  function play(id, o = {}) {
    if (!LIST[id]) throw new Error('없는 소리입니다: ' + id);
    if (log) { const v = { id, t: clock(), far: place(o)[1], ...o, stop(f) { v.cut = f; } }; log.push(v); return v; }
    if (!ac) return null;
    const now = ac.currentTime, at = now + (o.at || 0), all = filesOf(id);
    if (abs(at - (lastAt[id] ?? -9)) < SAME) { const v = lastOne[id]; if (ON.crowd && v && !v.done && v.more < 2 && CROWD.includes(id)) v.grow(dB(Q.crowd)); return null; }
    const same = [...live].filter(v => v.id === id); if (same.length >= MANY) same[0].stop(0.05);
    let n = o.take; if (n === undefined) { do n = Math.floor(rnd(0, all.length)); while (all.length > 1 && n === lastTake[id]); lastTake[id] = n; }
    const b = bufs.get(all[n].file); if (!b) return null; lastAt[id] = at;
    const L = layer(id), exact = EXACT.includes(id) || o.rev || o.rate, [pan, far, dist] = place(o), g = ac.createGain(), p = new StereoPannerNode(ac, { pan }), vol = dB((o.db || 0) + trim(id) + far + (o.back ? Q.back.db : 0) + (exact ? 0 : rnd(-1, 1))), off = o.off || 0;
    const src = new AudioBufferSourceNode(ac, { buffer: o.rev ? back(b, o.rev) : b, playbackRate: o.rate || (exact ? 1 : rnd(0.975, 1.025)) });
    src.connect(g); if (o.low) { const f = new BiquadFilterNode(ac, { type: 'lowpass', frequency: o.low, Q: 0.9 }); g.connect(f); f.connect(p); } else tint(id, g, o, dist, exact).connect(p); p.connect(bus[ON.yield && WARN.includes(id) ? 5 : L]);
    if (way.room && !o.low) { const to = Q.send, v = (to[id] ?? to.layer[L]) + (green ? to.grass : 0) - (ON.far ? 0 : far) - (EXACT.includes(id) ? 2 : 0) + (ON.far ? to.far * dist : 0); if (v > -40) { const s = ac.createGain(); s.gain.value = dB(v); p.connect(s); s.connect(way.room); } }
    if (way.small && !o.low && Q.small.ids.includes(id)) p.connect(way.small);
    if (off || o.rev) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.008); } else g.gain.setValueAtTime(vol, at);
    src.start(at, off);
    const v = lastOne[id] = { id, more: 0, grow(k) { v.more++; g.gain.setTargetAtTime(vol * k ** v.more, ac.currentTime, 0.004); }, dip(db, time) { const t = ac.currentTime; g.gain.setTargetAtTime(vol * dB(db), t, 0.004); g.gain.setTargetAtTime(vol, t + time, 0.04); }, stop(fade = 0.02) { if (v.done) return; v.done = true; const t = ac.currentTime; if (o.end !== undefined && t >= at + o.end) return; /* 이미 스스로 잦아드는 중 */ g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 3); src.stop(t + fade * 1.6); } };
    if (o.end !== undefined) { const z = at + o.end; g.gain.setValueAtTime(vol, z); g.gain.linearRampToValueAtTime(0, z + (o.fade || 0.02)); src.stop(z + (o.fade || 0.02) + 0.01); }
    live.add(v); src.onended = () => { v.done = true; live.delete(v); p.disconnect(); };
    if (L < 3 && !o.low && !QUIET.includes(id)) { const [db, time, m] = L === 1 ? [-10, 0.25, -7] : [-4, 0.12, -3]; for (const k of [2, 3, 4]) if (k > L) press(bus[k], db, at, time, 0.11); if (way.back && L === 1) press(way.back, -5, at, 0.12, 0.12, dB(Q.room.all)); if (L === 2 && way.low) press(way.low, Q.lowduck.db, at, Q.lowduck.time, 0.08); else press(dip, m, at, time, 0.18); }
    return v;
  }
  /* 소리마다의 음색: 거리의 고음, 적의 저음, 매번 조금 다른 자리의 필터 */
  const lastOne = {};
  function tint(id, g, o, dist, exact) {
    let n = g; const add = f => { n.connect(f); n = f; };
    const [a, b] = Q.thin, hi = min(ON.far ? a * (b / a) ** dist : 99999, o.back && ON.front ? Q.back.high : 99999); if (hi < 17000) add(filt('lowpass', hi, { Q: 0 }));
    if (o.cut) add(filt('highpass', o.cut, { Q: 0 }));
    if (ON.vary && layer(id) !== 4 && !WARN.includes(id)) { const v = TUNED.includes(id) ? Q.vary.tuned : Q.vary.db; add(filt('peaking', 800 * 3.75 ** wild(), { gain: (wild() * 2 - 1) * v, Q: 1.1 })); }
    return n;
  }
  let sown = 5; const wild = () => (sown = sown * 48271 % 2147483647) / 2147483647;
  function back(b, sec) { const r = ac.createBuffer(b.numberOfChannels, Math.floor(b.sampleRate * sec), b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) r.copyToChannel(b.getChannelData(c).slice(0, r.length).reverse(), c); return r; }

  /* 이어지는 소리: 프레임마다 on 을 알려 주면 스스로 켜지고 꺼짐 */
  function hold(id, on, o = {}) {
    const key = id + (o.take || 0), was = loops.get(key);
    if (!on) { if (was) { loops.delete(key); was.end(o.fade ?? 0.2); } return; }
    if (log) { loops.set(key, { end() {}, db: (o.db || 0) + place(o)[1] }); return; }
    if (!ac) return;
    const [pan, far] = place(o), vol = dB((o.db || 0) + trim(id) + far), t = ac.currentTime, rate = o.rate || 1;
    if (was) { was.p.pan.setTargetAtTime(pan, t, 0.08); was.g.gain.setTargetAtTime(vol, t, 0.06); was.src.playbackRate.setTargetAtTime(rate, t, 0.05); if (was.f && o.high) was.f.frequency.setTargetAtTime(o.high, t, o.high > was.f.frequency.value ? 0.04 : 0.15); return; }
    const f = LIST[id][o.take || 0], b = bufs.get(f.file); if (!b) return;
    const g = ac.createGain(), p = new StereoPannerNode(ac, { pan }), src = new AudioBufferSourceNode(ac, { buffer: b, playbackRate: rate, loop: true, loopStart: f.pad || 0, loopEnd: f.sec ? (f.pad || 0) + f.sec : 0 });
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(vol, t, 0.05); src.connect(g); const f2 = o.high ? filt('lowpass', o.high, { Q: 0 }) : null; if (f2) { g.connect(f2); f2.connect(p); } else g.connect(p); p.connect(bus[ON.yield && WARN.includes(id) ? 5 : 4]); src.start(t, f.pad || 0);
    loops.set(key, { g, p, src, f: f2, end(fade) { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 3); src.stop(t + fade * 2); src.onended = () => p.disconnect(); } });
  }
  function noLoops(fade = 0.05) { for (const v of loops.values()) v.end(fade); loops.clear(); }
  /* 울리던 소리까지 모두 비움. 정적이 필요한 순간에 씀 */
  function hush(fade = 0.06) { noLoops(fade); for (const v of live) v.stop(fade); }

  /* ---------- 음악: 한 곡의 층을 모두 함께 돌리고 크기로 켜고 끔 ---------- */
  const Music = {
    get now() { return song && { k: song.k, lv: song.lv, theme: !!song.theme }; },
    /* 한 마디의 길이(초) */
    get bar() { return song ? SONGS[song.k].beats * 60 / SONGS[song.k].bpm : 0; },
    /* 다음 16분음표까지 남은 시간 */
    next() { if (!song || !song.t0) return 0; const q = song.bar / 16, t = ac.currentTime - song.t0; return t < 0 ? 0 : (Math.ceil(t / q) - t / q) * q; },
    /* 층 하나의 크기. air 는 층이 쌓일수록 커지고, theme 이 울리는 동안 다른 선율은 물러남 */
    size(me, i) { const n = SONGS[me.k].files.length, x = extra(me.k)[i - n]; return !x ? i <= me.lv ? me.theme && i === n - 1 ? 0.4 : 1 : 0 : x.n === 'theme' ? me.theme ? 1 : 0 : [0.35, 0.6, 0.75, 0.9, 1][min(4, me.lv + 5 - n)]; },
    theme(on) { if (!ON.theme || !song || !!song.theme === !!on) return; song.theme = !!on; Music.shift(); },
    play(k, { lv = 0, from = 0, at = 0, fin = 0 } = {}) {
      Music.stop(0.05); const o = SONGS[k], me = song = { k, lv, gains: [], src: [] }; if (!ac) return; if (ON.free) { forget(k); for (const n of NEXT[k] || []) loadSong(n); } if (way.arc) glide('arc', way.arc.gain, dB(Q.arc.music[min(stage(), Q.arc.music.length - 1)]), 0.3);
      const begin = () => {
        if (song !== me || !ac) return; const t = ac.currentTime + max(0.02, at), bar = o.beats * 60 / o.bpm; me.t0 = t - from * bar; me.bar = bar; me.out = ac.createGain(); if (fin) { me.out.gain.setValueAtTime(0, t); me.out.gain.linearRampToValueAtTime(1, t + fin); } me.out.connect(music);
        stems(k).forEach((f, i) => { const g = ac.createGain(); if (f.gone) { me.gains.push(g); return; } /* 층의 차례는 그대로 둠 */ const src = new AudioBufferSourceNode(ac, { buffer: bufs.get(f.file), loop: true, loopStart: f.pad || 0, loopEnd: f.sec ? (f.pad || 0) + f.sec : 0 }); g.gain.value = Music.size(me, i); src.connect(g); g.connect(me.out); src.start(t, (f.pad || 0) + from * bar); me.gains.push(g); me.src.push(src); });
      };
      const all = stems(k).filter(f => !f.gone); all.every(f => bufs.has(f.file)) ? begin() : loadSong(k).then(() => { if (all.every(f => bufs.has(f.file))) begin(); });
    },
    /* 층은 다음 마디에 들어오고, 빠질 때는 곧바로 빠짐 */
    level(lv) {
      if (!song || song.lv === lv) return; song.lv = lv; Music.shift();
    },
    shift() {
      if (!song.t0) return; if (way.arc) glide('arc', way.arc.gain, dB(Q.arc.music[min(stage(), Q.arc.music.length - 1)]), 0.3);
      const t = ac.currentTime, next = max(song.t0, song.t0 + Math.ceil((t + 0.03 - song.t0) / song.bar) * song.bar);
      song.gains.forEach((g, i) => { const v = Music.size(song, i), on = v > 0; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, on && g.gain.value < v * 0.5 ? next - 0.02 : t, on && g.gain.value < v * 0.5 ? 0.012 : 0.3); });
    },
    stop(fade = 0.05) {
      const o = song; song = null; if (!o || !o.t0) return; const t = ac.currentTime, v = o.out.gain.value;
      o.out.gain.cancelScheduledValues(t); o.out.gain.setValueAtTime(v, t); o.out.gain.setTargetAtTime(0, t, fade / 3); for (const s of o.src) s.stop(t + fade * 2); if (!REC) setTimeout(() => o.out.disconnect(), fade * 2000 + 500);
    },
  };

  /* ---------- 멈춤 ---------- */
  const wake = () => { if (ac && !REC && ac.state === 'suspended') ac.resume(); };
  const sleep = () => { if (ac && !REC && ac.state === 'running') ac.suspend(); };
  /* 브라우저에서 확인할 때 쓰는 손잡이 */
  const inside = () => ({ ac, out, fx, music, dip, bus, bufs, live, song, way });
  return { REC, log, loops, loadSong, loadAll, volume, setVolume, yieldTo, shut, gloom, vacuum, walls, onGrass, play, hold, noLoops, hush, Music, wake, sleep, inside };
}
/* 화면에서의 자리로 좌우와 크기를 정함. view() → { x, y 화면 왼쪽 위, w, h 보이는 크기, me 듣는 이(없으면 null) }. pan 좌우의 폭, far, near 화면 밖, 듣는 이에게서 멀 때 줄이는 dB. o.full 은 멀어도 줄이지 않음 */
export const Placed = ({ view, squash = 0.6, pan = 0.5, far = -12, near = -6 }) => o => {
  if (o.x === undefined) return [0, 0, 0]; const { x: X, y: Y, w, h, me } = view(), { max, min, abs, hypot } = Math;
  const x = (o.x - X) / w * 2 - 1, y = (o.y * squash - Y) / h * 2 - 1, out = max(0, hypot(max(0, abs(x) - 1), max(0, abs(y) - 1)));
  const u = o.full || !me ? 0 : max(0, min(1, (hypot(o.x - me.x, o.y - me.y) - 90) / 260)), off = min(1, out / 1.2);
  return [max(-1, min(1, x)) * pan, far * off + near * u, o.full ? 0 : min(1, u * 0.5 + off * 0.7)];
};
