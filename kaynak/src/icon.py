from playwright.sync_api import sync_playwright
import json
import os; BURA=os.path.dirname(os.path.abspath(__file__)); DEPO=os.path.normpath(BURA+'/../..')
_s=open(BURA+'/logolar.js').read(); L=json.loads(_s[_s.index('const LOGO=')+11:].strip().rstrip(';'))['1']; b=L['mb']; k=58/max(b[2]-b[0],b[3]-b[1]); tx=50-k*(b[0]+b[2])/2; ty=50-k*(b[1]+b[3])/2
yol=''.join(f'<path d="{d}" fill="#fff" fill-rule="{"nonzero" if c.endswith("+") else "evenodd"}"/>' for d,c in L['mark'])
svg=lambda s:f'''<body style="margin:0"><svg width="{s}" height="{s}" viewBox="0 0 100 100" style="display:block"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#128a62"/><stop offset="1" stop-color="#0a5139"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><g transform="translate({tx} {ty}) scale({k})">{yol}</g></svg>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for s in (180,192,512):
        g=b.new_page(viewport={'width':s,'height':s}); g.set_content(svg(s)); g.screenshot(path=f'{DEPO}/ikon-{s}.png')
    b.close()
