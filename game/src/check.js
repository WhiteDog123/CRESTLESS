import { DATA } from './core/config.js';

(() => {
  const bad = [], say = (f, t) => bad.push(`${f}: ${t}`), isO = v => v && typeof v === 'object' && !Array.isArray(v);
  const look = (f, at, o, rule) => {
    if (!isO(o)) return say(f, `${at} 부분이 { } 모양이 아닙니다.`);
    for (const k in o) if (!(k in rule)) say(f, `${at}의 '${k}'는 없는 이름입니다. 쓸 수 있는 이름: ${Object.keys(rule).join(', ')}`);
    for (const k in rule) { const r = rule[k], v = o[k]; if (!r) continue; if (typeof v !== 'number' || !Number.isFinite(v)) say(f, `${at}의 '${k}'에 숫자가 필요합니다.`); else if (v < r[0] || v > r[1]) say(f, `${at}의 '${k}'는 ${r[0]}에서 ${r[1]} 사이여야 합니다. 지금은 ${v}입니다.`); else if (r[2] && !Number.isInteger(v)) say(f, `${at}의 '${k}'는 정수여야 합니다.`); }
  };
  const read = (k, f) => DATA[k] ? isO(DATA[k]) || (say(f, '전체가 { } 모양이 아닙니다.'), false) : (say(f, '파일을 읽지 못했습니다. 쉼표나 괄호가 빠졌는지 확인하세요.'), false);
  const some = (f, name, v, rule) => Array.isArray(v) ? v.forEach((o, i) => look(f, `${name} ${i + 1}번째`, o, rule)) : say(f, `'${name}'에 [ ] 목록이 필요합니다.`);
  const HP = [1, 999], T = [0, 20], V = [0, 2000], R = [5, 60], N = [0, 200, 1];
  if (read('foes', 'foes.js')) {
    { const q = DATA.foes.boss, at = 'boss', C = [1, 20, 1], G = [0.05, 20]; look('foes.js', at, q, { hp: HP, radius: R, half: [0, 0.99], damage: HP, shotDamage: HP, stun: T, rest: T, one: null, shoot: null, two: null });
      if (isO(q)) { look('foes.js', at + '의 one', q.one, { rushes: C, first: G, again: G, speed: [10, 2000], length: [10, 3000] }); look('foes.js', at + '의 shoot', q.shoot, { time: G, gap: G, speed: [10, 2000], fanGap: G, fan: [0, 40, 1], spread: [0, 360], fanSpeed: [10, 2000] }); look('foes.js', at + '의 two', q.two, { heal: [0, 100], rushes: [2, 20, 1], first: G, last: G, speed: [10, 2000], length: [10, 3000], shots: [0, 40, 1], shotSpeed: [10, 2000], still: G, heat: T }); } }
    look('foes.js', 'shoot', DATA.foes.shoot, { hp: HP, radius: R, space: [0, 300], speed: V, near: V, far: V, windup: [0.05, 20], recover: T, cooldown: T, shotSpeed: [10, 2000], damage: HP, stun: T, death: null });
    look('foes.js', 'charge', DATA.foes.charge, { hp: HP, radius: R, space: [0, 300], speed: V, range: V, windup: [0.05, 20], rushSpeed: [10, 2000], rushTime: [0.05, 5], recover: T, cooldown: T, damage: HP, stun: T, death: null });
    for (const k in DATA.foes) { const d = isO(DATA.foes[k]) && DATA.foes[k].death; if (d === undefined || d === false) continue; if (!isO(d)) { say('foes.js', `${k}의 'death'가 { } 모양이 아닙니다.`); continue; } look('foes.js', `${k}의 death`, d, { cut: null, bullet: null, impact: null }); for (const t in d) if (!['split', 'shatter', 'overload'].includes(d[t])) say('foes.js', `${k}의 death에서 '${t}'에는 'split', 'shatter', 'overload' 중 하나가 필요합니다.`); }
  }
  if (read('player', 'player.js')) look('player.js', '전체', DATA.player, Object.fromEntries('speed dashDist dashTime dashCool boost boostMax turn ramReady magazine reload fireGap rifleDamage aimedDamage hip shrink grow mouse aimMove swing spin slashDamage spinDamage parry parryLate parryAgain reflectDamage reflectSpeed ram lean leanAim lead camK'.split(' ').map(k => [k, [0, 5000]])));
  if (read('waves', 'waves.js')) {
    const w = DATA.waves; look('waves.js', '전체', w, { heal: [0, 100], rest: T, list: null });
    if (!Array.isArray(w.list) || !w.list.length) say('waves.js', "'list'에 웨이브가 하나 이상 필요합니다.");
    else w.list.forEach((q, i) => { const at = `${i + 1}번째 웨이브`; if (isO(q) && 'boss' in q) { look('waves.js', at, q, { boss: null }); if (q.boss !== true) say('waves.js', `${at}의 'boss'에는 true가 필요합니다.`); return; } look('waves.js', at, q, { max: [1, 30, 1], gap: T, spawn: null, attack: null }); if (isO(q)) { const kinds = isO(DATA.foes) ? Object.keys(DATA.foes).filter(k => k !== 'boss') : []; for (const [f, o] of [['attack', q.attack], ['spawn', q.spawn]]) if (isO(o)) for (const k in o) if (!kinds.includes(k)) say('waves.js', `${at}의 ${f}에 '${k}'라는 적은 없습니다. 쓸 수 있는 이름: ${kinds.join(', ')}`); else if (!(o[k] >= 0 && o[k] <= 999 && o[k] % 1 === 0)) say('waves.js', `${at}의 ${f}에서 '${k}'에는 0 이상의 정수가 필요합니다.`); if (isO(q.spawn) && isO(q.attack)) for (const k in q.spawn) if (q.spawn[k] > 0 && !q.attack[k]) say('waves.js', `${at}에 '${k}'가 나오는데 공격권이 0이라 공격하지 못합니다.`); if (isO(q.spawn)) { const n = Object.entries(q.spawn); for (const [k, v] of n) if (!Number.isInteger(v) || v < 0 || v > 200) say('waves.js', `${at}의 '${k}' 수는 0에서 200 사이 정수여야 합니다.`); if (!n.some(e => e[1] > 0)) say('waves.js', `${at}에 적이 하나도 없습니다.`); } } });
  }
  if (read('map', 'map.js')) {
    const m = DATA.map, f = 'map.js'; look(f, '전체', m, { size: null, walls: null, columns: null, logs: null, giants: null, pebbles: N, grass: [0, 20000, 1] }); look(f, 'size', m.size, { x: [900, 4000, 1], y: [900, 4000, 1] });
    const s = isO(m.size) ? m.size : {}, at = { x: [0, s.x || 4000], y: [0, s.y || 4000] }, A = [-50, 50], L = [0, 9999];
    some(f, 'walls', m.walls, { ...at, angle: A, length: [2, 14, 1], look: L }); some(f, 'columns', m.columns, { ...at, height: [1, 7, 1], look: L }); some(f, 'logs', m.logs, { ...at, angle: A, look: L }); some(f, 'giants', m.giants, { ...at, angle: A });
  }
  if (read('look', 'look.js')) {
    const f = 'look.js', q = DATA.look, P = [0, 20], C = [0, 200], L = [0.1, 60]; look(f, '전체', q, { stages: null, sky: null, boost: null, step: null, skid: null, blast: null, saber: null, shot: null, parry: null, hit: null, late: null, foe: null, lane: null, weight: null, chase: null, wing: null, strike: null, hud: null, depth: null, life: null, arrive: null, dash: null, heat: null, glare: null, impact: null, rifle: null, remains: null, crumble: null, wind: null, ram: null });
    if (!isO(q.stages)) say(f, "'stages' 부분이 { } 모양이 아닙니다."); else for (const k of ['light', 'boost', 'step', 'skid', 'blast', 'saber', 'shot', 'parry', 'hit', 'late', 'sharp', 'foe', 'lane', 'weight', 'chase', 'smooth', 'wing', 'strike', 'hud', 'depth', 'life', 'arrive', 'dash', 'heat', 'glare', 'impact', 'rifle', 'remains', 'crumble', 'wind', 'ram']) if (typeof q.stages[k] !== 'boolean') say(f, `stages의 '${k}'에는 true나 false가 필요합니다.`);
    look(f, 'sky', q.sky, { sun: null, shade: null, dir: null, long: null, cover: null, edge: null, turn: null, wind: null });
    if (isO(q.sky)) for (const [k, n] of Object.entries({ sun: 3, shade: 3, dir: 3, long: 2, cover: 2, edge: 2, turn: 2, wind: 2 })) { const v = q.sky[k]; if (!Array.isArray(v) || v.length !== n || !v.every(Number.isFinite)) say(f, `sky의 '${k}'에 숫자 ${n}개의 [ ] 목록이 필요합니다.`); }
    look(f, 'boost', q.boost, { dust: P, size: P, high: P, dig: P, dirt: P, spark: P, wave: P, life: L });
    look(f, 'step', q.step, { ring: C, spread: V, size: [0, 60], last: L, dirt: C, hard: C, bend: [0, 3.2], print: L, crack: L });
    look(f, 'skid', q.skid, { dirt: C, dust: C, size: P, life: L });
    look(f, 'blast', q.blast, { ring: [10, 400], needle: [0, 400], dust: C, dirt: C, dig: C, life: L, hold: [0, 1] });
    look(f, 'saber', q.saber, { clip: [0, 20, 1], hold: L, grow: L, crack: L });
    look(f, 'shot', q.shot, { dust: [0, 1], dirt: [0, 1], crack: L });
    look(f, 'parry', q.parry, { back: [0.05, 5], dust: C, dirt: C, crack: L });
    look(f, 'late', q.late, { back: [0.03, 0.099] });
    look(f, 'foe', q.foe, { lift: [0, 1], hot: [0, 1], rise: [0.01, 5], foot: [0, 1] });
    look(f, 'lane', q.lane, { open: [0.01, 5], shut: [0.01, 5], near: [2, 20], fan: [21, 400], bossNear: [2, 100], bossFan: [101, 400], cool: [0, 1], dig: [0, 60], life: L });
    look(f, 'arrive', q.arrive, { squat: [0, 34], spread: [0, 40], bow: [0, 40], dig: P, vent: [0, 0.2], gap: [0, 0.06], life: L, fade: [0.1, 60], soil: [0, 60], dirt: C, dust: C, sway: [0, 3] });
    look(f, 'weight', q.weight, { press: P, sink: P, rear: [0, 45], nose: [0, 45], life: L, dent: L, clear: [0.1, 5], dirt: [1, 200, 1], dust: [1, 200, 1], sway: [0, 3] });
    look(f, 'chase', q.chase, { loose: [1, 60], firm: [1, 60], over: [0.2, 2], loosen: [0.01, 5], tighten: [0.01, 5], ahead: [0, 200], look: [0.02, 5], home: [0.02, 5] });
    look(f, 'wing', q.wing, { open: [0.02, 2], close: [0.02, 2], gap: [0, 2], follow: null, flick: [0, 1.5] });
    if (isO(q.wing) && !(Array.isArray(q.wing.follow) && q.wing.follow.length === 3 && q.wing.follow.every(v => v >= 5 && v <= 100))) say(f, "wing의 'follow'에 5부터 100까지의 숫자 3개의 [ ] 목록이 필요합니다.");
    look(f, 'strike', q.strike, { arm: [0, 0.6], blade: [0, 0.8], keep: [0, 0.5], ease: [0.05, 0.42], dirt: C, life: L });
    look(f, 'dash', q.dash, { shots: null, hold: [0, 0.6], gone: [0.01, 0.6], rest: [0.06, 1], leave: [0, 4], land: [0, 4], grass: P, life: L });
    if (isO(q.dash)) { const v = q.dash.shots; if (!Array.isArray(v) || v.length !== 3 || v[0] !== 0 || !(v[1] > 0 && v[2] > v[1] && v[2] < 1)) say(f, "dash의 'shots'에 숫자 3개의 [ ] 목록이 필요합니다. 첫째는 0이고, 뒤로 갈수록 크고, 1보다 작습니다."); }
    look(f, 'rifle', q.rifle, { gun: [0, 2], hit: [0, 2], pop: [0.1, 2], speed: [500, 20000], soon: [0, 0.2], late: [0, 0.3], kick: [0, 2], pock: L });
    look(f, 'impact', q.impact, { fan: [0, 3], body: [0, 1.5], sag: [0, 0.2], leak: [0, 5], most: [0, 30, 1], life: L });
    look(f, 'ram', q.ram, { wait: [0, 0.3], rise: [0, 2], dirt: C, life: [1.3, 60] });
    look(f, 'life', q.life, { breath: [0.5, 20], deep: [0, 2], shift: [0.8, 60], fuss: null, settle: null, steam: null, edge: [0, 1], seam: [0, 1], worn: [0, 1], slide: [0, 2], gleam: null });
    if (isO(q.life)) for (const [k, a, b, c, d] of [['fuss', 0.6, 600, 6.8, 600], ['settle', 0, 2, 0, 2], ['steam', 0, 3, 0, 3], ['gleam', 0, 600, 0.75, 600]]) { const v = q.life[k]; if (!Array.isArray(v) || v.length !== 2 || !(v[0] >= a && v[0] <= b && v[1] >= c && v[1] <= d)) say(f, `life의 '${k}'에 숫자 2개의 [ ] 목록이 필요합니다. 첫째는 ${a}부터 ${b}, 둘째는 ${c}부터 ${d} 사이입니다.`); }
    look(f, 'hud', q.hud, { stay: [0.2, 10], hold: [0, 5], drain: [1, 2000], refill: [1, 2000], ring: [6, 40, 1], rest: [0, 60], lock: [0, 30], turn: [0.01, 2], name: [0, 10] });
    look(f, 'depth', q.depth, { calm: null, flat: [0, 1], fog: [0, 1], gloom: [0, 1], rise: [0, 150], king: null, near: null });
    if (isO(q.depth)) for (const [k, n] of Object.entries({ calm: 2, king: 3, near: 3 })) { const v = q.depth[k]; if (!Array.isArray(v) || v.length !== n || !v.every(Number.isFinite)) say(f, `depth의 '${k}'에 숫자 ${n}개의 [ ] 목록이 필요합니다.`); }
    look(f, 'heat', q.heat, { far: null, power: null, parry: null, parryFar: [40, 1000], parryPower: [0, 3], push: [0, 40], band: null, stone: null, bend: [0, 30], cool: L });
    if (isO(q.heat)) { for (const [k, n, a, b] of [['far', 3, 40, 1000], ['power', 3, 0, 3], ['band', 2, 6, 40], ['stone', 2, 0, 1]]) { const v = q.heat[k]; if (!Array.isArray(v) || v.length !== n || !v.every(o => o >= a && o <= b)) say(f, `heat의 '${k}'에 ${a}부터 ${b}까지의 숫자 ${n}개의 [ ] 목록이 필요합니다.`); } if (typeof q.heat.parry !== 'boolean') say(f, "heat의 'parry'에 true나 false가 필요합니다."); }
    look(f, 'glare', q.glare, { far: null, halo: null, glow: null, shade: null, last: null, dark: [0, 1] });
    if (isO(q.glare)) for (const [k, a, b] of [['far', 40, 2000], ['halo', 10, 800], ['glow', 0, 1], ['shade', 0, 1], ['last', 0.05, 5]]) { const v = q.glare[k]; if (!Array.isArray(v) || v.length !== 3 || !v.every(o => o >= a && o <= b)) say(f, `glare의 '${k}'에 ${a}부터 ${b}까지의 숫자 3개의 [ ] 목록이 필요합니다.`); }
    look(f, 'remains', q.remains, { hulls: [0, 5, 1], deep: [0, 0.9], most: [1, 40, 1], sink: [0.1, 10], burn: [0.05, 1], hold: [0, 60], life: [1, 300] });
    look(f, 'crumble', q.crumble, { slope: [0.2, 10], speed: [0, 600], up: [0, 600], crumbs: [0, 12, 1], dust: [0, 40, 1] });
    look(f, 'wind', q.wind, { power: null, speed: null, wide: null, every: null, more: null, first: null, again: null, dark: null, lean: [0, 20], wake: [0, 10], open: [0, 1] });
    if (isO(q.wind)) for (const [k, n] of Object.entries({ power: 2, speed: 2, wide: 2, every: 2, more: 2, first: 3, again: 3, dark: 3 })) { const v = q.wind[k]; if (!Array.isArray(v) || v.length !== n || !v.every(Number.isFinite)) say(f, `wind의 '${k}'에는 숫자 ${n}개가 [ ] 안에 필요합니다.`); }
    look(f, 'hit', q.hit, { edge: [0.05, 5], life: L });
  }
  if (read('teach', 'teach.js')) {
    const q = DATA.teach, f = 'teach.js'; look(f, '전체', q, { lag: null, wait: [0.9, 10], side: [40, 200], walk: [1, 400], parry: null, dummy: null });
    look(f, 'lag', q.lag, { move: T, dash: T, slash: T, rifle: T }); look(f, 'parry', q.parry, { near: [60, 300], stop: [36, 100], slow: [0.02, 1], go: [0.1, 1], dim: [0, 1] });
    look(f, 'dummy', q.dummy, { at: null, radius: [8, 60], rise: [0.1, 3], sink: [0.2, 3], spin: [0, 3], stop: [0, 0.5], rest: [0, 5], lost: [0.1, 10], ball: null }); if (isO(q.dummy)) { const N = [60, 500]; look(f, 'dummy의 at', q.dummy.at, { slash: N, parry: N, rifle: N }); look(f, 'dummy의 ball', q.dummy.ball, { first: T, again: T, wind: [0.05, 2], from: [80, 300], speed: [50, 900], reach: null, counter: [0, 2] }); }
  }
  window.dataErrors = bad;
  if (!bad.length) return;
  const box = document.getElementById('bad'); box.hidden = false; box.textContent = '데이터 파일에 고칠 곳이 있습니다.\n' + bad.slice(0, 12).join('\n') + (bad.length > 12 ? `\n그 밖에 ${bad.length - 12}개` : '');
  throw new Error('data: ' + bad[0]);
})();
