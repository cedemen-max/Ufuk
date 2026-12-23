from yollar import *
import sys,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
HTML='''<!doctype html><body style="margin:0;background:#9db4c6"><canvas id=c></canvas><script type="importmap">{"imports":{"three":"/npm/node_modules/three/build/three.module.js","three/addons/":"/npm/node_modules/three/examples/jsm/"}}</script><script type=module>
import * as T from 'three'; import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'; import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const r=new T.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true}); window.go=async(f,views,w,h)=>{ r.setSize(w*views.length,h); r.setScissorTest(true); r.toneMapping=T.ACESFilmicToneMapping; const s=new T.Scene(); s.background=new T.Color('#9db4c6'); const pm=new T.PMREMGenerator(r); s.environment=pm.fromScene(new RoomEnvironment()).texture; s.environmentIntensity=.6; const l=new T.DirectionalLight('#fff',2.6); s.add(l); s.add(l.target);
 const g=await new GLTFLoader().loadAsync(f); s.add(g.scene); const b=new T.Box3().setFromObject(g.scene), C=b.getCenter(new T.Vector3()), S=b.getSize(new T.Vector3()).length(); 
 views.forEach(([a,e,d,tx,ty,tz],i)=>{ const cam=new T.PerspectiveCamera(30,w/h,.1,1000), t=new T.Vector3(C.x+(tx||0)*S,C.y+(ty||0)*S,C.z+(tz||0)*S), A=a*Math.PI/180,E=e*Math.PI/180; cam.position.set(t.x+Math.sin(A)*Math.cos(E)*S*d,t.y+Math.sin(E)*S*d,t.z+Math.cos(A)*Math.cos(E)*S*d); cam.lookAt(t); l.position.copy(cam.position).add(new T.Vector3(S*.3,S,0)); l.target.position.copy(t); r.setViewport(i*w,0,w,h); r.setScissor(i*w,0,w,h); r.render(s,cam); }); return [b.min.toArray(),b.max.toArray()].map(v=>v.map(x=>+x.toFixed(2))); }; window.ok=1;
</script>'''
os.makedirs(GECICI,exist_ok=True); open(GECICI+'/bak.html','w').write(HTML)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def run(jobs,w=420,h=300):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/')); threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':1800,'height':900}); g.on('pageerror',lambda e:print('ERR',str(e)[:300])); g.goto(f'http://127.0.0.1:{srv.server_port}/bak.html'); g.wait_for_function('window.ok')
        for f,views,out in jobs:
            try: print(os.path.basename(f),g.evaluate('([f,v,w,h])=>go(f,v,w,h)',['/'+os.path.relpath(f,'/'),views,w,h])); g.locator('#c').screenshot(path=out)
            except Exception as e: print(f,'HATA',str(e)[:200])
        b.close(); srv.shutdown()
