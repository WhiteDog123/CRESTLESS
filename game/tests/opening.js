// 시작 화면부터 첫 웨이브까지: 순서, 클릭, 조작을 넘기는 때, 되돌려 놓기
import { F, kit } from './_kit.js';
import { log } from '../src/sound/engine.js';
export default function (G) {
  const { S, STEPS, LAYERS, Hero, Story, check } = G, { mouse, key } = kit(G), run = t => { for (let i = 0; i < Math.round(t / F); i++) { if (Story.at) { const was = Story.at; Story.frame(F); if (was === 'land') most = Math.max(most, low()); } else G.step(F); } };
  /* 착지부터는 시작 화면이 한 장도 비치지 않아야 함. 시작 화면의 위쪽 하늘은 남색이고 뜰은 그렇지 않음 */
  let most = 0; const low = () => { const c = G.cv, d = c.getContext('2d').getImageData(c.width * 0.75 | 0, c.height * 0.05 | 0, 8, 8).data; let r = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i + 1]; b += d[i + 2]; } return b > r * 1.15 ? 1 : 0; }
  const render = Hero.render, hero = LAYERS.depth.hero, names = Object.keys(LAYERS.screen).join(), n = id => log.filter(v => v.id === id).length;
  const shot = () => G.cv.getContext('2d').getImageData(0, 0, G.cv.width, G.cv.height * 0.4 | 0).data, apart = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; }; let was;
  const click = b => { mouse(b, true); mouse(b, false); };
  check('어두운 화면에서 시작', Story.at === 'dark' && !S.on); check('처음 무기는 사벨', S.weapon === 2);
  { const wait = t => { for (let i = 0; i < Math.round(t / F); i++) Story.wait(F); };
    wait(0.1); const a = shot(); wait(1.2); check('누르기 전에도 움직임', apart(a, shot()) > 0.05, apart(a, shot())); check('기다리는 동안 게임은 그대로', Story.at === 'dark' && !S.on); }
  { const wait = t => { for (let i = 0; i < Math.round(t / F); i++) Story.wait(F); }, g0 = G.cv.getContext('2d'), k = G.cv.width / 680, near = (x, y, r) => g0.getImageData((x - r) * k, (y - r) * k, 2 * r * k, 2 * r * k).data, pale = d => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 220 && d[i + 2] > 200) n++; return n; };
    S.mx = 80; S.my = 330; Story.show(); check('커서가 보임', pale(near(80, 330, 14)) > 10, pale(near(80, 330, 14))); wait(3.5); check('기다리면 마우스 그림이 떠오름', pale(near(340, G.cv.height / k - 58, 26)) > 100, pale(near(340, G.cv.height / k - 58, 26))); }
  click(0); check('첫 클릭에 로고를 벰', Story.at === 'cut' && S.on);
  run(0.3); const px = () => G.cv.getContext('2d').getImageData(1, G.cv.height * 0.75 | 0, 1, 1).data.join(), night = px();
  G.cv.dispatchEvent(new Event('blur')); check('베는 중에도 멈추고 막이 왼쪽 끝까지 덮음', !S.on && Story.at === 'cut' && px() !== night, night); click(0); check('돌아오면 이어서 벰', S.on && Story.at === 'cut');
  run(1); click(0); check('베는 중의 클릭은 받지 않음', Story.at === 'cut'); while (Story.at === 'cut') { was = shot(); Story.frame(F); } check('로고가 끊김 없이 시작 화면으로', apart(was, shot()) < 0.5, apart(was, shot())); run(3); check('클릭을 기다림', Story.at === 'title');
  const g = G.cv.getContext('2d'), edge = () => g.getImageData(1, G.cv.height >> 1, 1, 1).data.join(), lit = edge();
  G.cv.dispatchEvent(new Event('blur')); check('멈춘 막이 왼쪽 끝까지 덮음', edge() !== lit, lit); check('다른 곳을 누르면 멈춤', !S.on && Story.at === 'title'); click(0); check('돌아온 클릭은 이어 하기만', S.on && Story.at === 'title');
  click(0); check('다시 누르면 발도', Story.at === 'leap'); run(1.7); check('착지로 이어짐', Story.at === 'land', Story.at);
  key('KeyD'); click(0); run(1.4); check('착지 중에는 조작을 받지 않음', S.x === 1020 && S.keys.size === 0 && !S.swing); check('착지 중에는 적이 없음', !S.foes.length);
  run(0.8); check('착지 뒤에 시작 화면이 비치지 않음', !most); check('일어서면 조작을 받음', !Story.at && Hero.render === render && LAYERS.depth.hero === hero); check('아직 첫 적은 없음', S.hold && !S.foes.length);
  key('KeyD'); run(0.3); check('움직일 수 있음', S.x > 1020, S.x); key('KeyD', false);
  run(1.4); G.draw(); check('낮이 된 뒤 첫 적', !S.hold && S.foes.length === 1, S.foes.length); check('끼운 것을 모두 뺌', !STEPS.land && Object.keys(LAYERS.screen).join() === names, Object.keys(LAYERS.screen).join());
  for (const id of ['titleDraw', 'titleLeap', 'titleLand', 'waveStart']) check(id + ' 한 번', n(id) === 1, n(id)); check('단추 소리 한 번', n('button') === 1, n('button')); for (const id of ['bladeOn', 'heavy']) check(id + ' 로고를 벨 때 한 번', n(id) === 1, n(id)); check('무기 바꾸는 소리 없음', !n('toSabre'), n('toSabre'));
  S.weapon = 1; S.hp = 0; S.dead = 1; S.deadT = 2; click(0); check('다시 시작하면 사벨, 시작 화면 없음', !S.dead && S.weapon === 2 && !Story.at);
  /* 치트로 돌아온 첫 화면도 같음 */
  S.on = true; Story.jump('dark'); check('첫 화면으로 돌아옴', Story.at === 'dark'); const a = shot(); run(1.2); check('돌아온 첫 화면도 움직임', apart(a, shot()) > 0.05, apart(a, shot())); click(0); check('돌아온 첫 화면도 누르면 벰', Story.at === 'cut'); Story.quit();
}
