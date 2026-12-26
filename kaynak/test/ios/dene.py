# iPhone simülatöründe canlı siteyi dener (GitHub Actions, macOS). Çıktı: cikti-ios/*.jpg ve sonuc.txt
import subprocess,json,time,os,traceback
from selenium import webdriver
from selenium.webdriver.safari.options import Options
from PIL import Image
O='cikti-ios'; os.makedirs(O,exist_ok=True); URL=os.environ.get('SITE','https://cedemen-max.github.io/Ufuk/'); LOG=open(O+'/sonuc.txt','w'); kotu=0
def yaz(*a): s=' '.join(map(str,a)); print(s,flush=True); LOG.write(s+'\n'); LOG.flush()
def T(ad,ok,x=''):
    global kotu; kotu+=not ok; yaz('tamam ' if ok else 'SORUN ',ad,x)
sh=lambda *a:subprocess.run(a,capture_output=True,text=True,timeout=400)
D=json.loads(sh('xcrun','simctl','list','devices','available','-j').stdout)['devices']; A=[(r,d) for r in sorted(D,key=lambda r:[int(x) for x in r.split('iOS-')[-1].split('-')] if 'iOS-' in r else [0]) if 'iOS-' in r for d in D[r] if d['name'].startswith('iPhone')]
R=A[-1][0]; ayni=[d for r,d in A if r==R]; cih=next((d for d in ayni if d['name'].endswith(' Pro')),ayni[0]); U=cih['udid']; yaz('cihaz',cih['name'],R.split('.')[-1])
yaz(sh('xcrun','simctl','boot',U).stderr); sh('xcrun','simctl','bootstatus',U,'-b')
o=Options(); o.set_capability('platformName','iOS'); o.set_capability('safari:useSimulator',True); o.set_capability('safari:deviceUDID',U)
for k in range(3):
    try: g=webdriver.Safari(options=o); break
    except Exception as e: yaz('baglanti',str(e)[:300]); time.sleep(15)
g.set_script_timeout(120); g.set_page_load_timeout(180); E=lambda s,*a:g.execute_script(s,*a); n=0
def foto(ad):
    global n; n+=1; p=f'{O}/{n:02d}_{ad}'; r=sh('xcrun','simctl','io',U,'screenshot',p+'.png')
    if os.path.exists(p+'.png'): im=Image.open(p+'.png').convert('RGB'); im.thumbnail((1100,1100)); im.save(p+'.jpg',quality=82); os.remove(p+'.png')
    else: yaz('foto yok',r.stderr[:200])
def bekle(s,sn=60):
    t=time.time()
    while time.time()-t<sn:
        try:
            if E('try{return !!('+s+')}catch(e){return false}'): return round(time.time()-t,1) or .1
        except Exception as e: yaz('bekle',str(e)[:160])
        time.sleep(.5)
    return 0
def dokun(sec): # gerçek dokunuş (WebDriver touch pointer)
    x,y=sec if isinstance(sec,(list,tuple)) else E("const r=document.querySelector(arguments[0]).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]",sec)
    g.execute('actions',{'actions':[{'type':'pointer','id':'p','parameters':{'pointerType':'touch'},'actions':[{'type':'pointerMove','duration':0,'x':int(x),'y':int(y),'origin':'viewport'},{'type':'pointerDown','button':0},{'type':'pause','duration':90},{'type':'pointerUp','button':0}]}]}); time.sleep(.6)
def fps(ad): yaz('  kare hizi',ad,g.execute_async_script("const b=arguments[0];let n=0,t0=performance.now(),e=0,l=t0;(function f(t){n++;const s=performance.now();e=Math.max(e,s-l);l=s;s-t0<5000?requestAnimationFrame(f):b(Math.round(n/5)+' fps, en uzun kare '+Math.round(e)+' ms, piksel orani '+(+KAL.s).toFixed(2))})(t0)"))
def hatalar(ad): h=E("const h=window._h||[];window._h=[];return h"); T('hata yok: '+ad,not h,h[:4])
def adim(ad,f):
    try: f()
    except Exception as e: T(ad,False,str(e)[:300]+traceback.format_exc()[-200:]); foto('hata')
def acilis():
    g.get(URL); E("window._h=[];addEventListener('error',e=>_h.push(String(e.message)+' '+e.lineno));addEventListener('unhandledrejection',e=>_h.push('red '+String(e.reason).slice(0,200)))"); s=bekle("ready",120); T('acilis',s,f'{s} sn'); yaz(E("const c=document.createElement('canvas').getContext('webgl2');return navigator.userAgent+' | '+innerWidth+'x'+innerHeight+' x'+devicePixelRatio+' | '+(c?(c.getParameter(c.MAX_TEXTURE_SIZE)+' webgl2'):'webgl2 yok')")); time.sleep(6); foto('ana'); hatalar('acilis')
def okul():
    E("kisiGir('Deneme');closeSheets()"); time.sleep(.6)
    dokun('#bOkul'); T('okul listesi',E("return !$('okulS').hidden")); foto('liste'); E("document.querySelector('[data-d=calistir]').scrollIntoView({block:'center'})"); time.sleep(.6); dokun('[data-d=calistir]'); s=bekle("F&&F.ok&&KOK.mhazir",120); T('kokpit yuklendi',s,f'{s} sn'); time.sleep(6); T('baska pencere yok',E("return $('turlar').hidden&&$('okulS').hidden")); foto('kokpit'); T('saatler cizildi',bekle("KOK.ins.every(i=>i.t>0)",20)); fps('kokpit')
    E("okAdim(1);okBak('elek')"); time.sleep(2.5); q="const c=okKon(arguments[0]),q=okEkran(c),r=gEl.getBoundingClientRect();return [q[0]+r.left,q[1]+r.top]"; dokun(E(q,'bat')); T('salter dokunusla acildi',E("return F.ok.bat===1")); foto('elektrik'); dokun(E(q,'anahtar')); T('kontak penceresi',E("return !$('okPop').hidden")); foto('kontak'); hatalar('motor dersi'); E('goHome()'); time.sleep(2)
def inis():
    E("okBasla('inis')"); T('inis dersi',bekle("F&&F.ok&&KOK.mhazir",90)); time.sleep(3); E("F.paused=false;okAdim(1)"); time.sleep(3); foto('inis_kumanda'); y=E("return F.roll"); r=E("const r=$('stick').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]")
    g.execute('actions',{'actions':[{'type':'pointer','id':'p','parameters':{'pointerType':'touch'},'actions':[{'type':'pointerMove','duration':0,'x':int(r[0]),'y':int(r[1]),'origin':'viewport'},{'type':'pointerDown','button':0},{'type':'pointerMove','duration':200,'x':int(r[0]+45),'y':int(r[1]),'origin':'viewport'},{'type':'pause','duration':1500}]}]}); z=E("return F.roll"); g.execute('actions',{'actions':[{'type':'pointer','id':'p','parameters':{'pointerType':'touch'},'actions':[{'type':'pointerUp','button':0}]}]}); T('kol saga yatirir',z-y>.08,[round(y,2),round(z,2)])
    E("okTekrar()"); bekle("F&&F.ok&&!F.over&&KOK.mhazir",60); time.sleep(2); E("OKS.sinav=true;F.paused=false;okAdim(1);okGoster()"); fps('yaklasma'); E("setView(0)"); time.sleep(4); foto('yaklasma_disaridan'); E("setView(1)"); t=time.time(); son=0
    while time.time()-t<240:
        q=E("return [F.ground,!!F.over,OKS.i,Math.round(F.alt-F.gs),!$('card').hidden,F.paused]")
        if time.time()-son>45: yaz('  ',q); foto('inis_yolu'); son=time.time()
        if q[0] or q[1]: break
        if E("const a=okSt();if(a&&!a.t&&!a.h){okAdim(OKS.i+1);return 1}if(a&&a.o&&!F.ok.oto)okGoster();return 0"): pass
        time.sleep(1)
    T('ogretmen indi',q[0] and not q[1],q); foto('indi'); hatalar('inis'); E('OKS.sinav=false;goHome()'); time.sleep(2)
def normal():
    E("sel.plane=PLANES.find(p=>p.id==='dargovde');startFlight(byCode.get('IST'),byCode.get('ESB'),sel.plane,'pist')"); T('normal ucus',bekle("F&&F.model",60)); time.sleep(12); foto('ucus'); fps('takip')
    for v,ad in [(1,'jet_kokpit'),(8,'kabin'),(2,'pencere')]: E("setView(arguments[0])",v); time.sleep(9); foto(ad); fps(ad)
    hatalar('normal ucus'); T('goruntu durmadi',E("return !DURDU")); E('goHome()'); time.sleep(2)
def yan():
    sh('open','-a','Simulator'); time.sleep(5); r=sh('osascript','-e','tell application "Simulator" to activate','-e','delay 2','-e','tell application "System Events" to key code 123 using command down'); time.sleep(5); w=E("return [innerWidth,innerHeight]"); yaz('yan',w,r.stderr[:200])
    if w[0]<w[1]: yaz('  simulator yan cevrilemedi, yan duzen denenmedi'); return
    foto('yan_ana'); E("okBasla('inis')"); bekle("F&&F.ok&&KOK.mhazir",60); E("okAdim(1)"); time.sleep(5); foto('yan_inis'); hatalar('yan'); E('goHome()')
for a,f in [('acilis',acilis),('okul',okul),('inis',inis),('normal',normal),('yan',yan)]: yaz('==',a); adim(a,f)
yaz('sorun sayisi',kotu); g.quit()
