// 피해: 넘어져도 더 받지 않음, 보스에게 총탄은 사격 중에만
import { kit } from './_kit.js';
export default function (G) {
  const { S, check, hitFoe } = G, { boss, foe, run } = kit(G);
  for (const kind of ['shoot', 'charge']) for (const [type, dmg] of [['cut', 1], ['cut', 2], ['bullet', 1]]) { const hit = stun => { const e = foe(kind, 200, { stun }); const h = e.hp; hitFoe(e, dmg, 0, 0, type); return h - e.hp; }; check(`${kind} ${type} ${dmg}: 서 있을 때와 넘어졌을 때 같음`, hit(0) === dmg && hit(1) === dmg, `${hit(0)} / ${hit(1)}`); }
  S.hold = false;
  const hit = (o, type, dmg = 1, ph = 1) => { const e = boss(ph, o), h = e.hp; hitFoe(e, dmg, Math.PI, 0, type); return h - e.hp; };
  for (const [what, got, want] of [
    ['사벨', hit({}, 'cut'), 1], ['정조준', hit({}, 'impact', 3), 3], ['넘어진 보스에게 사벨 2', hit({ stun: 2 }, 'cut', 2), 2], ['넘어진 보스에게 정조준 3', hit({ stun: 2 }, 'impact', 3), 3],
    ['총탄, 겨눌 때', hit({}, 'bullet'), 0], ['총탄, 사격 중', hit({ state: 'shoot' }, 'bullet'), 1], ['총탄, 넘어졌을 때', hit({ stun: 2 }, 'bullet'), 0], ['총탄, 흉폭화', hit({}, 'bullet', 1, 2), 0], ['흉폭화 장면은 무적', hit({ state: 'molt' }, 'cut'), 0],
  ]) check('보스: ' + what, got === want, `${got}, 기대 ${want}`);
}
