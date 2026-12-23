/* test: gerçekçi sahte OSM havaalanı */
osmRaw=async function(a){ if (!a.rw||a.code===window.NO_OSM) return []; const A=toM(a,a.rw), B=toM(a,dest(a.rw,a.rw.hdg,a.rw.len)), u=V2.unit(V2.sub(B,A)), n=[-u[1],u[0]], L=a.rw.len, at=(x,y)=>V2.add(V2.add(A,u,x),n,y), o=[], W=(c,...p)=>o.push({c,t:2,ref:'',p});
 const m=L*.45; o.push({c:'runway',t:2,ref:a.rw.le+'/'+a.rw.he,p:[A,at(m,0)]},{c:'runway',t:2,ref:a.rw.le+'/'+a.rw.he,p:[at(m,0),B]}); if (window.NO_TAXI===a.code) return o;
 const xs=[8,L*.3,L*.5,L*.68,L*.82,L-8]; W('taxiway',...xs.map(x=>at(x,180))); xs.forEach((x,i)=>i===3||i===4?W('taxiway',at(x-110,i===3?14:0),at(x-40,30),at(x,180)):W('taxiway',at(x,0),at(x,180)));
 W('taxiway',at(L*.4,180),at(L*.4,320)); W('taxiway',at(L*.6,180),at(L*.6,320)); W('taxiway',at(L*.36,320),at(L*.64,320)); for (let i=0;i<9;i++) { const x=L*.37+i*L*.032; W('taxiway',at(x,320),at(x,400)); o.push({c:'gate',t:1,ref:'A'+(i+1),p:[at(x,425)]}); }
 o.push({c:'apron',t:3,ref:'',p:[at(L*.34,290),at(L*.66,290),at(L*.66,420),at(L*.34,420),at(L*.34,290)]}); return o; };
APT.clear(); FLAT.length=0;
