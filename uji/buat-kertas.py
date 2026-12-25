# Membuat app/src/main/assets/kertas.webp: tekstur kertas halus berserat yang bisa diulang tanpa sambungan.
import numpy as np, os
from PIL import Image
r=np.random.default_rng(11);N=384
f=np.sqrt(np.fft.fftfreq(N)[:,None]**2+np.fft.fftfreq(N)[None,:]**2)
def bising(lo,hi):
    x=np.fft.fft2(r.normal(size=(N,N)))*np.exp(-(f/hi)**2)*(1-np.exp(-(f/lo)**2));x=np.fft.ifft2(x).real;return x/x.std()
h=bising(.10,.30)+bising(.30,.6)*.7
g=(np.roll(h,1,0)-np.roll(h,-1,0))+(np.roll(h,1,1)-np.roll(h,-1,1));g=np.clip(-g/g.std(),-2.6,2.6)*.10
s=np.zeros((N,N)) # serat: garis lengkung tipis, terang dan gelap
for _ in range(300):
    x,y=r.uniform(0,N,2);a=r.uniform(0,6.28);b=r.normal(0,.03);k=r.choice([-.42,-.3,.5,.7])
    for _ in range(int(r.uniform(10,40))):
        s[int(y)%N,int(x)%N]=k;x+=np.cos(a);y+=np.sin(a);a+=b
s=(s*2+np.roll(s,1,0)+np.roll(s,1,1))/4
g=np.clip(g+s*.42,-1,1);al=(np.abs(g)*125).clip(0,90).astype('uint8');v=np.where(g>0,255,20).astype('uint8')
Image.merge('RGBA',[Image.fromarray(v)]*3+[Image.fromarray(al)]).save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../app/src/main/assets/kertas.webp'),quality=60,alpha_quality=70,method=6)
