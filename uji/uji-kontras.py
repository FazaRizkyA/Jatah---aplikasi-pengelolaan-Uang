# Mengukur kontras teks terhadap wallpaper untuk semua gambar x warna x mode, termasuk foto terang dan gelap.
import os,io,base64,numpy as np
from PIL import Image,ImageFilter
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.abspath(__file__));MOCK=open(H+'/uji-layar.py').read().split("MOCK='''")[1].split("'''")[0]
def foto(jenis):
    r=np.random.default_rng(3);W,Hh=900,1950;y=np.linspace(0,1,Hh)[:,None,None]
    if jenis=='pantai': a=np.array([[[90,170,235]]])*(1-y)+np.array([[[250,225,180]]])*y;a=np.repeat(a,W,1);a[1000:1250]=[40,120,150]
    else:
        a=np.zeros((Hh,W,3))+[12,14,30]
        for _ in range(70):
            cx,cy,q=r.integers(0,W),r.integers(0,Hh),r.integers(15,70);yy,xx=np.ogrid[:Hh,:W];a[(yy-cy)**2+(xx-cx)**2<q*q]=[(255,190,90),(255,90,120),(110,190,255)][r.integers(0,3)]
    im=Image.fromarray(a.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(5));b=io.BytesIO();im.save(b,'JPEG',quality=85);return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def lum(a): a=lin(np.asarray(a,float)[...,:3]/255);return a@[.2126,.7152,.0722]
def rasio(a,b): return (np.maximum(a,b)+.05)/(np.minimum(a,b)+.05)
hx=lambda s:[int(s[i:i+2],16) for i in(1,3,5)]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME') or None);p=b.new_page(viewport=dict(width=412,height=892))
    p.goto('file://'+H+'/../app/src/main/assets/index.html');p.add_script_tag(path=os.environ['SQLJS']+'/dist/sql-asm.js');p.evaluate(MOCK)
    p.evaluate("()=>{D.simpanDompet(0,'Tunai',0);D.atur('sudah_mulai',1);document.head.insertAdjacentHTML('beforeend','<style>*{transition:none!important;animation:none!important}</style>')}")
    hasil=[]
    warna=['zamrud','laut','nila','ungu','magenta','merah','madu','grafit','rona:60','rona:110']
    for w in ['gelembung','pita','geometri','aurora','senja','laut','kertas','polos','foto:pantai','foto:kota']:
        if w.startswith('foto'): p.evaluate("f=>{__.foto=f}",foto(w[5:]))
        for c in (warna if w not in('senja','laut') and ':' not in w else ['zamrud']):
            for m in('terang','gelap'):
                p.evaluate("([w,c,m])=>{D.atur('wallpaper',w);D.atur('warna',c);D.atur('tema',m);App.mulai()}",[w.split(':')[0],c,m]);p.wait_for_timeout(260 if ':' in w else 30)
                g=p.evaluate("()=>{const s=getComputedStyle(document.documentElement);document.querySelector('#app').style.visibility='hidden';return [s.getPropertyValue('--tinta').trim(),s.getPropertyValue('--redup').trim(),s.getPropertyValue('--utama').trim(),s.getPropertyValue('--utama-t').trim()]}")
                l=lum(Image.open(io.BytesIO(p.screenshot())));p.evaluate("document.querySelector('#app').style.visibility=''")
                q=[float(np.percentile(rasio(l,lum(hx(x))),1)) for x in g[:2]];hasil.append((min(q[0],q[1]),w,c,m,*[round(v,1) for v in q],round(float(rasio(lum(hx(g[2])),lum(hx(g[3])))),1)))
    hasil.sort();print(len(hasil),'kombinasi. Terendah (wallpaper, warna, mode, kontras teks utama, teks redup, tombol):')
    for h in hasil[:8]: print('  ',h[1:])
    print('  tombol terendah',min(h[6] for h in hasil));assert hasil[0][0]>=4.5 and min(h[6] for h in hasil)>=4.5,'ada kontras di bawah 4,5'
    for n,(w,c,m,f) in enumerate([('foto','zamrud','ikut','pantai'),('foto','magenta','ikut','kota'),('senja','ungu','terang',''),('pita','laut','terang',''),('geometri','madu','terang',''),('laut','nila','gelap','')]):
        if f: p.evaluate("f=>{__.foto=f}",foto(f))
        p.evaluate("([w,c,m])=>{D.aturBudget(30000*(L.selisih(D.hariIni(),L.periode(D.hariIni(),1).akhir)+1),1,0);D.atur('wallpaper',w);D.atur('warna',c);D.atur('tema',m);D.atur('bening',70);App.tepi(30,18);App.mulai()}",[w,c,m]);p.wait_for_timeout(300);p.screenshot(path=f'/tmp/shot/w{n}.png')
