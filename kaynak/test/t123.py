# Uçuş okulu. ders [id,id]: öğretmen her adımı baştan sona uçurur | akis: ekran, dokunma, düğmeler, geri sarma, ayarlar, kayıt | bak [gen boy]: kokpit bölgeleri ve arayüz kolajı
import sys,os
if os.environ.get('GERCEK'): os.environ['SEHIR']='1'
import harness; from harness import *
if os.environ.get('GERCEK'):   # gerçek arazi ve havaalanı çizimi (ağ ister)
    import subprocess,hashlib,json; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f): open(f,'wb').write(subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout)
        return open(f,'rb').read() or (os.remove(f) if os.path.exists(f) else None)
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y)
    UR=json.loads(al('https://tiles.openfreemap.org/planet'))['tiles'][0]; harness.sehir=lambda z,x,y:al(UR.replace('{z}',str(z)).replace('{x}',str(x)).replace('{y}',str(y)))
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; iyi=0; hata=[]
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'gece',hava:'yagmur',unit:'m'}));"
def T(ad,t,x=''):
    global iyi; iyi+=bool(t); print(ad,x,'tamam' if t else 'SORUN',flush=True)
def bas(g,id,par=True):
    g.evaluate("id=>okBasla(id)",id); g.wait_for_function("F&&F.ok&&F.model",timeout=90000)
    if par: g.evaluate("F.paused=true")
SUR="""()=>{const D=OKS.ders,R=[];let n=0;const td=[];let ind=0;
 while(OKS.ders===D&&n<D.m.length*3){n++;const i=OKS.i,a=okSt();let t=0;const z=[];if(!$('card').hidden)break;F.paused=true;
  if(a.sec){okAdim(i+1);} else if(a.dok){OKK.dk=1;okAdim(i+1);} else if(!a.t&&!a.h){for(let j=0;j<50&&!F.over;j++){F.gNow=groundAt(F);step(.04)}if(F.over){R.push([i,'KAZA anlatimda']);break}okAdim(i+1);}
  else {if(a.o)okGoster();let yb=0;for(;t<700&&OKS.i===i&&!F.over&&OKS.gos!==2;t+=.04){if(j5())F.gNow=groundAt(F);if(!a.o&&a.yap&&(yb-=.04)<0){a.yap();yb=.7}step(.04);if(F.ok.ind>ind){ind=F.ok.ind;const q=F.ok.td;td.push([+q.dv.toFixed(2),+q.ias.toFixed(0),+(q.al||0).toFixed(0),+(q.cr||0).toFixed(1),+q.pit.toFixed(1),q.sek])}okDersTick(.04)}
   R.push([i,+t.toFixed(0)]);if(F.over){R.push([i,'KAZA',$('card').querySelector('p').textContent]);break}if(OKS.gos!==2&&OKS.i===i&&$('card').hidden){R.push([i,'TAKILDI',a.h?okHedef(a.h())[1].map(x=>x.join(' ')).join('; '):'',okIas()|0,F.alt|0,JSON.stringify(okPist())]);break}
   if(OKS.gos===2){OKS.gos=0;okAdim(i+1)} } }
 return{son:!$('card').hidden&&!F.over,R:R.filter(r=>r.length>2||r[1]>60),td,top:R.reduce((s,r)=>s+(+r[1]||0),0)};}"""
with sync_playwright() as p:
    if mod=='ders':
        b,g=open_page(p,w=390,h=844,touch=True,init=OPT%'1'); g.set_default_timeout(280000); g.on('pageerror',lambda e:(hata.append(str(e)[:300]),print('HATA',str(e)[:300],flush=True))); g.evaluate("kaliteTick=()=>{};let _j=0;window.j5=()=>++_j%4===0;0")
        L=sys.argv[2].split(',') if len(sys.argv)>2 else g.evaluate("OKDERS.map(d=>d.id)")
        g.evaluate("OK_YER='%s';0"%os.environ.get('YER','LTBU'))
        for i in L:
            bas(g,i); r=g.evaluate(SUR); T(i,r['son'] and all(t[0]<2.6 and abs(t[3])<14 for t in r['td']),r); g.evaluate("F.paused=true;goHome()")
        b.close(); print('hata',hata); print('sorunsuz',iyi)
    elif mod=='bak':
        w,h=(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else (390,844); b,g=open_page(p,w=w,h=h,touch=w<1000,init=OPT%'2'); g.set_default_timeout(90000); g.on('pageerror',lambda e:print('HATA',str(e)[:300])); g.evaluate("kaliteTick=()=>{};W.resolutionScale=1.2;0"); im=[]
        def c(ad,bek=2500): g.wait_for_timeout(bek); g.screenshot(path='tb.png'); im.append(Image.open('tb.png').convert('RGB'))
        g.evaluate("okListe();openSheet('okulS')"); c(0,500); bas(g,'calistir',False); g.wait_for_function("KOK.mhazir"); c(0,6000)
        for z in ['saat','motorg','elek','motor','telsiz','saat2','konsol','sag','pedal']: g.evaluate("z=>okBak(z)",z); c(z)
        g.evaluate("okBak('elek');okSec('anahtar')"); c(0); g.evaluate("okAdim(6)"); c(0); g.evaluate("goHome()"); bas(g,'inis',False); g.wait_for_function("KOK.mhazir"); c(0,5000); g.evaluate("okAdim(1)"); c(0,1500); g.evaluate("setView(0)"); c(0); g.evaluate("goHome()"); bas(g,'dis',False); c(0,5000)
        for j in range(1,10): g.evaluate("j=>okAdim(j)",j); c(0,2500)
        n=8 if h>w else 4; o=Image.new('RGB',(w*n,h*((len(im)+n-1)//n))); [o.paste(q,(j%n*w,j//n*h)) for j,q in enumerate(im)]; o.thumbnail((3200,3200)); o.save(f'ok_{w}.png'); b.close()
    else:
        b,g=open_page(p,w=390,h=844,touch=True,init=OPT%'1'); g.set_default_timeout(60000); g.on('pageerror',lambda e:(hata.append(str(e)[:300]),print('HATA',str(e)[:300]))); g.evaluate("kaliteTick=()=>{};0"); E=g.evaluate
        T('ana ekran kaymadan acilir',E("$('home').scrollTop===0")); g.tap('#bOkul'); T('liste',E("OKDERS.length===25&&$('okulL').querySelectorAll('[data-d]').length===26&&!$('okulS').hidden")); g.screenshot(path='ok_liste.png')
        T('yer dersi',E("""()=>{okTeori('hukuk');const n=OKTEORI[0].s.length;for(let i=0;i<n;i++)okTeori('hukuk',i);const c=$('okulL').querySelector('.ce[data-j="1"]');c.click();const k=c.classList.contains('kotu');okTeori('hukuk',n);return k&&okKayit().t_hukuk===1&&!!$('okulL').querySelector('[data-t=hukuk] .tm')}""")); g.keyboard.press('Escape'); T('kapandi',E("$('okulS').hidden"))
        T('kumanda tanimlari',E("(()=>{const K=KMETA.egitim.kon,D=JSON.stringify(OKDERS);return Object.keys(K).every(k=>OKN[k]&&OKB[OKN[k].b])&&Object.keys(OKN).every(k=>K[k])&&OKDERS.every(d=>d.m.every(a=>!a.k||K[a.k]))&&OKTEORI.every(t=>t.s.every(q=>q.length===4))})()"))
        g.tap('#bOkul'); g.wait_for_timeout(700); g.tap('[data-d=calistir]'); g.wait_for_function("F&&F.ok&&F.model"); g.wait_for_timeout(600); T('listeden secince alttaki tusa basmaz',E("$('turlar').hidden&&$('okulS').hidden&&OKS.ders.id==='calistir'")); g.wait_for_function("KOK.mhazir&&KOK.kR"); g.wait_for_timeout(2500); T('okul ekrani',E("view.mode===1&&!$('okul').hidden&&getComputedStyle($('bAuto')).display==='none'&&opt.unit==='kt'&&opt.hava==='0'&&store.get('opt').unit==='m'"))
        T('butun saatler cizildi',g.wait_for_function("KOK.ins.every(i=>i.t>0)",timeout=20000) is not None)
        def dok(k):
            q=E("k=>{const c=okKon(k),q=okEkran(c),r=gEl.getBoundingClientRect();return [q[0]+r.left,q[1]+r.top]}",k); g.touchscreen.tap(*q); g.wait_for_timeout(350)
        E("okAdim(1);okBak('elek')"); g.wait_for_timeout(2500); dok('bat'); T('salter dokunusla acildi',E("F.ok.bat===1&&okEl()")); dok('bat'); T('salter kapandi',E("F.ok.bat===0"))
        dok('anahtar'); T('kontak penceresi',E("!$('okPop').hidden&&$('okPop').querySelector('b').textContent.startsWith('Kontak')")); g.tap('#okPopK')
        E("okBak(null)"); g.wait_for_timeout(2500); dok('oASI'); T('uzaktan dokununca yaklasir',E("OKK.b==='saat'"))
        E("F.ok.bat=1;F.ok.karisim=0;okAyar('anahtar',4)"); g.wait_for_function("F.ok.mars<=0"); T('yakitsiz calismaz',E("!F.ok.cal")); E("F.ok.karisim=1;F.thr=.1;okAyar('anahtar',4)"); g.wait_for_function("F.ok.cal&&F.ok.rpm>500"); T('motor calisti',True); E("F.ok.karisim=0"); g.wait_for_function("!F.ok.cal"); T('karisimla durdu',True)
        T('tur kaydi yazilmaz',E("ucusYaz(),!store.get('ucus',null)")); E("goHome()"); T('temizlik',E("!OKS.ders&&!OKS.yol&&$('okul').hidden&&!$('hud').classList.contains('okul')&&opt.unit==='m'&&opt.hava==='yagmur'&&opt.tod==='gece'"))
        bas(g,'yavas'); r=E("""()=>{const s=(n,f)=>{for(let i=0;i<n;i++){F.gNow=groundAt(F);if(f)f();step(.04)}};F.ok.oto=null;const v0=okIas(),a0=F.alt;s(1500);const trimli=Math.abs(okIas()-v0)<8&&Math.abs(F.alt-a0)<120&&Math.abs(F.roll)<.2;F.thr=0;input.y=1;let st=0,h=[];s(600,()=>{if(F.ok.stal===1&&!st)st=okIas()});const dus=F.vs;input.y=-.2;F.thr=1;s(150,()=>{input.x=Math.max(-1,Math.min(1,-F.roll*2))});input.y=.25;s(200);input.y=input.x=0;s(100);return{trimli,st,dus,over:!!F.over,vs:F.vs,son:okIas(),stal:F.ok.stal}}"""); T('trimli uçak kendi uçar, stall ve kurtarma',r['trimli'] and 40<r['st']<60 and r['dus']<-2 and r['stal']!=1 and not r['over'] and r['vs']>-4,r)
        E("F.paused=false"); g.wait_for_function("(F.ok.iz||[]).length>4",timeout=60000); T('geri sar',E("(()=>{F.paused=true;const n=F.ok.iz.length,z=F.ok.iz[n-3][0].alt;okSar(2);return n>2&&F.alt===z})()"))
        E("F.alt=F.gs+F.b.ground+1;F.vs=-8;F.gam=-.3;F.ground=false;F.gNow=groundAt(F);for(let i=0;i<20&&!F.over;i++)step(.04)"); T('kaza karti',E("F.over&&/geri sar/.test($('cardB').textContent)")); E("$('cardB').firstElementChild.click()"); T('karttan devam',E("!F.over")); E("goHome()")
        bas(g,'inis'); E("F.paused=false;okAdim(1)"); g.wait_for_timeout(800); T('kumanda sende',E("!F.ok.oto&&$('okKim').textContent==='Kumanda sende'")); g.evaluate("[...$('okBut').children].find(b=>/göstersin/.test(b.textContent)).click()"); T('kumanda ogretmende',E("!!F.ok.oto")); g.wait_for_function("OKS.gos===2",timeout=60000); T('ogretmen gosterdi',E("/denemek/.test($('okYaz').textContent)")); E("$('okBut').firstElementChild.click()"); T('ben yapayim',E("!F.ok.oto&&OKS.i===1&&OKS.gos===0"))
        g.keyboard.press('KeyF'); g.keyboard.press('KeyP'); T('tuslar',E("F.ok.flap===3&&!F.auto")); g.tap('#bMenu'); T('klavye listesi',E("(()=>{ipucu(true);const d=[...$('ipucu').querySelectorAll('dl')].map(e=>getComputedStyle(e).display);ipucu(false);return d[0]==='none'&&d[1]!=='none'})()")); T('mola',E("/Dersten çık/.test($('cardB').textContent)")); E("goHome()")
        for w,h in [(390,844),(375,667),(844,390),(667,375),(1280,720)]:
            g.set_viewport_size({'width':w,'height':h}); T(f'ana ekran {w}',E("(()=>{const r=$('bOkul').getBoundingClientRect(),q=$('bTur').getBoundingClientRect(),l=$('hLogo').getBoundingClientRect(),z=(a,b)=>a.right>b.left+1&&b.right>a.left+1&&a.bottom>b.top+1&&b.bottom>a.top+1;return r.width>60&&!z(r,q)&&!z(l,q)&&$('bOkul').scrollWidth<=$('bOkul').clientWidth+1})()"))
        for w,h in [(390,844),(375,667),(844,390),(667,375),(1280,720)]:
            g.set_viewport_size({'width':w,'height':h}); bas(g,'inis',False); E("okAdim(1);F.ok.oped=0"); g.wait_for_timeout(1500)
            r=E("""()=>{const L=['okul','stick','thr','okFA','okFK','okTU','okTD','okPS','okPD','okBol','bView','bMenu','bPause','okHiz'].map(i=>[i,$(i).getBoundingClientRect()]).filter(x=>x[1].width);const k=[];for(let i=0;i<L.length;i++){const a=L[i][1];if(a.left<-1||a.top<-1||a.right>innerWidth+1||a.bottom>innerHeight+1)k.push(L[i][0]+' disarida');for(let j=0;j<i;j++){const b=L[j][1];if(a.right>b.left+1&&b.right>a.left+1&&a.bottom>b.top+1&&b.bottom>a.top+1)k.push(L[i][0]+'/'+L[j][0])}}return k}"""); T(f'cakisma yok {w}x{h}',not r,r); g.screenshot(path=f'ok_ucus_{w}.png'); E("goHome()")
        for w,h in [(393,659),(375,553),(734,343),(667,325)]:   # Safari'nin çubukları açıkken kalan alan: kart hiçbir adımda tuşlara binmez, düğmeleri görünür kalır
            g.set_viewport_size({'width':w,'height':h}); r=[]
            for d in ['inis','yan','motor','kontrol']:
                bas(g,d); r+=E("""d=>{const k=[];for(let i=0;i<OKS.ders.m.length;i++){okAdim(i);okDersTick(.01);F.ok.oped=0;okTusBoya();const e=$('okul'),a=e.getBoundingClientRect();for(const t of ['okFT','okSag','okPed','stick','thr','bEgim','bDevam']){const b=$(t).getBoundingClientRect();if(b.width&&a.right>b.left+1&&b.right>a.left+1&&a.bottom>b.top+1&&b.bottom>a.top+1)k.push(d+i+'/'+t)}if($('okFT').getBoundingClientRect().width&&$('okFT').getBoundingClientRect().top<$('bPause').getBoundingClientRect().bottom)k.push('trim/pause');if(!$('okBut').classList.contains('sec')){for(const b of $('okBut').children){const q=b.getBoundingClientRect();if(q.bottom>a.bottom+1||q.right>a.right+1)k.push(d+i+' dugme kesik')}if($('okYaz').clientHeight<30&&$('okYaz').scrollHeight>$('okYaz').clientHeight+3)k.push(d+i+' yazi '+$('okYaz').clientHeight)}}return k}""",d); E("goHome()")
            T(f'kart tuslara binmez {w}x{h}',not r,r[:12])
            bas(g,'inis'); E("okAdim(2);okDersTick(.01);okTusBoya()"); g.wait_for_timeout(400); g.screenshot(path=f'ok_kart_{w}.png'); E("goHome()")
        E("sel.plane=PLANES.find(p=>p.id==='egitim');startFlight(byCode.get('IST'),byCode.get('ESB'),sel.plane,'pist')"); g.wait_for_function("F&&F.model"); E("setView(1)"); g.wait_for_function("KOK.mhazir"); g.wait_for_timeout(2500); T('okul disi ucus',E("!F.ok&&F.auto&&KOK.ins.length>15&&!okKokpit()&&$('okBol').hidden")); b.close(); print('hata',hata); print('sorunsuz',iyi)
