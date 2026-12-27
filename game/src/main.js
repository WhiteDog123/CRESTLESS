import { battle } from './battle.js';
import './core/panel.js';
import { DATA } from './core/config.js';
import { S } from './core/state.js';
import { restart } from './play/waves.js';
import { STEPS } from './core/registry.js';
import { draw } from './view/draw.js';
import { watchScreen } from './view/screen.js';
import { page } from './page.js';
import * as Sound from './sound/index.js';
import { play } from './loop.js';
import { Story } from './story/index.js';
import './input.js';

const scene = DATA.scene;
/* 프로토타입, 시험, 검사가 쓰는 손잡이 */
const G = window.GAME.dev = battle({ scene });

if (scene.setup) await scene.setup(G);               /* 부품을 바꿔 끼울 때 */
if (scene.teach) await import('./teach/dummy.js');    /* 소리가 듣는 적의 목록에 들도록 먼저 */
Sound.start(G);
if (scene.wave) S.from = scene.wave - 1;
if (scene.wave || scene.start) restart();
if (scene.start) scene.start(G);
if (scene.frame) STEPS.scene = dt => scene.frame(G, dt);

const test = new URLSearchParams(location.search).get('test');
draw();
if (scene.opening) G.Story = Story;
page(G);
if (scene.teach) { G.Teach = (await import('./teach/index.js')).Teach; await G.Teach.start(test && scene.teach.save && !test.startsWith('teach') ? { known: true } : scene.teach); } /* 튜토리얼. 켜지 않으면 불러오지도 않음. 다른 검사는 다 해 본 사람으로 */
if (scene.opening === 'land') { Story.watch(play); Story.jump('land'); } /* 앞의 두 화면을 건너뛰고 착지부터 */
else if (scene.opening && (!test || test === 'opening')) Story.start(G, play); /* 다른 검사는 곧바로 싸움에서 시작 */
watchScreen(() => Story.at ? Story.show() : draw());
if (test) import('../tests/_run.js');
