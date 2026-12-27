// 여러 상황의 화면을 숫자로: 고치기 앞뒤의 그림이 한 점도 다르지 않은지 견줌
import { kit, F } from './_kit.js';
export default function (G, dark) {
  const { S, note, draw, step } = G, { run, boss } = kit(G); let seed = 1; Math.random = () => { seed = seed * 16807 % 2147483647; return (seed & 0xfffff) / 0x100000; };
  const x = G.cv.getContext('2d'), h = () => { const d = new Uint32Array(x.getImageData(0, 0, G.cv.width, G.cv.height).data.buffer); let a = 5381; for (let i = 0; i < d.length; i++) a = Math.imul(a, 33) ^ d[i]; return (a >>> 0).toString(36); };
  G.S.on = true;
  const shots = (name, set, n = 8, gap = 9) => { seed = 7; S.keys.clear(); S.hold = false; set(); const o = []; for (let i = 0; i < n; i++) { for (let k = 0; k < gap; k++) { S.hp = Math.max(S.hp, 1); step(F); draw(); } o.push(h()); } note(name + ' ' + o.join(' ')); };
  G.STAGES.light = !dark; const t = dark ? '빛끔 ' : '';
  shots(t + '걷기', () => { G.restart(0); S.hold = true; run(0.6); S.keys.add('KeyD'); }); shots(t + '사벨', () => { G.restart(0); S.hold = true; run(0.6); S.weapon = 2; S.lmb = 0.3; }, 8, 4); shots(t + '부스트', () => { G.restart(0); S.hold = true; run(0.6); S.keys.add('KeyD'); G.dash(); S.keys.add('Space'); });
  shots(t + '적', () => { G.restart(3); run(6, () => { S.hp = 100; }); }, 14); shots(t + '다침', () => { G.restart(3); run(3, () => { S.hp = 100; }); S.hp = 25; }, 6);
  shots(t + '적 파괴', () => { G.restart(2); run(5, () => { S.hp = 100; }); for (const e of S.foes) { e.drop = 0; G.hitFoe(e, 999, 0.4, 200, 'cut'); } }, 8);
  shots(t + '보스', () => boss(1), 8); shots(t + '흉폭화', () => boss(2), 8); shots(t + '등장', () => { G.restart(4); run(1.2); }, 8, 14); shots(t + '최후', () => { G.Boss.demo(); const e = S.foes[0]; e.phase = 2; e.state = 'rest'; G.hitFoe(e, 1e4, 0, 0, 'cut'); }, 12, 30);
  shots(t + '쓰러짐', () => { G.restart(1); run(3, () => { S.hp = 100; }); S.inv = 0; G.takeHit(0.5, 999, 0); }, 8);
}
