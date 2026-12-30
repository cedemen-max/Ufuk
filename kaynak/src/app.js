'use strict';
const $ = id => document.getElementById(id), D2R = Math.PI/180, R2D = 180/Math.PI, RE = 6371000, G = 9.81;
const clamp = (v,a,b) => v<a?a:v>b?b:v, lerp = (a,b,t) => a+(b-a)*t, wrap = a => { a%=2*Math.PI; return a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a; };
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KISI={id:''}, KISISEL=new Set(['defter','okul','ucus','plane','mode','renk','from','to','havayolu','hayalet','ucuslar','koltuk','dunyatur','yerler']), anahtar=k=>'ufuk.'+(KISI.id&&KISISEL.has(k)?KISI.id+'.':'')+k;   // oyuncuya ayrı yazılanlar (defter.js); ayarlar cihazın
const store = { get(k,d){ try { const v=localStorage.getItem(anahtar(k)); return v===null?d:JSON.parse(v); } catch { return d; } }, set(k,v){ try { localStorage.setItem(anahtar(k),JSON.stringify(v)); return true; } catch { return false; } } };
KISI.id=String(store.get('oyuncu',''));
const nf = new Intl.NumberFormat('tr-TR',{maximumFractionDigits:0}), n0 = v => nf.format(Math.round(v)||0);

/* ---------- küresel hesap ---------- */
const dist = (a,b) => { const s=Math.sin((b.lat-a.lat)/2), t=Math.sin(wrap(b.lon-a.lon)/2); return 2*RE*Math.asin(Math.min(1,Math.sqrt(s*s+Math.cos(a.lat)*Math.cos(b.lat)*t*t))); };
const course = (a,b) => Math.atan2(Math.sin(b.lon-a.lon)*Math.cos(b.lat), Math.cos(a.lat)*Math.sin(b.lat)-Math.sin(a.lat)*Math.cos(b.lat)*Math.cos(b.lon-a.lon));
const dest = (a,crs,d) => { const q=d/RE, la=Math.asin(clamp(Math.sin(a.lat)*Math.cos(q)+Math.cos(a.lat)*Math.sin(q)*Math.cos(crs),-1,1)); return {lat:la, lon:wrap(a.lon+Math.atan2(Math.sin(crs)*Math.sin(q)*Math.cos(a.lat), Math.cos(q)-Math.sin(a.lat)*Math.sin(la)))}; };

/* ---------- havaalanları ---------- */
let AIR = [], GRID = new Map(), byCode = new Map(), regions = null;
try { regions = new Intl.DisplayNames(['tr'],{type:'region'}); } catch {}
const country = c => { try { return regions ? regions.of(c) : c; } catch { return c; } };
const TYPE = {L:'Büyük havaalanı',M:'Orta havaalanı',S:'Küçük pist',W:'Deniz uçağı üssü',H:'Helikopter pisti',B:'Balon sahası'};
const fold = s => s.toLowerCase().replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'o').replace(/ß/g,'ss').replace(/æ/g,'ae');
/* Türkçe şehir adları */
const TR = 'londra:LHR LGW STN LTN LCY|roma:FCO CIA|viyana:VIE|paris:CDG ORY|pekin:PEK PKX|sanghay:PVG SHA|moskova:SVO DME VKO|atina:ATH|selanik:SKG|kahire:CAI|munih:MUC|koln:CGN|milano:MXP LIN BGY|venedik:VCE|floransa:FLR|napoli:NAP|cenevre:GVA|zurih:ZRH|lizbon:LIS|kopenhag:CPH|stokholm:ARN|varsova:WAW|prag:PRG|budapeste:BUD|bukres:OTP|belgrad:BEG|sofya:SOF|uskup:SKP|saraybosna:SJJ|zagreb:ZAG|bruksel:BRU|anvers:ANR|lahey:RTM|selanik:SKG|tiflis:TBS|batum:BUS|baku:GYD|erivan:EVN|tahran:IKA THR|bagdat:BGW|sam:DAM|beyrut:BEY|kudus:JRS|amman:AMM|riyad:RUH|cidde:JED|medine:MED|doha:DOH|dubai:DXB DWC|abu dabi:AUH|maskat:MCT|kuveyt:KWI|yeni delhi:DEL|bombay:BOM|kalkuta:CCU|katmandu:KTM|singapur:SIN|seul:ICN GMP|tokyo:HND NRT|osaka:KIX ITM|yeni york:JFK LGA EWR|new york:JFK LGA EWR|vasington:IAD DCA|sikago:ORD MDW|los angeles:LAX|san francisco:SFO|meksiko:MEX|havana:HAV|kazablanka:CMN|marakes:RAK|tunus:TUN|cezayir:ALG|trablus:MJI TIP|adis ababa:ADD|nairobi:NBO|cape town:CPT|johannesburg:JNB|lefkosa:ECN|ercan:ECN|taskent:TAS|almati:ALA|semerkant:SKD|bukres:OTP|kisinev:RMO|kiev:KBP IEV|helsinki:HEL|oslo:OSL|dublin:DUB|edinburg:EDI|barselona:BCN|madrid:MAD|sevilla:SVQ|malaga:AGP|hong kong:HKG|bangkok:BKK DMK|cakarta:CGK|bali:DPS|sidney:SYD|melbourne:MEL|kapadokya:NAV ASR|bodrum:BJV|marmaris:DLM|fethiye:DLM|alanya:GZP|trabzon:TZX|rio:GIG SDU|buenos aires:EZE AEP|santiago:SCL|rodos:RHO|girit:HER CHQ|santorini:JTR|korsika:AJA|sardinya:CAG OLB|sicilya:PMO CTA';
const ALIAS = new Map(TR.split('|').map(s => { const i=s.indexOf(':'); return [s.slice(0,i), s.slice(i+1).split(' ')]; }));

async function unpack(id){ const b=atob($(id).textContent.trim()), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); $(id).textContent=''; return u; }
function csv(t,cb){                              // tırnaklı CSV satırları
  let i=0, row=[]; const n=t.length;
  while (i<n) { let v='';
    if (t.charCodeAt(i)===34) { let j=i+1; for (;;) { const k=t.indexOf('"',j); if (k<0) { i=n; break; } if (t.charCodeAt(k+1)===34) { v+=t.slice(j,k+1); j=k+2; } else { v+=t.slice(j,k); i=k+1; break; } } }
    else { let j=i, c; while (j<n&&(c=t.charCodeAt(j))!==44&&c!==10&&c!==13) j++; v=t.slice(i,j); i=j; }
    row.push(v); const c=t.charCodeAt(i); if (c===44) { i++; continue; } if (c===13) i++; if (t.charCodeAt(i)===10) i++; cb(row); row=[]; }
}
async function liveAir(){                        // OurAirports'un güncel dosyaları (bağlantıyla açılan sürüm)
  const U='https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/', get=f=>fetch(U+f).then(r=>{ if (!r.ok) throw new Error(f); return r.text(); });
  const [A,R]=await Promise.all([get('airports.csv'),get('runways.csv')]), rw=new Map(), out=[], T={large_airport:'L',medium_airport:'M',small_airport:'S',seaplane_base:'W',heliport:'H',balloonport:'B'};
  csv(R,r=>{ if (r[7]==='1'||r[0]==='id') return; const g=rw.get(r[2]); if (g) g.push(r); else rw.set(r[2],[r]); });
  csv(A,r=>{ const t=T[r[2]], la=+r[4], lo=+r[5]; if (!t||!(Math.abs(la)<=90)||!(Math.abs(lo)<=180)) return; let b='';
    for (const q of (rw.get(r[1])||[]).sort((x,y)=>(+y[3]||0)-(+x[3]||0))) { if (/^H/i.test(q[8])&&t!=='H') continue; const L=(+q[3]||0)*.3048, a={lat:q[9]*D2R,lon:q[10]*D2R}, z={lat:q[15]*D2R,lon:q[16]*D2R}; let h;
      if (q[9]&&q[10]&&q[15]&&q[16]&&(q[9]!==q[15]||q[10]!==q[16])) h=course(a,z)*R2D;
      else { const m=/^\d\d?/.exec(q[8]); h=q[12]?+q[12]:m?m[0]*10%360:NaN; if (!(h===h)||L<91) continue; if (!q[9]||!q[10]) { const s=dest({lat:la*D2R,lon:lo*D2R},h*D2R+Math.PI,L/2); a.lat=s.lat; a.lon=s.lon; } }
      b='\t'+[Math.round((a.lat*R2D-la)*1e5),Math.round((a.lon*R2D-lo)*1e5),((h+360)%360).toFixed(1),Math.round(L),q[8],q[14]].join('\t'); break; }
    out.push(['LMSWHB'.indexOf(t)*2+(r[11]==='yes'?0:1),[t,r[13],r[12]||r[14]||r[1],r[3],r[10],r[8],la.toFixed(4),lo.toFixed(4),Math.round(r[6]*.3048)].join('\t')+b]); });
  return out.sort((x,y)=>x[0]-y[0]).map(x=>x[1]).join('\n');
}
async function loadAir(){
  let txt; if (window.SC) txt = await liveAir(); else if (window.LOCAL_TILES) txt = await (await fetch('havaalanlari.csv')).text();
  else { const u = await unpack('air'); txt = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
  for (const line of txt.split('\n')) {
    const c = line.split('\t'), la=+c[6], lo=+c[7];
    const a = {t:c[0], iata:c[1], icao:c[2], name:c[3], city:c[4], cc:c[5], lat:la*D2R, lon:lo*D2R, el:+c[8], i:AIR.length};
    if (c[9]!==undefined) a.rw = {lat:(la+c[9]/1e5)*D2R, lon:(lo+c[10]/1e5)*D2R, hdg:c[11]*D2R, len:+c[12]||1500, le:c[13], he:c[14], hard:c[15]!=='s'||c[0]==='L'};
    if (a.cc==='TR') a.city=a.city.replace(/[A-Z][a-z]+/g,w=>TRC[w]||w); a.code = a.iata||a.icao; AIR.push(a);
    const k = Math.floor(la)*400+Math.floor(lo); const g = GRID.get(k); if (g) g.push(a); else GRID.set(k,[a]);
    if (a.iata && !byCode.has(a.iata)) byCode.set(a.iata,a); if (!byCode.has(a.icao)) byCode.set(a.icao,a);
  }
  $('count').textContent = n0(AIR.length)+' havaalanı';
}
const TRC={Istanbul:'İstanbul',Izmir:'İzmir',Mugla:'Muğla',Balikesir:'Balıkesir',Eskisehir:'Eskişehir',Usak:'Uşak',Agri:'Ağrı',Elazig:'Elazığ',Mus:'Muş',Canakkale:'Çanakkale',Nevsehir:'Nevşehir',Diyarbakir:'Diyarbakır',Sanliurfa:'Şanlıurfa',Adiyaman:'Adıyaman'};
const cityOf = a => a.city || a.name;
function findAir(q){
  q = fold(q.trim()); if (!q) return [];
  const al = ALIAS.get(q) || [...ALIAS].filter(([k]) => q.length>2 && k.startsWith(q)).flatMap(e => e[1]), up = q.toUpperCase(), words = q.split(/\s+/), out = [];
  const W = {L:0,M:6,S:14,W:15,H:20,B:22};
  for (const a of AIR) {
    if (a.s===undefined) { a.c1=fold(a.city); a.n1=fold(a.name); a.s=a.c1+' '+a.n1+' '+a.iata.toLowerCase()+' '+a.icao.toLowerCase()+' '+fold(country(a.cc)); }
    let sc; const ai = a.iata ? al.indexOf(a.iata) : -1;
    if (a.iata===up) sc=-40; else if (a.icao===up) sc=-35; else if (ai>=0) sc=-30+ai;
    else if (a.c1.startsWith(q)) sc=0; else if (a.n1.startsWith(q)) sc=3; else if (words.every(w => a.s.includes(w))) sc=10; else continue;
    out.push([sc+W[a.t], a]);
  }
  return out.sort((x,y) => x[0]-y[0] || x[1].i-y[1].i).slice(0,60).map(x => x[1]);
}
function nearAir(p, km, test){
  const res=[], dl=km/111, la=p.lat*R2D, lo=p.lon*R2D, dn=Math.min(180,dl/Math.max(.05,Math.cos(p.lat)));
  for (let y=Math.floor(la-dl); y<=la+dl; y++) for (let x=Math.floor(lo-dn); x<=lo+dn; x++) { const g=GRID.get(y*400+((x+540)%360-180)); if (g) for (const a of g) if (!test||test(a)) { const d=dist(p,a); if (d<km*1000) res.push([d,a]); } }
  return res.sort((a,b) => a[0]-b[0]);
}

/* ---------- arazi yüksekliği (Terrarium PNG) ---------- */
const ELEV = { on:false, cache:new Map(), order:[], maxZ:12 };
ELEV.hazir=new Promise(r=>ELEV.ac=r);            // yükseklik verisinin olup olmadığı belli olunca çözülür
let GEOID = null;
const geoidAt = (lat,lon) => { if (!GEOID) return 0; const s=window.SC?10:2, y=clamp((90-lat*R2D)/s,0,180/s-.001), x=clamp((lon*R2D+180)/s,0,360/s-.001), i=y|0, j=x|0, u=y-i, v=x-j, g=(a,b)=>GEOID[a*(360/s+1)+b]; return lerp(lerp(g(i,j),g(i,j+1),v),lerp(g(i+1,j),g(i+1,j+1),v),u); };
let decCtx = null;
async function elevTile(z,x,y){
  const k=z+'/'+x+'/'+y, h=ELEV.cache.get(k); if (h) return h;
  const job=(async () => {
    if (typeof HI!=='undefined'&&HI.hz) { const f=await isle((x+y)&1,{t:'yuk',z,x,y}); job.data=f; return f; }
    const url=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`; const r = await fetch(url).catch(()=>new Promise(k=>setTimeout(k,400)).then(()=>fetch(url))); if (!r.ok) throw new Error('arazi '+r.status);
    const bmp = await createImageBitmap(await r.blob(), {premultiplyAlpha:'none',colorSpaceConversion:'none'});
    if (!decCtx) { const c=document.createElement('canvas'); c.width=c.height=256; decCtx=c.getContext('2d',{willReadFrequently:true}); }
    decCtx.drawImage(bmp,0,0); const d=decCtx.getImageData(0,0,256,256).data, f=new Float32Array(65536);
    for (let i=0;i<65536;i++) { const e=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768; f[i]=e<-12e3?0:e; }
    const g=unDuz(yukDuz(f,z),z,x,y); for (let i=0;i<65536;i++) if (g[i]<-5) g[i]=-5; return job.data=g;   // çukurlar önce kırpılırsa süzgeç yanlarındaki dikiti kaçırır
  })();
  ELEV.cache.set(k,job); ELEV.order.push(k); if (ELEV.order.length>320) ELEV.cache.delete(ELEV.order.shift());
  job.catch(() => ELEV.cache.delete(k)); return job;
}
/* Ünlü yapıların yeri (unlu.js): [enlem, boylam, önünün yönü, yer yüksekliği, düzlenecek daireler [x sol, z ön, yarıçap, yükseklik]]. Yükseklik verisi yapının kendisini de tepe sayar; yapı gömülmesin diye altı düzlenir. */
const UNY={
  ayasofya:[41.008527,28.980049,122.7,43,[[0,0,72]]], sultanahmet:[41.005251,28.976882,133,38.5,[[0,-24,78]]], suleymaniye:[41.016041,28.964035,138,58.5,[[0,-20,76]]], galata:[41.025634,28.974213,0,49,[[0,0,16]]], kizkulesi:[41.021059,29.004089,99,0,[]],
  anitkabir:[39.925637,32.838014,52.5,906,[[0,0,60],[0,-115,95]]], piramit:[29.9773,31.1325,0,60,[[-165,208,166],[170,-146,158,70],[408.7,-533,80,71],[-357,64,34],[-358,116,34],[-358,175,34],[368,-640,26,66],[408,-640,26,66],[452,-640,32,66],[-478,-226,46,22]]],
  kolezyum:[41.890195,12.492334,108,30.5,[[0,0,106]]], pisa:[43.723007,10.396632,0,5.5,[[0,0,30],[78,30,55],[212,22,34]]], tacmahal:[27.175037,78.042081,0,162,[[0,0,100],[-105,0,72],[105,0,72]]],
  ozgurluk:[40.689253,-74.044531,147,4.5,[[0,0,60]]], empire:[40.748423,-73.985674,29,15,[[0,0,75]]], burj:[25.197209,55.274574,0,5,[[0,0,80]]], bigben:[51.499401,-.12465,2,4,[[4,130,34],[14,60,60],[8,0,60],[8,-60,60],[14,-110,50]]]};
const unEk=(q,x,z)=>{ const h=q[2]*Math.PI/180, E=-x*Math.cos(h)+z*Math.sin(h), N=x*Math.sin(h)+z*Math.cos(h); return [q[0]*Math.PI/180+N/6378137,q[1]*Math.PI/180+E/(6378137*Math.cos(q[0]*Math.PI/180))]; };
function unDuz(f,z,x,y){
  if (z<10) return f; const n=2**z; for (const q of Object.values(UNY)) { const X=(q[1]/360+.5)*n-x, Y=mercY(q[0]*Math.PI/180)*n-y; if (X<-.3||Y<-.3||X>1.3||Y>1.3) continue; const px=2*Math.PI*6378137*Math.cos(q[0]*Math.PI/180)/n/256;
    for (const [a,b,r,h=q[3]] of q[4]) { const [la,lo]=unEk(q,a,b), cx=((lo/(2*Math.PI)+.5)*n-x)*256, cy=(mercY(la)*n-y)*256, R0=(r+px*.8)/px, R1=R0+2+r*.35/px; for (let j=Math.max(0,Math.floor(cy-R1));j<=Math.min(255,cy+R1);j++) for (let i=Math.max(0,Math.floor(cx-R1));i<=Math.min(255,cx+R1);i++) { const d=Math.hypot(i+.5-cx,j+.5-cy); if (d<R1) { const t=clamp((R1-d)/(R1-R0),0,1), o=j*256+i; f[o]=lerp(f[o],h,t*t*(3-2*t)); } } } }
  return f;
}
/* Kaynağın verisinde bozuk yerler var (Tokyo Körfezi, Hong Kong, Nagazaki…): kilometrelerce sahte dikitler ve çukurlar. İki piksel içinde dört yana birden gerçek dağdan dik düşen (ya da çukurlaşan) yer bozuktur; çevresinin sınırlarına indirilir, sonra yakınındaki küçük artıklar da temizlenir. */
function yukDuz(f,z){
  const bak=(f,T,o,i,j)=>{ const e=f[o], l=f[i>1?o-2:o+2], r=f[i<254?o+2:o-2]; if (e-l>T?e-r<=T:l-e<=T||r-e<=T) return false; const u=f[j>1?o-512:o+512], d=f[j<254?o+512:o-512]; return e>l?e-u>T&&e-d>T:u-e>T&&d-e>T; };
  const kirp=(f,g,o)=>{ const x=o&255, y=o>>8, R=[], n=(i,j)=>i>=0&&j>=0&&i<256&&j<256&&R.push(f[j*256+i]); for (let a=-7;a<=7;a++) { n(x+a,y-7); n(x+a,y+7); n(x-7,y+a); n(x+7,y+a); } R.sort((a,b)=>a-b); const al=R[R.length*.15|0], us=R[R.length*.85|0]; for (let j=Math.max(0,y-5);j<=Math.min(255,y+5);j++) for (let i=Math.max(0,x-5);i<=Math.min(255,x+5);i++) { const k=j*256+i; g[k]=Math.min(us,Math.max(al,g[k])); } };
  if (z>10) { const d=(o,a,b,s)=>f[a?o-s*b:o+s*b];   // dümdüz deniz ya da kıyının ortasında tek başına duran sivri dikit (New York'ta 473 ve 104 m): iki yanı hemen sıfıra iner, yakınında çukur da vardır; çukursuz sivri kayalar (Ha Long) gerçektir
    for (let t=0;t<3;t++) { let h=null; for (let j=0,o=0;j<256;j++) for (let i=0;i<256;i++,o++) { const e=f[o]; if (e<25) continue; const m=e*.1+2; if (!(d(o,i>0,1,1)<m&&d(o,i>254,1,1)<m||d(o,j>0,1,256)<m&&d(o,j>254,1,256)<m)) continue; let n=0, k=0; for (let a=-7;a<=7;a++) for (const [x,y] of [[i+a,j-7],[i+a,j+7],[i-7,j+a],[i+7,j+a]]) if (x>=0&&y>=0&&x<256&&y<256) { n++; if (f[y*256+x]<8) k++; } if (k<n*.85) continue; let c=0; for (let y=Math.max(0,j-12);y<=Math.min(255,j+12)&&!c;y++) for (let x=Math.max(0,i-12);x<=Math.min(255,i+12);x++) if (f[y*256+x]<-15) { c=1; break; } if (!c) continue; kirp(f,h||(h=f.slice()),o); } if (!h) break; f=h; } }
  const T=150+325e3/2**z; let K=[]; for (let j=0,o=0;j<256;j++) for (let i=0;i<256;i++,o++) if (bak(f,T,o,i,j)) K.push(o); if (!K.length) return f;
  let g=f; for (let t=1;t<4&&K.length;t++) { const h=g.slice(); for (const o of K) kirp(g,h,o); g=h; const Y=new Set(); for (const o of K) for (let j=Math.max(0,(o>>8)-12);j<=Math.min(255,(o>>8)+12);j++) for (let i=Math.max(0,(o&255)-12);i<=Math.min(255,(o&255)+12);i++) { const k=j*256+i; if (bak(g,T/4,k,i,j)) Y.add(k); } K=[...Y]; }
  return g;
}
const sampleT = (f,px,py) => { px=clamp(px-.5,0,255); py=clamp(py-.5,0,255); const i=Math.min(254,px|0), j=Math.min(254,py|0), u=px-i, v=py-j, o=j*256+i; return lerp(lerp(f[o],f[o+1],u),lerp(f[o+256],f[o+257],u),v); };
async function elevGrid(x,y,level){
  const N=64; if (typeof RAY!=='undefined'&&RAY.duz&&level>8&&RG.hazir) { const g=await rayGrid(x,y,level,N); if (g) return g; } const out=new Float32Array(N*N); out.su=null; let z=Math.min(level,ELEV.maxZ), s,tx,ty,f;
  for (let k=0;k<5&&z>=0;k++,z--) { s=2**(level-z); tx=Math.floor(x/s); ty=Math.floor(y/s); try { f=await elevTile(z,tx,ty); break; } catch {} }   // karo yoksa bir üst karo
  if (!f) return out;
  const w=256/s, ox=(x/s-tx)*256, oy=(y/s-ty)*256;
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) { const e=out[j*N+i]=sampleT(f,ox+i/(N-1)*w,oy+j/(N-1)*w); if (e<1.6) (out.su||(out.su=new Uint8Array(N*N)))[j*N+i]=e<=.3?255:255*(1.6-e)/1.3; }
  if (out.su&&level>11) { const a=out.su, s=a.slice(); for (let j=0;j<N;j++) for (let i=0;i<N;i++) if (s[j*N+i]===255) { let u=3; for (let y=Math.max(0,j-2);y<=Math.min(N-1,j+2);y++) for (let x=Math.max(0,i-2);x<=Math.min(N-1,i+2);x++) if (s[y*N+x]<128) u=Math.min(u,Math.max(Math.abs(x-i),Math.abs(y-j))); if (u<3) a[j*N+i]=u===1?200:232; } }   // kıyı şeridi: köpük burada yürür
  if (level>8&&FLAT.length) { const n=2**level, la0=mercLat(y/n), la1=mercLat((y+1)/n), lo0=(x/n*2-1)*Math.PI, dl=2*Math.PI/n, ek=clamp(1.5*dl*RE*Math.cos(la0)/(N-1)-28,0,400); if (FLAT.some(q=>q.b[0]<la0&&q.b[1]>la1&&Math.abs(wrap(q.lo-lo0-dl/2))<q.dl+dl/2)) for (let j=0;j<N;j++) { const lat=mercLat((y+j/(N-1))/n); for (let i=0;i<N;i++) out[j*N+i]=flatAt({lat,lon:wrap(lo0+dl*i/(N-1))},out[j*N+i],false,ek); } }
  return out;
}
/* eşzamanlı kaba yükseklik: hazır değilse karoyu ister, undefined döner */
function elevAt(p,z=9){
  if (!ELEV.on) return 0; const n=2**z, la=clamp(p.lat,-1.48,1.48), fx=(p.lon/Math.PI+1)/2*n, fy=(1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n, x=Math.floor(fx)%n, y=clamp(Math.floor(fy),0,n-1);
  const j=ELEV.cache.get(z+'/'+x+'/'+y); if (j&&j.data) return sampleT(j.data,(fx-Math.floor(fx))*256,(fy-y)*256); if (!j) elevTile(z,x,y).catch(()=>{}); return undefined;
}

/* ---------- durum ---------- */
const opt = Object.assign({img:'oto',unit:'m',tod:'gun',bina:'1',lab:'1',trf:'2',gem:'2',ray:'1',yer:'1',snd:'1',hava:'gercek',etki:'1',acil:'0',yak:'1',yakD:'oto',kaza:'1',tel:'tr',inv:'0',q:'2',ctl:'dok',kisik:'1',canli:'1',reh:'tr',rehG:'3',gok:'1',gerS:'1',gerH:'1',gerY:'0'}, store.get('opt',{})); if (!opt.v2) { opt.v2=1; opt.q='2'; delete opt.logo; } if (!opt.v3) { opt.v3=1; opt.snd='1'; }
/* çökme koruması: sayfa ekrandayken kapanırsa (ör. iPad belleği dolarsa) bir sonraki açılış hafif kalitede olur */
const COKTU=(()=>{ let v=null; try { v=localStorage.getItem('ufuk.acik'); } catch {}
  const yaz=on=>{ try { on?localStorage.setItem('ufuk.acik','1'):localStorage.removeItem('ufuk.acik'); } catch {} };
  yaz(true); addEventListener('pagehide',()=>yaz(false)); document.addEventListener('visibilitychange',()=>yaz(!document.hidden));
  if (v&&opt.q!=='1') { opt.q='1'; optYaz(); setTimeout(()=>toast('Sayfa geçen sefer kapandı; görüntüyü "Akıcı" kalitede açtım. Ayarlar → Görüntü kalitesi bölümünden değiştirebilirsin.',7000),3500); return true; }
  return false; })();
const DOKUNMA=matchMedia('(pointer:coarse)').matches;
const UCAKLAR=window.LOCAL_TILES?PLANES:[...PLANES,ISSP];   // uzay istasyonu yalnız seçim listesinde; uçuş kodu PLANES ile çalışır
const sel = {from:null,to:null,plane:UCAKLAR.find(p=>p.id===store.get('plane','dargovde'))||PLANES[0],mode:store.get('mode','pist')};
const LIV=store.get('renk',{}), livery=P=>{ const [b,t]=renkler(P); return {...P,col:[b,t,mixHex(b,'#e6eaee')]}; }, mixHex=(a,b)=>'#'+[1,3,5].map(i=>Math.round((parseInt(a.slice(i,i+2),16)*2+parseInt(b.slice(i,i+2),16))/3).toString(16).padStart(2,'0')).join('');
/*STUDYO*/
let C=null, W=null, scene=null, layers={}, gTiles=null, live=null, ready=false;
let F=null;                                    // uçuş
const view={mode:0,yaw:0,pitch:0,zoom:1,hdg:0,idle:0}, VIEWS=['Takip','Kokpit','Pencere','Kuşbakışı','Teker kamerası','Kokpit geniş','Kubbe','Kiriş kamerası','Kabin','Kule','Pist kenarı','Uçağın yanı','Yerden','Gemi','Kaptan köşkü','Sepet','Yanından','Koltuk','Makinist','İstasyon','Harita'], VSIRA=[0,1,5,4,2,3], gorSira=()=>balVar()?[0,15,3]:gosVar()?[0,12,1,5,2,3]:dzTakip()?[13,14,0,1,3]:F&&F.ray?RAY_G:F&&F.kule?KUL_G:F&&F.uzay?UZ_SIRA:F&&F.yol?(kbVar()?[2,8,0,3]:[2,0,3]):kbVar()?[0,1,5,4,2,8,3]:VSIRA, gorAd=i=>i===12&&F&&F.gemi?'Köprüden':i===0&&dzTakip()?'Helikopter':F&&F.uzay&&!F.kule&&!F.ray?UZ_AD[i]:F&&F.yol?({2:'Koltuğum',8:'Koridor',0:'Dışarıdan'}[i]||VIEWS[i]):VIEWS[i], WARPS=[1,3,5,10,20,60,200];
const input={x:0,y:0,kx:0,ky:0,kt:0,tx:0,ty:0};

/* ---------- dünya ---------- */
/* görüntü motoru durdu (iOS, bellek darlığında ya da arka planda çizim bağlamını geri alabilir): ana ekran uygulamasında yenile tuşu olmadığından biz veririz */
let DURDU=false;
function durdu(){ if (DURDU) return; DURDU=true; ucusYaz(); if (SES.ac) SES.ac.suspend().catch(()=>{}); if (F) F.paused=true; card('Görüntü durdu','Cihaz, oyunun görüntü belleğini geri aldı. '+(F&&!F.uzay&&!F.over&&!F.ground?'Yenileyince ana ekrandaki "Uçuşa devam et" ile sürdürebilirsin.':'Yenileyince oyun baştan açılır.'),[],[['Oyunu yenile',()=>location.reload()]]); }
function bootFail(){ $('fly').textContent='Dünya yüklenemedi'; $('homeInfo').textContent='3B motor indirilemedi. İnternet bağlantını kontrol edip sayfayı yenile.'; }
async function boot(){
  C = typeof Cesium==='undefined' ? window.Cesium : Cesium; C.Ion.defaultAccessToken = '';
  /* Yer karolarını ana iş parçacığında kur: telefonda ve uygulama içi pencerelerde arka plan işçileri engellenebiliyor, o zaman zemin hiç çizilmiyordu. */
  const HT=C.HeightmapTerrainData.prototype, asilOrgu=HT.createMesh; if (HT._createMeshSync) HT.createMesh=function(o){ return Promise.resolve(this._createMeshSync(o)); };
  if (!store.get('tok','')) C.CreditDisplay.cesiumCredit=new C.Credit('<a href="https://cesium.com" target="_blank" rel="noopener">CesiumJS</a>',true);
  const merc = new C.WebMercatorTilingScheme();
  live = await new Promise(r => { const im=new Image(), t=setTimeout(()=>r(false),9000); im.crossOrigin='anonymous'; im.onload=()=>{clearTimeout(t);r(true);}; im.onerror=()=>{clearTimeout(t);r(false);}; im.src='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/0/0/0.jpg'; });
  if (live) { HI.bmp=await Promise.resolve(C.Resource.supportsImageBitmapOptions?C.Resource.supportsImageBitmapOptions():false).catch(()=>false); await isciKur(); } else HI.hz=false;
  if (live) ELEV.on = await elevTile(0,0,0).catch(()=>elevTile(0,0,0)).then(()=>true,()=>false);
  ELEV.ac();
  try {
    W = new C.CesiumWidget('globe', { baseLayer:false, skyBox:false, scene3DOnly:true, creditContainer:'credits', msaaSamples:opt.q==='1'||(DOKUNMA&&opt.q!=='3')?1:4, useBrowserRecommendedResolution:false, orderIndependentTranslucency:false, showRenderLoopErrors:false,
      terrainProvider: ELEV.on ? araziKur(merc) : new C.EllipsoidTerrainProvider() });
  } catch (e) { $('fly').textContent='Bu cihazda 3B açılamadı'; $('homeInfo').textContent='Tarayıcı WebGL2 desteği vermiyor. Güncel Chrome, Edge ya da Safari ile dene.'; return; }
  scene=W.scene; const gl=scene.globe, L=gl.imageryLayers;
  scene.backgroundColor=C.Color.fromCssColorString('#071a2b'); gl.baseColor=C.Color.fromCssColorString('#12344d'); gl.enableLighting=false; gl.depthTestAgainstTerrain=true; gl.tileCacheSize=240; gl.preloadSiblings=false; suKur(gl);
  if (scene.sun) scene.sun.show=false; if (scene.moon) scene.moon.show=false;
  scene.screenSpaceCameraController.enableInputs=false; scene.camera.frustum.near=.4; scene.fog.density=1.2e-4; scene.fog.screenSpaceErrorFactor=3.6; scene.light=new C.DirectionalLight({direction:new C.Cartesian3(0,0,-1),intensity:2.4});
  scene.renderError.addEventListener(durdu); W.canvas.addEventListener('webglcontextlost',durdu);
  const base=await C.SingleTileImageryProvider.fromUrl(EARTH,{credit:'NASA Blue Marble'}); layers.base=L.addImageryProvider(base);
  if (!live&&window.LOCAL_TILES) layers.local=L.addImageryProvider(new C.UrlTemplateImageryProvider({url:new URL('t/',location.href).href+'{z}/{x}/{y}.jpg',tilingScheme:new C.GeographicTilingScheme(),tileWidth:2048,tileHeight:2048,maximumLevel:2,credit:new C.Credit('Real Solar System Textures (KSP-RO), CC BY-NC-SA, NASA verisinden',true)}));
  if (live) {
    layers.s2=L.addImageryProvider(denizli(new C.UrlTemplateImageryProvider({url:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg',maximumLevel:14,credit:new C.Credit('<a href="https://cloudless.eox.at" target="_blank" rel="noopener">EOxCloudless 2025</a> (Copernicus Sentinel)',true)}),[0,35,62],S2_U));
    layers.esri=L.addImageryProvider(denizli(new C.UrlTemplateImageryProvider({url:'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?blankTile=false',maximumLevel:DOKUNMA&&Math.min(screen.width,screen.height)<700?17:18,credit:new C.Credit('Powered by <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> | Esri, Vantor, Earthstar Geographics',true)}),[18,48,69],ESRI_U));
    layers.esri.alpha=0; layers.esri.show=false;
    layers.koyu=L.addImageryProvider(duzKatman(4,9,24)); layers.koyu.show=false; layers.koyu.alpha=0;
    layers.city=L.addImageryProvider(geceKatman()); layers.city.show=false; layers.city.alpha=0; renkAyar(0);
    for (const k of ['s2','esri']) layers[k].imageryProvider.errorEvent.addEventListener(()=>{});
  }
  quality(); mapInit(); applyImg(true);
  scene.preUpdate.addEventListener(tick);
  new ResizeObserver(()=>W.resize()).observe($('globe'));
  if (live&&HT._createMeshSync) araziIsci(HT,asilOrgu,merc);
  ready=true; if (sel.plane.uzay) uzSec(); $('fly').disabled=$('bYolcu').disabled=false; $('fly').textContent='Uç'; homeInfo(); devamBoya(); homeView(true);
}
/* çözünürlük kare hızına göre kendini ayarlar: cihaz yetişiyorsa keskin, zorlanırsa akıcı */
const KAL={s:0,tavan:9,ort:.02,t:0,sse:1.2,hed:.0285,kap:0,son:0,ak:.0167};
function quality(){ const r=Math.min(devicePixelRatio||1,3), q=+opt.q; KAL.en=q===1?Math.min(r,1.3):q===2?Math.min(r,2):r; KAL.s=KAL.en; KAL.tavan=9; KAL.t=0; KAL.son=0; KAL.sse=q===1?2:q===2?(DOKUNMA?1.4:1.2):.85; olcek(KAL.s); scene.postProcessStages.fxaa.enabled=q<3; kaliteSse(); }
function kaliteSse(){ const w=F&&F.eff||1, v=KAL.sse*(1+.2*Math.log2(Math.max(1,Math.min(w,60))))*(NIGHT.d>.8?1.3:1); if (Math.abs(scene.globe.maximumScreenSpaceError-v)>.02) scene.globe.maximumScreenSpaceError=v; }
function kaliteTick(dt){
  if (document.hidden||dt>.095) return; KAL.ort+=(dt-KAL.ort)*.04; if ((KAL.t+=dt)<3) return; KAL.t=0; kaliteSse(); const a=KAL.ort; let n=KAL.s;
  /* düşük güç modunda telefon ekranı saniyede 30 kareye kilitler; kaliteyi düşürmek işe yaramaz, boşuna bozma */
  if (a>.0315&&a<.0352) { if (KAL.son&&Math.abs(a-KAL.son)<.0012&&KAL.hed<.03) { KAL.hed=.037; n=KAL.en; KAL.tavan=9; BINA.r=1; } } KAL.son=a>.0315&&a<.0352?a:0;
  if (a>KAL.hed) { if (n>1.5) n=Math.max(1.5,n*.86); else if (BINA.k>.1&&BINA.r>.6) BINA.r=Math.max(.6,BINA.r*.85); else if (n>.95) n=Math.max(.95,n*.88); KAL.tavan=n*1.02; KAL.kap=0; }
  else if (a<KAL.hed*.72) { if ((KAL.kap+=3)>45) { KAL.tavan*=1.12; KAL.kap=0; } if (BINA.r<1) BINA.r=Math.min(1,BINA.r*1.1); else n=Math.min(KAL.en,KAL.tavan,n*1.08); }
  if (Math.abs(n-KAL.s)>.01) { KAL.s=n; olcek(n); }
}
/* KAL.s ekranın gerçek piksel oranıdır (1 = CSS pikseli). Cesium bunu ayrıca devicePixelRatio ile çarptığı için bölüyoruz:
   eskiden retina ekranda 4 kat (iPad), telefonda 6 kat piksel çiziliyordu; bellek taşıp sayfa çöküyordu */
function olcek(n){ W.resolutionScale=n/Math.max(1,devicePixelRatio||1); }

let gBusy=false;
async function applyImg(quiet){
  if (!W) return; const want=opt.img==='google';
  if (want && !gTiles && !gBusy) {
    const tok=store.get('tok',''); if (!tok) { if (!quiet) toast('Google 3B için önce anahtar gir'); opt.img='oto'; paintSet(); return; }
    gBusy=true; if (!quiet) toast('Google 3B bağlanıyor');
    try { if (/^AIza/.test(tok)) C.GoogleMaps.defaultApiKey=tok; else { C.GoogleMaps.defaultApiKey=undefined; C.Ion.defaultAccessToken=tok; }
      gTiles=await C.createGooglePhotorealistic3DTileset({onlyUsingWithGoogleGeocoder:true},{maximumScreenSpaceError:opt.q==='3'?12:20,cacheBytes:3e8,maximumCacheOverflowBytes:2e8}); scene.primitives.add(gTiles); toast('Google 3B açıldı');
    } catch (e) { const s=e&&(e.statusCode||(e.cause&&e.cause.statusCode)); toast(s===403?'Google bu hesaba 3B karoları vermiyor. Cesium ion anahtarını dene.':s===401?'Anahtar kabul edilmedi.':'Google 3B açılamadı.',6000); opt.img='oto'; optYaz(); paintSet(); }
    gBusy=false;
  }
  const on=opt.img==='google'&&!!gTiles&&!(F&&F.uzay); if (gTiles) gTiles.show=on; scene.globe.show=!on; if (scene.skyAtmosphere) scene.skyAtmosphere.show=true;
}
const isG = () => !!(gTiles&&gTiles.show);
function blend(agl){                              // yükseklikte bulutsuz mozaik, yakında en keskin görüntü
  if (!layers.s2) return; const t=opt.img==='s2'?0:opt.img==='esri'?1:1-smooth(3000,6400,agl);
  layers.esri.show=t>.01; layers.esri.alpha=t; layers.s2.show=true;   // s2 hep altta kalır: keskin karo gelene dek düz kahverengi yerine bulutsuz mozaik görünür
}
const carto=()=>carto.c||(carto.c=new C.Cartographic());
function groundAt(p){                             // deniz seviyesine göre zemin
  const c=carto(); c.latitude=p.lat; c.longitude=p.lon; c.height=0;
  if (isG()) { const h=scene.sampleHeight(c,F&&F.model?[F.model]:[]); return h===undefined?undefined:h-geoidAt(p.lat,p.lon); }
  if (!ELEV.on) return 0; const q=flatAt(p,0,true); if (q!==undefined) return q; const h=scene.globe.getHeight(c); return h===undefined||h<-500||h>9000?elevAt(p,10):h;   // yarım yüklenen karoda bir an saçma değer gelebiliyor
}
/* yedek haritada zemin kaba olduğu için uçak olduğundan yüksekte çizilir; göstergeler gerçek irtifayı yazar */
const visAlt = h => live===false ? h+smooth(30,1300,h)*(5e4+h*11) : h;
const hOff = p => isG()?geoidAt(p.lat,p.lon):0;
const v3 = (p,h) => C.Cartesian3.fromRadians(p.lon,p.lat,h);

/* ---------- harita öğeleri ---------- */
let pts, labs, arc, homePts;
function mapInit(){
  homePts=scene.primitives.add(new C.PointPrimitiveCollection()); pts=scene.primitives.add(new C.PointPrimitiveCollection()); labs=scene.primitives.add(new C.LabelCollection()); arc=scene.primitives.add(new C.PolylineCollection());
  const nf1=new C.NearFarScalar(1.5e6,1.5,2.2e7,.55), white=C.Color.WHITE, mid=C.Color.fromCssColorString('#ffffff').withAlpha(.65);
  for (const a of AIR) { if (a.t==='L') homePts.add({position:v3(a,a.el+200),pixelSize:5,color:white,scaleByDistance:nf1}); else if (a.t==='M') homePts.add({position:v3(a,a.el+200),pixelSize:3,color:mid,scaleByDistance:nf1}); }
}
const label=(a,txt,big)=>labs.add({position:v3(a,a.el+hOff(a)+40),text:txt,font:(big?'700 17px':'600 14px')+' Barlow, Arial, sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:4,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(0,-14),horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM,disableDepthTestDistance:big?Infinity:0});
function drawArc(a,b,lift){
  arc.removeAll(); if (!a||!b||a===b) return; const d=dist(a,b), n=Math.max(16,Math.min(160,d/5e4|0)), pp=[]; let p=a;
  for (let i=0;i<=n;i++) { const q=i===n?b:i===0?a:dest(a,course(a,b),d*i/n); pp.push(v3(q,600+Math.sin(i/n*Math.PI)*lift*d)); }
  arc.add({positions:pp,width:4,material:C.Material.fromType('Color',{color:C.Color.fromCssColorString('#ff5a14')})});
}
function homeMarks(){
  if (!ready) return; pts.removeAll(); labs.removeAll(); if (sel.plane.uzay&&UZ.y) { uzAnaYol(); return; }
  for (const a of [gezBas(),sel.to]) if (a) { pts.add({position:v3(a,a.el+300),pixelSize:13,color:C.Color.fromCssColorString('#ff5a14'),outlineColor:C.Color.WHITE,outlineWidth:3,disableDepthTestDistance:2e6}); const l=label(a,a.code||a.ad,true); l.disableDepthTestDistance=2e6; l.position=v3(a,a.el+300); }
  drawArc(gezBas(),sel.to,.06);
}
const home={lat:.6,lon:.5,r:1.6e7,tlat:.6,tlon:.5,tr:1.6e7,spin:true,drag:0};
const evYan=()=>innerWidth>=560&&innerHeight<=480?Math.min(480,innerWidth*.6)+20:innerWidth>=820?470:0;   // ana ekran paneli soldaysa kapladığı en, alttaysa 0
function homeView(jump){
  homeMarks(); const a=gezBas(),b=sel.to; home.spin=!a&&!b; home.izle=0; if (sel.plane.uzay) { home.spin=false; home.izle=1; home.tr=!evYan()?2.3e7:1.5e7; if (jump) home.r=home.tr*1.25; return; }
  if (a||b) { const m=a&&b?dest(a,course(a,b),dist(a,b)/2):a||b, d=a&&b?dist(a,b):6e5; home.tlat=clamp(m.lat,-1.35,1.35); home.tlon=m.lon; const vis=!evYan()?Math.min(innerWidth,innerHeight*.3)/innerHeight:Math.min(innerWidth-evYan(),innerHeight)/innerHeight; home.tr=clamp(d*(!evYan()?1.45:1.75)/vis/1.15,4e5,2.1e7); }
  if (jump) { home.lat=home.tlat; home.lon=home.tlon+.35; home.r=home.tr*1.25; }
}
function homeTick(dt){
  uzAna(dt);
  if (home.spin&&!home.drag) home.tlon=wrap(home.tlon+dt*.04); const k=1-Math.exp(-dt*3);
  home.lat+=(home.tlat-home.lat)*k; home.lon+=wrap(home.tlon-home.lon)*k; home.r*=Math.exp(Math.log(home.tr/home.r)*k);
  const wide=evYan(), cam=scene.camera; cam.setView({destination:C.Cartesian3.fromRadians(home.lon,home.lat,home.r),orientation:{heading:0,pitch:-Math.PI/2,roll:0}});
  const s=home.r*Math.tan(.5*cam.frustum.fovy), asp=cam.frustum.aspectRatio; if (wide) cam.moveLeft(s*asp*(wide/innerWidth)); else cam.moveDown(s*.66);
  if (layers.s2) { layers.s2.show=true; layers.esri.show=false; } homePts.show=home.r<9e6||true;
}

/* ---------- uçuş kurulumu ---------- */
const models={};
async function loadModel(P){ if (GLB[P.id]&&GLB[P.id].veri) try { return await gercekModel(P); } catch (e) { console.error(e); if (F&&F.P===P) { const g=F.b.ground; F.b=models[P.id]||(models[P.id]=buildPlane(livery(P))); F.alt+=F.b.ground-g; } }
  const b=models[P.id]||(models[P.id]=buildPlane(livery(P))); if (!b.gltf) b.gltf=toGltf(b);
  const m=await C.Model.fromGltfAsync({url:b.gltf,releaseGltfJson:false,allowPicking:false,incrementallyLoadTextures:false,environmentMapOptions:{enabled:false}}); if (m.environmentMapManager) m.environmentMapManager.enabled=false;
  return m; }
function pickRunway(I,P,crs,dep){                  // yön, uzunluk, yüzey ve park yerine yakınlığa göre en uygun pist
  let best=null; const need=P.vr*P.vr/3.2, rz=rzPist(I.a,P); for (const r of I.rws) for (const g of [1,-1]) { const h=g>0?r.hdg:wrap(r.hdg+Math.PI), o=g>0?r.A:r.B, u=V2.add([0,0],r.u,g), m=V2.add(o,u,dep?0:r.len*.6); let c=Math.abs(wrap(h-crs))*R2D*.55+Math.max(0,need-r.len)/11+(!r.hard&&P.vr>40?70:0)+(I.cen?V2.dist(m,I.cen)/130:0)+rz(h); if (!best||c<best.c) best={c,I,r,g,hdg:h,o,u,len:r.len,id:r.id[g>0?0:1],...frM(I.a,o)}; } return best;
}
const info=a=>{ const j=APT.get(a); return j&&j.info; };
function runwayEnd(a,crs,P,dep){                  // verilen rotaya en uygun pist başı
  const I=info(a); if (I&&I.rws.length) return pickRunway(I,P,crs,dep);
  const r=a.rw; if (!r) return {lat:a.lat,lon:a.lon,hdg:crs,len:1600,id:'',none:true};
  const A={lat:r.lat,lon:r.lon,hdg:r.hdg,len:r.len,id:r.le}, e=dest(r,r.hdg,r.len), B={lat:e.lat,lon:e.lon,hdg:wrap(r.hdg+Math.PI),len:r.len,id:r.he};
  const rz=rzPist(a,P), c=q=>Math.abs(wrap(q.hdg-crs))*R2D*.55+rz(q.hdg); return c(A)<=c(B)?A:B;
}
const turnR=P=>clamp(P.len*.5,8,38), wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
function rwAt(p,ext=20){ for (const I of shown) for (const r of I.rws) { const d=V2.sub(toM(I.a,p),r.A), al=V2.dot(d,r.u), cr=V2.cr(r.u,d); if (al>-ext&&al<r.len+ext&&Math.abs(cr)<r.w/2+8) return {I,r,al,cr}; } return null; }
let busy=false;
const F0={u:0};
/* ---------- yarım kalan uçuş: havadayken 5 saniyede bir ve sayfa kapanırken yazılır; iner inmez ya da uçuş bitirilince silinir ---------- */
let kayT=0;
function ucusYaz(){ if (!F||F.tur||F.zor||F.gor||gosVar()||F.ok||F.uzay||F.over||F.ground||F.kz||!F.from||dzTakip()) return; store.set('ucus',{t:Date.now(),from:F.from.icao,to:F.to?F.to.icao:null,plane:F.P.id,lat:F.lat,lon:F.lon,hdg:F.hdg,alt:F.alt,gs:F.gs,v:F.v,thr:F.thr,sure:F.t,dist:F.dist,total:F.total,maxAlt:F.maxAlt,ger:F.ger,hayk:hayUcus(),gez:F.gez&&{ad:F.gez.ad,lat:F.gez.lat,lon:F.gez.lon,el:F.gez.el},yk:yakYaz(),dt:F.dt?1:0,yol:F.yol&&{i:F.yol.i,r:F.yol.r,s:F.yol.s}}); }
function ucusSil(){ try { localStorage.removeItem(anahtar('ucus')); } catch {} }
function ucusOku(){ const u=store.get('ucus',null); if (!u||!(Date.now()-u.t<3*864e5)||![u.lat,u.lon,u.hdg,u.alt,u.gs,u.v,u.thr].every(Number.isFinite)) return null; const from=byCode.get(u.from), to=u.to?byCode.get(u.to):null, P=PLANES.find(p=>p.id===u.plane); return from&&P&&(to||!u.to)?{...u,from,to,P}:null; }
function ucusTick(dt){ hayKay(); defTick(); if ((kayT-=dt)>0) return; kayT=5; if (F.to&&dist(F,F.to)<3e5) apYenile(F.to); if (F.landed) ucusSil(); else ucusYaz(); }
function devamBoya(){ const b=$('devam'), u=ready?ucusOku():null; b.hidden=!u; if (u) b.lastElementChild.textContent=`${u.gez&&u.gez.ad?String(u.gez.ad):u.from.code+' → '+(u.to?u.to.code:'Serbest')}, ${u.to?km(dist(u,u.to))+' kaldı':u.P.name}`; dtDevam(); }
function devamEt(){ const u=ucusOku(); if (!u) { devamBoya(); return; } sel.from=u.from; sel.to=u.to; sel.plane=u.P; paintHome(); SES.n1=0; sesAc(); if (opt.ctl==='egim'&&!u.yol) egimIste(); startFlight(u.from,u.to,u.P,'hava',u); }
addEventListener('pagehide',ucusYaz); document.addEventListener('visibilitychange',()=>{ if (document.hidden) ucusYaz(); });
async function startFlight(from,to,P,mode,dv,tur){
  if (busy) return; busy=true; if (!dv||!dv.yeni) gezBirak(); to=yakRota(from,to,P,dv,tur); gerOrtam(dv&&(dv.ger||dv.gez&&dv.gez.gem)); const fb=$('fly'), ft=fb.textContent; fb.textContent='Havaalanı hazırlanıyor'; fb.disabled=$('bYolcu').disabled=true;
  try { const j=[wait(apInfo(from),dv&&dv.canli?1500:7000),wait(glbGet(P.id).catch(()=>{}),12000),wait(rzOnden(from,to),2500)]; if (to&&to!==from) { const q=apInfo(to).catch(()=>{}); if (dist(from,to)<1.5e5) j.push(wait(q,7000)); } await Promise.all(j); } catch {}
  if (duzGor().length&&F0.u) try { scene.globe._surface.invalidateAllTiles(); } catch {} F0.u=1;   // önceki uçuşta düzlenmeden kurulan arazi yenilensin
  fb.textContent=ft; fb.disabled=$('bYolcu').disabled=false; busy=false;
  kazaSil(); dzSil(); if (F&&F.model) scene.primitives.remove(F.model);
  const kaba=models[P.id]||(models[P.id]=buildPlane(livery(P))), b=GLB[P.id]&&GLB[P.id].veri?UCAK[P.id]:kaba, heli=!!P.heli, crs=to&&to!==from?course(from,to):(from.rw?from.rw.hdg:0), I=info(from);
  let s, rwy=null, taxi=null, air=mode==='hava'||(!heli&&!from.rw&&!(I&&I.rws.length)&&!(P.floats&&from.t==='W')&&from.t!=='S');
  if (heli&&!air) { const st=I&&I.stands.length&&I.G.N[I.stands[0].n].p, q=st?frM(from,st):from; s={lat:q.lat,lon:q.lon,hdg:crs,len:100}; }
  else { rwy=hayPist(HAY.bek,from,true)||runwayEnd(from,crs,P,true); if (mode==='park'&&!air&&rwy.r&&!P.floats) taxi=taxiOut(I,rwy.r,rwy.g,turnR(P)); const q=air?dest(rwy,rwy.hdg,rwy.len+1500):rwy.none?rwy:dest(rwy,rwy.hdg,Math.min(45+P.len*.5,rwy.len*.1)); s={...q,hdg:rwy.hdg,len:rwy.len}; if (!air&&rwy.len<P.vr*P.vr/5&&rwy.r) s={...dest(rwy,rwy.hdg,P.len*.5),hdg:rwy.hdg,len:rwy.len}; }
  F={P,b,from,to:to===from?null:to,lat:s.lat,lon:s.lon,hdg:s.hdg,roll:0,gam:0,pit:0,v:air?Math.max(P.vr*1.25,P.cruise*.6):0,alt:0,gs:ELEV.on?from.el:0,ground:!air,auto:true,thr:air?.65:0,len:s.len,rwHdg:s.hdg,phase:air?'nav':'roll',warp:1,paused:false,hold:air?.2:2.5,t:0,dist:0,total:to&&to!==from?dist(from,to):0,vs:0,maxAlt:0,spin:0,crash:0,model:null,rwy};
  if (taxi) { F.phase='taksi'; F.next='roll'; F.path=taxi.path; F.pI=I; F.ps=0; taxiPose(); }
  { const h=flatAt(F,0,true); if (h!==undefined&&!isG()) F.gs=h; else if (!air&&I&&I.rws.length&&ELEV.on&&!isG()) F.gs=hAt(I,F); }   // park yeri havaalanı rakımından farklı olabilir
  hayKur(dv); dtKur(dv); F.tk=tekerVar(P); F.gp=F.gc=F.tk&&air?0:1; try { onYukle(from,to); } catch (e) { console.warn('onyukle',e); } SES.n1=air?.62:0; SES.sonFt=undefined;
  F.alt=F.gs+(air?Math.max(900,P.ceil*.1):b.ground); if (!F.to) { F.auto=heli||!air; F.free=true; }
  if (dv&&dv.canli) dv=gerYer(dv,P); if (dv&&dv.yer) { Object.assign(F,dv.yer,{ger:dv.ger,rwHdg:dv.yer.hdg,total:dv.total,ground:true,v:0,phase:'taksi',next:'roll',path:null,hold:0,air:0}); const h=flatAt(F,0,true); F.gs=h!==undefined?h:I&&I.rws.length&&ELEV.on?hAt(I,F):F.gs; F.alt=F.gs+b.ground; F.gp=F.gc=1; ucusSil(); }   // kapıdan canlı kalkış
  else if (dv) { F.ger=dv.ger; Object.assign(F,{lat:dv.lat,lon:dv.lon,hdg:dv.hdg,rwHdg:dv.hdg,gs:dv.gs,alt:tur||dv.yeni?dv.alt:Math.max(dv.alt,dv.gs+600),v:heli?dv.v:Math.max(dv.v,P.vr*1.25),thr:Math.max(.3,dv.thr),t:dv.sure||0,dist:dv.dist||0,total:dv.total||F.total,maxAlt:dv.maxAlt||0}); try { onYukle({...from,lat:F.lat,lon:F.lon},to); } catch {} } else ucusSil();   // alçakta kalan uçuş 600 m'den sürer
  kayT=5; ipucuIlk();
  if (I) runwayLayer(I); setPlan(); if (F.to) { const me=F; apInfo(F.to).then(J=>{ if (F!==me) return; runwayLayer(J); if (F.phase!=='final'&&F.phase!=='stop'&&!(F.ground&&F.landed)) setPlan(); }).catch(()=>{}); }
  view.mode=0; view.yaw=0; view.pitch=0; view.zoom=1; view.hdg=F.hdg; home.spin=false; const yolcu=!tur&&!OKS.ders&&yolKur(dv,F.ground); yakKur(dv,tur); MM.z=0; warpMenu(false); viewMenu(false); SES.sonFt=undefined; NIGHT.t=0;
  document.body.classList.remove('home'); $('home').hidden=true; $('hud').hidden=false; $('hud').classList.remove('kule','uzay','okul','okucus','okdur'); $('card').hidden=true;
  homePts.show=false; pts.removeAll(); labs.removeAll(); arc.removeAll(); nearT=0; W.resize(); showGuide();
  $('pF').textContent=from.code; $('pT').textContent=F.to?F.to.code:'Serbest'; $('planeIcon').innerHTML=silhouette(kaba); if (F.to) drawRoute();
  scene.globe.tileCacheSize=DOKUNMA?(Math.min(screen.width,screen.height)>=700?400:320):opt.q==='1'?300:700; paintHud(); snd();
  gezKur(dv); ekKontrol(); if (tur) tur.balon2?balKur():tur.gemi?gemKur(tur):tur.akr?akrKur(tur):tur.hdg?zorKur(tur):tur.hd?gorKur(tur):turKur(tur); else if (OKS.ders) okKur(); else if (yolcu) { if (F.yol.bt>=YOL_BIN) toast(F.ger?`${F.ger.ad} canlı. Koltuğun ${F.yol.ad||'pencere kenarı'}`:F.yol.ad?`Koltuğun ${F.yol.ad}. İyi uçuşlar`:'Misafir koltuğundasın. İyi uçuşlar',3800); } else toast(yakSoz()||(F.hay&&!(dv&&dv.hayk)?`${hayAdi(F.hay)} yanında uçuyor. Kumanda otopilotta, istediğin an al`:dv&&dv.canli?`${F.ger.ad} canlı izleniyor. İstediğin an kumandayı al`:dv&&dv.yer?`${F.ger.ad} canlı izleniyor. Kalkışına kadar biraz bekleyebilirsin`:dv&&dv.yeni?(dzTakip()?'Gemi canlı izleniyor. Sürükleyip çevresinde dön, Görünüm tuşundan kaptan köşküne geç':F.to?`${F.gez.ad} üstündesin, otopilot varışa uçuyor`:`${F.gez.ad} solunda. Otopilot çevresinde dolanıyor, istediğin an kumandayı al`):dv?(F.auto?'Kaldığın yerden devam, kumanda otopilotta':'Kaldığın yerden devam, kumanda sende'):air?'Havadasın, kumanda otopilotta':taxi?`Park yerinden ${rwy.id} pistine taksi`:mode==='park'&&!heli?'Bu havaalanının taksi yolu çizimi yok, pistten başlıyorsun':rwy&&rwy.id?`${from.code} pist ${rwy.id}, kalkışa hazır`:'Kalkışa hazır'),yakSoz()?6500:3800);
  try { const me=F, m=await loadModel(P); if (F===me) { F.model=scene.primitives.add(m); } } catch (e) { console.error(e); toast('Uçak modeli yüklenemedi',4000); }
}
function drawRoute(){ arc.removeAll(); }
function setPlan(){                               // varış pisti, süzülüş, seyir irtifası
  if (!F.to) { F.plan=null; return; } const P=F.P,a=F.to, J=info(a), hs=P.heli&&J&&J.stands.length?frM(a,J.G.N[J.stands[0].n].p):a, e=P.heli?{lat:hs.lat,lon:hs.lon,hdg:course(F,a),len:100}:gerPist(a)||hayVaris(a)||zorVaris(a)||runwayEnd(a,course(F,a),P,false);
  const el=!ELEV.on?0:e.r?lerp(e.r.hA,e.r.hB,e.g>0?Math.min(.5,300/e.len):1-Math.min(.5,300/e.len)):a.el, aim=P.heli?{lat:e.lat,lon:e.lon}:dest(e,e.hdg,F.zor&&F.zor.T.nk||Math.min(320,e.len*.13,e.len*.22-160)), vapp=P.heli?18:P.vr*1.03, DD=P.heli?1500:clamp(190*vapp,2800,15500), d=dist(F,a);
  F.plan={...e,esik:dist(e,aim),lat:aim.lat,lon:aim.lon,el,vapp,D:DD,iaf:dest(aim,e.hdg+Math.PI,DD*1.3),cruise:Math.max(el,F.from&&ELEV.on?F.from.el:0)+clamp(d*.03,450,P.ceil*.93)}; if (F.ger&&F.ger.h) F.plan.cruise=Math.max(el+600,Math.min(F.plan.cruise,F.ger.h)); if (F.acil&&F.acil.tip!=='yakit') F.plan.cruise=Math.max(el+450,Math.min(F.alt,F.acil.k<1?P.ceil*.55:1e9)); if (F.zor) zorPlan();
}

/* ---------- otopilot: hedef yatış, uçuş yolu açısı, hız ---------- */
function pilot(dt){
  const P=F.P, pl=F.plan, v=Math.max(F.v,1), agl=F.alt-F.gs, o={roll:0,gam:0,v:P.cruise};
  const climbG=vs=>Math.asin(clamp(vs/v,-.35,.42)), lim=Math.min(P.bank,28)*D2R;
  if (F.tur&&!F.ground) return turPilot(dt,o);
  if (F.gor&&(P.heli||!F.ground)) return gorPilot(dt,o);
  if (F.gemi) return gemPilot(dt,o);
  if (acilSuz()&&!F.ground) return suzPilot(dt,o);
  if (F.gez&&!pl&&!F.ground) return gezPilot(dt,o);
  const lowV=agl<3000&&P.cruise>140?Math.min(P.cruise,135):F.alt<9000?Math.min(P.cruise,265):P.cruise;
  if (F.ground) { o.v=F.phase==='stop'?0:P.vr*1.2+20; if (P.heli) o.v=0; else if (F.phase==='stop'&&F.tx&&!gzAcik()) { const d=F.tx.exit-rwAlong(); o.v=Math.max(8,Math.min(Math.max(F.v,15),Math.sqrt(64+2*1.9*Math.max(0,d-6)))); if (d<1) startTaxiIn(); } return o; }
  if (P.heli) {
    if (F.phase==='roll') { o.v=0; o.gam=null; o.vs=3.5; if (agl>60) F.phase='nav'; return o; }
    if (!pl) { o.v=P.cruise; o.gam=null; o.vs=clamp((F.gs+500-F.alt)*.1,-4,P.climb*.6); return o; }
    const d=dist(F,pl), e=wrap(rzBas(course(F,pl))-F.hdg); o.roll=d<40?0:clamp(e*1.4,-lim,lim); o.v=Math.abs(e)>1.2&&d<3000?Math.min(12,d*.05):Math.min(P.cruise,Math.sqrt(2*1.1*Math.max(0,d-12))); o.gam=null;
    const tgt=d>1800?Math.min(pl.cruise,pl.el+350+d*.08):d>60?pl.el+60+d*.16:Math.min(pl.el,F.gs)-1; const safe=terrainSafe(250); o.vs=clamp(((d>1800?Math.max(tgt,safe):tgt)-F.alt)*.16,-(d<60?clamp(agl*.14,.6,3):6),P.climb); F.left=d; if (d<60) o.v=Math.min(o.v,Math.max(0,d*.18)); return o;
  }
  if (F.phase==='roll'||F.phase==='climb') { F.phase='climb'; o.v=lowV; o.gam=Math.min(climbG(P.climb*.95),13*D2R); if (F.pas&&pl) { o.gam=Math.min(o.gam,climbG(clamp((600-agl)*.12,-3,P.climb))); if (agl>260&&dist(F,pl)*Math.cos(wrap(course(pl,F)-pl.hdg-Math.PI))<-60) F.pas=0; } if (!F.pas&&agl>(P.vr>45?260:110)) { F.phase='nav'; if (pl) setPlan(); } o.roll=clamp(wrap(rzBas(F.rwHdg)-F.hdg),-.2,.2); return o; }
  if (!pl) { o.roll=0; o.v=lowV; const t=F.gs+Math.min(1500,P.ceil*.3); o.gam=climbG(clamp((t-F.alt)*.08,-P.climb,P.climb)); return o; }
  const rec=pl.hdg+Math.PI, d=dist(F,pl), bt=wrap(course(pl,F)-rec), al=d*Math.cos(bt), cr=d*Math.sin(bt); // al: eşikten geriye, cr: sağ/sol sapma
  if (F.zor&&F.phase==='nav') return zorPilot(dt,o);
  if (F.phase==='nav') {
    const di=dist(F,pl.iaf); F.left=di+pl.D*1.3; const turn=v*v/(G*Math.tan(lim))/1.25, yuk=F.acil&&F.alt-pl.el>F.left*.0524+180; if (yuk&&di<Math.max(pl.D*1.1,turn*1.2)) o.roll=lim*.85;   // acilde yüksekse yaklaşma noktasında daire çizerek alçal
    if (yuk) {} else if (di<Math.max(turn*1.15,700)||(al>pl.D*.45&&Math.abs(cr)<al*.45&&d<pl.D*2.1&&(!F.acil||F.alt-pl.el<al*.0524+190))) F.phase='final';
    const e=wrap(rzBas(course(F,pl.iaf))-F.hdg); if (!o.roll) o.roll=clamp(e*1.35,-lim,lim);
  } else if (F.phase==='final') {
    F.left=Math.max(al,0); const look=Math.max(v*13,260), trk=pl.hdg+clamp(Math.atan2(cr,look),-1.0,1.0), e=wrap(rzBas(trk)-F.hdg); o.roll=clamp(e*1.7,-lim,lim);
    if (al<-pl.len*.75&&agl>25||(F.go||0)<4&&pl.r&&(al<-Math.min(pl.len*.75,Math.max(pl.len*.4,700))&&agl>F.b.ground+2||!P.floats&&al<300&&Math.abs(cr)>pl.r.w/2+20&&agl<40)||(al<pl.D*.2&&Math.abs(cr)>420&&agl>60)) { F.phase='nav'; F.go=(F.go||0)+1; setPlan(); if (F.go>2) { const s=F.plan.D*1.2, q=dest(F.plan,F.plan.hdg+Math.PI,s); F.lat=q.lat; F.lon=q.lon; F.hdg=F.plan.hdg; F.alt=F.plan.el+s*.0524+F.b.ground; F.phase='final'; F.left=s; F.roll=F.gam=0; } else { toast('Pas geçiliyor, yeniden yaklaşılacak'); telPas(); } }
  }
  const s=F.left, eg=pl.egim||.0524, prof=pl.el+s*eg, cv=Math.sqrt(pl.vapp**2+2*.45*Math.max(0,s-pl.D*.62)); o.v=Math.min(lowV,cv);
  if (F.phase==='final') {
    const h=F.alt-F.b.ground-(pl.r&&al<pl.esik+60?F.gs:Math.max(pl.el,Math.min(F.gs,pl.el+60)));   // pistin üstünde altındaki gerçek zemin: aşağı eğimli pistte havada kalmasın
    let vs=-v*eg+(prof-(F.alt-F.b.ground))*.16; if (prof>F.alt+60&&s>pl.D*.5) vs=Math.min(vs,0); vs=clamp(vs,-v*Math.max(.115,eg*1.4),P.climb*.8);
    const fl=Math.max(6,v*.16); if (h<fl) { vs=Math.max(vs,-(.55+h*.19)+(pl.r?Math.min(0,(pl.r.hB-pl.r.hA)*pl.g/pl.r.len*v||0):0)); o.v=pl.vapp*.95; F.flare=true; } o.gam=climbG(vs); return o;
  }
  let alt=Math.min(pl.cruise,prof); if (F.left>pl.D*2) alt=Math.max(alt,terrainSafe(500)); alt=Math.min(alt,P.ceil);
  const mc=P.climb*clamp(1-.65*F.alt/P.ceil,.2,1); o.gam=climbG(clamp((alt-F.alt)*.07,-Math.max(P.climb*1.1,v*.075),mc)); if (o.gam>15*D2R) o.gam=15*D2R; return o;
}
/* ---------- taksi ---------- */
const rwAlong=()=>{ const w=F.plan; const t=V2.dot(V2.sub(toM(w.I.a,F),w.r.A),w.r.u); return w.g>0?t:w.r.len-t; };
function taxiPose(){ const p=F.path, L=Math.max(3,F.P.len*.3), q=pathAt(p,F.ps).p, e0=V2.unit(V2.sub(p.p[1],p.p[0])), n=p.p.length, e1=V2.unit(V2.sub(p.p[n-1],p.p[Math.max(0,n-3)])), a=F.ps+L>p.len?V2.add(p.p[n-1],e1,F.ps+L-p.len):pathAt(p,F.ps+L).p, b=F.ps<L?V2.add(p.p[0],F.pd||e0,F.ps-L):pathAt(p,F.ps-L).p, d=V2.sub(a,b), g=frM(F.pI.a,q); F.lat=g.lat; F.lon=g.lon; F.hdg=Math.atan2(d[0],d[1]); }
function startTaxiIn(){ const w=F.plan, cur=toM(w.I.a,F), p=F.tx.make(cur); if (!p) { F.tx=null; return; } F.path=p; F.pI=w.I; F.ps=0; F.pd=V2.add([0,0],w.r.u,w.g); F.next='park'; F.phase='taksi'; showGuide(); toast(F.tx.stand.ref?`Pistten çıkılıyor, ${F.tx.stand.ref} kapısına taksi`:'Pistten çıkılıyor, park yerine taksi'); }
function taxiStep(dt){
  const q=pathAt(F.path,F.ps), vt=mdTaksiHiz(q.v); F.v+=clamp(vt-F.v,-2.2*dt,1*dt); if (vt<.05&&F.v<.3) F.v=0; else if (F.v<.6&&F.ps<F.path.len-1) F.v=vt<.6?Math.max(F.v,0):.6; F.ps+=F.v*dt; F.dist+=F.v*dt; taxiPose();
  if (F.ps<F.path.len-.4) return; F.gd&&F.gd.length&&showGuide(); if (F.next==='roll') { const w=F.rwy; F.phase='roll'; F.rwHdg=w.hdg; F.hdg=w.hdg; const o=toM(w.I.a,F), t=V2.dot(V2.sub(o,w.o),w.u); F.len=w.len-t; F.path=null; F.hold=1.6; F.v=0; toast(`Pist ${w.id}, kalkış`); } else { F.v=0; F.phase='stand'; arrived(); }
}
/* pist ekseninde tut: otopilotta tam, elle uçarken hafif; hızlıyken pist kenarını aşma */
function keepRunway(dt,x){
  const w=rwAt(F,F.auto?0:60); if (!w) return; const h=w.r.hdg, g=Math.cos(F.hdg-h)>0?0:Math.PI, e=wrap(h+g-F.hdg); let c=w.cr; const lim=Math.max(2,w.r.w/2-4);
  if (F.auto) c*=Math.exp(-dt*1.1); else { if (Math.abs(x)<.07&&Math.abs(e)<.2&&F.v>6) { c*=Math.exp(-dt*.3); F.hdg=wrap(F.hdg+e*(1-Math.exp(-dt*1.2))); } if (F.v>13&&Math.abs(c)>lim) { c=Math.sign(c)*lim; F.hdg=wrap(F.hdg+e*(1-Math.exp(-dt*3))); } }
  if (Math.abs(c-w.cr)<1e-4) return; const n=[-w.r.u[1],w.r.u[0]], p=frM(w.I.a,V2.add(V2.add(w.r.A,w.r.u,w.al),n,c)); F.lat=p.lat; F.lon=p.lon;
}
/* ---------- rota boyunca karoları önceden ısıt: tarayıcı önbelleğe alır, uçak gelince görüntü hemen açılır ---------- */
const ON={q:[],aktif:0,id:0};
function onYukle(from,to){
  ON.q=[]; const id=++ON.id; if (!HI.hz||!to) return;
  const v=p=>[Math.cos(p.lat)*Math.cos(p.lon),Math.cos(p.lat)*Math.sin(p.lon),Math.sin(p.lat)], A=v(from), B=v(to), om=Math.acos(clamp(A[0]*B[0]+A[1]*B[1]+A[2]*B[2],-1,1)), D=dist(from,to);
  const ara=f=>{ if (om<1e-6) return {lat:from.lat,lon:from.lon}; const a=Math.sin((1-f)*om)/Math.sin(om), b=Math.sin(f*om)/Math.sin(om), q=[A[0]*a+B[0]*b,A[1]*a+B[1]*b,A[2]*a+B[2]*b]; return {lat:Math.atan2(q[2],Math.hypot(q[0],q[1])),lon:Math.atan2(q[1],q[0])}; };
  const kare=(p,z)=>{ const n=2**z, x=Math.floor((p.lon/D2R+180)/360*n), s=Math.sin(p.lat), y=Math.floor((.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n); return [clamp(x,0,n-1),clamp(y,0,n-1)]; };
  const gor=new Set(), ekle=u=>{ if (!gor.has(u)) { gor.add(u); ON.q.push(u); } }, cevre=(p,z,r,U)=>{ const [x,y]=kare(p,z), n=2**z; for (let j=-r;j<=r;j++) for (let i=-r;i<=r;i++) ekle(U(z,(x+i+n)%n,clamp(y+j,0,n-1))); };
  const ter=(z,x,y)=>`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  for (const p of [from,to]) { cevre(p,8,1,S2_U); cevre(p,10,1,S2_U); cevre(p,9,1,ter); }   // önce iki havaalanı çevresi
  for (const z of [7,9,10]) { const kar=40075e3*Math.cos(Math.min(1.2,Math.abs((from.lat+to.lat)/2)))/2**z, n=Math.min(400,Math.ceil(D/(kar*.7))); for (let i=0;i<=n;i++) { const p=ara(i/n); cevre(p,z,z<10?1:0,S2_U); if (z===9) cevre(p,z,0,ter); } }
  for (const p of [from,to]) { for (const z of [12,13,14,15]) cevre(p,z,1,ESRI_U); cevre(p,16,2,ESRI_U); }
  if (ON.q.length>900) ON.q.length=900;
  setTimeout(()=>onPompa(id),2500);
}
function onPompa(id){ if (id!==ON.id) return; while (ON.aktif<3&&ON.q.length) { const u=ON.q.shift(); ON.aktif++; fetch(u,{priority:'low'}).then(r=>r.ok&&r.blob()).catch(()=>{}).finally(()=>{ ON.aktif--; setTimeout(()=>onPompa(id),40); }); } }
/* ---------- havaalanı sınırı: yerde yalnızca pist, taksi yolu ve apron üstünde gidilir ---------- */
function zeminAlan(I){
  if (I._za) return I._za; const segs=[], polys=[], CE=250, grid=new Map();
  for (const r of I.rws) { const e=60, hw=Math.max(r.w||0,30)/2+10; segs.push({a:V2.add(r.A,r.u,-e),b:V2.add(r.A,r.u,r.len+e),hw}); }
  for (const f of I.raw||[]) { if (f.t===2&&(f.c==='taxiway'||f.c==='taxilane'||f.c==='parking_position')) for (let i=0;i<f.p.length-1;i++) segs.push({a:f.p[i],b:f.p[i+1],hw:f.c==='taxiway'?16:13});
    else if (f.t===3&&(f.c==='apron'||f.c==='taxiway'||f.c==='runway')&&f.p.length>2) polys.push({p:f.p}); }
  if (I.G) for (const e of I.G.E) if (e.r<0) segs.push({a:I.G.N[e.a].p,b:I.G.N[e.b].p,hw:14});   // birleştirme kolları
  const ekle=(x0,y0,x1,y1,k)=>{ for (let x=Math.floor(x0/CE);x<=Math.floor(x1/CE);x++) for (let y=Math.floor(y0/CE);y<=Math.floor(y1/CE);y++) { const g=x*100003+y; (grid.get(g)||grid.set(g,[]).get(g)).push(k); } };
  segs.forEach((s,i)=>{ s.d=V2.sub(s.b,s.a); s.l2=Math.max(1e-6,V2.dot(s.d,s.d)); ekle(Math.min(s.a[0],s.b[0])-s.hw,Math.min(s.a[1],s.b[1])-s.hw,Math.max(s.a[0],s.b[0])+s.hw,Math.max(s.a[1],s.b[1])+s.hw,i); });
  polys.forEach((q,i)=>{ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for (const [x,y] of q.p) { x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y); } ekle(x0,y0,x1,y1,-1-i); });
  return I._za={segs,polys,grid,CE};
}
function zeminMesafe(I,p){   // 0: izinli alanda; yoksa en yakın izinli noktaya uzaklık ve o nokta
  const Z=zeminAlan(I), cx=Math.floor(p[0]/Z.CE), cy=Math.floor(p[1]/Z.CE), seen=new Set(); let d=1e9, q=null;
  const kenar=(a,b)=>{ const s=V2.sub(b,a), t=clamp(V2.dot(V2.sub(p,a),s)/Math.max(1e-6,V2.dot(s,s)),0,1), c=V2.add(a,s,t), e=V2.dist(p,c); if (e<d) { d=e; q=c; } };
  for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) { const g=Z.grid.get((cx+i)*100003+cy+j); if (!g) continue; for (const k of g) { if (seen.has(k)) continue; seen.add(k);
    if (k>=0) { const s=Z.segs[k], t=clamp(V2.dot(V2.sub(p,s.a),s.d)/s.l2,0,1), c=V2.add(s.a,s.d,t), e=V2.dist(p,c)-s.hw; if (e<=0) return {d:0}; if (e<d) { d=e; q=V2.add(c,V2.unit(V2.sub(p,c)),s.hw); } }
    else { const P2=Z.polys[-1-k].p; if (inPoly(p,P2)) return {d:0}; for (let m=0;m<P2.length;m++) kenar(P2[m],P2[(m+1)%P2.length]); } } }
  return {d,q};
}
function zeminSinir(p0,dt){
  const I=shown.find(I=>I.rws.length&&dist(I.a,F)<9000);
  if (!I) { if (!F.landed&&!F.belly) return; F.v=Math.max(0,Math.min(F.v,F.zv??F.v)-2.5*dt); F.zv=F.v; if (F.v<2) { F.lat=p0.lat; F.lon=p0.lon; F.v=0; } if (F.t-(F.zT||-99)>8) { F.zT=F.t; toast('Havaalanı dışındasın: burada taksi yapılamaz'); } return; }
  F.zv=undefined; if (F.v>19.5&&!rwAt(F,30)) F.v=Math.max(19.5,F.v-3.5*dt);   // taksi yolunda en çok 70 km/sa
  const a=toM(I.a,p0), b=toM(I.a,F), r1=zeminMesafe(I,b); if (r1.d<=0) return; F.zN=(F.zN||0)+1;
  const r0=zeminMesafe(I,a); if (!r1.q) { if (r0.d<=0) { F.lat=p0.lat; F.lon=p0.lon; F.v=0; } return; }
  const n=V2.unit(V2.sub(b,r1.q)), m=V2.sub(b,a), dis=V2.dot(m,n); if (dis<=0&&r1.d<=r0.d+.01) return;   // içeri dönüyorsa serbest
  let c=V2.sub(m,[n[0]*dis,n[1]*dis]), np=V2.add(a,c); const r2=zeminMesafe(I,np); if (r2.d>0&&r2.q) np=r2.q;   // sınır boyunca kaydır
  const g=frM(I.a,np); F.lat=g.lat; F.lon=g.lon;
  const t=[-n[1],n[0]], h=[Math.sin(F.hdg),Math.cos(F.hdg)], tt=V2.dot(h,t)>=0?t:[-t[0],-t[1]], hd=Math.atan2(tt[0],tt[1]), sert=clamp(V2.dot(h,n),0,1);   // burnu kenara paralel çevir, hızı kes
  F.hdg=wrap(F.hdg+wrap(hd-F.hdg)*(1-Math.exp(-dt*2.5))); F.v=Math.min(F.v*Math.exp(-dt*(1+5*sert)),8);
  if (F.t-(F.zT||-99)>8) { F.zT=F.t; toast('Pist ve taksi yolunun dışına çıkılamaz'); }
}
/* elle inişte hafif hizalama: alçakken ve pistle aynı yöne bakarken eksene doğru çek, kullanıcı yatırınca bırak */
function alignAssist(o,x){
  if (F.P.heli||F.ground||F.alt-F.gs>260||F.vs>1.5) return; let best=null;
  for (const I of shown) for (const r of I.rws) { const d=V2.sub(toM(I.a,F),r.A), al=V2.dot(d,r.u), cr=V2.cr(r.u,d), g=Math.cos(F.hdg-r.hdg)>0?0:Math.PI, t=g?r.len-al:al; if (t<-5000||t>r.len||Math.abs(cr)>420||Math.abs(wrap(r.hdg+g-F.hdg))>.5) continue; if (!best||Math.abs(cr)<Math.abs(best.cr)) best={cr:g?-cr:cr,h:r.hdg+g}; }
  if (best) { const e=wrap(rzBas(best.h,.5)+clamp(Math.atan2(best.cr,Math.max(F.v*6,150)),-.45,.45)-F.hdg); o.roll+=clamp(e*1.6,-.3,.3)*(1-Math.min(1,Math.abs(x)*1.4)); }
}
let safeT=0, safeV=-1e9;
function terrainSafe(m){ if (!ELEV.on) return -1e9; if (F.t-safeT>2||F.t<safeT) { safeT=F.t; safeV=-1e9; for (const s of [0,20,45,80,120,170]) { const h=elevAt(dest(F,F.hdg,F.v*s)); if (h!==undefined) safeV=Math.max(safeV,h); } } return safeV+m; }

/* ---------- fizik ---------- */
function step(dt){
  const P=F.P; F.t+=dt; let o;
  if (F.ok) { okStep(dt); return; }
  if (F.kz) { kazaStep(dt); return; }
  if (F.akr) { akrStep(dt); return; }
  if (F.bal) { balStep(dt); return; }
  if (F.gemi) { gemSur(dt); if (F.ground) { gemYer(dt); return; } }
  if (F.hold>0) { F.hold-=dt; return; }
  if (gzKk()) { if (F.tk) tekerAdim(dt); gzKalkis(dt); return; }
  if (gzAcik()&&!F.ground) { if (F.tk) tekerAdim(dt); gzStep(dt); return; }
  if (F.tk) tekerAdim(dt);
  if (F.auto) { o=pilot(dt); if (F.ground&&gzAcik()&&!GZ.yr) o.v=gzRule(dt)??o.v; }
  else { const x=clamp(input.x+input.kx+input.tx,-1,1), y=clamp(input.y+input.ky+input.ty,-1,1); F.thr=clamp(F.thr+input.kt*dt*.5,0,1);
    const gm=P.bank>60?55:P.heli?0:P.vr>60?16:24; o={roll:x*P.bank*D2R,gam:y*gm*D2R,v:F.ground?(F.thr<.3?F.thr/.3*13:lerp(13,P.max,(F.thr-.3)/.7)):P.heli?F.thr*P.max:lerp(P.vr*.95,P.max,F.thr),x,y}; if (P.heli) { o.gam=null; o.vs=Math.max(y*P.climb,-(1.4+Math.max(0,F.alt-F.gs-F.b.ground)*.16)); } }
  if (!F.auto) alignAssist(o,clamp(input.x+input.kx+input.tx,-1,1));
  if (!F.auto&&F.tk&&!F.ground&&F.gp>.5) o.v=Math.min(o.v,clamp(P.cruise*.62,P.vr*1.45,P.vr*2.1));   // açık teker uçağı yavaşlatır
  if (F.gemi) gemYardim(o,dt);
  F.thrShow=F.auto?clamp((o.v-F.v)*.08+.45+F.gam*2,.05,1):F.thr;
  if (F.acil) acilEtki(o,dt); if (F.yk) { yakStep(dt); if (F.yk.bit&&P.heli) yakOto(o); }
  /* yerde */
  if (F.ground&&F.phase==='taksi'&&F.auto) { if (gzYr()) gzTaksi(dt); else if (F.path) { const h=F.hdg; taxiStep(dt); if (F.landed) F.hdg=wrap(h+clamp(wrap(F.hdg-h),-.5*dt,.5*dt)); } else gzPark(); const g=F.gNow; if (g!==undefined) F.gs+=(g-F.gs)*(1-Math.exp(-dt*2.5)); F.alt=F.gs+F.b.ground; F.roll=0; F.pit*=Math.exp(-dt*4); F.vs=0; return; }
  if (F.ground&&F.belly) { F.v=Math.max(0,F.v-(F.v>3?5.5:2)*dt); move(F.v*dt); const g=F.gNow; if (g!==undefined) F.gs+=(g-F.gs)*(1-Math.exp(-dt*3)); F.by=(F.by||0)*Math.exp(-dt*6); F.alt=F.gs+tekerOlc(F.b).gobek+F.by; F.roll*=Math.exp(-dt*4); F.pit+=(-.8*D2R-F.pit)*(1-Math.exp(-dt*3)); F.vs=0; if (F.v<.3&&!F.over) karinBitti(); return; }
  if (F.ground) {
    const need=P.vr*P.vr/(2*.62*Math.max(350,F.len)), acc=Math.max(P.acc,need), mw=!F.auto&&F.landed&&!P.heli&&F.v>8?rwAt(F,0):null, left=mw?Math.max(30,(Math.cos(F.hdg-mw.r.hdg)>0?mw.r.len-mw.al:mw.al)-P.len*.6-20):F.plan&&F.phase==='stop'?Math.max(15,F.plan.r?F.plan.len-rwAlong()-P.len*.6-15:F.plan.len*.8-F.rolled):800, brk=Math.max(F.tx?3.4:2.6,F.v*F.v/(2*left));
    if (P.heli) { F.v=Math.max(0,F.v-3*dt); if ((F.auto&&F.phase!=='stop')||(o.vs>.5)) { F.ground=false; F.alt+=.3; F.vs=1; } }
    else { const tv=o.v; F.v=tv>F.v?Math.min(tv,F.v+acc*dt):Math.max(tv,F.v-brk*dt);
      if (F.auto) { const ref=F.phase==='stop'&&F.plan?F.plan.hdg:F.rwHdg; F.hdg=wrap(F.hdg+clamp(wrap(ref-F.hdg),-.12*dt,.12*dt)); } else F.hdg=wrap(F.hdg+(o.x||0)*dt*Math.min(.55,F.v/Math.max(7,P.len*.42))*clamp(1.25-F.v/60,.08,1)+(F.v>12?rzYan(F.hdg)*.0011*Math.min(1,F.v/60)*dt:0));   // yan rüzgâr burnu kendine çevirir
      if (F.v>=P.vr&&F.phase!=='stop'&&(F.auto||o.y>.15||F.v>P.vr*1.45)) { F.rot=(F.rot||0)+dt; F.gam=0; if (F.rot>.9) { F.ground=false; F.hop=1; F.rot=0; F.vs=1; F.gam=1*D2R; if (F.phase==='roll') F.phase='climb'; } } else F.rot=0; }
    const mv=F.v*dt, p0={lat:F.lat,lon:F.lon}; move(mv); if (!P.heli) keepRunway(dt,o.x||0); if (!P.heli&&!P.floats&&!F.auto) zeminSinir(p0,dt); F.rolled=(F.rolled||0)+mv; const g=F.gNow; if (g!==undefined) F.gs+=(g-F.gs)*(F.v<1?1-Math.exp(-dt*6):1-Math.exp(-dt*Math.max(2,F.v/18)));
    F.alt=F.gs+F.b.ground; F.roll*=Math.exp(-dt*4); F.pit+=((F.rot?Math.min(F.rot,1)*8*D2R:0)-F.pit)*(1-Math.exp(-dt*4)); F.vs=0;
    if (F.phase==='stop'&&F.v<.4&&F.auto) { const w=F.plan; if (!F.back&&w&&w.r&&w.I.G&&!P.heli) { F.back=1; const t=taxiBack(w.I,w.r,w.g,rwAlong(),turnR(P)); if (t) { F.tx=t; startTaxiIn(); return; } } arrived(); }
    else if (F.landed&&!F.auto&&F.v<.4&&F.to&&dist(F,F.to)<7000) { F.still=(F.still||0)+dt; const w=rwAt(F); if (w&&w.I.G&&w.I.stands.length) { if (F.still>1.5&&!F.told) { F.told=1; toast('Pisti boşalt: gazı hafif aç, yeşil ışıkları izle. Ya da otopiloti aç.',6000); manualGuide(); } } else if (F.still>2.5) arrived(); } else F.still=0;
    return;
  }
  /* havada */
  rzSalla(o,dt);
  const rr=P.bank>60?5:P.vr>60?1.15:2.2; F.roll+=clamp((o.roll-F.roll)*(1-Math.exp(-dt*rr)),-2*dt,2*dt);
  if (P.heli) { F.vs+=(o.vs-F.vs)*(1-Math.exp(-dt*1.6)); F.hdg=wrap(F.hdg+(G*Math.tan(F.roll)/Math.max(F.v,11))*dt); }
  else { let g=o.gam; const cap=F.auto?1:2.2, mx=P.climb*cap*acilTir()*yakAgir()*clamp(1.15-F.alt/P.ceil,0,1), gl=Math.asin(clamp(mx/Math.max(F.v,1),0,1)); if (g>gl) g=gl; F.gam+=(g-F.gam)*(1-Math.exp(-dt*(F.flare?2.4:P.bank>60?2.6:1.1))); F.vs=F.v*Math.sin(F.gam); F.hdg=wrap(F.hdg+clamp(G*Math.tan(F.roll)/Math.max(F.v,20)*1.25,-.9,.9)*dt); }
  const a=P.acc*(F.auto?.7:1); F.v+=clamp(o.v-F.v,-a*.9*dt,a*dt);
  move(F.v*Math.cos(F.gam)*dt); rzSurukle(dt); F.alt+=F.vs*dt; F.maxAlt=Math.max(F.maxAlt,F.alt);
  const aoa=P.heli?0:(1.5+7*clamp((P.vr*1.7-F.v)/P.vr,0,1))*D2R; F.pit+=((P.heli?-F.v/P.max*11*D2R+(F.auto?0:clamp((o.v-F.v)*-.01,-.1,.1)):F.gam+aoa)-F.pit)*(1-Math.exp(-dt*3));
  if (F.gemi&&gemHava()) return;
  if (F.gNow!==undefined) F.gs=F.gNow; const kar=F.tk&&F.gp<.999, floor=F.gs+(kar&&!F.auto?tekerOlc(F.b).gobek:F.b.ground); if (F.hop&&F.alt>floor+12) F.hop=0;
  if (F.alt<=floor) {
    const sink=-F.vs; if ((F.gor||F.zor||F.tur||F.gez&&F.t-F.gez.t0<90)&&gorBos()) return; if (F.gor&&P.floats&&gorSu(sink,floor)) return; F.alt=floor;
    if (F.auto&&!P.heli&&!acilSuz()&&(F.phase!=='final'||F.left>420)) { F.gam=Math.max(F.gam,.06); return; }
    if (F.hop&&!F.auto&&!kar&&sink<3) { if (o.y>.05&&F.v>=P.vr*.97) { F.gam=Math.max(F.gam,.035); return; } F.ground=true; F.rot=F.gam=F.vs=0; if (F.phase==='climb') F.phase='roll'; return; }   // yukarı eğimli pistte kalkarken teker değdi: iniş değil, gaz kesilmez
    if (kazaAcik()) { if (!P.floats&&(!F.auto||acilSuz()||F.yk&&F.yk.bit)&&kzSu()) { KZ.e=sink; kazaBasla('su'); return; } if (!F.auto) { const k=kazaMi(sink); if (k===2) { kazaBasla(); return; } if (k&&!kar) { kazaTeker(sink); return; } } }
    else if (!F.auto&&(sink>Math.max(6,P.climb*.75)||Math.abs(F.roll)>35*D2R)) { sesOlay('carp'); crash(); return; }
    sesOlay('temas',sink); efDegme(sink); KOK.js=Math.min(.03,.004+Math.max(0,sink)*.005); if (kar) { if (F.auto) F.gp=F.gc=1; else { F.belly=true; F.gp=F.gc=0; F.ground=true; F.landed=true; F.sink=Math.max(0,sink); F.gam=0; F.phase='yer'; F.flare=false; F.thr=0; paintThr(); toast('Gövde üstü iniş! Tekerlekler kapalıydı.',5000); return; } }
    tekerKoy(sink);
  }
}
function tekerKoy(sink){
  const P=F.P; F.ground=true; F.landed=true; F.sink=Math.max(0,sink); F.rolled=0; F.gam=0; F.phase=F.auto?'stop':'yer'; F.flare=false; F.len=F.plan?F.plan.len:1500; if (F.auto&&F.plan&&F.plan.r&&!P.heli&&!acilSuz()) F.tx=taxiIn(F.plan.I,F.plan.r,F.plan.g,rwAlong(),F.v,turnR(P)); if (!F.auto) { F.thr=0; paintThr(); toast(sink<1.5?'Tereyağı gibi iniş':sink<3.5?'Güzel iniş':'Sert iniş'); }
}
function move(d){ const q=dest(F,F.hdg,d), dc=F.hdg-course(F,q); F.lat=q.lat; F.lon=q.lon; F.dist+=d; if (d>50) { /* büyük daire boyunca yön değişimi */ F.hdg=wrap(F.hdg+Math.sin(F.hdg)*Math.tan(F.lat)*d/RE); } else F.hdg=wrap(F.hdg+Math.sin(F.hdg)*Math.tan(clamp(F.lat,-1.55,1.55))*d/RE); }
function maxWarp(){ const agl=F.alt-F.gs; if (F.kz||F.ok||gzAcik()) return 1; if (F.tur) return F.auto?5:3; if (F.zor) return F.auto?3:1; if (F.gor) return F.auto||agl>150?3:1; if (F.bal) return F.alt-F.gs>60?5:1; if (F.akr) return F.auto&&F.akr.ev!=='yap'?3:1; if (F.gemi) return F.auto&&!F.ground&&agl>60?3:1; if (acilSuz()) return 3; if (F.ground) return F.auto?10:3; if (!F.auto) return 10; if (F.phase==='final') return agl<150?3:agl<900?10:20; if (F.phase==='climb'||agl<400) return 10; return F.left&&F.left<F.plan?.D*2.4?20:200; }

/* ---------- çerçeve ---------- */
let last=0, hudT=0, nearT=0, miniT=0, gT=0;
function tick(){
  const now=performance.now(), ham=Math.min(.1,(now-last)/1000||.016); last=now; KAL.ak+=(ham-KAL.ak)*(Math.abs(ham-KAL.ak)>.012?.6:.2); const dt=KAL.ak;   // ölçüm titremesini yumuşat
  if (!F) { homeTick(dt); nightTick(dt,{lat:home.lat,lon:home.lon},2e4); binaTick(dt); if (nav) nav.show=false; return; }
  if (!F.paused) kaliteTick(ham); durTus();
  if (F.uzay) { (F.ray?rayTick:F.kule?kulTick:uzTick)(dt); return; }
  rzTick(dt);
  if (!F.paused&&!F.over) {
    gT-=dt; if (gT<=0||F.ground||F.alt-F.gs<400) { gT=isG()?.25:.1; F.gNow=F.gemi?F.gs:groundAt(F); }
    if (F.hold>0&&F.phase==='roll'&&F.auto&&scene.globe.show&&!scene.globe.tilesLoaded&&(F.wait=(F.wait||0)+dt)<9) F.hold=.8;   // pist görüntüsü gelmeden kalkma
    const w=Math.min(F.warp,maxWarp()), T=dt*w, agl=F.alt-F.gs, h=agl<600||F.ok||F.akr?.04:agl<2500?.1:.25, n=Math.min(260,Math.ceil(T/h)); F.eff=w; const me=F;
    for (let i=0;i<n&&F===me&&!F.over;i++) step(T/n);
    if (F===me&&!F.over&&!F.kz) { yakTick(dt*w); ucusTick(dt); }
  }
  place(dt); dzOnce(dt); camera(dt); okTick(dt); hvTick(dt); gzTick(); hayTick(dt); trTick(dt); dzTick(dt); mdTick(dt); if (KUL.I) kulUcus(dt); rayUcus(dt); turTick(dt); zorTick(dt); gorTick(dt); gemTick(dt); akrTick(dt); balTick(dt); telTick(dt); yolTick(dt); rehTick(dt); acilTick(dt); kazaTick(dt); efTick(dt); blend(F.alt-F.gs); nightTick(dt,F,F.alt-F.gs); navLights(F.ax); if (F.kz) nav.show=false; guideTick(); binaTick(dt); if (NIGHT.d>.3||F.ok) papiTick(); sesTick(dt);
  if ((hudT-=dt)<0) { hudT=.12; hud(); } if ((nearT-=dt)<0) { nearT=1.2; duzYeni(); nearby(); } if ((miniT-=dt)<0) { miniT=MM.z>3?.2:.4; mini(); }
}
let izF=60; const A3={};                                     // yeniden kullanılan vektörler
function axes(lat,lon,hdg,pit,roll){
  const sl=Math.sin(lat),cl=Math.cos(lat),so=Math.sin(lon),co=Math.cos(lon), E=[-so,co,0],N=[-sl*co,-sl*so,cl],U=[cl*co,cl*so,sl], mix=(a,x,b,y,c=[0,0,0],z=0)=>[a[0]*x+b[0]*y+c[0]*z,a[1]*x+b[1]*y+c[1]*z,a[2]*x+b[2]*y+c[2]*z];
  const h=mix(N,Math.cos(hdg),E,Math.sin(hdg)), r=mix(N,-Math.sin(hdg),E,Math.cos(hdg)), f=mix(h,Math.cos(pit),U,Math.sin(pit)), u=mix(U,Math.cos(pit),h,-Math.sin(pit));
  return {E,N,U,f,r:mix(r,Math.cos(roll),u,-Math.sin(roll)),u:mix(u,Math.cos(roll),r,Math.sin(roll)),mix};
}
const c3=a=>new C.Cartesian3(a[0],a[1],a[2]);
/* zeminin uçağın altındaki eğimi: [burun yukarı, sağa yatış]. h(ileri,sola) zemin yüksekliği verir; iki yan çok farklıysa (pistin ucu, çukur) düz olan sayılır */
function yerEgim(h,len,gen){
  const o=h(0,0), al=(a,b)=>o===undefined?0:(a=a===undefined?null:a,b=b===undefined?null:b,a===null&&b===null?0:a===null?b:b===null?a:Math.abs(a-b)>.06?Math.abs(a)<Math.abs(b)?a:b:(a+b)/2), d=clamp(len*.3,2,18), w=clamp(gen*.12,1,5), k=(x,z,m)=>{ const v=h(x,z); return v===undefined?undefined:(v-o)/m; };
  return [clamp(Math.atan(al(k(d,0,d),k(-d,0,-d))),-.24,.24),clamp(-Math.atan(al(k(0,w,w),k(0,-w,-w))),-.1,.1)];
}
/* yerde duran uçak pistin eğimine yatar (Lukla'da burun tekeri havada kalıyordu). F.pit ve F.roll pistin yüzeyine göredir; F.egp ve F.egr çizime eklenir, F.egz zeminin kendi eğimidir (gölge) */
function yerDurus(dt){
  if (F.gemi||F.akr||F.bal) { F.egp=F.egr=0; F.egz=null; return; } const agl=F.alt-F.gs-F.b.ground; if (agl>80) F.egz=null; else if ((F.egt=(F.egt||0)-dt)<0||!F.egz) { F.egt=isG()?.8:.1; F.egh=yerEgim((f,l)=>groundAt(dest(l?dest(F,F.hdg-Math.PI/2,l):F,F.hdg,f)),F.P.len,F.P.span); if (!F.egz) F.egz=[...F.egh]; }
  const Z=F.egz; if (Z) for (let i=0;i<2;i++) Z[i]+=(F.egh[i]-Z[i])*(1-Math.exp(-dt*7)); if (F.egw===undefined) F.egw=F.ground?1:0; F.egw+=((F.ground?1:0)-F.egw)*(1-Math.exp(-dt*(F.ground?5:1.6))); if (!F.ground&&F.egw<.002) F.egw=0; F.egp=Z?Z[0]*F.egw:0; F.egr=Z?Z[1]*F.egw:0;
}
/* çizilen arazi karosu kaba ya da eskiyse pist hesaplanandan alçak veya yüksek görünür: uçak görünen yüzeye oturur (F.yz) */
function yerYuzey(dt){
  if (F.gemi||F.akr||F.bal||!ELEV.on||isG()||live===false) { F.yz=0; return; }
  if ((F.yzt=(F.yzt||0)-dt)<0) { F.yzt=.1; F.yzh=0; if (F.alt-F.gs-F.b.ground<40) { const g=flatAt(F,0,true); if (g!==undefined) { const c=carto(); c.latitude=F.lat; c.longitude=F.lon; const h=scene.globe.getHeight(c); if (h!==undefined&&Math.abs(h-g)<9) F.yzh=h-g; } } }
  F.yz=F.yz===undefined?F.yzh:F.yz+(F.yzh-F.yz)*(1-Math.exp(-dt*9));
}
/* havaalanı düzlüğü uçuş başladıktan sonra hazır olduysa yakındaki eski arazi yenilenir */
const duzGor=()=>FLAT.filter(z=>!z.gr&&(z.gr=1));
function duzYeni(){ const yeni=duzGor(); if (F&&yeni.length&&!F.uzay&&yeni.some(z=>dist(F,z.a)<4e4)) try { scene.globe._surface.invalidateAllTiles(); } catch {} }
function place(dt){
  if (F.kz) return kazaYer(dt);
  yerDurus(dt); yerYuzey(dt); const x=hvSars(axes(F.lat,F.lon,F.hdg,F.pit+F.egp,F.roll+F.egr)), o=v3(F,visAlt(F.alt)+hOff(F)+.08+(F.yz*F.egw||0)); F.ax=x; F.pos=o;
  sunLight(x);
  const m=F.model; if (!m||F.bal) return;
  m.modelMatrix=new C.Matrix4(x.f[0],-x.r[0],x.u[0],o.x, x.f[1],-x.r[1],x.u[1],o.y, x.f[2],-x.r[2],x.u[2],o.z, 0,0,0,1);
  m.show=view.mode!==1&&view.mode!==5; const ust=view.mode===12&&F.akr?34:view.mode===3?Math.round(clamp(Math.min(innerWidth,innerHeight*1.6),320,1100)*.26):0; if (m.minimumPixelSize!==ust) { m.minimumPixelSize=ust; m.maximumScale=ust?60:undefined; }   // kuşbakışında gerçek model, ekranda okunur boyda
  if (!m.ready) return; if (!m._u) { m._u=1; if (!m._gercek&&m.imageBasedLighting) m.imageBasedLighting.imageBasedLightingFactor=new C.Cartesian2(1,0); ambient(m); }
  const rpm=F.paused||acilSuz()?0:F.ok?F.ok.rpm/80:(F.P.heli?22:F.P.nose||F.P.props?30:0)*(F.ground&&F.phase==='stop'&&F.v<.4?.15:1); F.spin+=rpm*dt;
  const tk=m.getNode('takim'); if (tk) { const kpk=m._kpk??(m._kpk=!!(UCAK[F.P.id]?.har||[]).some(h=>h[1].startsWith('kapak'))), gp=!F.tk?1:kpk?clamp((F.gp-.2)/.8,0,1):F.gp; tk.show=gp>.04; if (F.tk&&m._tkp!==gp) { m._tkp=gp; const s=Math.max(.04,gp), y=tekerOlc(F.b).tku*(1-s); tk.matrix=gp>=1?C.Matrix4.IDENTITY:new C.Matrix4(1,0,0,0, 0,s,0,y, 0,0,1,0, 0,0,0,1); } }   // teker gövdeye doğru toplanır; kapaklı uçakta önce kapak açılır, en son kapanır
  if (m._gercek) { const g=m.getNode('golge'), y=F.alt-F.gs; if (g) { g.show=y<90&&!isG(); if (g.show) { const R=C.Matrix3.multiply(C.Matrix3.fromRotationX(F.pit+F.egp-(F.egz?F.egz[0]:0)),C.Matrix3.fromRotationZ(-(F.roll+F.egr-(F.egz?F.egz[1]:0))),new C.Matrix3()); g.matrix=C.Matrix4.fromRotationTranslation(R,C.Matrix3.multiplyByVector(R,new C.Cartesian3(0,-y+.06,0),new C.Cartesian3())); } } m._boya.setUniform('u_gece',smooth(.25,.75,NIGHT.d)); }
  for (const p of F.b.parts) { const n=m.getNode(p.name); if (n&&!(F.acil&&F.acil.yan&&!F.P.heli&&p.pos[0]*F.acil.yan>.5)) n.matrix=C.Matrix4.fromRotationTranslation(p.axis==='z'?C.Matrix3.fromRotationZ(F.spin):p.axis==='y'?C.Matrix3.fromRotationY(F.spin):C.Matrix3.fromRotationX(F.spin*3),new C.Cartesian3(...p.pos)); }
}
const TKKAM={dargovde:[-2.45,-4.4],isjeti:[-1.22,-3.4],turboprop:[-1.92,-2.7],deniz:[-2.05,-3.6],planor:[-.5,-2.4]};   // teker kamerasının yeri (yükseklik, boy); yoksa eski kameranın tekerin arkasındaki eşi
function camera(dt){
  const x=F.ax, P=F.P, cam=scene.camera, o=[F.pos.x,F.pos.y,F.pos.z], U=x.U; let p,d,u=U;
  view.idle+=dt; if (view.idle>4&&!kbIc()&&!dzGor()&&view.mode!==15) { const k=Math.exp(-dt*.8), y=turYaw(), t=turPit(); view.yaw=y+(view.yaw-y)*k; view.pitch=t+(view.pitch-t)*k; }
  view.hdg=wrap(view.hdg+wrap((F.akr?F.akr.kh:F.hdg)-view.hdg)*(1-Math.exp(-dt*(F.bal?.22:F.ground?4:1.8)*Math.max(1,(F.eff||1)*.6))));
  if (F.bal&&view.mode===0) for (let i=0;i<3;i++) o[i]+=U[i]*10.5;
  if (view.mode===0) {
    const size=Math.max(P.len,P.span), ko=F.ok&&OKK.kam, r=(ko?ko[2]*clamp(.95/cam.frustum.aspectRatio,1,1.4):size*1.75*clamp(.95/cam.frustum.aspectRatio,1,1.45))*view.zoom+(ko?0:3), y=ko?okDis(dt)+view.yaw:view.hdg+view.yaw, el=clamp((ko?ko[1]:13*D2R)+view.pitch,-.25,1.45), h=axes(F.lat,F.lon,y,0,0);
    p=x.mix(o,1,h.f,-Math.cos(el)*r,U,Math.sin(el)*r+size*.05); const tgt=x.mix(o,1,U,size*.1); d=norm3(sub3(tgt,p));
    const pc=C.Cartographic.fromCartesian(c3(p),undefined,carto.d||(carto.d=new C.Cartographic())); if (pc) { const g=ELEV.on&&!isG()?scene.globe.getHeight(pc):undefined, min=(g===undefined?(F.ground?F.gs+hOff(F):-50):g)+1.6; if (pc.height<min) { p=x.mix(p,1,U,min-pc.height); d=norm3(sub3(tgt,p)); } }
  } else if (view.mode===1) {
    const e=F.b.eye, j=kTitre(dt), h=kCanli(dt), z=F.ok&&okKamera(dt,h,cam.frustum.aspectRatio||1), gp=z?z.p:h.p; KOK.gpos=gp; p=x.mix(x.mix(o,1,x.r,gp[0]-e[0],x.u,gp[1]+e[1]),1,x.f,gp[2]+e[2]); view.yaw=clamp(view.yaw,-2.1,2.1); const yw=view.yaw+j[0]+h.yaw+(z?z.y:0), q=x.mix(x.f,Math.cos(yw),x.r,Math.sin(yw)), pt=view.pitch+(z?z.t:KOK.bp*(cam.frustum.aspectRatio>1?1:.55))+j[1]+h.pit; d=norm3(x.mix(q,Math.cos(pt),x.u,Math.sin(pt))); u=x.mix(x.u,Math.cos(h.rol),x.r,-Math.sin(h.rol));
  } else if (kbAcik()) {   // 3B yolcu kabini
    const g=kbGoz(dt), t=kbTaban(); p=x.mix(x.mix(x.mix(o,1,x.r,-g.g[0]),1,x.u,t[1]+g.g[1]),1,x.f,t[2]+g.g[2]); const q=x.mix(x.f,Math.cos(g.ya),x.r,Math.sin(g.ya)); d=norm3(x.mix(q,Math.cos(g.pt),x.u,Math.sin(g.pt))); u=x.mix(x.u,Math.cos(g.rol),x.r,-Math.sin(g.rol));
  } else if (view.mode===2||view.mode===8) {
    const e=F.b.win; p=x.mix(x.mix(o,1,x.r,-e[0]-.25,x.u,e[1]),1,x.f,e[2]); const ya=-Math.PI/2+clamp(view.yaw,-.9,.9)+(P.heli?0:.44), q=x.mix(x.f,Math.cos(ya),x.r,Math.sin(ya)), pt=-.2+view.pitch; d=norm3(x.mix(q,Math.cos(pt),x.u,Math.sin(pt))); u=x.u;
  } else if (view.mode===5) {   // kokpitin arkasından geniş bakış
    const e=F.b.eye, km=KMETA[P.id], h=kCanli(dt), gp=(km&&km.genis||[KOK.cl||e[0],.2,-.9]).map((v,i)=>v+h.p[i]), j=kTitre(dt), ey=x.mix(x.mix(o,1,x.r,-e[0],x.u,e[1]),1,x.f,e[2]); p=x.mix(x.mix(ey,1,x.r,gp[0],x.u,gp[1]),1,x.f,gp[2]); KOK.gpos=gp;
    view.yaw=clamp(view.yaw,-1.6,1.6); const yw=view.yaw+j[0]+h.yaw*.6, q=x.mix(x.f,Math.cos(yw),x.r,Math.sin(yw)), pt=view.pitch+(km&&km.genisBp||-.2)*(cam.frustum.aspectRatio>1?1:.6)+j[1]+h.pit*.6; d=norm3(x.mix(q,Math.cos(pt),x.u,Math.sin(pt))); u=x.mix(x.u,Math.cos(h.rol*.6),x.r,-Math.sin(h.rol*.6));
  } else if (view.mode===4) {   // iniş takımı kamerası: ana tekerlerin arkasından, gövde altından öne bakar
    const b=F.b, k=b.kam||[0,-(b.ground*.55),Math.max(1.6,P.len*.16)], tz=b.tz!==undefined?b.tz:0, n=TKKAM[P.id]||[k[1],tz-Math.abs(k[2]-tz)], j=kTitre(dt); p=x.mix(x.mix(o,1,x.u,n[0]),1,x.f,n[1]);
    const yw=view.yaw+j[0], pt=clamp(-.12+view.pitch+j[1],-1.4,.6), q=x.mix(x.f,Math.cos(yw),x.r,Math.sin(yw)); d=norm3(x.mix(q,Math.cos(pt),x.u,Math.sin(pt))); u=x.u;
  } else if (view.mode===12&&gosVar()) { const z=izCam(dt,cam.frustum.aspectRatio||1); p=z.p; const a=norm3(sub3(z.t,p)), q=norm3(cross3(a,U)), c=Math.cos(view.yaw), s=Math.sin(view.yaw); d=[0,1,2].map(i=>a[i]*c+q[i]*s-U[i]*view.pitch*.6); izF=z.fov*view.zoom;
  } else if (view.mode===15&&F.bal) { const z=balGoz(x); p=z.p; d=z.d; u=z.u;
  } else if (dzGor()) { const z=dzKamera(x,cam.frustum.aspectRatio||1); p=z.p; d=z.d; u=z.u;
  } else { const r=(live===false?3.2e5+visAlt(F.alt):Math.max(500,(F.alt-F.gs)*.35+900))*view.zoom; p=x.mix(o,1,U,r); d=U.map(v=>-v); u=axes(F.lat,F.lon,view.hdg,0,0).f; }
  const asp=cam.frustum.aspectRatio||1, fv=(view.mode===12?clamp(izF,3,95):view.mode===5?(asp>1?100:88):view.mode===1?(asp>1?90:80):view.mode===4?(asp>1?100:92):kbAcik()||view.mode===15?(asp>1?84:78):60)*D2R; if (Math.abs(cam.frustum.fov-fv)>1e-5) cam.frustum.fov=fv; const nr=(view.mode===1||view.mode===5)&&KOK.m&&KOK.m.show||kbAcik()?.03:view.mode===15?.05:.4; if (cam.frustum.near!==nr) cam.frustum.near=nr;
  const dd=norm3(d); let rt=cross3(dd,u); rt=norm3(rt); u=cross3(rt,dd); cam.setView({destination:c3(p),orientation:{direction:c3(dd),up:c3(u)}});
  if (view.mode===1||view.mode===5) { const k=v=>[v[0]*x.r[0]+v[1]*x.r[1]+v[2]*x.r[2],v[0]*x.u[0]+v[1]*x.u[1]+v[2]*x.u[2],v[0]*x.f[0]+v[1]*x.f[1]+v[2]*x.f[2]]; kTick(dt,k(rt),k(u),k(dd),KOK.gpos,view.mode===5); }
  kbTick();
}

/* ---------- göstergeler ---------- */
const eta=s=>{ if (!isFinite(s)) return ''; s=Math.max(0,s); const t=Math.round(s/60), h=Math.floor(t/60), m=t%60; return h?`${h} sa ${m} dk`:m<1?'1 dk':`${m} dk`; };
/* otopilotun kalan süresi: pilot() hızının aynısı (yaklaşırken yavaşlar), kalan yol boyunca toplanır */
function kalanSure(L){
  const P=F.P, pl=F.plan; if (F.tur&&F.auto) return L/Math.max(20,Math.min(F.tur.T.v||P.cruise,P.cruise)); if (gzAcik()) return gzSure(F,F.to,gzInYon(),F.ger.pist?L:0); if (!pl||P.heli) return L/P.cruise;
  const V=s=>{ const h=Math.min(pl.cruise-pl.el,s*.0524); return Math.min(P.cruise,h<3e3&&P.cruise>140?135:h+pl.el<9e3?265:1e4,Math.sqrt(pl.vapp**2+.9*Math.max(0,s-pl.D*.62))); };
  let T=0, s=0; const son=Math.min(L,4e5); for (;s<son;s+=1e3) T+=Math.min(1e3,son-s)/V(s+500); return T+(L-son)/V(1e7);
}
const km=d=>opt.unit==='m'?(d<10000?(d/1000).toFixed(1).replace('.',','):n0(d/1000))+' km':n0(d/1852)+' nm';
function hud(){
  if (F.ray) return; if (F.uzay) return F.kule?kulHud():uzHud();
  tekerBoya();
  const m=opt.unit==='m', agl=Math.max(0,F.alt-F.gs-F.b.ground), hd=((F.hdg*R2D)%360+360)%360;
  $('iS').textContent=n0(m?F.v*3.6:F.v/KT); $('uS').textContent=m?'km/sa':'knot'; const A=F.ground?0:(agl<900?agl:F.alt); $('iA').textContent=n0(m?A:A/.3048); $('uA').textContent=(m?'m ':'ft ')+(agl<900?'yerden':'yükseklik');
  $('iH').textContent=n0(hd)+'°'; $('uH').textContent=['kuzey','kuzeydoğu','doğu','güneydoğu','güney','güneybatı','batı','kuzeybatı'][Math.round(hd/45)%8];
  if (F.to) { const left=F.auto&&F.left&&F.phase!=='climb'&&F.phase!=='roll'?F.left:dist(F,F.to), f=clamp(1-dist(F,F.to)/Math.max(1,F.total),0,1); $('pD').textContent=gzYr()?'Park yerine, canlı':gzKk()&&F.ground?(F.phase==='roll'?'Kalkış koşusu':GZ.bek>8?'Bekliyor':'Piste gidiyor')+', canlı':F.phase==='stop'?'İndi':F.phase==='taksi'&&F.path?`${F.next==='roll'?'Piste':'Park yerine'} ${km(Math.max(0,F.path.len-F.ps))}`:`${km(left)}, ${eta(kalanSure(left))}`; $('track').firstElementChild.style.width=f*100+'%'; $('track').lastElementChild.style.left=f*100+'%'; }
  else { $('pD').textContent=km(F.dist); if (!F.tur) $('track').lastElementChild.style.left=$('track').firstElementChild.style.width=0; }
  const bw=$('bWarp').lastElementChild, e=F.eff||1; bw.textContent=F.paused?'duraklatıldı':gzAcik()?`canlı, ${gzGec()/1e3} sn`:e<F.warp?`×${e} (şimdilik)`:'×'+F.warp;
  rzHud(); const tx=F.phase==='taksi'&&F.auto, pg=!tx&&!F.yol&&pasOlur(), bs=$('bSkip'); bs.firstChild.textContent=pg?'Pas geç':tx?'Taksiyi':'Varışa'; bs.lastChild.textContent=pg?'tekrar':'atla'; $('bSkip').hidden=!(pg||tx?pg||gzYr()||gzKk()||F.path&&F.path.len-F.ps>120:F.plan&&F.auto&&!F.ground&&!acilSuz()&&!F.zor&&F.left>F.plan.D*3.2);
  if (F.tur) turHud(); if (F.gor) gorHud(); if (F.gemi) gemHud(); if (F.akr) akrHud(); if (F.bal) balHud(); yakHud();
  $('thr').lastElementChild.textContent=F.ground&&F.thr<.31?'Taksi':'Gaz';
}
function nearby(){
  if (F.tur||F.ok||F.gor||gosVar()) { $('near').textContent=''; labs.removeAll(); pts.removeAll(); return; }
  const agl=F.alt-F.gs, n=nearAir(F,clamp(30+agl/100,30,170),a=>a.t!=='H'&&a.t!=='B'); let c=n.find(x=>x[1].t==='L'||x[1].t==='M')||n[0];
  const big=n.find(x=>x[1].city&&x[0]<60000&&(x[1].t!=='S')); const q=big||c; $('near').textContent=q&&q[1].city?`${q[0]<9000?'Altında':'Yakında'}: ${q[1].city}, ${country(q[1].cc)}`:(ELEV.on&&F.gs<1&&agl>300?'Altında: deniz':''); if (F.hay) $('near').textContent=hayYazi(); if (F.acil) $('near').textContent=acilYazi();
  labs.removeAll(); pts.removeAll(); if (opt.lab!=='1') return; if (F.gez&&!F.gez.gem&&dist(F,F.gez)<4e4) { const y={...F.gez,el:Math.max(F.gez.el,elevAt(F.gez,9)||0)}; label(y,y.ad,true); pts.add({position:v3(y,y.el+hOff(y)+40),pixelSize:9,color:C.Color.fromCssColorString('#ff5a14'),outlineColor:C.Color.WHITE,outlineWidth:2}); } const W2={L:0,M:1,W:2,S:3}; const L=n.filter(x=>(x[0]>1500||agl>500)&&(x[1].t!=='S'||!/-\d/.test(x[1].code))&&(live!==false||x[1]===F.to||(x[1].t==='L'&&x[1]!==F.from&&x[0]>4e4))).sort((a,b)=>W2[a[1].t]*4e4+a[0]-W2[b[1].t]*4e4-b[0]).slice(0,agl>4000?14:9);
  for (const [,a] of L) { const dst=a===F.to; pts.add({position:v3(a,a.el+hOff(a)+40),pixelSize:dst?11:7,color:dst?C.Color.fromCssColorString('#ff5a14'):C.Color.WHITE,outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:2}); label(a,a.t==='S'||!a.iata?(a.city||a.name).slice(0,24):a.iata+'  '+(a.city||a.name).split(/[,(]/)[0].slice(0,22),dst); }
}
const mImg=new Image(); mImg.src=EARTH;
/* küçük harita: 0 = rotanın tamamı, artı değerler uçağı ortalayıp yakınlaştırır */
const MM={z:0,zf:0,tiles:new Map(),max:0};
const mercY=la=>{ la=clamp(la,-1.48,1.48); return (1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2; }, mercLat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)));
function miniTile(z,x,y){                         // canlı uydu karosu; hazır değilse bir üst karodan parça
  const k=z+'/'+x+'/'+y; let t=MM.tiles.get(k); if (!t) { t=new Image(); t.onload=()=>{ t.ok=true; miniT=0; }; t.onerror=()=>{ t.bad=true; }; t.src=`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/${z}/${y}/${x}.jpg`; MM.tiles.set(k,t); if (MM.tiles.size>220) MM.tiles.delete(MM.tiles.keys().next().value); }
  if (t.ok) return [t,0,0,256]; for (let d=1;d<=z&&d<7;d++) { const p=MM.tiles.get((z-d)+'/'+(x>>d)+'/'+(y>>d)); if (p&&p.ok) { const s=256>>d, m=(1<<d)-1; return [p,(x&m)*s,(y&m)*s,s]; } } return null;
}
function mini(){
  const cv=$('mini'); if (!F||!cv.offsetWidth) return; const r=2, w=cv.offsetWidth*r, h=cv.offsetHeight*r; if (cv.width!==w||cv.height!==h) { cv.width=w; cv.height=h; } const g=cv.getContext('2d');
  /* rotayı sığdıran temel yakınlık */
  const N=96, bas=F.org||F.from, crs=F.to?course(bas,F.to):0, R=[]; if (F.zor) F.zor.P.forEach((p,i,L)=>{ if (i%4===0||i===L.length-1) R.push([p[1]/(2*Math.PI)+.5,mercY(p[0])]); }); else if (F.to) for (let i=0,x0=null;i<=N;i++) { const q=dest(bas,crs,F.total*i/N); let x=q.lon/(2*Math.PI)+.5; if (x0!==null) x=x0+((x-x0+1.5)%1-.5); x0=x; R.push([x,mercY(q.lat)]); } else if (F.gor) (F.gor.P?F.gor.P.filter((p,i,L)=>i%6===0||i===L.length-1):[gorBas(F.gor.T),...F.gor.hd].map(q=>[q.lat,q.lon])).forEach(p=>R.push([p[1]/(2*Math.PI)+.5,mercY(p[0])])); else if (F.tur) F.tur.T.P.forEach((p,i,L)=>{ if (i%4===0||i===L.length-1) R.push([p[1]/(2*Math.PI)+.5,mercY(p[0])]); });
  let base=gosVar()||dzTakip()?12+Math.log2(w/420):F.ray?12.4+Math.log2(w/420):F.kule?13+Math.log2(w/420):F.uzay?Math.log2(w/256):5.2+Math.log2(w/420), cx, cy; const px=F.lon/(2*Math.PI)+.5, py=mercY(F.lat);
  if (R.length) { const X=R.map(p=>p[0]), Y=R.map(p=>p[1]), x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y); base=clamp(Math.log2(Math.min(w*.74/Math.max(1e-7,x1-x0),h*.7/Math.max(1e-7,y1-y0))/256),Math.log2(w/256),13); cx=(x0+x1)/2; cy=(y0+y1)/2; }
  MM.max=(live===false?7.5:15.5)-base; MM.min=Math.log2(w/256)-base; const zf=clamp(base+MM.z,base+MM.min,base+MM.max), S=256*2**zf; MM.zf=zf; if (MM.z||!R.length) { cx=px; cy=py; }
  cy=clamp(cy,h/2/S,1-h/2/S); if (S<=h) cy=.5; const sx=x=>w/2+(((x-cx+1.5)%1+1)%1-.5)*S, sy=y=>h/2+(y-cy)*S;
  g.fillStyle='#0b2e4a'; g.fillRect(0,0,w,h); g.imageSmoothingQuality='high';
  const top=cy-h/2/S, left=cx-w/2/S;
  if (live) { const z=clamp(Math.round(zf-.35),0,14), n=2**z, s=S/n; for (let y=Math.max(0,Math.floor(top*n));y<=Math.min(n-1,Math.floor((top+h/S)*n));y++) for (let x=Math.floor(left*n);x<=Math.floor((left+w/S)*n);x++) { const t=miniTile(z,((x%n)+n)%n,y); if (t) g.drawImage(t[0],t[1],t[2],t[3],t[3],w/2+(x/n-cx)*S,h/2+(y/n-cy)*S,s+.6,s+.6); } }
  else if (mImg.complete&&mImg.width) { const iw=mImg.width, ih=mImg.height, st=4; for (let y=0;y<h;y+=st) { const a=mercLat(clamp(top+y/S,0,1)), b=mercLat(clamp(top+(y+st)/S,0,1)), v0=(.5-a/Math.PI)*ih, v1=(.5-b/Math.PI)*ih; if (v1-v0<1e-6) continue; for (let k=Math.floor(left);k<=Math.floor(left+w/S);k++) g.drawImage(mImg,0,v0,iw,v1-v0,w/2+(k-cx)*S,y,S,st+.5); } }
  if (F.uzay&&!F.kule&&!F.ray) { UZ.S=S; uzMini(g,sx,sy,w,h,cx); }
  if (R.length) { g.lineWidth=5; g.lineJoin='round'; g.strokeStyle='#ff5a14'; g.beginPath(); for (const off of [-1,0,1]) R.forEach((p,i)=>{ const x=w/2+(p[0]+off-cx)*S, y=sy(p[1]); if (i) g.lineTo(x,y); else g.moveTo(x,y); }); g.stroke(); }
  if (zf>11.5) for (const I of shown) { if (dist(I.a,F)>2e4) continue; const T=p=>{ const q=frM(I.a,p); return [sx(q.lon/(2*Math.PI)+.5),sy(mercY(q.lat))]; }, ln=(p,c,k)=>{ g.strokeStyle=c; g.lineWidth=k; g.beginPath(); p.forEach((m,i)=>{ const q=T(m); if (i) g.lineTo(...q); else g.moveTo(...q); }); g.stroke(); }; for (const f of I.lines) { g.strokeStyle='#ffffff88'; g.lineWidth=1.5; g.beginPath(); f.m.forEach((m,i)=>{ const X=sx(m[0]), Y=sy(m[1]); if (i) g.lineTo(X,Y); else g.moveTo(X,Y); }); g.stroke(); } for (const r of I.rws) ln([r.A,r.B],'#fff',Math.max(5,r.w*S/(2*Math.PI*RE*Math.cos(I.a.lat)))); if (F.path&&F.pI===I&&F.ground) ln(F.path.p.filter((_,i)=>i%3===0),'#35ff7a',4); }
  /* yakınken çevredeki havaalanları */
  const km=40075*Math.cos(F.lat)*w/S; g.font='600 21px Barlow, Arial, sans-serif'; g.textAlign='center'; g.lineJoin='round';
  if (km<900) { let n=0; const used=[]; for (const [,a] of nearAir(F,km*.6,a=>a.t==='L'||a.t==='M'||(km<60&&a.t==='S'&&!/-\d/.test(a.code)))) { if (a===F.from||a===F.to) continue; const x=sx(a.lon/(2*Math.PI)+.5), y=sy(mercY(a.lat)); if (x<0||x>w||y<0||y>h||used.some(u=>Math.abs(u[0]-x)<58&&Math.abs(u[1]-y)<30)) continue; used.push([x,y]); g.fillStyle='#fff'; g.beginPath(); g.arc(x,y,5,0,7); g.fill(); g.lineWidth=4; g.strokeStyle='#04121ecc'; g.strokeText(a.code,x,y-10); g.fillText(a.code,x,y-10); if (++n>11) break; } }
  for (const a of [F.from,F.to]) if (a) { const x=sx(a.lon/(2*Math.PI)+.5), y=sy(mercY(a.lat)); g.fillStyle='#fff'; g.beginPath(); g.arc(x,y,8,0,7); g.fill(); if (MM.z>.5) { g.lineWidth=4; g.strokeStyle='#04121ecc'; g.strokeText(a.code,x,y-14); g.fillText(a.code,x,y-14); } }
  if (KUL.I) kulMini(g,sx,sy); dzMini(g,sx,sy); balMini(g,sx,sy); rayMini(g,sx,sy);
  g.save(); g.translate(sx(px),sy(py)); g.rotate(F.hdg); g.fillStyle='#fff'; g.strokeStyle='#04121e'; g.lineWidth=4; g.beginPath(); g.moveTo(0,-20); g.lineTo(13,15); g.lineTo(0,8); g.lineTo(-13,15); g.closePath(); g.stroke(); g.fill(); g.restore();
  if (F.gemi) { g.save(); g.translate(sx(F.gemi.lon/(2*Math.PI)+.5),sy(mercY(F.gemi.lat))); g.rotate(F.gemi.hdg); g.fillStyle='#ffd24a'; g.strokeStyle='#04121e'; g.lineWidth=3; g.beginPath(); g.rect(-6,-15,12,30); g.stroke(); g.fill(); g.restore(); }
  if (F.hay&&HAY.yer) { g.fillStyle='#7fe3ff'; g.strokeStyle='#04121e'; g.lineWidth=3; g.beginPath(); g.arc(sx(HAY.yer.lon/(2*Math.PI)+.5),sy(mercY(HAY.yer.lat)),8,0,7); g.stroke(); g.fill(); }
  $('mIn').disabled=MM.z>=MM.max-.05; $('mOut').disabled=MM.z<=MM.min+.05;
}
function miniZoom(d){ MM.z=clamp(MM.z+d,Math.min(0,MM.min),Math.max(0,MM.max)); if (Math.abs(MM.z)<.04) MM.z=0; miniT=0; }
let toT; function toast(s,ms=2600){ const t=$('toast'); if ($('hud').hidden) { $('homeInfo').textContent=s; return; } t.textContent=s; t.classList.add('on'); clearTimeout(toT); toT=setTimeout(()=>t.classList.remove('on'),ms); }
function paintHud(){ if (!F) return; $('hud').classList.toggle('yolcu',!!F.yol); tekerBoya(); const a=$('bAuto'); a.setAttribute('aria-pressed',F.auto); a.lastElementChild.textContent=F.auto?'açık':'kapalı'; $('hud').classList.toggle('auto',F.auto); $('bView').lastElementChild.textContent=gorAd(view.mode); $('cabin').hidden=!kbIc()||kbAcik(); egimBoya(); kbBoya(); kGoster(view.mode===1||view.mode===5); $('hud').classList.toggle('kok',view.mode===1||view.mode===5); kIsikBoya(); $('hud').classList.toggle('alt',view.mode===4); $('planeIcon').hidden=F.uzay||view.mode!==3||!!(F.model&&F.model._gercek); $('hud').classList.toggle('win',kbIc()&&!kbAcik()); $('hud').classList.toggle('kabin',kbAcik()); paintThr(); hudT=0; }
function paintThr(){ $('thr').firstElementChild.style.height=F.thr*100+'%'; }
function nearNode(I,p){ let b=-1,d=1e9; I.G.N.forEach((n,i)=>{ const q=V2.dist(n.p,p); if (q<d&&n.e.length) { d=q; b=i; } }); return [b,d]; }
function nearEdge(I,p,ri){ const {N,E}=I.G; let k=null; for (const e of E) { if (ri>=0&&e.r!==ri||e.a>e.b) continue; const A=N[e.a].p, u=V2.sub(N[e.b].p,A), t=clamp(V2.dot(V2.sub(p,A),u)/Math.max(1e-6,V2.dot(u,u)),0,1), c=V2.add(A,u,t), d=V2.dist(p,c); if (!k||d<k.d) k={d,c,a:e.a,b:e.b,r:e.r}; } return k||(ri>=0?nearEdge(I,p,-1):null); }   // uçağın üstünde ya da yanında durduğu yol
function groundPlan(){                           // yerdeyken park yerine ya da piste rota (otopilot ve elle taksi kılavuzu)
  const I=shown.find(I=>dist(I.a,F)<8000&&I.G); if (!I||F.P.heli||F.P.floats) return false; const cur=toM(I.a,F), W=rwAt(F), K=nearEdge(I,cur,W&&W.I===I?I.rws.indexOf(W.r):-1); if (!K||K.d>500) return false; const R=turnR(F.P), fwd=[Math.sin(F.hdg),Math.cos(F.hdg)], N=I.G.N;
  const uc=[K.a,K.b].map(n=>{ const l=V2.dist(K.c,N[n].p), u=l>1?V2.unit(V2.sub(N[n].p,K.c)):fwd, k=V2.dot(u,fwd); return {n,l,u,k:l+(k>.2?0:k>-.5?60:350)}; }), bas=q=>[cur,...(V2.dot(q.u,fwd)<-.2?[V2.add(cur,fwd,8)]:[]),...(K.d>3&&q.l>K.d*1.5+12?[V2.add(K.c,q.u,Math.min(q.l*.6,K.d*2+8))]:[])];
  if (F.landed) { const sk=new Map(bosYer(I).map(s=>[s.n,s])), g=(b,c,e)=>e.r<0&&sk.has(b); g.max=6; let en=null; for (const q of uc) for (const y of [...(sk.has(q.n)&&K.r<0?[{cost:0,path:[q.n]}]:[]),...taxiPath(I.G,q.n,g,q.u,-9)]) if (!en||y.cost+q.k<en.c) en={c:y.cost+q.k,q,y}; if (!en) return false; F.path=smoothPath([...bas(en.q),...en.y.path.map(i=>N[i].p)],R,11,0); F.next='park'; }
  else { const w=F.rwy&&F.rwy.I===I?F.rwy:pickRunway(I,F.P,F.to?course(F,F.to):F.hdg,true); let en=null; for (const q of uc) { const t=taxiOut(I,w.r,w.g,R,q.n); if (!t||!t.path) continue; const P=t.path.p, c=t.path.len+q.k+(P.length>4&&V2.dot(V2.unit(V2.sub(P[4],P[0])),q.u)<-.5?600:0); if (!en||c<en.c) en={c,q,P}; } if (!en) return false; F.rwy=w; F.path=smoothPath([...bas(en.q),...en.P.filter((p,i)=>i%4===0||i===en.P.length-1)],R*.5,11,0); F.next='roll'; }
  if (!F.path) return false; F.pI=I; F.ps=0; F.pd=fwd; return true;
}
function manualGuide(){ if (groundPlan()) showGuide(); }
function setAuto(on){ if (!F||F.over||F.uzay||F.ok||F.kz||F.yol&&!on) return; if (on&&F.belly) { toast('Uçak gövdesinin üstünde duruyor'); return; } if (F.gemi) { gemOto(on); return; } if (F.akr) { akrOto(on); return; } if (F.bal) { balOto(on); return; } if (on) { F.auto=true; if (!F.ground) { F.phase='nav'; setPlan(); if (gzVar()&&GZ.elle&&F.warp===1) { GZ.elle=0; gzDon(true); } } else if (F.phase!=='stop') { const w=rwAt(F), al=w&&Math.abs(Math.sin(F.hdg-w.r.hdg))<.12&&(Math.cos(F.hdg-w.r.hdg)>0?w.r.len-w.al:w.al)>Math.min(900,w.r.len*.5);
      if (w&&al&&!F.landed) { F.phase='roll'; const g=Math.cos(F.hdg-w.r.hdg)>0; F.rwHdg=g?w.r.hdg:wrap(w.r.hdg+Math.PI); F.len=g?w.r.len-w.al:w.al; F.path=null; showGuide(); } else if (F.P.heli) { F.phase='roll'; } else if (groundPlan()) { F.phase='taksi'; showGuide(); } else if (F.landed&&F.ger) { F.phase='stand'; F.v=0; arrived(); } else { F.phase='roll'; F.rwHdg=F.hdg; F.len=Math.max(600,F.len); } } toast(F.to?'Otopilot açık':'Otopilot düz uçuyor'); } else { if (gzAcik()) { GZ.ac=GZ.kk=0; GZ.elle=1; } F.auto=false; F.thr=F.ground?F.phase==='roll'&&F.v>8?1:0:clamp((F.v-F.P.vr*.95)/(F.P.max-F.P.vr*.95),.05,1); if (F.P.heli) F.thr=clamp(F.v/F.P.max,0,1); toast(F.phase==='taksi'?'Kumanda sende. Gazı az aç, yeşil ışıkları izle.':F.ground&&F.phase!=='stop'?'Kumanda sende. Gazı sonuna kadar aç, hızlanınca tırman.':'Kumanda sende'); if (F.phase==='stop'||F.phase==='taksi') F.phase='yer'; } paintHud(); }
function setView(i){ if (F&&F.kz&&i) return; if (F&&F.ray) return rayGor(i); if (F&&F.kule) { viewMenu(false); return kulGor(i); } view.mode=(i+VIEWS.length)%VIEWS.length; viewMenu(false); view.yaw=view.pitch=0; view.zoom=1; if (view.mode===1&&F) view.hdg=F.hdg; paintHud(); }
function setWarp(w){ if (F.kule||F.ray) return; if (F.uzay) return uzWarp(w); if (gzAcik()) gzBirak(w===1?'Gerçek uçağı izlemeyi bıraktın. Otopilot varışa götürüyor':''); F.warp=w; hudT=0; if (w>1&&maxWarp()<w) toast(F.auto?`Yere yakınken en çok ×${maxWarp()}. Yükselince ×${w} olur.`:`Elle uçarken en çok ×${maxWarp()}`); warpMenu(false); }
function viewMenu(on){ const m=$('views'); if (on) { yolIkram(false); warpMenu(false); rehMenu(false); m.innerHTML=gorSira().map(i=>`<button data-v="${i}" aria-pressed="${i===view.mode}">${gorAd(i)}</button>`).join(''); } m.hidden=!on; $('bView').setAttribute('aria-expanded',on); }
function warpMenu(on){ if (on) { yolIkram(false); viewMenu(false); rehMenu(false); } const m=$('warps'); if (on) m.innerHTML=(F.ger&&!F.ground&&!F.landed?`<button data-w="canli" aria-pressed="${gzAcik()}">Canlı</button>`:'')+WARPS.map(w=>`<button data-w="${w}" aria-pressed="${w===F.warp&&!gzAcik()}">×${w}</button>`).join(''); m.hidden=!on; $('bWarp').setAttribute('aria-expanded',on); }
function skip(){ if (!F||F.kz) return; if (F.phase==='taksi'&&F.auto) { if (gzYr()) { gzPark(); if (!F.path) return; } if (gzKk()) { kkBirak(); if (!F.path) return; } if (F.next==='roll') mdAtla(); F.ps=Math.max(F.ps,F.path.len-30); F.v=Math.min(F.v,4); taxiPose(); view.hdg=F.hdg; showGuide(); return; } if (!F.plan||F.ground) return; gzBirak(); $('fade').style.opacity=1; setTimeout(()=>{ const pl=F.plan, d=dist(F,pl.iaf), s=pl.D*1.1, c=course(pl.iaf,F), q=d>s?dest(pl.iaf,c,s):F; F.dist+=Math.max(0,d-s); F.t+=Math.max(0,d-s)/F.P.cruise; yakAtla(Math.max(0,d-s)); F.lat=q.lat; F.lon=q.lon; F.hdg=course(F,pl.iaf); view.hdg=F.hdg; F.left=s+pl.D*1.3; F.alt=Math.min(Math.max(F.alt,pl.el+600),pl.el+F.left*.0524); F.v=Math.min(F.v,Math.sqrt(pl.vapp**2+.9*Math.max(0,F.left-pl.D*.62))); F.gam=0; F.roll=0; F.phase='nav'; F.warp=1; F.gNow=undefined; nearT=0; safeV=-1e9; setTimeout(()=>{$('fade').style.opacity=0;},500); },380); }
function card(t,p,rows,btns){ const c=$('card'); c.querySelector('h2').textContent=t; c.querySelector('p').textContent=p; c.querySelector('dl').innerHTML=rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join(''); const b=$('cardB'); b.innerHTML=''; btns.forEach(([s,f],i)=>{ const e=document.createElement('button'); e.className=i?'alt':'big'; e.textContent=s; e.onclick=()=>{ c.hidden=true; f(); }; b.append(e); }); c.hidden=false; b.firstElementChild.focus({preventScroll:true}); }
function arrived(){ if (F.over||F.gor||gosVar()) return; F.over=true; defYaz(); const a=F.to||F.from, me=F; card(F.acil?'Güvenle indin':`${telSehir(a)}, hoş geldin`,F.acil?acilSon():a.name,[['Uçulan yol',km(F.dist)],['Uçuş süresi',eta(F.t)],['En yüksek',opt.unit==='m'?n0(F.maxAlt)+' m':n0(F.maxAlt/.3048)+' ft'],['İniş',F.sink<1.5?'Tereyağı gibi':F.sink<3?'Yumuşak':'Sert'],...yakSatir(),...(F.def?[['Uçuş defteri',(kisiAd()?kisiAd()+', ':'')+n0(defter().length)+'. uçuş']]:[]),...haySatir(),...dtSatir()],[...dtTus(),...yakTus(),['Buradan devam et',()=>{ sel.from=a; sel.to=null; goHome(); openSearch('to'); }],...(F.hayK?[['Bu uçuşu arkadaşına gönder',()=>{ $('card').hidden=false; hayGonder(me.hayK,[...$('cardB').children].find(b=>/arkadaşına/.test(b.textContent))); }]]:[]),['Etrafa bak',()=>{ me.paused=false; me.over=true; }],['Ana ekran',goHome]]); }
/* ---------- iniş takımı ---------- */
const tekerVar=P=>!P.heli&&!P.gearFixed&&!P.floats&&(!UCAK[P.id]||UCAK[P.id].gobek!==undefined);
function tekerOlc(b){ if (b.gobek===undefined) { let lo=1e9, hi=-1e9; const p=b.body&&b.body.p, q=b.gear&&b.gear.p; if (p) for (let i=1;i<p.length;i+=3) lo=Math.min(lo,p[i]); if (q) for (let i=1;i<q.length;i+=3) hi=Math.max(hi,q[i]); b.gobek=lo<1e8?Math.min(-lo,b.ground):b.ground*.6; b.tku=hi>-1e8?hi:-b.ground*.3; } return b; }
function tekerAdim(dt){
  const P=F.P, agl=F.alt-F.gs-F.b.ground;
  if (F.auto&&!F.belly) { const dn=F.ground||F.phase==='final'&&agl<700||(F.phase!=='climb'&&agl<200&&F.vs<-1); F.gc=dn?1:agl>12?0:F.gc; }
  const g=F.gp; F.gp=clamp(F.gp+(F.gc?1:-1)*dt/(P.vr>45?5:3.5),0,1);
  if (g!==F.gp&&(F.gp===0||F.gp===1)) sesOlay('tak');
  if (g!==F.gp&&(F.gp===0||F.gp===1)&&!F.auto) toast(F.gp?'Tekerlekler açıldı':'Tekerlekler kapandı',1800);
  if (F.auto||F.ground) return; F.uyT=(F.uyT||0)-dt;
  if (F.gp<1&&!F.gc&&agl<300&&F.vs<-.8&&F.uyT<=0) { F.uyT=6; toast('Tekerlekler kapalı! İnmeden önce Teker düğmesine bas.',4000); }
  if (F.gp===1&&agl>450&&F.vs>.5&&!F.kapUy) { F.kapUy=1; toast('Tekerlekleri kapat, uçak daha hızlı gider.',4000); }
}
function teker(){ if (!F||!F.tk||F.over||F.belly||F.kz) return; if (F.auto) { toast('Otopilot açıkken tekerlekleri o yönetir'); return; } if (F.ground&&F.gc) { toast('Yerdeyken tekerlekler kapanmaz'); return; } F.gc=F.gc?0:1; F.uyT=Math.max(F.uyT||0,2); tekerBoya(); }
function tekerBoya(){ const b=$('bTeker'); if (!F||!F.tk) { b.hidden=true; return; } b.hidden=false; const d=F.gp>=1?'açık':F.gp<=0?'kapalı':F.gc?'açılıyor':'kapanıyor'; if (b.dataset.d!==d) { b.dataset.d=d; b.lastElementChild.textContent=d; b.setAttribute('aria-pressed',F.gc?'true':'false'); b.setAttribute('aria-label','Tekerlekler '+d); }
  b.classList.toggle('uyar',!F.auto&&!F.ground&&F.gp<1&&!F.gc&&F.alt-F.gs-F.b.ground<300&&F.vs<-.8); }
function karinBitti(){ if (F.zor) return zorBitti(2); F.over=true; F.v=0; if (F.kir) { card('Tekerlekler kırıldı','Çok sert indin, uçak gövdesinin üstünde kayıp durdu. Son metrelerde burnu yavaşça kaldırırsan daha yumuşak değersin.',[['Alçalma hızı',`saniyede ${F.sink.toFixed(1).replace('.',',')} m`]],[['15 saniye geri sar',()=>kazaSar(15)],['Ana ekran',goHome],['Etrafa bak',()=>{}]]); return; } card('Gövde üstü indin','Tekerlekleri açmayı unuttun. Piste yaklaşırken Teker düğmesine bas, yeşil yanınca inebilirsin.',[],[['Yeniden yaklaş',()=>{ const s=4000, q=dest(F,F.hdg+Math.PI,s); Object.assign(F,{over:false,belly:false,ground:false,landed:false,lat:q.lat,lon:q.lon,gam:-3*D2R,roll:0,pit:0,v:F.P.vr*1.3,thr:.15,gp:1,gc:1,auto:false,phase:'nav',told:0,still:0,uyT:0}); F.alt=F.gs+F.b.ground+s*.0524; F.vs=F.v*Math.sin(F.gam); view.hdg=F.hdg; paintHud(); paintThr(); }],['Ana ekran',goHome]]); }
function crash(){ if (F.zor) return zorBitti(1); if (F.gor) return gorBitti(1); F.over=true; if (F.acil) acilBitir(); card('Yere çarptın','Biraz yukarıdan devam edebilir ya da baştan başlayabilirsin.',[],[['600 m yukarıdan devam et',yukaridan],['Ana ekran',goHome]]); }
function goHome(){ if (KUL.I&&!(F&&F.kule)) kulSil(); if (F&&F.ray) rayBitir(); else if (F&&F.kule) kulBitir(); else if (F&&F.uzay) uzBitir(); else if (F) { ucusSil(); defYaz(); } kazaSil(); if (F&&F.model) scene.primitives.remove(F.model); F=null; applyImg(true); kGoster(false); kbSil(); kbPerde(false); haySil(); efSil(); hvSil(); telSil(); rehSil(); trSil(); dzSil(); mdSil(); if (TG.prim) tgSil(); turSil(); okSil(); yolSil(); $('hud').classList.remove('yolcu'); ekKontrol(); if (guide) guide.removeAll(); NIGHT.t=0; $('hud').hidden=true; $('card').hidden=true; $('home').hidden=false; document.body.classList.add('home'); homePts.show=true; scene.globe.tileCacheSize=240; paintHome(); homeView(true); snd(); }
function menu(){ if (F.akr) return akrMenu(); if (F.ray) return rayMenu(); if (F.kule) return kulMenu(); if (F.uzay) return uzMenu(); if (F.ok&&!F.over) return okMenu(); if (F.over) { card('Uçuş bitti',F.to?F.to.name:'',[],[['Ana ekran',goHome],['Etrafa bakmaya devam',()=>{}]]); return; } F.paused=true; hudT=0; card('Mola',F.zor?`${F.zor.T.ad} inişi, ${F.P.name}`:F.gor||gosVar()?`${(F.gor||F.gemi||F.akr||F.bal).T.ad}${F.bal?'':', '+F.P.name}`:F.to?`${F.from.code} → ${F.to.code}, ${F.P.name}`:dzTakip()?`${F.gez.ad} izleniyor`:`Serbest uçuş, ${F.P.name}`,[],[['Uçuşa dön',()=>{F.paused=false;}],...(F.gor?[['Göreve baştan başla',()=>gorBasla(F.gor.T.id,F.auto?0:1)]]:[]),...(F.gemi?[['Baştan başla',()=>gemBasla(F.gemi.T.id,F.auto?0:1)]]:[]),...(F.bal?[['Baştan başla',()=>balBasla(F.auto?0:1)]]:[]),...(F.zor&&!F.ground?[['Yaklaşmaya baştan başla',()=>{ F.paused=false; zorSar('Baştan başladın'); }]]:[]),...(F.gez&&!F.gez.gem?gezIn():[]),['Ayarlar',()=>openSheet('settings')],...(F.hayK?[['Bu uçuşu arkadaşına gönder',()=>{ $('card').hidden=false; hayGonder(F.hayK,$('cardB').children[2]); }]]:[]),...(F.yol?[...(YOL_PL[F.P.id]?[['Koltuk değiştir',yolDegis]]:[]),['Pilot koltuğuna geç',()=>{ F.paused=false; yolPilot(); }]]:[]),['Uçuşu bitir',goHome]]); }

/* ---------- ses ---------- */
function snd(){ if (opt.snd==='1'&&F&&!F.uzay) sesAc(); else if (SES.ac&&SES.ac.state==='running') SES.ac.suspend().catch(()=>{}); }
addEventListener('pointerdown',()=>{ if (F&&!F.uzay&&opt.snd==='1'&&(!SES.ac||SES.ac.state!=='running')) sesAc(); },true);

/* ---------- ana ekran ---------- */
const PRE=[['Boğaz','IST','SAW','egitim'],['New York','LGA','EWR','helikopter'],['Paris','LBG','LFPN','helikopter'],['Alpler','GVA','INN','isjeti'],['Everest','KTM','LUA','turboprop'],['Kapadokya','ASR','NAV','akrobasi'],['Büyük Kanyon','LAS','GCN','deniz'],['Rio','GIG','SDU','helikopter'],['Norveç fiyortları','BGO','AES','turboprop'],['Maldivler','MLE','GAN','deniz'],['Atlantik','LIS','JFK','supersonik']];
let field='from';
function paintHome(){
  $('home').classList.toggle('uz',!!sel.plane.uzay);
  $('home').classList.toggle('gez',!!GEZ.n&&!sel.plane.uzay); for (const [k,id] of [['from','bFrom'],['to','bTo']]) { const a=sel[k], e=$(id).children; if (k==='from'&&GEZ.n) { e[1].innerHTML=GEZ_IK; e[2].textContent=GEZ.n.ad; continue; } e[1].textContent=a?a.code:'···'; e[2].textContent=a?cityOf(a):'Havaalanı seç'; }
  document.querySelectorAll('#planes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===sel.plane.id));
  document.querySelectorAll('#startMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===sel.mode)); paintLivery(); homeInfo(); devamBoya(); defBoya();
}
/* seçili uçağı yalnız kendi şeridinde ortalar; scrollIntoView bütün ana ekranı da aşağı kaydırıyordu */
function ucakOrtala(){ const L=$('planes'), b=L.querySelector('[aria-pressed=true]'); if (!b) return; const r=b.getBoundingClientRect(), q=L.getBoundingClientRect(); L.scrollLeft+=r.left+r.width/2-q.left-q.width/2; }
function homeInfo(){
  if (!ready) return; const a=gezBas(),b=sel.to,P=sel.plane; let s=''; if (P.uzay) { $('homeInfo').textContent=uzBilgi(); yakEv(); return; }
  if (a&&b&&a!==b) { const d=dist(a,b); s=`${km(d)}, gerçek hızda yaklaşık ${eta(d/P.cruise+300)}`; if (!P.heli&&b.rw&&b.rw.len<P.vr*P.vr/5.2&&P.vr>45) s+=`. ${b.code} pisti bu uçak için kısa (${n0(b.rw.len)} m).`; }
  else if (GEZ.n) s=`Uçuş ${GEZ.n.ad} üstünde, havada başlar. Varış seçmezsen otopilot çevresinde dolanır.`; else if (a) s='Varış seçmezsen serbest uçuş başlar.'; $('warn').hidden=live!==false||!window.LIVE_URL; $('homeInfo').textContent=s; yakEv();
}
function choose(a){ if (field==='dunya') return dtUc(a); if (field==='from') gezBirak(); sel[field]=a; apInfo(a).catch(()=>{}); store.set(field,a.icao); closeSheets(); paintHome(); homeView(); if (field==='from'&&!sel.to) openSearch('to'); }
function openSheet(id){ $(id).hidden=false; if (id==='settings') paintSet(); }
function closeSheets(){ stKapat(); $('search').hidden=$('turlar').hidden=$('okulS').hidden=$('gercekS').hidden=$('defterS').hidden=$('kisiS').hidden=$('koltukS').hidden=$('ustumS').hidden=$('yakitS').hidden=$('settings').hidden=$('studyo').hidden=true; if (F&&F.paused&&!F.over&&$('card').hidden) F.paused=false; }
function openSearch(k){ field=k; openSheet('search'); const q=$('q'); q.value=''; q.placeholder=k==='gez'?'Nereye gidelim? Yer adı yaz':k==='from'?'Nereden? Şehir ya da kod':'Nereye? Şehir ya da kod'; results(); q.focus(); }
function results(){ if (field==='gez') return gezSonuc();
  const q=$('q').value, box=$('res'); let L=findAir(q), head='';
  if (!q.trim()) { const big=AIR.filter(a=>a.t==='L'&&a.iata); L=[]; while (L.length<12&&big.length>12) { const a=big[Math.random()*big.length|0]; if (!L.includes(a)) L.push(a); } head='<p>Şehir, havaalanı adı ya da kod yaz. Aşağıda dünyadan rastgele öneriler var.</p>'; }
  else if (!L.length) head='<p>Eşleşen havaalanı yok. Kodla ya da İngilizce şehir adıyla dene.</p>';
  box.innerHTML=head+L.map(a=>`<button data-i="${a.i}"><b class="${a.code.length>4?'l':''}">${esc(a.code)}</b><span>${esc(cityOf(a))}<small>${esc(a.name)}, ${esc(country(a.cc))}. ${TYPE[a.t]}${a.rw?', '+n0(a.rw.len)+' m pist':''}</small></span></button>`).join('')+(field==='from'&&q.trim().length>1?`<button data-gez="ara"><b>${GEZ_IK}</b><span>Havaalanı değil, bir yer mi arıyorsun?<small>${esc(q.trim())} üstünde, havada başla</small></span></button>`:''); box.scrollTop=0;
}
const SETS={sTod:'tod',tod:'tod',sImg:'img',sUnit:'unit',sLab:'lab',sTrf:'trf',sGem:'gem',sRay:'ray',sYer:'yer',sHava:'hava',sEtki:'etki',sTel:'tel',sAcil:'acil',sYak:'yak',sKaza:'kaza',sSnd:'snd',sInv:'inv',sBina:'bina',sQ:'q',sCtl:'ctl',sCanli:'canli',sReh:'reh',sGok:'gok',sRehG:'rehG'};
const NOTE={oto:'Yüksekte bulutsuz 2025 uydu mozaiği, yere yaklaşınca en keskin hava fotoğrafı.',s2:'Her yerde bulutsuz, 2025 çekimleri. Yere yakınken bulanıklaşır, çünkü bir piksel 10 metredir.',esri:'Her yükseklikte en ayrıntılı görüntü. Çekim tarihi bölgeye göre değişir, bazı yerlerde bulut kalmış olabilir.',google:'Google Earth\'teki 3B binalar ve ağaçlar. Anahtar gerekir.'};
function paintSet(){ hvNot(); { const q=ekOlc(); $('ekB').textContent=`Ekran: ${q.en} × ${q.boy} / ${q.tam}, kayma ${q.kay}${navigator.standalone?', uygulama':''}`; } for (const id in SETS) document.querySelectorAll('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(opt[SETS[id]]))); $('imgNote').textContent=NOTE[opt.img]; $('tok').value=store.get('tok',''); $('imgBox').hidden=$('tokBox').hidden=$('binaBox').hidden=live===false; }

/* ---------- olaylar ---------- */
$('bFrom').onclick=()=>openSearch('from'); $('bTo').onclick=()=>openSearch('to');
$('bGez').onclick=()=>{ if (ready) openSearch('gez'); };
$('swap').onclick=()=>{ if (GEZ.n) { gezBirak(); paintHome(); homeView(); return; } [sel.from,sel.to]=[sel.to,sel.from]; paintHome(); homeView(); };
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeSheets); document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openSheet(b.dataset.open));
let qT; $('q').oninput=()=>{ clearTimeout(qT); qT=setTimeout(results,90); }; $('q').onkeydown=e=>{ if (e.key==='Enter') { clearTimeout(qT); if (field==='gez') { const q=$('q').value.trim(); clearTimeout(GEZ.t); if (GEZ.L.length&&(GEZ.S.has(fold(q))||gezKoor(q))) gezTikla('0'); else if (q.length>1) gezAra(q); return; } results(); const b=$('res').querySelector('button[data-i]'); if (b&&$('q').value.trim()) b.click(); } };
$('res').onclick=e=>{ const b=e.target.closest('button'); if (b&&b.dataset.gez==='ara') { const q=$('q').value; openSearch('gez'); $('q').value=q; results(); } else if (b&&b.dataset.gez) gezTikla(b.dataset.gez); else if (b) choose(AIR[+b.dataset.i]); };
$('presets').innerHTML=`<button data-p="-1">Şaşırt beni</button>`+PRE.map((p,i)=>`<button data-p="${i}">${p[0]}</button>`).join('');
$('presets').onclick=e=>{ const b=e.target.closest('button'); if (!b||!AIR.length) return; const i=+b.dataset.p; gezBirak(); if (i<0) { const L=AIR.filter(a=>a.t==='L'&&a.rw); sel.from=L[Math.random()*L.length|0]; const N=nearAir(sel.from,1600,a=>(a.t==='L'||a.t==='M')&&a.rw&&a!==sel.from).filter(x=>x[0]>1.5e5); sel.to=N.length?N[Math.random()*N.length|0][1]:L[0]; } else { const p=PRE[i]; sel.from=byCode.get(p[1]); sel.to=byCode.get(p[2]); sel.plane=PLANES.find(x=>x.id===p[3]); } if (sel.plane.uzay) sel.plane=PLANES[0]; uzAnaKapat(); paintHome(); homeView(); ucakOrtala(); };
$('planes').innerHTML=UCAKLAR.map(P=>{ if (!P.uzay) models[P.id]=buildPlane(livery(P)); return `<button data-id="${P.id}" aria-pressed="false"><canvas width="288" height="160" aria-hidden="true"></canvas><b>${P.name}</b><small><i>${P.sub}, </i>${n0(Math.round(P.cruise*.36)*10)} km/sa</small></button>`; }).join(''); PLANES.forEach(P=>kucukCiz(P).catch(()=>{}));
{ const c=document.querySelector('#planes [data-id=iss] canvas'); if (c) { const im=new Image(); im.onload=()=>c.getContext('2d').drawImage(im,0,0,288,160); im.src='data:image/webp;base64,'+UZ_KUCUK; } }
const uzSec=()=>{ if (sel.plane.uzay) { uzVeri(); uzModelGet().catch(()=>{}); } else uzAnaKapat(); if (ready) homeView(); };
$('planes').onclick=e=>{ const b=e.target.closest('button'); if (!b) return; const uz=sel.plane.uzay; sel.plane=UCAKLAR.find(p=>p.id===b.dataset.id); store.set('plane',sel.plane.id); if (uz||sel.plane.uzay) uzSec(); paintHome(); };
const RENK={0:['#ffffff','#f4c20d','#e4572e','#b3202c','#1c3f94','#0b7a75','#16191c','#e88fb4','#8f9aa3'],1:['#e4572e','#b3202c','#1c3f94','#0f8fd0','#0b7a75','#2f9e44','#f4c20d','#6b2d73','#16191c','#ffffff']};
const ADI={'#ffffff':'Beyaz','#f4c20d':'Sarı','#e4572e':'Turuncu','#b3202c':'Kırmızı','#1c3f94':'Lacivert','#0b7a75':'Petrol','#16191c':'Siyah','#e88fb4':'Pembe','#8f9aa3':'Gri','#0f8fd0':'Mavi','#2f9e44':'Yeşil','#6b2d73':'Mor'};
function paintLivery(){ const P=sel.plane; if (P.uzay) return; const l=LIV[boyaAnahtar(P)]||[]; glbGet(P.id).catch(()=>{});
  hyKart(); for (const k of [0,1]) $('renk'+k).innerHTML=`<button data-c="" aria-pressed="${!l[k]}" class="oz">Marka</button>`+RENK[k].map(c=>`<button data-c="${c}" aria-label="${ADI[c]}" aria-pressed="${l[k]===c}"><i style="background:${c}"></i></button>`).join(''); }
for (const k of [0,1]) $('renk'+k).onclick=e=>{ const b=e.target.closest('button'); if (!b) return; const P=sel.plane, i=boyaAnahtar(P), l=LIV[i]||['','']; l[k]=b.dataset.c; if (l[0]||l[1]) LIV[i]=l; else delete LIV[i]; store.set('renk',LIV); boyaYenile(P); };
function boyaYenile(P){ for (const q of P?[P]:PLANES) { models[q.id]=buildPlane(livery(q)); kucukCiz(q); } paintLivery(); }
stKur(); $('hLogo').innerHTML=logoSvg(CIN.mark,CIN.mb,CIN.col)+logoSvg(CIN.yazi,CIN.yb,CIN.col);
$('startMode').onclick=e=>{ const v=e.target.dataset.v; if (v) { sel.mode=v; store.set('mode',v); paintHome(); } };
$('devam').onclick=devamEt; yakBagla(); $('dtDevam').onclick=dtAc;
okOlaylar(); balOlaylar(); yolOlaylar(); defOlaylar(); rehOlaylar(); gerOlaylar(); kgOlaylar(); $('bTur').onclick=()=>{ turSekme(ZOR.mod||'tur'); openSheet('turlar'); TUR.ac=performance.now(); }; $('turT').onclick=e=>{ const b=e.target.closest('button'); if (b) turSekme(b.dataset.m); }; $('turlarL').onclick=e=>{ const b=e.target.closest('button'); if (b&&ready&&performance.now()-TUR.ac>450) b.dataset.bl?balBasla(b.dataset.bl==='1'):b.dataset.kg?kgBas(b):b.dataset.dt?dtTik(b):b.dataset.ak?akrBasla(b.dataset.ak):b.dataset.gm?gemBasla(b.dataset.gm,b.dataset.e==='1'):b.dataset.g?gorBasla(b.dataset.g,b.dataset.e==='1'):b.dataset.z?zorBasla(b.dataset.z,b.dataset.e==='1'):turBasla(b.dataset.t); };
$('fly').onclick=()=>{ if (sel.plane.uzay) return uzBasla(); if (!sel.from&&!GEZ.n) return openSearch('from'); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste(); if (GEZ.n) return gezUc(); startFlight(sel.from,sel.to,sel.plane,sel.mode); };
for (const id in SETS) $(id).onclick=e=>{ const v=e.target.dataset.v; if (!v) return; const k=SETS[id]; opt[k]=v; if (TUR.eski&&k in TUR.eski) TUR.eski[k]=v; if (k==='img') { if (v==='google'&&!store.get('tok','')) { paintSet(); $('tok').focus(); opt.img='oto'; return; } applyImg(); } optYaz(); if (k==='q'&&W) quality(); if (k==='tod') NIGHT.t=0; if (k==='reh'||k==='rehG') rehSec(k,v); if (k==='tel') { telGizle(true); TEL.q=[]; } if (k==='hava') { NIGHT.t=0; HV.soy=null; hvNot(); } if (k==='snd') snd(); if (k==='ctl') { if (v==='egim') egimIste(); else egimKapat(); } if (k==='lab') nearT=0; paintSet(); homeInfo(); };
$('tokSave').onclick=()=>{ const t=$('tok').value.trim(); store.set('tok',t); if (gTiles) { scene.primitives.remove(gTiles); gTiles=null; } opt.img=t?'google':'oto'; optYaz(); paintSet(); applyImg(); };
const apTus=()=>{ surdur(); const a=F.auto; setAuto(!F.auto); if (F.auto!==a) sesOlay(F.auto?'ap1':'ap0'); }; $('bAuto').onclick=apTus; $('bTeker').onclick=teker; $('bView').onclick=()=>viewMenu($('views').hidden); $('views').onclick=e=>{ const v=e.target.dataset.v; if (v!==undefined) setView(+v); }; $('bWarp').onclick=()=>F.kg?kgHizla():warpMenu($('warps').hidden); $('warps').onclick=e=>{ if (e.target.dataset.w==='canli') { warpMenu(false); if (!gzAcik()) gzDon(); return; } const w=+e.target.dataset.w; if (w) setWarp(w); };
$('mIn').onclick=()=>miniZoom(1); $('mOut').onclick=()=>miniZoom(-1); $('mini').addEventListener('wheel',e=>{ e.preventDefault(); miniZoom(-e.deltaY*.004); },{passive:false});
{ const P=new Map(); let d0=0, mv=0; const c=$('mini'); c.addEventListener('pointerdown',e=>{ P.set(e.pointerId,[e.clientX,e.clientY]); c.setPointerCapture(e.pointerId); if (P.size===1) mv=0; d0=0; }); c.addEventListener('pointermove',e=>{ const p=P.get(e.pointerId); if (!p) return; mv+=Math.abs(e.clientX-p[0])+Math.abs(e.clientY-p[1]); p[0]=e.clientX; p[1]=e.clientY; if (P.size>1) { mv=99; const [a,b]=[...P.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if (d0) miniZoom(Math.log2(d/d0)); d0=d; } }); for (const t of ['pointerup','pointercancel']) c.addEventListener(t,e=>{ if (t==='pointerup'&&P.size===1&&mv<8) { MM.z=0; miniT=0; } P.delete(e.pointerId); d0=0; }); }
 const gorTus=()=>F&&(F.gemi?gemTus():F.akr?akrRenk(AKR.renk+1):gorBirak()); $('bGor').onclick=gorTus; $('bSkip').onclick=()=>F.ray?raySiradaki():F.kule?kulSira():F.gemi?gemAtla():F.akr?akrAtla():F.tur?turAtla():!F.yol&&pasOlur()?pasGec():skip(); $('bMenu').onclick=menu;
/* duraklatılmış uçuş belli olsun: ortada büyük tuş; kola, gaza, otopilota ya da uçuş tuşlarına dokunmak da sürdürür */
const durHal=()=>!!F&&F.paused&&!F.over&&!DURDU&&$('card').hidden&&$('settings').hidden&&$('search').hidden&&$('studyo').hidden;
function durTus(){ const h=!durHal(), b=$('bDevam'); if (b.hidden!==h) b.hidden=h; }
function surdur(){ if (!durHal()) return; F.paused=false; hudT=0; if (EGIM.on) EGIM.r0=null; durTus(); }   // eğimde o anki tutuş düz uçuş sayılır
$('bDevam').onclick=surdur; for (const i of ['stick','thr']) $(i).addEventListener('pointerdown',surdur);
$('bPause').onclick=()=>{ if (F.over) return; F.paused=!F.paused; hudT=0; toast(F.paused?'Duraklatıldı. Etrafa bakabilirsin.':'Devam'); };
if (window.LIVE_URL) { $('live').href=window.LIVE_URL; $('liveCopy').onclick=async()=>{ let ok=false; try { await navigator.clipboard.writeText(window.LIVE_URL); ok=true; } catch { const t=document.createElement('textarea'); t.value=window.LIVE_URL; document.body.append(t); t.select(); try { ok=document.execCommand('copy'); } catch {} t.remove(); } $('liveCopy').textContent=ok?'Kopyalandı':'Kopyalanamadı'; }; }
/* kol ve gaz */
function grab(el,fn,end){ let id=null; el.addEventListener('pointerdown',e=>{ id=e.pointerId; el.setPointerCapture(id); fn(e); e.preventDefault(); }); el.addEventListener('pointermove',e=>{ if (e.pointerId===id) fn(e); }); for (const t of ['pointerup','pointercancel']) el.addEventListener(t,e=>{ if (e.pointerId===id) { id=null; end&&end(); } }); }
grab($('stick'),e=>{ if (EGIM.on) return; const r=$('stick').getBoundingClientRect(), R0=r.width/2; let x=(e.clientX-r.left-R0)/(R0*.75), y=-(e.clientY-r.top-R0)/(R0*.75); const l=Math.hypot(x,y); if (l>1) { x/=l; y/=l; } $('stick').firstElementChild.style.transform=`translate(${x*R0*.6}px,${-y*R0*.6}px)`; const c=v=>Math.sign(v)*Math.abs(v)**1.4; input.x=c(x); input.y=c(y)*(opt.inv==='1'?-1:1); },()=>{ input.x=input.y=0; $('stick').firstElementChild.style.transform=''; });
grab($('thr'),e=>{ const r=$('thr').getBoundingClientRect(); F.thr=clamp((r.bottom-e.clientY)/r.height,0,1); paintThr(); });
/* ---------- çoklu dokunuş: bir parmak kolu tutarken ya da cihazı kavrayan başparmak ekrana değerken tuşlar yine çalışsın ----------
   iOS, ekranda başka bir parmak varken yeni dokunuşa "click" üretmiyor. Tuşu dokunuşun kendisinden tetikliyoruz,
   ardından gelen asıl click'i (tek parmakta gelir) yutuyoruz ki iki kez çalışmasın. Tuş bastığı anda pencere kapanabilir; asıl click o zaman alttaki tuşa düşer,
   bu yüzden tuşa göre değil yere göre yutulur. */
{ const T=new Map(), SAP=16; let son=null;
  document.addEventListener('pointerdown',e=>{ if (e.pointerType!=='touch') return; const b=e.target.closest&&e.target.closest('button'); if (!b||b.disabled) return; T.set(e.pointerId,{b,x:e.clientX,y:e.clientY,t:performance.now()}); },true);
  document.addEventListener('pointermove',e=>{ const d=T.get(e.pointerId); if (d&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>SAP) T.delete(e.pointerId); },true);
  document.addEventListener('pointercancel',e=>T.delete(e.pointerId),true);
  document.addEventListener('pointerup',e=>{ const d=T.get(e.pointerId); T.delete(e.pointerId); if (!d||!d.b.isConnected||d.b.disabled||Math.hypot(e.clientX-d.x,e.clientY-d.y)>SAP||performance.now()-d.t>1500) return; son={x:e.clientX,y:e.clientY,t:performance.now()}; d.b._dok=son.t; d.b.click(); },true);
  document.addEventListener('click',e=>{ if (!e.isTrusted) return; const b=e.target.closest&&e.target.closest('button'); const t=performance.now(); if (b&&b._dok&&t-b._dok<900||son&&t-son.t<900&&Math.hypot(e.clientX-son.x,e.clientY-son.y)<SAP) { if (b) b._dok=0; son=null; e.stopImmediatePropagation(); e.preventDefault(); } },true);
}
/* ---------- eğimle kumanda: telefon direksiyon gibi ---------- */
const EGIM={on:false,r0:null,p0:null,x:0,y:0,son:0,dinle:false};
const EKR={on:false,a0:0,a:0,R:0,vw:0,vh:0,w:0,h:0};   // ekran yönü kilidi (aşağıda)
function egimOlay(e){
  if (e.beta==null||e.gamma==null) return; EGIM.son=performance.now();
  const b=e.beta*D2R, g=e.gamma*D2R, dx=Math.sin(g)*Math.cos(b), dy=-Math.sin(b), dz=-Math.cos(g)*Math.cos(b);   // yerçekimi, cihaz ekseninde
  const a=(EKR.on?EKR.a0:ekAci())*D2R;   // ekran kilitliyse içerik ilk yönde durur
  const sx=dx*Math.cos(a)-dy*Math.sin(a), sy=dx*Math.sin(a)+dy*Math.cos(a), ic=Math.hypot(sx,sy), th=Math.atan2(-sx,-sy), ph=Math.atan2(-dz,ic);   // ekran ekseninde dönüş ve yatıklık
  if (EGIM.r0===null) { EGIM.r0=th; EGIM.p0=ph; }
  const oz=(v,o)=>Math.sign(v)*Math.max(0,Math.abs(v)-o), x=ic<.2?0:clamp(-oz(wrap(th-EGIM.r0),2*D2R)/(24*D2R),-1,1), y=clamp(-oz(ph-EGIM.p0,1.5*D2R)/(16*D2R),-1,1);
  EGIM.x+=(x-EGIM.x)*.35; EGIM.y+=(y-EGIM.y)*.35; const c=v=>Math.sign(v)*Math.abs(v)**1.3;
  if (EGIM.on&&F&&!F.auto) { input.tx=c(EGIM.x); input.ty=c(EGIM.y); const R0=66; $('stick').firstElementChild.style.transform=`translate(${EGIM.x*R0*.6}px,${-EGIM.y*R0*.6}px)`; } else { input.tx=input.ty=0; }
}
function egimIste(){   // dokunma anında çağrılır: iOS izni ancak böyle sorar
  const ac=()=>{ if (!EGIM.dinle) { addEventListener('deviceorientation',egimOlay); EGIM.dinle=true; } EGIM.on=true; EGIM.r0=null; opt.ctl='egim'; optYaz(); egimBoya(); paintSet(); const t0=performance.now(); setTimeout(()=>{ if (EGIM.on&&EGIM.son<t0) { toast('Bu cihazda eğim sensörü bulunamadı, dokunmatik kol açık',3800); egimKapat(); } },1800); };
  try { if (window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function') { DeviceOrientationEvent.requestPermission().then(r=>{ if (r==='granted') { ac(); if (F) toast('Eğim açık. Telefonu direksiyon gibi çevir.',3200); } else { toast('Eğim sensörüne izin verilmedi',3600); egimKapat(); } }).catch(()=>{ toast('Eğim için izin istenemedi. Bir kez daha dokun.',3600); egimKapat(); }); return; } } catch {}
  if (!window.DeviceOrientationEvent) { toast('Bu cihazda eğim sensörü yok',3200); egimKapat(); return; }
  ac(); if (F) toast('Eğim açık. Telefonu direksiyon gibi çevir.',3200);
}
function egimKapat(){ EGIM.on=false; input.tx=input.ty=0; if (opt.ctl!=='dok') { opt.ctl='dok'; optYaz(); } egimBoya(); paintSet(); $('stick').firstElementChild.style.transform=''; }
function egimBoya(){ ekKontrol(); $('hud').classList.toggle('egim',EGIM.on); const b=$('bEgim'); b.hidden=!DOKUNMA&&!EGIM.on; b.setAttribute('aria-pressed',EGIM.on); b.setAttribute('aria-label',EGIM.on?'Eğim açık, kapatmak için dokun':'Eğimle kumanda'); }
$('bIsik').onclick=kIsikDegis; $('bBolum').onclick=()=>kbBolum();
if (window.ResizeObserver) new ResizeObserver(()=>document.body.style.setProperty('--kx',Math.max(0,$('credits').offsetHeight-10)+'px')).observe($('credits'));   // harita kaynak yazısı kaç satırsa alttaki tuşlar o kadar yukarıda
$('bEgim').onclick=()=>{ if (EGIM.on) { egimKapat(); toast('Dokunmatik kol açık'); } else egimIste(); };
$('stick').addEventListener('pointerdown',()=>{ if (EGIM.on) { EGIM.r0=null; toast('Eğim ortalandı: bu tutuş düz uçuş',2200); } });
addEventListener('orientationchange',()=>{ if (!EKR.on) EGIM.r0=null; ekKontrol(); }); if (screen.orientation&&screen.orientation.addEventListener) screen.orientation.addEventListener('change',()=>{ if (!EKR.on) EGIM.r0=null; ekKontrol(); });
addEventListener('resize',()=>{ ekBoy(); ekKontrol(); }); addEventListener('pageshow',()=>ekBoy()); document.addEventListener('visibilitychange',()=>{ if (!document.hidden) setTimeout(ekBoy,400); });
const EKB={n:0,is:0,dene:0,en:0};
/* 100vh, sayfanın yüksekliği ve kayması: iOS ikisini farklı sayarsa sayfa kısa kalır ya da aşağı kayar */
function ekOlc(){ const i=document.createElement('i'); i.style.cssText='position:fixed;top:0;left:0;width:0;height:100vh;visibility:hidden;pointer-events:none'; document.body.append(i); const tam=EKB.dene||i.offsetHeight; i.remove(); return {tam,boy:document.documentElement.clientHeight,en:document.documentElement.clientWidth,kay:Math.round(scrollY||(window.visualViewport?visualViewport.offsetTop:0))}; }
/* sayfayı zorla uzatma: tuşlar ekranın dışına taşar (kullanıcının telefonunda oldu). Yalnız iOS'a yeniden ölçtürülür, yön değişimi başına en çok iki kez */
function ekBoy(){
  if (EKR.R||EKB.is||!(navigator.standalone||EKB.dene)||/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'')) return; const q=ekOlc(), fark=q.tam-q.boy; if (Math.abs(q.en-EKB.en)>100) { EKB.en=q.en; EKB.n=0; } if (q.kay) scrollTo(0,0); if (fark<=20||fark>=140||EKB.n>1) return;
  EKB.n++; EKB.is=1; const m=document.querySelector('meta[name=viewport]'), c=m.content; m.content=c.replace('viewport-fit=cover','viewport-fit=auto'); setTimeout(()=>{ m.content=c; setTimeout(()=>{ EKB.is=0; ekBoy(); },700); },80);
}
addEventListener('orientationchange',()=>{ EKB.n=0; setTimeout(ekBoy,500); });
setTimeout(ekBoy,600);

/* ---------- ekran yönü kilidi: eğimle uçarken cihaz dönse de görüntü dönmez ----------
   Safari web sayfalarına yön kilidi vermiyor; cihaz dönünce gövdeyi ters yöne çevirip görüntüyü cihaza bağlı tutarız. */
function ekAci(){ const v=(screen.orientation&&typeof screen.orientation.angle==='number')?screen.orientation.angle:typeof window.orientation==='number'?window.orientation:0; return ((v%360)+360)%360; }
function ekKontrol(){
  const want=EGIM.on&&!!F&&!F.yol&&DOKUNMA, a=ekAci(), H=document.documentElement;
  if (!want) { if (EKR.on) { EKR.on=false; ekR(0); } return; }
  if (!EKR.on) { EKR.on=true; EKR.a0=a; EKR.a=a; ekR(0); try { if (screen.orientation&&screen.orientation.lock) screen.orientation.lock(screen.orientation.type).catch(()=>{}); } catch {} return; }
  if (a!==EKR.a||(EKR.R&&(H.clientWidth!==EKR.vw||H.clientHeight!==EKR.vh))) { const ilk=!EKR.R; EKR.a=a; let r=((EKR.a0-a)%360+540)%360-180; if (r===-180) r=180; ekR(r); if (r&&ilk) toast('Eğimle uçarken ekran dönmez',2400); }
}
function ekR(R){
  EKR.R=R; const b=document.body.style, H=document.documentElement;
  if (!R) { H.classList.remove('dondu'); b.left=b.top=b.width=b.height=b.transform=''; ekBoy(); return; }
  const vw=H.clientWidth, vh=H.clientHeight, yan=Math.abs(R)===90, w=yan?vh:vw, h=yan?vw:vh; Object.assign(EKR,{vw,vh,w,h});
  H.classList.add('dondu'); b.left=(vw-w)/2+'px'; b.top=(vh-h)/2+'px'; b.width=w+'px'; b.height=h+'px'; b.transform='rotate('+R+'deg)';
}
/* dönmüş gövdede dokunuş ve öğe kutuları gövdenin kendi eksenine çevrilir; böylece kol, gaz ve bakış sürüklemesi doğru yöne gider */
function ekYerel(x,y){ const r=EKR.R*D2R, c=Math.cos(r), s=Math.sin(r), dx=x-EKR.vw/2, dy=y-EKR.vh/2; return [EKR.w/2+c*dx+s*dy, EKR.h/2-s*dx+c*dy]; }
for (const t of ['pointerdown','pointermove','pointerup','pointercancel','click']) addEventListener(t,e=>{ if (!EKR.R||e.clientX===undefined) return; const [x,y]=ekYerel(e.clientX,e.clientY); try { Object.defineProperty(e,'clientX',{value:x,configurable:true}); Object.defineProperty(e,'clientY',{value:y,configurable:true}); } catch {} },true);
{ const gb=Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect=function(){ const r=gb.call(this); if (!EKR.R||this===document.body||this===document.documentElement) return r; const [ax,ay]=ekYerel(r.left,r.top), [bx,by]=ekYerel(r.right,r.bottom); return new DOMRect(Math.min(ax,bx),Math.min(ay,by),Math.abs(bx-ax),Math.abs(by-ay)); }; }

/* ---------- ekran açık kalsın: oyun açıkken cihaz kararıp kilitlenmez ---------- */
const UYAN={s:null,bekle:false};
async function uyanik(){ if (!('wakeLock' in navigator)||document.hidden||UYAN.bekle||(UYAN.s&&!UYAN.s.released)) return; UYAN.bekle=true;
  try { UYAN.s=await navigator.wakeLock.request('screen'); UYAN.s.addEventListener('release',()=>{ UYAN.s=null; }); } catch {} UYAN.bekle=false; }
document.addEventListener('visibilitychange',()=>{ if (!document.hidden) uyanik(); }); addEventListener('pointerdown',uyanik,true); addEventListener('focus',uyanik); uyanik();
/* etrafa bakma, yakınlaştırma, ana ekranda dünyayı çevirme */
const ptr=new Map(); let pinch=0, moved=0; const gEl=$('globe');
gEl.addEventListener('pointerdown',e=>{ if (!$('warps').hidden) warpMenu(false); if (!$('views').hidden) viewMenu(false); gEl.setPointerCapture(e.pointerId); if (!$('ikram').hidden) yolIkram(false); ptr.set(e.pointerId,[e.clientX,e.clientY]); moved=0; pinch=0; if (!F) home.drag=1; });
gEl.addEventListener('pointermove',e=>{ const p=ptr.get(e.pointerId); if (!p) return; const dx=e.clientX-p[0], dy=e.clientY-p[1]; p[0]=e.clientX; p[1]=e.clientY; moved+=Math.abs(dx)+Math.abs(dy);
  if (ptr.size>1) { const [a,b]=[...ptr.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if (pinch) zoom(pinch/d); pinch=d; return; }
  if (F&&F.ray) raySur(dx,dy); else if (F&&F.kule) kulSur(dx,dy); else if (F) { view.yaw+=dx*(view.mode?-.004:.006); view.pitch=clamp(view.pitch+dy*(view.mode?.004:.005),F.uzay?-1.8:view.mode?-1.1:-.45,1.3); view.idle=0; } else { home.spin=false; home.izle=0; const k=home.r/RE/innerHeight*1.1; home.tlon=home.lon=wrap(home.lon-dx*k/Math.max(.3,Math.cos(home.lat))); home.tlat=home.lat=clamp(home.lat+dy*k,-1.4,1.4); } });
for (const t of ['pointerup','pointercancel']) gEl.addEventListener(t,e=>{ if (!F&&ptr.size===1&&moved<8&&t==='pointerup'&&ready) tapGlobe(e); else if (F&&F.ok&&ptr.size===1&&moved<10&&t==='pointerup') okDokun(e); else if (F&&F.ray) { if (ptr.size===1&&moved<10&&t==='pointerup') rayDokun(e); } else if (F&&F.kule&&ptr.size===1&&moved<10&&t==='pointerup') kulDokun(e); else if (yolBin()&&t==='pointerup') F.yol.bt=YOL_BIN; else if (F&&!F.uzay&&!F.kz&&ptr.size===1&&moved<10&&t==='pointerup') rayUcusDokun(e)||dzDokun(e); ptr.delete(e.pointerId); pinch=0; home.drag=0; });
gEl.addEventListener('wheel',e=>{ e.preventDefault(); zoom(Math.exp(e.deltaY*.0012)); },{passive:false});
function zoom(k){ if (F&&F.ray) rayYakinlas(k); else if (F&&F.kule) view.zoom=clamp(view.zoom*k,view.mode===11?.5:.05,view.mode===11?6:KUL.iz?14:1.15); else if (F) { view.zoom=clamp(view.zoom*k,view.mode===8&&kbAcik()&&kbM().goz.adim?.1:.45,view.mode===3?12:6); view.idle=0; } else { home.tr=clamp(home.tr*k,1.5e5,2.4e7); home.spin=false; } }
function tapGlobe(e){ if (sel.plane.uzay) return; const r=gEl.getBoundingClientRect(), p=scene.camera.pickEllipsoid(new C.Cartesian2(e.clientX-r.left,e.clientY-r.top)); if (!p) return; const c=C.Cartographic.fromCartesian(p), q={lat:c.latitude,lon:c.longitude}; if (GEZ.sec) return gezNokta(q); const N=nearAir(q,clamp(home.r/1000*.05,20,600),a=>home.r<1.2e6||a.t==='L'||a.t==='M'); if (!N.length) { $('homeInfo').textContent='Bu noktada havaalanı yok. Yakınlaştırıp tekrar dokun.'; return; } const a=N[0][1]; if (GEZ.n) sel.to=a; else if (!sel.from||(sel.from&&sel.to)) { sel.from=a; sel.to=null; } else if (a!==sel.from) sel.to=a; paintHome(); homeMarks(); home.spin=false; }
/* klavye */
let ipT=0;
function ipucu(on){ const e=$('ipucu'); clearTimeout(ipT); e.hidden=!on; if (on) ipT=setTimeout(()=>ipucu(false),25000); }
function ipucuIlk(){ ipucu(false); if (DOKUNMA||store.get('ipucu',0)) return; store.set('ipucu',1); ipucu(true); }   // yalnız fareli cihazda, ilk uçuşta bir kez
$('ipKapat').onclick=()=>ipucu(false);
const KEY={ArrowLeft:['kx',-1],ArrowRight:['kx',1],ArrowUp:['ky',1],ArrowDown:['ky',-1],KeyW:['kt',1],KeyS:['kt',-1]};
addEventListener('keydown',e=>{ if (e.key==='Escape') { if (!$('search').hidden||!$('turlar').hidden||!$('okulS').hidden||!$('gercekS').hidden||!$('defterS').hidden||!$('kisiS').hidden||!$('koltukS').hidden||!$('ustumS').hidden||!$('settings').hidden||!$('studyo').hidden) closeSheets(); else if (F&&$('card').hidden) menu(); else if (F&&F.paused&&!F.over&&!DURDU) $('cardB').firstElementChild.click(); return; }
  if (e.ctrlKey||e.metaKey||e.altKey||!F||e.target.tagName==='INPUT'||!$('settings').hidden||!$('card').hidden) return;   // tarayıcı kısayolları (Ctrl+C, Cmd+S) uçağı oynatmasın; kart açıkken kumanda çalışmaz
  if (F.bal&&balTus(e,true)) return;
  const k=KEY[e.code]; if (k) { e.preventDefault(); surdur(); if (F.auto&&!e.repeat) setAuto(false); input[k[0]]=k[1]*(k[0]==='ky'&&opt.inv==='1'?-1:1); if (k[0]==='kt') requestAnimationFrame(function f(){ if (F&&input.kt) { paintThr(); requestAnimationFrame(f); } }); return; } if (e.repeat||F.ok&&/^(Key[PBG]|Digit)/.test(e.code)) return; if (e.code==='KeyP') apTus(); else if (e.code==='KeyH') ipucu($('ipucu').hidden); else if (e.code==='KeyB') kbBolum(); else if (e.code==='KeyF') gorTus(); else if (e.code==='KeyC') { const S=gorSira(); setView(S[(S.indexOf(view.mode)+1)%S.length]); } else if (e.code==='KeyG') teker(); else if (e.code==='Space') { e.preventDefault(); $('bPause').click(); } else if (/^Digit[1-7]$/.test(e.code)) setWarp(WARPS[+e.code[5]-1]); });
addEventListener('keyup',e=>{ if (balVar()) balTus(e,false); const k=KEY[e.code]; if (k) input[k[0]]=0; else if (e.key==='Meta') input.kx=input.ky=input.kt=0; }); addEventListener('blur',()=>{ balBirak(); input.kx=input.ky=input.kt=0; });
document.addEventListener('visibilitychange',()=>{ if (document.hidden&&F&&!F.over&&!F.paused&&F.warp===1&&!F.auto) F.paused=true; });

/* ---------- başlat ---------- */
document.body.classList.add('home'); paintSet(); kisiSor(); hayOku(); addEventListener('hashchange',hayOku);
const airReady=loadAir().then(()=>{ kisiHava(); paintHome(); for (const a of [sel.from,sel.to]) if (a&&live!==false) apInfo(a).catch(()=>{}); ucakOrtala(); });
{ const b=atob($('geo').textContent.trim()), u=new Int8Array(b.length); for (let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); GEOID=u; }
{ const b0=boot; boot=async function(){ await airReady; return b0(); }; }

if (window.SC) boot().catch(()=>bootFail());
