# Deniz yüzeyi. t146.py akis → dalga dokusu yinelenir, denizde çizgi yok; t146.py bak [ad] → dz_<ad>.png (altı yükseklik ve güneş yönü)
import sys,os
os.environ['DENIZ']='1'
from harness import *
import harness
def duz(z,x,y,tint):   # işaretsiz karo: deniz yüzeyi açıkça görünsün
    w,s,e,n=merc(z,x,y); im=BM.transform((256,256),Image.EXTENT,((w+180)/360*4096,(90-n)/180*2048,(e+180)/360*4096,(90-s)/180*2048),Image.BILINEAR); o=io.BytesIO(); im.save(o,'JPEG',quality=92); return o.getvalue()
harness.img=duz
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ad=sys.argv[2] if len(sys.argv)>2 else 'bak'; ok=0; hata=[]
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'gun',hava:'0',tel:'0',yak:'0'}));"%('2' if mod=='bak' else '1')
def T(a,v,x=''):
    global ok; print(a,x,'' if v else 'SORUN',flush=True); ok+=bool(v)
with sync_playwright() as p:
    b,g=open_page(p,w=911,h=703,touch=True,dpr=1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.set_default_timeout(90000)
    E("startFlight(byCode.get('AYT'),byCode.get('ECN'),PLANES.find(p=>p.id==='savas'),'hava')"); g.wait_for_function("F&&F.model"); g.add_style_tag(content='#hud,#bDevam,#ipucu{display:none!important}')
    def bak(la,lo,alt,hdg,pt,tod='gun',b=5000):
        E("([la,lo,h,y,pt,t])=>{opt.tod=t;setAuto(false);Object.assign(F,{lat:la*D2R,lon:lo*D2R,alt:h,hdg:y*D2R,pit:0,roll:0,gam:0,paused:true});view.hdg=F.hdg;view.yaw=0;view.pitch=pt;view.idle=-99}",[la,lo,alt,hdg,pt,tod]); g.wait_for_timeout(b); g.screenshot(path='gz_dz.png'); return Image.open('gz_dz.png').convert('RGB')
    if mod=='bak':
        S=[(35.6,30.9,60,20,0,'gun'),(35.6,30.9,400,20,0,'gun'),(36.44,30.86,1852,0,0,'gun'),(35.6,30.9,1850,180,.1,'gun'),(35.6,30.9,6000,100,.3,'gun'),(35.6,30.9,1200,265,.05,'aksam')]
        W=Image.new('RGB',(911*3,703*2))
        for i,s in enumerate(S): W.paste(bak(*s),(i%3*911,i//3*703))
        W.save(f'dz_{ad}.png')
    else:
        bak(36.44,30.86,1852,20,1.2,b=9000); T('deniz efekti acik',E("scene.globe.showWaterEffect&&!!scene.globe._oceanNormalMap")); T('dalga dokusu yinelenir',E("scene.globe._oceanNormalMap.sampler.wrapS===C.TextureWrap.REPEAT&&scene.globe._oceanNormalMap.sampler.wrapT===C.TextureWrap.REPEAT"))
        for y in (20,110):
            a=np.asarray(bak(36.44,30.86,1852,y,1.2)).astype(float).sum(2)[60:260,60:850]; a=a-a.mean(); gx=np.abs(np.diff(a,axis=1)).mean(); gy=np.abs(np.diff(a,axis=0)).mean(); T(f'cizgi yok {y}',max(gx,gy)/max(1e-6,min(gx,gy))<2 and gx>.05,(round(gx,2),round(gy,2)))
        T('hata yok',not hata,hata)
    b.close()
print('hata',hata); print('sorunsuz',ok)
