/* 소리가 지나는 길의 부품. 모두 계산으로 만들고 파일이나 녹음을 쓰지 않음 */
const { abs, hypot, sqrt, floor, exp, tanh, ceil, max } = Math;

/* 돌벽으로 둘러싸인 뜰의 울림: 담에 비친 소리의 자리마다 짧게 번진 되울림을 찍고, 하늘이 열려 있으므로 꼬리는 작게 */
export function courtyard(ac, { w, h, x, y, order, keep, rt, tail, len }) {
  const R = ac.sampleRate, b = ac.createBuffer(2, ceil(R * len), R), C = 343, px = w * x, py = h * y, L = b.getChannelData(0), Q = b.getChannelData(1);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
  for (let i = -order; i <= order; i++) for (let j = -order; j <= order; j++) {
    const n = abs(i) + abs(j); if (!n || n > order) continue;
    const dx = i % 2 ? i * w + w - 2 * px : i * w, dy = j % 2 ? j * h + h - 2 * py : j * h, d = hypot(dx, dy), at = floor(d / C * R), amp = keep ** n * 10 / max(10, d), pan = dx / d, spread = floor(R * 0.0015 * n);
    for (let k = 0; k < spread && at + k < L.length; k++) { const v = amp * rnd() * exp(-3 * k / spread); L[at + k] += v * sqrt((1 - pan) / 2); Q[at + k] += v * sqrt((1 + pan) / 2); }
  }
  const from = floor(R * 0.06), end = floor(R * 0.05);
  for (const d of [L, Q]) { let lp = 0; for (let t = from; t < d.length; t++) { const s = (t - from) / R, a = 0.5 * exp(-s * 2.5) + 0.05; lp += a * (rnd() - lp); d[t] += tail * lp * Math.min(1, s / 0.04) * 10 ** (-3 * s / rt); } for (let k = 0; k < end; k++) d[d.length - 1 - k] *= k / end; }
  return b;
}
const N = 4097, table = f => Float32Array.from({ length: N }, (_, i) => f(i / (N - 1) * 2 - 1));
/* knee 까지는 그대로, 그 위로는 둥글게 눕힘. 앞에서 절반으로 줄여 넣으므로 두 배까지 받음 */
export const softCurve = knee => table(v => { const x = abs(v * 2), y = x < knee ? x : knee + (1 - knee) * tanh((x - knee) / (1 - knee)); return Math.sign(v) * y; });
/* 낮은 음에서 그 배음을 만듦. 작은 스피커는 낮은 음 대신 배음을 듣고 낮은 음을 떠올림 */
export const harmonics = () => table(v => { const x = tanh(v * 5); return x * 0.6 + (abs(x) - 0.5 * abs(x) * abs(x)) * 0.8; });
