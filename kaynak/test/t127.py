# Canlı izleme. t127.py akis → "sorunsuz 34"; ARA=1 ile ara sunucu varmış gibi → "sorunsuz 36"; t127.py bak → iz_bak.png; t127.py olc (VERI=<4 sn'lik kayıt, jsonl>) gerçek uçaklarda sapmayı ölçer
from harness import *
import harness
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
AR=bool(os.environ.get('ARA')); SN=6 if AR else 15
OPT=("window.ARA_SUNUCU='https://ara.test';" if AR else '')+"localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'2',yer:'0',tod:'gun',hava:'0',tel:'0'}));"
G=harness.GERCEK; t0=time.time(); durum={'yok':False}
def ucak():   # IST'e giden, 450 kt hızla düz uçan uydurma uçak
    s=time.time()-t0; la=44.5-s*231.5*.5/111195; lo=24.5+s*231.5*.866/111195/.7133
    return [] if durum['yok'] else [{'hex':'hDEN1A','flight':'DEN1A ','t':'B738','lat':la,'lon':lo,'alt_baro':36000,'gs':450,'track':120,'baro_rate':0,'seen_pos':1}]+[{'hex':'hK%d'%i,'flight':'DEN%dB'%i,'t':'A320','lat':la+.2*i,'lon':lo,'alt_baro':30000,'gs':400,'track':90,'baro_rate':0,'seen_pos':2} for i in (1,2,3,4)]
G['uc']=ucak; G['rota']={'DEN1A':'EHAM-LTFM'}
# Uydurma gerçek uçuş: iki dönüş, alçalma, yavaşlama, piste hizalanma. Saat hızlandırılır; istekler sahte ağdan o anın noktasını alır.
SIM="""async ({iz,hak,sn,id,dur})=>{
  W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const pn=window.__pn||(window.__pn=performance.now.bind(performance)); let k=Math.max(pn(),performance.now()); performance.now=()=>k; const bas=k; GER.hak=hak; GER.son=RDR.tt=UCK.av=-1e9; RDR.dur=0; RDR.tl=0; let n=0, son=-1e9, enAz=1e9;
  const gercek=t=>{ const s=clamp((t-bas)/1e3,0,iz.length-1), i=Math.min(iz.length-2,Math.floor(s)), u=s-i, a=iz[i], b=iz[i+1]; return {lat:a[0]+(b[0]-a[0])*u,lon:a[1]+(b[1]-a[1])*u,h:a[2]+(b[2]-a[2])*u,v:a[3]+(b[3]-a[3])*u,y:a[4],vs:a[5],yer:a[6]||0}; };
  const f0=window.__f||(window.__f=window.fetch); window.fetch=(u,o)=>{ if (!/avioadsb.org|ara.test/.test(u)) return f0(u,o); n++; enAz=Math.min(enAz,k-son); son=k; const g=gercek(k-1000); return Promise.resolve(new Response(JSON.stringify({ac:g.yok?[]:[{hex:id,lat:g.lat*R2D,lon:g.lon*R2D,alt_baro:g.yer?'ground':g.h/.3048,gs:g.v/.51444,track:g.y*R2D,baro_rate:g.vs/.00508,seen_pos:1}]}),{headers:{'X-RateLimit-Remaining':String(Math.max(0,hak-n))}})); };
  const E=[], H=[], Y=[], R=[]; let ph=F.hdg, sat=null, s=0, sic=0, bitti=null, deg=null, enDik=0, sonAc=true; const tk={n:0,sap:0,yv:0,yazi:''};
  for (;s<sn*20;s++) { k+=50; const p={lat:F.lat,lon:F.lon}, h1=F.alt; { const z=F.alt-F.gs<3e3&&dist(F,F.to)<2e4?flatAt(F,0,true):undefined; F.gNow=z!==undefined?z:F.ger?.pist&&F.left<9e3?F.plan.el:Math.max(0,F.to.el||0); } const yr=F.ground, vs0=F.vs, le=F.left, h0=F.hdg; step(.05); if (gzYr()) { tk.n++; if (tk.n>200) tk.sap=Math.max(tk.sap,dist(F,gercek(GZ.t))); tk.yv=Math.max(tk.yv,Math.abs(wrap(F.hdg-h0))/.05); if (tk.n===300) { hud(); tk.yazi=$('pD').textContent; } if (dur&&tk.n>dur) break; } if (F.ground&&!yr) deg={canli:gzAcik(),vs:F.vs,sink:F.sink,al:F.plan.r?rwAlong():0,yan:F.plan.r?Math.abs(V2.cr(F.plan.r.u,V2.sub(toM(F.plan.I.a,F),F.plan.r.A))):0,v:F.v,s:s/20,yaw:Math.abs(wrap(F.hdg-F.plan.hdg)),gp:F.gp,sicAl:enDik}; if (F.left<4000&&!F.ground) { enDik=Math.max(enDik,Math.abs(F.alt-h1)/.05); sonAc=sonAc&&gzAcik(); } if (F.over) break; gzTick(); if (GZ&&GZ.yuk) await new Promise(r=>setTimeout(r)); if (!gzAcik()) { bitti=bitti||[s/20,F.phase,$('toast').textContent,dist(F,F.to),F.alt]; break; }
    { const z=dist(p,F)/.05-F.v; if (z>sic) { sic=z; sat=[s/20,GZ.x,GZ.y,GZ.wx,GZ.wy,k-gzGec()-GZ.t,GZ.N.map(q=>(q.t-GZ.t)|0)]; } } if (s%20===0&&s>1200&&!F.ground) { const g=gercek(k-gzGec()); E.push(dist(F,g)); H.push(Math.abs(F.alt-g.h)); Y.push(Math.abs(wrap(F.hdg-g.y))*R2D); R.push(Math.abs(F.roll)*R2D); } }
  const q=(L,o)=>{ const x=[...L].sort((a,b)=>a-b); return x.length?Math.round(x[Math.floor(x.length*o)]*10)/10:null; };
  return {n,enAz,sn:s/20,yer:[q(E,.5),q(E,.95),q(E,.999)],yuk:[q(H,.5),q(H,.95)],yon:[q(Y,.5),q(Y,.95)],yat:[q(R,.5),q(R,.95),q(R,1-1e-6)],sic:Math.round(sic),sat,bitti,deg,sonAc,enDik,tk,over:!!F.over,evre:F.phase};
}"""
UYDUR="""async v=>{ await apInfo(F.to); apGround(info(F.to)); const r=info(F.to).rws.slice().sort((a,b)=>b.len-a.len)[0], e=dest(frM(info(F.to).a,r.A),r.hdg+Math.PI/2,window.__yan||0), M=(m,y)=>dest(e,y,m), h=r.hdg, B=[M(15e3,h+Math.PI),M(2.4e4,h+Math.PI),M(9e4,h+Math.PI-.9),M(v,h+Math.PI-.5)]; let p={...B[3]}, i=2, y=course(p,B[2]), V=230, a=11000, L=[];
  for (let s=0;s<9e3;s++) { const f=i>=0?B[i]:e, u=dist(p,e), hv=u<4e4?80:u<1.2e5?140:230, he=Math.min(11000,Math.max(60,u*.052)), w=clamp(wrap(course(p,f)-y),-.035*150/V-.004,.035*150/V+.004); V+=clamp(hv-V,-.6,.6); const vs=clamp(he-a,-12,8); L.push([p.lat,p.lon,a,V,y,vs]); y+=w; a+=vs; p=dest(p,y,V); if (i>=0&&dist(p,f)<V*22) i--; if (dist(p,B[0])<200||u<14e3) break; }
  /* son yaklaşma 3 derece, 70 m/s, eksenden 12 m sağda, yükseklik 15 m fazla bildirilir; sonra koşu ve çıkış */
  const pas=window.__pas, el=lerp(r.hA,r.hB,.1), son=dist(p,e); for (let x=-son,s=0,V=L[L.length-1][3],yn=12,yo=h;s<900;s++) { const yer=x>400&&!pas; V+=clamp((yer?(x>1500?9:25):70)-V,yer?-1.9:-.6,.6); if (x>1500&&!pas) { yn+=V*.45; yo=h+.47; } x+=V; const q=dest(dest(e,h,x),h+Math.PI/2,yn), ga=pas&&x>-900; a=ga?a+10:Math.max(el,el+(400-x)*.0524+15); L.push([q.lat,q.lon,yer?el:a,V,yo,ga?10:yer?0:-V*.0524,yer?1:0]); if (yn>250||x>9e3) break; }
  /* taksi: pistten uzaklaşır, koşut yolda geri döner, durur */
  if (!pas&&window.__tak!==0) { let q=L[L.length-1], p={lat:q[0],lon:q[1]}, y=q[4]; for (let s=0;s<330;s++) { const hd=s<18?h+Math.PI/2:h+Math.PI, V=s<110?9:0; y=wrap(y+clamp(wrap(hd-y),-.12,.12)*(V?1:0)); p=dest(p,y,V); L.push([p.lat,p.lon,el,V,h,0,1]); } } return L; }"""
KUR="L=>{ if (!window.__tt) { window.__tt=toast; const J=info(F.to); if (J&&!shown.includes(J)) shown.push(J); toast=(a,b)=>{ window.__ts=(window.__ts||'')+a; __tt(a,b); }; } window.__ts=''; const g=L[0]; Object.assign(F,{lat:g[0],lon:g[1],alt:g[2],v:g[3],hdg:g[4],phase:'nav',auto:true,ground:false,landed:false}); F.ger.pist=null; GZ=null; }"
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.set_default_timeout(45000)
    g.tap('#bGercek'); g.wait_for_selector('#gercekL [data-i="0"]'); g.wait_for_timeout(500); g.tap('#gercekL [data-i="0"]'); g.wait_for_function("F&&F.model&&GZ")
    if mod=='olc':
        X={}
        for l in open(os.environ['VERI']):
            t,A=json.loads(l)
            for a in A:
                if a['alt_baro'] is None or a['gs'] is None or a['track'] is None: continue
                X.setdefault((a['hex'],a['flight'],a['t']),[]).append((t-(a['seen_pos'] or 0),a))
        D=math.pi/180; top=[]
        for (hx,f,ty),L in sorted(X.items(),key=lambda q:-len(q[1])):
            L=[q for i,q in enumerate(L) if i==0 or q[0]>L[i-1][0]+.5]; H=[q for q in L if q[1]['alt_baro']!='ground']
            if len(H)<60 or max(q[1]['alt_baro'] for q in H)<3000: continue
            S=[]; j=0; s=H[0][0]
            while s<H[-1][0]:
                while H[j+1][0]<s: j+=1
                A,B=H[j],H[j+1]; u=(s-A[0])/(B[0]-A[0]); a,c=A[1],B[1]; m=lambda k:(a[k]or 0)+((c[k]or 0)-(a[k]or 0))*u
                S.append([m('lat')*D,m('lon')*D,m('alt_baro')*.3048,m('gs')*.51444,a['track']*D,(a['baro_rate']or 0)*.00508]); s+=1
            E("c=>{ F.to=byCode.get(c); }",'IST' if os.environ.get('UZAK') else 'AMS'); E(KUR,S); E("()=>{ const g=0; GZ=null; }"); E("L=>{ const s=L[0]; gzBaslat({id:F.ger.id,t:performance.now(),lat:s[0],lon:s[1],h:s[2],v:s[3],y:s[4],vs:s[5]}); GZ.bi=1; }",S)
            r=E(SIM,{'iz':S,'hak':int(os.environ.get('HAK','90')),'sn':len(S)-20,'id':'hDEN1A'}); print(f,ty,len(S),r,flush=True); top.append(r['yer'][1] or 0)
            if len(top)>=10: break
        print('ucak',len(top),'%95 sapma ortalama',sum(top)/max(1,len(top)))
    elif mod=='bak':
        g.wait_for_timeout(9000); g.screenshot(path='tg.png'); I=[Image.open('tg.png').convert('RGB')]; g.tap('#bWarp'); g.wait_for_timeout(300); g.screenshot(path='tg.png'); I.append(Image.open('tg.png').convert('RGB')); g.set_viewport_size({'width':734,'height':343}); g.wait_for_timeout(1500); g.screenshot(path='tg.png'); I.append(Image.open('tg.png').convert('RGB'))
        S=Image.new('RGB',(sum(i.width for i in I),max(i.height for i in I))); x=0
        for i in I: S.paste(i,(x,0)); x+=i.width
        S.save('iz_bak.png')
    else:
        r=E("({iz:gzAcik(),w:F.warp,a:F.auto,h:F.hdg*R2D,alt:F.alt,mx:maxWarp()})"); T('izleme kendiliginden baslar',r['iz'] and r['w']==1 and r['a'] and r['mx']==1,r); n=len(G['istek'])
        g.wait_for_timeout(4000); T('yazi',E("$('bWarp').innerText.includes('canlı, %d sn')"%SN),E("$('bWarp').innerText")); d=E("dist(F,gzYer(GZ.N,GZ.t))+Math.abs(performance.now()-gzGec()-GZ.t)/20"); T('15 sn geride',d<400,d); E("GZ.don=1"); g.wait_for_function("GZ.N.length>1",timeout=25000); T('yeni nokta',len(G['istek'])>n,G['istek'][n:]); T('duz ucus kaymaz',E("Math.hypot(GZ.x,GZ.y)<400"),E("[GZ.x,GZ.y,GZ.h,F.roll]")); T('duzde seyrek',(E("gzAra()")==20 if AR else 60<=E("gzAra()")<=130),E("gzAra()"))
        E("apTus()"); T('kumanda alininca izleme durur',E("!gzAcik()&&!F.auto&&!!GZ.elle")); E("GER.son=RDR.tt=UCK.av=performance.now()-11e3;apTus()"); g.wait_for_function("gzAcik()"); T('otopilot acilinca izler',True)
        g.tap('#bWarp'); g.tap('#warps [data-w="5"]'); T('zaman hizlaninca izleme durur',E("!gzAcik()&&F.warp===5&&F.phase==='nav'")); g.wait_for_timeout(1500); E("GER.son=RDR.tt=UCK.av=performance.now()-11e3"); g.tap('#bWarp'); g.tap('#warps [data-w=canli]'); g.wait_for_function("gzAcik()"); T('Canli geri getirir',E("F.warp===1"))
        E("()=>{ const q=dest(F,F.hdg+1.5,6e4); F.auto=false; GZ.ac=0; GZ.elle=1; F.lat=q.lat; F.lon=q.lon; GER.son=RDR.tt=UCK.av=performance.now()-11e3; setAuto(true); }"); g.wait_for_function("/uzaktasın/.test($('toast').textContent)"); T('uzaktayken sicramaz',E("!gzAcik()&&F.auto"),E("$('toast').textContent")); E("GER.son=RDR.tt=UCK.av=performance.now()-11e3;gzDon()"); g.wait_for_function("gzAcik()&&!GZ.at&&dist(F,gzYer(GZ.N,GZ.t))<1500"); T('istenince yanina atlar',True)
        E("F.paused=true"); g.wait_for_timeout(1500); E("()=>{ GZ.t-=6e4; F.paused=false; }"); g.wait_for_function("Math.abs(performance.now()-gzGec()-GZ.t)<3000&&!GZ.at"); T('mola sonrasi simdiye doner',True)
        E("ucusYaz()"); T('kayit',E("ucusOku().ger.ad==='DEN1A'"))
        L=E(UYDUR,260e3); E(KUR,L); E("L=>{ const s=L[0]; gzBaslat({id:F.ger.id,t:performance.now(),lat:s[0],lon:s[1],h:s[2],v:s[3],y:s[4],vs:s[5]}); GZ.bi=1; }",L)
        r=E(SIM,{'iz':L,'hak':100,'sn':len(L)+200,'id':'hDEN1A'}); d=r['deg'] or {}; T('inis canli',r['sonAc'] and d.get('canli'),r); T('yumusak ve pist ekseninde',d and .2<d['sink']<2.2 and 150<d['al']<1100 and d['yan']<4 and d['yaw']<.05 and d['gp']==1 and r['enDik']<12,d); t=r['tk']; T('kosu ve taksi canli, durunca varis' if AR else 'kosu canli, hak bitince park',(r['over'] and r['evre']=='stand' and t['n']>1500 if AR else r['bitti'] and 'otopilot' in r['bitti'][2]) and t['sap']<15 and t['yv']<.6 and (not AR or 'canlı' in t['yazi']),[r['bitti'],t]); T('sapma',r['yer'][0]<60 and r['yer'][1]<700); T('yukseklik ve yon',r['yuk'][1]<150 and r['yon'][1]<12); T('hak yeter',r['enAz']>=2800 if AR else r['n']<=94 and r['enAz']>=10400,[r['n'],r['enAz']]); T('sicrama yok',r['sic']<80,r['sic'])
        r=E("""()=>{ let j=0; for (;j<60000&&!F.over;j++) { const g=flatAt(F,0,true); F.gNow=g!==undefined?g:F.to.el; step(.05); } return [!!F.landed,!!F.crash,dist(F,F.to)]; }"""); T('park eder',r[0] and not r[1] and r[2]<5000,r)
        def yeni(iz,hak,dur=0): E("()=>{ F.over=F.paused=false; $('card').hidden=true; F.gp=F.gc=0; F.v=200; F.path=null; F.tx=null; }"); E(KUR,iz); E("L=>{ const s=L[0]; gzBaslat({id:F.ger.id,t:performance.now(),lat:s[0],lon:s[1],h:s[2],v:s[3],y:s[4],vs:s[5]}); GZ.bi=1; }",iz); return E(SIM,{'iz':iz,'hak':hak,'sn':len(iz),'id':'hDEN1A','dur':dur})
        K2=L[-1100:]; KOS="()=>{ for (let j=0;j<40000&&!F.over;j++) { const g=flatAt(F,0,true); F.gNow=g!==undefined?g:F.to.el; step(.05); } return !!F.over; }"
        r=yeni(K2,200,500); E('apTus()'); x=E('[F.auto,gzAcik(),F.phase]'); E('apTus()'); y=E('[gzAcik(),F.phase,!!F.path,!!F.over]'); T('takside kumanda alinir',r['tk']['n']>500 and x==[False,False,'yer'] and not y[0] and (y[3] or y[1:3]==['taksi',True]),[r['tk'],x,y])
        r=yeni(K2,200,500); E('skip()'); x=E('[gzAcik(),F.over||F.phase==="taksi"&&!!F.path]'); T('taksiyi atla',x[1] and not x[0] and E(KOS),x)
        r=yeni(K2,200,500); E('()=>{ const k=performance.now(); for (const q of GZ.N) q.t-=12e4; GZ.t=GZ.N.at(-1).t; step(.05); }'); x=E('[gzAcik(),F.over||F.phase==="taksi"&&!!F.path,$("toast").textContent]'); T('takside sinyal kesilince otopilot',x[1] and not x[0] and E(KOS),x)
        r=yeni(L,40); T('az hakla da inise yeter',r['deg'] and r['deg']['canli'] and (AR or r['n']<=36),r)
        r=yeni(L,8); T('hak bitince otopilot',AR and r['deg'] and r['deg']['canli'] or r['bitti'] and 'hakkı' in r['bitti'][2] and r['bitti'][1]=='nav',r['bitti'])
        E('()=>{ window.__pas=1; }'); P2=E(UYDUR,1e5); r=yeni(P2,200); T('pas gecerse izlemeyi surdurur',not r['deg'] and 'pas geçti' in E('window.__ts'),[r['bitti'],E('[F.alt,gzAcik(),!!F.ger.pist,F.left,GZ.w,GZ.fl,GZ.N.at(-1).vs,window.__ts]')])
        E('()=>{ window.__pas=0; window.__yan=300; }'); r=yeni(E(UYDUR,1e5),200); d=r['deg'] or {}; x=E("()=>{ const I=info(F.to), r=I.rws[0]; return Math.abs(V2.cr(r.u,V2.sub(toM(I.a,F),r.A))); }"); T('haritada olmayan yan piste canli iner',d.get('canli') and .2<d['sink']<2.2 and r['tk']['n']>400 and x>270 and 'pas geçti' not in E('window.__ts'),[x,d,r['bitti'],E('window.__ts')]); E('()=>{ window.__yan=0; }')
        r=E("async()=>{ const a=F.to, I=info(a), r0=I.rws[0], n=[-r0.u[1],r0.u[0]], es=osmRaw; osmRaw=async()=>[0,300].map(y=>({c:'runway',t:2,ref:'',p:[V2.add(r0.A,n,y),V2.add(r0.B,n,y)]})); I.eksik=1; I.yt=0; F.ground=false; F.phase='nav'; await apYenile(a); osmRaw=es; const J=info(a); return [J!==I,J.rws.length===2,!J.eksik,shown.includes(J),!shown.includes(I),FLAT.filter(z=>z.a===a).length===1,F.plan.I===J||F.plan.r===undefined||J.rws.includes(F.plan.r)]; }"); T('gec gelen harita pistleri yeniler',all(r),r)
        K=L[:200]+[[*L[200],1]]*200; r=yeni(K,100); T('baska yere inerse',r['bitti'] and 'başka' in r['bitti'][2],r['bitti'])
        E("GZ.ac=1;GZ.yok=3;GZ.N[GZ.N.length-1].t=performance.now()-7e4;GER.hak=90"); E("for (let i=0;i<13;i++) gzTick()"); T('sinyal kaybolunca otopilot',E("!gzAcik()&&/sinyali/.test($('toast').textContent)"),E("$('toast').textContent"))
        if AR:
            G['arabozuk']=True; G['istek'].clear(); r=E("""async()=>{ window.fetch=window.__f; UCK.av=-1e9; RDR.dur=0; const o=[]; for (let i=0;i<3;i++) o.push(await uckIste('hex/hDEN1A').then(q=>q.j.ac.length,e=>e.message)); return [o,araVar(),gzGec()]; }"""); T('ara sunucu susunca yedek kaynak',r[0][0]!=1 and r[0][2]>=1 and not r[1] and r[2]==15000 and 'avioadsb' in G['istek'][-1],r)
            T('yukseklik deniz seviyesinden',abs(E("gzYuk({alt_baro:1000,alt_geom:1500,lat:41,lon:29})-(1500*.3048-geoidAt(41*D2R,29*D2R))"))<1 and abs(E("gzYuk({alt_baro:36000,alt_geom:37000,lat:41,lon:29})")-10972.8)<.1)
        E("goHome()"); T('ana ekran',E("!F")); T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
