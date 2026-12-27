/* src/sound/store.js 대신: 소리를 묶음 파일에서 꺼냄. PACKS 는 { 소리 이름: [묶음, 시작, 길이] } 로 tools/build.mjs 가 만듦 */
import { PACKS } from 'packs';
const got = new Map();
const pack = name => {
  if (!got.has(name)) got.set(name, fetch(`./sound/${name}.bin`).then(r => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).catch(e => { got.delete(name); throw e; }));
  return got.get(name);
};
export async function bytes(file) { const [name, from, size] = PACKS[file]; return (await pack(name)).slice(from, from + size); }
