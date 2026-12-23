// Mekanın 3B görüntüsü: tribün, sahne, saha, seyirci, ışık. Mekan (mekan.js) ve THREE ister.
(function (kok) {
'use strict';
const T = kok.THREE, M = kok.Mekan, PI = Math.PI, rast = M.rast;
const V = (x, y, z) => new T.Vector3(x, y, z), renk = c => new T.Color(c);

// Çok sayıda parçayı köşe renkli tek ağda toplar
class Yapi {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; }
  dort(a, b, c, d, r) { this.uc(a, b, c, r); this.uc(a, c, d, r); }
  uc(a, b, c, r) {
    r = r.isColor ? r : renk(r);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const L = Math.hypot(x, y, z) || 1; x /= L; y /= L; z /= L;
    this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.n.push(x, y, z); this.c.push(r.r, r.g, r.b); this.k.push(0); }
  }
  ekle(g, m, r, kod) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone(); if (m) g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array; r = r.isColor ? r : renk(r);
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length; i += 3) { this.c.push(r.r, r.g, r.b); this.k.push(kod || 0); }
    return this;
  }
  kutu(x, y, z, w, h, d, r, yaw, kod) {
    const m = new T.Matrix4().makeRotationY(yaw || 0).setPosition(x, y, z); return this.ekle(new T.BoxGeometry(w, h, d), m, r, kod);
  }
  boru(a, b, r0, r1, r, n, kod) { // a'dan b'ye
    const y = b.clone().sub(a), L = y.length(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), y.normalize());
    return this.ekle(new T.CylinderGeometry(r1, r0, L, n || 7), new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, V(1, 1, 1)), r, kod);
  }
  kol(a, b, r0, r1, r, n, kod) { this.boru(a, b, r0, r1, r, n, kod); return this.top(b, r1, r, n, kod); }
  top(a, r0, r, n, kod, sy) { return this.ekle(new T.SphereGeometry(r0, n || 8, Math.max(5, (n || 8) - 2)), new T.Matrix4().makeScale(1, sy || 1, 1).setPosition(a), r, kod); }
  geo(kodlu) {
    const g = new T.BufferGeometry(), f = (a, k) => new T.Float32BufferAttribute(a, k);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3));
    if (kodlu) g.setAttribute('kod', f(this.k, 1)); return g;
  }
  ag(mat) { return new T.Mesh(this.geo(), mat || MAT); }
}
const MAT = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const isikli = c => new T.MeshBasicMaterial({ color: c });

// ---- İnsan ----
// Yerel: ayak yerde, yüz +z yönüne. kod: 1 ten, 2 saç, 3 pantolon, 0 giysi (örnek rengi)
function kisiGeo(oturan, yakin) {
  const y = new Yapi(), I = yakin === 'orta', q1 = n => I ? Math.max(4, Math.round(n * .5)) : n;
  if (!yakin) { // uzaktaki seyirci: az üçgen
    const o = oturan === 'koltuk', c = oturan === 'cim', t = o ? .42 : c ? .02 : .82, h = o ? 1.06 : c ? .62 : 1.46;
    y.ekle(new T.CylinderGeometry(.21, .17, h - t, 4, 1, true), new T.Matrix4().makeRotationY(PI / 4).premultiply(new T.Matrix4().makeScale(1.25, 1, .85)).setPosition(0, (h + t) / 2, 0), '#fff', 0);
    if (!o && !c) y.ekle(new T.CylinderGeometry(.17, .11, .84, 3, 1, true), new T.Matrix4().setPosition(0, .42, 0), '#fff', 3);
    y.ekle(new T.OctahedronGeometry(.13, 0), new T.Matrix4().makeScale(.9, 1.25, 1).setPosition(0, h + .15, 0), '#fff', 1);
    for (let i = y.k.length - 24; i < y.k.length; i++) if (y.n[i * 3 + 2] < 0) y.k[i] = 2; // kafanın arkası saç
    return y.geo(true);
  }
  const o = oturan === 'koltuk', c = oturan === 'cim', k = o ? .5 : c ? .1 : .9, om = o ? .98 : c ? .53 : 1.39, bas = om + .24;
  y.ekle(new T.CapsuleGeometry(.165, om - k - .06, I ? 2 : 4, I ? 7 : 12), new T.Matrix4().makeScale(1.12, 1, .72).setPosition(0, (om + k) / 2 - .02, 0), '#fff', 0);
  y.boru(V(-.15, om - .04, 0), V(.15, om - .04, 0), .085, .085, '#fff', q1(10), 0);
  y.boru(V(0, om, 0), V(0, om + .12, .01), .06, .055, '#fff', q1(10), 1);
  y.top(V(0, bas, .015), .098, '#fff', q1(14), 1, 1.22); y.top(V(0, bas + .025, -.018), .106, '#fff', q1(14), 2, 1.12);
  if (I) { // orta mesafe: kol ve bacak sade
    for (const s of [-1, 1]) { y.boru(V(s * .21, om - .03, 0), V(s * .25, om - .36, .06), .07, .055, '#fff', 4, 0); y.boru(V(s * .1, k + .02, 0), o || c ? V(s * .13, k + .04, .48) : V(s * .11, .03, 0), .09, .06, '#fff', 4, 3); if (o) y.boru(V(s * .13, k, .48), V(s * .13, .03, .5), .065, .05, '#fff', 4, 3); }
    return y.geo(true);
  }
  for (const s of [-1, 1]) {
    y.top(V(s * .2, om - .04, 0), .078, '#fff', 10, 0); y.top(V(s * .1, bas - .005, .01), .022, '#fff', 6, 1, 1.4);
    if (o || c) {
      const dz = c ? .5 : .46;
      y.kol(V(s * .2, om - .05, 0), V(s * .25, om - .32, .06), .068, .055, '#fff', 8, 0).kol(V(s * .25, om - .32, .06), V(s * .12, k + .1, .32), .052, .042, '#fff', 8, 1);
      y.kol(V(s * .09, k, .02), V(s * .13, k + (c ? .2 : .02), dz), .09, .07, '#fff', 8, 3).kol(V(s * .13, k + (c ? .2 : .02), dz), V(s * .13, .06, c ? .72 : .5), .065, .05, '#fff', 8, 3);
    } else {
      y.kol(V(s * .2, om - .05, 0), V(s * .27, om - .33, .02), .066, .055, '#fff', 8, 0).kol(V(s * .27, om - .33, .02), V(s * .2, om - .5, .2), .05, .042, '#fff', 8, 1);
      y.kol(V(s * .09, k + .02, 0), V(s * .1, .48, .02), .092, .068, '#fff', 8, 3).kol(V(s * .1, .48, .02), V(s * .11, .06, 0), .066, .05, '#fff', 8, 3);
    }
  }
  return y.geo(true);
}
function koltukGeo(yakin, tas) {
  const y = new Yapi();
  if (tas) return y.kutu(0, .39, .02, .46, .05, .4, '#fff').geo(true);
  if (!yakin) { y.ekle(new T.PlaneGeometry(.44, .42), new T.Matrix4().setPosition(0, .68, -.2), '#fff'); y.ekle(new T.PlaneGeometry(.44, .42), new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, .45, 0), '#ddd'); return y.geo(true); }
  const mm = new T.Matrix4().makeRotationX(-.14).setPosition(0, .69, -.23);
  y.ekle(new T.BoxGeometry(.45, .44, .035), mm, '#fff'); y.ekle(new T.CylinderGeometry(.225, .225, .035, 18, 1, false, -PI / 2, PI), new T.Matrix4().makeRotationX(PI / 2).premultiply(new T.Matrix4().makeScale(1, .3, 1)).premultiply(new T.Matrix4().makeRotationX(-.14)).setPosition(0, .905, -.2605), '#fff');
  y.kutu(0, .44, .02, .45, .05, .42, '#e4e4e4'); y.kutu(0, .3, -.18, .06, .3, .05, '#777'); y.kutu(0, .15, -.2, .3, .03, .05, '#777');
  for (const s of [-1, 1]) y.kutu(s * .245, .62, -.02, .03, .035, .34, '#666');
  return y.geo(true);
}
const U = { uGoz: { value: V(0, 0, 0) }, uYak: { value: 0 }, uT: { value: 0 }, uZip: { value: 0 } };
function kalabalikMat(yakin) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float kod; uniform vec3 uGoz; uniform float uYak, uT, uZip;
      float rs(float n){ return fract(sin(n)*43758.5453); }`)
      .replace('#include <color_vertex>', `#include <color_vertex>
      vec3 io = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float ir = rs(io.x*12.9+io.z*78.2+io.y*3.1);
      if(kod>.5 && kod<1.5) vColor = mix(vec3(.62,.36,.24), vec3(.2,.1,.06), ir*ir);
      else if(kod>1.5 && kod<2.5) vColor = mix(vec3(.03,.021,.017), vec3(.24,.13,.06), rs(ir*91.7)*rs(ir*91.7));
      else if(kod>2.5) vColor = mix(vec3(.012,.016,.03), vec3(.09,.08,.08), rs(ir*37.1));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${yakin ? '' : 'if(distance(io,uGoz)<uYak) transformed*=0.;'}
      transformed.y += uZip*pow(abs(sin(uT*3.3+ir*2.4)),2.)*(.03+.09*rs(ir*17.));`);
  };
  m.customProgramCacheKey = () => yakin ? 'yakin' : 'uzak'; return m;
}
const UZAK = kalabalikMat(false), YAKIN = kalabalikMat(true), G = {};
const geo = (ad, f) => G[ad] || (G[ad] = f());

// Oyuncu, sanatçı: eklem noktalarından
const DURUS = {
  dur: { d: [[-.12, .5, .02], [-.13, .05, 0], [.12, .5, .02], [.13, .05, 0]], k: [[-.28, 1.12, 0], [-.27, .86, .08], [.28, 1.12, 0], [.27, .86, .08]] },
  kos: { d: [[-.1, .56, .26], [-.1, .2, .02], [.1, .47, -.08], [.1, .16, -.42]], k: [[-.28, 1.16, -.16], [-.2, 1.06, .12], [.28, 1.16, .14], [.16, 1.3, .32]] },
  sarki: { d: [[-.15, .5, .05], [-.2, .05, .05], [.13, .5, 0], [.2, .05, -.06]], k: [[-.27, 1.2, .14], [-.03, 1.42, .2], [.42, 1.45, .05], [.55, 1.75, .12]] },
  gitar: { d: [[-.15, .5, .06], [-.2, .05, .08], [.13, .5, 0], [.2, .05, -.06]], k: [[-.32, 1.12, .02], [-.08, 1.02, .22], [.36, 1.14, .08], [.5, 1.2, .3]] },
  uzan: { d: [[-.12, .5, .04], [-.13, .05, 0], [.12, .5, 0], [.15, .05, -.05]], k: [[-.3, 1.2, .1], [-.25, 1.25, .4], [.32, 1.2, .12], [.34, 1.3, .42]] },
  otur: { d: [[-.12, .5, .42], [-.13, .05, .42], [.12, .5, .42], [.13, .05, .42]], k: [[-.28, .8, .12], [-.1, .78, .32], [.28, .8, .12], [.12, .86, .32]], alt: .42 }
};
function figur(y, o) {
  const P = DURUS[o.durus || 'dur'], a = -(P.alt || 0), v = p => V(p[0], p[1], p[2]);
  const alt = .92 + a, om = 1.42 + a, z = new Yapi(), s = o.sort, ten = o.ten || '#c08560', alt2 = o.corap || o.alt;
  z.ekle(new T.CapsuleGeometry(.15, .34, 4, 10), new T.Matrix4().makeScale(1.12, 1, .74).setPosition(0, (alt + om) / 2, 0), o.ust);
  z.boru(V(-.14, om - .05, 0), V(.14, om - .05, 0), .08, .08, o.ust, 8);
  z.boru(V(0, om - .02, 0), V(0, om + .1, .01), .055, .05, ten, 8); z.top(V(0, om + .2, .02), .098, ten, 10, 0, 1.2); z.top(V(0, om + .23, -.015), .105, o.sac || '#1b1310', 10, 0, 1.08);
  [[-1, 0], [1, 2]].forEach(([k, i]) => {
    const diz = v(P.d[i]), ay = v(P.d[i + 1]), dir = v(P.k[i]), el = v(P.k[i + 1]);
    z.kol(V(k * .08, alt - .02, 0), diz, .088, .066, o.alt, 8); z.kol(diz, ay, .06, .045, alt2, 7); if (s) z.top(diz, .062, ten, 7);
    z.kutu(ay.x, ay.y - .01, ay.z + .05, .09, .08, .25, o.ayak || '#111');
    z.kol(V(k * .19, om - .05, 0), dir, .062, .05, o.ust, 7); z.kol(dir, el, .045, .038, o.uzunKol ? o.ust : ten, 7); z.top(el, .045, ten, 6);
  });
  if (o.etek) z.ekle(new T.CylinderGeometry(.17, .42, .95, 12, 1, true), new T.Matrix4().setPosition(0, .5, 0), o.ust);
  if (o.durus === 'gitar') { z.ekle(new T.SphereGeometry(.2, 12, 8), new T.Matrix4().makeScale(1.1, .85, .22).setPosition(-.1, 1.02, .2), o.gitar || '#8c1f14'); z.boru(V(.05, 1.06, .24), V(.62, 1.24, .32), .022, .018, '#2b1a10', 5); }
  if (o.durus === 'sarki') z.boru(V(-.02, 1.4, .2), V(0, 1.52, .14), .018, .03, '#111', 7);
  const m = new T.Matrix4().makeRotationY(o.yaw || 0).setPosition(o.x || 0, (o.y || 0), o.z || 0), g = z.geo(); if (o.olcek) g.scale(o.olcek, o.olcek, o.olcek); g.applyMatrix4(m);
  for (const [k, A] of [['p', 'position'], ['n', 'normal'], ['c', 'color']]) for (const q of g.attributes[A].array) y[k].push(q);
  for (let i = 0; i < g.attributes.position.count; i++) y.k.push(0);
}
const tek = o => { const y = new Yapi(); figur(y, o); return y.ag(); };

// ---- Dokular ----
function tuval(w, h, ciz) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function yuzey(w, d, y, doku, mat) {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new (mat || T.MeshLambertMaterial)({ map: doku })); m.rotation.x = -PI / 2; m.position.y = y; return m;
}
function futbolSaha(W, D) {
  return tuval(2048, Math.round(2048 * D / W), (g, w, h) => {
    const k = w / W; g.fillStyle = '#3f7d32'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.scale(k, k);
    for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#4a8c39' : '#3d7a30'; g.fillRect(-52.5 + i * 5.25, -h, 5.26, 2 * h); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(20,50,10,.12)' : 'rgba(160,200,90,.1)'; g.fillRect((rast(i) - .5) * W, (rast(i + 9e3) - .5) * D, .18, .18); }
    g.strokeStyle = g.fillStyle = 'rgba(255,255,255,.93)'; g.lineWidth = .14;
    g.strokeRect(-52.5, -34, 105, 68); g.beginPath(); g.moveTo(0, -34); g.lineTo(0, 34); g.stroke();
    g.beginPath(); g.arc(0, 0, 9.15, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, .25, 0, 7); g.fill();
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1); g.strokeRect(-52.5, -20.16, 16.5, 40.32); g.strokeRect(-52.5, -9.16, 5.5, 18.32);
      g.beginPath(); g.arc(-41.5, 0, .22, 0, 7); g.fill(); g.beginPath(); g.arc(-41.5, 0, 9.15, -.925, .925); g.stroke();
      for (const q of [-1, 1]) { g.beginPath(); g.arc(-52.5, q * 34, 1, q > 0 ? -PI / 2 : 0, q > 0 ? 0 : PI / 2); g.stroke(); } g.restore();
    }
  });
}
function basketSaha(W, D) {
  return tuval(2048, Math.round(2048 * D / W), (g, w, h) => {
    const k = w / W; g.scale(k, k); g.translate(W / 2, D / 2);
    for (let z = -D / 2, i = 0; z < D / 2; z += .12) for (let x = -W / 2 - rast(i) * 2; x < W / 2; x += 2.2, i++) { g.fillStyle = `hsl(${30 + rast(i) * 5} ${48 + rast(i + 7) * 8}% ${57 + rast(i + 3) * 8}%)`; g.fillRect(x, z, 2.2, .125); }
    g.fillStyle = '#7d1f1c'; g.fillRect(-W / 2, -D / 2, W, D / 2 - 7.5); g.fillRect(-W / 2, 7.5, W, D); g.fillRect(-W / 2, -9, W / 2 - 14, 18); g.fillRect(14, -9, W, 18);
    g.strokeStyle = '#fff'; g.lineWidth = .06; g.strokeRect(-14, -7.5, 28, 15);
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1); g.fillStyle = '#7d1f1c'; g.fillRect(-14, -2.45, 5.8, 4.9); g.strokeRect(-14, -2.45, 5.8, 4.9);
      g.beginPath(); g.arc(-8.2, 0, 1.8, -PI / 2, PI / 2); g.stroke();
      const q = Math.asin(6.6 / 6.75); g.beginPath(); g.moveTo(-14, -6.6); g.lineTo(-12.43 + 6.75 * Math.cos(q), -6.6); g.arc(-12.43, 0, 6.75, -q, q); g.lineTo(-14, 6.6); g.stroke(); g.restore();
    }
    g.beginPath(); g.moveTo(0, -7.5); g.lineTo(0, 7.5); g.stroke(); g.beginPath(); g.arc(0, 0, 1.8, 0, 7); g.fillStyle = '#7d1f1c'; g.fill(); g.stroke();
  });
}
const GOK = {
  gunduz: ['#3f87cf', '#bfdcef', '#fff'], aksam: ['#2b3f6e', '#f0a372', '#ffd9a8'], gece: ['#05070f', '#1b2236', '#8fa2c8']
};
function gokyuzu(o) {
  const [u, a] = GOK[o];
  const m = new T.Mesh(new T.SphereGeometry(800, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { u: { value: renk(u) }, a: { value: renk(a) }, y: { value: o === 'gece' ? 1 : 0 }, b: { value: o === 'gece' ? 0 : 1 } },
    vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform vec3 u,a; uniform float y,b;
      float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.54);} float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec3 d=normalize(p); float t=max(d.y,0.); vec3 c=mix(a,u,pow(t,.55)); vec2 q=d.xz/(t+.12)*1.6; float bl=n(q)*.5+n(q*2.1)*.3+n(q*4.3)*.2;
        c=mix(c,mix(a,vec3(1.),.6),b*smoothstep(.5,.85,bl)*smoothstep(.02,.25,t)*.75);
        vec2 g=vec2(atan(d.z,d.x)*160.,d.y*220.); float s=h(floor(g)); c+=y*step(.9965,s)*smoothstep(.45,.05,length(fract(g)-.5))*smoothstep(.05,.4,t)*vec3(.8,.85,1.);
        gl_FragColor=vec4(c,1.); 
        #include <colorspace_fragment>
      }`
  }));
  m.renderOrder = -1; return m;
}

// ---- Tribün betonu ----
function tribun(y, m) {
  const ic = { stadyum: '#8f9496', arena: '#54565b', salon: '#4a2320', amfi: '#c9b48f', festival: '#7f8a55' }[m.cins];
  m.bolgeler.forEach((b, bi) => {
    if (b.tur === 'ayakta' || (m.cins === 'arena' && b.kat === 'Zemin')) return;
    const n = b.tip === 'duz' ? 1 : Math.max(3, Math.ceil((b.a1 - b.a0) * 57 / 5)), cim = b.tur === 'cim', C = renk(cim ? '#55773a' : ic), D = C.clone().multiplyScalar(.72), Q = C.clone().multiplyScalar(1.25);
    const nk = (d, u) => { const [u0, u1] = b.sinir ? b.sinir(d) : [0, 1]; return b.nokta(d, u0 + (u1 - u0) * u); }, p = (d, i, h) => { const q = nk(d, i / n); return [q[0], h, q[1]]; }, son = b.satir * b.derin, alt = i => b.cikma ? b.yuk(i) - .55 - (i < 2 ? .35 - i * .17 : 0) : 0;
    for (let i = 0; i < b.satir; i++) {
      const h = b.yuk(i), h2 = i + 1 < b.satir ? b.yuk(i + 1) : h, d = i * b.derin, e = d + b.derin;
      const R = C.clone().multiplyScalar(.95 + rast(bi * 31 + i) * .1);
      for (let j = 0; j < n; j++) {
        y.dort(p(d, j, h), p(e, j, h), p(e, j + 1, h), p(d, j + 1, h), R); if (h2 > h) y.dort(p(e, j, h), p(e, j, h2), p(e, j + 1, h2), p(e, j + 1, h), D);
        if (b.cikma) y.dort(p(d, j, alt(i)), p(e, j, alt(i + 1 < b.satir ? i + 1 : i)), p(e, j + 1, alt(i + 1 < b.satir ? i + 1 : i)), p(d, j + 1, alt(i)), D);
      }
      if (b.yan) for (const j of [0, n]) y.dort(p(d, j, alt(i)), p(e, j, alt(i)), p(e, j, h), p(d, j, h), D);
      if (h2 > h + .22 && !cim) { // ara basamak, blok sınırında
        const L = b.uz(e), u = .5 * Math.min(b.koridor, 1.2) / L, kd = b.derin / 2, hh = (h + h2) / 2;
        for (const s of [0, 1]) { const a = s ? 1 - u : 0, c = s ? 1 : u, w = (dd, uu, yy) => { const q = nk(dd, uu); return [q[0], yy, q[1]]; }; y.dort(w(e - kd, a, hh), w(e, a, hh), w(e, c, hh), w(e - kd, c, hh), Q); y.dort(w(e - kd, a, h), w(e - kd, a, hh), w(e - kd, c, hh), w(e - kd, c, h), D); }
      }
    }
    const hs = b.yuk(b.satir - 1);
    for (let j = 0; j < n; j++) {
      if (b.dudak) { // ön korkuluk
        const h = b.h0 + b.dudak, a = b.cikma ? b.h0 - .9 : 0, r = b.cikma ? (m.cins === 'salon' ? '#d8c3a0' : '#d9dcdd') : ic;
        y.dort(p(-.2, j, a), p(-.2, j, h), p(-.2, j + 1, h), p(-.2, j + 1, a), r); y.dort(p(0, j, b.h0), p(0, j, h), p(0, j + 1, h), p(0, j + 1, b.h0), D); y.dort(p(-.2, j, h), p(0, j, h), p(0, j + 1, h), p(-.2, j + 1, h), Q);
        if (b.cikma) y.dort(p(-.2, j, a), p(0, j, a), p(0, j + 1, a), p(-.2, j + 1, a), D);
        if (m.cins !== 'salon' || b.cikma) { const A = p(-.1, j, h + .3), B = p(-.1, j + 1, h + .3); y.boru(V(...A), V(...B), .022, .022, m.cins === 'salon' ? '#b08d4f' : '#c9cdd0', 5); y.boru(V(A[0], h, A[2]), V(...A), .02, .02, '#c9cdd0', 5); }
      } else if (b.h0 > .05) y.dort(p(0, j, 0), p(0, j, b.h0), p(0, j + 1, b.h0), p(0, j + 1, 0), D);
      if (m.cins !== 'salon' && !b.cikma && !cim) y.dort(p(son, j, 0), p(son, j, hs), p(son, j + 1, hs), p(son, j + 1, 0), D);
    }
  });
}

// ---- Mekan kabukları ----
// Kadıköy: dört ayrı tribün, köşelerde dört kule, üstlerinde çelik çerçeve ve her tribünün kendi membran çatısı
function kadikoyKabuk(g, y, m, s, ct) {
  const c = m.canak, Q = m.plan, [kx, kz, kw] = Q.kule, Y = Q.catiY, YU = Y + Q.makas, lac = '#14264f', sari = '#f2c200', celik = '#dfe3e6', cam = new Yapi(), I = new Yapi(), zar = new Yapi();
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    y.kutu(x * kx, Y / 2, z * kz, kw, Y, kw, '#d5d8da'); for (const q of [-1, 1]) { y.kutu(x * kx + q * kw * .3, Y / 2, z * kz, 1.1, Y - 2, kw + .3, lac); y.kutu(x * kx, Y / 2, z * kz + q * kw * .3, kw + .3, Y - 2, 1.1, lac); }
    y.kutu(x * kx, Y - 1, z * kz, kw + .5, 1.4, kw + .5, sari); makas(ct, V(x * kx, Y, z * kz), V(x * kx, YU, z * kz), kw * .55, celik);
    y.kutu(x * (kx + 7), 6, z * (kz + 9), 20, 12, 18, '#c9cdd0');
  }
  const kiris = (a, b) => { for (const h of [Y + 1, YU]) makas(ct, a.clone().setY(h), b.clone().setY(h), 1.8, celik); const n = Math.round(a.distanceTo(b) / 11); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n), q = a.clone().lerp(b, (i + 1) / n); ct.boru(p.clone().setY(Y + 1), p.clone().setY(YU), .28, .28, celik, 6); if (i < n) ct.boru((i % 2 ? p : q).clone().setY(Y + 1), (i % 2 ? q : p).clone().setY(YU), .24, .24, celik, 6); } };
  for (const k of [-1, 1]) { kiris(V(-kx, 0, k * kz), V(kx, 0, k * kz)); kiris(V(k * kx, 0, -kz), V(k * kx, 0, kz)); }
  for (const t of Q.tribunler) {
    const u = t.nx ? c.a : c.b, w = t.blok * t.en / 2, tx = -t.nz, tz = t.nx, P = (d, q, h) => [t.nx * (u + d) + tx * q, h, t.nz * (u + d) + tz * q], cw = (t.nx ? kz : kx) - kw / 2, n = 12, dz = c.dis + .6, orta = (t.nx ? kx : kz) - u;
    // Membran çatı: çerçevenin altına asılı, dalgalı
    for (let i = 0; i < n; i++) for (const [d0, h0, d1, h1] of [[2, Y + 2.2, orta, Y - .3], [orta, Y - .3, dz + 2, Y - 1.4]]) { const q0 = -cw + 2 * cw * i / n, q1 = q0 + 2 * cw / n, qm = (q0 + q1) / 2; zar.dort(P(d0, q0, h0), P(d1, q0, h1), P(d1, qm, h1 + .9), P(d0, qm, h0 + .9), '#f3f4f2'); zar.dort(P(d0, qm, h0 + .9), P(d1, qm, h1 + .9), P(d1, q1, h1), P(d0, q1, h0), '#e6e8e7'); if (d0 === 2) { ct.boru(V(...P(d0, q0, h0)), V(...P(d1, q0, YU - 3)), .1, .1, celik, 5); I.kutu(...P(2.2, qm, Y + 1.7), t.nx ? .5 : 3.4, .5, t.nx ? 3.4 : .5, '#fff'); } }
    // Arka cephe, yanlar, iki kat arasında loca camları
    for (let i = 0; i < t.blok * 2; i++) { const q0 = -w + i * t.en / 2, q1 = q0 + t.en / 2; y.dort(P(dz, q0, 0), P(dz, q0, c.tepe * .82), P(dz, q1, c.tepe * .82), P(dz, q1, 0), i % 4 === 1 ? sari : i % 2 ? '#e3e6e8' : lac); y.dort(P(dz, q0, c.tepe * .82), P(dz, q0, c.tepe + 1.2), P(dz, q1, c.tepe + 1.2), P(dz, q1, c.tepe * .82), '#c9cdd0');
      y.dort(P(c.altDis, q0, 0), P(c.altDis, q0, c.altTepe + .9), P(c.altDis, q1, c.altTepe + .9), P(c.altDis, q1, 0), '#8f9496'); cam.dort(P(c.altDis, q0 + .15, c.altTepe + .9), P(c.altDis, q0 + .15, c.altTepe + 3.5), P(c.altDis, q1 - .15, c.altTepe + 3.5), P(c.altDis, q1 - .15, c.altTepe + .9), i % 3 ? '#ffe2ad' : '#d9b77c'); y.boru(V(...P(c.altDis - .1, q0, c.altTepe + .5)), V(...P(c.altDis - .1, q0, c.altTepe + 4.4)), .13, .13, lac, 5); }
    for (const q of [-w, w]) y.dort(P(c.altDis, q, 0), P(dz, q, 0), P(dz, q, c.tepe), P(c.altDis, q, c.altTepe + 6), '#aeb3b6');
  }
  g.add(cam.ag(new T.MeshBasicMaterial({ color: s.ortam === 'gunduz' ? '#7b8894' : '#ffffff', vertexColors: true, side: T.DoubleSide })));
  s.cati.add(I.ag(isikli(s.konser ? '#39415c' : '#fff')), zar.ag(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#e8edf2', emissiveIntensity: s.ortam === 'gunduz' ? .6 : s.konser ? .03 : .16 }))); // membran ışığı geçirir
  for (const k of [-1, 1]) { const e = new T.Mesh(new T.PlaneGeometry(15, 6), new T.MeshBasicMaterial({ map: skor(s) })); e.position.set(k * (kx - 5), Y - 2.2, 0); e.rotation.y = -k * PI / 2; s.cati.add(e); ct.kutu(k * (kx - 4.6), Y - 2.2, 0, .7, 6.6, 15.6, '#17191b'); }
}
function stadyumKabuk(g, y, m, s, ct) {
  if (m.ozel) return kadikoyKabuk(g, y, m, s, ct);
  const c = m.canak, H = (d) => M.halka(c.a, c.b, c.r, d, 5), n = H(0).length, hT = c.tepe + 5.5, dis = c.dis + 1.5;
  const bant = (d0, h0, d1, h1, r, yy) => { const A = H(d0), B = H(d1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; (yy || y).dort([A[i][0], h0, A[i][1]], [B[i][0], h1, B[i][1]], [B[j][0], h1, B[j][1]], [A[j][0], h0, A[j][1]], typeof r === 'function' ? r(i) : r); } };
  const R = s.renk;
  bant(dis - .4, c.tepe, dis - .4, hT, '#6d7276', ct); bant(dis, 0, dis + .6, c.tepe * .8, i => i % 4 ? '#e4e6e7' : R[0]); bant(dis + .6, c.tepe * .8, dis + 1.5, hT + 1, '#e4e6e7', ct);
  bant(2, hT + 1.6, dis + 2, hT + 1, '#f1f2f2', ct); bant(2, hT + .9, dis + 1, hT, '#b9bec2', ct); bant(2, hT + .9, 2, hT + 1.6, '#fff', ct);
  const A = H(2.2), B = H(dis), C = H(dis * .5); // çatı makasları
  for (let i = 0; i < n; i += 1) { ct.boru(V(A[i][0], hT + .6, A[i][1]), V(B[i][0], hT - 1.6, B[i][1]), .13, .13, '#d5d8da', 5); ct.boru(V(C[i][0], hT - .7, C[i][1]), V(B[i][0], hT - .2, B[i][1]), .09, .09, '#d5d8da', 4); }
  if (c.dis > c.altDis) bant(c.altDis - .1, 0, c.altDis - .1, c.tepe * .45, '#3a3f43'); // ara kat koridoru
  const L = new Yapi(); for (let i = 0; i < n; i++) { const j = (i + 1) % n; L.dort([A[i][0], hT + .55, A[i][1]], [A[i][0] * 1.012, hT + .3, A[i][1] * 1.012], [A[j][0] * 1.012, hT + .3, A[j][1] * 1.012], [A[j][0], hT + .55, A[j][1]], '#fff'); }
  s.cati.add(L.ag(new T.MeshBasicMaterial({ color: s.ortam === 'gunduz' ? '#c9ced2' : s.konser ? '#39415c' : '#fff', side: T.DoubleSide })));
  // Köşelerde skor ekranları
  for (const k of [-1, 1]) { const e = new T.Mesh(new T.PlaneGeometry(16, 6.4), new T.MeshBasicMaterial({ map: skor(s) })), x = k * (c.a + c.dis - 7); e.position.set(x, hT - 3.6, 0); e.rotation.y = -k * PI / 2; s.cati.add(e); ct.kutu(x + k * .4, hT - 3.6, 0, .7, 7, 16.6, '#17191b'); }
}
const skor = s => tuval(1024, 410, (g, w, h) => {
  g.fillStyle = '#0c1012'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 190px "Barlow Condensed",Arial';
  if (s.konser) { g.fillText('BU GECE', w / 2, 265); return; }
  g.fillText(s.basket ? '68 – 71' : '1 – 0', w / 2, 270); g.font = '600 74px "Barlow Condensed",Arial'; g.fillText(s.basket ? '4. ÇEYREK  03:12' : '63:20', w / 2, 370);
  g.fillText(s.renk[0] === '#f7c900' ? 'FB' : 'EV', 130, 240); g.fillText('KONUK', w - 130, 240); g.fillStyle = s.renk[0]; g.fillRect(50, 262, 160, 12); g.fillStyle = s.renk[1]; g.fillRect(w - 210, 262, 160, 12);
});
function arenaKabuk(g, y, m, s, ct) {
  const c = m.canak, H = d => M.halka(c.a, c.b, c.r, d, 4), n = H(0).length, hT = c.tepe + 7, dis = c.dis + 1;
  const A = H(dis), B = H(c.altDis - .1);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; ct.dort([A[i][0], 0, A[i][1]], [A[i][0], hT + 4, A[i][1]], [A[j][0], hT + 4, A[j][1]], [A[j][0], 0, A[j][1]], '#2a2b30'); ct.uc([A[i][0], hT + 4, A[i][1]], [0, hT + 6, 0], [A[j][0], hT + 4, A[j][1]], '#1d1e22');
    if (c.dis > c.altDis) y.dort([B[i][0], 0, B[i][1]], [B[i][0], c.tepe * .5, B[i][1]], [B[j][0], c.tepe * .5, B[j][1]], [B[j][0], 0, B[j][1]], '#1c1d21');
  }
  const ex = c.a + dis - 2, ez = c.b + dis - 2, I = new Yapi();
  for (let x = -ex + 8; x < ex; x += 8) { const z = Math.abs(x) > c.a ? ez * .75 : ez; makas(ct, V(x, hT + 1.5, -z), V(x, hT + 1.5, z), 1.3, '#3f4148'); }
  for (let x = -24; x <= 24; x += 8) for (const z of [-13, -5, 5, 13]) { I.kutu(x, hT + .6, z, 1.5, .2, .8, '#fff'); }
  s.cati.add(I.ag(isikli(s.konser ? '#1b1d26' : '#fff')));
  if (!s.konser) { // ortada asılı ekran
    const t = skor(s), k = new T.Group(), yy = hT - 4.2;
    for (let i = 0; i < 4; i++) { const e = new T.Mesh(new T.PlaneGeometry(6, 2.8), new T.MeshBasicMaterial({ map: t })); e.rotation.y = i * PI / 2; e.position.set(Math.sin(i * PI / 2) * 3.05, yy, Math.cos(i * PI / 2) * 3.05); k.add(e); }
    y.kutu(0, yy, 0, 6.05, 3.1, 6.05, '#0e0f11'); y.kutu(0, yy - 1.9, 0, 6.6, .5, 6.6, s.renk[0]); for (const q of [-2, 2]) y.boru(V(q, yy + 1.5, 0), V(q, hT + 2, 0), .04, .04, '#666', 4); g.add(k);
  }
}
function makas(y, a, b, k, r) { // üçgen kafes kiriş
  const d = b.clone().sub(a), L = d.length(), n = Math.max(2, Math.round(L / (k * 1.3))); d.normalize();
  const yan = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(-d.z, 0, d.x), ust = d.clone().cross(yan).normalize(), kose = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([p, q]) => yan.clone().multiplyScalar(p * k).add(ust.clone().multiplyScalar(q * k)));
  const at = (i, q) => a.clone().addScaledVector(d, i / n * L).add(kose[q]);
  for (let q = 0; q < 4; q++) { y.boru(at(0, q), at(n, q), k * .05, k * .05, r, 4); for (let i = 0; i < n; i++) y.boru(at(i, i % 2 ? q : (q + 1) % 4), at(i + 1, i % 2 ? (q + 1) % 4 : q), k * .03, k * .03, r, 3); }
}
function salonKabuk(g, y, m, s, ct) {
  const sh = m.sahne, f = m.duvar, cz = m.cz, H = m.tavan, w = sh.w / 2, ch = sh.h + sh.cerceve, ah = '#7a4a2a', R = m.arka + .3;
  const nk = q => [Math.sin(f) * q, cz + Math.cos(f) * q], q0 = (1.2 - cz) / Math.cos(f), [x0, z0] = nk(q0), q1 = R; // yan duvarlar yelpaze
  const N = 14;
  for (const k of [-1, 1]) for (let i = 0; i < N; i++) {
    const [ax, az] = nk(q0 + (q1 - q0) * i / N), [bx, bz] = nk(q0 + (q1 - q0) * (i + 1) / N), o = i % 2 ? .35 : 0; // ahşap akustik paneller
    ct.dort([k * (ax + o), 0, az], [k * (ax + o), H, az], [k * (bx + o), H, bz], [k * (bx + o), 0, bz], i % 2 ? '#6b3f24' : '#8a5733'); ct.dort([k * ax, 0, bz], [k * ax, H, bz], [k * (ax + 1), H, bz], [k * (ax + 1), 0, bz], '#51301c');
  }
  for (let i = 0; i < 20; i++) { // arka duvar ve tavan bantları
    const a = -f + 2 * f * i / 20, b = -f + 2 * f * (i + 1) / 20, P = (t, r) => [Math.sin(t) * r, cz + Math.cos(t) * r];
    const [ax, az] = P(a, R), [bx, bz] = P(b, R); ct.dort([ax, 0, az], [ax, H, az], [bx, H, bz], [bx, 0, bz], ah);
    for (let j = 0; j < 7; j++) { const r = q0 * .82 + (R - q0 * .82) * j / 7, r2 = r + (R - q0 * .82) / 7, h = H + (j % 2 ? .5 : 0) - .25 * Math.abs(j - 3), [c1, d1] = P(a, r), [c2, d2] = P(a, r2), [c3, d3] = P(b, r2), [c4, d4] = P(b, r); ct.dort([c1, h, d1], [c2, h + .9, d2], [c3, h + .9, d3], [c4, h, d4], j % 2 ? '#c7a77c' : '#d9bd93'); }
  }
  ct.dort([-30, H + 1.6, -2], [30, H + 1.6, -2], [30, H + 1.6, R + cz + 1], [-30, H + 1.6, R + cz + 1], '#241510');
  y.dort([-30, 0, -13], [30, 0, -13], [30, 0, R + cz + 1], [-30, 0, R + cz + 1], '#3a1512'); // halı
  // Çerçeve
  const z = .3, alt = '#c9a15a';
  y.kutu(-(w + 10), H / 2, z, 20, H, .8, '#5b2f1c'); y.kutu(w + 10, H / 2, z, 20, H, .8, '#5b2f1c'); y.kutu(0, (H + 2 + ch) / 2, z, sh.w + .2, H + 2 - ch, .8, '#5b2f1c');
  for (const k of [-1, 1]) { y.kutu(k * (w + .25), ch / 2, .6, .6, ch, .5, alt); y.kutu(k * (w + .8), ch / 2, .55, .25, ch + .5, .3, '#8d6a35'); } y.kutu(0, ch + .25, .6, sh.w + 1.1, .6, .5, alt); y.kutu(0, ch + .8, .55, sh.w + 2, .25, .3, '#8d6a35');
  const perde = (x, ww, yy, hh, zz, n) => { for (let i = 0; i < n; i++) y.boru(V(x + (i + .5) * ww / n, yy, zz + (i % 2) * .08), V(x + (i + .5) * ww / n, yy + hh, zz + (i % 2) * .08), ww / n * .62, ww / n * .55, i % 2 ? '#8e1518' : '#a51c1f', 7); };
  perde(-w, 1.7, sh.h, sh.cerceve, -.5, 8); perde(w - 1.7, 1.7, sh.h, sh.cerceve, -.5, 8); perde(-w, sh.w, ch - 1.1, 1.3, -.4, 58);
  const I = new Yapi(); // tavan ve balkon altı lambaları
  for (let j = 1; j < 6; j++) for (let i = -3; i <= 3; i++) { const r = q0 + (R - q0) * j / 6, a = i * f / 3.8; I.ekle(new T.CylinderGeometry(.14, .14, .06, 10), new T.Matrix4().setPosition(Math.sin(a) * r, H - .9, cz + Math.cos(a) * r), '#fff'); }
  s.cati.add(I.ag(isikli('#ffd9a0')));
}
function dogaEk(g, y, m) {
  const agac = (x, z, h, selvi) => { y.boru(V(x, 0, z), V(x, h * .3, z), .22, .16, '#4a3526', 5); if (selvi) y.ekle(new T.ConeGeometry(h * .13, h * .9, 7), new T.Matrix4().setPosition(x, h * .57, z), '#2f4a2a'); else for (let i = 0; i < 4; i++) { const q = rast(x + i * 9 + z); y.ekle(new T.IcosahedronGeometry(h * (.2 + q * .1), 1), new T.Matrix4().setPosition(x + (q - .5) * h * .4, h * (.5 + i * .11), z + (rast(z + i) - .5) * h * .4), i % 2 ? '#40642f' : '#34552a'); } };
  const amfi = m.cins === 'amfi';
  for (let i = 0; i < 150; i++) { const a = i / 150 * 2 * PI + rast(i) * .04, r = (amfi ? m.dis + 6 : 100) + rast(i + 50) * 60, x = Math.cos(a) * r * (amfi ? 1 : .85), z = Math.sin(a) * r + (amfi ? 0 : 50); if (!amfi && Math.abs(x) < 52 && z > 0 && z < 125) continue; if (amfi && z < 0 && Math.abs(x) < 24) continue; agac(x, z, 6 + rast(i + 99) * 7, amfi && rast(i + 7) > .45); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, r = 430 + rast(i) * 120, h = 40 + rast(i + 5) * 70; y.ekle(new T.ConeGeometry(120 + rast(i + 8) * 60, h, 9), new T.Matrix4().makeRotationY(i).setPosition(Math.cos(a) * r, h / 2 - 6, Math.sin(a) * r), i % 2 ? '#5d7060' : '#687a68'); }
}
function amfiKabuk(g, y, m) {
  const tas = ['#d6c19b', '#c7b088', '#bfa77e'], sh = m.sahne, [r1, r2, hg] = m.gecit, n = 40, a0 = PI / 2 - m.yarim, P = (r, i, h) => { const a = a0 + 2 * m.yarim * i / n; return [Math.cos(a) * r, h, Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) { if (m.dis > r2) { y.dort(P(r1, i, hg), P(r2, i, hg), P(r2, i + 1, hg), P(r1, i + 1, hg), tas[1]); y.dort(P(r2, i, 0), P(r2, i, hg + 1.7), P(r2, i + 1, hg + 1.7), P(r2, i + 1, 0), tas[2]); }
    y.dort(P(m.dis, i, m.tepe), P(m.dis + 14, i, 0), P(m.dis + 14, i + 1, 0), P(m.dis, i + 1, m.tepe), '#7c8052'); }
  y.ekle(new T.CircleGeometry(11.5, 40), new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, .04, 0), '#cbb791');
  // Sahne binası kalıntısı: iki sıra sütun, bir bölümü yıkık
  const z = -11.6; y.kutu(0, 1.6 + sh.h, z - 1.6, 30, 3.2, 1.2, tas[2]); for (const x of [-9, 0, 9]) y.kutu(x, sh.h + 1.4, z - .95, 2, 2.8, .2, '#4b3c2a');
  for (let i = 0; i < 12; i++) {
    const x = -14 + i * 28 / 11, yik = [3, 8].includes(i), h = yik ? 1.6 + rast(i) * 1.8 : 4.6; y.kutu(x, sh.h + .25, z, 1, .5, 1, tas[1]); y.boru(V(x, sh.h + .5, z), V(x, sh.h + .5 + h, z), .36, .31, tas[i % 2], 14);
    if (!yik) { y.kutu(x, sh.h + 5.25, z, .95, .35, .95, tas[0]); if (i < 11 && ![2, 3, 7, 8].includes(i)) y.kutu(x + 1.27, sh.h + 5.75, z, 2.7, .65, 1, tas[1]); if (i > 3 && i < 8 && i !== 6) y.boru(V(x, sh.h + 6.1, z), V(x, sh.h + 8.8, z), .28, .24, tas[0], 12); }
  }
  for (let i = 0; i < 30; i++) y.kutu(-19 + rast(i) * 38, .3, -14 - rast(i + 3) * 12, .5 + rast(i + 1), .6, .6, tas[i % 3], rast(i) * 6);
  dogaEk(g, y, m);
}
function festivalKabuk(g, y, m, s) {
  dogaEk(g, y, m);
  for (const x of [-16, 16]) { makas(y, V(x, 0, 54), V(x, 9, 54), 1.1, '#9a9fa3'); y.kutu(x, 7.4, 53.2, 1.1, 3, .7, '#141516'); }
  const bez = ['#e5391f', '#f2ede2', '#d9a21b', '#2d7f86'];
  for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const x = k * 46, z = 44 + i * 6.5; y.kutu(x, 1.3, z, 3.4, 2.6, 4, '#efe9dc'); y.ekle(new T.ConeGeometry(3.4, 1.8, 4), new T.Matrix4().makeRotationY(PI / 4).setPosition(x, 3.5, z), bez[(i + (k > 0)) % 4]); y.kutu(x - k * 1.75, 1.6, z, .1, 1.1, 3, '#4a3a2c'); }
  // Dönme dolap
  const D = new T.Group(), d = new Yapi(), I = new Yapi(), R = 15;
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, b = (i + 1) / 16 * 2 * PI, P = (t, r, z) => V(Math.cos(t) * r, Math.sin(t) * r, z); for (const q of [-1, 1]) { d.boru(P(a, R, q), P(b, R, q), .13, .13, '#e9e4d8', 5); d.boru(V(0, 0, q), P(a, R, q), .07, .07, '#e9e4d8', 4); I.top(P(a, R, q * 1.15), .22, '#fff', 6); I.top(P(a, R * .6, q * 1.15), .16, '#fff', 6); } const c = P(a, R + .3, 0); d.kutu(c.x, c.y, 0, 1.7, 1.7, 1.7, bez[i % 4]); }
  D.add(d.ag(), I.ag(isikli(s.ortam === 'gunduz' ? '#ddd' : '#ffd27a'))); D.position.set(-62, 18, 74); D.rotation.y = 1.1; g.add(D); s.anim.push(t => { D.children.forEach(c => { c.rotation.z = t * .06; }); });
  for (const k of [-1, 1]) y.boru(V(-62 + k * 3, 0, 74 - k * 6), V(-62, 18, 74), .35, .3, '#cfcabd', 6);
}
function kabin(y, m) {
  if (!m.kabin) return; const [x, z, hx, hz] = m.kabin;
  if (m.cins === 'arena') { y.kutu(x, .5, z, hx * 2, 1, hz * 2, '#1a1b1e'); for (let i = -1; i < 2; i++) y.kutu(x - .4, 1.15, z + i * 1.4, .5, .35, .9, '#34373d'); return; }
  const h = m.cins === 'stadyum' ? 3.4 : 4;
  y.kutu(x, .35, z, hx * 2, .7, hz * 2, '#202225'); for (const a of [-1, 1]) for (const b of [-1, 1]) y.kutu(x + a * (hx - .1), h / 2, z + b * (hz - .1), .2, h, .2, '#6d7276');
  y.kutu(x, h, z, hx * 2 + .3, .2, hz * 2 + .3, '#17181a'); y.kutu(x, 1.2, z, hx * 1.4, 1, hz * 1.5, '#2c2f34'); y.kutu(x, 2.4, z, hx * 1.9, 1.6, hz * 1.9, '#121315');
}

// ---- Sahneler ----
function konserSahne(g, m, s) {
  const S = m.sahne, w = S.w, d = S.d, h = S.h, y = new Yapi(), k = new T.Group(); k.position.set(S.x, 0, S.z); k.rotation.y = S.yaw; g.add(k); s.sahneG = k;
  y.kutu(0, h - .1, -d / 2, w, .2, d, '#222327'); y.kutu(0, h / 2, -.05, w, h, .1, '#101114'); for (const q of [-1, 1]) y.kutu(q * w / 2, h / 2, -d / 2, .1, h, d, '#101114');
  const et = S.cati || 8, L = new Yapi();
  if (S.cati) {
    const dx = w / 2 + .4, kal = '#8d9298';
    if (!S.asili) for (const a of [-1, 1]) for (const z of [-.6, -d + .4]) makas(y, V(a * dx, 0, z), V(a * dx, et, z), .7, kal);
    for (const z of [-.6, -d / 2, -d + .4]) makas(y, V(-dx - 1.5, et, z), V(dx + 1.5, et, z), .7, kal); for (const a of [-1, 1]) makas(y, V(a * dx, et, -.6), V(a * dx, et, -d + .4), .7, kal);
    if (!S.asili) y.kutu(0, et + .6, -d / 2, w + 4, .15, d + 3, '#17181b');
    for (const a of [-1, 1]) for (let i = 0; i < 8; i++) y.kutu(a * (w / 2 + 1.6), et - 1.2 - i * .42, .4 - i * i * .012, 1.3, .38, .8, '#0c0d0e'); // hoparlör dizisi
    if (S.kule) for (const a of [-1, 1]) { makas(y, V(a * (w / 2 + 1.6), 0, .4), V(a * (w / 2 + 1.6), S.kuleH, .4), 1.7, '#6e7378'); y.kutu(a * (w / 2 + 1.6), et / 2, .4, 1.7, et, 1.7, '#141518'); }
    for (const z of [-.6, -d / 2]) for (let i = 0; i < 9; i++) { const x = (i / 8 - .5) * w; y.boru(V(x, et - .4, z), V(x, et - .85, z + .1), .16, .2, '#0b0b0c', 8); L.ekle(new T.CircleGeometry(.17, 12), new T.Matrix4().makeRotationX(PI / 2 - .25).setPosition(x, et - .87, z + .12), '#fff'); }
  } else for (const a of [-1, 1]) { makas(y, V(a * (w / 2 - .5), h, -.6), V(a * (w / 2 - .5), h + 6.5, -.6), .45, '#33363a'); for (let i = 0; i < 6; i++) y.kutu(a * (w / 2 - .5), h + 6 - i * .3, -.2, .8, .27, .5, '#0c0d0e'); for (let i = 0; i < 4; i++) L.ekle(new T.CircleGeometry(.14, 10), new T.Matrix4().setPosition(a * (w / 2 - .5) - .45 + i * .3, h + 6.6, 0), '#fff'); }
  // Ekipman
  for (const x of [-.32, -.2, .2, .32]) y.kutu(x * w, h + .75, -d * .62, 1.1, 1.5, .55, '#17181a'); for (let i = -3; i <= 3; i++) y.kutu(i * w / 8, h + .15, -.7, .6, .3, .45, '#0d0e0f');
  y.kutu(0, h + .35, -d * .68, 4, .7, 3, '#1b1c20'); const dz = -d * .68, dh = h + .7; for (const [x, r, q, yy] of [[0, .32, .5, .35], [-.55, .2, .25, .75], [.55, .2, .25, .75], [-.95, .24, .4, .35], [.95, .18, .2, .6]]) y.ekle(new T.CylinderGeometry(r, r, q, 14), (x ? new T.Matrix4() : new T.Matrix4().makeRotationX(PI / 2)).setPosition(x, dh + yy, dz + .5), '#b3261a');
  for (const x of [-1.25, 1.2, -.3]) y.ekle(new T.CylinderGeometry(.3, .3, .02, 14), new T.Matrix4().makeRotationX(.25).setPosition(x, dh + 1.15, dz + .4), '#d2a743');
  k.add(y.ag()); k.add(L.ag(isikli('#fff')));
  const ekip = [tek({ durus: 'sarki', ust: '#e8e4da', alt: '#17171a', sac: '#3a1c10' }), tek({ durus: 'gitar', ust: '#23262e', alt: '#22304a', gitar: '#9c2417' }), tek({ durus: 'gitar', ust: '#7a1b1b', alt: '#111', gitar: '#d9b25a', sac: '#7a4a22' }), tek({ durus: 'otur', ust: '#3a3a3a', alt: '#111' })];
  const yer = [[0, -2.2], [-w * .24, -3], [w * .24, -3.2], [0, dz - .35]]; ekip.forEach((e, i) => { e.position.set(yer[i][0], i === 3 ? dh + .45 : h, yer[i][1]); k.add(e); });
  s.anim.push(t => ekip.forEach((e, i) => { if (i < 3) { e.position.y = h + Math.abs(Math.sin(t * 3.3 + i)) * .05; e.rotation.y = Math.sin(t * .7 + i * 2) * .45; e.position.x = yer[i][0] + Math.sin(t * .3 + i * 1.7) * w * (i ? .04 : .09); } }));
  // Arka LED perde
  const u = { t: { value: 0 } }, kare = S.harabe ? null : new T.Mesh(new T.PlaneGeometry(w * .86, et - h - 1.6), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float t; void main(){ vec2 q=(v-.5)*vec2(2.4,1.); float r=length(q); float a=atan(q.y,q.x); float i=.5+.5*sin(a*12.+t*.6+sin(r*7.-t*1.4)*2.); float g=smoothstep(.02,.0,abs(r-.32-.03*sin(t*3.3)));
      vec3 c=mix(vec3(.35,.02,.05),vec3(1.,.28,.06),i*smoothstep(1.4,.2,r))*(1.-.5*r)+g*vec3(1.2,.9,.6); c*=.72+.28*step(.25,fract(v.x*180.))*step(.25,fract(v.y*90.)); gl_FragColor=vec4(c*.8,1.); }` }));
  if (kare) { kare.position.set(0, h + (et - h) / 2 - .1, -d + .9); k.add(kare); s.anim.push(t => { u.t.value = t; }); }
  // Yan ekranlar: sahne kamerasının canlı görüntüsü
  if (S.ekran) {
    const [ew, eh] = S.ekran, rt = new T.WebGLRenderTarget(640, Math.round(640 * eh / ew), { type: T.HalfFloatType }), cam = new T.PerspectiveCamera(17, ew / eh, .5, 60); cam.layers.set(1); k.add(cam);
    const em = new T.MeshBasicMaterial({ map: rt.texture }), ey = Math.max(h + eh / 2 + 1, et - eh / 2 - 1), ex = w / 2 + 3 + ew / 2 + (S.kule ? .6 : 0), fy = new Yapi();
    for (const a of [-1, 1]) { const e = new T.Mesh(new T.PlaneGeometry(ew, eh), em); e.position.set(a * ex, ey, .3); e.rotation.y = -a * .12; k.add(e); fy.kutu(a * ex, ey, .08, ew + .4, eh + .4, .3, '#0c0d0f', -a * .12); if (!S.asili) for (const q of [-1, 1]) makas(fy, V(a * ex + q * ew * .4, 0, -.5), V(a * ex + q * ew * .4, ey + eh / 2, -.5), .6, '#6e7378'); }
    k.add(fy.ag()); s.rt = rt; s.kamera = (r, sc, t) => { const p = ekip[0].position; cam.position.set(p.x + Math.sin(t * .2) * 3, h + 1.2, 7); cam.lookAt(k.localToWorld(V(p.x, h + 1.25, p.z))); r.setRenderTarget(rt); r.render(sc, cam); r.setRenderTarget(null); };
  }
  // Işık huzmeleri
  if (s.ortam !== 'gunduz') {
    const kg = new T.CylinderGeometry(.12, 1.5, 1, 18, 1, true); kg.translate(0, -.5, 0); const hz = [], ren = ['#ff5a36', '#ffc46b', '#ff2f5e', '#fff1d6'], by = S.cati ? et - .9 : h + 6.4;
    for (let i = 0; i < (S.cati ? 8 : 6); i++) {
      const b = new T.Mesh(kg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: renk(ren[i % 4]) } }, vertexShader: 'varying float f; void main(){ f=-position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float f; uniform vec3 c; void main(){ gl_FragColor=vec4(c,.17*pow(1.-f,1.6)); }' }));
      b.position.set(S.cati ? (i / 7 - .5) * w : (i < 3 ? -1 : 1) * (w / 2 - .5), by, S.cati ? -.4 : 0); b.scale.set(1, S.cati ? et * 2.2 : 15, 1); k.add(b); hz.push(b);
    }
    s.anim.push(t => hz.forEach((b, i) => { b.rotation.x = -.75 - .5 * Math.sin(t * .5 + i * .8); b.rotation.z = .55 * Math.sin(t * .37 + i * 1.3); }));
    const on = new T.SpotLight('#ffe2bd', 60 * et, 0, .5, .7, 1.4); on.position.set(0, et + 2, 12); on.target.position.set(0, h + 1, -3); k.add(on, on.target);
    const ar = new T.PointLight('#ff5b34', 26 * w, 90, 1.5); ar.position.set(0, et - 1, -d * .4); k.add(ar); const sc = new T.PointLight('#ffb48a', 20 * w, 130, 1.4); sc.position.set(0, et * .8, 7); k.add(sc); s.anim.push(t => { sc.intensity = 20 * w * (.8 + .3 * Math.sin(t * 3.3)); });
  }
  k.traverse(o => { if (!s.rt || o.material === undefined || o.material.map !== s.rt.texture) o.layers.enable(1); });
}
function tiyatroSahne(g, m, s) {
  const S = m.sahne, h = S.h, w = S.w, d = S.d, y = new Yapi(), k = new T.Group(); k.position.set(S.x, 0, S.z); g.add(k);
  for (let i = 0; i < w / .3; i++) y.kutu(-w / 2 + .15 + i * .3, h - .05, -d / 2, .3, .1, d, i % 2 ? '#6e4a2e' : '#7a5435'); y.kutu(0, h / 2, -.05, w, h, .12, '#2a1a12');
  const tas = S.harabe; if (!tas) { y.kutu(0, h + 4.5, -d + .3, w + 6, 9, .2, '#2b4a63'); for (const a of [-1, 1]) y.kutu(a * (w / 2 + 1.5), h + 4.5, -d / 2, .2, 9, d, '#15100e'); y.kutu(0, h + 9.4, -d / 2, w + 5, .2, d, '#0d0b0a'); }
  const X = tas ? 0 : 0, dz = tas ? -3 : -6; // oturma odası dekoru
  if (!tas) { y.kutu(-3.4, h + 1.9, dz - 1.5, 5, 3.8, .15, '#c9b89a'); y.kutu(3.4, h + 1.9, dz - 1.5, 5, 3.8, .15, '#c9b89a'); y.kutu(0, h + 3.3, dz - 1.5, 2, 1, .15, '#c9b89a'); y.kutu(-3.6, h + 2, dz - 1.4, 1.7, 1.9, .06, '#8fb8d6'); for (const q of [-4.45, -3.6, -2.75]) y.kutu(q, h + 2, dz - 1.36, .09, 2, .08, '#5b3b22'); y.kutu(3.6, h + 1.2, dz - 1.15, 2, 2.4, .5, '#5b3b22'); for (let i = 0; i < 34; i++) y.kutu(2.75 + (i % 12) * .15, h + .55 + Math.floor(i / 12) * .7, dz - .88, .1, .4, .12, ['#a5311f', '#2d5c6e', '#c69a3b', '#3c5a37'][i % 4]); }
  y.kutu(X - 2.6, h + .4, dz + .5, 2.2, .45, .9, '#2f6266'); y.kutu(X - 2.6, h + .8, dz + .15, 2.2, .8, .25, '#2f6266'); y.kutu(2, h + .74, dz + 1.4, 1.5, .07, 1, '#5b3b22'); for (const a of [-.65, .65]) for (const b of [-.4, .4]) y.kutu(2 + a, h + .37, dz + 1.4 + b, .07, .74, .07, '#5b3b22');
  k.add(y.ag()); const o = [tek({ durus: 'uzan', ust: '#8c1c22', alt: '#8c1c22', etek: 1, uzunKol: 1, sac: '#2a130b' }), tek({ durus: 'uzan', ust: '#26344a', alt: '#1b1f28', uzunKol: 1 }), tek({ durus: 'dur', ust: '#dcd2bb', alt: '#5a4a38', uzunKol: 1, sac: '#8c8a86' }), tek({ durus: 'otur', ust: '#456b4a', alt: '#2e2a26' })];
  [[-.7, -2.4, 1.3], [1.1, -2.6, -1.2], [4.6, -3.2, -.7], [-2.6, dz + .5, .2]].forEach((q, i) => { o[i].position.set(q[0], h + (i === 3 ? .2 : 0), q[1]); o[i].rotation.y = q[2]; k.add(o[i]); }); s.anim.push(t => { o[0].rotation.y = 1.3 + Math.sin(t * .6) * .25; o[1].rotation.y = -1.2 + Math.sin(t * .8 + 1) * .2; o[2].position.x = 4.6 + Math.sin(t * .2) * .8; });
  sahneIsik(k, S, 1);
}
function sahneIsik(k, S, g) { for (const a of [-1, 1]) { const l = new T.SpotLight(a < 0 ? '#ffd9a6' : '#fff0dc', 520 * g, 0, .62, .6, 1.5); l.position.set(a * 7, S.h + 10, 12); l.target.position.set(a * -1, S.h, -4); k.add(l, l.target); } const p = new T.PointLight('#ffe0b5', 90 * g, 40, 1.5); p.position.set(0, S.h + 7, -4); k.add(p); }
function orkestraSahne(g, m, s) {
  const S = m.sahne, h = S.h, w = S.w, d = S.d, y = new Yapi(), k = new T.Group(); k.position.set(S.x, 0, S.z); g.add(k);
  y.kutu(0, h - .05, -d / 2, w, .1, d, '#b98a55'); y.kutu(0, h / 2, -.05, w, h, .12, '#5b351d');
  for (let i = 0; i < 9; i++) { const x = (i - 4) * w / 8.4; y.kutu(x, h + 4.2, -d + .6 + Math.abs(i - 4) * .22, w / 8.6, 8.4, .2, i % 2 ? '#b07a45' : '#c08a52', (4 - i) * -.06); } for (const a of [-1, 1]) for (let i = 0; i < 4; i++) y.kutu(a * (w / 2 - .1 - i * .28), h + 4.2, -1.8 - i * 2.3, .2, 8.4, 2.35, i % 2 ? '#b07a45' : '#c08a52', a * .14); y.kutu(0, h + 8.3, -d / 2, w, .2, d, '#a8743f');
  for (let i = 0; i < 9; i++) y.boru(V((i - 4) * .55, h + 4.6, -d + 1), V((i - 4) * .55, h + 7.6 - Math.abs(i - 4) * .28, -d + 1), .17, .17, '#d9d4c4', 10);
  const siy = '#131315', cal = [];
  [[2.7, 9], [4.1, 13], [5.5, 16], [6.9, 17], [8.2, 13]].forEach(([r, n], q) => { const hh = h + Math.max(0, q - 1) * .3; if (q > 1) y.ekle(new T.RingGeometry(r - .6, r + .75, 40, 1, 0, PI), new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, hh - .01, -1.4), '#a87a49'); if (q > 1) y.ekle(new T.CylinderGeometry(r - .6, r - .6, .3, 40, 1, true, PI / 2, PI), new T.Matrix4().setPosition(0, hh - .16, -1.4), '#7f5830');
    for (let i = 0; i < n; i++) { const a = PI * (.05 + .9 * i / (n - 1)), x = Math.cos(a) * r, z = -1.4 - Math.sin(a) * r, yw = Math.atan2(-x, -1.4 - z + 1.4 - .4); if (Math.abs(x) > w / 2 - 1 || z < -d + 1.6) continue; const f = new Yapi(); const kad = rast(q * 50 + i) > .5; figur(f, { durus: 'otur', ust: siy, alt: siy, uzunKol: 1, sac: ['#1b120d', '#4b2a16', '#7b6a58', '#120d0b'][Math.floor(rast(i + q * 9) * 4)], ten: kad ? '#c99a78' : '#b9805c' });
      if (q < 2) { f.ekle(new T.SphereGeometry(.17, 9, 7), new T.Matrix4().makeScale(.7, .28, 1.1).setPosition(-.12, .98, .24), '#8c4a1f'); f.boru(V(.3, .86, .3), V(-.32, 1.08, .3), .008, .008, '#e8dcc0', 3); } else if (q === 2) { f.ekle(new T.SphereGeometry(.24, 9, 7), new T.Matrix4().makeScale(.9, 1.5, .5).setPosition(0, .5, .48), '#7c3d18'); f.boru(V(0, .8, .45), V(0, 1.3, .25), .025, .02, '#2a170d', 5); } else if (q === 3) f.boru(V(-.05, 1.15, .14), V(0, .75, .5), .018, .03, '#1a1a1a', 6); else f.ekle(new T.ConeGeometry(.13, .5, 10, 1, true), new T.Matrix4().makeRotationX(-PI / 2 + .1).setPosition(0, 1.08, .5), '#d6a93f');
      f.kutu(0, .22, 0, .42, .04, .42, '#222'); f.kutu(0, .55, -.2, .4, .4, .03, '#222'); f.boru(V(0, 0, .95), V(0, .8, .95), .012, .012, '#222', 4); f.ekle(new T.PlaneGeometry(.45, .32), new T.Matrix4().makeRotationX(-.5).setPosition(0, .85, .92), '#e9e4d6');
      const a2 = f.ag(); a2.position.set(x, hh, z); a2.rotation.y = yw; k.add(a2); cal.push(a2); } });
  y.kutu(0, h + .15, -1.2, 1.3, .3, 1.2, '#7f5830'); k.add(y.ag());
  const sef = tek({ durus: 'uzan', ust: siy, alt: siy, uzunKol: 1, sac: '#b9b4ac' }); sef.position.set(0, h + .3, -1.2); sef.rotation.y = PI; k.add(sef); s.anim.push(t => { sef.rotation.y = PI + Math.sin(t * 1.4) * .3; sef.rotation.z = Math.sin(t * 2.8) * .03; cal.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.4 + i * .1) * .025; }); });
  sahneIsik(k, S, .8);
}
function golge(g, r) { const m = new T.Mesh(G.golge || (G.golge = new T.CircleGeometry(1, 16)), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .28, depthWrite: false })); m.rotation.x = -PI / 2; m.scale.setScalar(r); g.add(m); return m; }
function oyuncular(g, s, yer, sx, sz, hiz) {
  yer.forEach((q, i) => { const f = tek(q.o), b = golge(g, .45); g.add(f); s.anim.push(t => {
    const w = hiz * (.6 + rast(i) * .5), a = t * w + i * 2.1, c = t * w * .73 + i, x = q.x + Math.sin(a) * sx, z = q.z + Math.cos(c) * sz, vx = Math.cos(a) * sx * w, vz = -Math.sin(c) * sz * w * .73;
    f.position.set(x, Math.abs(Math.sin(t * 7 + i)) * .06, z); f.rotation.y = Math.atan2(vx, vz); b.position.set(x, .03, z); }); });
}
function futbolOyun(g, y, m, s) {
  const Wf = 105 + 2 * (m.canak.a - 52.5), Df = 68 + 2 * (m.canak.b - 34);
  const ag = new T.Mesh(new T.PlaneGeometry(7.32, 2.44), 0), D = [[-50, 0], [-36, -20], [-38, -7], [-38, 7], [-35, 20], [-18, -14], [-20, 2], [-16, 16], [-3, -20], [2, 3], [-1, 19]];
  const [ev, dep] = s.renk, yer = []; D.forEach(([x, z], i) => { const f = (u, a) => ({ durus: 'kos', ust: i ? u : a, alt: i ? '#fff' : '#222', corap: i ? u : a, sort: 1, ten: ['#c98f69', '#8a5638', '#d9a884'][i % 3], sac: i % 4 ? '#17100c' : '#8a6236' }), F = m.ozel ? (u, a) => Object.assign(f(u, a), i ? { alt: '#14264f', corap: '#14264f' } : {}) : f; yer.push({ x, z, o: F(ev, m.ozel ? '#3a9a55' : '#d9b91e') }, { x: -x * .82 + 4, z: z * .9 + 2, o: f(dep, '#2fa7a0') }); }); yer.push({ x: 6, z: -5, o: { durus: 'kos', ust: '#111', alt: '#111', corap: '#111', sort: 1 } });
  oyuncular(g, s, yer, 3.4, 2.6, .45); const top = new T.Mesh(new T.SphereGeometry(.13, 14, 10), new T.MeshLambertMaterial({ color: '#fff' })), tb = golge(g, .16); g.add(top); s.anim.push(t => { const x = Math.sin(t * .31) * 26, z = Math.sin(t * .47 + 1) * 17; top.position.set(x, .13 + Math.abs(Math.sin(t * 1.3)) * 1.1, z); tb.position.set(x, .035, z); });
  const net = tuval(256, 128, (c, w, h) => { c.strokeStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i <= w; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let i = 0; i <= h; i += 8) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }), nm = new T.MeshBasicMaterial({ map: net, transparent: true, side: T.DoubleSide, depthWrite: false });
  for (const k of [-1, 1]) { const x = k * 52.5; for (const z of [-3.66, 3.66]) { y.boru(V(x, 0, z), V(x, 2.44, z), .06, .06, '#fff', 8); const n = new T.Mesh(new T.PlaneGeometry(2, 2.44), nm); n.position.set(x + k, 1.22, z); g.add(n); } y.boru(V(x, 2.44, -3.66), V(x, 2.44, 3.66), .06, .06, '#fff', 8); const n = new T.Mesh(new T.PlaneGeometry(7.32, 2.44), nm); n.rotation.y = PI / 2; n.position.set(x + k * 2, 1.22, 0); const u = new T.Mesh(new T.PlaneGeometry(2, 7.32), nm); u.rotation.x = -PI / 2; u.position.set(x + k, 2.44, 0); g.add(n, u); for (const z of [-34, 34]) { y.boru(V(x, 0, z), V(x, 1.5, z), .02, .02, '#fff', 5); y.kutu(x, 1.38, z + .17, .02, .25, .34, s.renk[0]); } }
  const pano = ['#e5391f', '#f2f2ee', '#1d5f66', '#e9b823']; const dz = 34 + Math.min(4, m.canak.b - 34 - 1), dx = 52.5 + Math.min(4.5, m.canak.a - 52.5 - 1); for (let i = 0; i < 16; i++) for (const k of [-1, 1]) y.kutu(-49 + i * 6.55, .45, k * dz, 6.5, .9, .12, pano[(i + (k > 0)) % 4]); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) for (const q of [-1, 1]) y.kutu(k * dx, .45, q * (8 + i * 6.2), .12, .9, 6.1, pano[i]);
}
function basketOyun(g, y, m, s) {
  const zem = yuzey(46, 27, .02, basketSaha(46, 27)); g.add(zem); const yer = [], P = [[-9, 0], [-7, -4], [-7, 4], [-3, -2], [-4, 5]]; P.forEach(([x, z], i) => { const f = u => ({ durus: 'kos', ust: u, alt: u, corap: '#fff', sort: 1, ten: ['#7a4a30', '#c98f69', '#5e3825'][i % 3], ayak: '#eee', olcek: 1.12 }); yer.push({ x, z, o: f(s.renk[0]) }, { x: x + 1.5, z: z * .8, o: f(s.renk[1]) }); }); oyuncular(g, s, yer, 1.7, 1.2, .8);
  const top = new T.Mesh(new T.SphereGeometry(.13, 12, 10), new T.MeshLambertMaterial({ color: '#d2691e' })); g.add(top); s.anim.push(t => top.position.set(-3.5 + Math.sin(t * .6) * 2, .15 + Math.abs(Math.sin(t * 5)) * .9, Math.sin(t * .4) * 3));
  for (const k of [-1, 1]) { y.kutu(k * 16, .6, 0, 1.4, 1.2, 1, s.renk[0]); y.boru(V(k * 15.8, 1, 0), V(k * 14.6, 3.4, 0), .13, .1, '#d8dadc', 8); y.boru(V(k * 14.6, 3.4, 0), V(k * 12.85, 3.3, 0), .09, .09, '#d8dadc', 8); const c = new T.Mesh(new T.BoxGeometry(.04, 1.05, 1.8), new T.MeshLambertMaterial({ color: '#dfeaf0', transparent: true, opacity: .45 })); c.position.set(k * 12.8, 3.42, 0); g.add(c); for (const z of [-.9, .9]) y.kutu(k * 12.79, 3.42, z, .05, 1.05, .05, '#fff'); for (const q of [-.52, .52]) y.kutu(k * 12.79, 3.42 + q, 0, .05, .05, 1.85, '#fff'); y.ekle(new T.TorusGeometry(.225, .02, 6, 20), new T.Matrix4().makeRotationX(PI / 2).setPosition(k * 12.43, 3.05, 0), '#e5571f'); y.ekle(new T.CylinderGeometry(.22, .13, .42, 10, 2, true), new T.Matrix4().setPosition(k * 12.43, 2.83, 0), '#e8e8e8'); }
}
function boksOyun(g, y, m, s) {
  y.kutu(0, .6, 0, 7.2, 1.2, 7.2, '#1a1b1f'); y.kutu(0, 1.21, 0, 7.2, .04, 7.2, '#dfe3e6'); y.ekle(new T.CircleGeometry(1.2, 30), new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, 1.24, 0), s.renk[0]);
  const c = [[-3.05, -3.05], [3.05, -3.05], [3.05, 3.05], [-3.05, 3.05]]; c.forEach(([x, z], i) => { const [a, b] = c[(i + 1) % 4]; y.boru(V(x, 1.2, z), V(x, 2.6, z), .06, .06, '#ddd', 8); y.kutu(x, 1.95, z, .25, 1.1, .25, ['#e5391f', '#fff', '#1d5f66', '#fff'][i], PI / 4); [.42, .72, 1.02, 1.3].forEach((h, q) => y.boru(V(x, 1.2 + h, z), V(a, 1.2 + h, b), .018, .018, q % 2 ? '#fff' : '#e5391f', 5)); });
  const f = (u) => { const q = tek({ durus: 'uzan', ust: '#b57a55', alt: u, corap: '#b57a55', sort: 1, ayak: u }); const e = new Yapi(); for (const x of [-.25, .34]) e.top(V(x, 1.28, .45), .1, u, 9); q.add(e.ag()); g.add(q); return q; }, A = f('#c8281a'), B = f('#1d5f86'), H = tek({ durus: 'dur', ust: '#cfe0ea', alt: '#111' }); g.add(H);
  s.anim.push(t => { const a = t * .3, x = Math.sin(t * .23) * .9, z = Math.cos(t * .31) * .8, r = .62 + Math.sin(t * 1.7) * .12, b = Math.abs(Math.sin(t * 5)) * .04; A.position.set(x + Math.sin(a) * r, 1.23 + b, z + Math.cos(a) * r); B.position.set(x - Math.sin(a) * r, 1.23 + .04 - b, z - Math.cos(a) * r); A.rotation.y = a + PI; B.rotation.y = a; H.position.set(x + Math.cos(a) * 1.6, 1.23, z - Math.sin(a) * 1.6); H.rotation.y = Math.atan2(x - H.position.x, z - H.position.z); });
}

// ---- Kurulum ----
const SEYIRCI = { kadikoy: ['#f7c900', '#f7c900', '#14264f', '#14264f', '#1b3470', '#e9e5dc', '#26282c'], misafir: ['#a3201c', '#e9e5dc', '#a3201c', '#26282c'], mac: ['#b3221a', '#b3221a', '#e9e5dc', '#e9e5dc', '#7c1712', '#26282c', '#5d6470'], gece: ['#1c1d22', '#2b2d36', '#3b3f4b', '#6b2a26', '#7c7a74', '#283a4c', '#a89f8e', '#141417'], salon: ['#1b1c20', '#2a2430', '#5a1f28', '#3a4152', '#8b8378', '#1f2c3a', '#c9bfae'] };
function kurSahne(m, sec) {
  const g = new T.Group(), y = new Yapi(), s = { anim: [], ortam: sec.ortam, konser: m.olay === 'konser' && m.cins !== 'amfi', basket: m.olay === 'basketbol', renk: m.ozel ? ['#f7c900', '#a3201c'] : ['#c8281a', '#24507a'], grup: g };
  const acik = M.MEKANLAR[m.tur].acik, gece = s.ortam === 'gece', aks = s.ortam === 'aksam', gun = s.ortam === 'gunduz'; s.acik = acik; const ct = new Yapi(); s.cati = new T.Group(); g.add(s.cati); // çatı ayrı durur, dıştan bakışta gizlenir
  tribun(y, m);
  if (acik) { g.add(gokyuzu(s.ortam)); s.sis = GOK[s.ortam][1]; }
  ({ stadyum: stadyumKabuk, arena: arenaKabuk, salon: salonKabuk, amfi: amfiKabuk, festival: festivalKabuk })[m.cins](g, y, m, s, ct); kabin(y, m);
  if (m.cins === 'stadyum') { const W = 2 * m.canak.a, D = 2 * m.canak.b; g.add(yuzey(W, D, .01, futbolSaha(W, D))); if (m.olay === 'konser') { const q = yuzey(82, 62, .03, tuval(512, 512, (c, w, h) => { c.fillStyle = '#7d8286'; c.fillRect(0, 0, w, h); c.strokeStyle = '#6b7074'; for (let i = 0; i < w; i += 16) { c.strokeRect(i, -1, 16, h + 2); c.strokeRect(-1, i, w + 2, 16); } })); q.position.x = 11; g.add(q); } }
  const zr = { stadyum: '#6f7274', arena: '#33343a', amfi: '#8b8a5c', festival: '#5f7d3f' }[m.cins];
  if (zr) { const z = new T.Mesh(new T.CircleGeometry(m.cins === 'arena' ? 90 : 780, 48), new T.MeshLambertMaterial({ color: zr })); z.rotation.x = -PI / 2; z.position.y = -.03; g.add(z); }
  ({ futbol: () => futbolOyun(g, y, m, s), basketbol: () => basketOyun(g, y, m, s), boks: () => boksOyun(g, y, m, s), konser: () => konserSahne(g, m, s), tiyatro: () => tiyatroSahne(g, m, s), orkestra: () => orkestraSahne(g, m, s) })[m.olay]();
  g.add(y.ag()); if (ct.p.length) s.cati.add(ct.ag());
  // Işık
  let hemi, gunes;
  if (acik) {
    const spor = m.olay === 'futbol'; hemi = gun ? ['#dcecff', '#8a8571', 1.9] : aks ? ['#a9a7c9', '#6b5446', spor ? 1.9 : 1] : ['#7f90b8', '#2b2c34', spor ? 1.9 : m.cins === 'amfi' ? 1 : 1.15];
    gunes = gun ? ['#fff3da', 2.6, [80, 130, 60]] : aks ? ['#ffb27a', spor ? 1.5 : 1.3, [-140, 45, 70]] : ['#c8d6ff', spor ? 2 : .25, [30, 120, 40]];
  } else if (m.cins === 'arena') { hemi = s.konser ? ['#8a90a8', '#33313a', 1.3] : ['#fff4e4', '#5b4a3c', 1.25]; gunes = s.konser ? ['#8090c0', .15, [0, 50, 0]] : ['#fff6e8', m.olay === 'boks' ? .9 : 1.7, [6, 60, 10]]; } else { hemi = ['#ffd9ab', '#6b3a26', 1.5]; gunes = ['#ffcf94', .5, [0, 40, 30]]; }
  const hl = new T.HemisphereLight(...hemi), dl = new T.DirectionalLight(gunes[0], gunes[1]); dl.position.set(...gunes[2]); g.add(hl, dl);
  if (m.olay === 'boks') { const l = new T.SpotLight('#fff', 900, 0, .35, .5, 1.4); l.position.set(0, 16, 0); g.add(l, l.target); }
  if (m.cins === 'amfi' && !gun) for (const a of [-1, 1]) { const l = new T.SpotLight('#ffc98c', 170, 0, .6, .8, 1.4); l.position.set(a * 17, 9, 3); l.target.position.set(a * -3, 3, -9); g.add(l, l.target); }
  g.traverse(o => { if (o.isLight) o.layers.enable(1); });
  kalabalik(m, s, sec);
  return s;
}
// Seyirci ve boş koltuklar; doluluk değişince yalnız burası yenilenir
function kalabalik(m, s, sec) {
  if (s.kala) { s.grup.remove(s.kala); s.kala.children.forEach(c => c.dispose()); }
  const K = s.kala = new T.Group(); s.grup.add(K);
  const pal = (m.ozel && m.olay === 'futbol' ? SEYIRCI.kadikoy : m.olay === 'futbol' || m.olay === 'basketbol' ? SEYIRCI.mac : m.cins === 'salon' ? SEYIRCI.salon : gunRenk(s)).map(renk), koltukR = { stadyum: ['#b3221a', '#b3221a', '#e2e0da'], arena: ['#26282e', '#7d1f1c'], salon: ['#8e1518'], amfi: ['#d9c7a4'], festival: ['#e6e2d8'] }[m.cins].map(renk), kap = renk('#55585c');
  s.dolu = i => !m.bolgeler[m.B[i]].kapali && rast(i * 1.37 + 5) < sec.doluluk;
  const mis = SEYIRCI.misafir.map(renk), kad = ['#f2c200', '#14264f'].map(renk);
  s.giysi = i => m.olay === 'futbol' && m.bolgeler[m.B[i]].misafir ? mis[Math.floor(rast(i * 3 + 1) * 4)] : pal[Math.floor(rast(i * 3 + 1) * pal.length)]; s.koltukRenk = i => { const b = m.bolgeler[m.B[i]]; return b.kapali ? kap : m.ozel && b.tribun ? kad[(m.S[i] >> 2) % 3 === 1 ? 1 : 0] : koltukR[m.cins === 'stadyum' ? (b.kat === 'Üst tribün' && m.S[i] % 8 > 5 ? 2 : 0) : m.B[i] % koltukR.length]; };
  s.seyirciVar = i => s.dolu(i); const o = new T.Matrix4();
  m.bolgeler.forEach(b => {
    const D = [], B = []; for (let i = b.bas; i < b.son; i++) (s.dolu(i) ? D : B).push(i);
    const koy = (L, gg, kisi) => { if (!L.length) return; const q = new T.InstancedMesh(gg, UZAK, L.length); L.forEach((i, j) => { matris(m, i, o, kisi ? m.boy[i] / 1.75 : 1); q.setMatrixAt(j, o); q.setColorAt(j, kisi ? s.giysi(i) : s.koltukRenk(i)); }); K.add(q); };
    koy(D, geo('uk' + b.tur, () => kisiGeo(b.tur, false)), true); if (b.tur === 'koltuk') koy(B, geo(b.tas ? 'ut' : 'ub', () => koltukGeo(false, b.tas)), false);
  });
}
const gunRenk = s => s.ortam === 'gunduz' ? ['#d9d2c3', '#c4463a', '#3f6f8c', '#e0b13c', '#f2efe8', '#2d3440', '#7a9a6b', '#d98c7a'] : SEYIRCI.gece;
function matris(m, i, o, s) { const a = Math.atan2(-m.NX[i], -m.NZ[i]), c = Math.cos(a) * s, n = Math.sin(a) * s; return o.set(c, 0, n, m.X[i], 0, s, 0, m.Y[i], -n, 0, c, m.Z[i], 0, 0, 0, 1); }
const YAKIN_R = 26, AYRINTI_R = 5;
// Seçilen koltuğun çevresi ayrıntılı modellerle
function yakinCevre(m, s, sec, eski) {
  if (eski) { s.grup.remove(eski); eski.children.forEach(c => c.dispose()); }
  const g = new T.Group(), L = {}, o = new T.Matrix4(), X = m.X[sec], Y = m.Y[sec], Z = m.Z[sec], koy = (k, i, b, r) => (L[k] = L[k] || []).push([i, b, r]);
  U.uGoz.value.set(X, Y, Z); U.uYak.value = YAKIN_R - .001;
  for (let i = 0; i < m.n; i++) { const u = Math.hypot(m.X[i] - X, m.Y[i] - Y, m.Z[i] - Z); if (i === sec || u >= YAKIN_R) continue; const b = m.bolgeler[m.B[i]]; if (b.tur === 'koltuk') koy(b.tas ? 'yt' : u < AYRINTI_R ? 'yb' : 'ub', i, 1, s.koltukRenk(i)); if (s.seyirciVar(i)) koy((u < AYRINTI_R ? 'yk' : 'ok') + b.tur, i, (s.boyu ? s.boyu(i) : m.boy[i]) / 1.75, s.giysi(i)); }
  for (const k in L) { const q = new T.InstancedMesh(geo(k, () => k === 'yb' ? koltukGeo(true) : k === 'yt' ? koltukGeo(true, true) : k === 'ub' ? koltukGeo(false) : kisiGeo(k.slice(2), k[0] === 'o' ? 'orta' : true)), YAKIN, L[k].length); L[k].forEach(([i, b, r], j) => { q.setMatrixAt(j, matris(m, i, o, b)); q.setColorAt(j, r); }); g.add(q); }
  s.grup.add(g); return g;
}
function yokEt(s) { s.grup.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && o.geometry !== G.golge) o.geometry.dispose(); if (o.material && o.material !== MAT && o.material !== UZAK && o.material !== YAKIN) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); if (s.rt) s.rt.dispose(); }
kok.Sahne = { kurSahne, kalabalik, yakinCevre, yokEt, U, YAKIN_R };
})(this);
