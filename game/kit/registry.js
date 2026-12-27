/* 이름으로 꽂는 부품과 켜고 끄는 단계. 부품은 { 이름: 함수 } 인 보통의 물건이라, 이름으로 빼거나 바꿔 끼움 */

/* 이름들을 뺌. 없는 이름이면 있는 이름을 알려 주며 멈춤 */
export const drop = (from, names, where = '부품') => { for (const n of names || []) { if (!(n in from)) throw new Error(`${where}에 '${n}'은 없습니다. 있는 이름: ${Object.keys(from).join(', ')}`); delete from[n]; } };
/* 앞뒤가 가려지는 층: 저마다 list 에 [깊이, 그리기] 를 넣고, 뒤에서부터 그림. draw 는 한 개를 그리는 법(비우면 그리기를 부름) */
export const paintDepth = (layers, draw = o => o[1]()) => { const list = []; for (const k in layers) layers[k](list); list.sort((a, b) => a[0] - b[0]).forEach(draw); };
export const runAll = (parts, ...a) => { for (const k in parts) parts[k](...a); };
/* 글로 켜고 끔: 'off' 모두 끔, 'on' 모두 켬, '이름' 켬, '-이름' 끔. 쉼표로 이음. 모르는 이름은 unknown 으로 */
export function pick(on, ask, unknown = () => {}) {
  for (const w of ask ? ask.split(',') : []) { if (w === 'off' || w === 'on') for (const k in on) on[k] = w === 'on'; else { const k = w.replace(/^-/, ''); if (k in on) on[k] = w[0] !== '-'; else unknown(k); } }
  return on;
}
