/* ---------- havayolu: CinAir ya da oyuncunun kendi markası ---------- */
const HY0={on:false,kur:false,ad:'',font:'duz',tip:'simge',simge:'kanat',harf:'',daire:false,tek:false,sil:true,img:'',g:'#ffffff',k:'#1c3f94',l:'#ffffff',y:'#1c3f94'};
const HY=Object.assign({},HY0,store.get('havayolu',{})); if (HY.on&&!HY.kur) HY.on=false;
const FONT={duz:['Düz','700','Barlow'],zarif:['Zarif','400','Marcellus'],genis:['Geniş','700','Unbounded'],hizli:['Hızlı','italic 700','Kanit'],yuvarlak:['Yuvarlak','700','Comfortaa'],el:['El yazısı','400','Pacifico']};
const fontCss=(f,px)=>{ const [,w,a]=FONT[f]||FONT.duz; return `${w} ${px}px "${a}",${f==='zarif'?'Georgia,serif':f==='el'?'"Snell Roundhand","Segoe Script",cursive':'"Helvetica Neue",Arial,sans-serif'}`; };
/* simgeler: 100 birimlik karede tek renk, hepsi özgün */
const SIMGE=(()=>{ const yol=(d,r='evenodd')=>g=>g.fill(new Path2D(d),r), isin=(g,n,a,b,w)=>{ for (let i=0;i<n;i++) { g.save(); g.translate(50,50); g.rotate(i/n*2*Math.PI); g.beginPath(); g.moveTo(-w,-a); g.lineTo(w,-a); g.lineTo(w*.25,-b); g.lineTo(-w*.25,-b); g.fill(); g.restore(); } };
  return { kanat:['Kanat',yol('M4 66C32 66 66 48 96 10 90 46 64 70 30 76 18 78 8 74 4 66ZM20 86C46 88 74 74 90 50 86 78 60 98 36 96 28 95 22 91 20 86Z')],
    marti:['Martı',yol('M2 46C18 26 38 30 50 52 62 30 82 26 98 46 82 40 66 48 50 76 34 48 18 40 2 46Z')],
    gunes:['Güneş',g=>{ g.beginPath(); g.arc(50,50,21,0,7); g.fill(); isin(g,12,28,47,4.6); }],
    dag:['Dağ',yol('M2 84 37 22 53 50 64 34 98 84ZM37 36 27 54 34 51 39 58 46 51Z')],
    dalga:['Dalga',g=>{ g.lineWidth=11; g.lineCap='round'; for (const y of [28,52,76]) { g.beginPath(); g.moveTo(6,y+5); for (let x=6;x<=94;x+=2) g.lineTo(x,y+Math.cos((x-6)/44*2*Math.PI)*7); g.stroke(); } }],
    yildiz:['Yıldız',g=>{ g.beginPath(); for (let i=0;i<10;i++) { const r=i%2?19:47, a=i*Math.PI/5; g[i?'lineTo':'moveTo'](50+Math.sin(a)*r,52-Math.cos(a)*r); } g.closePath(); g.lineJoin='round'; g.lineWidth=4; g.fill(); g.stroke(); }],
    pusula:['Pusula',g=>{ for (let i=0;i<4;i++) { g.save(); g.translate(50,50); g.rotate(i*Math.PI/2); g.beginPath(); g.moveTo(0,-48); g.lineTo(9,-9); g.lineTo(0,0); g.fill(); g.globalAlpha*=.62; g.beginPath(); g.moveTo(0,-48); g.lineTo(-9,-9); g.lineTo(0,0); g.fill(); g.restore(); } g.lineWidth=4.5; for (let i=0;i<4;i++) { g.beginPath(); g.arc(50,50,30,i*Math.PI/2+.3,(i+1)*Math.PI/2-.3); g.stroke(); } }],
    kure:['Küre',g=>{ g.lineWidth=5.5; g.beginPath(); g.arc(50,50,43,0,7); g.stroke(); g.beginPath(); g.ellipse(50,50,20,43,0,0,7); g.stroke(); for (const [y,x] of [[50,43],[27,36],[73,36]]) { g.beginPath(); g.moveTo(50-x,y); g.lineTo(50+x,y); g.stroke(); } }],
    ok:['Ok',yol('M50 4 92 94 50 72 8 94ZM50 30 50 62 70 73Z')],
    lale:['Lale',yol('M47 60C24 60 13 40 18 12 30 18 38 27 42 37 43 25 46 14 50 4 54 14 57 25 58 37 62 27 70 18 82 12 87 40 76 60 53 60L53 73C62 68 72 67 82 70 76 82 64 87 53 85L53 97 47 97 47 85C36 87 24 82 18 70 28 67 38 68 47 73Z')],
    elmas:['Elmas',yol('M26 14 74 14 98 42 50 94 2 42ZM31 22 18 38 35 38 43 22ZM57 22 65 38 82 38 69 22ZM50 24 42 38 58 38ZM18 46 43 73 35 46ZM43 46 50 72 57 46ZM65 46 57 73 82 46Z')],
    simsek:['Şimşek',yol('M60 2 16 56 45 56 36 98 84 40 54 40Z')],
    pervane:['Pervane',g=>{ for (let i=0;i<3;i++) { g.save(); g.translate(50,50); g.rotate(i*2*Math.PI/3); g.fill(new Path2D('M-4 -12C-16 -26 -14 -44 2 -49 13 -42 14 -26 5 -12Z')); g.restore(); } g.beginPath(); g.arc(50,50,8.5,0,7); g.fill(); }],
    ay:['Hilal',yol('M62 6A45 45 0 1 0 94 68 37 37 0 1 1 62 6Z')],
    kalp:['Kalp',yol('M50 92C18 66 4 50 6 30 9 10 36 4 50 26 64 4 91 10 94 30 96 50 82 66 50 92Z')] }; })();
let hyImg=null; const hyYukle=()=>{ if (!HY.img) { hyImg=null; return Promise.resolve(); } return new Promise(r=>{ const i=new Image(); i.onload=()=>{ hyImg=i; r(); }; i.onerror=()=>{ hyImg=null; r(); }; i.src=HY.img; }); };
const hyHarf=()=>(HY.harf||(HY.ad||'A').trim().split(/\s+/).map(w=>w[0]||'').join('').slice(0,2)).toLocaleUpperCase('tr');
function yaziSig(g,t,f,x,y,w,h){ g.font=fontCss(f,100); const m=g.measureText(t), a=m.actualBoundingBoxAscent||72, d=m.actualBoundingBoxDescent||0, L=m.actualBoundingBoxLeft||0, W=Math.max(1,L+(m.actualBoundingBoxRight||m.width)), s=Math.min(w/W,h/Math.max(1,a+d)); g.save(); g.translate(x+(w-W*s)/2+L*s,y+(h-(a+d)*s)/2+a*s); g.scale(s,s); g.textBaseline='alphabetic'; g.textAlign='left'; g.fillText(t,0,0); g.restore(); }
let boyaT=null; function tekRenk(im,c,w,h){ const t=boyaT||(boyaT=document.createElement('canvas')); t.width=w; t.height=h; const q=t.getContext('2d'); q.drawImage(im,0,0,w,h); q.globalCompositeOperation='source-in'; q.fillStyle=c; q.fillRect(0,0,w,h); return t; }
function hyMark(g,x,y,w,h){                      // kuyruk simgesi
  const s=Math.min(w,h); x+=(w-s)/2; y+=(h-s)/2; g.save(); let c=HY.l;
  if (HY.tip==='yukle'&&hyImg) { const k=s/Math.max(hyImg.width,hyImg.height), a=hyImg.width*k, b=hyImg.height*k; g.imageSmoothingQuality='high'; g.drawImage(HY.tek?tekRenk(hyImg,c,Math.ceil(a),Math.ceil(b)):hyImg,x+(s-a)/2,y+(s-b)/2,a,b); g.restore(); return; }
  let p=0; if (HY.daire) { g.fillStyle=c; g.beginPath(); g.arc(x+s/2,y+s/2,s/2,0,7); g.fill(); c=HY.k; if (parlak(c)>.6&&parlak(HY.l)>.6) c='#16191c'; p=s*.2; }
  g.fillStyle=g.strokeStyle=c; if (HY.tip==='harf') yaziSig(g,hyHarf(),HY.font,x+p*.8,y+p,s-p*1.6,s-p*2); else { g.translate(x+p,y+p); g.scale((s-2*p)/100,(s-2*p)/100); g.lineJoin='round'; (SIMGE[HY.simge]||SIMGE.kanat)[1](g); } g.restore();
}
const CIN=LOGO['1'], MARKA={
  cin:{ad:'CinAir',govde:CIN.govde,kuyruk:CIN.kuyruk,k:1,ayna:0,yazi:(g,x,y,w,h,b)=>logoCiz(g,CIN.yazi,CIN.yb,parlak(b)<.3?CIN.rev:CIN.col,x,y,w,h),mark:(g,x,y,w,h,t)=>logoCiz(g,CIN.mark,CIN.mb,parlak(t)>.5?CIN.col:CIN.rev,x,y,w,h)},
  ben:{get ad(){ return HY.ad; },get govde(){ return HY.g; },get kuyruk(){ return HY.k; },ayna:0,
    get k(){ const g=olcu(); g.font=fontCss(HY.font,100); const m=g.measureText(HY.ad||' '), A=m.width/Math.max(40,(m.actualBoundingBoxAscent||72)+(m.actualBoundingBoxDescent||0)); return clamp(A/4,1,1.7); },
    yazi:(g,x,y,w,h,b)=>{ let c=HY.y; if (Math.abs(parlak(b)-parlak(c))<.12) c=parlak(b)<.3?'#ffffff':'#16191c'; g.fillStyle=c; yaziSig(g,HY.ad,HY.font,x,y,w,h); },mark:(g,x,y,w,h)=>hyMark(g,x,y,w,h)} };
let olcuC=null; const olcu=()=>olcuC||(olcuC=document.createElement('canvas').getContext('2d'));
const marka=()=>HY.on?MARKA.ben:MARKA.cin, boyaAnahtar=P=>(HY.on?'*':'')+P.id;
const fontHazir=()=>document.fonts&&document.fonts.load?Promise.race([Promise.all([document.fonts.load(fontCss(HY.font,40),HY.ad||'A'),document.fonts.load(fontCss(HY.font,40),hyHarf())]).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]):Promise.resolve();

/* kendi logosunu yükleme: kurallar ve denetim */
const YUK={mb:3,min:128,max:4096,tur:['image/png','image/jpeg','image/webp','image/svg+xml']};
async function logoOku(f){
  const ad=(f.name||'').toLowerCase(), tur=f.type||(/\.png$/.test(ad)?'image/png':/\.jpe?g$/.test(ad)?'image/jpeg':/\.webp$/.test(ad)?'image/webp':/\.svg$/.test(ad)?'image/svg+xml':'');
  if (!YUK.tur.includes(tur)) throw 'Bu dosya türü olmuyor. PNG, JPG, WebP ya da SVG seç.'; if (f.size>YUK.mb*1048576) throw `Dosya ${(f.size/1048576).toFixed(1).replace('.',',')} MB. En fazla ${YUK.mb} MB olabilir.`;
  const svg=tur==='image/svg+xml', url=await new Promise((r,n)=>{ const o=new FileReader(); o.onload=()=>r(svg&&!f.type?o.result.replace(/^data:[^;,]*/,'data:image/svg+xml'):o.result); o.onerror=()=>n('Dosya okunamadı. Başka bir dosya dene.'); o.readAsDataURL(f); });
  const im=await new Promise((r,n)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=()=>n('Bu dosya açılamadı. Bozuk olabilir, başka bir dosya dene.'); i.src=url; }); let w=im.naturalWidth, h=im.naturalHeight; if (svg&&(!w||!h)) w=h=512;
  if (!svg) { if (Math.min(w,h)<YUK.min) throw `Logo ${w}×${h} piksel, çok küçük. Kısa kenar en az ${YUK.min} piksel olmalı.`; if (Math.max(w,h)>YUK.max) throw `Logo ${w}×${h} piksel, çok büyük. Uzun kenar en fazla ${YUK.max} piksel olabilir.`; }
  if (Math.max(w,h)/Math.min(w,h)>4) throw 'Logo çok ince uzun. Bir kenarı diğerinin en fazla 4 katı olabilir.';
  const k=svg?512/Math.max(w,h):Math.min(1,512/Math.max(w,h)), W1=Math.max(1,Math.round(w*k)), H1=Math.max(1,Math.round(h*k)), c=document.createElement('canvas'); c.width=W1; c.height=H1; const g=c.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality='high'; g.drawImage(im,0,0,W1,H1); return c;
}
function zeminSil(c){                            // kenardan başlayarak düz renkli arka planı saydamlaştırır
  const w=c.width, h=c.height, g=c.getContext('2d',{willReadFrequently:true}), D=g.getImageData(0,0,w,h), d=D.data, K=[0,w-1,(h-1)*w,h*w-1]; if (K.filter(i=>d[i*4+3]<40).length>=2) return {saydam:true};
  const r=[0,1,2].map(q=>K.reduce((s,i)=>s+d[i*4+q],0)/4), uz=i=>Math.hypot(d[i*4]-r[0],d[i*4+1]-r[1],d[i*4+2]-r[2]); if (K.some(i=>uz(i)>38)) return {duz:false};
  const G=new Uint8Array(w*h), y=[]; const ek=i=>{ if (!G[i]&&uz(i)<46) { G[i]=1; y.push(i); } }; for (let x=0;x<w;x++) { ek(x); ek((h-1)*w+x); } for (let j=0;j<h;j++) { ek(j*w); ek(j*w+w-1); } while (y.length) { const i=y.pop(), x=i%w; if (x) ek(i-1); if (x<w-1) ek(i+1); if (i>=w) ek(i-w); if (i<(h-1)*w) ek(i+w); }
  for (let i=0;i<w*h;i++) if (G[i]) d[i*4+3]=0; else { const x=i%w; if ((x&&G[i-1])||(x<w-1&&G[i+1])||(i>=w&&G[i-w])||(i<(h-1)*w&&G[i+w])) d[i*4+3]=Math.min(255,Math.max(0,(uz(i)-30)*2.4)); } g.putImageData(D,0,0); return {silindi:true};
}
function kirp(c){ const w=c.width, h=c.height, d=c.getContext('2d').getImageData(0,0,w,h).data; let a=w,b=h,e=-1,f=-1; for (let j=0,i=3;j<h;j++) for (let x=0;x<w;x++,i+=4) if (d[i]>12) { if (x<a) a=x; if (x>e) e=x; if (j<b) b=j; if (j>f) f=j; } if (e<0) return null; const o=document.createElement('canvas'); o.width=e-a+1; o.height=f-b+1; o.getContext('2d').drawImage(c,-a,-b); return o; }
function pngYap(c){ let u=c.toDataURL('image/png'); if (u.length>9e5) { const o=document.createElement('canvas'), k=360/Math.max(c.width,c.height); o.width=Math.round(c.width*k); o.height=Math.round(c.height*k); const g=o.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(c,0,0,o.width,o.height); u=o.toDataURL('image/png'); } return u; }

/* yandan görünüş: boyanın canlı önizlemesi */
function yandan(cv,M,b,t){
  const W1=cv.width, H1=cv.height, g=cv.getContext('2d',{willReadFrequently:true}), s=Math.min(W1/1040,H1/352); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W1,H1); g.translate((W1-1000*s)/2,(H1-330*s)/2); g.scale(s,s);
  const P=d=>new Path2D(d), gov=P('M14 203C26 178 70 146 168 142L770 142C880 144 950 156 990 170 994 173 994 177 989 180 930 204 850 238 742 246L178 246C92 246 30 230 14 210 12 208 12 206 14 203Z'), gol=(c,a,y0,y1)=>{ const q=g.createLinearGradient(0,y0,0,y1); c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v)); g.fillStyle=q; g.fill(a); };
  g.fillStyle='rgba(16,34,46,.13)'; g.beginPath(); g.ellipse(500,318,430,9,0,0,7); g.fill();
  const fin=P('M742 146C790 138 806 118 826 92L884 16C888 11 893 9 900 9L950 9C956 9 958 13 956 19L918 158Z'); g.fillStyle=t; g.fill(fin); g.save(); g.clip(fin); gol(['rgba(255,255,255,.16)','rgba(0,0,0,.10)'],P('M700 0H1000V170H700Z'),0,170); M.mark(g,826,46,84,84,t); g.restore();
  g.fillStyle=b; g.fill(gov); g.save(); g.clip(gov); g.fillStyle=t; g.fill(P('M816 130 1010 130 1010 260 742 260Z')); g.fill(P('M798 130 806 130 732 260 724 260Z')); gol(['rgba(255,255,255,.5)','rgba(255,255,255,.05)','rgba(10,25,45,0)','rgba(10,25,45,.12)','rgba(10,25,45,.36)'],P('M0 130H1010V260H0Z'),140,248); g.restore();
  g.fillStyle='#1d2c38'; g.fill(P('M62 176 92 163 110 161 110 176 100 180 60 181Z')); g.strokeStyle=b; g.lineWidth=2.4; g.stroke(P('M84 164 82 182M98 160 98 182'));
  for (let x=176;x<792;x+=15.5) { if (Math.abs(x-470)<9) continue; g.beginPath(); g.ellipse(x,183,3.7,5.4,0,0,7); g.fill(); } g.strokeStyle='rgba(20,35,48,.35)'; g.lineWidth=1.6; for (const x of [136,806]) g.stroke(P(`M${x} 166h20q3 0 3 3v46q0 3 -3 3h-20q-3 0 -3 -3v-46q0 -3 3 -3z`));
  const k=M.k||1; g.save(); g.translate(174,158); M.yazi(g,0,0,232*k,50,b); g.restore();
  g.fillStyle='#8d99a3'; g.fill(P('M436 262 512 238 560 240 520 272Z')); const mot=P('M392 262C392 246 402 240 420 240L486 244C504 248 512 258 512 268 512 280 502 290 484 293L420 298C402 298 392 288 392 272Z'); g.fillStyle=t; g.fill(mot); gol(['rgba(255,255,255,.32)','rgba(0,0,0,0)','rgba(0,0,0,.34)'],mot,240,298); g.fillStyle='#c9d1d7'; g.fill(P('M392 262C392 246 398 240 408 240L408 298C398 298 392 288 392 272Z')); g.fillStyle='#78848e'; g.fill(P('M512 258 536 264 536 272 510 280Z'));
  gol(['#eef2f5','#aab5be'],P('M404 232C450 218 540 214 600 224L716 276 712 282 640 272 420 244Z'),214,282); gol(['#f2f5f7','#b3bdc5'],P('M838 182 892 172 982 160 996 164 924 196 846 196Z'),160,196);
  g.strokeStyle='#77838c'; g.lineWidth=6; g.stroke(P('M150 244V296M560 250V296')); g.fillStyle='#20282e'; for (const [x,r] of [[143,11],[157,11],[546,14],[574,14]]) { g.beginPath(); g.arc(x,304,r,0,7); g.fill(); } g.fillStyle='#b9c2c9'; for (const [x,r] of [[143,4],[157,4],[546,5],[574,5]]) { g.beginPath(); g.arc(x,304,r,0,7); g.fill(); }
}

/* ---------- stüdyo ekranı ---------- */
const PAL=['#ffffff','#f4c20d','#e4572e','#b3202c','#e88fb4','#6b2d73','#1c3f94','#0f8fd0','#0b7a75','#2f9e44','#8f9aa3','#16191c'];
let HY_once=null, hyHam=null;
function hyKart(){ for (const [id,M,on] of [['hyCin',MARKA.cin,!HY.on],['hyBen',MARKA.ben,HY.on]]) { const b=$(id); b.setAttribute('aria-pressed',on); const cv=b.querySelector('canvas'), g=cv.getContext('2d',{willReadFrequently:true}), n=cv.width; g.clearRect(0,0,n,n); g.beginPath(); { const r=n*.22; g.moveTo(r,0); g.arcTo(n,0,n,n,r); g.arcTo(n,n,0,n,r); g.arcTo(0,n,0,0,r); g.arcTo(0,0,n,0,r); } if (id==='hyBen'&&!HY.kur) { g.fillStyle='#dfe9ee'; g.fill(); g.strokeStyle='#34505f'; g.lineWidth=n*.06; g.lineCap='round'; g.beginPath(); g.moveTo(n*.3,n/2); g.lineTo(n*.7,n/2); g.moveTo(n/2,n*.3); g.lineTo(n/2,n*.7); g.stroke(); continue; } g.fillStyle=M.kuyruk; g.fill(); M.mark(g,n*.15,n*.15,n*.7,n*.7,M.kuyruk); }
  $('hyAd').textContent=HY.kur?HY.ad:'Kendi havayolun'; $('hyAlt').textContent=HY.kur?'Senin havayolun':'Ad ve logo seç'; $('hyDuz').hidden=!HY.kur; }
function stAc(){ HY_once=JSON.stringify(HY); if (!HY.kur) { HY.ad=HY.ad||''; } openSheet('studyo'); hyYukle().then(fontHazir).then(stCiz); stBoya(); }
function stCiz(){ const M=Object.create(MARKA.ben,{yazi:{value:(g,x,y,w,h,b)=>{ if (HY.ad) return MARKA.ben.yazi(g,x,y,w,h,b); const a=HY.ad, f=g.globalAlpha; HY.ad='Havayolun'; g.globalAlpha=.28; MARKA.ben.yazi(g,x,y,w,h,b); g.globalAlpha=f; HY.ad=a; }}}); yandan($('stOn'),M,HY.g,HY.k); }
function stBoya(){
  $('stAd').value=HY.ad; $('stHarf').value=HY.harf; $('stHarf').placeholder=hyHarf();
  $('stFont').innerHTML=Object.keys(FONT).map(k=>`<button data-v="${k}" aria-pressed="${k===HY.font}" style='font:${fontCss(k,17)}'>${FONT[k][0]}</button>`).join('');
  document.querySelectorAll('#stTip button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===HY.tip)); for (const [k,id] of [['simge','stKSimge'],['harf','stKHarf'],['yukle','stKYukle']]) $(id).hidden=HY.tip!==k;
  const S=$('stSimge'); if (!S.children.length) { S.innerHTML=Object.keys(SIMGE).map(k=>`<button data-v="${k}" aria-label="${SIMGE[k][0]}"><canvas width="88" height="88"></canvas></button>`).join(''); S.querySelectorAll('button').forEach(b=>{ const g=b.firstChild.getContext('2d',{willReadFrequently:true}); g.scale(.88,.88); g.fillStyle=g.strokeStyle='#10222e'; g.lineJoin='round'; SIMGE[b.dataset.v][1](g); }); } S.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===HY.simge));
  $('stDaire').hidden=HY.tip==='yukle'; $('stDaire').querySelector('input').checked=HY.daire; $('stTek').hidden=$('stSil').hidden=!(HY.tip==='yukle'&&HY.img); $('stTek').querySelector('input').checked=HY.tek; $('stSil').querySelector('input').checked=HY.sil; $('stSil').hidden=$('stSil').hidden||!hyHam; $('stSecYazi').textContent=HY.img?'Başka logo seç':'Logo dosyası seç';
  for (const k of ['g','k','l','y']) { const q=$('stR_'+k), oz=!PAL.includes(HY[k]); q.innerHTML=PAL.map(c=>`<button data-c="${c}" aria-label="${ADI[c]||c}" aria-pressed="${HY[k]===c}"><i style="background:${c}"></i></button>`).join('')+`<label class="${oz?'on':''}" aria-label="Başka renk"><i style="background:${oz?HY[k]:'conic-gradient(#e4572e,#f4c20d,#2f9e44,#0f8fd0,#6b2d73,#e4572e)'}"></i><input type="color" value="${HY[k]}"></label>`; }
  $('stR_l').parentElement.hidden=HY.tip==='yukle'&&!HY.tek;
}
const stHata=(t,iyi)=>{ const e=$('stHata'); e.textContent=t||''; e.hidden=!t; e.classList.toggle('iyi',!!iyi); };
async function hamIsle(){ if (!hyHam) return; const c=document.createElement('canvas'); c.width=hyHam.width; c.height=hyHam.height; c.getContext('2d').drawImage(hyHam,0,0); let r={}; if (HY.sil) r=zeminSil(c); const k=kirp(c); if (!k||k.width<8||k.height<8) { if (HY.sil) { HY.sil=false; return hamIsle(); } throw 'Bu logo boş görünüyor. Başka bir dosya dene.'; } HY.img=pngYap(k); await hyYukle(); return r; }
function stKur(){
  $('hyCin').onclick=()=>{ if (!HY.on) return; HY.on=false; hyKaydet(); }; $('hyBen').onclick=()=>{ if (!HY.kur) return stAc(); if (HY.on) return stAc(); HY.on=true; hyKaydet(); }; $('hyDuz').onclick=stAc;
  $('stAd').oninput=e=>{ HY.ad=e.target.value.replace(/[\u0000-\u001f<>]/g,'').slice(0,16); $('stHarf').placeholder=hyHarf(); stHata(); stCiz(); }; $('stHarf').oninput=e=>{ HY.harf=e.target.value.trim().slice(0,3); stCiz(); };
  $('stFont').onclick=e=>{ const b=e.target.closest('button'); if (!b) return; HY.font=b.dataset.v; stBoya(); stCiz(); fontHazir().then(stCiz); };
  $('stTip').onclick=e=>{ const v=e.target.dataset.v; if (!v) return; HY.tip=v; stHata(); stBoya(); stCiz(); }; $('stSimge').onclick=e=>{ const b=e.target.closest('button'); if (b) { HY.simge=b.dataset.v; stBoya(); stCiz(); } };
  $('stDaire').onchange=e=>{ HY.daire=e.target.checked; stCiz(); }; $('stTek').onchange=e=>{ HY.tek=e.target.checked; stBoya(); stCiz(); }; $('stSil').onchange=async e=>{ HY.sil=e.target.checked; try { await hamIsle(); } catch (x) { stHata(String(x)); } stBoya(); stCiz(); };
  $('stDosya').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if (!f) return; const no=stKur.n=(stKur.n||0)+1; stHata('Logo hazırlanıyor…',true); try { const ham=await logoOku(f); if (no!==stKur.n||!HY_once) return; hyHam=ham; HY.sil=true; const r=await hamIsle(); stHata(r&&r.silindi?'Logo hazır. Düz arka planı sildim, istemezsen aşağıdan kapat.':'Logo hazır.',true); } catch (x) { if (no!==stKur.n) return; stHata(typeof x==='string'?x:'Logo okunamadı. Başka bir dosya dene.'); } stBoya(); stCiz(); };
  for (const k of ['g','k','l','y']) { const q=$('stR_'+k); q.onclick=e=>{ const b=e.target.closest('button'); if (b) { HY[k]=b.dataset.c; stBoya(); stCiz(); } }; q.oninput=e=>{ if (e.target.type==='color') { HY[k]=e.target.value; stCiz(); } }; q.onchange=e=>{ if (e.target.type==='color') stBoya(); }; }
  $('stKaydet').onclick=async()=>{ HY.ad=HY.ad.trim().replace(/\s+/g,' '); if (!HY.ad) { stHata('Önce havayoluna bir ad ver.'); $('stAd').focus(); return; } if (HY.tip==='yukle'&&!HY.img) { stHata('Önce bir logo dosyası seç ya da simge kullan.'); return; } HY.kur=HY.on=true; for (const k in LIV) if (k[0]==='*') delete LIV[k]; store.set('renk',LIV); await fontHazir(); HY_once=null; closeSheets(); hyKaydet(); };
}
function stKapat(){ if (HY_once) { Object.assign(HY,HY0,JSON.parse(HY_once)); HY_once=null; hyHam=null; hyYukle(); } }
function hyKaydet(){ if (!store.set('havayolu',HY)) toast('Logo bu cihaza kaydedilemedi. Uygulama açık kaldığı sürece kullanılır.',5000); boyaYenile(); }
Promise.all([hyYukle(),HY.on?fontHazir():0]).then(()=>{ if (HY.kur) { hyKart(); if (HY.on) boyaYenile(); } });
