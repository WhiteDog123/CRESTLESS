// 폴더 하나를 여는 작은 서버. import { serve } from './serve.mjs'; const s = await serve('폴더', 5320); 끝나면 s.stop()
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.json': 'application/json' };

// port 0 은 빈 포트를 고름(s.port). onPost(주소, 받은 것) → 답: 검사 도구가 결과를 받을 때만 씀
export function serve(root, port = 0, onPost) {
  const ROOT = path.resolve(root), server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (req.method === 'POST' && onPost) {
      const parts = []; req.on('data', d => parts.push(d)); req.on('end', () => { res.end(onPost(name, Buffer.concat(parts)) || ''); }); return;
    }
    const file = path.join(ROOT, name.endsWith('/') ? name + 'index.html' : name);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(404).end('없는 파일: ' + name); return; }
      res.writeHead(200, { 'Content-Type': (TYPE[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' }).end(body);
    });
  });
  server.stop = () => { server.closeAllConnections(); server.close(); };
  return new Promise((ok, no) => server.on('error', no).listen(port, '127.0.0.1', () => { server.port = server.address().port; ok(server); }));
}
