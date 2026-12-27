// 파일끼리의 의존 방향 검사. node tools/deps.mjs [list]   list 를 붙이면 파일마다 무엇을 불러오는지 적음
//   kit/ 는 kit/ 만 불러오고 게임의 전역을 모름. src/ 의 폴더는 아래 표에 적힌 폴더만 불러옴
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './serve.mjs';

/* 폴더 → 불러와도 되는 곳. 위로 갈수록 바탕 */
const RULE = {
  art: ['kit', 'art'],
  core: ['kit', 'art/ruins', 'core'],
  fx: ['kit', 'art', 'core', 'fx', 'view'],
  view: ['kit', 'art', 'core', 'fx', 'view', 'boss', 'foes', 'play'],
  play: ['kit', 'art', 'core', 'fx', 'play', 'boss', 'foes', 'view'],
  foes: ['kit', 'art', 'core', 'fx', 'foes', 'play', 'boss', 'view/brush'],
  boss: ['kit', 'art', 'core', 'fx', 'foes', 'play', 'boss', 'view/brush'],
  sound: ['kit', 'core', 'sound', '../sound', 'art', 'fx', 'play', 'view', 'boss', 'foes'],
  story: ['kit', 'art', 'core', 'fx', 'view', 'play', 'boss', 'foes', 'sound', 'story'],
  teach: ['kit', 'art', 'core', 'fx', 'play', 'view', 'story', 'teach'],
};
/* 기사 하나만 그릴 때 딸려 오면 안 되는 것 */
const LIGHT = { 'src/art/knight.js': /src\/(?!art\/)|art\/(ruins|foe|boss|roller|palace|fire|dirt)/, 'src/core/state.js': /src\/(view|play|fx|sound|story|boss|foes)\//, 'src/fx/ground.js': /src\/(view|play|sound|story|boss|foes)\// };
const WORLD = /window\.GAME|\bGAME\.|\bDATA\b|\bSTAGES\b|\bLAYERS\b|getElementById/; /* kit 가 몰라야 하는 것 */

const files = dir => fs.readdirSync(path.join(ROOT, dir), { recursive: true }).map(f => path.posix.join(dir, f.replaceAll('\\', '/'))).filter(f => /\.m?js$/.test(f)).sort();
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), bare = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
export const uses = f => [...new Set([...bare(read(f)).matchAll(/(?:^|[\n;])\s*(?:import|export)\s*(?:[^;'"]*?\sfrom\s*)?['"](\.[^'"]+)['"]|import\(['"](\.[^'"]+)['"]\)/g)].map(m => path.posix.join(path.posix.dirname(f), m[1] || m[2])))];
/* 불러오면 함께 딸려 오는 모든 파일 */
export function reach(f, seen = new Set()) { for (const u of uses(f)) if (!seen.has(u)) { seen.add(u); if (fs.existsSync(path.join(ROOT, u))) reach(u, seen); } return seen; }

export function deps() {
  const bad = [], log = [], round = [];
  for (const f of files('kit')) {
    for (const u of uses(f)) if (!u.startsWith('kit/')) bad.push(`${f} 가 kit 바깥의 ${u} 를 불러옴`);
    if (!f.startsWith('kit/tools/')) { const m = bare(read(f)).match(WORLD); if (m && !(m[0] === 'getElementById' && f.startsWith('kit/mock/')) /* 시안의 화면은 kit/mock/page.js 가 스스로 만듦 */) bad.push(`${f} 가 게임의 전역을 씀: ${m[0]}`); }
  }
  const tried = read('tests/kit.js'); for (const f of files('kit')) if (!f.startsWith('kit/tools/') && !tried.includes(`'${f.slice(4, -3)}'`)) bad.push(`tests/kit.js 가 ${f} 를 돌려 보지 않음`);
  for (const f of files('src')) {
    const dir = f.split('/').length > 2 && f.split('/')[1]; for (const u of uses(f)) if (!fs.existsSync(path.join(ROOT, u))) bad.push(`${f} 가 없는 ${u} 를 불러옴`);
    if (!dir) continue; if (!RULE[dir]) { bad.push(`${f}: tools/deps.mjs 의 표에 ${dir} 폴더가 없음`); continue; }
    for (const u of uses(f)) { const to = u.replace(/^src\//, ''); if (!RULE[dir].some(r => u.startsWith(r + '/') && r === 'kit' || r === '../sound' && u.startsWith('sound/') || u.startsWith('src/') && (to.startsWith(r + '/') || to === r + '.js'))) bad.push(`${f} 가 ${u} 를 불러옴`); }
  }
  for (const f of [...files('kit'), ...files('src')]) if (reach(f).has(f)) round.push(f);
  if (round.length) bad.push('서로 불러오는 파일 ' + round.length + '개: ' + round.join(' '));
  for (const [f, no] of Object.entries(LIGHT)) for (const u of reach(f)) if (no.test(u)) bad.push(`${f} 를 불러오면 ${u} 까지 딸려 옴`);
  log.push(`kit ${files('kit').length}개, src ${files('src').length}개`);
  return { bad, log };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'list') for (const f of [...files('kit'), ...files('src')]) console.log(f + ' <- ' + uses(f).join(' '));
  const { bad, log } = deps(); console.log([...bad.map(b => '✗ ' + b), ...log].join('\n')); process.exitCode = bad.length ? 1 : 0;
}
