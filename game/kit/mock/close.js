/* 가까이 보기: 배경 없이 단색 위에, 고정된 자리에서, 모든 안을 같은 박자로 보여 줌. 안 하나는 크게, 나머지는 작게 두고 누르면 자리를 바꿈
     Close(L, {
       kinds: [['지금', '설명'], ...],
       scenes: [{ name: '대시', long: 1.2,        // 한 바퀴의 길이(초)
         start(dir) { ... },                      // 장면을 처음으로. 지금 안으로 이미 바뀐 뒤에 불림
         step(t, dir) { ... },                    // 걸음마다 손을 움직임. 세상의 한 걸음은 tick 이 함
         moments: [['펼쳐짐', 0.2, 0.4], ...] }], // 멈춰 볼 단추. 적은 때(초) 사이에서 안끼리 가장 다른 순간을 스스로 찾음
       size: [230, 170], draw(x) { ... },         // 투명한 그림판 x(size 크기)에 대상을 그림. box 를 주면 그 자리만 잘라 보여 줌
       tick(dt) { ... } });                       // 세상을 한 걸음 움직임
   L 은 시안의 진행자(play.js 가 돌려준 것): pick(i) 안을 바꿈, kind 지금 안, go(장면), part 지금 장면, hand 와 own 은 멈춰 두는 표시
   더 고를 것: dirs [['오른쪽', 'd'], ...] 쪽 단추(고른 값이 start, step 에 넘어감), bg 바탕색, first [장면, 쪽] 처음 열릴 것, order [4, 0, 1] 작은 그림을 놓는 차례. 처음에 크게 보일 안은 L.kind. 배율은 창에 맞춰 스스로 정함,
     tools [['이름', () => 켜졌는지, () => 켜고 끄기]], turned(on) 이 화면을 켜고 끌 때, after 이것이 끝난 뒤에 엶(Promise), game 게임 화면 쪽 요소들의 id
   재생 단추와 시간 막대, moments 는 움직이는 장면에만 나옴. 움직이는지는 담은 그림을 견주어 스스로 알아냄(still)
   장면을 안마다 처음부터 돌려 담아 두고 함께 틀기 때문에, 상태가 하나뿐인 게임에서도 모든 안이 똑같은 때에 놓임
   빨리 여는 차례: 앞의 head 초만 초당 30장으로 담아 바로 틀고(ready), 트는 동안 끝까지 담고(all), 초당 120장을 채워 바꿔 놓음(full). 성기게 담을 때는 draw 를 건너뛰는 걸음이 있으므로 움직임은 draw 가 아니라 tick, step 에서
   담은 그림은 그래픽 장치 안에 둠. draw 안에서 getImageData 로 되읽으면 한 장에 몇 밀리초씩 느려지니 쓰지 말 것. 바탕을 비우려면 plain: '#68...' 로 그 색을 알려 주면 frames 의 data 를 읽을 때만 비움
   담는 동안 L.kind 가 바뀌므로 상태는 start 에서 모두 처음으로 돌려야 함. 시험할 때는 L.close (go, seek, ready, all, full, frames) 를 씀. frames[안][장].data 는 부를 때 읽음 */
import { dots as real, icon, named } from './page.js';
const FPS = 120, QUICK = 4 /* 먼저 담을 때는 네 걸음에 한 장 */, KEEP = 4 /* 담아 둘 장면의 수 */;
/* setTimeout 은 가려진 탭에서 1초에 한 번만 불려서 씀 */
const soon = f => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); f(); }; c.port2.postMessage(0); };
const el = (tag, o = {}, css = '') => { const e = Object.assign(document.createElement(tag), o); e.style.cssText = css; return e; };

export function Close(L, { kinds, scenes, size = [176, 176], box = [0, 0, ...size], dirs = [['', '']], draw: shoot, tick: move, bg = '#61683e', order, plain, tools = [], slow = 0.2, first = [0, 0], head = 0.7, turned = () => {}, after = null, game: ids = ['cv', 'kinds', 'note', 'parts', 'tools'] }) {
  const [bx, by, bw, bh] = box, work = el('canvas', { width: size[0], height: size[1] }), wx = work.getContext('2d'), cut = plain && [1, 3, 5].map(i => parseInt(plain.slice(i, i + 2), 16));
  const st = L.close = { on: false, scenes, bg, size: [bw, bh], scene: first[0], dir: first[1], t: 0, run: true, slow, ready: false, all: false, full: false, still: false, frames: null, at: [] }, kept = new Map(); let job = 0;

  /* ---------- 화면 ---------- */
  const root = el('section', {}, 'display:flex;flex-direction:column;align-items:center;gap:10px;width:100%'), rows = ['장면', '쪽', '', '', '보기'].map(n => n ? named(n) : el('div', {}, 'display:flex;flex-wrap:wrap;gap:6px')), note = el('p', {}, 'margin:0;color:#b9b9b2;min-height:1.4em;text-align:center');
  const stage = el('div', {}, 'position:relative;flex:none'), player = el('div', {}, 'position:absolute;left:0;display:flex;flex-direction:column;gap:6px;visibility:hidden'), under = el('div', {}, 'display:flex;flex-wrap:wrap;gap:6px 20px;justify-content:space-between'), bar = el('input', { type: 'range', min: 0, max: 1000, value: 0 }, 'width:100%;margin:0;box-sizing:border-box;color-scheme:dark'); bar.setAttribute('aria-label', '시간');
  const cells = kinds.map(([n, d], k) => { const f = el('figure', { onclick: () => grow(k), onkeydown: e => { if (seq[0] !== k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); grow(k); } } }, 'margin:0;position:absolute;display:flex;flex-direction:column;gap:3px'), cap = el('figcaption', { textContent: n }, 'font-size:13px;line-height:18px;height:18px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#d8d8d2'), cv = el('canvas', {}, 'display:block;border-radius:6px;image-rendering:pixelated'); f.append(cap, cv); stage.append(f); return { f, cap, cv, d, g: cv.getContext('2d') }; });
  /* 자리의 차례. 맨 앞이 큰 그림 */
  const seq = kinds.map((_, k) => k); if (order) seq.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const trade = k => { const i = seq.indexOf(k); [seq[0], seq[i]] = [seq[i], seq[0]]; }, grow = k => { if (seq[0] === k) return; trade(k); fit(); mark(); }; if (kinds[L.kind]) trade(L.kind);
  const btn = (row, text, f) => { const b = el('button', { textContent: text }); b.onclick = f; rows[row].append(b); return b; }, press = (b, v) => b.setAttribute('aria-pressed', !!v);
  const sb = scenes.map((s, i) => btn(0, s.name, () => st.go(i, st.dir))), db = dirs.length > 1 ? dirs.map(([n], i) => btn(1, n, () => st.go(st.scene, i))) : [];
  icon(btn(3, '', () => nudge(-1)), 'back', '한 칸 뒤로'); const pause = btn(3, '', () => { st.run = !st.run; mark(); }); icon(btn(3, '', () => nudge(1)), 'next', '한 칸 앞으로');
  const speeds = [['slowest', '아주 느리게', 0.1], ['slow', '느리게', slow], ['full', '제 속도', 1]].map(([i, n, v]) => [icon(btn(3, '', () => { st.slow = v; st.run = true; mark(); }), i, n), v]);
  const tb = tools.map(([n, is, flip]) => [btn(4, n, () => { flip(); kept.clear(); st.go(st.scene, st.dir); }), is]);
  let mb = [];
  under.append(rows[3], rows[2]); player.append(bar, under); stage.append(player); root.append(stage, note, rows[0], ...(db.length ? [rows[1]] : []), ...(tb.length ? [rows[4]] : []));
  /* 보는 방법을 바꾸는 두 단추. 고르는 단추와 헷갈리지 않게 밑줄 있는 탭으로 */
  document.head.append(el('style', { textContent: '.views{display:flex;gap:22px;justify-content:center;border-top:1px solid #3a3d37;padding-top:4px;width:min(760px,100%)}.views button,.views button[aria-pressed=true]{background:none;border:0;border-bottom:2px solid transparent;border-radius:0;padding:5px 2px;color:#a5a69e}.views button[aria-pressed=true]{outline:0}.views button:focus-visible{outline:2px solid #6fa4f5}.views button:hover{color:#fff}.views button[aria-pressed=true]{color:#fff;border-color:#ffd36a}' }));
  const swap = el('div', { className: 'views' }), near = el('button', { textContent: '가까이 보기' }), far = el('button', { textContent: '게임 크기로 보기' }); swap.setAttribute('role', 'group'); swap.setAttribute('aria-label', '보는 방법'); swap.append(near, far);
  const game = ids.map(i => document.getElementById(i)), shown = game.map(e => e.style.display); game[0].before(root); game.at(-1).after(swap); near.onclick = () => turn(true); far.onclick = () => turn(false);
  bar.oninput = () => { st.run = false; seek(bar.value / 1000 * scenes[st.scene].long); mark(); };
  const say = text => { const c = cells[seq[0]]; note.replaceChildren(el('b', { textContent: c.cap.textContent }, 'color:#f1f1ee;font-size:16px;margin-right:10px'), text ?? c.d ?? ''); };
  const mark = () => { if (st.ready) say(); sb.forEach((b, i) => press(b, i === st.scene)); db.forEach((b, i) => press(b, i === st.dir)); speeds.forEach(([b, v]) => press(b, st.slow === v)); tb.forEach(([b, is]) => press(b, is())); icon(pause, st.run ? 'pause' : 'play', st.run ? '멈춤' : '재생'); mb.forEach(([b, i]) => press(b, !st.run && st.ready && Math.abs(st.t - st.at[i]) < 0.004)); };

  /* 큰 그림은 도트 하나가 모니터 도트의 정수배. 작은 그림은 옆에, 옆이 좁으면 아래에 두고, 자리가 모자라면 줄여 그림. 단추 줄까지 한 화면에 들어오는 가장 큰 배율을 고름 */
  const GAP = 12, CAP = 21, SMALL = 96;
  const fit = () => {
    if (!st.on) return; const r = real(), hidden = k => cells[k].f.style.display === 'none'; if (hidden(seq[0])) { const k = seq.find(k => !hidden(k)); if (k !== undefined) trade(k); }
    const [big, ...rest] = seq.filter(k => !hidden(k)), m = rest.length, W = Math.max(280, root.clientWidth), box = e => e.getBoundingClientRect(), tail = box(swap).bottom - box(stage).bottom + box(stage).top + scrollY + 12, w1 = bw / r, h1 = bh / r;
    const whole = z => z * r >= 1 ? Math.floor(z * r) / r : z; /* 화면 크기로 본 배율 */
    const plan = Z => { const bigW = w1 * Z, bigH = h1 * Z, top = Math.max(1, Z / 2); let one = null; if (!m) return bigW <= W && { bigW, bigH, z: 0, c: 0 };
      for (let c = 1; c <= Math.min(m, 3); c++) { const q = Math.ceil(m / c), z = Math.min(top, ((bigH - (q - 1) * 8) / q - CAP) / h1, ((W - bigW - GAP) / c - 8) / w1); if (z * w1 >= SMALL && (!one || z > one.z)) one = { bigW, bigH, z, c, side: true }; } if (one) return one;
      const z = Math.min(top, 1, ((Math.min(W, Math.max(bigW, 360)) + 8) / m - 8) / w1); return bigW <= W && { bigW, bigH, z, c: m }; };
    let p; for (let turn = 0; turn < 2; turn++) { /* 재생 줄의 높이는 큰 그림의 너비를 따라 바뀌므로 두 번 */
      const deck = 6 + (player.offsetHeight || 66), best = H => { let Z = Math.max(1, Math.floor(Math.min(W / w1, H / h1))); for (; Z > 1; Z--) { p = plan(Z); if (p && (p.side || !m || p.bigH + p.z * h1 + CAP + GAP <= H)) break; } return Z; }; let Z = best(innerHeight - tail - deck); if (Z === 1) Z = Math.min(2, best(innerHeight - box(stage).top - scrollY - deck)); /* 1배는 너무 작으므로, 재생 줄까지만 들어오면 2배로 하고 그 아래는 내려서 봄 */ if (Z === 2) p = plan(2); if (Z === 1) p = plan(1) || { bigW: w1, bigH: h1, z: 0.5, c: Math.min(m, 2) }; st.zoom = Z; player.style.width = Math.min(W, Math.max(p.bigW, 360)) + 'px'; }
    const { bigW, bigH, side, c } = p, z = side ? Math.min(p.z, whole(p.z) || p.z) : p.z, deck = player.offsetHeight ? player.offsetHeight + 6 : 0, low = bigH + deck, tw = w1 * z, th = h1 * z, wide = Math.max(bigW, deck ? player.offsetWidth : 0), left0 = side ? wide + GAP : 0;
    const set = (k, x, y, w, h, main) => { const { f, cap, cv } = cells[k]; Object.assign(f.style, { left: x + 'px', top: y + 'px', width: w + 'px', cursor: main ? '' : 'pointer' }); cap.style.display = main ? 'none' : ''; cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.style.outline = main ? '' : '1px solid #4b4f47'; f.title = main ? '' : '누르면 크게'; if (main) { f.removeAttribute('role'); f.removeAttribute('tabindex'); } else { f.setAttribute('role', 'button'); f.tabIndex = 0; } };
    set(big, (wide - bigW) / 2, 0, bigW, bigH, true); player.style.top = bigH + 6 + 'px'; rest.forEach((k, i) => set(k, left0 + i % c * (tw + 8), (side ? 0 : low + GAP) + Math.floor(i / c) * (th + CAP + 8), tw, th)); const lines = m ? Math.ceil(m / c) * (th + CAP + 8) - 8 : 0;
    stage.style.width = (side ? left0 + c * (tw + 8) - 8 : Math.max(wide, c * (tw + 8) - 8)) + 'px'; stage.style.height = (side ? Math.max(low, lines) : low + (m ? GAP + lines : 0)) + 'px'; paint(); };

  /* ---------- 담기 ---------- */
  /* 여러 장을 한 번에 되읽음. 장마다 읽으면 느림 */
  const read = list => { const c = el('canvas', { width: bw, height: bh * list.length }), x = c.getContext('2d', { willReadFrequently: true }), g = el('canvas', { width: bw, height: bh * list.length }), gx = g.getContext('2d'); list.forEach((f, i) => gx.drawImage(f.c, f.x, f.y, bw, bh, 0, i * bh, bw, bh)); x.drawImage(g, 0, 0);
    return list.map((f, i) => { const d = x.getImageData(0, i * bh, bw, bh); if (cut) for (let k = 0; k < d.data.length; k += 4) if (d.data[k] === cut[0] && d.data[k + 1] === cut[1] && d.data[k + 2] === cut[2]) d.data[k + 3] = 0; return d; }); };
  const cell = (c, x, y) => ({ c, x, y, get data() { return read([this])[0].data; } });
  function* film(sc, dir, skip, long) {
    const out = [], n = Math.round(long * FPS) + 1, m = Math.ceil(n / skip), wide = Math.min(m, Math.floor(4096 / bw));
    for (let k = 0; k < kinds.length; k++) {
      L.pick(k); sc.start(dir); const list = [], c = el('canvas', { width: wide * bw, height: Math.ceil(m / wide) * bh }), g = c.getContext('2d'); out.push(list);
      for (let i = 0; i < n; i++) { sc.step(i / FPS, dir); move(1 / FPS); if (i % skip === 0) { const q = i / skip, x = q % wide * bw, y = Math.floor(q / wide) * bh; wx.clearRect(0, 0, size[0], size[1]); shoot(wx); g.drawImage(work, bx, by, bw, bh, x, y, bw, bh); list.push(cell(c, x, y)); } yield (k + i / n) / kinds.length; }
    }
    return { fr: out, fps: FPS / skip };
  }
  const apart = (a, b) => { const p = new Uint32Array(a.data.buffer), q = new Uint32Array(b.data.buffer); let n = 0; for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) n += (p[i] >>> 24 > 128) !== (q[i] >>> 24 > 128) ? 3 : 1; return n; }; /* 윤곽이 다른 것을 더 크게 침 */
  function best({ fr, fps }, a, b) { const jump = Math.max(1, fps / 60), is = []; for (let i = Math.ceil(a * fps / jump) * jump; i <= Math.round(b * fps) && i < fr[0].length; i += jump) is.push(i); if (!is.length) return a; const all = fr.map(l => read(is.map(i => l[i]))); let at = a, most = -1; is.forEach((i, z) => { let low = 1e9, sum = 0; for (let j = 0; j < all.length; j++) for (let k = j + 1; k < all.length; k++) { const v = apart(all[j][z], all[k][z]); low = Math.min(low, v); sum += v; } low += sum * 0.05; if (low > most) { most = low; at = i / fps; } }); return at; }
  /* 움직임이 있는지: 첫 장과 다른 점을 그래픽 장치 안에서 한 장에 모아 한 번만 되읽음. 앞부분만으로 알면 뒤는 보지 않음 */
  const moves = (fr, skip = 1) => { const [now, gap, sum] = [0, 1, 2].map(() => el('canvas', { width: bw, height: bh }).getContext('2d')); sum.globalCompositeOperation = 'lighten';
    const on = (x, f) => { x.globalCompositeOperation = 'source-over'; x.fillStyle = bg; x.fillRect(0, 0, bw, bh); x.drawImage(f.c, f.x, f.y, bw, bh, 0, 0, bw, bh); };
    for (const l of fr) for (let i = skip; i < l.length; i += skip) { on(gap, l[0]); on(now, l[i]); gap.globalCompositeOperation = 'difference'; gap.drawImage(now.canvas, 0, 0); sum.drawImage(gap.canvas, 0, 0); }
    const d = sum.getImageData(0, 0, bw, bh).data; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 9) return true; return false; };
  const known = new Map(), judge = (got, all, full) => { const key = st.scene + '/' + st.dir; if (full && known.get(key) === false && !kept.get(key)?.sure) { known.set(key, !moves(got.fr, QUICK)); got.sure = true; } /* 처음 담을 때는 앞 장면의 빛이 서서히 바뀌는 중일 수 있어, 다시 담은 것으로 한 번 더 봄 */ else if (!known.has(key)) { if (moves(got.fr)) known.set(key, false); else if (all) known.set(key, true); else return; } st.still = known.get(key); player.style.visibility = ''; player.style.display = st.still ? 'none' : 'flex'; fit(); };
  /* 단추를 누를 때 찾음 */
  const moment = j => { if (st.at[j] == null) { const [, a, b] = scenes[st.scene].moments[j]; st.at[j] = best(st.now, a, b); } return st.at[j]; };
  st.go = (i, d = st.dir) => {
    const id = ++job, sc = scenes[i], key = i + '/' + d; st.scene = i; st.dir = d; st.t = 0; st.ready = st.all = st.full = false; st.run = true; st.at = []; st.want = null; fit();
    rows[2].replaceChildren(); const halt = j => { if (!st.all) { st.want = j; return; } /* 다 담은 뒤에 찾아감 */ st.run = false; seek(moment(j)); mark(); }; mb = (sc.moments || []).map(([n], j) => [btn(2, n, () => halt(j)), j]); mark();
    const open = (got, full, all = true) => { judge(got, all, full); st.now = got; st.frames = got.fr; st.ready = true; st.all = all; st.full = full; st.end = all ? sc.long : (got.fr[0].length - 1) / got.fps; mark(); paint(); if (all && st.want !== null) { halt(st.want); st.want = null; } };
    say('장면을 준비하는 중'); if (kept.has(key)) return open(kept.get(key), true);
    const run = (long, skip, slice, done) => { const f = film(sc, dirs[d][1], skip, long), go = () => { if (id !== job || !st.on) return; const t0 = performance.now(); let r; do r = f.next(); while (!r.done && performance.now() - t0 < slice); if (r.done) return done(r.value); if (!st.ready) say(`장면을 준비하는 중 ${Math.round(r.value * 100)}%`); soon(go); /* requestAnimationFrame 에 묶으면 창이 가려졌을 때 끝나지 않음 */ }; go(); };
    const rest = slice => run(sc.long, QUICK, slice, quick => { open(quick, false); soon(() => run(sc.long, 1, 10, all => { kept.set(key, all); if (kept.size > KEEP) kept.delete(kept.keys().next().value); open(all, true); })); });
    if (sc.long > head * 1.4) run(head, QUICK, 40, part => { open(part, false, false); soon(() => rest(12)); }); else rest(40);
  };

  /* ---------- 틀기 ---------- */
  function paint() {
    if (!st.ready) return; const i = Math.min(st.frames[0].length - 1, Math.round(st.t * st.now.fps));
    cells.forEach(({ cv, g }, k) => { const f = st.frames[k][i]; g.imageSmoothingEnabled = cv.width < bw; g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(f.c, f.x, f.y, bw, bh, 0, 0, cv.width, cv.height); });
    bar.value = st.t / scenes[st.scene].long * 1000;
  }
  const seek = st.seek = t => { const m = scenes[st.scene].long; st.t = Math.max(0, Math.min(m, t)); paint(); }, nudge = n => { st.run = false; seek(Math.round(st.t * 60 + n) / 60); mark(); };
  let last = 0; const loop = now => { const d = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (st.on && st.ready && st.run) { st.t += d * st.slow; if (!st.all) st.t = Math.min(st.t, st.end); /* 뒤가 담길 때까지 기다림 */ else if (st.t > scenes[st.scene].long) st.t = 0; paint(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  /* 가까이 보기와 게임 화면을 바꿈. 가까이 볼 때 게임은 멈춰 둠 */
  const hold = { hand: L.hand, own: L.own, kind: L.kind };
  const turn = st.turn = on => { if (on === st.on) return; st.on = on; turned(on); press(near, on); press(far, !on); root.style.display = on ? 'flex' : 'none'; game.forEach((e, i) => { e.style.display = on ? 'none' : shown[i]; });
    if (on) { Object.assign(hold, { hand: L.hand, own: L.own, kind: L.kind }); L.hand = true; L.own = false; st.go(st.scene, st.dir); } else { job++; L.pick(hold.kind); L.go(L.part, true); L.hand = hold.hand; L.own = hold.own; } };
  addEventListener('resize', fit); fit(); after ? after.then(() => turn(true)) : soon(() => turn(true)); return st;
}
