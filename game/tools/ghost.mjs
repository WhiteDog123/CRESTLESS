// 튜토리얼의 잔상을 굽는 도구. 기사의 모습이나 자세를 바꾼 뒤에 돌림: node game/tools/ghost.mjs
//   진짜 게임에서 동작을 녹화해(tests/shots/ghost.js) src/teach/tape.js 하나에 그림과 자리를 함께 적음
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), log = execFileSync(process.execPath, [path.join(HERE, 'test.mjs'), 'shot:ghost'], { encoding: 'utf8' }), meta = /META (\{.*\})/.exec(log);
if (!meta) { console.error(log); process.exit(1); }
const png = small(fs.readFileSync(path.join(HERE, '../tests/out/ghost.png')));
fs.writeFileSync(path.join(HERE, '../src/teach/tape.js'), `/* tools/ghost.mjs 가 만듦. 손으로 고치지 않음 */\nexport const TAPE = ${meta[1]};\nexport const SHEET = 'data:image/png;base64,${png.toString('base64')}';\n`);
console.log(`src/teach/tape.js ${Math.round(png.length / 1024)}KB`, meta[1].replace(/,"(go|runs)":\[.*?\](?=[,}])/g, ''));

/* 색 번호 두 비트짜리 PNG 로 다시 저장: 0 빈 곳, 1 짙음, 2 회색, 3 흰색 */
function small(png) {
  let at = 8, W, H; const data = []; while (at < png.length) { const n = png.readUInt32BE(at), k = png.toString('latin1', at + 4, at + 8), d = png.subarray(at + 8, at + 8 + n); if (k === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6) throw new Error('모르는 PNG'); } if (k === 'IDAT') data.push(d); at += n + 12; }
  const raw = zlib.inflateSync(Buffer.concat(data)), row = W * 4; let up = Buffer.alloc(row); const pack = Buffer.alloc(H * (1 + Math.ceil(W / 4)));
  for (let y = 0; y < H; y++) {
    const how = raw[y * (row + 1)], cur = Buffer.from(raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)));
    for (let i = 0; i < row; i++) { const a = i > 3 ? cur[i - 4] : 0, b = up[i], c = i > 3 ? up[i - 4] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); cur[i] += how === 1 ? a : how === 2 ? b : how === 3 ? a + b >> 1 : how === 4 ? pa <= pb && pa <= pc ? a : pb <= pc ? b : c : 0; }
    for (let x = 0; x < W; x++) { const v = cur[x * 4 + 3] ? cur[x * 4] > 200 ? 3 : cur[x * 4] > 100 ? 2 : 1 : 0; pack[y * (1 + Math.ceil(W / 4)) + 1 + (x >> 2)] |= v << 6 - (x & 3) * 2; } up = cur;
  }
  const chunk = (k, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(k, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; }, head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 2; head[9] = 3;
  return Buffer.concat([png.subarray(0, 8), chunk('IHDR', head), chunk('PLTE', Buffer.from([0, 0, 0, 64, 64, 64, 128, 128, 128, 255, 255, 255])), chunk('tRNS', Buffer.from([0])), chunk('IDAT', zlib.deflateSync(pack, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
