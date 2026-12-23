/* Mapbox Vector Tile: yalnızca istenen katmanı çözen küçük okuyucu. Çıktı: [{type, props, geom:[[[px,py]..]..]}], extent */
function mvtLayer(buf, want){
  const B=new Uint8Array(buf), dv=new DataView(buf), td=new TextDecoder();
  const rd=p=>{ let r=0,s=1,b; do { b=B[p.i++]; r+=(b&127)*s; s*=128; } while (b>127); return r; };
  const each=(a,z,fn)=>{ const p={i:a}; while (p.i<z) { const t=rd(p), w=t&7, f=t>>>3; if (w===2) { const n=rd(p); fn(f,p.i,p.i+n,w); p.i+=n; } else if (w===0) { const v=rd(p); fn(f,v,0,w); } else { fn(f,p.i,0,w); p.i+=w===5?4:8; } } };
  const pack=(a,z)=>{ const p={i:a}, o=[]; while (p.i<z) o.push(rd(p)); return o; };
  let out=null; each(0,B.length,(f,a,z)=>{ if (f!==3) return; let name='', ext=4096; const keys=[], vals=[], fs=[];
    each(a,z,(g,c,d,w)=>{ if (g===1) name=td.decode(B.subarray(c,d)); else if (g===2) fs.push([c,d]); else if (g===3) keys.push(td.decode(B.subarray(c,d))); else if (g===4) { let v=null; each(c,d,(k,x,y,q)=>{ v=k===1?td.decode(B.subarray(x,y)):k===2?dv.getFloat32(x,true):k===3?dv.getFloat64(x,true):q===0?(k===6?(x%2?-(x+1)/2:x/2):x):v; }); vals.push(v); } else if (g===5&&w===0) ext=c; });
    if (name!==want) return; out={extent:ext, features:fs.map(([c,d])=>{ let type=0, tags=[], ge=[]; each(c,d,(k,x,y,q)=>{ if (k===3&&q===0) type=x; else if (k===2) tags=pack(x,y); else if (k===4) ge=pack(x,y); }); const props={}; for (let i=0;i<tags.length;i+=2) props[keys[tags[i]]]=vals[tags[i+1]];
      const geom=[]; let X=0,Y=0,cur=null; for (let i=0;i<ge.length;) { const c0=ge[i++], id=c0&7, n=c0>>>3; if (id===7) { if (cur) cur.push(cur[0].slice()); continue; } for (let k=0;k<n;k++) { const u=ge[i++], v=ge[i++]; X+=u%2?-(u+1)/2:u/2; Y+=v%2?-(v+1)/2:v/2; if (id===1) { cur=[]; geom.push(cur); } cur.push([X,Y]); } } return {type,props,geom}; })}; });
  return out;
}
