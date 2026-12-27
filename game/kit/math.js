/* 어디서나 쓰는 셈. 상태가 없고 다른 파일을 불러오지 않음 */
export const TAU = Math.PI * 2, rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 0에서 1 사이로 자름, 부드럽게 시작하고 끝남, 빠르게 시작해 천천히 멈춤, 조금 지나쳤다가 돌아옴 */
export const cl = v => Math.max(0, Math.min(1, v)), smooth = u => { u = cl(u); return u * u * (3 - 2 * u); }, fast = u => 1 - Math.pow(1 - cl(u), 3), out3 = u => 1 - (1 - cl(u)) ** 3;
export const snap = u => { u = cl(u) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };
/* 수, 배열, { } 를 u 만큼 섞음 */
export const mix = (a, c, u) => typeof a === 'number' ? a + (c - a) * u : Array.isArray(a) ? a.map((t, i) => mix(t, c[i], u)) : Object.fromEntries(Object.keys(a).map(k => [k, mix(a[k], c[k], u)]));
/* 두 각(라디안)의 차이, -180에서 180 사이로 맞춘 각(도) */
export const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const wrap = d => ((d % 360) + 540) % 360 - 180;
/* 1/60초마다 k 만큼 다가가던 것을, 이번 프레임이 그것의 f 배일 때 같은 빠르기로 */
export const easeBy = (k, f) => f === 1 ? k : 1 - (1 - k) ** f;
/* 자리마다 늘 같은 난수, 그것을 부드럽게 이은 무늬 */
export const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
/* 칸마다의 난수를 적어 두고 다시 씀. 자리가 겹치면 새로 구하므로 값은 hash 와 늘 같음 */
const cells = new Float64Array(1 << 16), whose = new Float64Array(1 << 16).fill(NaN);
const cell = (X, Y) => { const i = (Y & 255) << 8 | X & 255, id = Y * 1048576 + X; if (whose[i] !== id) { whose[i] = id; cells[i] = hash(X, Y); } return cells[i]; };
export const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, c = y - Y, u = a * a * (3 - 2 * a), v = c * c * (3 - 2 * c), p = cell(X, Y), q = cell(X, Y + 1), P = p + (cell(X + 1, Y) - p) * u; return P + (q + (cell(X + 1, Y + 1) - q) * u - P) * v; };
/* 씨앗이 있는 난수. 규칙의 Math.random 을 건드리지 않아야 하는 그림에. o.seed 를 되돌리면 같은 차례가 다시 나옴 */
export const roll = o => { const seed = o.seed = o.seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const Luck = seed => { const o = { seed }, luck = () => roll(o); return { luck, rnd: (a, b) => a + luck() * (b - a), reset() { o.seed = seed; } }; };
