# 녹음(record.mjs 의 32비트 wav)의 크기와 대역을 잼. python loudness.py 폴더
import numpy as np,sys,glob,os
R=sys.argv[1] if len(sys.argv)>1 else "rec"; SR=48000
def rd(f): return np.frombuffer(open(f,'rb').read()[44:],'f4').reshape(-1,2).astype(float)
def K(x):
  n=len(x)+SR//2; w=np.exp(-2j*np.pi*np.fft.rfftfreq(n)); q=lambda b,a:(b[0]+b[1]*w+b[2]*w*w)/(a[0]+a[1]*w+a[2]*w*w)
  H=q([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585])*q([1,-2,1],[1,-1.99004745483398,.99007225036621])
  return np.fft.irfft(np.fft.rfft(x,n,axis=0)*H[:,None],n,axis=0)[:len(x)]
def blocks(k,w,h):
  c=np.vstack([[0,0],np.cumsum(k*k,0)]); i=np.arange(0,len(k)-int(w*SR)+1,int(h*SR)); return -.691+10*np.log10(np.maximum(((c[i+int(w*SR)]-c[i])/(w*SR)).sum(1),1e-12))
def lufs(x):
  b=blocks(K(x),.4,.1); b=b[b>-70]; g=10*np.log10(np.mean(10**(b/10)))-10; return 10*np.log10(np.mean(10**(b[b>g]/10)))
def tp(x):
  n=len(x); X=np.fft.rfft(x,axis=0); return 20*np.log10(np.abs(np.fft.irfft(X,4*n,axis=0)*4).max())
def row(f):
  x=rd(f); k=K(x); s=blocks(k,3,.1) if len(x)>4*SR else np.array([0.]); m=blocks(k,.4,.1); sp=np.abs(np.fft.rfft(x.mean(1)))**2; fr=np.fft.rfftfreq(len(x),1/SR); b=lambda a,c:100*sp[(fr>=a)&(fr<c)].sum()/sp.sum()
  p=np.percentile; return dict(lufs=lufs(x),max3=s.max(),med3=np.median(s),lra=p(s,95)-p(s,10),mom=m.max(),tp=tp(x),band=[b(20,120),b(120,500),b(500,2000),b(2000,20000)])
if __name__=='__main__':
  for f in sorted(glob.glob(R+'/*.wav')):
    r=row(f); print(f"{os.path.basename(f)[:-4]:12} {r['lufs']:6.1f} LUFS 3초최대 {r['max3']:6.1f} 가운데 {r['med3']:6.1f} LRA {r['lra']:4.1f} 순간 {r['mom']:6.1f} TP {r['tp']:5.1f} 대역 "+'/'.join('%.0f'%v for v in r['band']))
