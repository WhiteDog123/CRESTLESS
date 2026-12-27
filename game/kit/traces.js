/* 땅이 답하는 효과의 재료: 자국, 흙먼지, 흙덩이, 불씨, 금. 언제 낼지는 부르는 쪽이 정함
     const T = Traces({ g, sheet, puffPics, puffSizes, shadows, chips, bins: [[7, 'step'], [11, 'blast']] });
     T.from('step'); T.puff(x, y, 0, vx, vy, 5, 6, 0.5); ... T.step(dt); T.draw(); T.listDust(list);
   종류(이름)마다 난수를 따로 써서, 한 종류를 꺼도 나머지의 그림이 그대로임. 규칙의 Math.random 은 쓰지 않음
   자리는 땅의 (x, y)와 높이 z. 화면에서는 y * squash - z */
import { Dots } from './dots.js';
import { hash, roll } from './math.js';
const { abs, floor, max, min, round } = Math;

export const keep = (list, f) => { let n = 0; for (let i = 0; i < list.length; i++) if (f(list[i])) list[n++] = list[i]; list.length = n; };

/* bins [[씨앗, 이름, 이름...], ...] 한 줄이 한 통. 앞의 통부터 그림
   sheet(n) 빛의 단계 n 의 묶음 그림(atlas.js), light(x, y) → n(0 은 그늘이라 먼지의 그림자가 없음), plain 그림자에 쓰는 단계, tones 단계마다 색에 곱하는 빛
   soft(x, y) 부드러운 땅이면 true, shown(이름) 그릴지, seen(x, y, 여유) 화면에 드는지, faded(먼지) 옅게 그려야 하는지, faint 그때의 진하기
   puffPics [땅][크기][모양][흩어짐], puffSizes 크기마다의 반지름, shadows 그림자 넷, chips 떨어진 흙
   looks { lips, gaps 금의 색, heats 식어 가는 금, soil 흙덩이 [땅][세 색], hot 달아오른 흙, coals [{ glow, cols }] 불씨 } */
const LOOKS = { lips: [['#5a5238', '#a08c5c', '#a08c5c'], ['#6c7068', '#d2cba6', '#d2cba6']], gaps: ['#2b2417', '#33332f'], heats: [[0.12, '#ffffff'], [0.3, '#8fc8ff'], [0.6, '#4a94f0'], [1, '#1d3a80']], soil: [['#4a3e29', '#6a5b3b', '#3a3020'], ['#8d8a72', '#a39d82', '#6b695a']], hot: '#8feaf2',
  coals: [{ glow: 'rgba(40,96,170,.2)', cols: ['#ffffff', '#d8fbff', '#8feaf2', '#4aa8ff', '#2347a0', '#1c2440'] }] };
export function Traces({ g, squash = 0.6, px = Dots(g, squash).px, bins: plan, sheet, light = () => 1, plain: flat = 1, tones = [[0.6, 0.62, 0.7], [1, 1, 1]], soft = () => true, shown = () => true, seen: view = () => true, faded = () => false, faint = 0.35, ease = k => k, now = () => performance.now() / 1000, puffPics, puffSizes, shadows, chips, looks = LOOKS }) {
  const { lips, gaps, heats, soil, hot } = { ...LOOKS, ...looks };
  const OF = {}, bins = plan.map(([seed, ...names]) => { const b = { seed, marks: [], puffs: [], clods: [], embers: [], cracks: [] }; for (const n of names) OF[n] = b; return b; });
  /* 지금 내는 효과가 어느 종류의 것인지. 효과를 내기 전에 부름 */
  let by = plan[0][1], bin = bins[0]; const from = name => { by = name; bin = OF[name]; };
  /* 다른 종류가 내는 도중에 끼어들 때. 끝나면 앞의 종류로 돌아감 */
  const aside = (name, f) => { const was = by; from(name); f(); from(was); };
  const luck = () => roll(bin), rnd = (a, b) => a + luck() * (b - a);
  const lit = light, seen = (o, m) => shown(o.by) && view(o.x, o.y, m), sheets = [], page = n => sheets[n] ||= sheet(n);
  const put = (pic, n, x, y) => { const s = page(n); g.drawImage(s, pic.x, pic.y, pic.w, pic.h, round(x - pic.w / 2), round(y - pic.h / 2), pic.w, pic.h); };
  const EARTH = tones.map(T => soil.map(a => a.map(c => `rgb(${T.map((v, i) => min(255, parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) * v) | 0).join()})`)));

  const MARKS = 5200, PUFFS = 460, CLODS = 260;
  const press = (pic, x, y, life) => { const { marks } = bin; if (marks.length >= MARKS) marks.splice(0, 200); marks.push({ pic, x, y, t: 0, life, by }); };
  const puff = (x, y, z, vx, vy, vz, r, life, drag = 2.6) => { const { puffs } = bin; if (puffs.length >= PUFFS) puffs.shift(); puffs.push({ x, y, z, vx, vy, vz, r, t: 0, life, drag, v: floor(luck() * 3), m: soft(x, y) ? 0 : 1, by }); };
  const clod = (x, y, vx, vy, vz, hot = false, s = 3) => { if (bin.clods.length < CLODS) bin.clods.push({ x, y, z: 2, vx, vy, vz, hot, s, v: floor(luck() * 3), m: soft(x, y) ? 0 : 1, by }); };
  const ember = (x, y, life, kind = 0) => bin.embers.push({ x, y, t: 0, life, s: luck() < 0.35 ? 3 : 2, by, kind }); /* kind: 불씨의 종류(looks.coals 의 몇 번째인지) */

  /* 땅에 간 금 한 토막. hot이 있으면 달아올랐다가 식음(작을수록 오래), t가 0보다 작으면 그만큼 뒤에 나타남 */
  const crack = (x0, y0, x, y, w, life, hot = -1, t = 0) => { const { cracks } = bin; if (cracks.length >= 480) cracks.shift(); cracks.push({ x0, y0, x, y, w: max(1, round(w)), t, life, hot, m: soft(x, y) ? 0 : 1, by }); };

  function drawCracks(cracks) {
    for (const o of cracks) {
      if (o.t < 0 || !seen(o, 30)) continue; g.globalAlpha = Math.ceil((1 - o.t / o.life) ** 0.8 * 10) / 10;
      const n = max(1, round(max(abs(o.x - o.x0), abs(o.y - o.y0) * squash))), q = o.w, lip = lips[o.m][lit(o.x, o.y)], heat = o.hot < 0 ? 9 : o.t / 0.9 + o.hot * 0.35, coal = heats.find(c => heat < c[0]), up = o.hot < 0 ? 0 : 1;
      for (let i = 0; i < n; i++) { const X = round(o.x0 + (o.x - o.x0) * i / n), Y = round((o.y0 + (o.y - o.y0) * i / n) * squash); px(X, Y + q, 1, 1, lip); px(X, Y - up, 1, q + up, gaps[o.m]); if (coal) px(X, Y, 1, max(1, q - 1), coal[1]); }
    } g.globalAlpha = 1;
  }
  function draw(between = () => {}) {
    for (const { marks } of bins) for (const o of marks) if (seen(o, 30)) { g.globalAlpha = Math.ceil((1 - o.t / o.life) ** 0.8 * 10) / 10; put(o.pic, lit(o.x, o.y), o.x, o.y * squash); } g.globalAlpha = 1;
    for (const { cracks } of bins) drawCracks(cracks);
    between(); drawEmbers();
    for (const { puffs } of bins) for (const p of puffs) if (p.t / p.life < 0.7 && seen(p, 60) && lit(p.x, p.y)) put(shadows[p.r < 7 ? 0 : p.r < 11 ? 1 : p.r < 16 ? 2 : 3], flat, p.x + p.z * 0.8, p.y * squash - p.z * 0.32);
  }
  function listDust(list) {
    for (const { puffs } of bins) for (const p of puffs) if (seen(p, 60 + p.z)) { p.thin = (p.thin || 0) + ((faded(p) ? 1 : 0) - (p.thin || 0)) * ease(0.3); list.push([p.y, () => drawPuff(p)]); }
    for (const { clods } of bins) for (const p of clods) if (seen(p, 60)) list.push([p.y, () => drawClod(p)]);
  }
  function drawPuff(p) {
    const u = p.t / p.life, r = p.r * (0.45 + 0.75 * (1 - (1 - u) ** 2.4)); let i = 0; while (i < puffSizes.length - 1 && puffSizes[i + 1] <= r + 1) i++;
    g.globalAlpha = (0.86 - 0.36 * u) * (1 - p.thin * (1 - faint)); put(puffPics[p.m][i][p.v][u < 0.2 ? 0 : u < 0.42 ? 1 : u < 0.7 ? 2 : 3], lit(p.x, p.y), p.x, p.y * squash - p.z); g.globalAlpha = 1;
  }

  function drawClod(p) { g.fillStyle = p.hot ? p.vz > 0 ? '#ffffff' : hot : EARTH[lit(p.x, p.y)][p.m][p.v]; g.fillRect(round(p.x), round(p.y * squash - p.z), p.hot ? 2 : p.s + 1, p.hot ? 2 : p.s); }

  function drawEmbers() {
    const { coals = LOOKS.coals } = looks, list = []; for (const { embers } of bins) for (const o of embers) if (shown(o.by)) list.push(o); if (!list.length) return;
    g.globalCompositeOperation = 'lighter'; for (const o of list) if (o.t / o.life < 0.45) g.fillStyle = coals[o.kind].glow, g.fillRect(round(o.x - 3), round(o.y * squash - 3), 9, 7); g.globalCompositeOperation = 'source-over';
    for (const o of list) { g.fillStyle = coals[o.kind].cols[min(5, floor(o.t / o.life * 6 + (hash(floor(now() * 8), o.x | 0) > 0.75 ? 1 : 0)))]; g.fillRect(round(o.x), round(o.y * squash), o.s, 2); }
  }

  function stir({ marks, puffs, clods, embers, cracks }, dt, alive) {
    keep(marks, alive); keep(cracks, alive); keep(embers, alive);
    keep(puffs, p => { const f = Math.exp(-p.drag * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z = max(0, p.z + p.vz * dt); p.vx *= f; p.vy *= f; p.vz = p.vz * Math.exp(-2.1 * dt) - 3 * dt; return alive(p); });
    keep(clods, p => { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 620 * dt; if (p.z > 0 || p.vz >= 0) return true; if (!p.hot && !p.m) { from(p.by); press(chips[p.v], p.x, p.y, 3); } return false; });
  }
  return {
    from, aside, luck, rnd, press, puff, clod, ember, crack, draw, listDust,
    step(dt) { const alive = o => (o.t += dt) < o.life, was = by; for (const b of bins) stir(b, dt, alive); from(was); },
    wipe() { for (const b of bins) b.marks.length = b.puffs.length = b.embers.length = b.clods.length = b.cracks.length = 0; },
    /* 큰 그림을 미리 올려 둠 */
    warm() { for (let n = 0; n < tones.length; n++) g.drawImage(page(n), 0, 0); },
    counts: () => Object.fromEntries(['marks', 'puffs', 'clods', 'embers'].map(k => [k, bins.reduce((n, b) => n + b[k].length, 0)])),
    load: name => ['marks', 'puffs', 'clods', 'cracks'].map(k => OF[name][k].length),
  };
}
