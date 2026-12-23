from ucaklar import *
for i in sys.argv[1].split(','):
    pr,tx,c=globals()[i]()
    for p in pr: 'z' in p or setz(p,0)
    al=np.concatenate([p['p'] for p in pr if p.get('node','govde')=='govde']); cz=(al[:,2].min()+al[:,2].max())/2; off=np.array([c.get('cx',0),c['cy'],cz])
    q=np.concatenate([p['p'] for p in pr if np.any(p['z']==1)]); 
    zc=np.concatenate([p['z'] for p in pr if np.any(p['z']==1)]); t=(q-off).reshape(-1,3,3); t=t[zc.reshape(-1,3)[:,0]==1]
    # yan görünüş yüksekliği: üçgenleri z dilimlerinde örnekle
    print('==',i,'z',round(al[:,2].min()-cz,2),round(al[:,2].max()-cz,2)); L=al[:,2].max()-cz
    zs=np.linspace(-L*.95,L*.95,15); o=[]
    for z in zs:
        m=(t[...,2].min(1)<=z)&(t[...,2].max(1)>=z)&(np.abs(t[...,0]).max(1)<L*.35); 
        if m.any():
            w=t[m]; yy=[]; xx=[]
            for a,b in((0,1),(1,2),(2,0)):
                A0,B0=w[:,a],w[:,b]; k=(A0[:,2]-z)*(B0[:,2]-z)<0; f=((z-A0[k,2])/(B0[k,2]-A0[k,2]))[:,None]; P=A0[k]+(B0[k]-A0[k])*f; yy+=P[:,1].tolist(); xx+=np.abs(P[:,0]).tolist()
            if yy: yy=np.array(yy); xx=np.array(xx); wide=yy[xx>xx.max()*.75]; o.append(f'{z:.2f}: y {yy.min():.2f}..{yy.max():.2f} genis {np.median(wide):.2f} x {xx.max():.2f}')
    print(' | '.join(o))
    f=np.concatenate([p['p'] for p in pr if np.any(p['z']==2)] or [np.zeros((3,3))])-off; print('  kuyruk',f.min(0).round(2),f.max(0).round(2))
