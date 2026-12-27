from yollar import *
from yap import *
M={}; G7=[.02,.035,.05,1]; KAY='GPLv2. FlightGear, FGMEMBERS, Flightradar24 fr24-3d-models'
def cam(p,z=7): p['color']=G7; p['solid']=True; setz(p,z)
def met(p,c=(.62,.64,.66)): setz(p,5); p['color']=[*c,1]
def las(p): setz(p,6)
def dargovde():
    pr,tx=fr('a320'); pr=drop(pr,'^$'); out=[]
    for p in pr:
        m=p['mat']; a=A(p)
        if re.match('DoorInterior',m): continue
        if m.startswith('Glass'): cam(p,8)
        elif m=='DefaultWhite_012': setz(p,1)
        elif m=='DefaultWhite_007': setz(p,2)
        elif m in('DefaultWhite_004','DefaultWhite_006'): setz(p,4); 
        elif m=='DefaultWhite_005': p['color']=[.8,.8,.8,1]; setz(p,1)
        elif m in('DefaultWhite_009','DefaultWhite_011'): setz(p,3)
        elif re.match('aluminum|Nozzle|Intake_|IntakeI',m): met(p,(.55,.56,.58))
        elif re.match('CockpitFrame',m): p['color']=[.05,.05,.06,1]
        elif re.match('grey|black',m): p['color']=[.12,.12,.13,1]; setz(p,5)
        out.append(p)
    dz,dy=22.44-(40.1-3.3)-(-3.3)-.0,0  # FG x -> z
    F=ac(R+'A320-family/a320.fuselage.ac'); fx=np.concatenate([q['p'] for q in F if nm(q)=='Fuselage']); b=np.concatenate([p['p'] for p in out if p['mat']=='DefaultWhite_012'])
    off=lambda x,y,z:[z,y+(b[:,1].max()-fx[:,1].max()),-x+(b[:,2].max()+fx[:,0].min())]
    g=[]
    for s,f in((-1,'left'),(1,'right')):
        for fn in(f'a320.mlg.{f}.ac','a320.mlg.tires.ac'):
            q=move(fg('A320-family/'+fn),off(20.318,-3.947,3.795*(1 if f=='right' else -1)*-1)); g+=q
    g+=move(fg('A320-family/a320.nlg.ac'),off(7.83,-1.83,0)); g+=move(fg('A320-family/a320.nlg.tires.ac'),off(7.83-.306,-1.83-1.933,0))
    tx['NWA.png']=IM('A320-family/NWA.png'); tx['mainwheel.png']=IM('A320-family/mainwheel.png')
    for p in g: p['node']='takim'; las(p) if 'Tires' in nm(p) else setz(p,5 if 'OLEO' in nm(p) else 0)
    return out+g,tx,dict(cy=2.35,norm=.84,mt={'image1':1024,'NWA.png':512,'mainwheel.png':256},eye=[.5,.75,15.6],win=[2.05,.6,-6.6],root=[2.3,-1.4,4],yazi=[7.2,12.2,1.57],logo=[-15.35,4.5,3.7],bant=[-13.2,.62],fin=[2.28,-8,.6],pen=1)
def genisgovde():
    pr,tx=fr('a333'); out=[]
    for p in pr:
        a=A(p); m=p['mat']; t=p['tex'] or ''; x=np.abs(a[:,0]+.1)
        if m=='ac3dmat1_003': setz(p,np.where((x<.8)&(a[:,1]>3.35)&(a[:,2]<-18),2,np.where(x>25,3,np.where(x<4.2,1,3))))
        elif t.startswith('_03') or t.startswith('_23'): setz(p,3)
        elif t.startswith('wings'): setz(p,4)
        elif 'fan' in t or 'inside' in t: setz(p,5)
        elif 'windshield' in t: cam(p,7)
        elif m.startswith('Chrome'): met(p)
        elif 'extra' in t or m=='DefaultWhite': setz(p,4)
        elif 'landing' in t or m in('ac3dmat0',): continue
        elif m=='ac3dmat3': p['color']=[.5,.5,.5,1]
        elif m=='ac3dmat1_006': p['color']=[.1,.1,.1,1]
        out.append(p)
    F=fg('A330-300/a330-300-main.ac'); tx['landing-gears.png']=IM('A330-300/landing-gears.png'); g=keep(F,'^(L|R|N)Gear|GearBase|GearComp|gear\\.hyd|Wheel')
    for p in g: p['node']='takim'; las(p) if 'Wheel' in nm(p) else setz(p,5 if 'Compressor' in nm(p) else 0)
    move(g,[-.1,0,4.8]); return out+g,tx,dict(cx=-.1,cy=.1,mt={'_23_blank_png_001':2048,'wings_main_png_001':1024,'landing-gears.png':512},eye=[.6,1.35,26.4],win=[2.9,.8,-11],root=[3.2,-1.6,8],yazi=[13.9,21.5,2.3],logo=[-26.6,7.2,5.3],bant=[-22.3,.62],fin=[3.3,-15,.9],pen=1)
def dev():
    pr,tx=fr('a380'); pr=dedupe(drop(pr,'^(gearbay|slot|slat\\d+$|bathtub|door\\dB)')); out=[]; tx['F-WWDD_png']=IM('A380-omega/blank.png')
    for p in pr:
        a=A(p); n=nm(p); t=p['tex'] or ''; m=p['mat']
        if t.startswith('F-WWDD'): setz(p,2 if re.match('vstab|rudder|Rudder',n) else np.where((np.abs(a[:,0])<1.1)&(a[:,1]>9.5)&(a[:,2]<-20),2,np.where(np.abs(a[:,0])>8,3,1)))
        elif t.startswith('wing') or t.startswith('tail'): setz(p,4)
        elif 'fan' in t: setz(p,5)
        elif t.startswith('extra'): setz(p,0 if not re.match('rim',n) else 5)
        elif t=='' : p['color']=[min(.8,c) for c in p['color'][:3]]+[1]; setz(p,5 if sum(p['color'][:3])<1.2 else 0)
        out.append(p)
    F=fg('A380-omega/a380.ac'); tx['landing-gears.png']=IM('A380-omega/landing-gears.png'); g=keep(F,'^(L|R|L2|R2|N)Gear|GearBase|GearComp|gear\\.hyd|Wheel')
    for p in g: p['node']='takim'; las(p) if 'Wheel' in nm(p) else setz(p,5 if 'Compressor' in nm(p) else 0)
    move(g,[.1,-1.5,34.6]); return out+g,tx,dict(cx=.1,cy=4.9,mt={'F-WWDD_png':2048,'landing-gears.png':512},eye=[.7,-.2,33.2],win=[3.6,-.4,-11],root=[4,-2.6,12],yazi=[18.9,27.5,1.4],logo=[-29.8,10.4,6.6],bant=[-23.5,.62],fin=[4.5,-14,1.1],pen=1)
def supersonik():
    pr=fg('Concorde/concorde.ac'); pr=drop(pr,'Flame|Reheat|HullInside|Cockpit|^O[FLR]|^Wheel$|Pillar|Tail(door|ram|strut|wheels)|Littledoor|ActuatingC|MainActuator|MainCylinder|Lmainram|Rmainram|Mainram'); tx={'concorde.png':IM('Concorde/concorde.png'),'concorde-window.png':IM('Concorde/concorde-window.png')}
    tx['concorde.png']=temiz(tx['concorde.png'],sat=50,white=250,rect=[(60,0,520,48),(130,90,700,360),(20,430,345,600)][:0]); a=np.array(tx['concorde.png']); 
    b=np.array(IM('Concorde/concorde.png').convert('RGB')); w=np.full_like(b,250); keepb=b.copy(); col=(cv2.cvtColor(b,cv2.COLOR_RGB2HSV)[...,1]>40); 
    for (x0,y0,x1,y1) in [(40,0,520,44),(130,90,460,172),(560,90,620,195),(420,290,560,380),(620,290,900,380),(20,440,345,600)]: keepb[y0:y1,x0:x1]=250
    tx['concorde.png']=Image.fromarray(keepb).convert('RGBA')
    for p in pr:
        a=A(p); n=nm(p); t=p['tex'] or ''
        if t.endswith('window.png') or n in('Cabin','Screen_1','Side','Front_1'): cam(p,8 if n=='Cabin' else 7)
        elif n in('Upperrudder','Lowerrudder'): setz(p,2)
        elif n=='Hull': setz(p,np.where((np.abs(a[:,0])<.55)&(a[:,1]>2.15)&(a[:,2]<-10),2,1))
        elif re.match('Nose|Screen|Front',n): setz(p,1)
        elif re.match('Wing|.*ailaron|.*doorclosed|Fs?ucd|Back',n): setz(p,4)
        elif re.match('Nozzle|Primary|Engine',n): setz(p,5); p['color']=[.22,.21,.2,1]
        if re.match('Fhub|Fram|Fstrut|Fwheels|LActuatingP|LMainP|LMainstrut|Lmain|Lpiston|RActuatingP|RMainP|RMainstrut|Rmain|Rpiston',n): p['node']='takim'; las(p) if 'wheels' in n else setz(p,5)
    return pr,tx,dict(cy=.6,eye=[.45,.9,22.9],win=[1.5,.75,-1],root=[1.5,-.9,7],yazi=[11,15,1.49],logo=[-24.6,4.6,2.5],bant=[-20.8,1.1],fin=[1.62,-9,.5],pen=1,mt={'concorde.png':2048})
def isjeti():
    pr,tx=fr('citation'); pr=drop(pr,'SpdBrk|inside|Frwhwell|Wwell|Aft_BaggageComp|fan(Medium|Slow)|beacon|reverserClamp'); tx['Lv2_png']=temiz(tx['Lv2_png'].resize((2048,2048),Image.LANCZOS),sat=40,white=200,dil=5); out=[]
    for p in pr:
        a=A(p); n=nm(p); m=p['mat']
        if m.startswith('glass') or re.match('Glass|Door_glass',n): cam(p,7 if n=='Glass' else 8)
        elif re.match('Fin|Rudder',n): setz(p,np.where(a[:,1]>1.75,2,1))
        elif re.match('Fuselage|Cabin_door|Front_B|Fr.*door|FrDoor|Aft_B',n): setz(p,1)
        elif re.match('(L|R)Engine$|Pylons',n): setz(p,3 if 'Engine' in n else 1)
        elif m.startswith('chrome'): met(p,(.8,.81,.83))
        elif m=='metal': setz(p,5)
        elif re.match('(L|R)H|Hstab',n): setz(p,4)
        out.append(p)
    g=fg('Citation/Citation-II.ac'); g=keep(g,'^gear\\.'); g=drop(g,'well|door|light|uplock|lock|ancors|fitting$'); 
    L=keep(g,'left'); Rr=keep(g,'gear\\.right'); N=keep(g,'gear\\.nose')
    rot(L,[0,0,1],90,[2.35,.03,0]); rot(Rr,[0,0,1],-90,[-2.35,.03,0]); rot(N,[1,0,0],96,[0,-.05,-1.72]); g=L+Rr+N
    for p in g: p['node']='takim'; p['tex']='Lv2.png'; las(p) if 'wheel' in nm(p) else setz(p,5); 
    for p in g: p['solid']='wheel' not in nm(p); p['color']=[.7,.71,.72,1]
    tx['Lv2.png']=tx['Lv2_png']; W=np.concatenate([p['p'] for p in out if nm(p)=='Fuselage']); FW=np.concatenate([q['p'] for q in fg('Citation/Citation-II.ac') if nm(q)=='engine.left.cowling']); E1=np.concatenate([p['p'] for p in out if nm(p)=='LEngine'])
    move(g,[0,E1[:,1].max()-FW[:,1].max(),E1[:,2].max()-FW[:,2].max()]); return out+g,tx,dict(cy=1.15,norm=.8,mt={'Lv2_png':2048,'Lv2.png':256},eye=[.35,.35,3.1],win=[.85,.3,-1.2],root=[.9,-.6,1],yazi=[2.85,3.95,0.2],logo=[-6.15,2.15,1.05],bant=[-4.2,.75],fin=[.68,-1.5,.35],cizgi=[-.42,-.28],pen=1)
def turboprop():
    pr,tx=fr('atr42'); pr=drop(pr,'cockpit_inside|fuselage_07[234]|^Gear|GearDr|MGear|NoWindows|wavefront'); tx['KFR_png_001']=IM('ATR-42-500/ATR-paintkit.png'); out=[]
    k=np.array(tx['KFR_png_001'].convert('RGB')); h=cv2.cvtColor(k,cv2.COLOR_RGB2HSV); k[(h[...,1]>60)]=255; k[880:925,1290:1400]=255; tx['KFR_png_001']=Image.fromarray(k).convert('RGBA')
    for p in pr:
        a=A(p); n=nm(p); m=p['mat']; t=p['tex'] or ''
        if n in('Prop1','Prop2'): p['node']='pervane'+('1' if a[0,0]>0 else '2'); p['color']=[.06,.06,.07,1]; setz(p,5)
        elif re.match('PropHold|prop$',n): p['node']='pervane'+('1' if a[0,0]>0 else '2'); p['color']=[.85,.85,.86,1]; p['solid']=True; setz(p,3)
        elif n=='Windows': cam(p,8)
        elif m=='ac3dmat11' : cam(p,7)
        elif re.match('VStab|Rudder|fuselage_019|Wing_00[23]',n): setz(p,np.where(a[:,1]>2.9,2,1))
        elif re.match('Nacelle|Misc_02[37]',n): setz(p,3)
        elif t.startswith('KFR'): setz(p,np.where((np.abs(a[:,0]-.1)<.45)&(a[:,1]>3.05)&(a[:,2]<-4),2,1))
        elif t.startswith('ATR'): setz(p,4)
        else: p['color']=[min(c,.8) for c in p['color'][:3]]+[1]; setz(p,4)
        out.append(p)
    g=fg('ATR-42-500/ATR_42-500.ac',ax='z'); g=keep(g,'^NoseGear$|MainWheels|MainStrut'); W2=keep(g,'MainWheels2'); import copy; W1=copy.deepcopy(W2)
    for p in W1: p['p'][:,0]*=-1; p['n'][:,0]*=-1; p['p']=p['p'].reshape(-1,3,3)[:,::-1].reshape(-1,3); p['n']=p['n'].reshape(-1,3,3)[:,::-1].reshape(-1,3); p['uv']=p['uv'].reshape(-1,3,2)[:,::-1].reshape(-1,2)
    if not keep(g,'MainWheels1'): g+=W1
    tx['ATR-W.png']=tx['ATR-W_png_001']
    for p in g: p['node']='takim'; p['color']=[.75,.76,.78,1]; las(p) if (p['tex'] and len(p['p'])//3 in(1168,343)) else setz(p,5)
    move(g,[.1,1.12,10.72]); 
    cx=.1; out.append(disk(-3.85,2.8,4.45,2.0,'pervane2')); out.append(disk(4.05,2.8,4.45,2.0,'pervane1')); 
    return out+g,tx,dict(cx=cx,cy=1.75,mt={'KFR_png_001':2048,'ATR-W_png_001':1024,'ATR-W.png':512},eye=[.4,.75,8.6],win=[1.4,.25,-3],root=[1.2,-1,6],yazi=[5,8,0.95],logo=[-9.5,3.0,2.1],bant=[-7.4,.7],fin=[1.5,-2.6,.5],cizgi=[-.75,-.58],pen=1)
def kargo():
    pr=fg('C-17/C-17.ac'); pr=drop(pr,'inner|CargoRamp2|NGWheelWell|^Gear|^box|Misc Body|strut H|newfuse|^disk$|Wing 1'); pr=dedupe(pr); im=IM('C-17/Blank.png'); tx={'C17':im}; 
    for p in pr:
        a=A(p); n=nm(p); p['tex']='C17'
        if n.startswith('Window'): cam(p,7)
        elif re.match('VStab|Rudder',n): setz(p,2)
        elif re.match('Engine\\d\\.(Cowl|TR)|Winglet',n): setz(p,3 if 'Winglet' in n else 10)
        elif re.match('Fuselage|Cargo|WingRoot|Antenna',n): setz(p,1)
        elif re.match('Engine.*Core|Fan',n): setz(p,5)
        elif re.match('(MainGear|NG).*(Strut|Tires)',n): p['node']='takim'; las(p) if 'Tires' in n else setz(p,5)
        elif re.match('(MainGear|NoseGear).*Dr',n): setz(p,1)
        else: setz(p,1)
    return pr,tx,dict(cy=.3,mt={'C17':2048},eye=[.6,1.4,23.6],win=[3.5,1,-2],root=[3.4,-2.2,9],yazi=[13.2,21.6,1.15],logo=[-20.4,7.4,4.6])
def savas():
    pr=fg('f16n/f16.ac'); pr=drop(pr,'Station|Logo|Flame|Inner$|Inside|Formation|Protector|Strobe|PosLight|^Rect$|Band|Chute$|antenna|Antennas|USAF|FanR|FanSp|^Box$'); im=IM('f16n/f16.png'); a=np.array(im.convert('RGB')); s=2048/900
    a[int(20*s):int(322*s),int(594*s):int(858*s)]=(166,168,178); im=sil(Image.fromarray(a),[[int(v*s) for v in r] for r in [(233,70,256,96),(150,186,176,212),(150,220,176,246),(264,198,336,230),(570,190,592,240),(492,430,510,446),(492,486,510,502),(650,596,672,622)]]); tx={'f16.png':im.convert('RGBA'),'nozzle-ring.png':IM('f16n/nozzle-ring.png')}
    for p in pr:
        n=nm(p); m=p['mat']
        if m.startswith('glass'): cam(p,7); p['color']=[.16,.13,.07,1]
        elif re.match('Tail|Rudder|RNLAF',n): setz(p,2); 
        elif re.match('Nozzle|Turbine|Fan|Poly',n): setz(p,5)
        elif re.search('Strut|Tire',n): p['node']='takim'; las(p) if 'Tire' in n else setz(p,5)
        else: setz(p,1)
    return pr,tx,dict(cy=.05,norm=.68,mt={'f16.png':2048},eye=[0,.95,3.6],win=[.35,.8,3],root=[.6,-.5,3],yazi=[1.2,3.4,.3],logo=[-5.85,2.05,1.1])
def egitim():
    pr=fg('c172p/c172-common.ac'); pr=drop(pr,'HotSpot|Hotspot|hotspot|glas_|_interior|Seat|Panel_|panel|glovebox|blocker|carpet|BeaconOff|courtesy|Antenna_VOR|VHFAnt|TieDown|^ELT|hinge|handle|landinglight$|taxilight$|Propeller\\.Fast|CowlPlugs|fuelvent|oil|Oil|PitotTube|wing_1C|fuelcomp|charniere|MarkerA|Transp|FuelCap|fuelport|landinglightcover'); tx={f:temiz(IM('c172p/'+f),sat=55,white=238,dil=5) if f!='lights.png' else IM('c172p/'+f) for f in('fuselage.png','wing.png','tail.png')}
    b=np.array(tx['fuselage.png'].convert('RGB')); o=np.array(IM('c172p/fuselage.png').convert('RGB')); s=2048/282   # sayfa küçük resmi ölçeği
    b[1350:1500,280:560]=238; b[320:400,1300:1600]=238; b[1440:1500,250:560]=238; tx['fuselage.png']=Image.fromarray(b).convert('RGBA')
    for p in pr:
        a=A(p); n=nm(p); m=p['mat']; t=p['tex'] or ''
        if re.match('glas$|leftwindow$|rightwindow$',n): cam(p,7); p['blend']=True; p['solid']=True; p['color']=[.06,.09,.12,.5]
        elif n in('Propeller',): p['node']='pervane1'; setz(p,5)
        elif n=='Spinner': p['node']='pervane1'; setz(p,3)
        elif re.match('vstab|rudder_1',n): setz(p,2)
        elif t=='wing.png': setz(p,4)
        elif t=='tail.png': setz(p,4)
        elif 'WheelStrut' in n or n=='Axle' : setz(p,5 if 'Nose' in n else 1)
        elif re.search('Wheel$|WheelBrake',n): las(p)
        elif m.startswith('jet-bl') or m.startswith('mat_ante'): p['color']=[.03,.03,.03,1]; p['solid']=True
        elif re.search('Nav|Beacon|light',n): setz(p,0)
        else: setz(p,1)
    pr.append(disk(0,-.04,1.83,.96,'pervane1')); return pr,tx,dict(cy=-.15,mt={'fuselage.png':2048,'wing.png':1024,'tail.png':1024},pivot={'pervane1':np.array([0,-.04,1.84]),'pervane1-disk':np.array([0,-.04,1.84])},eye=[.22,.42,-.1+.6],win=[.5,.35,.9],root=[.4,-.5,2],yazi=[-1.8,-.45,-.3],logo=[-3.12,.66,.7],cizgi=[-.1,-.02],bant=[-2.3,.75],fin=[.1,-.4,.09],kaynak=KAY)
def akrobasi():
    pr=fg('pittss1c/s1c.ac'); pr=drop(pr,'^$'); tx={}
    for p in pr:
        t=p['tex']
        if t and t not in tx:
            im=Image.open(R+'pittss1c/'+t).convert('RGB'); im=im.resize((im.width*2,im.height*2),Image.LANCZOS); b=os.path.basename(t)
            if re.match('topwing|bottomwing',b): im=Image.new('RGB',(16,16),(236,236,236))
            elif re.match('fuselage|tail|rudder|spats|struts',b): im=Image.new('RGB',(16,16),(236,236,236))
            tx[t]=im.convert('RGBA')
    for p in pr:
        a=A(p); n=nm(p); t=os.path.basename(p['tex'] or '')
        if n=='Propeller' or n=='PropHub': p['node']='pervane1'; setz(p,5 if n=='Propeller' else 3); p['solid']=True; p['color']=[.05,.05,.055,1] if n=='Propeller' else [.9,.9,.9,1]
        elif n=='PropDisk': p['skip']=1
        elif t.startswith('perspex') : cam(p); p['blend']=True; p['color']=[.1,.14,.18,.4]
        elif re.match('Rudder|Tailplane',n): setz(p,2)
        elif re.match('topwing|bottomwing',t): setz(p,11)
        elif re.match('tail',t) : setz(p,np.where(np.abs(a[:,0])>.7,3,1))
        elif re.match('fuselage|struts',t): setz(p,1)
        elif t.startswith('spats'): setz(p,3)
        elif re.match('tyres|wheel',t): las(p)
        elif t.startswith('cylinder') or t.startswith('radiator'): setz(p,5)
    pr=[p for p in pr if not p.get('skip')]; pr.append(disk(0,0,-.28,.71,'pervane1')); return pr,tx,dict(cy=-.05,pivot={'pervane1':np.array([0,0,-.28]),'pervane1-disk':np.array([0,0,-.28])},eye=[0,.52,-.15],win=[.3,.35,-.1],root=[.35,-.3,1.4],yazi=[-.95,.1,.2],logo=[-1.85,.4,.5],cizgi=[-.12,-.02],uc=[2.05,1.5,1.8])
def deniz():
    pr=fg('dhc6/dhc-6.ac')+fg('dhc6/floats.ac'); pr=drop(pr,'tiedown|interior|disk|LNDlight|strobe|sphere|longnose|SpinnerInterior|Rot$|float.fairing|^cylinder$|fuel.caps|aerial|wheel.fairing|landing_light'); tx={'paint2-R.png':temiz(IM('dhc6/P2-MFU.png'),sat=70,white=232,dil=5),'floats.png':IM('dhc6/floats.png')}
    b=np.array(tx['paint2-R.png'].convert('RGB')); k=2048/396; R4=lambda x0,y0,x1,y1:(slice(int(y0*k),int(y1*k)),slice(int(x0*k),int(x1*k)))
    for r in [(0,66,50,158),(345,0,396,96),(14,364,62,380),(250,80,275,87),(98,145,120,151),(296,374,300,380)]: b[R4(*r)]=232
    tx['paint2-R.png']=Image.fromarray(b).convert('RGBA')
    for p in pr:
        a=A(p); n=nm(p); m=p['mat']
        if m.startswith('glass') : cam(p,7 if 'beacon' not in n else 0)
        elif re.match('(L|R)prop\\.|Spinner',n): k2='1' if a[0,0]>0 else '2'; p['node']='pervane'+k2; setz(p,5 if 'prop' in n else 3)
        elif re.match('rudder',n): setz(p,2)
        elif re.match('fuselage|bluntnose|.*door|Baggage|RFdoor',n): setz(p,np.where((np.abs(a[:,0])<.3)&(a[:,1]>1.15)&(a[:,2]<-4),2,1))
        elif re.match('(R|L)HEngine|Engine',n): setz(p,3)
        elif re.match('Exhaust',n): setz(p,5); p['color']=[.3,.28,.26,1]; p['solid']=True
        elif p['tex']=='floats.png':
            if re.search('Wheel|Ram',n): p['node']='takim'; p['p']=p['p']-[0,.32,0]; las(p) if n.endswith('Wheel') else setz(p,5)
            else: setz(p,0)
        elif re.match('wings|L\\.|R\\.|Hstab|Elev|wingbrace',n): setz(p,4)
    for s,k in((1,'1'),(-1,'2')): pr.append(disk(2.85*s,1.02,2.65,1.28,'pervane'+k))
    pv={f'pervane{k}{d}':np.array([2.85*s,1.02,2.65]) for s,k in((1,'1'),(-1,'2')) for d in('','-disk')}
    return pr,tx,dict(cy=.1,pivot=pv,mt={'paint2-R.png':2048,'floats.png':1024},eye=[.35,.62,3.4],win=[.85,.35,1.2],root=[.8,-.7,3],yazi=[-2.75,-.75,.36],logo=[-6.5,2.3,1.5],bant=[-4.6,.75],fin=[.95,-2.2,.14],cizgi=[-.42,-.28])
def planor():
    pr,tx=fr('ask21')
    for p in pr:
        a=A(p); m=p['mat']; x=np.abs(a[:,0]-.17)
        if m.startswith('GLASS'): cam(p); p['blend']=True; p['color']=[.08,.12,.16,.5]
        elif p['tex']=='blank_png_001': setz(p,np.where((x<.25)&(a[:,1]>.95)&(a[:,2]<-2.6),2,1))
        elif m=='DefaultWhite': p['color']=[.9,.9,.9,1]; setz(p,np.where((x<.25)&(a[:,1]>.95)&(a[:,2]<-2.6),2,1))
        elif m=='DefaultWhite_000': setz(p,11)
        else: p['color']=[min(c,.7) for c in p['color'][:3]]+[1]
    return pr,tx,dict(cx=.17,cy=.75,mt={'blank_png_001':2048},eye=[0,.38,2.1],win=[.35,.35,1.6],root=[.3,-.2,1.5],yazi=[-2.65,-1.35,-.02],logo=[-3.68,.6,.52],uc=[7.7,7.1,7.35])
def helikopter():
    pr,tx=fr('heli'); pr=dedupe(drop(pr,'BigRadom|CargoHook|^IBF|multif|blurred|rotor_disc|^nosefl$|win_(L|R)_x|wirecutter|smallradom|buckle|windscreen$|reardoor_(L|R)$|searchlight|strobes|^Plane$')); t='WhiteDefault_png_001'; tx[t]=temiz(tx[t],sat=45,white=240,dil=5); out=[]
    for p in pr:
        a=A(p); n=nm(p); m=p['mat']
        if m.startswith('glas'): cam(p); p['color']=[.05,.08,.1,1]
        elif re.match('blade|rotorcap|Flexbeam|mastand|pitchlink|scissor|Cylinder',n): p['node']='rotor'; p['tex']=None; p['color']=[.1,.1,.11,1] if not re.match('rotorcap',n) else [.75,.76,.78,1]; setz(p,5)
        elif n=='Tblade': p['node']='kuyruk'; setz(p,5)
        elif n=='fuselage': setz(p,np.where(a[:,2]<-5.7,np.where(a[:,1]>2.45,2,3),1))
        elif n=='longskid_floats': p['color']=[.12,.12,.13,1]; p['solid']=True; setz(p,5)
        elif m.startswith('fuselage_0'): setz(p,5)
        elif m=='Black': p['color']=[.02,.02,.02,1]
        else: setz(p,1)
        out.append(p)
    cx=.05; out.append(disk(.05,3.1,-1.05,5.05,'rotor','y',.05)); return out,tx,dict(cx=cx,cy=1.6,mt={t:2048},pivot={'rotor':np.array([.05,3.1,-1.05]),'rotor-disk':np.array([.05,3.1,-1.05])},eksen={'rotor':'y','kuyruk':'x'},eye=[.3,.2,1.0+2.2],win=[.9,.1,2.2],root=[.5,-.9,3.4],yazi=[-2.1,-.6,.34],logo=[-4.5,1.45,.9],cizgi=[-.62,-.45])
if __name__=='__main__':
    ids=sys.argv[1].split(',') if len(sys.argv)>1 else ['dargovde','genisgovde','dev','supersonik','isjeti','turboprop','kargo','savas','egitim','akrobasi','deniz','planor','helikopter']
    f=KK+'/modeller/ucak_meta.json'; M=json.load(open(f)) if os.path.exists(f) else {}
    for i in ids: pr,tx,cfg=globals()[i](); cfg.setdefault('kaynak',KAY); M[i]=yaz(i,pr,tx,cfg); json.dump(M,open(f,'w'))
