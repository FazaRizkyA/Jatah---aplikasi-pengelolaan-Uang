// node uji/uji-logika.js  -- contoh angka diambil dari PRD
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const A=path.join(__dirname,'../app/src/main/assets/');
const initSql=require(process.env.SQLJS||'sql.js');
(async()=>{
 const SQL=await initSql();
 let now=new Date(2027,0,5,10,0);
 class Waktu extends Date{constructor(...a){a.length?super(...a):super(now.getTime())}}
 function buka(){
  const db=new SQL.Database();
  const Native={
   kueri(s,a){try{const st=db.prepare(s);st.bind(JSON.parse(a).map(v=>v==null?null:String(v)));const baris=[];while(st.step())baris.push(st.getAsObject());st.free();return JSON.stringify({baris})}catch(e){return JSON.stringify({galat:e.message})}},
   jalankan(p){db.run('BEGIN');try{for(const [s,a] of JSON.parse(p))db.run(s,a);const id=db.exec('SELECT last_insert_rowid()')[0].values[0][0];db.run('COMMIT');return JSON.stringify({id})}catch(e){db.run('ROLLBACK');return JSON.stringify({galat:e.message})}}};
  const c=vm.createContext({Native,Date:Waktu,console});
  for(const f of ['logika.js','data.js'])vm.runInContext(fs.readFileSync(A+f,'utf8'),c);
  c.D.siap();return c;
 }
 const eq=(a,b,m)=>assert.deepStrictEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),m);
 let {L,D}=buka();
 // jatah: contoh PRD
 eq(L.jatah(1500000,600000,0,20).harian,45000); eq(L.jatah(1500000,600000,15000,20).aman,30000);
 let j=L.jatah(1500000,600000,57500,20); eq([j.aman,j.lewat,j.besok],[0,12500,44000]);
 eq(L.jatah(1500000,600000,15000,20).besok,46500);
 eq(L.jatah(100000,150000,0,5).harian,0); eq(L.jatah(100000,0,0,1).besok,null); eq(L.jatah(100000,0,0,3).harian,33000);
 // periode
 eq(L.periode('2027-01-05',25),{mulai:'2026-12-25',akhir:'2027-01-24'});
 eq(L.periode('2027-01-25',25),{mulai:'2027-01-25',akhir:'2027-02-24'});
 eq(L.periode('2027-02-28',31),{mulai:'2027-02-28',akhir:'2027-03-30'});
 eq(L.periode('2027-02-27',31),{mulai:'2027-01-31',akhir:'2027-02-27'});
 eq(L.periode('2028-02-29',30),{mulai:'2028-02-29',akhir:'2028-03-29'});
 eq(L.periode('2027-12-31',1),{mulai:'2027-12-01',akhir:'2027-12-31'});
 for(let t=1;t<=31;t++){let p=L.periode('2026-01-01',t);for(let i=0;i<40;i++){const n=L.periode(L.geser(p.akhir,1),t);assert(n.mulai===L.geser(p.akhir,1),'celah '+t);eq(L.periodeLalu(n,t),p);p=n}}
 // streak
 eq(L.streak(['2027-01-03','2027-01-04'],'2027-01-05'),{kini:2,terbaik:2,hariIniTercatat:false});
 eq(L.streak(['2027-01-01','2027-01-02','2027-01-03'],'2027-01-05'),{kini:0,terbaik:3,hariIniTercatat:false});
 eq([0,2,3,7,13,14,30,99].map(L.tahap),[0,0,1,2,2,3,4,4]);
 eq(L.lembar(45000,4),[20000,20000,5000]); eq(L.hariTgl('2027-01-05'),'Selasa, 5 Januari');
 // alur data
 D.simpanDompet(0,'Tunai',200000);D.simpanDompet(0,'GoPay',50000);D.simpanDompet(0,'Rekening',1000000);
 D.aturBudget(1500000,25,600000);
 let r=D.ringkas();eq([r.sisaHari,r.j.harian,r.sebelum],[20,45000,600000]);
 const a=D.catat({jenis:'keluar',nominal:15000,tanggal:'2027-01-05',kategori_id:1,dompet_id:1,catatan:' Nasi; "telur" '});
 eq(D.ringkas().j.aman,30000);eq(D.streak().kini,1);
 // transfer dan biaya admin
 const b=D.catat({jenis:'pindah',nominal:100000,tanggal:'2027-01-05',dompet_id:3,tujuan_id:2},2500);
 eq(b.length,2);eq(D.dompet().map(d=>d.saldo),[185000,150000,897500]);eq(D.ringkas().j.aman,27500);
 D.catat({jenis:'masuk',nominal:500000,tanggal:'2027-01-05',dompet_id:1});
 eq(D.dompet()[0].saldo,685000);eq(D.ringkas().budget,1500000);eq(D.ringkas().j.aman,27500);
 // hapus dan batalkan
 const s0=D.ekspor().replace(/"dibuat":"[^"]*",/,'');const l=D.hapus(b);eq(D.dompet()[2].saldo,1000000);D.pulihkanBaris(l);eq(JSON.parse(D.ekspor()).isi,JSON.parse(s0).isi);
 // tolak masukan salah
 for(const t of [{nominal:0,kategori_id:1},{nominal:1.5,kategori_id:1},{nominal:5},{nominal:5,kategori_id:1,tanggal:'2027-01-06'}])assert.throws(()=>D.catat({jenis:'keluar',tanggal:'2027-01-05',dompet_id:1,...t}));
 assert.throws(()=>D.catat({jenis:'pindah',nominal:5,tanggal:'2027-01-05',dompet_id:1,tujuan_id:1}));
 // tanggal lampau tidak menambah streak
 D.catat({jenis:'keluar',nominal:7000,tanggal:'2027-01-04',kategori_id:2,dompet_id:1});eq(D.streak().kini,1);
 // hapus satu-satunya pengeluaran hari ini -> hari tidak tercatat; "tidak belanja" mencatat lagi
 now=new Date(2027,0,6,9);eq(D.streak().kini,1);const c1=D.catat({jenis:'keluar',nominal:7000,tanggal:'2027-01-06',kategori_id:2,dompet_id:1});eq(D.streak().kini,2);D.hapus(c1);eq(D.streak().kini,1);D.nihil(true);eq(D.streak().kini,2);
 const c2=D.catat({jenis:'keluar',nominal:7000,tanggal:'2027-01-06',kategori_id:2,dompet_id:1});eq(D.caraHariIni(),'transaksi');D.hapus(c2);
 // id tidak dipakai ulang, jadi Batalkan tidak bentrok
 const c3=D.hapus(D.catat({jenis:'keluar',nominal:1000,tanggal:'2027-01-06',kategori_id:2,dompet_id:1}));D.catat({jenis:'keluar',nominal:2000,tanggal:'2027-01-06',kategori_id:2,dompet_id:1});D.pulihkanBaris(c3);
 // riwayat: cari, saring, total harian lengkap walau daftar terpotong
 let h=D.riwayat({cari:'"telur"'},50);eq(h.baris.length,1);eq(h.baris[0].catatan,'Nasi; "telur"');eq(D.riwayat({cari:'100%'},50).baris.length,0);
 eq(D.riwayat({dompet:2},50).baris.length,1);h=D.riwayat({},2);assert(h.lagi);eq(h.total['2027-01-06'],3000);
 eq(D.riwayat({kategori:1},50).baris.length,1);
 // CSV
 const csv=D.csv();assert(csv.startsWith('\ufeffTanggal;Jenis'));assert(csv.includes('"Nasi; ""telur"""'));
 // cadangan identik di HP lain
 const cad=D.ekspor(),lain=buka();lain.D.pulihkan(lain.D.bacaCadangan(cad));eq(JSON.parse(lain.D.ekspor()).isi,JSON.parse(cad).isi);eq(lain.D.dompet(),JSON.parse(JSON.stringify(D.dompet())));
 assert.throws(()=>D.bacaCadangan('{}'));assert.throws(()=>D.bacaCadangan('x'));
 // pemulihan gagal di tengah tidak merusak data
 const rusak=JSON.parse(cad);rusak.isi.transaksi[0].nominal=-5;assert.throws(()=>D.pulihkan(rusak));eq(JSON.parse(D.ekspor()).isi,JSON.parse(cad).isi);
 // periode baru: budget lanjut, "awal" tidak terbawa
 now=new Date(2027,0,25,9);r=D.ringkas();eq([r.per.mulai,r.budget,r.awal,r.sebelum,r.sisaHari],['2027-01-25',1500000,0,0,31]);
 // laporan membandingkan jumlah hari yang sama
 D.catat({jenis:'keluar',nominal:9000,tanggal:'2027-01-25',kategori_id:1,dompet_id:1});
 let lap=D.laporan(D.daftarPeriode()[0]);eq([lap.total,lap.totalLalu,lap.hariKe,lap.adaLalu],[9000,0,1,false]);
 lap=D.laporan(D.daftarPeriode()[1]);eq(lap.total,15000+2500+7000+3000);
 // ganti tanggal mulai
 D.aturBudget(900000,1,0);r=D.ringkas();eq([r.per.mulai,r.per.akhir,r.budget],['2027-01-01','2027-01-31',900000]);
 D.aturBudget(0,1,0);eq(D.ringkas().j,null);
 console.log('Semua uji logika lulus');
})().catch(e=>{console.error(e);process.exit(1)});
