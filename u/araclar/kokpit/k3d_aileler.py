from k3d_cekirdek import *

def koyu(h,k):
    c=[int(h[i:i+2],16) for i in (1,3,5)]; c=[max(0,min(255,round(v*k if k<1 else v+(255-v)*(k-1)))) for v in c]; return '#%02x%02x%02x'%tuple(c)

# ---------------- yolcu jeti, turboprop, iş jeti, süpersonik ----------------
import k3d_doku as KD
def koltuk(X, post='#c9c4bb', govde='#2d3238', taban=None, g=.48):
    k=g/.48
    if taban is not None and taban<-.82: kutu([X,(-.79+taban)/2,-.16],[1,0,0],[0,1,0],.32*k,-.79-taban,.34,koyu(govde,.85),bevel=.015)   # koltuk ayağı
    META.setdefault('engel',[]).append([X,-.16,-.39,.25*k,.46,.12])
    kutu([X,-.6,-.12],[1,0,0],[0,1,0],g,.1,.46,post,bevel=.05,seg=4,desen='post')
    kutu([X,-.2,-.38],[1,0,0],list(nv([0,1,-.15])),g,.7,.12,post,bevel=.055,seg=4,desen='post')
    kutu([X,.22,-.44],[1,0,0],[0,1,0],.27*k,.15,.12,post,bevel=.05,seg=4,desen='post')
    kutu([X,-.72,-.16],[1,0,0],[0,1,0],.44*k,.14,.42,govde,bevel=.02)
    for s in (-1,1): kutu([X+s*.27*k,-.47,-.15],[1,0,0],[0,1,0],.05,.05,.32,govde,bevel=.02); boru([X+s*.27*k,-.5,-.03],[X+s*.27*k,-.68,-.05],.012,govde)

def yolcu(t):
    cl=t['cl']; W=t['W']; xo=cl-W; xr=cl+W; ys=-.12; zs=t['on']; zm=zs-.2; an=t['aile']=='analog'; is_=t['aile']=='is'; yk=t.get('yankol')
    yt=.22 if an else .32; zt=zs-.3; R=t['renk']; ek=t.get('eky',.2 if is_ else .18); tl=.12; mot=t['motor']; g=.014
    pt=ys-.09; b=rx(tl); n=list(Vector((1,0,0)).cross(Vector(b)))
    def pp(x,s0,dz=0): return add([x,pt-math.cos(tl)*s0,zm-math.sin(tl)*s0],n,dz)
    SIYAH='#16191c'; GRI=koyu(R,.85); DUVAR=t.get('deri',koyu(R,1.25)); TAVAN=koyu(R,1.35); DESEN[0]='boya'
    # glareshield: kumaş kaplı
    dortgen([[xo+.02,ys,zs+.03],[xr-.02,ys,zs+.03],[xr-.02,ys-.02,zm+.01],[xo+.02,ys-.02,zm+.01]],.03,SIYAH,bevel=.01,rough=.95,desen='kumas')
    boru([xo+.03,ys-.03,zm+.012],[xr-.03,ys-.03,zm+.012],.022,SIYAH,rough=.95,desen='kumas')
    kutu([cl,ys-.075,zm-.005],[1,0,0],[0,1,0],xr-xo-.06,.06,.035,'#1b1f23',bevel=.008)
    mx=max(xo+.15,-.3); mw=min(xr-.15,2*cl+.3)-mx; mc=mx+mw/2
    if not an:
        kutu([mc,ys-.07,zm-.035],[1,0,0],[0,1,0],mw,.068,.045,'#2b3238',bevel=.006)
        fx=[mw*f for f in (.14,.32,.5,.68)]
        dekal(KD.fcu_yuz(mw,.068,'fcu',fx),[mx,ys-.036,zm-.0575],[1,0,0],[0,-1,0],mw,.068)
        for i,f in enumerate([.14,.32,.5,.68]):
            x=mx+mw*f; silindir([x,ys-.083,zm-.068],[0,0,-1],.012,.022,'#1a1d21',n=20,bevel=.002,rough=.5)
            silindir([x,ys-.083,zm-.081],[0,0,-1],.008,.006,'#2d3237',n=16,bevel=.0015)
            ins(f'mcp{i}',[x-.024,ys-.044,zm-.0605],[1,0,0],[0,-1,0],.048,.018,160,4)
        ins('mcpAP',[mx+mw*.88-.022,ys-.047,zm-.0605],[1,0,0],[0,-1,0],.044,.024,120,4)
    for x0 in ([-.36,2*cl+.36] if mx-.2>xo else []):
        kutu([x0,ys-.07,zm-.03],[1,0,0],[0,1,0],.14,.066,.04,'#2b3238',bevel=.006)
        dekal(KD.efis(.14,.066,'efis%.2f'%x0),[x0-.07,ys-.037,zm-.05],[1,0,0],[0,-1,0],.14,.066)
        isik_tus([x0-.03,ys-.05,zm-.053],[1,0,0],[0,1,0],.03,.014,'#b8261c'); isik_tus([x0+.03,ys-.05,zm-.053],[1,0,0],[0,1,0],.03,.014,'#d98b12')
    # ana panel ve ekranlar
    x0p=xo+.05; pw=xr-xo-.1; panel=yuzey(pp(x0p,0,-.002),[1,0,0],b,pw,.5,.035,R,bevel=.008)
    s1=.018; ekr=[]
    if an:
        sz=.082
        for i in range(6):
            cx=-.11+(i%3)*.1; s0=s1+(i//3)*.1
            for X in (cx,2*cl-cx): ekr.append(('yuv',X,s0,sz,sz,['gASI','gAI','gALT','gVSI','gHI','gTC'][i],12 if i<3 else 7))
        for i in range(mot):
            for j in range(2): ekr.append(('yuv',cl-.16+i*.105+.04,s1+j*.1,.08,.08,'gN1:%d'%i if j==0 else 'gRPM',5))
    elif is_:
        for cx,f,hz in [(-.13,'gPFD',18),(cl-.125,'gMFD',8),(cl+.125,'gMotor',6),(2*cl+.13,'gPFD',8)]: ekr.append(('ekr',cx,s1,.24,.18,f,hz))
    else:
        w=ek
        for cx,f,hz in [(-w/2-g/2,'gPFD',18),(w/2+g/2,'gND',8),(cl,'gMotor',6),(2*cl-w/2-g/2,'gND',5),(2*cl+w/2+g/2,'gPFD',8)]: ekr.append(('ekr',cx,s1,w,w,f,hz))
        if t.get('alt'): ekr.append(('ekr',cl,s1+w+.03,w,w*.85,'gBilgi',2))
        if w+g+.11<cl-w/2: ekr.append(('kare',w+g+.065,s1+.045,.07,.07,'gAI',10))
    for tip,cx,s0,w,h,f,hz in ekr:
        mrk=pp(cx,s0+h/2,0); yv=tip=='yuv'
        delik(panel,mrk,[1,0,0],b,w+.004,h+.004,.09,yuvarlak=yv)
        if yv: silindir(pp(cx,s0+h/2,.006),list(Vector((1,0,0)).cross(Vector(b))),w/2+.007,.014,'#1b1e22',n=28,bevel=.003,r2=w/2+.004)
        else:
            fw=.016 if tip=='ekr' else .01
            for (ox,oy,ww,hh) in [(0,-h/2-fw/2,w+2*fw,fw),(0,h/2+fw/2,w+2*fw,fw),(-w/2-fw/2,0,fw,h),(w/2+fw/2,0,fw,h)]:
                kutu(pp(cx+ox,s0+h/2+oy,.004),[1,0,0],b,ww,hh,.014,'#1b1f23',bevel=.004)
            if tip=='ekr': dugmeler(pp(cx,s0+h+fw*.5,.012),[1,0,0],b,5,w/5.5,.0045,'#30363b',boy=.006)
        ins(f,pp(cx-w/2,s0,.006 if yv else .002),[1,0,0],b,w,h,170 if yv else 300,hz,'50%' if yv else None)
    # panel yüzü şeritleri: düğme, şalter ve yazılar
    def serit(xa,xb,sa,sb,ogeler,ad):
        w=xb-xa; h=sb-sa
        if w<.04 or h<.03: return
        dekal(KD.panel_serit(w,h,ad,R,ogeler(w,h)),pp(xa,sa,.0),[1,0,0],b,w,h)
    if not an:
        L=-ek-g/2-.03; Rr=2*cl+ek+g/2+.03
        serit(x0p+.02,L,.13,.48,lambda w,h:[('modul',.01,.012,w-.02,.17,'LIGHTING'),('dugme',w*.25,.08,.012,['OFF','DIM','BRT']),('dugme',w*.7,.08,.012,['OFF','BRT']),('modul',.01,.21,w-.02,.12,'DISPLAY'),('buton',w*.3,.27,'','PFD'),('buton',w*.7,.27,'','ND'),('vida',.01,.006),('vida',w-.01,.006)],'solserit')
        serit(Rr,xr-.07,.13,.48,lambda w,h:[('modul',.01,.012,w-.02,.17,'LIGHTING'),('dugme',w*.3,.08,.012,['OFF','DIM','BRT']),('dugme',w*.72,.08,.012,['OFF','BRT']),('modul',.01,.21,w-.02,.12,'DISPLAY'),('buton',w*.3,.27,'','PFD'),('buton',w*.7,.27,'','ND'),('vida',w-.01,.006)],'sagserit')
        alt0=s1+ek+.034
        if t.get('alt'):
            serit(-ek-g/2,cl-ek/2-.03,alt0,.47,lambda w,h:[('dugme',w*.2,.03,.01,['OFF','ON']),('buton',w*.5,.03,'','TERR'),('buton',w*.75,.03,'','WX'),('modul',.01,.07,w-.02,.08,'CHRONO'),('tus',.02,.09,.03,.012,'SET'),('tus',.06,.09,.03,.012,'RST')],'alts1')
            serit(cl+ek/2+.03,2*cl+ek+g/2,alt0,.47,lambda w,h:[('dugme',w*.8,.03,.01,['OFF','ON']),('buton',w*.5,.03,'','TERR'),('buton',w*.25,.03,'','WX'),('modul',.01,.07,w-.02,.08,'CHRONO'),('tus',.02,.09,.03,.012,'SET')],'alts2')
        else:
            serit(-ek-g/2,2*cl+ek+g/2,alt0,.47,lambda w,h:[('dugme',.04,.03,.01,['OFF','ON']),('buton',.1,.03,'','TERR'),('buton',.14,.03,'','WX'),('modul',w/2-.12,.012,.24,.1,'AUTO BRK'),('buton',w/2-.07,.055,'','LO'),('buton',w/2,.055,'','MED'),('buton',w/2+.07,.055,'','MAX'),('buton',w-.14,.03,'','WX'),('buton',w-.1,.03,'','TERR'),('dugme',w-.04,.03,.01,['OFF','ON'])],'alts')
        if w+g+.11<cl-ek/2 and t.get('alt'):
            serit(ek+g/2+.02,cl-ek/2-.02,.12,s1+ek,lambda w,h:[('modul',.006,.012,w-.012,.06,'AUTO BRK'),('buton',w*.2,.045,'','LO'),('buton',w*.5,.045,'','MED'),('buton',w*.8,.045,'','MAX'),('buton',w*.3,.1,'','BRK FAN'),('salter',w*.75,.1)],'orta')
    # saatler (canlı)
    for X in [-.29,2*cl+.29]:
        if X<xo+.1 or X>xr-.1: continue
        silindir(pp(X,.07,.008),n,.036,.02,'#1b1e22',n=28,bevel=.004); ins('gSaat',pp(X-.03,.04,.019),[1,0,0],b,.06,.06,140,1,'50%')
    # teker kolu
    gx=cl+(.27 if is_ else ek/2+.075) if not an else cl+.28; s0=s1+.02
    kutu(pp(gx,s0+.075,.012),[1,0,0],b,.075,.16,.02,'#1b1f23',bevel=.005)
    dekal(KD.panel_serit(.075,.16,'teker','#1b1f23',[('yazi',.0375,.012,'LDG GEAR',.0065),('yazi',.012,.05,'UP',.006),('yazi',.012,.13,'DN',.006)]),pp(gx-.0375,s0-.005,.022),[1,0,0],b,.075,.16)
    kutu(pp(gx,s0+.075,.024),[1,0,0],b,.012,.12,.004,'#050607',bevel=0)
    piv=pp(gx,s0+.075,.03); META.setdefault('dugum',{})['teker']={'piv':piv,'tip':'tekerKol'}
    boru(piv,add(piv,[0,-1,0],.05),.004,'#c4c9cd',node='teker',rough=.3,metal=.9)
    silindir(add(piv,[0,-1,0],.062),[1,0,0],.019,.018,'#e8ebee',n=20,bevel=.004,node='teker',rough=.4)
    for i in range(3): ins('tkIsik',pp(gx+.05-.011,s0+.02+i*.035-.011,.026),[1,0,0],b,.022,.022,40,0,'5px','kis')
    META['tekerTus']=dict(o=pp(gx-.035,s0,.03),a=[1,0,0],b=b,w=.07,h=.15)
    # orta konsol: iki FMS, gaz kolları, flap, radyolar
    ky=-.6; kz0=zm-.03; kz1=-.38; pw2=.5
    kutu([cl,(ky-1.05)/2,(kz0+kz1)/2],[1,0,0],[0,1,0],pw2,1.05+ky,kz0-kz1,GRI,bevel=.012)
    th=math.radians(28); bf=[0,-math.sin(th),-math.cos(th)]
    for sx in (-1,1):
        X=cl+sx*.165; cz=kz0-.13; kutu([X,ky+.06,cz],[1,0,0],list(nv([0,math.cos(th),-math.sin(th)])),.16,.21,.1,'#23272b',bevel=.008)
        o0=add([X-.075,ky+.06,cz],[0,math.cos(th),-math.sin(th)],-.0); o0=add(add([X-.075,ky+.06,cz],[0,-math.sin(th)*-1,math.cos(th)],.1),[0,math.cos(th),-math.sin(th)],.05+.002)
        dekal(KD.cdu(.15,.2,'cdu%d'%sx,[('PERF INIT',(230,235,240)),('CRZ FL   350',None),('COST IDX  45',None),('ZFW   61.4',(80,220,255)),('TRIP  3.2',None),('<INDEX   NEXT>',(230,235,240))]),o0,[1,0,0],bf,.15,.2)
    kutu([cl,ky+.035,kz0-.18],[1,0,0],[0,1,0],.13,.07,.3,koyu(R,.7),bevel=.01)
    dekal(KD.kumanda(.13,.3,'gaz',mot),[cl-.065,ky+.0705,kz0-.03],[1,0,0],[0,0,-1],.13,.3)
    for i in range(mot):
        x=cl-.022*(mot-1)+i*.044; kutu([x,ky+.072,kz0-.18],[1,0,0],[0,0,1],.01,.22,.004,'#060708',bevel=0)
        piv=[x,ky+.06,kz0-.18]; META['dugum'][f'gaz{i}']={'piv':piv,'tip':'gaz'}
        boru(piv,add(piv,[0,1,0],.13),.005,'#aab1b7',node=f'gaz{i}',rough=.3,metal=.85)
        kutu(add(piv,[0,1,0],.14),[1,0,0],[0,1,0],.036,.026,.024,'#d6dadd',bevel=.006,node=f'gaz{i}',rough=.45)
    for sx,ad in ((-1,'flap'),(1,'spd')):
        X=cl+sx*.165; z=kz0-.34
        kutu([X,ky+.012,z],[1,0,0],[0,0,1],.15,.16,.02,'#2a2f33',bevel=.004)
        if ad=='flap': dekal(KD.flap_plaka(.15,.16,'flap'),[X-.075,ky+.0225,z+.08],[1,0,0],[0,0,-1],.15,.16)
        else: dekal(KD.panel_serit(.15,.16,'spd','#2a2f33',[('yazi',.05,.012,'SPEED BRAKE',.0065),('yazi',.12,.04,'RET',.006),('yazi',.12,.13,'FULL',.006),('kor',.03,.1)]),[X-.075,ky+.0225,z+.08],[1,0,0],[0,0,-1],.15,.16)
        boru([X-.02,ky+.02,z],[X-.02,ky+.11,z+.02],.006,'#9aa1a7'); kutu([X-.02,ky+.12,z+.02],[1,0,0],[0,1,0],.05,.025,.03,'#d9dcdf' if ad=='flap' else '#25292d',bevel=.008)
    dekal(KD.motor_ana(.12,.1,'motor',mot),[cl-.06,ky+.0005,kz0-.33],[1,0,0],[0,0,-1],.12,.1)
    kutu([cl,ky-.0005,kz0-.38],[1,0,0],[0,0,1],.13,.12,.002,'#2a2f33',bevel=0)
    for k,sx in enumerate((-1,1)):
        X=cl+sx*.12; z=kz0-.5
        kutu([X,ky+.004,z-.06],[1,0,0],[0,0,1],.22,.13,.008,'#262b2f',bevel=.003)
        dekal(KD.radyo(.22,.12,'radyo%d'%k,['VHF 1','VHF 2'][k]),[X-.11,ky+.0085,z],[1,0,0],[0,0,-1],.22,.12)
    kutu([cl,ky+.004,kz0-.7],[1,0,0],[0,0,1],.46,.12,.008,'#262b2f',bevel=.003)
    dekal(KD.panel_serit(.46,.12,'xpdr','#262b2f',[('modul',.01,.012,.2,.1,'XPDR'),('tus',.03,.04,.03,.014,'STBY'),('tus',.07,.04,.03,.014,'AUTO'),('tus',.11,.04,.03,.014,'ON'),('modul',.24,.012,.21,.1,'PARK BRK'),('dugme',.3,.06,.012,['OFF','ON']),('salter',.4,.06)]),[cl-.23,ky+.0085,kz0-.64],[1,0,0],[0,0,-1],.46,.12)
    if not yk:
        for sx in (-1,1): silindir([cl+sx*.255,ky-.09,kz0-.42],[1,0,0],.1,.035,'#121416',n=32,bevel=.006); kutu([cl+sx*.275,ky+.0,kz0-.42],[1,0,0],[0,1,0],.006,.02,.01,'#e9e9e9',bevel=.001)
    # tavan paneli: kendi çizimimiz şalter ve ışıklı düğmeler
    a0=[cl-.46,yt+.075,zt-.03]; dv=nv([0,.25,-1]); Lv=.9
    yuzey(a0,[1,0,0],list(dv),.92,Lv,.03,koyu(R,1.05),bevel=.01)
    dekal(KD.tavan(.88,.86,koyu(R,1.05),'tavan'+t['aile']),add(add(a0,[1,0,0],.02),list(dv),.88),[1,0,0],[-x for x in dv],.88,.86,kalk=.002)   # yazının üstü arkaya bakar: yukarı bakan pilot düz okur
    for s2 in (-1,1):
        x0=cl-.46 if s2<0 else cl+.46; x1=xo+.06 if s2<0 else xr-.06
        dortgen([[x0,yt+.075,zt-.03],[x1,yt+.04,zt-.02],[x1,yt+.12,zt-.9],[x0,yt+.3,zt-.9]],.025,TAVAN,bevel=.01)
        kutu([(x0+x1)/2,yt+.13,zt-.45],[1,0,0],list(nv([0,.1,-1])),.12,.3,.02,koyu(TAVAN,.6),bevel=.005)   # hava ızgarası
    # cam çerçeveleri, pusula, güneşlikler
    ust=lambda x:[x,yt,zt]; alt=lambda x:[x,ys+.004,zs-.01]
    direk(alt(xo+.04),ust(xo+.17),.085,.05,'#2c3238'); direk(alt(xr-.04),ust(xr-.17),.085,.05,'#2c3238'); direk(alt(cl),[cl,yt,zt+.05],.05,.045,'#2c3238')
    if an: direk([xo+.12,.04,zs-.16],[xr-.12,.04,zs-.16],.06,.035,'#363d43')
    kutu([cl,yt+.04,zt+.01],[1,0,0],list(nv([0,-.35,1])),xr-xo-.2,.1,.05,'#262c31',bevel=.012)
    pz=zt+.07; kutu([cl,yt-.06,pz],[1,0,0],[0,1,0],.075,.045,.045,'#151719',bevel=.008); dekal(KD.pusula(.065,.035,'pusula'),[cl-.0325,yt-.0425,pz-.0225],[1,0,0],[0,-1,0],.065,.035)
    for x0 in (cl-.35,cl+.35): kutu([x0,yt-.005,zt-.04],[1,0,0],list(nv([0,-.2,1])),.3,.16,.008,'#3a4046',bevel=.004)
    for s2 in (-1,1):
        X=xo-.04 if s2<0 else xr+.04; za=zs-.05; zb=zs-1.05
        direk([X,ys,zs-.5],[X,yt+.04,zs-.5],.08,.05,'#3a4147'); direk([X,ys-.01,zs-.96],[X,ys-.01,zs-.06],.06,.045,'#353c42')
        cx=X-s2*.12; kutu([cx,-.47,zs-.55],[0,0,1],[0,1,0],.6,.08,.2,koyu(DUVAR,.8),bevel=.02)
        dekal(KD.panel_serit(.18,.3,'yan%d'%s2,koyu(DUVAR,.8),[('modul',.008,.012,.164,.13,'AUDIO'),('dugme',.04,.06,.009),('dugme',.09,.06,.009),('dugme',.14,.06,.009),('tus',.02,.1,.03,.012,'INT'),('tus',.06,.1,.03,.012,'CAB'),('modul',.008,.17,.164,.11,'OXY'),('salter',.05,.22),('buton',.12,.22,'','TEST')]),[cx-.09,-.4295,zs-.3],[1,0,0],[0,0,-1],.18,.3)
        silindir([cx,-.42,zs-.68],[0,1,0],.04,.025,'#1a1d20',n=20,bevel=.006)   # yön tekerleği
        kutu([cx-s2*-.0,-.52,zs-.85],[0,0,1],[0,1,0],.25,.02,.16,'#24282c',bevel=.006)   # katlanır masa
    for x0,sg in [(xo+.5,1),(xr-.5,-1)]: kutu([x0-sg*.15,ys+.03,zs+.078],list(nv([-sg*.985,.06,.16])),[0,0,1],.32,.014,.01,'#1c1f22',bevel=.003)
    # kapalı kabuk: dışarısı yalnız camlardan görünür
    YF=-1.06; YT=yt+.33; ZB=-1.45; X0=xo-.03; X1=xr+.03; ya,za,yu,zu=ys-.01,zs+.04,yt+.04,zt+.02
    zl=lambda y: za+(zu-za)*(y-ya)/(yu-ya); y1=ys+.035; y2=yt-.035
    yan=[[(y1,zl(y1)-.075),(y2,zl(y2)-.075),(y2,zs-.46),(y1,zs-.46)],[(y1,zs-.54),(yt-.06,zs-.54),(yt-.11,zs-.93),(y1,zs-.93)]]
    kabuk(X0,X1,YF,YT,ZB,(ya,za,yu,zu),[(xo+.09,cl-.035,xo+.22,cl-.035,.03,.93),(cl+.035,xr-.09,cl+.035,xr-.22,.03,.93)],yan,DUVAR,TAVAN,'#2b2f33')
    for s2,X in ((-1,X0),(1,X1)):          # arka yan duvarlarda sigorta panelleri, oksijen maskesi kutusu
        kutu([X-s2*.012,.04,-1.0],[0,0,1],[0,1,0],.8,.5,.024,'#353b40',bevel=.006)
        if s2<0: dekal(KD.sigorta(.76,.46,'sgL','#353b40',6,14),[X+.026,.27,-1.38],[0,0,1],[0,-1,0],.76,.46)
        else: dekal(KD.sigorta(.76,.46,'sgR','#353b40',6,14,'CIRCUIT BREAKERS  ESS'),[X-.026,.27,-.62],[0,0,-1],[0,-1,0],.76,.46)
        kutu([X-s2*.05,-.34,-.75],[0,0,1],[0,1,0],.22,.12,.09,'#3b4046',bevel=.012); kutu([X-s2*.096,-.34,-.75],[0,0,1],[0,1,0],.06,.03,.004,'#c8b23a',bevel=0)
        kutu([X-s2*.03,-.62,-.55],[0,0,1],[0,1,0],.9,.12,.05,koyu(DUVAR,.75),bevel=.012)   # kol dayama rafı
    silindir([cl,YT-.012,-.75],[0,-1,0],.07,.012,'#d9dcdc',n=24,bevel=.004); silindir([cl,YT-.012,-1.25],[0,-1,0],.05,.012,'#d9dcdc',n=24,bevel=.004)
    kutu([cl,YT-.02,-1.0],[1,0,0],[0,0,1],.5,.12,.03,koyu(TAVAN,.8),bevel=.008)   # tavan ızgarası
    # kumanda: yan çubuk ya da lövye
    META.setdefault('dugum',{})
    if yk:
        for sx,hk in ((-1,True),(1,False)):
            X=(xo-.04+.12) if sx<0 else (xr+.04-.12); piv=[X,-.43,zs-.5]
            kutu([X,-.425,zs-.5],[1,0,0],[0,1,0],.06,.01,.08,'#111315',bevel=.004)
            nd='lovye' if hk else None
            if hk: META['dugum']['lovye']={'piv':piv,'tip':'kol'}
            boru(piv,add(piv,[0,1,-.25],.07),.01,'#2a2e33',node=nd)
            kutu(add(piv,[0,1,-.3],.11),[1,0,0],list(nv([0,1,-.3])),.035,.09,.045,'#15181b',bevel=.014,node=nd)
            kutu(add(piv,[0,1,-.2],.15),[1,0,0],[0,1,0],.02,.012,.02,'#b0261c',bevel=.004,node=nd)
            koltuk(0 if hk else 2*cl,taban=-1.06)
    else:
        for X,hk in ((0,True),(2*cl,False)):
            nd='lovye' if hk else None; nk='kolon' if hk else None
            piv=[X,-.43,.355]
            if hk: META['dugum']['lovye']={'piv':piv,'tip':'lovye'}; META['dugum']['kolon']={'piv':piv,'tip':'kolon'}
            boru(add(piv,[0,-1,.12],.02),[X,-.98,.46],.026,'#30353a',node=nk)
            silindir(add(piv,[0,0,-1],.0),[0,0,1],.036,.05,'#23272b',n=24,bevel=.008,node=nd)
            kutu(add(piv,[0,1,0],.012),[1,0,0],[0,1,0],.25,.034,.03,'#2a2e33',bevel=.012,node=nd)
            for s2 in (-1,1):
                boru(add(piv,[s2,.15,0],.13),add(piv,[s2,1.3,0],.13*.95),.018,'#1f2327',node=nd)
                kutu(add(piv,[s2,.0,0],.135),[1,0,0],[0,1,0],.03,.1,.034,'#1b1e21',bevel=.012,node=nd)
            kutu(add(piv,[0,1,-.9],.05),[1,0,0],[0,1,0],.07,.028,.006,'#d0d4d8',bevel=.002,node=nd)
            koltuk(X,taban=-1.06)
    META['bp']=-.3; META['genis']=[cl,.22,-1.05]
# ---------------- savaş uçağı ----------------
def firlatma(X):
    """fırlatma koltuğu: kendi tasarımımız"""
    G1='#2f342e'; G2='#1e2122'; SR='#d4a017'
    kutu([X,-.63,-.1],[1,0,0],[0,0,1],.44,.42,.1,G2,bevel=.03,seg=3,desen='kumas')
    kutu([X,-.27,-.4],[1,0,0],list(nv([0,1,-.22])),.42,.72,.1,G2,bevel=.03,seg=3,desen='kumas')
    kutu([X,-.3,-.47],[1,0,0],list(nv([0,1,-.22])),.5,.85,.06,G1,bevel=.012)
    kutu([X,.17,-.53],[1,0,0],[0,1,0],.34,.3,.18,G1,bevel=.03,seg=3)
    kutu([X,.17,-.437],[1,0,0],[0,1,0],.28,.22,.006,'#3c4239',bevel=.01)
    for k in range(5): kutu([X-.12+k*.06,.29,-.436],[1,0,0],[0,1,0],.03,.02,.004,SR if k%2==0 else '#111',bevel=0)
    for s in (-1,1):
        boru([X+s*.24,-.66,-.25],[X+s*.24,.02,-.52],.022,G1)
        kutu([X+s*.22,-.55,.05],[0,0,1],[0,1,0],.3,.06,.04,G1,bevel=.01)
        kutu([X+s*.19,-.2,-.33],[1,0,0],list(nv([0,1,-.22])),.07,.5,.01,'#4a5232',bevel=.004,desen='kumas')   # omuz kemeri
    for k in range(3): boru([X-.04+k*.04,-.58,.1],[X-.04+(k+1)*.04,-.58,.1],.009,SR if k!=1 else '#111')
    boru([X-.04,-.58,.1],[X-.04,-.64,.05],.009,SR); boru([X+.08,-.58,.1],[X+.08,-.64,.05],.009,SR)

def savas(t):
    R=t['renk']; SIYAH='#141719'; DESEN[0]='boya'
    dortgen([[-.38,-.13,.67],[.38,-.13,.67],[.3,-.17,.55],[-.3,-.17,.55]],.03,SIYAH,bevel=.01,rough=.95,desen='kumas')
    panel=yuzey([-.34,-.17,.55],[1,0,0],rx(.15),.68,.34,.03,R,bevel=.008); b=rx(.15); n=list(Vector((1,0,0)).cross(Vector(b)))
    def pp(x,s0,dz=0): return add([x,-.17-math.cos(.15)*s0,.55-math.sin(.15)*s0],n,dz)
    for cx,s0,w,f,hz in [(-.19,.04,.135,'gND',6),(.19,.04,.135,'gMotor',5),(0,.1,.11,'gPFD',10)]:
        delik(panel,pp(cx,s0+w/2),[1,0,0],b,w+.004,w+.004,.09)
        for (ox,oy,ww,hh) in [(0,-w/2-.008,w+.032,.016),(0,w/2+.008,w+.032,.016),(-w/2-.008,0,.016,w),(w/2+.008,0,.016,w)]: kutu(pp(cx+ox,s0+w/2+oy,.004),[1,0,0],b,ww,hh,.016,'#1b1f23',bevel=.004)
        for k in range(4):
            for sd in (-1,1): kutu(pp(cx+sd*(w/2+.008),s0+.02+k*w/4,.014),[1,0,0],b,.01,.012,.006,'#3a4148',bevel=.002)
        ins(f,pp(cx-w/2,s0,.002),[1,0,0],b,w,w,280,hz)
    dekal(KD.panel_serit(.12,.12,'fsol',R,[('modul',.006,.012,.108,.1,'MASTER ARM'),('kor',.035,.06),('buton',.08,.06,'','ARM'),('yazi',.06,.112,'JETT',.006)]),pp(-.33,.19,.0),[1,0,0],b,.12,.12)
    dekal(KD.panel_serit(.12,.12,'fsag',R,[('modul',.006,.012,.108,.1,'CAUTION'),('buton',.03,.045,'FUEL',''),('buton',.06,.045,'HYD',''),('buton',.09,.045,'ENG',''),('buton',.03,.075,'GEN',''),('buton',.06,.075,'OXY',''),('buton',.09,.075,'CAB','')]),pp(.21,.19,.0),[1,0,0],b,.12,.12)
    kutu([0,-.19,.53],[1,0,0],[0,1,0],.13,.07,.05,'#2a3036',bevel=.006)
    for i in range(3):
        for j in range(4): kutu([-.045+j*.03,-.205+i*.015,.502],[1,0,0],[0,1,0],.022,.011,.008,'#454c53',bevel=.002)
    ins('mcpUFC',[-.06,-.165,.504],[1,0,0],[0,-1,0],.12,.022,240,3)
    hz=.6; hy0=-.11; hh=.17
    META['hud']={'der':math.degrees(math.atan((hy0+hh)/hz))-math.degrees(math.atan(hy0/hz))}; META['hud']['mer']=math.degrees(math.atan((hy0+hh)/hz))/META['hud']['der']
    for s in (-1,1): direk([s*.1,hy0-.01,hz+.01],[s*.1,hy0+hh+.01,hz+.01],.014,.02,'#202428',bevel=.004)
    kutu([0,hy0+hh+.012,hz+.01],[1,0,0],[0,0,1],.21,.012,.02,'#202428',bevel=.004); kutu([0,-.115,.6],[1,0,0],[0,1,0],.17,.03,.06,'#1c2024',bevel=.006)
    ins('gHUD',[-.1,hy0+hh,hz-.003],[1,0,0],[0,-1,0],.2,hh,360,24,None,'kseffaf')
    def kemer(z,dz,r=.5,yy=.46,y0=-.16):
        yay=[[-math.cos(math.pi*i/14)*r,y0+math.sin(math.pi*i/14)*yy,z-math.sin(math.pi*i/14)*dz] for i in range(15)]
        for i in range(14): direk(yay[i],yay[i+1],.03,.035,'#3a4046',bevel=.008)
    kemer(.62,.08); kemer(-.86,-.04,.5,.42,-.18)
    # kapalı gövde teknesi: kanopi rayının altı tamamen kapalı
    ic=[0,-.35,0]; Xw=.535; YF=-.75; ZF=.72; ZB=-.88; TK='#2a2f33'
    for s in (-1,1):
        cokgen([[s*Xw,YF,ZF],[s*Xw,-.17,ZF],[s*Xw,-.17,ZB],[s*Xw,YF,ZB]],.03,TK,ic=ic)
        kutu([s*.5,-.2,-.12],[0,0,1],[0,1,0],1.62,.08,.07,'#2a3035',bevel=.02)
        kutu([s*.38,-.33,.05],[0,0,1],list(nv([-s*.15,1,0])),.75,.14,.13,R,bevel=.015)
        dekal(KD.panel_serit(.12,.6,'fyan%d'%s,koyu(R,.9),[('modul',.006,.012,.108,.17,['FUEL','LIGHTS'][s>0]),('salter',.03,.08),('salter',.06,.08),('salter',.09,.08),('modul',.006,.21,.108,.17,['ENGINE','RADAR'][s>0]),('dugme',.035,.29,.01,['OFF','ON']),('buton',.08,.29,'','TEST'),('modul',.006,.41,.108,.17,['GEAR','AUDIO'][s>0]),('kor',.04,.49),('dugme',.08,.49,.009)]),[s*.38-.06,-.258,.4],[1,0,0],[0,0,-1],.12,.6)
        kutu([s*.43,-.27,-.45],[0,0,1],[0,1,0],.6,.1,.16,koyu(R,.85),bevel=.012)   # arka konsol
        dekal(KD.sigorta(.14,.5,'fcb%d'%s,koyu(R,.85),8,3,'CB'),[s*.43-.07,-.219,-.18],[1,0,0],[0,0,-1],.14,.5)
    cokgen([[-Xw,YF,ZF],[Xw,YF,ZF],[Xw,-.13,ZF],[-Xw,-.13,ZF]],.03,TK,ic=ic)
    cokgen([[-Xw,YF,ZF],[Xw,YF,ZF],[Xw,YF,ZB],[-Xw,YF,ZB]],.03,'#24282c',ic=ic,desen='hali')
    cokgen([[-Xw,YF,ZB],[Xw,YF,ZB],[Xw,-.02,ZB],[-Xw,-.02,ZB]],.03,TK,ic=ic)
    piv=[0,-.48,.3]; META.setdefault('dugum',{})['lovye']={'piv':piv,'tip':'kol'}
    boru(piv,add(piv,[0,1,0],.2),.014,'#2e3338',node='lovye'); kutu(add(piv,[0,1,0],.24),[1,0,0],[0,1,0],.045,.1,.05,'#16191c',bevel=.015,node='lovye')
    kutu(add(piv,[0,1,.2],.29),[1,0,0],[0,1,0],.012,.01,.012,'#b0261c',bevel=.003,node='lovye'); kutu(add(piv,[-.3,1,0],.27),[1,0,0],[0,1,0],.014,.014,.014,'#3a3f44',bevel=.004,node='lovye')
    piv=[-.36,-.33,.2]; META['dugum']['gaz0']={'piv':piv,'tip':'gaz'}; boru(piv,add(piv,[0,1,0],.1),.012,'#30353a',node='gaz0'); kutu(add(piv,[0,1,0],.12),[1,0,0],[0,1,0],.05,.06,.07,'#1a1d20',bevel=.015,node='gaz0')
    for k in range(3): kutu(add(piv,[.2,1,.3*(k-1)],.14),[1,0,0],[0,1,0],.012,.012,.012,['#3a3f44','#b0261c','#3a3f44'][k],bevel=.003,node='gaz0')
    for dx in (-.09,.09): kutu([dx,-.7,.55],[1,0,0],list(nv([0,1,.3])),.08,.16,.025,'#2c3034',bevel=.008)
    firlatma(0)
    META['bp']=-.27; META['genis']=[0,.3,-.22]; META['genisBp']=-.32

# ---------------- hafif uçak ----------------
def pedal(X,y,z,renk='#2c3034'):
    for dx in (-.09,.09): kutu([X+dx,y,z],[1,0,0],list(nv([0,1,.35])),.07,.12,.02,renk,bevel=.008); boru([X+dx,y+.03,z+.03],[X+dx,y+.1,z+.12],.008,'#3a3f44')

def ga(t):
    cl=t['cl']; R=t['renk']; IC=t['ic']; xo=-.55; xr=2*cl+.55; ys=-.12; zs=.72; yt=.26; zt=.42; pz=.6; pt=ys-.04; b=rx(.1); n=list(Vector((1,0,0)).cross(Vector(b)))
    def pp(x,s0,dz=0): return add([x,pt-math.cos(.1)*s0,pz-math.sin(.1)*s0],n,dz)
    DESEN[0]='boya'
    dortgen([[xo+.02,ys,zs],[xr-.02,ys,zs],[xr-.06,ys-.03,pz+.01],[xo+.06,ys-.03,pz+.01]],.03,'#1d1f21',bevel=.012,rough=.95,desen='kumas')
    boru([xo+.07,ys-.04,pz+.01],[xr-.07,ys-.04,pz+.01],.022,'#1d1f21',rough=.95,desen='kumas')
    pw=xr-xo-.08; panel=yuzey(pp(xo+.04,0,-.002),[1,0,0],b,pw,.36,.03,R,bevel=.008)
    s=.078; f=['gASI','gAI','gALT','gTC','gHI','gVSI']
    for i in range(6):
        cx=-.09+(i%3)*.092; s0=.035+(i//3)*.092
        delik(panel,pp(cx,s0+s/2),[1,0,0],b,s+.004,s+.004,.08,True); silindir(pp(cx,s0+s/2,.005),n,s/2+.008,.012,'#191b1d',n=28,bevel=.003,r2=s/2+.005)
        ins(f[i],pp(cx-s/2,s0,.004),[1,0,0],b,s,s,170,16 if i==1 else 10 if i in (0,2) else 6,'50%')
    for i in range(2 if t.get('cift') else 1):
        cx=cl+.155+i*.075; delik(panel,pp(cx,.035+.0325),[1,0,0],b,.069,.069,.08,True); silindir(pp(cx,.0675,.005),n,.04,.012,'#191b1d',n=28,bevel=.003,r2=.037)
        ins('gRPM',pp(cx-.0325,.035,.004),[1,0,0],b,.065,.065,140,5,'50%')
    # küçük motor göstergeleri: yakıt, yağ, amper (kendi çizimimiz, durağan)
    for k,ad in enumerate(['FUEL L','FUEL R','OIL T','OIL P','AMPS']):
        cx=cl+.15+(k%3)*.06; s0=.115+(k//3)*.06
        if cx>xr-.1: continue
        silindir(pp(cx,s0+.022,.004),n,.026,.01,'#191b1d',n=24,bevel=.002)
        dekal(KD.panel_serit(.044,.044,'mg%d'%k,'#0e0f10',[('yazi',.022,.034,ad,.0052),('yazi',.012,.014,'E' if k<2 else 'L',.005),('yazi',.032,.014,'F' if k<2 else 'H',.005)]),pp(cx-.022,s0,.0105),[1,0,0],b,.044,.044)
    delik(panel,pp(cl,.03+.085),[1,0,0],b,.15,.17,.08)
    for k in range(4):
        kutu(pp(cl,.04+k*.043+.018,.0),[1,0,0],b,.15,.04,.04,'#202326',bevel=.004); dugmeler(pp(cl+.055,.04+k*.043+.02,.02),[1,0,0],b,2,.022,.007,'#111',boy=.012)
        ins('radyo',pp(cl-.068,.045+k*.043,.021),[1,0,0],b,.1,.026,200,0)
    dekal(KD.panel_serit(.26,.07,'gasalter',R,[('yazi',.13,.01,'ELECTRIC',.0065)]+[('salter',.02+i*.044,.04) for i in range(6)]+[('yazi',.02+i*.044,.062,t,.0048) for i,t in enumerate(['MSTR','AVN','BCN','LAND','TAXI','NAV'])]),pp(-.27,.24,.0),[1,0,0],b,.26,.07)
    dekal(KD.panel_serit(.12,.1,'magneto',R,[('dugme',.06,.05,.014,['OFF','R','L','BOTH','START']),('yazi',.06,.092,'MAGNETOS',.0058)]),pp(-.45,.2,.0),[1,0,0],b,.12,.1)
    silindir(pp(-.39,.25,.006),n,.016,.02,'#2a2c2e',n=18,bevel=.003); kutu(pp(-.39,.25,.022),[1,0,0],b,.006,.022,.01,'#c9ced3',bevel=.001,rough=.3,metal=.8)
    cbx=cl+.23; cbw=min(.36,xr-.08-cbx)
    if cbw>.15: dekal(KD.sigorta(cbw,.1,'gacb',R,2,int(cbw/.03),'CIRCUIT BREAKERS'),pp(cbx,.25,.0),[1,0,0],b,cbw,.1)
    dekal(KD.panel_serit(.1,.09,'flaps',R,[('yazi',.05,.01,'FLAPS',.006),('yazi',.08,.03,'UP',.005),('yazi',.08,.05,'10',.005),('yazi',.08,.07,'FULL',.005)]),pp(cl+.08,.225,.0),[1,0,0],b,.1,.09)
    kutu(pp(cl+.105,.27,.012),[1,0,0],b,.008,.06,.006,'#050607',bevel=0); kutu(pp(cl+.105,.255,.02),[1,0,0],b,.03,.014,.018,'#e7e9eb',bevel=.004)
    kutu([cl,ys+.05,zs-.08],[1,0,0],[0,1,0],.1,.06,.06,'#18191b',bevel=.012); ins('gKomp',[cl-.04,ys+.075,zs-.111],[1,0,0],[0,-1,0],.08,.05,120,6)
    META.setdefault('dugum',{})
    for X,hk in ((0,True),(2*cl,False)) if t.get('cift') else ((0,True),(2*cl,False)):
        piv=[X,pt-.2,.42]; nd='lovye' if hk else None
        if hk: META['dugum']['lovye']={'piv':piv,'tip':'lovye'}; META['dugum']['kolon']={'piv':piv,'tip':'kolon'}
        boru(piv,[X,pt-.2,pz],.014,'#b9bec3',node='kolon' if hk else None,rough=.3,metal=.9)
        silindir(piv,[0,0,1],.03,.04,'#1e2023',n=20,bevel=.006,node=nd); kutu(add(piv,[0,1,0],.0),[1,0,0],[0,1,0],.22,.03,.025,'#1e2023',bevel=.01,node=nd)
        for s2 in (-1,1): kutu(add(piv,[s2,.25,0],.11),[0,1,0],[1,0,0],.09,.03,.03,'#141618',bevel=.012,node=nd)
        kutu(add(piv,[0,1,-.1],.02),[1,0,0],[0,1,0],.05,.014,.006,'#c9ced3',bevel=.002,node=nd)
        pedal(X,-.82,.46)
    # gaz (siyah, hareketli), karışım (kırmızı), karbüratör ısıtma (gri)
    piv=pp(cl,.31,.02); META['dugum']['gaz0']={'piv':piv,'tip':'itcek'}
    boru(piv,add(piv,n,.05),.004,'#c2c7cb',node='gaz0',metal=.9,rough=.3); silindir(add(piv,n,.058),n,.013,.016,'#111214',n=18,bevel=.004,node='gaz0')
    for dx,rk in ((.055,'#9b1d16'),(-.055,'#8d9296')):
        q=pp(cl+dx,.31,.02); boru(q,add(q,n,.035),.004,'#c2c7cb',metal=.9,rough=.3); silindir(add(q,n,.043),n,.012,.016,rk,n=18,bevel=.004)
    dekal(KD.panel_serit(.2,.03,'gazyazi',R,[('yazi',.045,.015,'CARB HT',.0055),('yazi',.1,.015,'THROTTLE',.0055),('yazi',.155,.015,'MIXTURE',.0055)]),pp(cl-.1,.33,.0),[1,0,0],b,.2,.03)
    direk([xo+.03,ys,zs-.02],[xo+.14,yt,zt],.06,.05,'#3a3f43'); direk([xr-.03,ys,zs-.02],[xr-.14,yt,zt],.06,.05,'#3a3f43')
    if t.get('cift'): direk([cl,ys,zs],[cl,yt,zt],.025,.025,'#3a3f43')
    dortgen([[xo+.1,yt+.04,zt],[xr-.1,yt+.04,zt],[xr-.05,yt+.12,zt-.85],[xo+.05,yt+.12,zt-.85]],.03,IC,bevel=.015,desen='kumas')
    # kapalı kabin
    YF=-.9; YT=yt+.15; ZB=-1.25; X0=xo-.05; X1=xr+.05; ya,za,yu,zu=ys-.01,zs+.035,yt+.03,zt+.01
    zl=lambda y: za+(zu-za)*(y-ya)/(yu-ya); y1=ys+.03; y2=yt-.03
    yan=[[(y1,zl(y1)-.07),(y2,zl(y2)-.07),(y2,.075),(y1,.075)],[(y1,.025),(y2,.025),(y2-.04,-.5),(y1+.03,-.56)],[(-.03,-.74),(.19,-.74),(.12,-1.08),(-.03,-1.08)]]
    cam=[(xo+.075,cl-.02,xo+.19,cl-.02,.04,.94),(cl+.02,xr-.075,cl+.02,xr-.19,.04,.94)] if t.get('cift') else [(xo+.075,xr-.075,xo+.19,xr-.19,.04,.94)]
    kabuk(X0,X1,YF,YT,ZB,(ya,za,yu,zu),cam,yan,IC,koyu(IC,.92),'#34383c',kapi=False)
    for s2,X in ((-1,X0),(1,X1)):
        direk([X,ys,.05],[X,yt+.02,.05],.07,.06,'#3a3f43')
        kutu([X-s2*.05,-.4,-.15],[0,0,1],[0,1,0],.55,.06,.08,koyu(IC,.7),bevel=.02,desen='kumas')         # kol dayama
        kutu([X-s2*.03,-.33,.12],[0,0,1],[0,1,0],.12,.03,.04,'#b5babe',bevel=.01,rough=.3,metal=.8)         # kapı kolu
        kutu([X-s2*.012,-.58,-.15],[0,0,1],[0,1,0],.9,.3,.02,koyu(IC,.8),bevel=.01,desen='kumas')            # kapı döşemesi
        silindir([X-s2*.02,yt-.02,.3],[-s2,0,0],.022,.025,'#2c3034',n=18,bevel=.004)                         # hava çıkışı
    kutu([cl,(-.9-.52)/2,.18],[1,0,0],[0,1,0],.16,.38,.5,koyu(R,1.1),bevel=.02)   # orta konsol
    silindir([cl,-.5,.22],[1,0,0],.075,.03,'#1d1f21',n=32,bevel=.006); kutu([cl,-.508,.22],[1,0,0],[0,1,0],.024,.02,.18,'#3a3d40',bevel=0)   # trim tekerleği
    kutu([cl,-.88,-.15],[1,0,0],[0,0,1],.2,.2,.02,'#2a2d30',bevel=.005)
    dekal(KD.panel_serit(.18,.18,'yakit','#2a2d30',[('yazi',.09,.016,'FUEL',.008),('dugme',.09,.1,.028,['L','BOTH','R','OFF'])]),[cl-.09,-.869,-.06],[1,0,0],[0,0,-1],.18,.18)
    kutu([cl,-.86,-.15],[1,0,0],[0,0,1],.03,.11,.02,'#9b1d16',bevel=.008)   # yakıt seçici kolu
    g=min(.48,2*cl-.04); koltuk(0,'#6d6a63','#3a3d41',taban=YF,g=g); koltuk(2*cl,'#6d6a63','#3a3d41',taban=YF,g=g)
    META['bp']=-.27; META['genis']=[cl,.1,-.22]; META['genisBp']=-.3

# ---------------- eğitim uçağı: uçuş okulunun kokpiti; her düğmesi ayrı parçadır (src/okul.js oynatır) ----------------
def egitim(t):
    cl=t['cl']; R=t['renk']; IC=t['ic']; xo=-.55; xr=2*cl+.55; ys=-.12; zs=.72; yt=.26; zt=.42; pz=.6; pt=ys-.04; b=rx(.1); n=list(Vector((1,0,0)).cross(Vector(b)))
    def pp(x,s0,dz=0): return add([x,pt-math.cos(.1)*s0,pz-math.sin(.1)*s0],n,dz)
    D=META.setdefault('dugum',{}); CT=META.setdefault('kon',{})
    def kon(ad,p,r=.014): CT[ad]=[round(float(v),4) for v in p]+[r]
    def dug(ad,piv): D[ad]={'piv':[float(v) for v in piv],'tip':'okul'}
    DESEN[0]='boya'
    dortgen([[xo+.02,ys,zs],[xr-.02,ys,zs],[xr-.06,ys-.03,pz+.01],[xo+.06,ys-.03,pz+.01]],.03,'#1d1f21',bevel=.012,rough=.95,desen='kumas')
    boru([xo+.07,ys-.04,pz+.01],[xr-.07,ys-.04,pz+.01],.022,'#1d1f21',rough=.95,desen='kumas')
    pw=xr-xo-.08; panel=yuzey(pp(xo+.04,0,-.002),[1,0,0],b,pw,.36,.03,R,bevel=.008)
    def saat(f,cx,cy,s,px=190,hz=6,ad=None):
        delik(panel,pp(cx,cy),[1,0,0],b,s+.004,s+.004,.08,True); silindir(pp(cx,cy,.005),n,s/2+.008,.012,'#191b1d',n=32,bevel=.003,r2=s/2+.005)
        for k in range(4):
            a=math.pi/4+k*math.pi/2; q=add(pp(cx+math.cos(a)*(s*.5+.0085),cy+math.sin(a)*(s*.5+.0085),.002),n,0); silindir(q,n,.0032,.004,'#8b9196',n=10,bevel=.0006,rough=.35,metal=.8)
        ins(f,pp(cx-s/2,cy-s/2,.004),[1,0,0],b,s,s,px,hz,'50%'); kon(ad or f,pp(cx,cy,.004),s/2)
    s=.078
    for i,f in enumerate(['oASI','oAI','oALT','oTC','oHI','oVSI']): saat(f,-.09+(i%3)*.092,.035+(i//3)*.092+s/2,s,200,14 if i==1 else 8)
    for i,f in enumerate(['oSAAT','oYAKIT','oYAG','oEGT','oVAK','oVOLT']): saat(f,-.425+(i%3)*.082,.035+(i//3)*.092+.039,.066,170,2 if i else 4)
    saat('oRPM',cl+.135,.074,s,200,6); saat('oVOR',cl+.227,.074,s,200,5)
    # küçük ayar düğmeleri: altimetre basıncı, yön cayrosu, VOR
    for ad,x,y in (('qnh',.055,.079),('hiay',-.037,.171),('obs',cl+.188,.0+.079)):
        q=pp(x+.0,y+.036,.012); silindir(q,n,.0065,.014,'#0f1011',n=16,bevel=.0015); kon(ad,add(q,n,.007),.009)
    # uyarı ışıkları
    kutu(pp(.03,.0145,.002),[1,0,0],b,.21,.019,.008,'#111315',bevel=.002); ins('oIKAZ',pp(-.071,.0065,.0075),[1,0,0],b,.202,.016,420,4); kon('ikaz',pp(.03,.0145,.006),.012)
    # telsiz yığını: COM, NAV, harita, transponder
    delik(panel,pp(cl,.145),[1,0,0],b,.15,.25,.08)
    def kasa(s0,h,f,ad,px=300,hz=3,dug_=True):
        kutu(pp(cl,s0+h/2),[1,0,0],b,.148,h-.002,.04,'#202326',bevel=.003); w=.1 if dug_ else .13
        ins(f,pp(cl-.068 if dug_ else cl-.065,s0+.004,.021),[1,0,0],b,w,h-.008,px,hz); kon(ad,pp(cl-.018 if dug_ else cl,s0+h/2,.021),.016)
        if dug_:
            silindir(pp(cl+.054,s0+h/2,.026),n,.0095,.014,'#101112',n=18,bevel=.002); silindir(pp(cl+.054,s0+h/2,.035),n,.0058,.01,'#17191b',n=16,bevel=.0015)
    kasa(.022,.031,'oCOM','com'); kasa(.053,.031,'oNAV','nvr'); kasa(.084,.126,'gRadar','harita',260,5,False); kasa(.21,.031,'oXPD','xpd'); kasa(.241,.026,'oINT','interkom',300,1)
    # kontak anahtarı
    dekal(KD.panel_serit(.096,.09,'magneto2',R,[('yazi',.02,.062,'OFF',.0066),('yazi',.017,.03,'R',.0074),('yazi',.045,.012,'L',.0074),('yazi',.076,.027,'BOTH',.0066),('yazi',.08,.058,'START',.0066),('yazi',.048,.082,'MAGNETOS',.0066)]),pp(-.505,.236,.0),[1,0,0],b,.096,.09)
    q=pp(-.457,.281); silindir(add(q,n,.004),n,.017,.01,'#8f959a',n=26,bevel=.002,rough=.3,metal=.8); dug('anahtar',add(q,n,.01)); kon('anahtar',add(q,n,.02),.02)
    kutu(add(q,n,.022),[1,0,0],b,.0055,.026,.026,'#c9ced3',bevel=.0015,rough=.3,metal=.85,node='anahtar'); kutu(add(q,n,.012),[1,0,0],b,.0035,.018,.012,'#a8adb2',bevel=.0008,rough=.3,metal=.85,node='anahtar')
    # yakıt zenginleştirici (primer)
    q=pp(-.457,.341); dug('primer',q); silindir(add(q,n,.004),n,.011,.006,'#7c8287',n=18,bevel=.001,rough=.3,metal=.8); boru(q,add(q,n,.018),.0035,'#c2c7cb',node='primer',metal=.9,rough=.3); silindir(add(q,n,.022),n,.0095,.01,'#e9ebec',n=18,bevel=.002,node='primer'); kon('primer',add(q,n,.026),.014)
    # şalterler: kırmızı ana şalter çifti, beyaz devirmeli şalterler
    ad=[('alt','ALT','#a81c16'),('bat','BAT','#a81c16'),('avn','AVN','#e6e8ea'),('bcn','BCN','#e6e8ea'),('land','LAND','#e6e8ea'),('taxi','TAXI','#e6e8ea'),('nav','NAV','#e6e8ea'),('strb','STRB','#e6e8ea'),('pit','PITOT','#e6e8ea')]
    X=[-.385,-.361]+[-.322+i*.032 for i in range(7)]
    dekal(KD.panel_serit(.3,.082,'salter2',R,[('yazi',.035,.01,'MASTER',.0068),('yazi',.166,.01,'LIGHTS / ELECTRICAL',.0068)]+[('yazi',x+.408,.071,e,.0062) for x,(k,e,r) in zip(X,ad)]+[('yazi',x+.408,.02,'ON',.0045) for x in X]),pp(-.408,.244,.0),[1,0,0],b,.3,.082)
    for x,(k,e,rk) in zip(X,ad):
        q=pp(x,.291); kutu(add(q,n,.0015),[1,0,0],b,.0225,.037,.005,'#0c0d0e',bevel=.001); dug(k,q); kon(k,add(q,n,.012),.015)
        kutu(add(add(q,b,-.0078),n,.0085),[1,0,0],b,.0175,.0165,.011,rk,bevel=.0022,node=k); kutu(add(add(q,b,.0078),n,.0065),[1,0,0],b,.0175,.0165,.009,koyu(rk,.86),bevel=.0022,node=k)
    # el freni
    q=pp(cl-.115,.335); dug('park',q); silindir(add(q,n,.003),n,.012,.006,'#2a2d30',n=18,bevel=.001); boru(q,add(q,n,.03),.004,'#c2c7cb',node='park',metal=.9,rough=.3); kutu(add(q,n,.034),[1,0,0],b,.044,.013,.012,'#1a1c1e',bevel=.004,node='park'); kon('park',add(q,n,.038),.02)
    dekal(KD.panel_serit(.075,.014,'parkyazi',R,[('yazi',.0375,.007,'PARK BRAKE',.0062)]),pp(cl-.152,.306,.0),[1,0,0],b,.075,.014)
    # karbüratör ısıtma, gaz, karışım
    for k,dx,rk,r in (('karb',-.055,'#8d9296',.0125),('gaz0',0,'#111214',.0165),('karisim',.055,'#a81c16',.0135)):
        q=pp(cl+dx,.318); D[k]={'piv':[float(v) for v in q],'tip':'okul'}; silindir(add(q,n,.004),n,.011,.008,'#9aa0a5',n=18,bevel=.0015,rough=.3,metal=.8)
        boru(add(q,n,-.05),add(q,n,.022),.0042,'#c2c7cb',node=k,metal=.9,rough=.3); silindir(add(q,n,.03),n,r,.018,rk,n=24,bevel=.0045,node=k); kon({'gaz0':'gaz'}.get(k,k),add(q,n,.04),.018)
    dekal(KD.panel_serit(.2,.026,'gazyazi2',R,[('yazi',.045,.013,'CARB HEAT',.0062),('yazi',.1,.013,'THROTTLE',.0062),('yazi',.155,.013,'MIXTURE',.0062)]),pp(cl-.1,.275,.0),[1,0,0],b,.2,.026)
    # flap kolu: yarıkta kayar
    dekal(KD.panel_serit(.09,.12,'flaps2',R,[('yazi',.04,.009,'WING FLAPS',.0066),('yazi',.07,.029,'UP',.0072),('yazi',.07,.051,'10°',.0072),('yazi',.07,.073,'20°',.0072),('yazi',.07,.095,'30°',.0072)]),pp(cl+.115,.222,.0),[1,0,0],b,.09,.12)
    kutu(pp(cl+.153,.284,.002),[1,0,0],b,.008,.086,.006,'#050607',bevel=0); q=pp(cl+.153,.251); dug('flap',q); kutu(add(q,n,.012),[1,0,0],b,.006,.007,.022,'#b9bec3',bevel=.001,node='flap',rough=.3,metal=.8); kutu(add(q,n,.026),[1,0,0],b,.034,.013,.012,'#e7e9eb',bevel=.004,node='flap'); kon('flap',pp(cl+.153,.284,.026),.03)
    # sigortalar, ısıtma, havalandırma, çalışma saati
    cbx=cl+.245; cbw=xr-.075-cbx
    dekal(KD.sigorta(cbw,.1,'gacb2',R,2,int(cbw/.03),'CIRCUIT BREAKERS'),pp(cbx,.238,.0),[1,0,0],b,cbw,.1); kon('sigorta',pp(cbx+cbw/2,.288,.003),.04)
    dekal(KD.panel_serit(.17,.05,'isitma',R,[('yazi',.04,.042,'CABIN HEAT',.006),('yazi',.12,.042,'CABIN AIR',.006)]),pp(cl+.27,.165,.0),[1,0,0],b,.17,.05)
    for dx in (.31,.39): boru(pp(cl+dx,.183),pp(cl+dx,.183,.02),.0035,'#c2c7cb',metal=.9,rough=.3); silindir(pp(cl+dx,.183,.024),n,.0095,.01,'#e9ebec',n=18,bevel=.002)
    dekal(KD.panel_serit(.17,.105,'plaka',koyu(R,1.12),[('yazi',.085,.012,'V SPEEDS  KIAS',.0085)]+[('yazi',.085,.03+i*.0135,s_,.0078) for i,s_ in enumerate(['ROTATE 55','BEST ANGLE 62   BEST RATE 74','BEST GLIDE 68','APPROACH 65','STALL 50 / FULL FLAP 44','NEVER EXCEED 160'])]),pp(cl+.28,.03,.0),[1,0,0],b,.17,.105); kon('plaka',pp(cl+.365,.08,.003),.05)
    # pusula
    kutu([cl,ys+.05,zs-.08],[1,0,0],[0,1,0],.1,.06,.06,'#18191b',bevel=.012); ins('gKomp',[cl-.04,ys+.075,zs-.111],[1,0,0],[0,-1,0],.08,.05,140,6); kon('pusula',[cl,ys+.05,zs-.112],.04)
    # lövyeler
    for X,hk in ((0,True),(2*cl,False)):
        piv=[X,pt-.215,.44]; nd='lovye' if hk else None
        if hk: D['lovye']={'piv':piv,'tip':'lovye'}; D['kolon']={'piv':piv,'tip':'kolon'}; kon('lovye',[X,pt-.19,.42],.09)
        boru(piv,[X,pt-.215,pz],.0135,'#b9bec3',node='kolon' if hk else None,rough=.3,metal=.9,n=20)
        silindir(piv,[0,0,1],.026,.036,'#1e2023',n=24,bevel=.006,node=nd); kutu(add(piv,[0,1,0],-.002),[1,0,0],[0,1,0],.2,.026,.022,'#1e2023',bevel=.01,node=nd,seg=3)
        for s2 in (-1,1):
            kutu(add(piv,[s2,.36,0],.105),[s2*.12,1,0],[1,0,0],.1,.028,.028,'#121416',bevel=.013,node=nd,seg=4); kure(add(piv,[s2*1.02,.82,0],.108),.0155,'#121416',node=nd)
        kutu(add(piv,[0,1,-.115],.012),[1,0,0],[0,1,0],.05,.014,.004,'#c9ced3',bevel=.0015,node=nd)
        silindir(add(piv,[-1,.66,-.12],.112),[0,0,1],.005,.006,'#a81c16',n=14,bevel=.001,node=nd)      # bas konuş
        for s2 in (-1,1):
            nd2=('pedL' if s2<0 else 'pedR') if hk else None; p0=[X+s2*.09,-.82,.46]
            if hk: dug(nd2,p0)
            kutu(p0,[1,0,0],list(nv([0,1,.35])),.075,.12,.018,'#33373b',bevel=.008,node=nd2); 
            for k in range(4): kutu(add(p0,list(nv([0,1,.35])),-.04+k*.027),[1,0,0],list(nv([0,1,.35])),.068,.006,.024,'#17191b',bevel=.002,node=nd2)
            boru([X+s2*.09,-.79,.49],[X+s2*.09,-.72,.58],.008,'#3a3f44',node=nd2)
        if hk: kon('pedal',[X,-.79,.45],.1)
    direk([xo+.03,ys,zs-.02],[xo+.14,yt,zt],.06,.05,'#3a3f43'); direk([xr-.03,ys,zs-.02],[xr-.14,yt,zt],.06,.05,'#3a3f43')
    dortgen([[xo+.1,yt+.04,zt],[xr-.1,yt+.04,zt],[xr-.05,yt+.12,zt-.85],[xo+.05,yt+.12,zt-.85]],.03,IC,bevel=.015,desen='kumas')
    for s2 in (-1,1): kutu([cl+s2*.3,yt-.01,zt-.02],[1,0,0],[0,1,.25],.3,.1,.008,'#2d4a3a',bevel=.004,rough=.3)     # güneşlik
    # kapalı kabin
    YF=-.9; YT=yt+.15; ZB=-1.25; X0=xo-.05; X1=xr+.05; ya,za,yu,zu=ys-.01,zs+.035,yt+.03,zt+.01
    zl=lambda y: za+(zu-za)*(y-ya)/(yu-ya); y1=ys+.03; y2=yt-.03
    yan=[[(y1,zl(y1)-.07),(y2,zl(y2)-.07),(y2,.075),(y1,.075)],[(y1,.025),(y2,.025),(y2-.04,-.5),(y1+.03,-.56)],[(-.03,-.74),(.19,-.74),(.12,-1.08),(-.03,-1.08)]]
    kabuk(X0,X1,YF,YT,ZB,(ya,za,yu,zu),[(xo+.075,xr-.075,xo+.19,xr-.19,.04,.94)],yan,IC,koyu(IC,.92),'#34383c',kapi=False)
    for s2,X in ((-1,X0),(1,X1)):
        direk([X,ys,.05],[X,yt+.02,.05],.07,.06,'#3a3f43')
        kutu([X-s2*.05,-.4,-.15],[0,0,1],[0,1,0],.55,.06,.08,koyu(IC,.7),bevel=.02,desen='kumas'); kutu([X-s2*.03,-.33,.12],[0,0,1],[0,1,0],.12,.03,.04,'#b5babe',bevel=.01,rough=.3,metal=.8)
        kutu([X-s2*.012,-.58,-.15],[0,0,1],[0,1,0],.9,.3,.02,koyu(IC,.8),bevel=.01,desen='kumas'); silindir([X-s2*.02,yt-.02,.3],[-s2,0,0],.022,.025,'#2c3034',n=18,bevel=.004)
    kon('kapi',[X0+.03,-.33,.12],.05)
    # orta konsol: trim tekeri ve yakıt seçici (konsolun eğik üst yüzünde, göz önünde)
    kutu([cl,(-.9-.55)/2,.3],[1,0,0],[0,1,0],.17,.35,.42,koyu(R,1.1),bevel=.02)
    q=[cl-.045,-.545,.4]; dug('trim',q); silindir(q,[1,0,0],.062,.022,'#17191b',n=36,bevel=.004,node='trim')
    for k in range(18): a=k*math.pi/9; kutu(add(q,[0,math.cos(a),math.sin(a)],.062),[1,0,0],[0,-math.sin(a),math.cos(a)],.024,.006,.005,'#2f3337',bevel=.001,node='trim')
    kon('trim',add(q,[0,1,-.3],.06),.05)
    dekal(KD.panel_serit(.05,.12,'trimyazi',koyu(R,1.1),[('yazi',.025,.012,'NOSE DN',.0072),('yazi',.025,.055,'TRIM',.0085),('yazi',.025,.107,'NOSE UP',.0072)]),[cl-.028,-.549,.48],[1,0,0],[0,0,-1],.045,.12,.0)
    fz=.235; dekal(KD.panel_serit(.15,.15,'yakit2',koyu(R,1.1),[('yazi',.075,.012,'FUEL SELECTOR',.0088),('yazi',.02,.08,'LEFT',.0085),('yazi',.075,.032,'BOTH',.0085),('yazi',.13,.08,'RIGHT',.0085),('yazi',.075,.135,'OFF',.0085)]),[cl-.075,-.549,fz+.08],[1,0,0],[0,0,-1],.15,.15,.0)
    q=[cl,-.545,fz]; dug('yaksec',q); silindir(q,[0,1,0],.02,.014,'#2a2d30',n=20,bevel=.002); kutu(add(q,[0,0,1],.012),[1,0,0],[0,0,1],.016,.062,.016,'#a81c16',bevel=.005,node='yaksec'); META['dugum']['yaksec']['piv']=q; kon('yaksec',add(q,[0,1,0],.012),.035)
    kutu([cl+.045,-.545,.42],[1,0,0],[0,0,1],.05,.1,.03,'#17191b',bevel=.006)
    g=min(.48,2*cl-.04); koltuk(0,'#6d6a63','#3a3d41',taban=YF,g=g); koltuk(2*cl,'#6d6a63','#3a3d41',taban=YF,g=g)
    kon('kemer',[0,-.62,.02],.08)
    META['bp']=-.27; META['genis']=[cl,.1,-.22]; META['genisBp']=-.3

# ---------------- planör ve çift kanatlı ----------------
def kabarcik(t):
    gl=t['aile']=='planor'; R=t['renk']; pt=-.15; pz=.5; pw=.36 if gl else .42; b=rx(.15); n=list(Vector((1,0,0)).cross(Vector(b))); DESEN[0]='boya'
    def pp(x,s0,dz=0): return add([x,pt-math.cos(.15)*s0,pz-math.sin(.15)*s0],n,dz)
    dortgen([[-pw/2,pt+.02,pz+.06],[pw/2,pt+.02,pz+.06],[pw/2,pt,pz+.0],[-pw/2,pt,pz]],.02,koyu(R,.85) if gl else '#151515',bevel=.01)
    panel=yuzey(pp(-pw/2,0,-.002),[1,0,0],b,pw,.22,.03,R,bevel=.02)
    f=['gASI','gVario','gALT'] if gl else ['gASI','gG','gALT']
    for i,fn in enumerate(f):
        big=gl and i==1; ss=.09 if big else .068; cx=(i-1)*.105; s0=.03 if big else .042
        delik(panel,pp(cx,s0+ss/2),[1,0,0],b,ss+.004,ss+.004,.08,True); silindir(pp(cx,s0+ss/2,.005),n,ss/2+.008,.012,'#191b1d',n=28,bevel=.003,r2=ss/2+.005)
        ins(fn,pp(cx-ss/2,s0,.004),[1,0,0],b,ss,ss,170,14 if big else 10,'50%')
    YF=-.8; Xw=.34 if gl else .37; ZF=.64; ZB=-.86; ic=[0,-.4,0]; TK=koyu(R,.82) if gl else '#3a3328'
    if gl:
        kutu([0,pt+.07,pz+.03],[1,0,0],[0,1,0],.1,.06,.05,'#18191b',bevel=.012); ins('gKomp',[-.04,pt+.095,pz+.004],[1,0,0],[0,-1,0],.08,.045,120,6)
        META['ipi']=[0,.06,.66]
        dekal(KD.panel_serit(.34,.05,'plyazi',R,[('yazi',.055,.012,'ASI',.0062),('yazi',.17,.012,'VARIO',.0062),('yazi',.285,.012,'ALT',.0062),('salter',.03,.035),('yazi',.06,.035,'RADIO',.005),('salter',.28,.035),('yazi',.31,.035,'FLARM',.005)]),pp(-.17,.165,.0),[1,0,0],b,.34,.05)
        silindir(pp(-.12,.2,.01),n,.016,.03,'#e3b712',n=20,bevel=.004)   # çekme halatı bırakma
        # kolları: hava freni (mavi), trim (yeşil), teker freni
        for z0,rk,ad in ((.05,'#2a5db0','frn'),(-.12,'#2f8a3e','trm')):
            q=[-Xw+.05,-.33,z0]; boru(q,add(q,[.2,1,.6],.14),.007,'#9aa1a7'); kutu(add(q,[.2,1,.6],.16),[1,0,0],[0,1,0],.03,.05,.03,rk,bevel=.01)
        kutu([Xw-.05,-.28,-.3],[0,0,1],[0,1,0],.08,.03,.04,'#b0261c',bevel=.01)   # kanopi kilidi
        # yatık koltuk
        kutu([0,-.71,.14],[1,0,0],[0,0,1],.42,.46,.07,'#2a2d30',bevel=.03,seg=3,desen='kumas')
        kutu([0,-.33,-.12],[1,0,0],list(nv([0,1,-.3])),.44,.72,.07,'#2a2d30',bevel=.03,seg=3,desen='kumas')
        kutu([0,-.33,-.17],[1,0,0],list(nv([0,1,-.3])),.5,.8,.04,TK,bevel=.01)
        kutu([0,.04,-.26],[1,0,0],list(nv([0,1,-.3])),.24,.14,.08,'#2a2d30',bevel=.03,seg=3,desen='kumas')
        for s in (-1,1): kutu([s*.15,-.3,-.07],[1,0,0],list(nv([0,1,-.3])),.05,.5,.008,'#33406b',bevel=.003,desen='kumas')
        for dx in (-.08,.08): kutu([dx,-.62,.58],[1,0,0],list(nv([0,1,.3])),.07,.12,.02,'#2c3034',bevel=.008)
        kemer=lambda z,r,yy: [direk([-math.cos(math.pi*i/12)*r,-.18+math.sin(math.pi*i/12)*yy,z],[-math.cos(math.pi*(i+1)/12)*r,-.18+math.sin(math.pi*(i+1)/12)*yy,z],.025,.03,'#d7dadc',bevel=.006) for i in range(12)]
        kemer(-.62,.34,.36)
        arka=.12
    else:
        for cx,fn in [(-.155,'gRPM'),(.155,'gVSI')]:
            delik(panel,pp(cx,.16),[1,0,0],b,.064,.064,.08,True); ins(fn,pp(cx-.03,.13,.004),[1,0,0],b,.06,.06,140,6,'50%')
        dekal(KD.panel_serit(.4,.04,'kyazi',R,[('yazi',.045,.012,'RPM',.006),('yazi',.095,.012,'ASI',.006),('yazi',.2,.012,'G',.006),('yazi',.305,.012,'ALT',.006),('yazi',.355,.012,'VSI',.006)]),pp(-.2,.115,.0),[1,0,0],b,.4,.04)
        dekal(KD.panel_serit(.2,.05,'kmag',R,[('salter',.03,.028),('salter',.07,.028),('yazi',.05,.01,'MAG L  R',.005),('salter',.13,.028),('yazi',.13,.01,'FUEL',.005),('salter',.17,.028),('yazi',.17,.01,'SMOKE',.005)]),pp(-.1,.175,.0),[1,0,0],b,.2,.05)
        kr=t['kanat']; kb='#f2f2f2'
        kutu([0,.48,.72],[1,0,0],[0,0,1],5.4,1.05,.09,kr,bevel=.04,seg=3)
        kutu([0,.432,.72],[1,0,0],[0,0,1],.5,1.05,.004,kb,bevel=0)
        for s2 in (-1,1):
            boru([s2*.28,.02,.95],[s2*.32,.44,.85],.018,'#2a2a2a'); boru([s2*1.9,-.5,.55],[s2*1.9,.44,.75],.025,'#d9d9d9')
            kutu([s2*1.5,-.56,.45],[1,0,0],[0,0,1],2.2,.95,.08,kr,bevel=.035,seg=3)
        for s in (-1,1): direk([s*.17,-.1,.68],[s*.15,.08,.64],.02,.02,'#2a2a2a',bevel=.004)
        kutu([0,.085,.64],[1,0,0],list(nv([0,.25,1])),.32,.02,.015,'#2a2a2a',bevel=.004)
        # gaz kolu sol duvarda
        kutu([-Xw+.04,-.36,.1],[0,0,1],[0,1,0],.3,.08,.06,'#2b2c2e',bevel=.01)
        dekal(KD.panel_serit(.28,.06,'kgaz','#2b2c2e',[('yazi',.05,.015,'CLOSE',.0055),('yazi',.23,.015,'OPEN',.0055),('yazi',.14,.045,'THROTTLE',.0055)]),[-Xw+.071,-.33,-.04],[0,0,1],[0,-1,0],.28,.06)
        piv=[-Xw+.08,-.38,.1]; META.setdefault('dugum',{})['gaz0']={'piv':piv,'tip':'gaz'}
        boru(piv,add(piv,[0,1,0],.12),.007,'#9aa1a7',node='gaz0'); kutu(add(piv,[0,1,0],.14),[1,0,0],[0,1,0],.03,.04,.04,'#111',bevel=.012,node='gaz0')
        boru([-Xw,-.14,.62],[Xw,-.14,.62],.03,'#4a3a2a',desen='kumas')
        for s in (-1,1): boru([s*Xw,-.14,.62],[s*Xw,-.14,ZB],.03,'#4a3a2a',desen='kumas')
        koltuk(0,'#5b4636','#2a2c2e',taban=YF)
        for s in (-1,1): kutu([s*.15,-.2,-.33],[1,0,0],list(nv([0,1,-.15])),.05,.5,.008,'#7a2b20',bevel=.003,desen='kumas')
        for dx in (-.08,.08): kutu([dx,-.66,.56],[1,0,0],list(nv([0,1,.3])),.07,.12,.02,'#2c3034',bevel=.008)
        arka=-.05
    # tekne: kenarın altı kapalı
    for s in (-1,1):
        cokgen([[s*Xw,YF,ZF],[s*Xw,-.17,ZF],[s*Xw,-.17,ZB],[s*Xw,YF,ZB]],.03,TK,ic=ic)
        kutu([s*(Xw-.04),-.2,-.1],[0,0,1],list(nv([-s*.4,1,0])),1.45,.1,.05,koyu(R,.9) if gl else '#2a2c2e',bevel=.02)
    cokgen([[-Xw,YF,ZF],[Xw,YF,ZF],[Xw,-.13,ZF],[-Xw,-.13,ZF]],.03,TK,ic=ic)
    cokgen([[-Xw,YF,ZF],[Xw,YF,ZF],[Xw,YF,ZB],[-Xw,YF,ZB]],.03,koyu(TK,.8),ic=ic,desen='hali')
    cokgen([[-Xw,YF,ZB],[Xw,YF,ZB],[Xw,arka,ZB],[-Xw,arka,ZB]],.03,TK,ic=ic)
    piv=[0,-.5,.28]; META.setdefault('dugum',{})['lovye']={'piv':piv,'tip':'kol'}
    boru(piv,add(piv,[0,1,0],.22),.012,'#2e3338',node='lovye'); kutu(add(piv,[0,1,0],.27),[1,0,0],[0,1,0],.045,.08,.045,'#111',bevel=.015,node='lovye')
    kutu(add(piv,[0,1,.3],.31),[1,0,0],[0,1,0],.012,.01,.012,'#b0261c' if not gl else '#d4a017',bevel=.003,node='lovye')
    META['bp']=-.22; META['genis']=[0,.24,-.06] if gl else [0,.34,-.28]
    META['genisBp']=-.4 if gl else -.36

# ---------------- helikopter ----------------
def heli(t):
    cl=t['cl']; R=t['renk']; b=rx(.2); n=list(Vector((1,0,0)).cross(Vector(b))); DESEN[0]='boya'
    def pp(x,s0,dz=0): return add([x,-.24-math.cos(.2)*s0,.62-math.sin(.2)*s0],n,dz)
    dortgen([[cl-.5,-.2,.76],[cl+.5,-.2,.76],[cl+.44,-.24,.62],[cl-.44,-.24,.62]],.03,'#16191b',bevel=.012,rough=.95,desen='kumas')
    panel=yuzey(pp(cl-.46,0,-.002),[1,0,0],b,.92,.2,.03,R,bevel=.02)
    for cx,f,hz in [(0,'gPFD',16),(cl,'gMotor',5),(2*cl,'gND',6)]:
        delik(panel,pp(cx,.01+.07),[1,0,0],b,.154,.144,.08)
        for (ox,oy,ww,hh) in [(0,-.08,.18,.016),(0,.08,.18,.016),(-.083,0,.016,.144),(.083,0,.016,.144)]: kutu(pp(cx+ox,.08+oy,.004),[1,0,0],b,ww,hh,.014,'#1b1f23',bevel=.004)
        ins(f,pp(cx-.075,.01,.002),[1,0,0],b,.15,.14,280,hz)
    for k,cx in enumerate((cl*.5,cl*1.5)):
        dekal(KD.panel_serit(.1,.15,'hp%d'%k,R,[('modul',.005,.012,.09,.06,['WARN','CAUTION'][k]),('buton',.025,.04,['FIRE','GEN'][k],''),('buton',.05,.04,['XMSN','HYD'][k],''),('buton',.075,.04,['ENG','FUEL'][k],''),('dugme',.03,.11,.01,['OFF','ON']),('salter',.07,.11)]),pp(cx-.05,.015,.0),[1,0,0],b,.1,.15)
    kutu([cl,-.62,.5],[1,0,0],list(nv([0,1,.5])),.18,.5,.1,koyu(R,.9),bevel=.015)
    for k in range(3): kutu([cl,-.52-k*.12,.47+k*.06],[1,0,0],list(nv([0,1,.5])),.15,.1,.02,'#22272b',bevel=.004); ins('radyo',[cl-.06,-.495-k*.12,.452+k*.06],[1,0,0],list(nv([0,-1,-.5])),.12,.03,200,0)
    kutu([cl,-.72,.1],[1,0,0],[0,1,0],.18,.38,.5,koyu(R,.9),bevel=.015)   # koltuklar arası konsol
    dekal(KD.panel_serit(.16,.3,'hkons',koyu(R,.9),[('modul',.006,.012,.148,.12,'AUDIO'),('dugme',.04,.06,.009),('dugme',.08,.06,.009),('dugme',.12,.06,.009),('modul',.006,.15,.148,.13,'XPDR'),('tus',.02,.19,.03,.012,'STBY'),('tus',.06,.19,.03,.012,'ON'),('salter',.12,.2)]),[cl-.08,-.529,.32],[1,0,0],[0,0,-1],.16,.3)
    for s in (-1,1):
        X=-.6 if s<0 else 2*cl+.6
        boru([X,-.75,.7],[X-s*.05,.3,.55],.03,'#2f3539'); boru([X-s*.05,.3,.55],[X-s*.08,.42,-.2],.03,'#2f3539'); boru([X,-.6,.15],[X,.35,.1],.035,'#2f3539')
        boru([X,-.75,.7],[cl,-.82,.85],.025,'#2f3539')
    boru([cl,-.22,.74],[cl,.4,.45],.025,'#2f3539')
    dortgen([[-.55,.42,.45],[2*cl+.55,.42,.45],[2*cl+.55,.45,-.4],[-.55,.45,-.4]],.03,'#3d4347',bevel=.015,desen='kumas')
    kutu([cl,.38,0],[1,0,0],[0,0,1],.3,.6,.06,'#2b3034',bevel=.015)
    dekal(KD.panel_serit(.28,.55,'htavan','#2b3034',[('modul',.008,.012,.264,.16,'ENGINE'),('salter',.05,.08),('salter',.1,.08),('kor',.17,.08),('buton',.23,.08,'','START'),('modul',.008,.2,.264,.15,'ELEC'),('salter',.06,.26),('salter',.12,.26),('dugme',.2,.26,.012),('modul',.008,.38,.264,.15,'LIGHTS'),('dugme',.07,.45,.012,['OFF','ON']),('salter',.17,.45),('salter',.22,.45)]),[cl-.14,.349,.28],[1,0,0],[0,0,-1],.28,.55)
    # kapalı kabin: büyük camlar, ayak altında burun camları
    X0=-.64; X1=2*cl+.64; YF=-.92; YT=.48; ZB=-.85; ya,za,yu,zu=-.21,.79,.43,.46
    zl=lambda y: za+(zu-za)*(y-ya)/(yu-ya)
    yan=[[(-.18,zl(-.18)-.05),(.4,zl(.4)-.05),(.4,.15),(-.18,.15)],[(-.45,.08),(.4,.08),(.4,-.42),(-.45,-.46)],[(-.86,.64),(-.5,.66),(-.5,.2),(-.86,.2)]]
    cam=[(X0+.04,cl-.035,X0+.05,cl-.035,.02,.97),(cl+.035,X1-.04,cl+.035,X1-.05,.02,.97)]
    alt=[(X0+.08,cl-.1,YF+.06,ya-.06),(cl+.1,X1-.08,YF+.06,ya-.06)]
    zc=[[[X0+.1,YF,.4],[cl-.12,YF,.4],[cl-.12,YF,.76],[X0+.1,YF,.76]],[[cl+.12,YF,.4],[X1-.1,YF,.4],[X1-.1,YF,.76],[cl+.12,YF,.76]]]
    kabuk(X0,X1,YF,YT,ZB,(ya,za,yu,zu),cam,yan,koyu(R,1.25),'#3d4347','#2a2e31',on_alt_cam=alt,zemin_cam=zc,kapi=False)
    for s,X in ((-1,X0),(1,X1)):
        kutu([X-s*.03,-.1,-.1],[0,0,1],[0,1,0],.1,.03,.04,'#b5babe',bevel=.01,rough=.3,metal=.8)   # kapı kolu
        kutu([X-s*.012,-.68,-.1],[0,0,1],[0,1,0],.75,.36,.02,koyu(R,1.1),bevel=.01,desen='kumas')
    kutu([cl,.1,ZB+.06],[1,0,0],[0,1,0],.22,.5,.09,'#9b1d16',bevel=.04,seg=3)   # yangın tüpü
    META.setdefault('dugum',{})
    piv=[0,-.62,.32]; META['dugum']['lovye']={'piv':piv,'tip':'kol'}; boru(piv,add(piv,[0,1,0],.28),.014,'#2e3338',node='lovye'); kutu(add(piv,[0,1,0],.33),[1,0,0],[0,1,0],.05,.09,.05,'#111',bevel=.015,node='lovye')
    kutu(add(piv,[0,1,.25],.38),[1,0,0],[0,1,0],.014,.012,.014,'#b0261c',bevel=.003,node='lovye'); kutu(add(piv,[-.4,1,0],.35),[1,0,0],[0,1,0],.016,.016,.016,'#3a3f44',bevel=.004,node='lovye')
    piv=[-.32,-.55,.1]; META['dugum']['gaz0']={'piv':piv,'tip':'kollektif'}; boru(piv,add(piv,[0,0,1],.45),.016,'#3a3f44',node='gaz0'); kutu(add(piv,[0,0,1],.47),[1,0,0],[0,1,0],.045,.05,.08,'#111',bevel=.012,node='gaz0')
    kutu(add(add(piv,[0,0,1],.47),[0,1,0],.035),[1,0,0],[0,1,0],.04,.025,.05,'#2a2e33',bevel=.006,node='gaz0'); kutu(add(add(piv,[0,0,1],.5),[0,1,0],.05),[1,0,0],[0,1,0],.012,.01,.012,'#d4a017',bevel=.003,node='gaz0')
    for X in (0,2*cl): pedal(X,-.85,.5)
    koltuk(0,'#4b5157','#2b3035',taban=YF); koltuk(2*cl,'#4b5157','#2b3035',taban=YF)
    META['bp']=-.27; META['genis']=[cl,.14,-.3]; META['genisBp']=-.3
