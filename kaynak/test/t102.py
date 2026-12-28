# Harita kaynak yazısı alttaki tuşlara ve göstergelere binmesin (telefon, tablet, yatay ve dikey; Takip ve Kokpit)
from harness import *
import sys
TOD=sys.argv[1] if len(sys.argv)>1 else 'gece'   # gece kaynak yazısı daha uzun
MOCK=open('mock.js').read()
JS="""()=>{ const R=q=>[...document.querySelectorAll(q)].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height), k=R('#credits')[0], son=[];
 const bin=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
 for(const q of ['#acts button','#stick','#thr','#inst','#bTeker','#bEgim']) for(const r of R(q)) if(bin(k,r)) son.push('kaynak/'+q);
 for(const r of R('#acts button')) for(const i of R('#inst')) if(bin(i,r)) son.push('gosterge/tus');
 for(const r of R('#acts button')) { for(const i of R('#thr')) if(bin(i,r)) son.push('gaz/tus');
  for(const i of R('#stick')){ const x=(i.left+i.right)/2,y=(i.top+i.bottom)/2; if(Math.hypot(x-clamp(x,r.left,r.right),y-clamp(y,r.top,r.bottom))<i.width/2-1) son.push('kol/tus'); } }   // kol daire
 for(const r of R('#bIsik')) for(const q of ['#bEgim','#bMenu','#miniBox','#bTeker','#acts button']) for(const i of R(q)) if(bin(i,r)) son.push('isik/'+q);
 const c=document.getElementById('credits'); if(c.textContent.length<60) son.push('kaynak yazisi eksik');
 return [k.height|0, c.scrollWidth>c.clientWidth+1, [...new Set(son)].join(' ')] }"""
hata=0
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',tod:'%s'}))"%TOD); g.evaluate('()=>{'+MOCK+'}')
    g.evaluate("sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='dargovde');sel.mode='pist';startFlight(sel.from,sel.to,sel.plane,sel.mode)"); g.wait_for_timeout(5000)
    for v in (0,1):
        g.evaluate(f"setAuto(false);F.paused=true;setView({v})"); v and g.wait_for_function('KOK.mhazir'); g.wait_for_timeout(2500); v and print('isik tusu gorunur',g.evaluate("!$('bIsik').hidden"))
        for w,h in [(568,320),(667,375),(844,390),(932,430),(320,568),(375,667),(390,844),(430,932),(744,1133),(820,1180),(1180,820),(1024,768),(911,703)]:
            g.set_viewport_size({'width':w,'height':h}); g.evaluate("v=>v?document.documentElement.style.setProperty('--sb','20px'):document.documentElement.style.removeProperty('--sb')",w==911); g.wait_for_timeout(500); g.evaluate("()=>{const s=$('bSkip');s.hidden=false;s.firstChild.textContent='Yaklaşmaya'}"); r=g.evaluate(JS); hata+=bool(r[2]) or r[1]; print(['Takip','Kokpit'][v],f'{w}x{h}','yazi',r[0],'px','kesik' if r[1] else 'tam',r[2] or 'tamam')
            if (w,h) in((390,844),(320,568),(744,1133),(844,390),(911,703)): g.screenshot(path=f'c{TOD}{v}_{w}.png')
    g.evaluate('goHome()'); g.set_viewport_size({'width':390,'height':844}); g.wait_for_timeout(1500); g.screenshot(path='c_ana.png')
    b.close()
print('cakisma',hata)
