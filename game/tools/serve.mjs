// 게임을 여는 작은 서버(kit/tools/serve.mjs). node tools/serve.mjs [포트]
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { serve as open } from '../kit/tools/serve.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const serve = (port, onPost) => open(ROOT, port, onPost);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = +process.argv[2] || 5320;
  await serve(port); console.log(`http://127.0.0.1:${port}/`);
}
