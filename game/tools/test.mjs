// 자동 검사. 화면 없는 Edge를 여러 개 띄워 tests/ 의 검사를 동시에 돌림(kit/tools/check.mjs)
//   node tools/test.mjs              모든 검사
//   node tools/test.mjs boss parry   이름을 준 검사만
//   node tools/test.mjs shot:rage    화면 모음을 찍어 tests/out/rage.png 로 저장
//   GPU=1 node tools/test.mjs _live   그래픽 장치를 쓰는 진짜 브라우저의 프레임 시간
import fs from 'node:fs';
import path from 'node:path';
import { check } from '../kit/tools/check.mjs';
import { deps } from './deps.mjs';
import { ROOT } from './serve.mjs';

const all = fs.readdirSync(path.join(ROOT, 'tests')).filter(f => /^[a-z].*\.js$/.test(f)).map(f => f.slice(0, -3)), asked = process.argv.slice(2), names = asked.length ? asked.filter(n => n !== 'deps') : all;
const fileOf = name => path.join(ROOT, 'tests', name.startsWith('shot:') ? `shots/${name.slice(5)}.js` : name + '.js');
/* 검사 파일 첫 줄의 '// scene: 이름' 으로 어느 화면에서 돌릴지, '// page: 주소' 로 게임 없이 돌릴 페이지를 정함 */
function urlOf(name) {
  const first = fs.readFileSync(fileOf(name), 'utf8'), page = /^\/\/ page: (\S+)/.exec(first), test = 'test=' + encodeURIComponent(name);
  return page ? `/${page[1]}?${test}` : `/index.html?scene=${(/^\/\/ scene: (\S+)/.exec(first) || [0, 'main'])[1]}&${test}`;
}
const before = !asked.length || asked.includes('deps') ? [{ name: 'deps', took: 0, ...deps() }] : []; /* 파일끼리의 의존 방향. 브라우저가 필요 없음 */
process.exitCode = await check({ root: ROOT, names, urlOf, out: path.join(ROOT, 'tests/out'), gpu: !!process.env.GPU, before, missing: n => fs.existsSync(fileOf(n)) ? null : '없는 검사입니다: ' + fileOf(n) }) ? 1 : 0;
