(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var MONTHS=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function fmt(iso){if(!iso)return '';var p=iso.split('-').map(Number);if(!p[0]||!p[1])return '';return p[2]+' '+MONTHS[p[1]-1]+' '+p[0]}
function todayISO(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
var LAMP=['CV','Ijazah dan Transkrip Nilai','Fotokopi KTP','Pas Foto 3x4','Sertifikat Pelatihan','SKCK','Surat Keterangan Sehat'];
function lampDefault(on){return LAMP.map(function(n){return {n:n,on:on.indexOf(n)>-1}})}
var SAMPLE=function(){return {judul:'Surat Lamaran Pekerjaan - Draft',nama:'Budi Santoso',tempat:'Yogyakarta',tgl:'2000-05-22',jk:'Laki-laki',status:'Belum Menikah',pend:'S1 Informatika',email:'budi.santoso@email.com',hp:'081234567890',alamat:'Jl. Melati No. 12, Bekasi Timur, Kota Bekasi, Jawa Barat 17112',ttd:'',posisi:'Staff IT',penerima:'RSU Contoh Sehat',lokasi:'Di tempat',kota:'Bekasi',tglSurat:todayISO(),tpl:'klasik',font:'',size:'m',doc:'surat',cv:cvSample(),lamp:lampDefault(['CV','Ijazah dan Transkrip Nilai','Fotokopi KTP'])}};
var BLANK=function(){return {judul:'Surat Lamaran Pekerjaan - Draft',nama:'',tempat:'',tgl:'',jk:'Laki-laki',status:'Belum Menikah',pend:'',email:'',hp:'',alamat:'',ttd:'',posisi:'',penerima:'',lokasi:'Di tempat',kota:'',tglSurat:todayISO(),tpl:'klasik',font:'',size:'m',doc:'surat',cv:cvBlank(),lamp:lampDefault(['CV'])}};
var REQ=['nama','tempat','tgl','jk','status','pend','email','hp','alamat','posisi','penerima','kota','tglSurat'];
var TPL={klasik:{n:'Klasik',d:'Times New Roman, rapi dan resmi',font:'Times New Roman',pt:12,ind:true},modern:{n:'Modern',d:'Arial, bersih tanpa inden',font:'Arial',pt:11,ind:false},ringkas:{n:'Ringkas',d:'Lebih padat, muat satu halaman',font:'Times New Roman',pt:11,ind:true},elegan:{n:'Elegan',d:'Georgia dengan garis ganda di atas',font:'Georgia',pt:11,ind:true},minimalis:{n:'Minimalis',d:'Sans-serif lega, label abu-abu',font:'Calibri',pt:11,ind:false},eksekutif:{n:'Eksekutif',d:'Cambria, label tebal, tegas',font:'Cambria',pt:12,ind:true}};
var FONTS=[['Times New Roman',"'Times New Roman',Times,serif"],['Calibri',"Calibri,Carlito,'Segoe UI',Arial,sans-serif"],['Arial',"Arial,Helvetica,sans-serif"],['Helvetica',"Helvetica,Arial,sans-serif"],['Inter',"Inter,Arial,sans-serif"],['Open Sans',"'Open Sans',Arial,sans-serif"],['Roboto',"Roboto,Arial,sans-serif"],['Montserrat',"Montserrat,Arial,sans-serif"],['Poppins',"Poppins,Arial,sans-serif"],['Saira',"Saira,Arial,sans-serif"]];
var TBASE={klasik:16,modern:14.5,ringkas:14.5,elegan:15,minimalis:15,eksekutif:15.5},SCALE={s:.9,m:1,l:1.12};
var TFAM={klasik:'Times New Roman',modern:'Arial',ringkas:'Times New Roman',elegan:'Georgia',minimalis:'Calibri,Arial',eksekutif:'Cambria,Times New Roman'};


/* ---------- data CV ---------- */
var uidc=0;function uid(){return 'i'+Date.now().toString(36)+(++uidc)}
var CVT={ats:{n:'ATS Klasik',d:'Satu kolom, mudah dibaca sistem ATS',font:'Arial',pt:10,base:12.5},biru:{n:'Modern Biru',d:'Judul rata kiri dengan aksen biru',font:'Arial',pt:10,base:12.5},serif:{n:'Serif Rapi',d:'Times New Roman, formal dan ringkas',font:'Times New Roman',pt:11,base:13.5},adelaide:{n:'Adelaide',d:'Rata kiri, judul bagian tebal tanpa garis',font:'Arial',pt:10,base:12.5},structura:{n:'Structura',d:'Nama biru di tengah, ringkasan berlatar abu',font:'Arial',pt:10,base:12.5},columbia:{n:'Columbia',d:'Nama di tengah, judul bagian berbingkai garis',font:'Arial',pt:10,base:12.5},stanford:{n:'Stanford',d:'Ringkasan di atas, pengalaman gaya timeline',font:'Arial',pt:10,base:12.5},ksamping:{n:'Sidebar Warna',d:'Kolom samping berwarna dengan foto',cat:'kreatif',font:'Montserrat',pt:10,base:12},kbanner:{n:'Banner',d:'Header berwarna lebar, foto di kiri',cat:'kreatif',font:'Montserrat',pt:10,base:12},kpil:{n:'Pil',d:'Judul bagian berbentuk pil berwarna',cat:'kreatif',font:'Montserrat',pt:10,base:12},kgaris:{n:'Garis Aksen',d:'Putih bersih dengan garis dan titik warna',cat:'kreatif',font:'Montserrat',pt:10,base:12},kcharcoal:{n:'Charcoal',d:'Sidebar abu gelap dengan judul beraksen warna',cat:'kreatif',font:'Montserrat',pt:10,base:12},kpanel:{n:'Panel Foto',d:'Foto persegi dengan blok warna, panel kontak berwarna',cat:'kreatif',font:'Montserrat',pt:10,base:12},kcapsule:{n:'Kapsul',d:'Header berbentuk kapsul berwarna, foto di kiri',cat:'kreatif',font:'Montserrat',pt:10,base:12},kfoto:{n:'Foto Penuh',d:'Foto lebar penuh di atas sidebar berwarna',cat:'kreatif',font:'Montserrat',pt:10,base:12},kpastel:{n:'Pastel',d:'Header lembut, sidebar abu gelap',cat:'kreatif',font:'Montserrat',pt:10,base:12},kbata:{n:'Bingkai',d:'Sidebar berwarna, judul bagian berbingkai pil',cat:'kreatif',font:'Montserrat',pt:10,base:12},kdual:{n:'Dua Warna',d:'Sidebar gelap dengan header dan bar berwarna',cat:'kreatif',font:'Montserrat',pt:10,base:12},kblok:{n:'Blok Foto',d:'Latar abu muda, foto dengan blok warna',cat:'kreatif',font:'Montserrat',pt:10,base:12},kserif:{n:'Serif Elegan',d:'Nama serif besar, judul bagian bergaris pendek',cat:'kreatif',font:'Montserrat',pt:10,base:12},kbar2:{n:'Bilah Atas',d:'Bilah warna di atas, judul rata tengah',cat:'kreatif',font:'Montserrat',pt:10,base:12},ktimeline:{n:'Timeline',d:'Garis waktu vertikal dengan titik warna',cat:'kreatif',font:'Montserrat',pt:10,base:12}};
Object.keys(CVT).forEach(function(k){if(!CVT[k].cat)CVT[k].cat='ats'});
var SW=['#9b5fd0','#0b5a82','#c8243f','#d4700f','#a0785a'];
function cvAcc(tp){tp=tp||S.cv.tpl;if(CVT[tp].cat==='kreatif')return S.cv.color||'#0b5a82';return ({biru:'#1a5fd0',structura:'#4466b0'})[tp]||'#0b5a82'}
function mixW(h,p){var n=parseInt(h.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255,f=function(x){return Math.round(x+(255-x)*p)};return 'rgb('+f(r)+','+f(g)+','+f(b)+')'}
function isKr(){return S.doc==='cv'&&CVT[S.cv.tpl]&&CVT[S.cv.tpl].cat==='kreatif'}
var TFAMC={kcharcoal:'Montserrat',kpanel:'Montserrat',kcapsule:'Montserrat',kfoto:'Montserrat',kpastel:'Montserrat',kbata:'Montserrat',kdual:'Montserrat',kblok:'Montserrat',kserif:'Montserrat',kbar2:'Montserrat',ktimeline:'Montserrat',ksamping:'Montserrat',kbanner:'Montserrat',kpil:'Montserrat',kgaris:'Montserrat',ats:'Arial',biru:'Arial',serif:'Times New Roman',adelaide:'Arial',structura:'Arial',columbia:'Arial',stanford:'Arial'};
function cvBlank(){return {judul:'My CV',tpl:'ats',color:'',photo:'',photoSrc:'',first:'',last:'',addr:'',email:'',phone:'',linkedin:'',web:'',summary:'',edu:[],work:[],intern:[],org:[],skills:[],certs:[],custom:[]}}
function mk(o){o.id=uid();return o}
function cvSample(){var c=cvBlank();Object.assign(c,{first:'Budi',last:'Santoso',addr:'Bekasi Timur, Kota Bekasi, Jawa Barat 17112',email:'budi.santoso@email.com',phone:'081234567890',linkedin:'linkedin.com/in/budi-santoso',
 summary:'Lulusan S1 Informatika dengan pengalaman di bidang IT Support dan teknisi komputer. Memiliki kemampuan instalasi, perakitan, pemeliharaan, serta troubleshooting hardware dan software. Terbiasa melakukan analisis masalah teknis, dokumentasi, dan koordinasi pekerjaan, serta mampu bekerja secara mandiri maupun dalam tim.',
 edu:[mk({school:'Universitas Contoh Nusantara',degree:'S1',field:'Teknik Informatika',gpa:'3.50/4.00',loc:'Bekasi',start:'Agustus 2018',end:'Juli 2022'})],
 work:[mk({company:'PT Teknologi Maju Bersama',role:'IT Support',loc:'Jakarta',start:'Januari 2023',end:'Sekarang',bullets:'Melakukan instalasi, perakitan, dan konfigurasi komputer\nMelakukan diagnosis serta troubleshooting hardware dan software\nMenyusun dokumentasi teknis dan SOP'}),mk({company:'Toko Komputer Sejahtera',role:'Teknisi Komputer',loc:'Bekasi',start:'September 2022',end:'Desember 2022',bullets:'Melakukan perbaikan dan pemeliharaan perangkat komputer\nMemberi rekomendasi upgrade perangkat kepada pelanggan'})],
 intern:[mk({company:'Dinas Komunikasi dan Informatika',role:'IT Support (Magang)',loc:'Bekasi',start:'Maret 2022',end:'Mei 2022',bullets:'Membantu pemeliharaan jaringan dan perangkat kantor'})],
 org:[mk({name:'Himpunan Mahasiswa Informatika',role:'Anggota Divisi Teknologi',loc:'Bekasi',start:'2019',end:'2020',bullets:''})],
 skills:[mk({cat:'Soft Skill',list:'Komunikasi efektif, Kerja sama tim, Pemecahan masalah, Berpikir analitis'}),mk({cat:'Hard Skill',list:'Troubleshooting hardware & software, Jaringan komputer (TCP/IP, LAN), Microsoft Office'})],
 certs:[mk({name:'Network and Infrastructure',issuer:'BNSP',number:'61929 0000',date:'Juni 2025'})]});return c}

var S=BLANK();
function load(d){var base=BLANK();for(var k in d){if(k in base)base[k]=d[k]}if(!Array.isArray(base.lamp))base.lamp=lampDefault(['CV']);if(!TPL[base.tpl])base.tpl='klasik';if(['s','m','l'].indexOf(base.size)<0)base.size='m';if(typeof base.font!=='string')base.font='';
  if(base.doc!=='cv')base.doc='surat';
  var cb=cvBlank();if(base.cv&&typeof base.cv==='object'){var m=Object.assign(cb,base.cv);['edu','work','intern','org','skills','certs','custom'].forEach(function(k){if(!Array.isArray(m[k]))m[k]=[]});if(!CVT[m.tpl])m.tpl='ats';base.cv=m}else base.cv=cb;S=base}

/* ---------- penyimpanan ---------- */
var hot=window.claude&&window.claude.hot;
function persist(){var ok=true;try{localStorage.setItem('lamaran-v1',JSON.stringify(S))}catch(e){ok=false}if(window.__app&&window.__app.onPersist)window.__app.onPersist(S,ok)}
function boot(d){
  var start=d&&d.nama!==undefined?d:null;
  if(!start){try{var raw=localStorage.getItem('lamaran-v1');if(raw)start=JSON.parse(raw)}catch(e){}}
  load(start||BLANK());
  fillForm();renderLamp();renderSig();setDoc(S.doc);fit(true);
}
if(hot&&hot.snapshot)hot.snapshot(function(){return JSON.parse(JSON.stringify(S))});

/* ---------- form ---------- */
function fillForm(){$$('[data-k]').forEach(function(e){e.value=S[e.dataset.k]==null?'':S[e.dataset.k]});$('#judul').value=S.doc==='cv'?S.cv.judul:S.judul}
document.addEventListener('input',function(e){var k=e.target.dataset&&e.target.dataset.k;if(!k)return;S[k]=e.target.value;update()});
document.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.k;if(!k)return;S[k]=e.target.value;update()});
$$('.acc>button').forEach(function(b){b.addEventListener('click',function(){var a=b.parentNode,was=a.classList.contains('open');$$('.acc').forEach(function(x){x.classList.remove('open')});if(!was)a.classList.add('open')})});

function renderLamp(){
  var box=$('#lamplist');box.innerHTML='';
  S.lamp.forEach(function(it,i){
    var d=document.createElement('div');d.className='lamp';
    var c=document.createElement('input');c.type='checkbox';c.checked=!!it.on;c.id='lp'+i;
    c.addEventListener('change',function(){it.on=c.checked;update()});
    var s=document.createElement('span');s.textContent=it.n;
    var l=document.createElement('label');l.htmlFor=c.id;l.style.flex='1';l.appendChild(s);
    d.appendChild(c);d.appendChild(l);
    if(LAMP.indexOf(it.n)<0){var x=document.createElement('button');x.type='button';x.textContent='×';x.title='Hapus';x.addEventListener('click',function(){S.lamp.splice(i,1);renderLamp();update()});d.appendChild(x)}
    box.appendChild(d);
  });
}
function addLamp(){var v=$('#lampnew').value.trim();if(!v)return;S.lamp.push({n:v,on:true});$('#lampnew').value='';renderLamp();update()}
$('#lampadd').addEventListener('click',addLamp);
$('#lampnew').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();addLamp()}});

/* ---------- surat ---------- */
function v(k,ph){var x=(S[k]||'').trim();return x?esc(x):'<span class="ph">'+(ph||'……')+'</span>'}
function ttl(){var t=(S.tempat||'').trim(),d=fmt(S.tgl);if(!t&&!d)return '<span class="ph">……</span>';return esc(t)+(t&&d?', ':'')+esc(d)}
function lampItems(){return S.lamp.filter(function(x){return x.on}).map(function(x){return x.n})}
function ltStyle(){var st=S.doc==='cv'?'--ac:'+cvAcc()+';--tn:'+mixW(cvAcc(),.9)+';':'';st+='font-size:'+((S.doc==='cv'?CVT[S.cv.tpl].base:TBASE[S.tpl])*SCALE[S.size]).toFixed(2)+'px;';var f=FONTS.filter(function(x){return x[0]===S.font})[0];if(f)st+='font-family:'+f[1]+';';return st}
function letterHTML(){
  var rows=[['Nama',v('nama')],['Tempat/Tgl. Lahir',ttl()],['Jenis Kelamin',v('jk')],['Status Pernikahan',v('status')],['Pendidikan Terakhir',v('pend')],['Alamat',v('alamat')],['Telepon (HP)',v('hp')],['Email',v('email')]];
  var tb='<table>'+rows.map(function(r){return '<tr><td>'+r[0]+'</td><td>: '+r[1]+'</td></tr>'}).join('')+'</table>';
  var items=lampItems();
  var lamp=items.length?'<p class="ind">Sebagai bahan pertimbangan Bapak/Ibu bersama ini saya lampirkan:</p><ol>'+items.map(function(n){return '<li>'+esc(n)+'</li>'}).join('')+'</ol>':'';
  var tgl=fmt(S.tglSurat),kota=(S.kota||'').trim();
  var head=(kota?esc(kota):'<span class="ph">Kota</span>')+', '+(tgl?tgl:'<span class="ph">tanggal</span>');
  var nama=(S.nama||'').trim();
  var sig=S.ttd?'<img alt="Tanda tangan" src="'+esc(S.ttd)+'">':'<div class="gap"></div>';
  return '<div class="lt lt-'+S.tpl+'" style="'+ltStyle()+'">'+
   '<p class="r">'+head+'</p>'+
   '<p>Kepada Yth.<br>'+v('penerima','Nama penerima')+'<br>'+(esc((S.lokasi||'').trim())||'Di tempat')+'</p>'+
   '<p>Dengan Hormat,</p>'+
   '<p class="ind j">Sehubungan dengan informasi yang saya peroleh bahwa di perusahaan Bapak/Ibu sedang membuka lowongan pekerjaan, maka untuk itu saya yang bertanda tangan di bawah ini:</p>'+
   tb+
   '<p class="ind j">Dengan ini saya mengajukan permohonan kepada Bapak/Ibu, kiranya dapat menerima saya sebagai karyawan pada posisi '+v('posisi','……')+' di perusahaan Bapak/Ibu.</p>'+
   lamp+
   '<p class="ind j">Demikian Surat Lamaran Kerja ini saya buat dengan sebenar-benarnya, besar harapan saya untuk dapat diterima di perusahaan Bapak/Ibu.</p>'+
   '<div class="sig"><p style="margin:0">Hormat Saya</p>'+sig+'<p style="margin:0">( <u>'+(nama?esc(nama):'<span class="ph">Nama Lengkap</span>')+'</u> )</p></div>'+
   '</div>';
}
function tplDef(){return S.doc==='cv'?CVT[S.cv.tpl]:TPL[S.tpl]}
function docHTML(){return S.doc==='cv'?cvHTML():letterHTML()}
function pagePad(){return S.doc==='cv'?(isKr()?'0':'50px 58px 50px 58px'):'84px 92px 84px 104px'}
function update(){
  var cvm=S.doc==='cv';
  $('#page').classList.toggle('cvp',cvm);$('#page').classList.toggle('cvk',isKr());
  $('#page').innerHTML=docHTML()+'<div class="wm" aria-hidden="true">PREVIEW</div>';
  var f,tot,txt;
  if(cvm){var c=cvData();var chk=[(c.first+c.last).trim(),c.email.trim(),c.phone.trim(),c.addr.trim(),c.summary.trim(),c.edu.length,c.work.length+c.intern.length];f=chk.filter(Boolean).length;tot=chk.length;txt=f+'/'+tot+' bagian lengkap'}
  else{f=REQ.filter(function(k){return (S[k]||'').toString().trim()}).length;tot=REQ.length;txt=f+'/'+tot+' wajib terisi'}
  var p=$('#prog');p.classList.toggle('warn',f<tot);$('#progt').textContent=txt;
  persist();
}
$('#judul').addEventListener('input',function(e){if(S.doc==='cv')S.cv.judul=e.target.value;else S.judul=e.target.value;persist()});


/* ---------- zoom ---------- */
var Z=.82;
function setZ(z){Z=Math.max(.3,Math.min(1.6,z));$('#page').style.zoom=Z;$('#zv').textContent=Math.round(Z*100)+'%'}
function fit(init){var w=$('#pv').clientWidth;if(!w){setZ(.82);return}var z=(w-56)/794;setZ(init?Math.min(.82,z):Math.min(1,z))}
$('#zo').addEventListener('click',function(){setZ(Z-.1)});
$('#zi').addEventListener('click',function(){setZ(Z+.1)});
$('#zf').addEventListener('click',function(){fit(false)});
window.addEventListener('resize',function(){if(window.innerWidth<=900)fit(false)});

/* ---------- font ---------- */
function renderFont(){
  var sz=$('#fsizes');sz.innerHTML='';
  [['s','15px','Kecil'],['m','24px','Sedang'],['l','38px','Besar']].forEach(function(a){
    var b=document.createElement('button');b.type='button';b.className='szb'+(S.size===a[0]?' on':'');b.setAttribute('aria-label','Ukuran '+a[2]);b.setAttribute('aria-pressed',S.size===a[0]);
    var sp=document.createElement('span');sp.style.fontSize=a[1];sp.textContent='A';b.appendChild(sp);
    b.addEventListener('click',function(){S.size=a[0];renderFont();update()});sz.appendChild(b);
  });
  var fl=$('#ffonts');fl.innerHTML='';var cur=S.font||tplDef().font;
  FONTS.forEach(function(f){
    var b=document.createElement('button');b.type='button';b.className='fb'+(cur===f[0]?' on':'');b.style.fontFamily=f[1];b.textContent=f[0];b.setAttribute('aria-pressed',cur===f[0]);
    b.addEventListener('click',function(){S.font=f[0];renderFont();update()});fl.appendChild(b);
  });
}
function fontMode(on){
  $('.left').classList.toggle('fontmode',on);$('#rb-ed').classList.toggle('on',!on);$('#rb-font').classList.toggle('on',on);
  if(on){document.body.classList.remove('pvmode');renderFont()}
  else if(window.innerWidth<=900){document.body.classList.add('pvmode');setTimeout(function(){fit(false)},30)}
}
$('#rb-font').addEventListener('click',function(){fontMode(true)});
$('#fontbtn').addEventListener('click',function(){fontMode(true)});
$('#rb-ed').addEventListener('click',function(){fontMode(false)});
$('#fdone').addEventListener('click',function(){fontMode(false)});

/* ---------- CV ---------- */
function cvURL(u){u=(u||'').trim();if(!u)return '';return /^https?:\/\//i.test(u)?u:'https://'+u}
function bl(t){return (t||'').split(/\r?\n/).map(function(x){return x.replace(/^\s*[-•*]\s*/,'').trim()}).filter(Boolean)}
function ul(t){var a=bl(t);return a.length?'<ul>'+a.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>':''}
function lr(l,r){return '<div class="l"><span>'+l+'</span><span>'+(r||'')+'</span></div>'}
function drp(it){var a=(it.start||'').trim(),b=(it.end||'').trim();return a&&b?a+' - '+b:(a||b)}
function csec(t,arr,fn){return arr.length?'<h2>'+esc(t)+'</h2>'+arr.map(fn).join(''):''}
function hasData(it){return Object.keys(it).some(function(k){return k!=='id'&&String(it[k]||'').trim()})}
function cvData(){var c=Object.assign({},S.cv);['edu','work','intern','org','skills','certs','custom'].forEach(function(k){c[k]=S.cv[k].filter(hasData)});return c}
function cvName(){return ((S.cv.first||'')+' '+(S.cv.last||'')).trim()}
var IC={ph:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',ml:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',in:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v6M8 7.5v.01M12 17v-6M12 13a3 3 0 0 1 6 0v4"/>',wb:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'};
function icoSvg(k){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+IC[k]+'</svg>'}
function cvKreatif(c,tp){
  var name=cvName(),J=function(a,x){return a.filter(function(v){return v&&String(v).trim()}).join(x)};
  var ini=name.split(/\s+/).map(function(w){return w.charAt(0)}).slice(0,2).join('').toUpperCase()||'CV';
  var h='<div class="lt cv cv-kr cv-'+tp+'" style="'+ltStyle()+'">';
  h+='<div class="kp">'+(c.photo?'<div class="pic" style="background-image:url('+esc(c.photo)+')"></div>':'<div class="pic ini">'+esc(ini)+'</div>')+'</div>';
  h+='<div class="kn"><h1>'+(name?esc(name):'<span class="ph">NAMA LENGKAP</span>')+'</h1></div>';
  var a='',dp=[];
  if((S.tempat||'').trim()||S.tgl){dp.push(['Tempat/Tgl. Lahir',J([S.tempat,fmt(S.tgl)],', ')]);if(S.jk)dp.push(['Jenis Kelamin',S.jk])}
  if(dp.length)a+='<h2>DATA PRIBADI</h2>'+dp.map(function(r){return '<div class="dp"><b>'+r[0]+'</b>'+esc(r[1])+'</div>'}).join('');
  var ks=[['ph',c.phone],['ml',c.email],['pin',c.addr],['in',cvURL(c.linkedin)],['wb',cvURL(c.web)]].filter(function(x){return x[1]&&x[1].trim()});
  if(ks.length)a+='<h2>KONTAK</h2>'+ks.map(function(x){return '<div class="ki">'+icoSvg(x[0])+'<span>'+esc(x[1].trim())+'</span></div>'}).join('');
  if(c.skills.length)a+='<h2>SKILL</h2>'+c.skills.map(function(it){return '<div class="ks"><b>'+esc(it.cat)+'</b>'+(it.list||'').split(/[,;\n]/).map(function(x){return x.trim()}).filter(Boolean).map(function(x){return '<div>&bull; '+esc(x)+'</div>'}).join('')+'</div>'}).join('');
  if(c.certs.length)a+='<h2>SERTIFIKASI</h2>'+c.certs.map(function(it){return '<div class="ks"><b>'+esc(it.name)+'</b><div>'+esc(J([it.issuer,it.number?'Nomor: '+it.number:'',it.date],', '))+'</div></div>'}).join('');
  var m='',sum=(c.summary||'').trim();
  if(sum)m+='<h2>PROFIL</h2><p class="sm">'+esc(sum).replace(/\n/g,'<br>')+'</p>';
  var sec=function(t,arr,fn){return arr.length?'<h2>'+t+'</h2>'+arr.map(fn).join(''):''};
  var ent=function(n){return function(it){return '<div class="e">'+lr('<b>'+esc(it[n])+'</b>','<b>'+esc(it.loc)+'</b>')+lr('<i>'+esc(it.role)+'</i>',esc(drp(it)))+ul(it.bullets)+'</div>'}};
  m+=sec('PENDIDIKAN',c.edu,function(it){return '<div class="e">'+lr('<b>'+esc(it.school)+'</b>','<b>'+esc(it.loc)+'</b>')+lr('<i>'+esc(J([it.degree,it.field],', '))+'</i>'+(it.gpa?' | IPK: '+esc(it.gpa):''),esc(drp(it)))+'</div>'});
  m+=sec('PENGALAMAN KERJA',c.work,ent('company'))+sec('RIWAYAT MAGANG',c.intern,ent('company'))+sec('ORGANISASI',c.org,ent('name'));
  c.custom.forEach(function(cs){if((cs.title||'').trim()||(cs.lines||'').trim())m+='<h2>'+esc((cs.title||'Bagian').toUpperCase())+'</h2><div class="e">'+ul(cs.lines)+'</div>'});
  return h+'<aside class="ka">'+a+'</aside><main class="km">'+m+'</main></div>';
}
function cvHTML(){
  var c=cvData(),name=cvName(),tp=c.tpl;
  if(CVT[tp].cat==='kreatif')return cvKreatif(c,tp);
  var J=function(a,x){return a.filter(function(v){return v&&String(v).trim()}).join(x)};
  var sep=tp==='columbia'?' &nbsp;&bull;&nbsp; ':' &nbsp;|&nbsp; ';
  var raw=[['ph',c.phone],['ml',c.email],['in',cvURL(c.linkedin)],['wb',cvURL(c.web)]].filter(function(x){return x[1]&&x[1].trim()});
  var addr=(c.addr||'').trim(),sum=(c.summary||'').trim();
  var sumH=sum?'<p class="sm">'+esc(sum).replace(/\n/g,'<br>')+'</p>':'';
  var nm=name?esc(name):'<span class="ph">NAMA LENGKAP</span>';
  var ph='<span class="ph">telepon | email | linkedin</span>';
  var simple=raw.map(function(x){return '<span class="lk">'+esc(x[1].trim())+'</span>'}).join(sep);
  var h='<div class="lt cv cv-'+tp+'" style="'+ltStyle()+'">';
  if(tp==='stanford'){
    var ico=icoSvg;
    h+='<h1>'+nm+'</h1>'+sumH;
    h+='<div class="ct">'+(raw.length?raw.map(function(x){return '<span class="ci">'+ico(x[0])+'<span class="lk">'+esc(x[1].trim())+'</span></span>'}).join(''):ph)+'</div>';
    if(addr)h+='<div class="ct"><span class="ci">'+ico('pin')+esc(addr)+'</span></div>';
    h+='<div class="hr"></div>';
  }else{
    h+='<h1>'+(tp==='columbia'?'- '+nm+' -':nm)+'</h1>';
    if(tp==='structura')h+='<div class="ct">'+((simple||addr)?J([simple,esc(addr)],sep):ph)+'</div>';
    else h+='<div class="ct">'+(simple||ph)+(addr?'<br>'+esc(addr):'')+'</div>';
    if(tp==='columbia')h+='<div class="hr"></div>';
    h+=sumH;
  }
  var sec=function(t,arr,fn,wrap){return arr.length?'<h2>'+esc(t)+'</h2>'+(wrap?'<div class="'+wrap+'">':'')+arr.map(fn).join('')+(wrap?'</div>':''):''};
  var dg=function(it){return J([it.degree,it.field],', ')};
  var dl=function(it){return esc(J([it.loc,drp(it)],' | '))};
  var dc=function(it){return esc(J([it.loc,drp(it)],', '))};
  var cp=function(it){var p=[];if((it.name||'').trim())p.push('<b>'+esc(it.name)+'</b>');if((it.issuer||'').trim())p.push(esc(it.issuer));if((it.number||'').trim())p.push('Nomor: '+esc(it.number));if((it.date||'').trim())p.push(esc(it.date));return p.join(', ')};
  var eduFn=function(it){return '<div class="e">'+lr('<b>'+esc(it.school)+'</b>','<b>'+esc(it.loc)+'</b>')+lr('<i>'+esc(dg(it))+'</i>'+(it.gpa?' | IPK: '+esc(it.gpa):''),esc(drp(it)))+'</div>'};
  var ent=function(it,n){return '<div class="e">'+lr('<b>'+esc(n)+'</b>','<b>'+esc(it.loc)+'</b>')+lr('<i>'+esc(it.role)+'</i>',esc(drp(it)))+ul(it.bullets)+'</div>'};
  var certFn=function(it){return '<div class="e">'+cp(it)+'</div>'};
  var tl='';
  if(tp==='structura'){
    eduFn=function(it){return '<div class="e"><div>'+J(['<b>'+esc(it.school)+'</b>',dg(it)?'<i>'+esc(dg(it))+'</i>':'',it.gpa?'IPK: '+esc(it.gpa):''],' | ')+'</div><div>'+dl(it)+'</div></div>'};
    ent=function(it,n){return '<div class="e"><div>'+J(['<b>'+esc(n)+'</b>',(it.role||'').trim()?'<i>'+esc(it.role)+'</i>':''],' | ')+'</div><div>'+dl(it)+'</div>'+ul(it.bullets)+'</div>'};
  }else if(tp==='stanford'){
    tl='tl';
    eduFn=function(it){return '<div class="e"><div>'+J(['<b>'+esc(it.school)+'</b>',dc(it)],', ')+'</div><div><b>'+esc(dg(it))+'</b>'+(it.gpa?' | IPK: '+esc(it.gpa):'')+'</div></div>'};
    ent=function(it,n){return '<div class="e"><div><b>'+esc(it.role)+'</b></div><div>'+J([esc(n),dc(it)],' | ')+'</div>'+ul(it.bullets)+'</div>'};
    certFn=function(it){return '<div class="e"><ul><li>'+cp(it)+'</li></ul></div>'};
  }
  h+=sec('PENDIDIKAN',c.edu,eduFn);
  h+=sec('PENGALAMAN KERJA',c.work,function(it){return ent(it,it.company)},tl);
  h+=sec('RIWAYAT MAGANG',c.intern,function(it){return ent(it,it.company)},tl);
  h+=sec('ORGANISASI',c.org,function(it){return ent(it,it.name)},tl);
  h+=sec('SKILL',c.skills,function(it){return '<div class="sk"><span>'+esc(it.cat)+'</span><span>'+esc(it.list)+'</span></div>'});
  h+=sec('SERTIFIKASI',c.certs,certFn);
  c.custom.forEach(function(cs){if((cs.title||'').trim()||(cs.lines||'').trim())h+='<h2>'+esc((cs.title||'Bagian').toUpperCase())+'</h2><div class="e">'+ul(cs.lines)+'</div>'});
  return h+'</div>';
}
function cvText(){
  var c=cvData(),L=[];L.push(cvName().toUpperCase());L.push([c.phone,c.email,c.linkedin,c.web].filter(function(x){return x&&x.trim()}).join(' | '));if((c.addr||'').trim())L.push(c.addr.trim());if((c.summary||'').trim())L.push('',c.summary.trim());
  function sc(t,arr,fn){if(arr.length){L.push('',t);arr.forEach(function(it){L.push.apply(L,fn(it))})}}
  var bu=function(t){return bl(t).map(function(x){return '- '+x})};
  sc('PENDIDIKAN',c.edu,function(it){return [[it.school,it.loc].filter(Boolean).join(', '),[[it.degree,it.field].filter(Boolean).join(', '),it.gpa?'IPK '+it.gpa:'',drp(it)].filter(Boolean).join(' | ')]});
  var wk=function(it){return [[it.company,it.loc].filter(Boolean).join(', '),[it.role,drp(it)].filter(Boolean).join(' | ')].concat(bu(it.bullets))};
  sc('PENGALAMAN KERJA',c.work,wk);sc('RIWAYAT MAGANG',c.intern,wk);
  sc('ORGANISASI',c.org,function(it){return [[it.name,it.loc].filter(Boolean).join(', '),[it.role,drp(it)].filter(Boolean).join(' | ')].concat(bu(it.bullets))});
  sc('SKILL',c.skills,function(it){return [it.cat+': '+it.list]});
  sc('SERTIFIKASI',c.certs,function(it){return [[it.name,it.issuer,it.number?'Nomor: '+it.number:'',it.date].filter(Boolean).join(', ')]});
  c.custom.forEach(function(cs){L.push('',(cs.title||'Bagian').toUpperCase());L.push.apply(L,bu(cs.lines))});
  return L.join('\n');
}
function cvDocx(d){
  var c=cvData(),tp=c.tpl,T=CVT[tp],font=S.font||T.font,sz=Math.round(T.pt*SCALE[S.size]*2),A=d.AlignmentType,R=d.TextRun,P=d.Paragraph,W=10206,BS=d.BorderStyle.SINGLE;
  var kr=T.cat==='kreatif';
  var acc=(tp==='biru'||tp==='structura'||kr)?cvAcc(tp).slice(1).toUpperCase():'000000';
  if(kr&&!S.font)font='Arial';
  var left=tp==='biru'||tp==='adelaide'||tp==='stanford'||kr;
  var al=left?A.LEFT:A.CENTER,ch=[];
  var J=function(a,x){return a.filter(function(v){return v&&String(v).trim()}).join(x)};
  var run=function(t,o){return new R(Object.assign({text:t||'',font:font,size:sz},o||{}))};
  var nm=cvName().toUpperCase();if(tp==='columbia')nm='- '+nm+' -';
  ch.push(new P({alignment:al,spacing:{after:60},children:[run(nm,{bold:true,size:Math.round(sz*2.1),color:acc!=='000000'?acc:undefined})]}));
  var parts=[c.phone,c.email,cvURL(c.linkedin),cvURL(c.web)].filter(function(x){return x&&x.trim()});
  var ct=parts.join(tp==='columbia'?'  \u2022  ':'  |  '),addr=(c.addr||'').trim(),sum=(c.summary||'').trim();
  var sumP=function(){if(sum)ch.push(new P(Object.assign({alignment:A.JUSTIFIED,spacing:{before:tp==='structura'?60:0,after:80},children:[run(sum)]},tp==='structura'?{shading:{type:d.ShadingType.CLEAR,color:'auto',fill:'F4F6FB'}}:{})))};
  var rule=tp==='columbia'?{bottom:{style:BS,size:6,color:'333333',space:4}}:(tp==='stanford'?{bottom:{style:BS,size:12,color:'D0D3D8',space:4}}:null);
  if(tp==='stanford')sumP();
  if(tp==='structura'){var one=J([ct,addr],'  |  ');if(one)ch.push(new P({alignment:al,spacing:{after:80},children:[run(one,{size:sz-2})]}))}
  else{
    if(ct)ch.push(new P({alignment:al,spacing:{after:20},children:[run(ct,{size:sz-2})]}));
    if(addr)ch.push(new P(Object.assign({alignment:al,spacing:{after:80},children:[run(addr,{size:sz-2})]},rule?{border:rule}:{})));
  }
  if(tp!=='stanford')sumP();
  var head=function(t){
    var o={keepNext:true,spacing:{before:200,after:80},children:[run(t,{bold:true,color:acc})]};
    if(tp==='columbia'){o.alignment=A.CENTER;o.border={top:{style:BS,size:6,color:'333333',space:2},bottom:{style:BS,size:6,color:'333333',space:2}}}
    else if(tp!=='adelaide'&&tp!=='stanford')o.border={bottom:{style:BS,size:8,color:acc,space:1}};
    ch.push(new P(o))};
  var lrp=function(l,r,bold,it,first){return new P({keepNext:true,tabStops:[{type:d.TabStopType.RIGHT,position:W}],spacing:{before:first?100:0,after:0},children:[run(l,{bold:bold,italics:it}),new R({children:[new d.Tab(),r||''],font:font,size:sz,bold:bold,italics:it})]})};
  var pp=function(kids,first){return new P({keepNext:true,spacing:{before:first?100:0,after:0},children:kids})};
  var bul=function(t){bl(t).forEach(function(x){ch.push(new P({bullet:{level:0},spacing:{after:0},children:[run(x)]}))})};
  if(c.edu.length){head('PENDIDIKAN');c.edu.forEach(function(it){
    var dg=J([it.degree,it.field],', ');
    if(tp==='structura'){var rest=J([dg,it.gpa?'IPK: '+it.gpa:''],' | '),k=[run(it.school,{bold:true})];if(rest)k.push(run(' | '+rest));ch.push(pp(k,true));ch.push(pp([run(J([it.loc,drp(it)],' | '))]))}
    else if(tp==='stanford'){var r=J([it.loc,drp(it)],', '),k2=[run(it.school,{bold:true})];if(r)k2.push(run(', '+r));ch.push(pp(k2,true));ch.push(pp([run(dg,{bold:true}),run(it.gpa?' | IPK: '+it.gpa:'')]))}
    else{ch.push(lrp(it.school,it.loc,true,false,true));ch.push(lrp(dg+(it.gpa?' | IPK: '+it.gpa:''),drp(it),false,true))}})}
  var ent=function(it,n){
    if(tp==='structura'){var k=[run(n,{bold:true})];if((it.role||'').trim()){k.push(run(' | '));k.push(run(it.role,{italics:true}))}ch.push(pp(k,true));ch.push(pp([run(J([it.loc,drp(it)],' | '))]))}
    else if(tp==='stanford'){ch.push(pp([run(it.role,{bold:true})],true));ch.push(pp([run(J([n,J([it.loc,drp(it)],', ')],' | '))]))}
    else{ch.push(lrp(n,it.loc,true,false,true));ch.push(lrp(it.role,drp(it),false,true))}
    bul(it.bullets)};
  var wk=function(title,arr,key){if(!arr.length)return;head(title);arr.forEach(function(it){ent(it,it[key])})};
  wk('PENGALAMAN KERJA',c.work,'company');wk('RIWAYAT MAGANG',c.intern,'company');wk('ORGANISASI',c.org,'name');
  if(c.skills.length){head('SKILL');c.skills.forEach(function(it){ch.push(new P({spacing:{after:30},children:[run(it.cat+': ',{bold:true}),run(it.list)]}))})}
  if(c.certs.length){head('SERTIFIKASI');c.certs.forEach(function(it){var p=[it.name,it.issuer,it.number?'Nomor: '+it.number:'',it.date].filter(function(x){return x&&String(x).trim()});ch.push(new P(Object.assign({spacing:{after:30},children:[run(p.join(', '))]},tp==='stanford'?{bullet:{level:0}}:{})))})}
  c.custom.forEach(function(cs){if((cs.title||'').trim()||(cs.lines||'').trim()){head((cs.title||'Bagian').toUpperCase());bul(cs.lines)}});
  var doc=new d.Document({creator:cvName()||'Pelamar',title:'CV',sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:850,bottom:850,left:850,right:850}}},children:ch}]});
  return d.Packer.toBlob(doc);
}

/* skor CV */
function cvScore(){
  var c=cvData(),pts=0,items=[];
  function chk(ok,pt,okT,tip){items.push({ok:ok,t:ok?okT:tip});if(ok)pts+=pt}
  var ents=c.work.concat(c.intern,c.org),nb=ents.reduce(function(a,it){return a+bl(it.bullets).length},0);
  var wc=(c.summary||'').trim().split(/\s+/).filter(Boolean).length;
  var dated=c.edu.concat(c.work,c.intern,c.org),allDates=dated.length>0&&dated.every(function(it){return (it.start||'').trim()});
  chk(!!cvName(),5,'Nama lengkap terisi','Isi nama lengkap');
  chk(!!(c.email.trim()&&c.phone.trim()),15,'Email dan telepon terisi','Lengkapi email dan nomor telepon');
  chk(!!(c.linkedin.trim()||c.web.trim()),5,'Ada tautan LinkedIn atau website','Tambahkan LinkedIn atau website portofolio');
  chk(wc>=25&&wc<=90,15,'Profil singkat ('+wc+' kata) sudah pas','Tulis profil 25 sampai 90 kata (sekarang '+wc+')');
  chk(c.edu.length>0,10,'Riwayat pendidikan ada','Tambahkan riwayat pendidikan');
  chk(c.work.length+c.intern.length>0,15,'Ada pengalaman kerja atau magang','Tambahkan pengalaman kerja atau magang');
  chk(nb>=3,10,'Pengalaman dijelaskan dengan poin ('+nb+' poin)','Tambahkan minimal 3 poin deskripsi pekerjaan (sekarang '+nb+')');
  chk(c.skills.length>0,10,'Bagian skill terisi','Tambahkan bagian skill');
  chk(c.certs.length+c.org.length>0,5,'Ada sertifikasi atau organisasi','Sertifikasi atau organisasi menambah nilai');
  chk(allDates,10,'Tanggal terisi di semua entri','Lengkapi tanggal mulai di setiap entri');
  return {pts:pts,items:items};
}
$('#scorebtn').addEventListener('click',function(){
  var r=cvScore(),b=$('#scorebody');b.innerHTML='';
  var big=document.createElement('div');big.style.cssText='display:flex;align-items:baseline;gap:6px;margin-bottom:10px';
  big.innerHTML='<span class="score" style="color:'+(r.pts>=80?'var(--ok)':r.pts>=55?'var(--amber)':'var(--bad)')+'">'+r.pts+'</span><span style="color:var(--mut)">/ 100</span>';b.appendChild(big);
  r.items.forEach(function(i){var d=document.createElement('div');d.className='chk '+(i.ok?'ok':'no');var m=document.createElement('b');m.textContent=i.ok?'✓':'!';var t=document.createElement('span');t.textContent=i.t;d.appendChild(m);d.appendChild(t);b.appendChild(d)});
  openM('#m-score');
});

/* editor CV */
var cvOpen='info',itemOpen={};
var ICO={user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',edu:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1 3 3 6 3s6-2 6-3v-5"/>',work:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',intern:'<path d="M5 21V4h9v17M14 9h5v12M9 8h1M9 12h1M9 16h1"/>',org:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2.5.6 4 2.3 4 5"/>',skills:'<path d="M14.5 6.5a4 4 0 0 0-5 5L3 18l3 3 6.5-6.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',certs:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'};
var WK=[['company','Perusahaan','text',0,'PT Maju Jaya'],['role','Posisi','text',1,'IT Support'],['loc','Lokasi','text',1,'Jakarta'],['start','Mulai','text',1,'Januari 2023'],['end','Selesai','text',1,'Sekarang'],['bullets','Deskripsi pekerjaan','tall',0,'Satu poin per baris']];
var FLD={
 edu:{title:'school',t:'Pendidikan',ico:'edu',add:'Tambah pendidikan',f:[['school','Nama institusi','text',0,'Universitas Contoh'],['degree','Jenjang','text',1,'S1'],['field','Jurusan','text',1,'Teknik Informatika'],['gpa','IPK','text',1,'3.50/4.00'],['loc','Lokasi','text',1,'Bekasi'],['start','Mulai','text',1,'Agustus 2018'],['end','Selesai','text',1,'Juli 2022']]},
 work:{title:'company',t:'Riwayat Pekerjaan',ico:'work',add:'Tambah pekerjaan',f:WK},
 intern:{title:'company',t:'Riwayat Magang',ico:'intern',add:'Tambah magang',f:WK},
 org:{title:'name',t:'Organisasi',ico:'org',add:'Tambah organisasi',f:[['name','Nama organisasi','text',0,'Himpunan Mahasiswa'],['role','Jabatan','text',1,'Anggota'],['loc','Lokasi','text',1,'Bekasi'],['start','Mulai','text',1,'2019'],['end','Selesai','text',1,'2020'],['bullets','Deskripsi kegiatan','tall',0,'Satu poin per baris']]},
 skills:{title:'cat',t:'Skills',ico:'skills',add:'Tambah kelompok skill',f:[['cat','Kategori','text',0,'Soft Skill'],['list','Daftar skill','tall',0,'Pisahkan dengan koma']]},
 certs:{title:'name',t:'Sertifikasi',ico:'certs',add:'Tambah sertifikasi',f:[['name','Nama sertifikat','text',0,'Network and Infrastructure'],['issuer','Penerbit','text',0,'BNSP'],['number','Nomor','text',1,'123456'],['date','Tanggal','text',1,'Juni 2025']]}
};
function el(tag,cls){var e=document.createElement(tag);if(cls)e.className=cls;return e}
function field(obj,prop,label,type,ph){
  var d=el('div','f'),id='fx'+(++uidc),l=el('label');l.htmlFor=id;l.textContent=label;
  var e=el(type==='area'||type==='tall'?'textarea':'input');e.id=id;if(type!=='area'&&type!=='tall')e.type=type||'text';if(type==='tall')e.style.minHeight='120px';
  e.value=obj[prop]||'';if(ph)e.placeholder=ph;
  e.addEventListener('input',function(){obj[prop]=e.value;update()});
  d.appendChild(l);d.appendChild(e);return d;
}
function rowOf(a,b){var r=el('div','row');r.appendChild(a);r.appendChild(b);return r}
function mkAcc(id,title,ico,count,fill){
  var a=el('div','acc'+(cvOpen===id?' open':'')),b=el('button');b.type='button';
  b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+ico+'</svg><span></span>'+(count==null?'':'<span class="bdg'+(count?'':' zero')+'">'+count+' items</span>')+'<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  b.children[1].textContent=title;
  var body=el('div','body');a.appendChild(b);a.appendChild(body);fill(body);
  b.addEventListener('click',function(){var was=a.classList.contains('open');$$('#f-cv .acc').forEach(function(x){x.classList.remove('open')});if(!was){a.classList.add('open');cvOpen=id}else cvOpen=''});
  return a;
}
function ibtn(txt,title,on,fn,cls){var b=el('button','ib'+(cls?' '+cls:''));b.type='button';b.textContent=txt;b.title=title;b.setAttribute('aria-label',title);b.disabled=!on;b.addEventListener('click',function(e){e.stopPropagation();fn()});return b}
function structural(fn){var sc=$('#scroll').scrollTop;fn();renderCV();update();$('#scroll').scrollTop=sc}
function itemCard(key,it,i,arr){
  var def=FLD[key],c=el('div','item'+(itemOpen[it.id]?' open':'')),h=el('div','ih');
  var t=el('button','it');t.type='button';t.textContent=(it[def.title]||'').trim()||'(Belum diisi)';
  t.addEventListener('click',function(){itemOpen[it.id]=!itemOpen[it.id];c.classList.toggle('open',!!itemOpen[it.id])});
  h.appendChild(t);
  h.appendChild(ibtn('▲','Naikkan',i>0,function(){structural(function(){var x=arr[i];arr[i]=arr[i-1];arr[i-1]=x})}));
  h.appendChild(ibtn('▼','Turunkan',i<arr.length-1,function(){structural(function(){var x=arr[i];arr[i]=arr[i+1];arr[i+1]=x})}));
  h.appendChild(ibtn('✕','Hapus',true,function(){structural(function(){arr.splice(i,1)})},'del'));
  var det=el('div','idet'),f=def.f,k=0;
  while(k<f.length){
    var a=f[k],b=f[k+1];
    if(a[3]&&b&&b[3]){det.appendChild(rowOf(field(it,a[0],a[1],a[2],a[4]),field(it,b[0],b[1],b[2],b[4])));k+=2}
    else{det.appendChild(field(it,a[0],a[1],a[2],a[4]));k++}
  }
  det.addEventListener('input',function(){t.textContent=(it[def.title]||'').trim()||'(Belum diisi)'});
  c.appendChild(h);c.appendChild(det);return c;
}
function secList(key){
  var def=FLD[key],arr=S.cv[key];
  return mkAcc(key,def.t,ICO[def.ico],arr.length,function(body){
    arr.forEach(function(it,i){body.appendChild(itemCard(key,it,i,arr))});
    var add=el('button','addit');add.type='button';add.textContent='+ '+def.add;
    add.addEventListener('click',function(){structural(function(){var o={};def.f.forEach(function(x){o[x[0]]=''});o.id=uid();arr.push(o);itemOpen[o.id]=true;cvOpen=key})});
    body.appendChild(add);
  });
}
/* ---------- sesuaikan foto ---------- */
var PH={img:null,z:1,ox:0,oy:0,rot:0,done:null,src:''};
function phDraw(cv,size,guide){
  var im=PH.img,x=cv.getContext('2d'),odd=PH.rot%2===1,rw=odd?im.height:im.width,rh=odd?im.width:im.height,base=size/Math.min(rw,rh)*PH.z;
  var mx=Math.max(0,(rw*base-size)/2)/size,my=Math.max(0,(rh*base-size)/2)/size;
  PH.ox=Math.max(-mx,Math.min(mx,PH.ox));PH.oy=Math.max(-my,Math.min(my,PH.oy));
  x.fillStyle='#fff';x.fillRect(0,0,size,size);
  x.save();x.translate(size/2+PH.ox*size,size/2+PH.oy*size);x.rotate(PH.rot*Math.PI/2);x.scale(base,base);x.drawImage(im,-im.width/2,-im.height/2);x.restore();
  if(guide){x.beginPath();x.rect(0,0,size,size);x.arc(size/2,size/2,size/2-4,0,Math.PI*2,true);x.fillStyle='rgba(0,0,0,.28)';x.fill('evenodd');
    x.beginPath();x.arc(size/2,size/2,size/2-4,0,Math.PI*2);x.strokeStyle='#fff';x.lineWidth=2;x.setLineDash([6,5]);x.stroke();x.setLineDash([])}
}
function phRender(){phDraw($('#pcv'),320,true)}
function openPhoto(src,done){
  var im=new Image();
  im.onload=function(){PH.img=im;PH.z=1;PH.ox=0;PH.oy=0;PH.rot=0;PH.done=done;PH.src=src;$('#pz').value=1;phRender();openM('#m-photo')};
  im.onerror=function(){toast('File foto tidak bisa dibaca.')};
  im.src=src;
}
function readPhotoFile(f,cb){
  var fr=new FileReader();
  fr.onload=function(){var im=new Image();im.onload=function(){var k=Math.min(1,800/Math.max(im.width,im.height)),c2=document.createElement('canvas');c2.width=Math.round(im.width*k);c2.height=Math.round(im.height*k);var g=c2.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c2.width,c2.height);g.drawImage(im,0,0,c2.width,c2.height);cb(c2.toDataURL('image/jpeg',.88))};im.onerror=function(){toast('File foto tidak bisa dibaca.')};im.src=fr.result};
  fr.readAsDataURL(f);
}
(function(){
  var cv=$('#pcv'),drag=null;
  cv.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY,ox:PH.ox,oy:PH.oy};cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'});
  cv.addEventListener('pointermove',function(e){if(!drag||!PH.img)return;var r=cv.getBoundingClientRect();PH.ox=drag.ox+(e.clientX-drag.x)/r.width;PH.oy=drag.oy+(e.clientY-drag.y)/r.height;phRender()});
  var end=function(){drag=null;cv.style.cursor='grab'};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  $('#pz').addEventListener('input',function(){PH.z=parseFloat(this.value);phRender()});
  cv.addEventListener('wheel',function(e){e.preventDefault();var z=Math.max(1,Math.min(3,PH.z+(e.deltaY<0?.08:-.08)));PH.z=z;$('#pz').value=z;phRender()},{passive:false});
  $('#prot').addEventListener('click',function(){PH.rot=(PH.rot+1)%4;PH.ox=0;PH.oy=0;phRender()});
  $('#pok').addEventListener('click',function(){var o=document.createElement('canvas');o.width=o.height=360;phDraw(o,360,false);var out=o.toDataURL('image/jpeg',.88);$('#m-photo').classList.remove('on');if(PH.done)PH.done(out,PH.src)});
})();
function renderCV(){
  var box=$('#f-cv'),c=S.cv;box.innerHTML='';
  var ib=el('div','impbar'),it=el('span');it.textContent='Sudah punya CV? Unggah PDF atau Word, isinya dibaca otomatis dan dipindahkan ke template yang dipilih.';
  var ibb=el('button','btn sm');ibb.type='button';ibb.id='impbtn';ibb.textContent='Impor dari CV lama';ibb.addEventListener('click',function(){if(window.LMImport)window.LMImport.open()});
  ib.appendChild(it);ib.appendChild(ibb);box.appendChild(ib);
  box.appendChild(mkAcc('info','Informasi Pribadi',ICO.user,null,function(body){
    var emp=!(c.first+c.last+c.email+c.phone+c.addr).trim()&&(S.nama||'').trim();
    if(emp){var pf=el('button','btn sm');pf.type='button';pf.style.marginTop='14px';pf.textContent='Isi dari data surat lamaran';pf.addEventListener('click',function(){var n=(S.nama||'').trim().split(/\s+/);c.first=n.shift()||'';c.last=n.join(' ');c.email=S.email||'';c.phone=S.hp||'';c.addr=S.alamat||'';structural(function(){})});body.appendChild(pf)}
    var pw=el('div','f'),pl=el('label');pl.textContent='Foto (opsional, dipakai template Kreatif)';pw.appendChild(pl);
    var pb=el('div','btns');pb.style.marginTop='6px';
    var up=el('button','btn sm');up.type='button';up.textContent=c.photo?'Ganti foto':'Unggah foto';
    var fi=el('input');fi.type='file';fi.accept='image/*';fi.hidden=true;
    up.addEventListener('click',function(){fi.click()});
    var applyPh=function(out,src){c.photo=out;c.photoSrc=src;structural(function(){})};
    fi.addEventListener('change',function(){var f=fi.files&&fi.files[0];fi.value='';if(!f)return;readPhotoFile(f,function(src){openPhoto(src,applyPh)})});
    pb.appendChild(up);
    if(c.photo){var ad=el('button','btn sm');ad.type='button';ad.textContent='Sesuaikan';ad.addEventListener('click',function(){openPhoto(c.photoSrc||c.photo,applyPh)});pb.appendChild(ad);var dl=el('button','btn sm');dl.type='button';dl.textContent='Hapus';dl.addEventListener('click',function(){c.photo='';c.photoSrc='';structural(function(){})});pb.appendChild(dl)}
    pb.appendChild(fi);pw.appendChild(pb);body.appendChild(pw);
    body.appendChild(rowOf(field(c,'first','Nama Depan','text','Budi'),field(c,'last','Nama Belakang','text','Santoso')));
    body.appendChild(field(c,'addr','Alamat','area','Kota, provinsi'));
    body.appendChild(rowOf(field(c,'email','Email','email','nama@email.com'),field(c,'phone','Nomor Telepon','tel','08xxxxxxxxxx')));
    body.appendChild(rowOf(field(c,'linkedin','LinkedIn URL','text','linkedin.com/in/username'),field(c,'web','Website URL','text','websiteanda.com')));
    body.appendChild(field(c,'summary','Profil/Objektif','tall','Ringkasan 2 sampai 4 kalimat tentang keahlian dan tujuan karier Anda'));
  }));
  ['edu','work','intern','org','skills','certs'].forEach(function(k){box.appendChild(secList(k))});
  c.custom.forEach(function(cs,i){
    box.appendChild(mkAcc('c'+cs.id,cs.title||'Bagian baru',ICO.star,bl(cs.lines).length,function(body){
      body.appendChild(field(cs,'title','Judul bagian','text','cth: Proyek, Penghargaan'));
      body.appendChild(field(cs,'lines','Isi (satu poin per baris)','tall'));
      var del=el('button','btn sm');del.type='button';del.style.marginTop='12px';del.textContent='Hapus bagian ini';del.addEventListener('click',function(){structural(function(){c.custom.splice(i,1)})});body.appendChild(del);
    }));
  });
  var ad=el('div','addsec'),inp=el('input');inp.placeholder='Nama bagian baru (cth: Proyek)';inp.maxLength=40;inp.setAttribute('aria-label','Nama bagian baru');
  var bt=el('button','btn');bt.type='button';bt.textContent='+ Tambah Bagian';
  var go=function(){var t=inp.value.trim();if(!t){toast('Isi nama bagian dulu.');return}structural(function(){var o={id:uid(),title:t,lines:''};c.custom.push(o);cvOpen='c'+o.id})};
  bt.addEventListener('click',go);inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go()}});
  ad.appendChild(inp);ad.appendChild(bt);box.appendChild(ad);
}
/* ---------- impor CV lama: hasil LMCVImport.parse -> S.cv ---------- */
var IMPF={edu:['school','degree','field','gpa','loc','start','end'],work:['company','role','loc','start','end','bullets'],intern:['company','role','loc','start','end','bullets'],org:['name','role','loc','start','end','bullets'],skills:['cat','list'],certs:['name','issuer','number','date']};
var IMPK={edu:['school','start'],work:['company','role','start'],intern:['company','role','start'],org:['name','role'],skills:['cat'],certs:['name']};
function importCV(p,opt){
  opt=opt||{};var c=S.cv,P=p.personal||{},merge=opt.mode==='merge',low=function(x){return String(x||'').trim().toLowerCase()};
  ['first','last','addr','email','phone','linkedin','web','summary'].forEach(function(k){var v=(P[k]||'').trim();if(!v)return;if(!merge||!(c[k]||'').trim())c[k]=v});
  Object.keys(IMPF).forEach(function(k){
    var src=(p[k]||[]).map(function(x){var o={};IMPF[k].forEach(function(f){o[f]=x[f]||''});return mk(o)});
    if(!merge){c[k]=src;return}
    var seen={};c[k].forEach(function(x){seen[IMPK[k].map(function(f){return low(x[f])}).join('|')]=1});
    src.forEach(function(x){var key=IMPK[k].map(function(f){return low(x[f])}).join('|');
      if(!seen[key]){seen[key]=1;c[k].push(x);return}
      if(k==='skills'){var ex=c[k].filter(function(y){return low(y.cat)===low(x.cat)})[0];if(ex){var have=ex.list.split(',').map(low);x.list.split(',').forEach(function(it){if(it.trim()&&have.indexOf(low(it))<0)ex.list+=', '+it.trim()})}}
    });
  });
  var cs=(p.custom||[]).map(function(x){return mk({title:x.title||'',lines:x.lines||''})});
  if(!merge)c.custom=cs;else cs.forEach(function(x){if(!c.custom.some(function(y){return low(y.title)===low(x.title)}))c.custom.push(x)});
  if(opt.tpl&&CVT[opt.tpl])c.tpl=opt.tpl;
  if(opt.letter){
    var nm=((P.first||'')+' '+(P.last||'')).trim(),ed=(p.edu||[])[0],pe=ed?((ed.degree||'')+' '+(ed.field||'')).trim():'';
    var L={nama:nm,email:P.email,hp:P.phone,alamat:P.addr,tempat:P.tempat,tgl:P.tgl,jk:P.jk,status:P.status,pend:pe};
    Object.keys(L).forEach(function(k){if(L[k]&&!(S[k]||'').trim())S[k]=L[k]});
    if(P.jk)S.jk=S.jk||P.jk;
  }
  cvOpen='info';itemOpen={};
  renderCV();fillForm();renderTplCards();update();
}
function resetDoc(sample){
  if(S.doc==='cv'){var t=S.cv.tpl,col=S.cv.color;S.cv=sample?cvSample():cvBlank();S.cv.tpl=t;S.cv.color=col;renderCV();fillForm();update();return}
  var keep={cv:S.cv,doc:S.doc,font:S.font,size:S.size,tpl:S.tpl,ttd:sample?S.ttd:''};
  load(sample?SAMPLE():BLANK());for(var k in keep)S[k]=keep[k];
  fillForm();renderLamp();renderSig();update();
}
function setDoc(d){
  S.doc=d;
  $('#f-surat').hidden=d!=='surat';$('#f-cv').hidden=d!=='cv';
  $$('.docsw button').forEach(function(b){var on=b.dataset.doc===d;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  $('#scorebtn').hidden=d!=='cv';
  if(d==='cv')renderCV();
  fillForm();renderTplCards();renderFont();update();
}
$$('.docsw button').forEach(function(b){b.addEventListener('click',function(){setDoc(b.dataset.doc);$('#scroll').scrollTop=0})});

/* ---------- mobile tabs ---------- */
$('#t1').addEventListener('click',function(){$('.left').classList.remove('fontmode');$('#rb-ed').classList.add('on');$('#rb-font').classList.remove('on');document.body.classList.remove('pvmode')});
$('#t2').addEventListener('click',function(){document.body.classList.add('pvmode');setTimeout(function(){fit(false)},30)});

/* ---------- modal & toast ---------- */
var tt;function toast(m){var t=$('#toast'),busy=/…$/.test(m);t.textContent=m;t.classList.toggle('busy',busy);t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on','busy')},busy?30000:3200)}
function openM(id){$(id).classList.add('on')}
$$('.modal').forEach(function(m){m.addEventListener('click',function(e){if(e.target===m||e.target.hasAttribute('data-close'))m.classList.remove('on')})});

/* ---------- template ---------- */
function cvMiniK(k,fam){
  var ac=cvAcc(k),tn=mixW(ac,.88),D='#3b3b3d';
  var C={ksamping:['acc'],kbanner:['gray','band'],kpil:['tint'],kgaris:['none'],kcharcoal:['dark'],kpanel:['acc'],kcapsule:['none','cap'],kfoto:['acc','full'],kpastel:['dark','tint'],kbata:['acc'],kdual:['dark','right'],kblok:['none','bg'],kserif:['none'],kbar2:['none','top'],ktimeline:['none','tl']}[k]||['none'];
  var sd=C[0],ex=C[1],bg={acc:ac,tint:tn,dark:D,gray:'#f1f2f4',none:'transparent'}[sd],on=sd==='acc'||sd==='dark',lc=on?'#fff8':'#cfd3d9';
  var L=function(w,st){return '<div style="height:3px;border-radius:2px;margin:3px 0;width:'+w+'%;'+(st||'background:#cfd3d9')+'"></div>'};
  var cir=function(c,sz){return '<div style="width:'+(sz||16)+'px;height:'+(sz||16)+'px;border-radius:50%;background:'+c+';margin:2px auto 5px"></div>'};
  var hasHd=ex==='band'||ex==='tint'||ex==='cap',hd='';
  if(ex==='band')hd='<div style="grid-column:1/-1;background:'+ac+';height:20px;display:flex;align-items:center;padding:0 5px;gap:5px"><div style="width:12px;height:12px;border-radius:50%;background:#fff6"></div><div style="height:4px;width:50%;background:#fff;border-radius:2px"></div></div>';
  if(ex==='tint')hd='<div style="grid-column:1/-1;background:'+tn+';height:20px;display:flex;align-items:center;padding:0 5px;gap:5px"><div style="width:12px;height:12px;border-radius:50%;background:'+ac+'"></div><div style="height:4px;width:50%;background:#555;border-radius:2px"></div></div>';
  if(ex==='cap')hd='<div style="grid-column:1/-1;margin:3px;background:'+ac+';border-radius:9px;height:14px;display:flex;align-items:center;padding:0 5px;gap:4px"><div style="width:9px;height:9px;border-radius:50%;background:#fff7"></div><div style="height:3px;width:50%;background:#fff;border-radius:2px"></div></div>';
  var pre=ex==='right'?'<div style="height:8px;background:'+ac+';margin:-4px -5px 4px"></div>':'';
  var main='<div style="padding:4px 5px 0;'+(ex==='tl'?'border-left:1px solid #bbb;margin-left:3px':'')+'">'+pre+L(70,'background:'+(k==='kbar2'||k==='ktimeline'||k==='kpanel'?'#444':ac)+';height:5px')+L(100)+L(90)+L(100,'background:'+ac+';height:2px;margin-top:6px')+L(95)+L(80)+L(100,'background:'+ac+';height:2px;margin-top:6px')+L(90)+'</div>';
  var top=hasHd?'':(ex==='full'?'<div style="height:22px;background:#fff6;margin:-6px -4px 5px"></div>':cir(on?'#fff7':(sd==='tint'?ac:tn)));
  var side='<div style="background:'+bg+';grid-row:'+(hasHd?'2':'1/3')+';padding:6px 4px">'+top+L(80,'background:'+lc)+L(60,'background:'+lc)+L(75,'background:'+lc)+'</div>';
  return '<div class="mini" style="padding:0;font-family:'+fam+';display:grid;grid-template-columns:34% 1fr;grid-template-rows:auto 1fr;'+(ex==='bg'?'background:#f3f3f5;':'')+(ex==='top'?'border-top:3px solid '+ac+';':'')+'">'+hd+side+main+'</div>';
}
function cvMini(k,fam){
  if(CVT[k].cat==='kreatif')return cvMiniK(k,fam);
  var L=function(t,st){return '<div'+(st?' style="'+st+'"':'')+'>'+t+'</div>'};
  var o='<div class="mini" style="font-family:'+fam+'">';
  if(k==='adelaide')return o+L('NAMA LENGKAP','font-weight:700;font-size:9px')+L('telepon | email | linkedin')+L('PENDIDIKAN','font-weight:700;margin-top:5px')+L('Universitas …')+L('PENGALAMAN','font-weight:700;margin-top:3px')+L('• Deskripsi pekerjaan')+'</div>';
  if(k==='structura'){var b='#4466b0';return o+L('NAMA LENGKAP','text-align:center;font-weight:700;font-size:9px;color:'+b)+L('telepon | email','text-align:center')+L('Ringkasan profil singkat…','background:#eef1f8;padding:1px 2px;margin-top:2px')+L('PENDIDIKAN','font-weight:700;color:'+b+';border-bottom:1px solid '+b+';margin-top:3px')+L('Universitas …')+L('PENGALAMAN','font-weight:700;color:'+b+';border-bottom:1px solid '+b+';margin-top:3px')+L('• Deskripsi pekerjaan')+'</div>'}
  if(k==='columbia'){var bx='border-top:1px solid #555;border-bottom:1px solid #555;text-align:center;font-weight:700;margin-top:3px';return o+L('- NAMA LENGKAP -','text-align:center;font-weight:700;font-size:9px')+L('telepon • email','text-align:center;border-bottom:1px solid #555')+L('PENDIDIKAN',bx)+L('Universitas …')+L('PENGALAMAN',bx)+L('• Deskripsi pekerjaan')+'</div>'}
  if(k==='stanford')return o+L('NAMA LENGKAP','font-weight:700;font-size:9px')+L('Ringkasan profil singkat…')+L('telepon · email','border-bottom:1px solid #ccc;margin-bottom:3px')+L('PENGALAMAN','font-weight:700')+L('<span style="color:#aaa">●</span> Posisi','border-left:1px solid #bbb;padding-left:3px;margin-left:1px')+L('• Deskripsi pekerjaan','border-left:1px solid #bbb;padding-left:3px;margin-left:1px')+'</div>';
  var bl=k==='biru',al=bl?'left':'center',cl=bl?'#1a5fd0':'#000';
  return o+L('NAMA LENGKAP','text-align:'+al+';font-weight:700;font-size:9px;color:'+cl)+L('email | telepon','text-align:'+al)+L('PENDIDIKAN','font-weight:700;color:'+cl+';border-bottom:1px solid '+cl+';margin-top:4px')+L('Universitas …')+L('PENGALAMAN','font-weight:700;color:'+cl+';border-bottom:1px solid '+cl+';margin-top:3px')+L('• Deskripsi pekerjaan')+'</div>';
}
var tplFilter='all';
function renderTplBar(){
  var cv=S.doc==='cv';$('#tbar').hidden=!cv;$('#tnote').hidden=true;if(!cv)return;
  var ch=$('#tchips');ch.innerHTML='';
  [['all','Semua'],['ats','ATS-Friendly'],['kreatif','Kreatif']].forEach(function(x){var b=el('button','chip'+(tplFilter===x[0]?' on':''));b.type='button';b.textContent=x[1];b.addEventListener('click',function(){tplFilter=x[0];renderTplCards()});ch.appendChild(b)});
  var sw=$('#tsws');sw.innerHTML='';var kr=tplFilter==='kreatif';sw.hidden=!kr;$('#tnote').hidden=!kr;
  SW.forEach(function(col){var b=el('button','sw'+(S.cv.color===col?' on':''));b.type='button';b.style.background=col;b.setAttribute('aria-label','Warna '+col);b.addEventListener('click',function(){S.cv.color=col;renderTplCards();update()});sw.appendChild(b)});
}
function renderTplCards(){
  var cv=S.doc==='cv',box=$('#tpls');box.innerHTML='';var src=cv?CVT:TPL,cur=cv?S.cv.tpl:S.tpl;renderTplBar();
  Object.keys(src).filter(function(k){return !cv||tplFilter==='all'||CVT[k].cat===tplFilter}).forEach(function(k){
    var b=document.createElement('button');b.type='button';b.className='tp'+(cur===k?' on':'');
    var fam=cv?TFAMC[k]:TFAM[k],mini;
    if(cv){mini=cvMini(k,fam);
    }else{
      mini='<div class="mini" style="font-family:'+fam+'"><div style="text-align:right">Kota, 1 Januari</div><div>Kepada Yth.</div><div>Penerima</div><br><div style="'+(TPL[k].ind?'text-indent:8px':'')+'">Sehubungan dengan informasi yang saya peroleh bahwa di perusahaan…</div><div style="margin-top:3px;color:#999">Nama &nbsp;&nbsp;&nbsp;: …<br>Alamat : …</div></div>';
    }
    b.innerHTML=mini+'<b>'+src[k].n+'</b><small>'+src[k].d+'</small>';
    b.addEventListener('click',function(){if(cv)S.cv.tpl=k;else S.tpl=k;S.font='';renderTplCards();renderFont();update()});
    box.appendChild(b);
  });
}
$('#tplbtn').addEventListener('click',function(){if(S.doc==='cv')tplFilter=CVT[S.cv.tpl].cat;renderTplCards();openM('#m-tpl')});

/* ---------- contoh & reset ---------- */
$('#contoh').addEventListener('click',function(){resetDoc(true);toast('Data contoh dimuat. Ganti dengan data Anda.')});
var armed=false;
$('#reset').addEventListener('click',function(){
  var b=$('#reset');
  if(!armed){armed=true;b.textContent='Yakin? Klik lagi';setTimeout(function(){armed=false;b.textContent='Kosongkan'},3000);return}
  armed=false;b.textContent='Kosongkan';resetDoc(false);toast('Semua isian dikosongkan.');
});

/* ---------- tanda tangan ---------- */
function renderSig(){var b=$('#sigbox');b.innerHTML='';if(S.ttd){var i=document.createElement('img');i.src=S.ttd;i.alt='Tanda tangan';b.appendChild(i)}else{var s=document.createElement('span');s.textContent='Belum ada tanda tangan';b.appendChild(s)}}
var cv=$('#cv'),cx=cv.getContext('2d'),drawing=false,drew=false;
function cpos(e){var r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}}
cx.lineWidth=3.2;cx.lineCap='round';cx.lineJoin='round';
cv.addEventListener('pointerdown',function(e){drawing=true;drew=true;cv.setPointerCapture(e.pointerId);var p=cpos(e);cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(p.x+.1,p.y+.1);cx.stroke()});
cv.addEventListener('pointermove',function(e){if(!drawing)return;var p=cpos(e);cx.lineTo(p.x,p.y);cx.stroke()});
['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){drawing=false})});
function clearCv(){cx.clearRect(0,0,cv.width,cv.height);drew=false}
$('#cvclear').addEventListener('click',clearCv);
function trim(c){
  var x=c.getContext('2d'),w=c.width,h=c.height,d=x.getImageData(0,0,w,h).data,x0=w,y0=h,x1=0,y1=0,f=false;
  for(var y=0;y<h;y++)for(var i=0;i<w;i++){if(d[(y*w+i)*4+3]>20){f=true;if(i<x0)x0=i;if(i>x1)x1=i;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(!f)return null;var pad=6;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(w-1,x1+pad);y1=Math.min(h-1,y1+pad);
  var o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);return o.toDataURL('image/png');
}
$('#sigdraw').addEventListener('click',function(){clearCv();openM('#m-sig')});
$('#cvok').addEventListener('click',function(){var u=drew?trim(cv):null;if(!u){toast('Gambar tanda tangan dulu.');return}S.ttd=u;renderSig();update();$('#m-sig').classList.remove('on')});
$('#sigdel').addEventListener('click',function(){S.ttd='';renderSig();update()});
$('#sigup').addEventListener('click',function(){$('#sigfile').click()});
$('#sigfile').addEventListener('change',function(e){
  var f=e.target.files[0];e.target.value='';if(!f)return;
  var fr=new FileReader();
  fr.onload=function(){var im=new Image();im.onload=function(){
    var sc=Math.min(1,600/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);
    var x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);
    var id=x.getImageData(0,0,c.width,c.height),d=id.data;
    for(var i=0;i<d.length;i+=4){var l=.299*d[i]+.587*d[i+1]+.114*d[i+2];if(l>225)d[i+3]=0;else if(l>150)d[i+3]=Math.round((225-l)/75*255)}
    x.putImageData(id,0,0);var u=trim(c);
    if(!u){toast('Gambar tidak terbaca. Coba foto yang lebih jelas.');return}
    S.ttd=u;renderSig();update();toast('Tanda tangan ditambahkan.');
  };im.onerror=function(){toast('File gambar tidak valid.')};im.src=fr.result};
  fr.readAsDataURL(f);
});

/* ---------- unduh ---------- */
function fname(ext){var n=(S.doc==='cv'?(S.cv.first+' '+S.cv.last):(S.nama||'')).replace(/[^\p{L}\p{N} ]/gu,'').replace(/\s+/g,' ').trim();return (S.doc==='cv'?'CV':'Surat Lamaran')+(n?' - '+n:'')+'.'+ext}
function missing(){var lab={nama:'Nama',tempat:'Tempat lahir',tgl:'Tanggal lahir',pend:'Pendidikan',email:'Email',hp:'Telepon',alamat:'Alamat',posisi:'Posisi',penerima:'Penerima',kota:'Tempat surat',tglSurat:'Tanggal surat'};return Object.keys(lab).filter(function(k){return !(S[k]||'').trim()}).map(function(k){return lab[k]})}
function cvMissing(){var c=cvData(),o=[];if(!(c.first+c.last).trim())o.push('Nama');if(!c.email.trim())o.push('Email');if(!c.phone.trim())o.push('Telepon');if(!c.addr.trim())o.push('Alamat');if(!c.summary.trim())o.push('Profil');if(!c.edu.length)o.push('Pendidikan');if(!c.work.length&&!c.intern.length)o.push('Pengalaman');return o}
function warnMissing(){var m=S.doc==='cv'?cvMissing():missing();if(m.length)toast('Perhatian, belum diisi: '+m.slice(0,4).join(', ')+(m.length>4?' dan '+(m.length-4)+' lainnya':'')+'.');return m.length}
var DL=null;
function showDl(){$$('#dd button[hidden]').forEach(function(b){b.hidden=false})}
if(window.claude&&window.claude.use){window.claude.use('downloads').then(function(d){if(d){DL=d;showDl()}}).catch(function(){})}
else{ /* dijalankan lokal: unduh langsung lewat browser */
  DL={save:function(o){return new Promise(function(res){var b=o.data instanceof Blob?o.data:new Blob([o.data],{type:'text/html;charset=utf-8'});var u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=o.filename;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);res()})}};
  showDl();
}
$('#dlbtn').addEventListener('click',function(e){e.stopPropagation();$('#dd').classList.toggle('on')});
document.addEventListener('click',function(){$('#dd').classList.remove('on')});
function saveFile(name,data){return DL.save({filename:name,data:data}).then(function(){toast('File disimpan: '+name)}).catch(function(err){if(err&&err.code==='declined')return;toast('Gagal menyimpan file ('+(err&&err.code||'error')+').')})}
$('#dl-html').addEventListener('click',function(){
  warnMissing();
  var css=$('#lcss').textContent;
  var html='<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>'+esc(fname('').replace(/\.$/,''))+'</title><link href="'+GF+'" rel="stylesheet"><style>@page{size:A4;margin:0}body{margin:0;background:#fff}.page{width:210mm;min-height:297mm;box-sizing:border-box;padding:'+(S.doc==='cv'?(isKr()?'0':'13mm 15mm'):'22mm 24mm 22mm 28mm')+';margin:0 auto}'+css+'@media screen{body{background:#e8ebef}.page{background:#fff;margin:16px auto;box-shadow:0 2px 14px rgba(0,0,0,.15)}}</style></head><body><div class="page">'+docHTML()+'</div></body></html>';
  saveFile(fname('html'),html);
});
var GF='https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Open+Sans:wght@400;700&family=Roboto:wght@400;700&family=Montserrat:wght@400;700&family=Poppins:wght@400;500;700&family=Saira:wght@400;700&display=swap';
function plainText(){
  var L=[];var tgl=fmt(S.tglSurat);
  L.push(((S.kota||'')+(S.kota?', ':'')+tgl).trim(),'','Kepada Yth.',S.penerima||'',S.lokasi||'Di tempat','','Dengan Hormat,','',
   'Sehubungan dengan informasi yang saya peroleh bahwa di perusahaan Bapak/Ibu sedang membuka lowongan pekerjaan, maka untuk itu saya yang bertanda tangan di bawah ini:','',
   'Nama               : '+(S.nama||''),'Tempat/Tgl. Lahir  : '+[S.tempat,fmt(S.tgl)].filter(Boolean).join(', '),'Jenis Kelamin      : '+S.jk,'Status Pernikahan  : '+S.status,'Pendidikan Terakhir: '+(S.pend||''),'Alamat             : '+(S.alamat||''),'Telepon (HP)       : '+(S.hp||''),'Email              : '+(S.email||''),'',
   'Dengan ini saya mengajukan permohonan kepada Bapak/Ibu, kiranya dapat menerima saya sebagai karyawan pada posisi '+(S.posisi||'……')+' di perusahaan Bapak/Ibu.','');
  var it=lampItems();if(it.length){L.push('Sebagai bahan pertimbangan Bapak/Ibu bersama ini saya lampirkan:');it.forEach(function(n,i){L.push((i+1)+'. '+n)});L.push('')}
  L.push('Demikian Surat Lamaran Kerja ini saya buat dengan sebenar-benarnya, besar harapan saya untuk dapat diterima di perusahaan Bapak/Ibu.','','Hormat Saya,','','','( '+(S.nama||'')+' )');
  return L.join('\n');
}
$('#dl-copy').addEventListener('click',function(){
  var t=S.doc==='cv'?cvText():plainText();
  var ok=function(){toast('Teks surat disalin.')};
  var fail=function(){var ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')?ok():toast('Gagal menyalin.')}catch(e){toast('Gagal menyalin.')}ta.remove()};
  try{navigator.clipboard.writeText(t).then(ok,fail)}catch(e){fail()}
});
function loadLib(srcs,test){return new Promise(function(res,rej){if(test())return res();var i=0;(function next(){if(i>=srcs.length)return rej(new Error('lib'));var s=document.createElement('script');s.src=srcs[i++];s.onload=function(){test()?res():next()};s.onerror=function(){s.remove();next()};document.head.appendChild(s)})()})}
$('#dl-pdf').addEventListener('click',function(){
  warnMissing();toast('Membuat PDF…');
  var host,cuts=[];
  Promise.all([
    loadLib(['html2canvas.min.js','https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'],function(){return window.html2canvas}),
    loadLib(['jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'],function(){return window.jspdf&&window.jspdf.jsPDF})
  ]).then(function(){
    host=document.createElement('div');
    host.style.cssText='position:fixed;left:-10000px;top:0;width:794px;min-height:1123px;box-sizing:border-box;padding:'+pagePad()+';background:#fff;color:#000';
    host.innerHTML=docHTML();document.body.appendChild(host);
    var fam=S.font||tplDef().font;
    return (document.fonts&&document.fonts.load?Promise.all([document.fonts.load('16px "'+fam+'"'),document.fonts.load('700 16px "'+fam+'"')]):Promise.resolve()).catch(function(){});
  }).then(function(){return document.fonts&&document.fonts.ready}).then(function(){
    var hb=host.getBoundingClientRect();
    cuts=[].map.call(host.querySelectorAll('li,p,.e,.l,.sk,h2,tr,.sig'),function(e){var r=e.getBoundingClientRect();return {t:r.top-hb.top,b:r.bottom-hb.top,h:e.tagName==='H2'}});
    return window.html2canvas(host,{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false});
  }).then(function(cv){
    var pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'p',compress:true});
    var K=cv.width/794,H=1123,BOT=44,TOP=44,total=cv.height/K,ph=Math.round(cv.width*297/210),y=0,pg=0;
    while(pg<30){
      var cap=H-BOT-(pg?TOP:0),end=y+cap;
      if(total-y<=H-(pg?TOP:0)){end=total}
      else{
        var cr=cuts.filter(function(c){return c.t>y+cap*.35&&c.t<end&&c.b>end});
        if(cr.length)end=Math.max.apply(null,cr.map(function(c){return c.t}));
        var orp=cuts.filter(function(c){return c.h&&c.t>y+cap*.35&&c.b>end-34&&c.b<=end+1});
        if(orp.length)end=Math.min.apply(null,orp.map(function(c){return c.t}).concat([end]));
        if(end<=y+10)end=y+cap;
      }
      var c=document.createElement('canvas');c.width=cv.width;c.height=ph;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,ph);
      var sy=Math.round(y*K),sh=Math.min(cv.height-sy,Math.round((end-y)*K));
      x.drawImage(cv,0,sy,cv.width,sh,0,pg?Math.round(TOP*K):0,cv.width,sh);
      if(pg)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',0.95),'JPEG',0,0,210,297,undefined,'FAST');
      pg++;if(end>=total-.5)break;y=end;
    }
    host.remove();host=null;
    pdf.setProperties({title:S.doc==='cv'?'CV':'Surat Lamaran Kerja'});
    return pdf.output('blob');
  }).then(function(blob){return saveFile(fname('pdf'),blob)}).catch(function(){if(host)host.remove();toast('Gagal membuat PDF. Coba unduh Word atau HTML siap cetak.')});
});
function loadDocx(){
  return new Promise(function(res,rej){
    if(window.docx)return res(window.docx);
    var srcs=['docx.js','https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.iife.js'],i=0;
    (function next(){
      if(i>=srcs.length)return rej(new Error('docx'));
      var s=document.createElement('script');s.src=srcs[i++];
      s.onload=function(){window.docx?res(window.docx):next()};s.onerror=function(){s.remove();next()};document.head.appendChild(s);
    })();
  });
}
function imgSize(u){return new Promise(function(res){var i=new Image();i.onload=function(){res({w:i.naturalWidth,h:i.naturalHeight})};i.onerror=function(){res(null)};i.src=u})}
function b64bytes(u){var b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
$('#dl-docx').addEventListener('click',function(){
  warnMissing();toast('Menyiapkan dokumen Word…');
  Promise.all([loadDocx(),S.ttd?imgSize(S.ttd):Promise.resolve(null)]).then(function(r){
    if(S.doc==='cv')return cvDocx(r[0]);var d=r[0],sz=r[1],T=TPL[S.tpl],font=S.font||T.font,size=Math.round(T.pt*SCALE[S.size]*2);
    var P=d.Paragraph,R=d.TextRun,A=d.AlignmentType;
    var none={style:d.BorderStyle.NONE,size:0,color:'FFFFFF'},nb={top:none,bottom:none,left:none,right:none};
    var run=function(t,o){return new R(Object.assign({text:t,font:font,size:size},o||{}))};
    var para=function(t,o){o=o||{};return new P({children:Array.isArray(t)?t:[run(t)],alignment:o.al,indent:o.ind,spacing:{after:o.after==null?160:o.after,line:o.line||300}})};
    var firstInd=T.ind?{firstLine:567}:undefined;
    var ch=[];
    ch.push(para(((S.kota||'')+(S.kota?', ':'')+fmt(S.tglSurat)).trim(),{al:A.RIGHT}));
    ch.push(new P({children:[run('Kepada Yth.'),run(S.penerima||'',{break:1}),run(S.lokasi||'Di tempat',{break:1})],spacing:{after:160,line:300}}));
    ch.push(para('Dengan Hormat,'));
    ch.push(para('Sehubungan dengan informasi yang saya peroleh bahwa di perusahaan Bapak/Ibu sedang membuka lowongan pekerjaan, maka untuk itu saya yang bertanda tangan di bawah ini:',{al:A.JUSTIFIED,ind:firstInd}));
    var rows=[['Nama',S.nama],['Tempat/Tgl. Lahir',[S.tempat,fmt(S.tgl)].filter(Boolean).join(', ')],['Jenis Kelamin',S.jk],['Status Pernikahan',S.status],['Pendidikan Terakhir',S.pend],['Alamat',S.alamat],['Telepon (HP)',S.hp],['Email',S.email]];
    var cell=function(t,w){return new d.TableCell({width:{size:w,type:d.WidthType.DXA},borders:nb,children:[new P({children:[run(t||'')],spacing:{after:20,line:276}})]})};
    ch.push(new d.Table({width:{size:8000,type:d.WidthType.DXA},columnWidths:[2300,5700],indent:{size:T.ind?567:0,type:d.WidthType.DXA},borders:{top:none,bottom:none,left:none,right:none,insideHorizontal:none,insideVertical:none},rows:rows.map(function(r){return new d.TableRow({children:[cell(r[0],2300),cell(': '+(r[1]||''),5700)]})})}));
    ch.push(para('',{after:60}));
    ch.push(para('Dengan ini saya mengajukan permohonan kepada Bapak/Ibu, kiranya dapat menerima saya sebagai karyawan pada posisi '+(S.posisi||'……')+' di perusahaan Bapak/Ibu.',{al:A.JUSTIFIED,ind:firstInd}));
    var it=lampItems();
    if(it.length){ch.push(para('Sebagai bahan pertimbangan Bapak/Ibu bersama ini saya lampirkan:',{ind:firstInd,after:60}));it.forEach(function(n,i){ch.push(para((i+1)+'. '+n,{ind:{left:T.ind?850:360},after:30}))});ch.push(para('',{after:60}))}
    ch.push(para('Demikian Surat Lamaran Kerja ini saya buat dengan sebenar-benarnya, besar harapan saya untuk dapat diterima di perusahaan Bapak/Ibu.',{al:A.JUSTIFIED,ind:firstInd,after:360}));
    var sind={left:5600};
    ch.push(new P({children:[run('Hormat Saya')],alignment:A.CENTER,indent:{left:5200},spacing:{after:60}}));
    if(S.ttd&&sz){var h=62,w=Math.round(sz.w*h/sz.h);ch.push(new P({children:[new d.ImageRun({data:b64bytes(S.ttd),type:'png',transformation:{width:w,height:h}})],alignment:A.CENTER,indent:{left:5200},spacing:{after:60}}))}
    else ch.push(para('',{after:900}));
    ch.push(new P({children:[run('( '),run(S.nama||'',{underline:{}}),run(' )')],alignment:A.CENTER,indent:{left:5200}}));
    var doc=new d.Document({creator:S.nama||'Pelamar',title:'Surat Lamaran Kerja',sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1304,bottom:1304,left:1701,right:1361}}},children:ch}]});
    return d.Packer.toBlob(doc);
  }).then(function(blob){return saveFile(fname('docx'),blob)}).catch(function(){toast('Gagal membuat file Word. Coba “HTML siap cetak”.')});
});

function previewDoc(d){var keep=S,out={html:'',cv:false,kr:false};try{load(JSON.parse(JSON.stringify(d)));out.cv=S.doc==='cv';out.kr=isKr();out.html=docHTML()}catch(e){}finally{S=keep}return out}
window.__app={importCV:importCV,preview:previewDoc,get:function(){return S},apply:function(d){load(d);fillForm();renderLamp();renderSig();setDoc(S.doc);update()},blank:function(){return BLANK()},sample:function(){return SAMPLE()},cvBlank:cvBlank,cvSample:cvSample,fit:function(){fit(false)},toast:toast,CVT:CVT,TPL:TPL,cvMini:cvMini,TFAMC:TFAMC,TFAM:TFAM,fname:fname,onPersist:null};
/* ---------- mulai ---------- */
if(hot&&hot.ready)hot.ready(function(d){boot(d)});else boot(null);
})();
