# Menjalankan aplikasi di Chromium dengan jembatan tiruan (SQL yang sama, lewat sql.js) dan memotret layarnya.
import sys,os,json,datetime
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));A='file://'+HERE+'/../app/src/main/assets/index.html'
SQL=os.environ['SQLJS']+'/dist/sql-asm.js';OUT=os.environ.get('OUT','/tmp/shot');os.makedirs(OUT,exist_ok=True)
MOCK='''async()=>{const SQL=await initSqlJs();const db=new SQL.Database();window.__db=db;window.__=({bilah:null,ingat:{aktif:false,jam:'20:00'},kunci:false,gelap:false,berkas:[]});
window.Native={kueri(s,a){try{const st=db.prepare(s);st.bind(JSON.parse(a).map(v=>v==null?null:String(v)));const baris=[];while(st.step())baris.push(st.getAsObject());st.free();return JSON.stringify({baris})}catch(e){console.error('SQL '+e.message+' '+s);return JSON.stringify({galat:e.message})}},
jalankan(p){db.run('BEGIN');try{for(const [s,a] of JSON.parse(p))db.run(s,a);const id=db.exec('SELECT last_insert_rowid()')[0].values[0][0];db.run('COMMIT');return JSON.stringify({id})}catch(e){db.run('ROLLBACK');return JSON.stringify({galat:e.message})}},
bilah(t){__.bilah=t},foto(){return __.foto||''},pilihFoto(){__.foto=__.fotoBaru;setTimeout(()=>App.berkas('foto',!!__.foto))},hapusFoto(){__.foto=''},gelap(){return __.gelap},versi(){return '1.0.0'},simpanBerkas(j,n,m,i){__.berkas.push([j,n,i]);setTimeout(()=>App.berkas(j,true))},bukaBerkas(){setTimeout(()=>App.berkas('buka',true))},ambilBerkas(){return __.pilih||__.berkas.filter(b=>b[0]=='cadangan').pop()[2]},
pengingat(){return JSON.stringify(__.ingat)},aturPengingat(a,j){__.ingat={aktif:a,jam:j}},terkunci(){return __.kunci},aturKunci(a){__.kunci=a;return true}};App.mulai()}'''
def periksa(p,nama):
    r=p.evaluate('''()=>{const o=[];const W=innerWidth;if(document.documentElement.scrollWidth>W)o.push('geser samping');
    document.querySelectorAll('#app *, #lembar *, #kabar *').forEach(e=>{if(e.closest('.wp')||e.closest('.panggung svg')||e.closest('.pergi')||e.matches('.lbr i, .muka'))return;if(e.matches('.lbr > div')){const q=e.querySelector('b');if(q.offsetWidth+18>e.clientWidth)o.push('angka uang terpotong: '+q.textContent);return}const s=getComputedStyle(e),b=e.getBoundingClientRect();if(!b.width||s.opacity==='0')return;
    if(b.right>W+1||b.left<-1)o.push('keluar layar: '+e.tagName+' '+e.textContent.slice(0,30));
    if(e.scrollWidth>e.clientWidth+1&&e.clientWidth&&s.overflowX!=='visible'&&!['INPUT','SELECT'].includes(e.tagName)&&s.display!=='inline')o.push('terpotong: '+e.className+' '+e.textContent.slice(0,30));
    if(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1)o.push('teks tombol lewat: '+e.textContent.slice(0,20));
    if(['BUTTON','SELECT'].includes(e.tagName)&&!e.classList.contains('tirai')&&b.height<41.5)o.push('target kecil: '+Math.round(b.height)+' '+e.textContent.slice(0,20))});return [...new Set(o)]}''')
    if r: print(' !',nama,r)
def main():
  with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for w,h,tag in((412,840,'n'),(360,592,'k'),(360,740,'z')):
      c=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=2 if tag=='n' else 1.5,has_touch=True,is_mobile=True,locale='id-ID',timezone_id='Asia/Jakarta');p=c.new_page();err=[]
      p.on('pageerror',lambda e:err.append(str(e)));p.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
      if tag=='z': # tiru ukuran huruf sistem 1,3x
        import re
        def besar(r):
          s=open(r.request.url.replace('file://','')).read();s=re.sub(r'(font-size:\s*|--uk[:,]\s*|font: 400 )(\d+)px',lambda m:m[1]+str(round(int(m[2])*1.3,1))+'px',s);r.fulfill(body=s,content_type='text/css' if r.request.url.endswith('css') else 'text/javascript')
        p.route('**/app.css',besar);p.route('**/app.js',besar)
      def tgl(y,m,d,hh=10): p.clock.set_fixed_time(datetime.datetime(y,m,d,hh-7 if hh>=7 else 0,tzinfo=datetime.timezone.utc))
      def foto(n): p.wait_for_timeout(1150);periksa(p,tag+' '+n);p.screenshot(path=f'{OUT}/{tag}-{n}.png')
      klik=lambda s:p.locator(s).first.click()
      def catat(a,kat,cat='',dompet=None,hari=None):
        klik('nav .plus')
        for k in a: klik(f'.papan [data-v="{k}"]')
        klik(f'.kat:has-text("{kat}")')
        if dompet: p.select_option('#dari',label=dompet)
        if hari: p.evaluate("v=>{const e=document.querySelector('#tanggal');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}",hari)
        if cat: p.fill('#catatan',cat);p.locator('#catatan').blur()
        klik('#simpan')
      def teks(s):
        if s=='.besar': p.wait_for_timeout(720)
        return p.locator(s).first.inner_text()
      tgl(2026,12,25);p.goto(A);p.add_script_tag(path=SQL);p.evaluate(MOCK);p.evaluate('App.tepi(%s)'%('32,20' if tag=='n' else '24,48' if tag=='k' else '24,0'))
      foto('01-mulai');p.fill('#bnominal','1500000');assert 'Rp48.000' in teks('#bhasil'),teks('#bhasil')
      p.fill('#dsaldo','400000');foto('02-mulai-isi');klik('[data-a=selesaiMulai]')
      assert 'Rp48.000' in teks('.besar');foto('03-beranda-kosong')
      for n in ('GoPay','Rekening'):
        klik('nav [data-v=pengaturan]');klik('.set:has-text("Tambah dompet")');p.fill('#dnama',n);p.fill('#dsaldo','700000');klik('[data-a=simpanDompet]')
      klik('nav [data-v=beranda]')
      isi={25:[('90000','Makan','Belanja dapur')],26:[('48000','Transport','Bensin')],27:[('120000','Tempat','Token listrik')],28:[('62000','Makan','')],29:[('26000','Hiburan','')],30:[('30000','Makan','Bakso')],31:[('45000','Makan','')]}
      for d,xs in isi.items():
        tgl(2026,12,d);p.evaluate('App.lanjut()')
        for x in xs: catat(*x)
      for d,xs in {1:[('10000','Lainnya','Parkir')],2:[('33000','Transport','')],3:[('45000','Hiburan','Nonton bioskop','GoPay'),('24000','Makan','Nasi padang')],4:[('50000','Pulsa','Paket data','GoPay'),('17000','Makan','Makan siang','GoPay')]}.items():
        tgl(2027,1,d);p.evaluate('App.lanjut()')
        for x in xs: catat(*x)
      tgl(2027,1,5);p.evaluate('App.lanjut()');assert teks('.besar')=='Rp45.000',teks('.besar');foto('04-beranda-pagi')
      klik('[data-a=nihil]');assert '12 hari' in teks('.runtun');klik('[data-a=nihil]');assert '11 hari' in teks('.runtun')
      catat('10000','Transport','Angkot');catat('5000','Makan','Gorengan dan es teh');assert teks('.besar')=='Rp30.000';assert '12 hari' in teks('.runtun');foto('05-tersimpan')
      klik('#kabar button');assert teks('.besar')=='Rp35.000';catat('5000','Makan','Gorengan dan es teh')
      klik('.rinci');foto('06-rincian');assert p.evaluate('App.kembali()') is True
      klik('nav .plus');assert p.locator('#kabar > div').count()==0;foto('07-tambah-kosong')
      for k in '18':klik(f'.papan [data-v="{k}"]')
      klik('.papan [data-v="000"]');klik('.kat:has-text("Makan")');assert 'Rp12.000' in teks('#pesan');foto('08-tambah')
      for _ in range(5):klik('.papan .hps')
      for k in '42500':klik(f'.papan [data-v="{k}"]')
      assert 'Lewat Rp12.500' in teks('#pesan')
      p.focus('#catatan');foto('09-mengetik');p.locator('#catatan').blur()
      klik('.jenis [data-v=pindah]');p.fill('#biaya','2500');foto('10-transfer');assert p.locator('#simpan').is_enabled()
      klik('.jenis [data-v=keluar]');klik('#simpan');assert teks('.besar')=='Rp0' and 'Jatah besok jadi Rp44.000' in teks('.slip');foto('11-lewat');klik('#kabar button')
      klik('nav [data-v=riwayat]');foto('12-riwayat');p.fill('#cari','makan siang');p.wait_for_timeout(200);n=p.locator('#daftar .baris').count();p.select_option('#fd',label='GoPay');assert p.locator('#daftar .baris').count()==1,(n);
      klik('#daftar .baris');foto('13-ubah');klik('[data-a=hapusTrx]');assert p.locator('#cari').input_value()=='makan siang';foto('14-dihapus');klik('#kabar button');assert p.locator('#daftar .baris').count()==1
      klik('#daftar .baris');p.fill('#nominal','0');klik('[data-a=simpanUbah]');assert 'lebih dari 0' in teks('#galat');p.evaluate('App.kembali()')
      klik('nav [data-v=laporan]');assert teks('.besar')=='Rp615.000',teks('.besar');foto('15-laporan')
      klik('nav [data-v=beranda]');klik('.runtun');p.wait_for_timeout(400);foto('16-karakter');p.evaluate('App.kembali()')
      klik('nav [data-v=pengaturan]');foto('17-pengaturan');klik('[data-a=ingat]');klik('[data-a=kunci]');assert p.locator('[aria-checked=true]').count()==2
      klik('.set:has-text("Atur kategori")');klik('text=Tambah kategori');p.fill('#knama','<b>Kopi & "teh"</b>');klik('[data-v=kopi]');foto('18-kategori-baru');klik('[data-a=simpanKategori]');foto('19-kategori');p.evaluate('App.kembali()')
      klik('.set:has-text("GoPay")');foto('20-dompet');p.fill('#dsaldo','500000');klik('[data-a=simpanDompet]');assert 'Rp500.000' in teks('.set:has-text("GoPay")')
      klik('[data-a=cadangkan]');p.wait_for_timeout(50);klik('[data-a=csv]');p.wait_for_timeout(50);awal=p.evaluate("JSON.stringify(JSON.parse(D.ekspor()).isi.transaksi)")
      catat('1000','Makan');klik('nav [data-v=pengaturan]');klik('[data-a=pulihkan]');p.wait_for_timeout(100);foto('21-pulihkan');klik('[data-a=yaPulihkan]');assert p.evaluate("JSON.stringify(JSON.parse(D.ekspor()).isi.transaksi)")==awal
      p.evaluate("__.pilih='bukan json'");klik('nav [data-v=pengaturan]');klik('[data-a=pulihkan]');p.wait_for_timeout(100);assert 'bukan cadangan' in teks('#kabar');p.evaluate("__.pilih=null")
      klik('.set:has-text("Budget per periode")');assert 'Rp45.000' in teks('#bhasil'),teks('#bhasil');foto('22-budget');p.evaluate('App.kembali()')
      klik('.set:has-text("Wallpaper")');foto('29-tampilan');klik('[data-a=mode][data-v=gelap]');assert p.evaluate('__.bilah') is False;p.evaluate('App.kembali()');foto('23-pengaturan-gelap');klik('nav [data-v=beranda]');foto('24-beranda-gelap');klik('nav [data-v=laporan]');foto('25-laporan-gelap');klik('nav .plus');foto('26-tambah-gelap');p.evaluate('App.kembali()')
      tgl(2027,2,10);klik('nav [data-v=beranda]');p.evaluate('App.lanjut()');foto('27-sebulan-lagi');assert 'dicadangkan' in p.locator('.isi').inner_text()
      klik('nav [data-v=laporan]');p.select_option('#per','1');foto('28-laporan-lalu')
      # tampilan: warna, rona, kebeningan, foto, bawaan
      var=lambda k:p.evaluate("k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim()",k)
      isi=lambda k:p.evaluate("k=>D.ambil(k,'')",k)
      klik('nav [data-v=pengaturan]');klik('.set:has-text("Wallpaper")');klik('[data-a=mode][data-v=terang]');klik('[data-v=pita]');assert isi('wallpaper')=='pita'
      klik('[data-a=warna][data-v=ungu]');assert teks('#namaWarna')=='Ungu';ungu=var('--kuat')
      klik('[aria-label="Rona sendiri"]');geser=lambda i,v:p.evaluate("([i,v])=>{const e=document.querySelector(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}",[i,v])
      geser('#rona',20);assert isi('warna')=='rona:20' and var('--kuat')!=ungu
      ka=float(var('--ka'));geser('#bening',100);assert float(var('--ka'))<ka and isi('bening')=='100'
      klik('[data-a=ringan]');assert p.evaluate("getComputedStyle(document.querySelector('.panel')).backdropFilter")=='none';klik('[data-a=ringan]')
      p.evaluate("()=>{const c=document.createElement('canvas');c.width=300;c.height=600;const x=c.getContext('2d');x.fillStyle='#0a1030';x.fillRect(0,0,300,600);x.fillStyle='#ffcc66';x.fillRect(40,90,150,120);__.fotoBaru=c.toDataURL('image/jpeg')}")
      klik('[data-a=mode][data-v=ikut]');klik('[data-a=dinding][data-v=foto]');p.wait_for_timeout(200);assert isi('wallpaper')=='foto' and 'gelap' in p.evaluate('document.documentElement.className'),'foto gelap harus memicu mode gelap'
      geser('#lembut',80);foto('30-tampilan-foto');p.evaluate("App.mulai()");p.wait_for_timeout(200);assert p.locator('#latar img').count()==1,'foto harus kembali setelah aplikasi dibuka ulang'
      klik('nav [data-v=pengaturan]');klik('.set:has-text("Wallpaper")');p.evaluate("document.querySelector('.isi').scrollTop=9999");foto('31-tampilan-bawah');klik('[data-a=bawaan]');assert isi('warna')=='auto';klik('#kabar button');assert isi('wallpaper')=='foto' and isi('warna')=='rona:20'
      klik('[data-a=hapusFoto]');assert isi('wallpaper')=='gelembung';klik('[data-a=bawaan]');p.evaluate('App.kembali()')
      # huruf sistem 1,3x (WebView memperbesar teks)
      klik('nav [data-v=beranda]')
      assert p.evaluate('App.kembali()') is False
      print(tag,'alur lulus; kesalahan:',err)
      if tag=='n':
        t=p.evaluate('''()=>{const st=__db.prepare("INSERT INTO transaksi(jenis,nominal,tanggal,kategori_id,dompet_id,catatan,dibuat) VALUES('keluar',?,?,?,1,?,'2025-01-01T10:00')");__db.run('BEGIN');for(let i=0;i<10000;i++)st.run([1000+i%50*500,L.geser('2027-02-10',-(i%700)),1+i%6,'uji '+i]);__db.run('COMMIT');const o={};for(const n of ['beranda','riwayat','laporan','pengaturan']){const a=performance.now();document.querySelector(n==='beranda'?'nav [data-v=beranda]':'nav [data-v='+n+']').click();o[n]=Math.round(performance.now()-a)}return o}''');print('10.000 transaksi, ms per layar:',t)
      c.close()
    b.close()
main()
