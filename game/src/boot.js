/* 여는 순서: 화면(scenes/)을 고르고 → 데이터에 그 화면만의 값을 덮고 → 게임을 읽음 */
const GAME = window.GAME, name = new URLSearchParams(location.search).get('scene') || 'main';
const merge = (to, from) => { for (const k in from) { const v = from[k]; if (v && typeof v === 'object' && !Array.isArray(v) && to[k] && typeof to[k] === 'object') merge(to[k], v); else to[k] = v; } };
try {
  if (!/^[\w-]+$/.test(name)) throw new Error('이름에 쓸 수 없는 글자가 있습니다.');
  GAME.sceneName = name; GAME.scene = (await import(`../scenes/${name}.js`)).default;
} catch (e) {
  const box = document.getElementById('bad'); box.hidden = false; box.textContent = `scenes/${name}.js 를 열지 못했습니다.\n${e.message}`; throw e;
}
merge(GAME, GAME.scene.data || {});
await import('./main.js');
