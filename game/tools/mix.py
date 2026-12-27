# 전투를 흉내 낸 기록(tests/_mix.js)으로 소리가 섞였을 때의 크기와 가려짐을 잼. numpy, ffmpeg 필요
#   node game/tools/test.mjs _mix > 기록.txt ; python game/tools/mix.py 기록.txt [구간 이름 ...]
#   개/초 1초에 나는 수 | 크기 한 번 날 때의 음량(LUFS) | 몫 효과음 전체 에너지에서 차지하는 비율 | 여유 다른 모든 소리보다 큰 정도(가장 잘 들리는 대역, dB) | 묻힘 여유가 0보다 작은 비율
import json, os, re, subprocess, sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 48000; W = int(0.05 * SR); BANDS = [(20, 250), (250, 1200), (1200, 4000), (4000, 16000)]
js = lambda code: json.loads(subprocess.run(['node', '--input-type=module', '-e', code], capture_output=True, cwd=ROOT, encoding='utf-8', check=True).stdout)
L = js("import {LIST,SONGS} from './sound/list.js';import fs from 'fs';globalThis.GAME={};(0,eval)(fs.readFileSync('data/sound.js','utf8'));const s=fs.readFileSync('src/sound/engine.js','utf8');const a=n=>(0,eval)(s.match(new RegExp('const '+n+' = (\\\\[[^;]*?\\\\]);'))[1]);console.log(JSON.stringify({LIST,SONGS,Q:GAME.sound,ONE:a('ONE'),TWO:a('TWO'),QUIET:a('QUIET')}))")
Q, LIST = L['Q'], L['LIST']; layer = lambda i: 1 if i in L['ONE'] else 2 if i in L['TWO'] else 4 if LIST[i][0].get('pad') else 3
def kw(f):  # K 가중
    def bq(b, a): z = np.exp(-2j * np.pi * f / SR); return (b[0] + b[1] * z + b[2] * z * z) / (1 + a[0] * z + a[1] * z * z)
    return np.abs(bq([1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]) * bq([1, -2, 1], [-1.99004745483398, 0.99007225036621])) ** 2
def load(file):  # 0.05초마다 대역별 에너지
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, 'sound', file), '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True).stdout, 'f4').reshape(-1, 2)
    n = len(x) // W + 1; x = np.pad(x, ((0, n * W - len(x)), (0, 0))).reshape(n, W, 2); P = (np.abs(np.fft.rfft(x, axis=1)) ** 2).sum(2) * 2 / W / W; f = np.fft.rfftfreq(W, 1 / SR); P = P * kw(f)
    return np.stack([P[:, (f >= a) & (f < b)].sum(1) for a, b in BANDS], 1)
files = [v['file'] for k in LIST for v in LIST[k] if not v.get('gone')] + [f['file'] for s in L['SONGS'].values() for f in s['files'] if not f.get('gone')]
with ThreadPoolExecutor(8) as ex: E = dict(zip(files, ex.map(load, files)))
dB = lambda v: 10 * np.log10(v + 1e-12)
def lufs(e): n = 8; s = np.convolve(e.sum(1), np.ones(n) / n)[:len(e) + n]; return -0.691 + dB(s.max())
MUSIC = {'wave1': ('2', 1), 'wave3': ('2', 3), 'wave4': ('2', 4), 'boss': ('4', 1)}
AIM = ['turretAim', 'rollerAim', 'aim', 'aimShrink']  # 점점 커지는 예고음은 끝나기 직전을 봄
def report(name, d):
    N = int(d['sec'] / 0.05) + 80; T = {}; evs = []; cuts = np.ones((5, N)); turn = {}; last = {}
    for e in d['ev']:
        i = e['id']; at = e['T'] + e.get('at', 0)
        if abs(at - last.get(i, -9)) < 0.03: continue
        last[i] = at; k = int(at / 0.05); n = e.get('take'); n = turn.get(i, 0) % len(LIST[i]) if n is None else n; turn[i] = n + 1
        x = E[LIST[i][n]['file']][int(e.get('off', 0) / 0.05):].copy(); stop = min([v for v in [e.get('end'), e['cut'] - e['T'] + 0.05 if e.get('cut') else None] if v is not None], default=99); x = x[:max(1, int(stop / 0.05))]
        x = x[:max(0, N - k)] * 10 ** ((e.get('db', 0) + Q['all'] + Q['trim'].get(i, 0) + e['far']) / 10); evs.append((i, k, x)); l = layer(i)
        if l < 3 and i not in L['QUIET']:
            for q in range(l + 1, 5): cuts[q, k:k + (5 if l == 1 else 3)] = np.minimum(cuts[q, k:k + (5 if l == 1 else 3)], 10 ** (-1 if l == 1 else -0.4))
            cuts[0, k:k + (5 if l == 1 else 3)] = np.minimum(cuts[0, k:k + (5 if l == 1 else 3)], 10 ** (-0.7 if l == 1 else -0.3))
    for i, k, x in evs: x *= cuts[layer(i), k:k + len(x), None]; T.setdefault(i, np.zeros((N, 4)))[k:k + len(x)] += x
    for t, i, db, take in d['lp']:
        x = E[LIST[i][min(take, len(LIST[i]) - 1)]['file']][3:-3].mean(0) * 10 ** ((db + Q['all'] + Q['trim'].get(i, 0)) / 10); k = int(t / 0.05); T.setdefault(i, np.zeros((N, 4)))[k:k + 2] += x * cuts[4, k:k + 2, None]
    s, lv = MUSIC[name]; m = np.zeros((N, 4))
    for f in L['SONGS'][s]['files'][:lv + 1]: q = E[f['file']][2:]; m += q[np.arange(N) % (len(q) - 4)]
    m *= cuts[0][:, None]; fx = sum(T.values()); al = fx + m; n = int(d['sec'] / 0.05); st = np.convolve(fx[:n].sum(1), np.ones(8) / 8, 'valid'); st = np.sort(-0.691 + dB(st))
    print(f"\n== {name}: 효과음 {-0.691 + dB(fx[:n].sum(1).mean()):.1f} LUFS, 음악 {-0.691 + dB(m[:n].sum(1).mean()):.1f} LUFS, 0.4초 음량 하위10% {st[len(st)//10]:.1f} 중간 {st[len(st)//2]:.1f} 상위10% {st[-len(st)//10]:.1f} 최대 {st[-1]:.1f}")
    rows = []; tot = fx[:n].sum()
    for i in T:
        own = [(k, x) for j, k, x in evs if j == i]; sn = []
        for k, x in own: h = x[-7:] if i in AIM else x[:4]; k += len(x) - len(h) if i in AIM else 0; a = al[k:k + len(h)]; sn.append(max(dB(h.sum(0)[b]) - dB(max(1e-9, a.sum(0)[b] - h.sum(0)[b])) for b in range(4)))
        rows.append((T[i][:n].sum() / tot * 100, i, len(own) / d['sec'], np.median([lufs(x) for _, x in own]) if own else -0.691 + dB(T[i].sum() / max(1, (T[i].sum(1) > 0).sum())), np.median(sn) if sn else 0, np.mean([v < 0 for v in sn]) * 100 if sn else 0))
    for r in sorted(rows, reverse=True): print(f"  {r[1]:12} {r[2]:5.2f}개/초  크기 {r[3]:6.1f}  몫 {r[0]:5.1f}%  여유 {r[4]:5.1f}  묻힘 {r[5]:3.0f}%")
t = open(sys.argv[1], encoding='utf-8').read(); i = t.index('MIX') + 3; D = json.loads(t[i:t.index('\n', i)])
for k in sys.argv[2:] or D: report(k, D[k])
