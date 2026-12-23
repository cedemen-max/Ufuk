"""Kokpit panel yüzleri: düğme, şalter, yazı, tuş takımı. Hepsi kendi çizimimiz (Pillow).
Her yüz renk ve gece ışığı (emisif) olarak iki resme çizilir, sonra tek atlasa yerleşir."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, math
FN='/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf'
_F={}
def font(px): px=max(6,int(px)); return _F.setdefault(px, ImageFont.truetype(FN,px))
PX=1300   # piksel / metre

def hx(h,k=1.):
    c=[int(h[i:i+2],16) for i in (1,3,5)]
    if k!=1: c=[max(0,min(255,round(v*k if k<1 else v+(255-v)*(k-1)))) for v in c]
    return tuple(c)

class Yuz:
    def __init__(s, w_m, h_m, renk, ad=''):
        s.w=max(8,int(w_m*PX)); s.h=max(8,int(h_m*PX)); s.k=PX; s.ad=ad; s.renk=renk
        s.c=Image.new('RGB',(s.w,s.h),hx(renk)); s.e=Image.new('RGB',(s.w,s.h),(0,0,0))
        s.dc=ImageDraw.Draw(s.c); s.de=ImageDraw.Draw(s.e); s.r=random.Random(hash(ad)&0xffff)
        # ince doku: hafif benek
        px=s.c.load()
        for _ in range(s.w*s.h//40):
            x=s.r.randrange(s.w); y=s.r.randrange(s.h); v=s.r.randint(-7,7); p=px[x,y]; px[x,y]=tuple(max(0,min(255,a+v)) for a in p)
    def P(s,x,y): return (x*s.k, y*s.k)
    def yazi(s,x,y,t,boy=.008,renk=(236,238,240),isik=(255,228,170),hiz='mm'):
        f=font(boy*s.k); s.dc.text(s.P(x,y),t,fill=renk,font=f,anchor=hiz)
        if isik: s.de.text(s.P(x,y),t,fill=isik,font=f,anchor=hiz)
    def cizgi_kutu(s,x,y,w,h,renk=(220,224,228),kal=.0012,isik=(120,105,80)):
        a=s.P(x,y); b=s.P(x+w,y+h); s.dc.rounded_rectangle([a,b],radius=int(.004*s.k),outline=renk,width=max(1,int(kal*s.k)))
        if isik: s.de.rounded_rectangle([a,b],radius=int(.004*s.k),outline=isik,width=max(1,int(kal*s.k)))
    def modul(s,x,y,w,h,baslik):
        s.cizgi_kutu(x,y,w,h);
        if baslik:
            f=font(.0085*s.k); tw=s.dc.textlength(baslik,font=f)/s.k+.008
            s.dc.rectangle([s.P(x+w/2-tw/2,y-.004),s.P(x+w/2+tw/2,y+.004)],fill=hx(s.renk)); s.yazi(x+w/2,y,baslik,.0085)
    def vida(s,x,y,r=.0028):
        a=s.P(x-r,y-r); b=s.P(x+r,y+r); s.dc.ellipse([a,b],fill=hx(s.renk,1.35),outline=hx(s.renk,.6)); s.dc.line([s.P(x-r*.7,y),s.P(x+r*.7,y)],fill=hx(s.renk,.5),width=1)
    def buton(s,x,y,w=.022,h=.018,ust='FAULT',alt='ON',yan=None):
        """ışıklı basmalı düğme: üstte uyarı, altta durum yazısı"""
        a=s.P(x-w/2,y-h/2); b=s.P(x+w/2,y+h/2)
        s.dc.rectangle([a[0]+2,a[1]+3,b[0]+2,b[1]+3],fill=(10,11,12)); s.dc.rectangle([a,b],fill=(28,31,34),outline=(70,76,82))
        yan=s.r.random()<.18 if yan is None else yan
        if ust: s.dc.text(s.P(x,y-h*.22),ust,fill=(255,170,40) if yan else (92,74,40),font=font(h*.36*s.k),anchor='mm')
        if ust and yan: s.de.text(s.P(x,y-h*.22),ust,fill=(255,160,30),font=font(h*.36*s.k),anchor='mm')
        if alt:
            s.dc.text(s.P(x,y+h*.24),alt,fill=(200,206,212),font=font(h*.34*s.k),anchor='mm'); s.de.text(s.P(x,y+h*.24),alt,fill=(150,190,255) if alt=='ON' and s.r.random()<.5 else (60,60,60),font=font(h*.34*s.k),anchor='mm')
    def salter(s,x,y,yukari=None,boy=.016):
        yukari=s.r.random()<.5 if yukari is None else yukari
        r=boy*.38; s.dc.ellipse([s.P(x-r,y-r),s.P(x+r,y+r)],fill=(18,20,22),outline=(120,126,132))
        L=boy*.95; ty=y-L if yukari else y+L
        s.dc.line([s.P(x+.0015,y+.002),s.P(x+.0015,ty+.002)],fill=(8,8,8),width=max(2,int(boy*.32*s.k)))
        s.dc.line([s.P(x,y),s.P(x,ty)],fill=(205,210,214),width=max(2,int(boy*.26*s.k)))
        rr=boy*.2; s.dc.ellipse([s.P(x-rr,ty-rr),s.P(x+rr,ty+rr)],fill=(232,236,238),outline=(110,114,118))
    def korumali(s,x,y,renk=(190,32,28)):
        s.dc.rectangle([s.P(x-.012,y-.016),s.P(x+.012,y+.016)],outline=renk,width=max(2,int(.0025*s.k))); s.salter(x,y,False,.014)
    def dugme(s,x,y,r=.011,etk=None):
        if etk:
            n=len(etk)
            for i,t in enumerate(etk):
                a=math.radians(-120+240*i/max(1,n-1)); s.yazi(x+math.sin(a)*r*1.9,y-math.cos(a)*r*1.9,t,.0062,isik=(200,180,140))
        s.dc.ellipse([s.P(x-r+.0015,y-r+.002),s.P(x+r+.0015,y+r+.002)],fill=(6,6,6))
        for i in range(6):
            k=r*(1-i*.12); g=26+i*9; s.dc.ellipse([s.P(x-k,y-k),s.P(x+k,y+k)],fill=(g,g+2,g+4))
        a=math.radians(s.r.uniform(-110,110)); s.dc.line([s.P(x,y),s.P(x+math.sin(a)*r*.85,y-math.cos(a)*r*.85)],fill=(235,238,240),width=max(2,int(r*.18*s.k)))
    def pencere(s,x,y,w,h,t,renk=(255,168,60)):
        s.dc.rectangle([s.P(x,y),s.P(x+w,y+h)],fill=(6,7,8),outline=(60,64,68))
        s.dc.text(s.P(x+w/2,y+h/2),t,fill=renk,font=font(h*.72*s.k),anchor='mm'); s.de.text(s.P(x+w/2,y+h/2),t,fill=renk,font=font(h*.72*s.k),anchor='mm')
    def ekran(s,x,y,w,h,satirlar,renk=(80,240,120)):
        s.dc.rectangle([s.P(x,y),s.P(x+w,y+h)],fill=(4,8,6)); s.de.rectangle([s.P(x,y),s.P(x+w,y+h)],fill=(2,6,4))
        n=len(satirlar); lh=h/(n+.5)
        for i,(t,rk) in enumerate(satirlar):
            c=rk or renk; s.dc.text(s.P(x+w*.06,y+lh*(i+.75)),t,fill=c,font=font(lh*.72*s.k),anchor='lm'); s.de.text(s.P(x+w*.06,y+lh*(i+.75)),t,fill=c,font=font(lh*.72*s.k),anchor='lm')
    def tus(s,x,y,w,h,t,acik=False):
        a=s.P(x,y); b=s.P(x+w,y+h); s.dc.rounded_rectangle([a[0]+1,a[1]+2,b[0]+1,b[1]+2],radius=int(h*.18*s.k),fill=(8,8,8))
        s.dc.rounded_rectangle([a,b],radius=int(h*.18*s.k),fill=(200,203,206) if acik else (44,48,52),outline=(90,96,100))
        c=(20,22,24) if acik else (230,233,236); f=font(min(h*.55,w*.9/max(1,len(t))*1.9)*s.k)
        s.dc.text(s.P(x+w/2,y+h/2),t,fill=c,font=f,anchor='mm')
        if not acik: s.de.text(s.P(x+w/2,y+h/2),t,fill=(255,225,170),font=f,anchor='mm')

KEL=['ELEC','HYD','FUEL','AIR','BLEED','PRESS','ANTI ICE','EXT LT','INT LT','SIGNS','APU','FIRE','OXY','CALLS','WIPER','CARGO','PROBE','EVAC','GPWS','RCDR','ENG','NAV','AUDIO','PACK','DOOR','COOL']
DUR=['ON','OFF','AUTO','OPEN','ALTN','ARM','SHUT','PUMP','TEST','MAN']

def tavan(w,h,renk,ad):
    Y=Yuz(w,h,renk,ad); r=Y.r; mx=.03; nx=4; ny=5; gw=(w-2*mx)/nx; gh=(h-2*mx)/ny; kel=KEL[:]; r.shuffle(kel)
    for j in range(ny):
        for i in range(nx):
            x=mx+i*gw+.008; y=mx+j*gh+.012; mw=gw-.016; mh=gh-.02; Y.modul(x,y,mw,mh,kel[(j*nx+i)%len(kel)])
            tip=r.choice(['buton','buton','salter','karma','dugme'])
            n=r.randint(3,5)
            for k in range(n):
                cx=x+mw*(k+.5)/n; cy=y+mh*.58
                if tip=='buton' or (tip=='karma' and k%2==0): Y.buton(cx,cy,ust=r.choice(['FAULT','OFF','LO PR','']),alt=r.choice(DUR)); Y.yazi(cx,y+mh*.2,r.choice(KEL)[:6],.006,isik=(200,180,140))
                elif tip=='dugme': Y.dugme(cx,cy,.009,['OFF','1','2']);
                else: Y.salter(cx,cy); Y.yazi(cx,y+mh*.15,r.choice(DUR),.006,isik=(200,180,140)); Y.yazi(cx,y+mh*.9,'OFF',.006,isik=(160,150,120))
            if r.random()<.15: Y.korumali(x+mw*.9,y+mh*.55)
    for x0,y0 in [(.012,.012),(w-.012,.012),(.012,h-.012),(w-.012,h-.012)]: Y.vida(x0,y0)
    return Y

def fcu_yuz(w,h,ad,konum):   # otopilot paneli yazıları; konum: pencere x listesi (metre, panel soluna göre)
    Y=Yuz(w,h,'#2b3238',ad)
    for i,(x,lab) in enumerate(zip(konum,['SPD','HDG','ALT','V/S'])):
        Y.yazi(x,.012,lab,.0075); Y.yazi(x-.034,.052,'PUSH',.0045,isik=None);
        Y.tus(x-.05,.055,.018,.009,['LOC','APPR','EXPED','ALT'][i])
    for k,t in enumerate(['AP 1','AP 2','A/THR']): Y.tus(w*.82+k*.026-.02,.018,.022,.011,t)
    Y.yazi(w*.85,.044,'AUTO FLT',.0065)
    return Y

def efis(w,h,ad):
    Y=Yuz(w,h,'#2b3238',ad)
    for k,t in enumerate(['CSTR','WPT','VOR','NDB','ARPT']): Y.tus(.01+k*(w-.02)/5,.008,(w-.02)/5-.004,.012,t)
    Y.dugme(w*.28,h*.68,.011,['LS','VOR','NAV','ARC','PLAN']); Y.dugme(w*.72,h*.68,.011,['10','20','40','80','160'])
    return Y

def cdu(w,h,ad,satir):
    Y=Yuz(w,h,'#2c3034',ad); sw=w*.82; sh=h*.36; Y.ekran(w*.09,.012,sw,sh,satir)
    for i in range(6): Y.tus(.004,.02+i*sh/6.4,w*.07,sh/8,'-'); Y.tus(w-.004-w*.07,.02+i*sh/6.4,w*.07,sh/8,'-')
    fn=['DIR','PROG','PERF','INIT','DATA','FPLN','RAD','FUEL','SEC','MENU','PREV','NEXT']
    y0=.02+sh+.006; kw=(w-.02)/6
    for i,t in enumerate(fn): Y.tus(.01+(i%6)*kw,y0+(i//6)*.013,kw-.003,.011,t)
    harf='ABCDEFGHIJKLMNOPQRSTUVWXYZ'; y1=y0+.03; kw2=(w*.6)/5
    for i,c in enumerate(harf): Y.tus(w*.38+(i%5)*kw2,y1+(i//5)*.0125,kw2-.003,.011,c,acik=True)
    for i,c in enumerate('123456789.0-'): Y.tus(.01+(i%3)*.0125,y1+(i//3)*.0125,.011,.011,c,acik=True)
    return Y

def radyo(w,h,ad,ust='VHF 1'):
    Y=Yuz(w,h,'#262b2f',ad); Y.pencere(.01,.012,w*.36,h*.34,'118.70'); Y.pencere(w-.01-w*.36,.012,w*.36,h*.34,'121.50',(230,230,230))
    Y.tus(w/2-.009,.016,.018,.012,'<>');
    for k,t in enumerate([ust,'VHF 2','HF 1','HF 2','AM','NAV']): Y.tus(.01+k*(w-.02)/6,h*.62,(w-.02)/6-.003,.011,t)
    Y.dugme(w-.02,h*.85,.008); Y.yazi(.03,h*.9,'RMP',.006); return Y

def kumanda(w,h,ad,motor):   # gaz kolu çevresi yazıları
    Y=Yuz(w,h,'#2a2f33',ad)
    for t,yy in [('TOGA',.02),('FLX',.05),('CL',.09),('IDLE',.2)]: Y.yazi(.02,yy,t,.007); Y.yazi(w-.02,yy,t,.007)
    Y.yazi(w/2,h-.012,'THRUST',.0075); return Y

def motor_ana(w,h,ad,n):
    Y=Yuz(w,h,'#2a2f33',ad); Y.modul(.008,.012,w-.016,h-.02,'ENG')
    for i in range(n):
        x=.02+(i+.5)*(w-.04)/n; Y.korumali(x,h*.5); Y.yazi(x,h*.85,str(i+1),.007)
    Y.yazi(w*.5,h*.25,'MASTER',.0065); return Y

def flap_plaka(w,h,ad):
    Y=Yuz(w,h,'#2a2f33',ad);
    for k,t in enumerate(['0','1','2','3','FULL']): Y.yazi(w*.75,.012+k*(h-.02)/4,t,.0075)
    Y.yazi(w*.3,.01,'FLAPS',.007); return Y

def panel_serit(w,h,ad,renk,ogeler):   # ana panelde ekran altı/yanı küçük şeritler
    Y=Yuz(w,h,renk,ad)
    for o in ogeler:
        t=o[0]
        if t=='dugme': Y.dugme(o[1],o[2],o[3],o[4] if len(o)>4 else None)
        elif t=='yazi': Y.yazi(o[1],o[2],o[3],o[4] if len(o)>4 else .007)
        elif t=='buton': Y.buton(o[1],o[2],ust=o[3],alt=o[4])
        elif t=='tus': Y.tus(o[1],o[2],o[3],o[4],o[5])
        elif t=='modul': Y.modul(o[1],o[2],o[3],o[4],o[5])
        elif t=='salter': Y.salter(o[1],o[2])
        elif t=='kor': Y.korumali(o[1],o[2])
        elif t=='vida': Y.vida(o[1],o[2])
    return Y

def sigorta(w,h,ad,renk='#2a2f33',satir=4,sutun=10,baslik='CIRCUIT BREAKERS'):
    Y=Yuz(w,h,renk,ad); Y.modul(.008,.014,w-.016,h-.022,baslik); r=Y.r
    sx=(w-.04)/sutun; sy=(h-.05)/max(1,satir); rr=min(.0072,sx*.26,sy*.22)
    for j in range(satir):
        Y.dc.rectangle([Y.P(.014,.03+j*sy+rr*2.1),Y.P(w-.014,.03+j*sy+rr*2.1+.0012)],fill=hx(renk,1.25))
        if sy>.04 and sx>.03:
            for g in range(0,sutun,4): Y.yazi(.02+(g+min(4,sutun-g)/2)*sx,.03+j*sy+rr*2.1+.009,r.choice(['FUEL','HYD','ELEC','AIR','ANTI-ICE','LIGHTS','NAV','FLT CTL','APU','COMM']),.0058,isik=(170,150,110))
        for i in range(sutun):
            x=.02+(i+.5)*sx; y=.03+j*sy
            Y.dc.ellipse([Y.P(x-rr*1.5,y-rr*1.5),Y.P(x+rr*1.5,y+rr*1.5)],fill=(16,17,18)); Y.dc.ellipse([Y.P(x-rr,y-rr),Y.P(x+rr,y+rr)],fill=(30,32,34),outline=(210,212,214),width=max(1,int(.0009*Y.k)))
            if r.random()<.06: Y.dc.ellipse([Y.P(x-rr*.6,y-rr*.6),Y.P(x+rr*.6,y+rr*.6)],fill=(220,220,220))
            Y.yazi(x,y+.0095,r.choice(['5','10','3','7½','15','20']),.0048,isik=(170,150,110))
    return Y

def pusula(w,h,ad):
    Y=Yuz(w,h,'#111315',ad); Y.dc.rectangle([Y.P(.006,.006),Y.P(w-.006,h-.006)],fill=(232,226,206))
    for k,t in enumerate(['33','N','3','6']): Y.yazi(.015+k*(w-.03)/3,h*.5,t,.012,renk=(20,20,20),isik=(120,110,90))
    Y.dc.line([Y.P(w/2,.004),Y.P(w/2,h-.004)],fill=(210,40,30),width=3); return Y

def atlas_yap(yuzler, boyut=2048):
    """raf yöntemiyle yerleştir; uv dikdörtgenlerini döndür"""
    sira=sorted(range(len(yuzler)),key=lambda i:-yuzler[i].h); x=y=0; rh=0; yer={}; olc=1.
    while True:
        x=y=rh=0; yer={}; ok=True
        for i in sira:
            Y=yuzler[i]; w=int(Y.w*olc)+4; h=int(Y.h*olc)+4
            if x+w>boyut: x=0; y+=rh; rh=0
            if y+h>boyut: ok=False; break
            yer[i]=(x,y,w-4,h-4); x+=w; rh=max(rh,h)
        if ok: break
        olc*=.92
    C=Image.new('RGB',(boyut,boyut),(40,44,48)); E=Image.new('RGB',(boyut,boyut),(0,0,0)); uv={}
    for i,(x,y,w,h) in yer.items():
        Y=yuzler[i]; C.paste(Y.c.resize((w,h),Image.LANCZOS),(x,y)); E.paste(Y.e.filter(ImageFilter.GaussianBlur(.6)).resize((w,h),Image.LANCZOS),(x,y))
        uv[i]=(x/boyut,y/boyut,(x+w)/boyut,(y+h)/boyut)
    return C,E,uv,olc
