// 브라우저 게임을 폴더 하나로 묶음(esbuild 필요. 어디의 것을 쓸지는 부르는 쪽이 찾아 넘김)
//   const PACKS = packs({ groups: { effects: ['hit.ogg'] }, from: 'sound', out: 'dist/sound' });   // 작은 파일 여럿을 .bin 몇 개로. { 파일: [묶음, 시작, 길이] }
//   const r = await bundle({ esbuild, root, entry: 'release/entry.js', out: 'dist/game.js', swap: { 'src/panel.js': 'release/none.js' }, give: { packs: { PACKS } } });
//   const bad = inspect({ out: 'dist', code: 'dist/game.js', ...r, forbid: [/localhost/] });       // 어긋난 것의 목록. 비면 통과
import fs from 'node:fs';
import path from 'node:path';

export function packs({ groups, from, out }) {
  const where = {}; fs.mkdirSync(out, { recursive: true });
  for (const [name, files] of Object.entries(groups)) {
    const parts = []; let n = 0;
    for (const f of new Set(files)) { if (where[f]) continue; const b = fs.readFileSync(path.join(from, f)); where[f] = [name, n, b.length]; n += b.length; parts.push(b); }
    if (n) fs.writeFileSync(path.join(out, name + '.bin'), Buffer.concat(parts));
  }
  return where;
}
// swap 바꿔 끼울 파일(root 에서의 경로), give 이름만 있는 모듈 { 이름: { 내보낼 것 } }
export async function bundle({ esbuild, root, entry, out, swap = {}, give = {} }) {
  const at = f => path.join(root, f), used = new Set(), plugin = {
    name: 'swap', setup(b) {
      for (const k in give) b.onResolve({ filter: new RegExp(`^${k}$`) }, () => ({ path: k, namespace: 'give' }));
      b.onLoad({ filter: /.*/, namespace: 'give' }, a => ({ contents: Object.entries(give[a.path]).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n') }));
      b.onResolve({ filter: /^\./ }, a => { const f = path.relative(root, path.resolve(a.resolveDir, a.path)).replaceAll('\\', '/'); if (swap[f]) { used.add(f); return { path: at(swap[f]) }; } });
    },
  };
  const { metafile } = await esbuild.build({ entryPoints: [at(entry)], outfile: out, bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', legalComments: 'none', metafile: true, plugins: [plugin], logLevel: 'warning' });
  return { missed: Object.keys(swap).filter(f => !used.has(f)), inputs: Object.keys(metafile.inputs) };
}
// 바꿔 끼울 것을 모두 바꿨는지, 들어가면 안 되는 파일(dev)과 글(forbid)이 없는지, 파일이 너무 크지(most) 않은지. 파일마다의 크기도 적음
export function inspect({ out, code, missed, inputs, dev = () => false, forbid = [], most = 25 * 1024 * 1024 }) {
  const bad = [...missed.map(f => '바꿔 끼우지 못함: ' + f), ...inputs.filter(dev).map(f => '개발용 파일이 섞임: ' + f)], text = fs.readFileSync(code, 'utf8'); let all = 0;
  for (const w of forbid) { const m = text.match(w); if (m) bad.push('들어가면 안 되는 글: ' + text.slice(m.index - 20, m.index + 40)); }
  const list = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.join(f.parentPath, f.name));
  for (const f of list) { const n = fs.statSync(f).size; all += n; if (n > most) bad.push(`${most / 1048576}MB를 넘음: ` + f); console.log((n / 1024).toFixed(0).padStart(6) + 'KB  ' + path.relative(out, f).replaceAll('\\', '/')); }
  console.log(`모두 ${(all / 1048576).toFixed(1)}MB, 파일 ${list.length}개 → ${out}`);
  return bad;
}
