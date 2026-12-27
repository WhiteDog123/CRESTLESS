// 조립이 되는지 확인하는 검사용 화면(tests/parts.js). 목록에는 넣지 않습니다.
import { rollerPose } from '../src/art/roller.js';
const heavy = { hp: 9, radius: 18, stun: 1.2, speed: 60, cooldown: 1, damage: 5, windup: 0.5, recover: 0.5 };
export default {
  data: { foes: { heavy, boss: { hp: 60 } }, player: { speed: 300 }, waves: { list: [{ max: 3, gap: 0.2, spawn: { shoot: 1, heavy: 3 }, attack: { shoot: 1, heavy: 1 } }, { boss: true }] } },
  off: { steps: ['wear'] },
  hide: { screen: ['cursor'], depth: ['grass'] },
  async setup(G) {
    G.FOES.heavy = G.basicFoe({ pose: rollerPose, think(e, dt, o) { o.mx = o.dx / o.d * o.F.speed; o.my = o.dy / o.d * o.F.speed; }, cutAt: 26, top: '#F0997B', arc: '#ffb27a', hot: G.FOES.charge.hot, plate: G.FOES.charge.plate });
    G.LAYERS.screen.hud = () => { G.hudDrawn = true; };
  },
  start(G) { G.started = true; },
  frame(G) { G.frames = (G.frames || 0) + 1; },
};
