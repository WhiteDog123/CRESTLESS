// 검사 실행기. 게임 안에서 돌며 결과를 tools/test.mjs 로 보냄
const name = new URLSearchParams(location.search).get('test'), log = [], bad = [];
const check = (what, ok, got) => { if (!ok) bad.push(what + (got === undefined ? '' : ` → ${got}`)); };
const note = t => log.push(t);
const send = (what, body) => fetch(`/${what}/${encodeURIComponent(name)}`, { method: 'POST', body });
addEventListener('error', e => bad.push(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`));
try {
  const shot = name.startsWith('shot:');
  const mod = await import(shot ? `./shots/${name.slice(5)}.js` : `./${name}.js`);
  const canvas = await mod.default({ ...window.GAME?.dev, check, note });
  if (shot) await send('png', await new Promise(r => canvas.toBlob(r)));
} catch (e) { bad.push(String(e.stack || e)); }
/* 다음 검사의 주소를 받으면 화면을 처음부터 다시 엶 */
const to = await (await send('done', JSON.stringify({ log, bad }))).text(); if (to) location.replace(to);
