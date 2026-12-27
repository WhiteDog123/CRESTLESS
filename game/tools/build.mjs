// 공개판을 만듦. node game/tools/build.mjs → game/dist/crestless/ 폴더를 웹 서버에 그대로 올림
// 묶는 도구 esbuild 가 필요함: npm install --no-save esbuild (다른 곳에 있으면 ESBUILD=그 폴더)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundle, inspect, packs } from '../kit/tools/build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'dist/crestless');
const from = [process.env.ESBUILD, ROOT].filter(Boolean);
const find = () => { for (const d of from) try { return createRequire(path.join(d, 'x.js'))('esbuild'); } catch {} throw new Error('esbuild 가 없습니다. 찾아본 곳: ' + from.join(', ')); };
const at = f => path.join(ROOT, f), read = f => import(pathToFileURL(at(f)).href);

/* 바꿔 끼우는 파일 */
const SWAP = { 'src/core/panel.js': 'none', 'src/page.js': 'page', 'src/check.js': 'none', 'tests/_run.js': 'none', 'src/sound/store.js': 'store' };

/* 소리를 쓰는 차례대로 묶음. 첫 화면에 필요한 것이 가장 먼저 받아지도록 따로 둠 */
const { LIST, SONGS } = await read('sound/list.js'), { MORE, STEMS } = await read('sound/aaa.js');
const names = o => Object.values(o).flat().filter(f => !f.gone).map(f => f.file), song = k => [...SONGS[k].files.filter(f => !f.gone).map(f => f.file), ...Object.values(STEMS[k] || {}).flat().map(f => f.file).filter(Boolean)];
const OPENING = ['bladeOn', 'swing', 'heavy', 'button', 'titleAmb', 'titleDraw', 'titleLeap', 'titleLand'];
const groups = { opening: [...OPENING.flatMap(k => names({ k: LIST[k] || MORE[k] })), ...song(6)], effects: names({ ...LIST, ...MORE }) };
for (const k in SONGS) if (+k !== 6) groups['song-' + k] = song(k);

/* 버전 번호는 변경 기록과 함께 올림 */
const { VERSION } = await read('src/core/version.js');
if (!fs.readFileSync(at('CHANGELOG.md'), 'utf8').includes(`## ${VERSION} (`)) { console.error(`CHANGELOG.md 에 ${VERSION} 항목이 없습니다.`); process.exit(1); }

fs.rmSync(OUT, { recursive: true, force: true });
const PACKS = packs({ groups, from: at('sound'), out: path.join(OUT, 'sound') }), code = path.join(OUT, 'game.js');
const made = await bundle({ esbuild: find(), root: ROOT, entry: 'release/entry.js', out: code, give: { packs: { PACKS } }, swap: Object.fromEntries(Object.entries(SWAP).map(([k, v]) => [k, `release/${v}.js`])) });
for (const f of ['index.html', 'style.css']) fs.copyFileSync(at('release/' + f), path.join(OUT, f));

/* 확인: 개발용 파일과 개인정보가 섞이지 않았는지 */
const bad = inspect({
  out: OUT, code, ...made, dev: f => /tests\/|looks\/|scenes\//.test(f) && !/^src\/boss\/scenes/.test(f.replace(/^.*?game\//, '')) && !f.startsWith('give:'),
  forbid: [/[A-Z]:[\\/]\w/, /Users[\\/]/, /[\w.]+@[\w-]+\.\w+/, /127\.0\.0\.1|localhost/, /https?:\/\/(?!www\.w3\.org)/],
});
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('CRESTLESS ' + VERSION);
