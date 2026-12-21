from k3d_cekirdek import *

def koyu(h,k):
    c=[int(h[i:i+2],16) for i in (1,3,5)]; c=[max(0,min(255,round(v*k if k<1 else v+(255-v)*(k-1)))) for v in c]; return '#%02x%02x%02x'%tuple(c)

# ---------------- yolcu jeti, turboprop, iş jeti, süpersonik ----------------
import k3d_doku as KD
def koltuk(X, post='#c9c4bb', govde='#2d3238'):
    META.setdefault('engel',[]).append([X,-.16,-.39,.25,.46,.12])
    kutu([X,-.6,-.12],[1,0,0],[0,1,0],.48,.1,.46,post,bevel=.05,seg=4,desen='post')
    kutu([X,-.2,-.38],[1,0,0],list(nv([0,1,-.15])),.48,.7,.12,post,bevel=.055,seg=4,desen='post')
    kutu([X,.22,-.44],[1,0,0],[0,1,0],.27,.15,.12,post,bevel=.05,seg=4,desen='post')
    kutu([X,-.72,-.16],[1,0,0],[0,1,0],.44,.14,.42,govde,bevel=.02)
    for s in (-1,1): kutu([X+s*.27,-.47,-.15],[1,0,0],[0,1,0],.05,.05,.32,govde,bevel=.02); boru([X+s*.27,-.5,-.03],[X+s*.27,-.68,-.05],.012,govde)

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
        kutu([X,(ys-.03-.85)/2,(za+zb)/2],[0,0,1],[0,1,0],za-zb,.82,.04,DUVAR,bevel=.01)
        kutu([X,yt+.02,(za+zb)/2],[0,0,1],[0,1,0],za-zb,.14,.04,TAVAN,bevel=.01)
        direk([X,ys,zs-.5],[X,yt+.04,zs-.5],.08,.05,'#3a4147'); direk([X,ys-.01,zs-.88],[X,ys-.01,zs-.06],.06,.045,'#353c42')
        cx=X-s2*.12; kutu([cx,-.47,zs-.55],[0,0,1],[0,1,0],.6,.08,.2,koyu(DUVAR,.8),bevel=.02)
        dekal(KD.panel_serit(.18,.3,'yan%d'%s2,koyu(DUVAR,.8),[('modul',.008,.012,.164,.13,'AUDIO'),('dugme',.04,.06,.009),('dugme',.09,.06,.009),('dugme',.14,.06,.009),('tus',.02,.1,.03,.012,'INT'),('tus',.06,.1,.03,.012,'CAB'),('modul',.008,.17,.164,.11,'OXY'),('salter',.05,.22),('buton',.12,.22,'','TEST')]),[cx-.09,-.4295,zs-.3],[1,0,0],[0,0,-1],.18,.3)
        silindir([cx,-.42,zs-.68],[0,1,0],.04,.025,'#1a1d20',n=20,bevel=.006)   # yön tekerleği
        kutu([cx-s2*-.0,-.52,zs-.85],[0,0,1],[0,1,0],.25,.02,.16,'#24282c',bevel=.006)   # katlanır masa
    for x0,sg in [(xo+.5,1),(xr-.5,-1)]: kutu([x0-sg*.15,ys+.03,zs+.04],list(nv([-sg*.985,.06,.16])),[0,0,1],.32,.014,.01,'#1c1f22',bevel=.003)
    kutu([cl,-1.06,zs-.7],[1,0,0],[0,0,1],xr-xo,1.4,.04,'#2b2f33',bevel=.01,desen='hali')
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
            koltuk(0 if hk else 2*cl)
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
            koltuk(X)
    META['bp']=-.3; META['genis']=[cl,.22,-1.05]
# ---------------- savaş uçağı ----------------
def savas(t):
    R=t['renk']; SIYAH='#141719'
    dortgen([[-.38,-.13,.67],[.38,-.13,.67],[.3,-.17,.55],[-.3,-.17,.55]],.03,SIYAH,bevel=.01,rough=.95)
    panel=yuzey([-.34,-.17,.55],[1,0,0],rx(.15),.68,.34,.03,R,bevel=.008); b=rx(.15); n=list(Vector((1,0,0)).cross(Vector(b)))
    def pp(x,s0,dz=0): return add([x,-.17-math.cos(.15)*s0,.55-math.sin(.15)*s0],n,dz)
    for cx,s0,w,f,hz in [(-.19,.04,.135,'gND',6),(.19,.04,.135,'gMotor',5),(0,.1,.11,'gPFD',10)]:
        delik(panel,pp(cx,s0+w/2),[1,0,0],b,w+.004,w+.004,.09)
        for (ox,oy,ww,hh) in [(0,-w/2-.008,w+.032,.016),(0,w/2+.008,w+.032,.016),(-w/2-.008,0,.016,w),(w/2+.008,0,.016,w)]: kutu(pp(cx+ox,s0+w/2+oy,.004),[1,0,0],b,ww,hh,.016,'#1b1f23',bevel=.004)
        for k in range(4):
            for sd in (-1,1): kutu(pp(cx+sd*(w/2+.008),s0+.02+k*w/4,.014),[1,0,0],b,.01,.012,.006,'#3a4148',bevel=.002)
        ins(f,pp(cx-w/2,s0,.002),[1,0,0],b,w,w,280,hz)
    kutu([0,-.19,.53],[1,0,0],[0,1,0],.13,.07,.05,'#2a3036',bevel=.006)
    for i in range(3):
        for j in range(4): kutu([-.045+j*.03,-.205+i*.015,.502],[1,0,0],[0,1,0],.022,.011,.008,'#454c53',bevel=.002)
    ins('mcpUFC',[-.06,-.165,.504],[1,0,0],[0,-1,0],.12,.022,240,3)
    hz=.6; hy0=-.11; hh=.17
    META['hud']={'der':math.degrees(math.atan((hy0+hh)/hz))-math.degrees(math.atan(hy0/hz))}; META['hud']['mer']=math.degrees(math.atan((hy0+hh)/hz))/META['hud']['der']
    for s in (-1,1): direk([s*.1,hy0-.01,hz+.01],[s*.1,hy0+hh+.01,hz+.01],.014,.02,'#202428',bevel=.004)
    kutu([0,hy0+hh+.012,hz+.01],[1,0,0],[0,0,1],.21,.012,.02,'#202428',bevel=.004); kutu([0,-.115,.6],[1,0,0],[0,1,0],.17,.03,.06,'#1c2024',bevel=.006)
    ins('gHUD',[-.1,hy0+hh,hz-.003],[1,0,0],[0,-1,0],.2,hh,360,24,None,'kseffaf')
    yay=[[-math.cos(math.pi*i/14)*.5,-.16+math.sin(math.pi*i/14)*.46,.62-math.sin(math.pi*i/14)*.08] for i in range(15)]
    for i in range(14): direk(yay[i],yay[i+1],.03,.035,'#3a4046',bevel=.008)
    for s in (-1,1):
        kutu([s*.5,-.2,0],[0,0,1],[0,1,0],1.25,.08,.07,'#2a3035',bevel=.02)
        kutu([s*.38,-.33,.05],[0,0,1],list(nv([-s*.15,1,0])),.75,.14,.13,R,bevel=.015)
        dekal(KD.panel_serit(.12,.6,'fyan%d'%s,koyu(R,.9),[('modul',.006,.012,.108,.17,['FUEL','LIGHTS'][s>0]),('salter',.03,.08),('salter',.06,.08),('salter',.09,.08),('modul',.006,.21,.108,.17,['ENGINE','RADAR'][s>0]),('dugme',.035,.29,.01,['OFF','ON']),('buton',.08,.29,'','TEST'),('modul',.006,.41,.108,.17,['GEAR','AUDIO'][s>0]),('kor',.04,.49),('dugme',.08,.49,.009)]),[s*.38-.06,-.258,.4],[1,0,0],[0,0,-1],.12,.6)
    piv=[0,-.48,.3]; META.setdefault('dugum',{})['lovye']={'piv':piv,'tip':'kol'}
    boru(piv,add(piv,[0,1,0],.2),.014,'#2e3338',node='lovye'); kutu(add(piv,[0,1,0],.24),[1,0,0],[0,1,0],.045,.1,.05,'#16191c',bevel=.015,node='lovye')
    piv=[-.36,-.33,.2]; META['dugum']['gaz0']={'piv':piv,'tip':'gaz'}; boru(piv,add(piv,[0,1,0],.1),.012,'#30353a',node='gaz0'); kutu(add(piv,[0,1,0],.12),[1,0,0],[0,1,0],.05,.06,.07,'#1a1d20',bevel=.015,node='gaz0')
    kutu([0,-.7,.1],[1,0,0],[0,0,1],1,1.2,.04,'#24282c',bevel=.01)
    META['bp']=-.27; META['genis']=[0,.1,-.42]

# ---------------- hafif uçak ----------------
def ga(t):
    cl=t['cl']; R=t['renk']; IC=t['ic']; xo=-.55; xr=2*cl+.55; ys=-.12; zs=.72; yt=.26; zt=.42; pz=.6; pt=ys-.04; b=rx(.1); n=list(Vector((1,0,0)).cross(Vector(b)))
    def pp(x,s0,dz=0): return add([x,pt-math.cos(.1)*s0,pz-math.sin(.1)*s0],n,dz)
    dortgen([[xo+.02,ys,zs],[xr-.02,ys,zs],[xr-.06,ys-.03,pz+.01],[xo+.06,ys-.03,pz+.01]],.03,'#1d1f21',bevel=.012,rough=.95)
    boru([xo+.07,ys-.04,pz+.01],[xr-.07,ys-.04,pz+.01],.022,'#1d1f21',rough=.95)
    pw=xr-xo-.08; panel=yuzey(pp(xo+.04,0,-.002),[1,0,0],b,pw,.36,.03,R,bevel=.008)
    s=.078; f=['gASI','gAI','gALT','gTC','gHI','gVSI']
    for i in range(6):
        cx=-.09+(i%3)*.092; s0=.035+(i//3)*.092
        delik(panel,pp(cx,s0+s/2),[1,0,0],b,s+.004,s+.004,.08,True); silindir(pp(cx,s0+s/2,.005),n,s/2+.008,.012,'#191b1d',n=28,bevel=.003,r2=s/2+.005)
        ins(f[i],pp(cx-s/2,s0,.004),[1,0,0],b,s,s,170,16 if i==1 else 10 if i in (0,2) else 6,'50%')
    for i in range(2 if t.get('cift') else 1):
        cx=cl+.155+i*.075; delik(panel,pp(cx,.035+.0325),[1,0,0],b,.069,.069,.08,True); silindir(pp(cx,.0675,.005),n,.04,.012,'#191b1d',n=28,bevel=.003,r2=.037)
        ins('gRPM',pp(cx-.0325,.035,.004),[1,0,0],b,.065,.065,140,5,'50%')
    delik(panel,pp(cl,.03+.085),[1,0,0],b,.15,.17,.08)
    for k in range(4):
        kutu(pp(cl,.04+k*.043+.018,.0),[1,0,0],b,.15,.04,.04,'#202326',bevel=.004); dugmeler(pp(cl+.055,.04+k*.043+.02,.02),[1,0,0],b,2,.022,.007,'#111',boy=.012)
        ins('radyo',pp(cl-.068,.045+k*.043,.021),[1,0,0],b,.1,.026,200,0)
    dekal(KD.panel_serit(.26,.07,'gasalter',R,[('yazi',.13,.01,'ELECTRIC',.0065)]+[('salter',.02+i*.044,.04) for i in range(6)]+[('yazi',.02+i*.044,.062,t,.0048) for i,t in enumerate(['MSTR','AVN','BCN','LAND','TAXI','NAV'])]),pp(-.27,.24,.0),[1,0,0],b,.26,.07)
    silindir(pp(cl+.12,.17,.01),n,.012,.02,'#111',n=18); silindir(pp(cl+.17,.17,.01),n,.012,.02,'#7a1c14',n=18)
    kutu([cl,ys+.05,zs-.08],[1,0,0],[0,1,0],.1,.06,.06,'#18191b',bevel=.012); ins('gKomp',[cl-.04,ys+.075,zs-.111],[1,0,0],[0,-1,0],.08,.05,120,6)
    META.setdefault('dugum',{})
    for X,hk in ((0,True),(2*cl,False)) if t.get('cift') else ((0,True),):
        piv=[X,pt-.2,.42]; nd='lovye' if hk else None
        if hk: META['dugum']['lovye']={'piv':piv,'tip':'lovye'}; META['dugum']['kolon']={'piv':piv,'tip':'kolon'}
        boru(piv,[X,pt-.2,pz],.014,'#b9bec3',node='kolon' if hk else None,rough=.3,metal=.9)
        silindir(piv,[0,0,1],.03,.04,'#1e2023',n=20,bevel=.006,node=nd); kutu(add(piv,[0,1,0],.0),[1,0,0],[0,1,0],.22,.03,.025,'#1e2023',bevel=.01,node=nd)
        for s2 in (-1,1): kutu(add(piv,[s2,.25,0],.11),[0,1,0],[1,0,0],.09,.03,.03,'#141618',bevel=.012,node=nd)
    piv=pp(cl,.31,.02); META['dugum']['gaz0']={'piv':piv,'tip':'itcek'}
    boru(piv,add(piv,n,.05),.004,'#c2c7cb',node='gaz0',metal=.9,rough=.3); silindir(add(piv,n,.058),n,.013,.016,'#111214',n=18,bevel=.004,node='gaz0')
    direk([xo+.03,ys,zs-.02],[xo+.14,yt,zt],.06,.05,'#3a3f43'); direk([xr-.03,ys,zs-.02],[xr-.14,yt,zt],.06,.05,'#3a3f43')
    if t.get('cift'): direk([cl,ys,zs],[cl,yt,zt],.025,.025,'#3a3f43')
    dortgen([[xo+.1,yt+.04,zt],[xr-.1,yt+.04,zt],[xr-.05,yt+.12,zt-.85],[xo+.05,yt+.12,zt-.85]],.03,IC,bevel=.015)
    for s2 in (-1,1):
        X=xo-.03 if s2<0 else xr+.03; kutu([X,-.45,.2],[0,0,1],[0,1,0],1.0,.66,.04,IC,bevel=.015); direk([X,ys,.05],[X,yt+.02,.05],.07,.06,'#3a3f43')
        kutu([X,yt+.06,.2],[0,0,1],[0,1,0],1.0,.08,.04,IC,bevel=.01)
    koltuk(0,'#6d6a63','#3a3d41'); koltuk(2*cl,'#6d6a63','#3a3d41')
    kutu([cl,-.9,.2],[1,0,0],[0,0,1],xr-xo,1.0,.03,'#34383c',bevel=.01,desen='hali')
    META['bp']=-.27; META['genis']=[cl,.42,-.88]; META['genisBp']=-.42

# ---------------- planör ve çift kanatlı ----------------
def kabarcik(t):
    gl=t['aile']=='planor'; R=t['renk']; pt=-.15; pz=.5; pw=.36 if gl else .42; b=rx(.15); n=list(Vector((1,0,0)).cross(Vector(b)))
    def pp(x,s0,dz=0): return add([x,pt-math.cos(.15)*s0,pz-math.sin(.15)*s0],n,dz)
    dortgen([[-pw/2,pt+.02,pz+.06],[pw/2,pt+.02,pz+.06],[pw/2,pt,pz+.0],[-pw/2,pt,pz]],.02,koyu(R,.85) if gl else '#151515',bevel=.01)
    panel=yuzey(pp(-pw/2,0,-.002),[1,0,0],b,pw,.22,.03,R,bevel=.02)
    f=['gASI','gVario','gALT'] if gl else ['gASI','gG','gALT']
    for i,fn in enumerate(f):
        big=gl and i==1; ss=.09 if big else .068; cx=(i-1)*.105; s0=.03 if big else .042
        delik(panel,pp(cx,s0+ss/2),[1,0,0],b,ss+.004,ss+.004,.08,True); silindir(pp(cx,s0+ss/2,.005),n,ss/2+.008,.012,'#191b1d',n=28,bevel=.003,r2=ss/2+.005)
        ins(fn,pp(cx-ss/2,s0,.004),[1,0,0],b,ss,ss,170,14 if big else 10,'50%')
    if gl:
        kutu([0,pt+.07,pz+.03],[1,0,0],[0,1,0],.1,.06,.05,'#18191b',bevel=.012); ins('gKomp',[-.04,pt+.095,pz+.004],[1,0,0],[0,-1,0],.08,.045,120,6)
        META['ipi']=[0,.06,.66]
    else:
        for cx,fn in [(-.155,'gRPM'),(.155,'gVSI')]:
            delik(panel,pp(cx,.16),[1,0,0],b,.064,.064,.08,True); ins(fn,pp(cx-.03,.13,.004),[1,0,0],b,.06,.06,140,6,'50%')
        kr=t['kanat']; kb='#f2f2f2'
        kutu([0,.48,.72],[1,0,0],[0,0,1],5.4,1.05,.09,kr,bevel=.04,seg=3)
        kutu([0,.432,.72],[1,0,0],[0,0,1],.5,1.05,.004,kb,bevel=0)
        for s2 in (-1,1):
            boru([s2*.28,.02,.95],[s2*.32,.44,.85],.018,'#2a2a2a'); boru([s2*1.9,-.5,.55],[s2*1.9,.44,.75],.025,'#d9d9d9')
            kutu([s2*1.5,-.56,.45],[1,0,0],[0,0,1],2.2,.95,.08,kr,bevel=.035,seg=3)
    for s2 in (-1,1): kutu([s2*.3,-.22,-.1],[0,0,1],list(nv([-s2*.4,1,0])),1.2,.12,.05,koyu(R,.9) if gl else '#2a2c2e',bevel=.02)
    piv=[0,-.5,.28]; META.setdefault('dugum',{})['lovye']={'piv':piv,'tip':'kol'}
    boru(piv,add(piv,[0,1,0],.22),.012,'#2e3338',node='lovye'); kutu(add(piv,[0,1,0],.27),[1,0,0],[0,1,0],.045,.08,.045,'#111',bevel=.015,node='lovye')
    kutu([0,-.75,.1],[1,0,0],[0,0,1],.7,1.1,.03,koyu(R,.7),bevel=.01)
    META['bp']=-.22; META['genis']=[0,.1,-.4]

# ---------------- helikopter ----------------
def heli(t):
    cl=t['cl']; R=t['renk']; b=rx(.2); n=list(Vector((1,0,0)).cross(Vector(b)))
    def pp(x,s0,dz=0): return add([x,-.24-math.cos(.2)*s0,.62-math.sin(.2)*s0],n,dz)
    dortgen([[cl-.5,-.2,.76],[cl+.5,-.2,.76],[cl+.44,-.24,.62],[cl-.44,-.24,.62]],.03,'#16191b',bevel=.012,rough=.95)
    panel=yuzey(pp(cl-.46,0,-.002),[1,0,0],b,.92,.2,.03,R,bevel=.02)
    for cx,f,hz in [(0,'gPFD',16),(cl,'gMotor',5),(2*cl,'gND',6)]:
        delik(panel,pp(cx,.01+.07),[1,0,0],b,.154,.144,.08)
        for (ox,oy,ww,hh) in [(0,-.08,.18,.016),(0,.08,.18,.016),(-.083,0,.016,.144),(.083,0,.016,.144)]: kutu(pp(cx+ox,.08+oy,.004),[1,0,0],b,ww,hh,.014,'#1b1f23',bevel=.004)
        ins(f,pp(cx-.075,.01,.002),[1,0,0],b,.15,.14,280,hz)
    kutu([cl,-.62,.5],[1,0,0],list(nv([0,1,.5])),.18,.5,.1,koyu(R,.9),bevel=.015)
    for k in range(3): kutu([cl,-.52-k*.12,.47+k*.06],[1,0,0],list(nv([0,1,.5])),.15,.1,.02,'#22272b',bevel=.004); ins('radyo',[cl-.06,-.495-k*.12,.452+k*.06],[1,0,0],list(nv([0,-1,-.5])),.12,.03,200,0)
    for s in (-1,1):
        X=-.6 if s<0 else 2*cl+.6
        boru([X,-.75,.7],[X-s*.05,.3,.55],.03,'#2f3539'); boru([X-s*.05,.3,.55],[X-s*.08,.42,-.2],.03,'#2f3539'); boru([X,-.6,.15],[X,.35,.1],.035,'#2f3539')
        boru([X,-.75,.7],[cl,-.82,.85],.025,'#2f3539')
    boru([cl,-.22,.74],[cl,.4,.45],.025,'#2f3539')
    dortgen([[-.55,.42,.45],[2*cl+.55,.42,.45],[2*cl+.55,.45,-.4],[-.55,.45,-.4]],.03,'#3d4347',bevel=.015)
    kutu([cl,.38,0],[1,0,0],[0,0,1],.3,.6,.06,'#2b3034',bevel=.015)
    dekal(KD.panel_serit(.28,.55,'htavan','#2b3034',[('modul',.008,.012,.264,.16,'ENGINE'),('salter',.05,.08),('salter',.1,.08),('kor',.17,.08),('buton',.23,.08,'','START'),('modul',.008,.2,.264,.15,'ELEC'),('salter',.06,.26),('salter',.12,.26),('dugme',.2,.26,.012),('modul',.008,.38,.264,.15,'LIGHTS'),('dugme',.07,.45,.012,['OFF','ON']),('salter',.17,.45),('salter',.22,.45)]),[cl-.14,.349,.28],[1,0,0],[0,0,-1],.28,.55)
    META.setdefault('dugum',{})
    piv=[0,-.62,.32]; META['dugum']['lovye']={'piv':piv,'tip':'kol'}; boru(piv,add(piv,[0,1,0],.28),.014,'#2e3338',node='lovye'); kutu(add(piv,[0,1,0],.33),[1,0,0],[0,1,0],.05,.09,.05,'#111',bevel=.015,node='lovye')
    piv=[-.32,-.55,.1]; META['dugum']['gaz0']={'piv':piv,'tip':'kollektif'}; boru(piv,add(piv,[0,0,1],.45),.016,'#3a3f44',node='gaz0'); kutu(add(piv,[0,0,1],.47),[1,0,0],[0,1,0],.045,.05,.08,'#111',bevel=.012,node='gaz0')
    koltuk(0,'#4b5157','#2b3035'); koltuk(2*cl,'#4b5157','#2b3035')
    META['bp']=-.27; META['genis']=[cl,.45,-.88]; META['genisBp']=-.38
