from harness import *
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=780,block=True,url='https://demo.test/',touch=True); g.wait_for_timeout(2500); g.evaluate("document.querySelector('#fly').click()"); g.wait_for_timeout(9000); g.screenshot(path='y0.png'); print(g.evaluate("[live,F&&F.phase,!!F.model&&!!F.model._gercek]")); b.close()
