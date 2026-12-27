
/* 데이터 파일 검사: 틀린 곳을 게임 화면 밖에 알림 */
export const DATA = window.GAME || {};
export const W = 680, H = 400, K = 0.6, Z = 20, TAU = Math.PI * 2, MW = DATA.map.size.x, MH = Math.round(DATA.map.size.y * K / 2) * 2 / K;
/* 아래 띠를 뺀, 싸움이 보이는 높이. 띠가 없으면(STAGES.hud) H 와 같음. 바뀌는 값이므로 계산해 두지 말고 쓸 때마다 읽을 것 */
export const BAND = 44; export let VH = H - BAND; export const setVH = n => { VH = n; };
export const USE_STAMINA = false;
export const cv = document.getElementById('cv'), g = cv.getContext('2d');
/* 게임의 도트 하나를 그리는 크기. 선명한 화면(view/screen.js)이 창에 맞춰 바꿈 */
export let dpr;
export const setDpr = n => { dpr = n; cv.width = W * n; cv.height = H * n; };
setDpr(Math.max(1, Math.min(3, window.devicePixelRatio || 1)));
export const calm = document.documentElement.hasAttribute('data-reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
