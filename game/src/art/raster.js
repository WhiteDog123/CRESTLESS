/* 이 게임의 재료로 묶은 그림판(kit/raster.js)
   Raster    바탕
   Buffer3   빛이 한 방향으로 고정된 그림(빛의 단계를 껐을 때와 모습 화면)
   LitBuffer 캐릭터의 그림판. 빛이 켜지면 면마다 빛을 받음
   낮은 곳에서 올려다본 그림은 story/lens.js 가 Raster 에 다른 눈(eye)을 끼워 만듦 */
import { Rasterizer } from '../../kit/raster.js';
import { INKC, KY, KZ, LX, LY, LZ, RGB } from './sprite.js';
const GLOW = 'FHCPLQGEITXJ', HOT = 'YUie';
/* 스스로 빛나서 그늘에서도 어두워지지 않는 색 */
export const glows = m => GLOW.includes(m) || HOT.includes(m);
export const PINKC = [212, 95, 146], STEELC = [58, 124, 226]; /* 사벨의 테두리(옛 색, 새 색) */
export const { Raster, Flat: Buffer3, castInto, tone } = Rasterizer({ colors: RGB, ink: INKC, glow: GLOW, lined: 'PLC', rims: [['P', PINKC], ['L', STEELC]], lift: { H: 6, Q: -5, T: -5 }, thin: 'EI', seam: { W: 0.8 }, squash: KY, rise: KZ, sun: [LX, LY, LZ] });
/* 캐릭터의 그림판. 빛이 켜지면(shine.on) 면마다 빛을 받고, 꺼지면 Buffer3 그대로.
   clear(누구): 그리는 이의 자리. 비우면 주인공. 빛은 바깥(view/)에서 꽂으므로 art/ 만 따로 열려도 됨
   lift: 그늘에서도 제 색을 지키는 정도. 비우면 바깥이 정함
   always: 땅의 빛은 끄고 캐릭터만 늘 해를 받음(시안의 디버그 룸)
   coat(그림판, 그림, 모델, 자리, 방향): 주인공을 다 칠한 뒤 덧칠함(art/life.js 의 장갑의 결) */
export const shine = { on: false, long: [0, 0], finish: null, lift: null, coat: null, always: false };
export function LitBuffer(w, h) {
  const flat = Buffer3(w, h); let R = null, lit = false, who, put = null;
  return {
    get box() { return lit ? R.drawn : [0, 0, w, h]; }, /* 방금 그린 것이 들어 있는 네모 */
    get raster() { return lit ? R : flat.raster; }, /* 방금 그린 점마다의 면과 깊이(art/wounds.js) */
    clear(o) { who = o; lit = shine.on; if (lit) (R = R || Raster(w, h)).clear(); else flat.clear(); },
    add(model, x, y, yaw = 0) { put = [model, x, y, yaw]; if (lit) R.add(model, x, y, yaw, shine.long); else flat.add(model, x, y, yaw); },
    finish(hurt) { if (!lit) return flat.finish(hurt); const out = shine.finish(R, hurt, who); if (shine.coat && who === undefined && !hurt) shine.coat(R, out[0], ...put); return out; },
  };
}
