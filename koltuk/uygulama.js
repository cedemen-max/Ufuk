// Arayüz, kamera, oturma planı ve karşılaştırma
{
const T = THREE, M = Mekan, S = Sahne, $ = id => document.getElementById(id), kis = (v, a, b) => Math.max(a, Math.min(b, v));
const kac = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), slug = s => s.toLocaleLowerCase('tr').replace(/[ığüşöç]/g, c => ({ ı: 'i', ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c' })[c]).replace(/[^a-z0-9]+/g, '');
const sayi = (v, b) => v.toLocaleString('tr-TR', { maximumFractionDigits: b || 0, minimumFractionDigits: b || 0 });
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = { surum: 2, tur: 'kadikoy', olay: 'futbol', ayar: {}, ortam: 'gece', doluluk: .9, boy: 175, uzun: false, kayit: [] };
try { const k = JSON.parse(localStorage.getItem('koltuk') || '{}'); if (k.surum !== 2) { delete k.tur; delete k.olay; delete k.yer; } for (const a of ['tur', 'olay', 'ortam']) if (typeof k[a] === 'string') D[a] = k[a]; if (k.ayar && typeof k.ayar === 'object') D.ayar = k.ayar; if (k.boy > 100) D.boy = +k.boy; if (typeof k.doluluk === 'number') D.doluluk = k.doluluk; if (Array.isArray(k.kayit)) D.kayit = k.kayit.filter(q => q && M.MEKANLAR[q.tur] && M.MEKANLAR[q.tur].olaylar[q.olay] && /^data:image\/jpeg;base64,[\w+/=]+$/.test(q.resim)).slice(0, 6); D.yer = k.yer; } catch (e) {}
if (!M.MEKANLAR[D.tur]) D.tur = 'kadikoy'; if (!M.MEKANLAR[D.tur].olaylar[D.olay]) D.olay = Object.keys(M.MEKANLAR[D.tur].olaylar)[0];
const sakla = () => { try { localStorage.setItem('koltuk', JSON.stringify(Object.assign({}, D, { yer: yer() }))); } catch (e) {} };

let m, s, sec = -1, kalk = false, yakin = null, disari = false, zum = 1, yaw = 0, pit = 0, hYaw = 0, hPit = 0, ucus = null, onunde = -1, sonuc;
const yor = { a: .9, e: .55, r: 150 }, goz = new T.Vector3(), sc = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .06, 1700);
let R; try { R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('bekle').textContent = 'Bu tarayıcıda 3B görüntü açılamadı. Donanım hızlandırmayı açıp sayfayı yenile.'; throw e; }
R.toneMapping = T.ACESFilmicToneMapping; $('sahne').prepend(R.domElement); let oran = Math.min(devicePixelRatio || 1, 2);
const igne = new T.Mesh(new T.CylinderGeometry(.35, .35, 40, 8, 1, true).translate(0, 20, 0), new T.MeshBasicMaterial({ color: '#ff4a2a', transparent: true, opacity: .75, depthWrite: false })); sc.add(igne);

const blok = i => m.bolgeler[m.B[i]], yer = () => sec < 0 ? null : [blok(sec).ad, m.S[sec], m.K[sec]];
const terim = b => b.tur === 'koltuk' ? ['Sıra', 'Koltuk'] : ['Hat', 'Nokta'];
const adi = i => { const b = blok(i); return (/^\d/.test(b.ad) && !b.ad.includes('.') ? 'Blok ' : '') + b.ad; }, altAdi = i => { const [a, k] = terim(blok(i)); return `${a} ${M.siraNo(blok(i), m.S[i])}, ${k.toLocaleLowerCase('tr')} ${m.K[i] + 1}`; };

// ---- Mekan kurma ----
function mekanKur(istek) {
  $('bekle').hidden = false; $('bekle').textContent = 'Mekan kuruluyor…';
  setTimeout(() => {
    if (s) { sc.remove(s.grup); S.yokEt(s); } yakin = null; sec = -1; ucus = null;
    m = M.kur(D.tur, D.ayar[D.tur], D.olay); M.puanla(m);
    s = S.kurSahne(m, { ortam: D.ortam, doluluk: D.doluluk }); s.boyu = i => D.uzun && i === onunde ? 1.96 : m.boy[i]; sc.add(s.grup);
    sc.background = new T.Color(s.acik ? '#000' : '#08080a'); sc.fog = s.acik ? new T.Fog(s.sis, 140, 900) : null;
    S.U.uZip.value = m.olay === 'konser' && m.cins !== 'amfi' && !azHareket ? 1 : 0;
    R.toneMappingExposure = 1; H.sig(); arayuz();
    const v = M.MEKANLAR[D.tur], bi = ad => m.bolgeler.findIndex(b => b.ad === ad && !b.kapali); let i = istek ? bi(istek[0]) : -1;
    if (i >= 0) i = M.bul(m, i, istek[1] | 0, istek[2] | 0); else { const [ad, r] = v.ilk[D.olay]; let q = bi(ad); if (q < 0) q = m.bolgeler.findIndex(b => !b.kapali); i = M.bul(m, q, r, M.satirSay(m.bolgeler[q], Math.min(r, m.bolgeler[q].satir - 1)) >> 1); }
    const [cy, ry] = { stadyum: [5, 190], arena: [4, 62], salon: [4, 52], amfi: [6, 62], festival: [4, 105] }[m.cins]; yor.r = ry; yor.my = cy; yor.mz = { salon: 8, amfi: 12, festival: 42 }[m.cins] || 0; yor.a = m.on ? Math.atan2(m.on[0], m.on[1]) + .5 : .6; yor.e = m.cins === 'salon' ? .95 : .62; igne.scale.set(ry / 190, ry / 190, ry / 190);
    if (disari) disBak(false); koltukSec(i, false); boyut(); $('bekle').hidden = true;
  }, 30);
}
const dolu = i => s.dolu(i);
function koltukSec(i, ucarak) {
  if (i < 0 || i >= m.n || blok(i).kapali) return; const ilk = sec < 0, eski = ilk ? null : goz.clone(); sec = i;
  onunde = -1; let en = 1.7; const b = blok(i); // tam önündeki kişi
  for (let j = b.bas; j < b.son; j++) { const dx = m.X[j] - m.X[i], dz = m.Z[j] - m.Z[i], ileri = -(dx * m.NX[i] + dz * m.NZ[i]); if (ileri < .4 || !dolu(j)) continue; const q = Math.hypot(dx, dz) + Math.abs(dx * m.NZ[i] - dz * m.NX[i]); if (q < en) { en = q; onunde = j; } }
  olcum(); const h = new T.Vector3(...m.odak).sub(new T.Vector3(...sonuc.goz)); hYaw = Math.atan2(-h.x, -h.z); hPit = Math.atan2(h.y, Math.hypot(h.x, h.z)) * .8;
  yakin = S.yakinCevre(m, s, i, yakin); igne.position.set(m.X[i], m.Y[i] + 1.6, m.Z[i]); if (disari) { S.U.uYak.value = 0; yakin.visible = false; }
  const [x, y, z] = sonuc.goz; if (disari) goz.set(x, y, z); else if (ucarak && eski && !azHareket) ucusBasla(eski, yaw, pit, new T.Vector3(x, y, z), hYaw, hPit, 700); else { goz.set(x, y, z); yaw = hYaw; pit = hPit; }
  secimYaz(); H.ciz(); sakla(); const y2 = yer(), hs = '#' + [D.tur, D.olay, slug(y2[0]), M.siraNo(blok(i), y2[1]), y2[2] + 1].join('-'); try { if (location.hash !== hs) history.replaceState(null, '', hs); } catch (e) {}
}
function ucusBasla(a, ay, ap, b, by, bp, ms, bitti) { while (by - ay > Math.PI) by -= 2 * Math.PI; while (by - ay < -Math.PI) by += 2 * Math.PI; ucus = { a, b, ay, by, ap, bp, t0: performance.now(), ms, kemer: Math.min(14, a.distanceTo(b) * .12), bitti }; }
function olcum() {
  const o = { boy: D.boy / 100, kalk, dolu, boyu: s.boyu }; sonuc = M.gorus(m, sec, o); sonuc.puan = M.puan(m, sonuc, sonuc.gorunen);
  $('tAd').textContent = adi(sec); $('tAlt').textContent = altAdi(sec) + ' · ' + blok(sec).kat;
  const r = sonuc, yan = r.aci === null ? [m.olay === 'boks' ? sayi(r.dik) + '°' : r.yon > 60 ? 'Yan çizgi' : r.yon < 25 ? 'Kale arkası' : 'Köşe', m.olay === 'boks' ? 'Yukarıdan bakış açısı' : 'Sahaya göre konum'] : [sayi(r.aci) + '°', 'Sahnenin karşısından sapma'];
  if (m.olay === 'basketbol' && yan[0] === 'Kale arkası') yan[0] = 'Pota arkası';
  $('say').innerHTML = [[sayi(r.uzak) + ' m', m.hedefAd], ['%' + sayi(r.gorunen * 100), m.gorAd], yan, [sayi(r.mm) + ' mm', 'Kol boyu uzaklıkta tuttuğun cetvelde bir insanın boyu']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  const c = [`Görüş puanı 100 üzerinden ${r.puan}.`]; if (blok(sec).misafir && m.olay === 'futbol') c.push('Burası misafir takım bölümü.'); if (blok(sec).not) c.push(blok(sec).not); if (r.yapi > .02) c.push(`Yüzde ${sayi(r.yapi * 100)} kadarını ${r.neden.join(' ve ')} kapatıyor.`); if (r.kala > .02) c.push(`Yüzde ${sayi(r.kala * 100)} kadarı öndekilerin arkasında kalıyor${kalk || blok(sec).tur === 'ayakta' ? '' : '; ayağa kalkarsan değişebilir'}.`);
  if (r.gorunen > .97) c.push('Önün açık.'); if (r.aci > 55) c.push('Çok yandan bakıyorsun; sahnenin arka köşesi ve dekor zor seçilir.'); if (r.mm < 14) c.push('Yüz ifadeleri buradan seçilmez, dürbün işe yarar.'); if (r.dik > 32) c.push('Oldukça dik bir açıyla aşağı bakıyorsun.'); $('yorum').textContent = c.join(' ');
}

// ---- Kamera ----
function disBak(d) { disari = d; $('disari').setAttribute('aria-pressed', d); $('disari').textContent = d ? 'Koltuğa dön' : 'Dıştan bak'; igne.visible = d; if (s) s.cati.visible = !d; if (!m || sec < 0) return; S.U.uYak.value = d ? 0 : S.YAKIN_R - .001; if (yakin) yakin.visible = !d; }
function yorPoz() { const c = Math.cos(yor.e); return new T.Vector3(Math.sin(yor.a) * c * yor.r, yor.my + Math.sin(yor.e) * yor.r, yor.mz + Math.cos(yor.a) * c * yor.r); }
$('disari').onclick = () => { if (sec < 0) return; if (!disari) { disBak(true); zumla(1); return; } const p = yorPoz(), g = new T.Vector3(...sonuc.goz), d = new T.Vector3(0, yor.my, yor.mz).sub(p); disBak(false); if (azHareket) { goz.copy(g); yaw = hYaw; pit = hPit; } else ucusBasla(p, Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z)), g, hYaw, hPit, 1500); };
$('ortala').onclick = () => { if (disari || ucus) return; ucusBasla(goz.clone(), yaw, pit, goz.clone(), hYaw, hPit, azHareket ? 1 : 350); zumla(1); };
$('kalk').onclick = () => { kalk = !kalk; $('kalk').setAttribute('aria-pressed', kalk); olcum(); if (!disari) ucusBasla(goz.clone(), yaw, pit, new T.Vector3(...sonuc.goz), yaw, pit, azHareket ? 1 : 350); };
function zumla(v) { zum = kis(v, 1, 8); $('zum').value = zum; $('zumS').textContent = sayi(zum, zum < 2 && zum > 1 ? 1 : 0) + '×'; } $('zum').oninput = e => zumla(+e.target.value);
const el = R.domElement, P = new Map(); let ara = 0, kay = 0;
el.onpointerdown = e => { el.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); kay = P.size > 1 ? 99 : 0; ara = 0; };
el.onpointermove = e => {
  const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); kay += Math.abs(dx) + Math.abs(dy);
  if (P.size === 2) { const [a, b] = [...P.values()], u = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ara) disari ? yorZum(ara / u) : zumla(zum * u / ara); ara = u; return; }
  if (disari) { yor.a -= dx * .006; yor.e = kis(yor.e + dy * .005, .06, 1.5); } else if (!ucus) { const k = cam.fov * Math.PI / 180 / el.clientHeight; yaw += dx * k; pit = kis(pit + dy * k, -1.4, 1.4); H.ciz(); }
};
el.onpointerup = el.onpointercancel = e => { const tik = P.size === 1 && kay < 6 && e.type === 'pointerup'; P.delete(e.pointerId); ara = 0; if (tik && disari) disTikla(e); };
el.addEventListener('wheel', e => { e.preventDefault(); disari ? yorZum(Math.exp(e.deltaY * .001)) : zumla(zum * Math.exp(-e.deltaY * .0015)); }, { passive: false });
const yorZum = k => { yor.r = kis(yor.r * k, 12, 320); };
function disTikla(e) { // ekranda tıklanan yere en yakın, kameraya bakan koltuk
  const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(x / r.width * 2 - 1, 1 - y / r.height * 2), cam);
  const v = ray.intersectObjects(s.grup.children.filter(o => o.isMesh && !o.material.isShaderMaterial), false)[0]; if (!v) return; let en = 9, i = -1; for (let j = 0; j < m.n; j++) { if (blok(j).kapali) continue; const d = Math.hypot(m.X[j] - v.point.x, m.Y[j] - v.point.y, m.Z[j] - v.point.z); if (d < en) { en = d; i = j; } } if (i >= 0) koltukSec(i, false);
}
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA|SUMMARY/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; const k = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; if (k) { e.preventDefault(); adim(...k); } });
function adim(r, k) { if (sec < 0) return; const b = blok(sec), bi = m.B[sec], ys = m.S[sec] + r; if (ys < 0 || ys >= b.satir) return; const a = M.satirSay(b, m.S[sec]), c = M.satirSay(b, ys); koltukSec(M.bul(m, bi, ys, r ? Math.round((m.K[sec] + .5) / a * c - .5) : m.K[sec] + k), true); }
$('adim').onclick = e => { const d = e.target.dataset; if (d.r) adim(+d.r, +d.k); };
function boyut() { const w = $('sahne').clientWidth, h = $('sahne').clientHeight; if (!w || !h) return; R.setPixelRatio(oran); R.setSize(w, h, false); cam.aspect = w / h; }
const boyG = new ResizeObserver(() => { boyut(); H.sig(); H.ciz(); }); boyG.observe($('sahne')); boyG.observe($('plan'));
function kameraKoy(simdi) {
  const a = cam.aspect, taban = 2 * Math.atan(Math.tan(kis(a > 1.2 ? 50 : 62, 40, 70) * Math.PI / 360)) * 180 / Math.PI; let z = zum;
  if (disari) { cam.position.copy(yorPoz()); cam.lookAt(0, yor.my, yor.mz); cam.near = 1; z = 1; }
  else {
    if (ucus) { let t = kis((simdi - ucus.t0) / ucus.ms, 0, 1); const u = t; t = t * t * (3 - 2 * t); goz.lerpVectors(ucus.a, ucus.b, t); goz.y += Math.sin(t * Math.PI) * ucus.kemer; yaw = ucus.ay + (ucus.by - ucus.ay) * t; pit = ucus.ap + (ucus.bp - ucus.ap) * t; if (u >= 1) { ucus = null; H.ciz(); } }
    cam.position.copy(goz); cam.rotation.set(pit, yaw, 0, 'YXZ'); cam.near = .06;
  }
  cam.fov = 2 * Math.atan(Math.tan(taban * Math.PI / 360) / z) * 180 / Math.PI; cam.updateProjectionMatrix();
}
let son = 0, yavas = 0, kare = 0;
function dongu(t) {
  requestAnimationFrame(dongu); if (!s || sec < 0 || document.hidden) { son = 0; return; }
  const dt = son ? t - son : 16; son = t; yavas = yavas * .95 + dt * .05; if (++kare > 90 && yavas > 34 && oran > .8) { oran = Math.max(.75, oran * .8); kare = 0; boyut(); } // zayıf cihazda çözünürlük düşer
  ciz(t);
}
function ciz(t) { const z = azHareket ? 4 : t / 1000; S.U.uT.value = z; s.anim.forEach(f => f(z)); if (s.kamera && (kare % 2 === 0)) s.kamera(R, sc, z); kameraKoy(t); R.render(sc, cam); }

// ---- Oturma planı ----
const H = (() => {
  const c = $('harita'), g = c.getContext('2d'); let k = 1, x0 = 0, y0 = 0, w = 0, h = 0, taban = 1, kutu, hx, hy, iz, arka, eskiAnahtar = '';
  const renkler = () => { const cs = getComputedStyle(document.documentElement), t = document.createElement('i'); document.body.append(t); const al = v => { t.style.color = `var(${v})`; return getComputedStyle(t).color; }, r = { h0: al('--h0'), h1: al('--h1'), ink: al('--ink'), v: al('--vurgu'), kap: al('--kapali'), bg: al('--bg'), so: al('--soluk') }; t.remove(); const n = q => { const a = q.match(/[\d.]+/g).map(Number); return q.startsWith('color(') ? a.slice(-3).map(v => v * 255) : a; }, a = n(r.h0), b = n(r.h1); r.ton = Array.from({ length: 12 }, (_, i) => `rgb(${[0, 1, 2].map(q => Math.round(a[q] + (b[q] - a[q]) * i / 11))})`); return r; };
  function hazirla() { hx = new Float32Array(m.n); hy = new Float32Array(m.n); kutu = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < m.n; i++) { const b = blok(i); hx[i] = m.X[i] + m.NX[i] * b.kay; hy[i] = m.Z[i] + m.NZ[i] * b.kay; kutu[0] = Math.min(kutu[0], hx[i]); kutu[1] = Math.min(kutu[1], hy[i]); kutu[2] = Math.max(kutu[2], hx[i]); kutu[3] = Math.max(kutu[3], hy[i]); } for (const [, x, z] of m.yazilar || []) { kutu[0] = Math.min(kutu[0], x); kutu[2] = Math.max(kutu[2], x); kutu[1] = Math.min(kutu[1], z); kutu[3] = Math.max(kutu[3], z); } if (m.sahne && m.on[1]) kutu[1] = Math.min(kutu[1], m.sahne.z - m.sahne.d); }
  function sig() { if (!m) return; w = c.clientWidth; h = c.clientHeight; const o = Math.min(devicePixelRatio || 1, 2); c.width = w * o; c.height = h * o; g.setTransform(o, 0, 0, o, 0, 0); hazirla(); taban = Math.min((w - 24) / (kutu[2] - kutu[0]), (h - 24) / (kutu[3] - kutu[1])); k = taban; x0 = (kutu[0] + kutu[2]) / 2; y0 = (kutu[1] + kutu[3]) / 2; eskiAnahtar = ''; }
  const X = v => (v - x0) * k + w / 2, Y = v => (v - y0) * k + h / 2;
  function dikd(q, a, b, ww, dd, ya) { q.save(); q.translate(X(a), Y(b)); q.rotate(-ya || 0); q.fillRect(-ww * k / 2, -dd * k / 2, ww * k, dd * k); q.strokeRect(-ww * k / 2, -dd * k / 2, ww * k, dd * k); q.restore(); }
  function tabanCiz() {
    const r = iz = renkler(), a = arka = arka || document.createElement('canvas'), o = c.width / w; a.width = c.width; a.height = c.height; const q = a.getContext('2d'); q.scale(o, o); q.lineWidth = 1.2; q.strokeStyle = r.so; q.fillStyle = r.bg;
    if (m.saha && m.olay !== 'konser' && m.olay !== 'boks') { dikd(q, 0, 0, m.saha[0], m.saha[1]); q.beginPath(); q.moveTo(X(0), Y(-m.saha[1] / 2)); q.lineTo(X(0), Y(m.saha[1] / 2)); q.stroke(); q.beginPath(); q.arc(X(0), Y(0), (m.olay === 'futbol' ? 9.15 : 1.8) * k, 0, 7); q.stroke(); } if (m.olay === 'boks') dikd(q, 0, 0, 7.2, 7.2);
    if (m.kabin) { q.fillStyle = r.kap; dikd(q, m.kabin[0], m.kabin[1], m.kabin[2] * 2, m.kabin[3] * 2); }
    if (m.sahne) { const t = m.sahne, [sx, sz] = t.dun(0, -t.d / 2); q.fillStyle = r.ink; dikd(q, sx, sz, t.w, t.d, t.yaw); q.fillStyle = r.bg; q.font = '600 14px Barlow,Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.save(); q.translate(X(sx), Y(sz)); if (m.on[0]) q.rotate(-Math.PI / 2); if (t.w * k > 48) q.fillText('Sahne', 0, 0); q.restore(); }
    const kova = r.ton.map(() => []), kp = []; const lo = 25, hi = 85; for (let i = 0; i < m.n; i++) { const px = X(hx[i]), py = Y(hy[i]); if (px < -9 || py < -9 || px > w + 9 || py > h + 9) continue; (blok(i).kapali ? kp : kova[kis(Math.round((m.P[i] - lo) / (hi - lo) * 11), 0, 11)]).push(px, py); }
    kova.push(kp); kova.forEach((L, i) => { q.fillStyle = i < 12 ? r.ton[i] : r.kap; const b = Math.max(1.15, k * .42); if (k > 9) { q.beginPath(); for (let j = 0; j < L.length; j += 2) { q.moveTo(L[j] + b / 2, L[j + 1]); q.arc(L[j], L[j + 1], b / 2, 0, 7); } q.fill(); } else for (let j = 0; j < L.length; j += 2) q.fillRect(L[j] - b / 2, L[j + 1] - b / 2, b * 1.1, b * 1.3); });
    q.font = '600 13px Barlow,Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 3; q.strokeStyle = r.bg; q.lineJoin = 'round'; q.fillStyle = r.ink; // blok adları
    m.bolgeler.forEach(b => { const ad = b.kisa || b.ad, dd = b.satir * b.derin * (b.sinir ? .8 : .5), sn = b.sinir ? b.sinir(dd) : [0, 1], n = b.nokta(b.satir * b.derin * (b.sinir && sn[1] - sn[0] < 1 ? .8 : .5), (sn[0] + sn[1]) / 2), px = X(n[0] + n[2] * b.kay), py = Y(n[1] + n[3] * b.kay), en = q.measureText(ad).width; if (b.uz(b.satir * b.derin / 2) * k < en * 1.15 || k > 14) return; q.strokeText(ad, px, py); q.fillText(ad, px, py); });
    q.font = '600 15px Barlow,Arial'; for (const [ad, x, z, d] of m.yazilar || []) { q.save(); q.translate(X(x), Y(z)); if (d) q.rotate(d * Math.PI / 2); q.fillText(ad, 0, 0); q.restore(); }
  }
  function cizH() {
    if (!m || sec < 0 || !w) return; const an = [k, x0, y0, m.tur, m.olay, document.documentElement.dataset.theme, matchMedia('(prefers-color-scheme:dark)').matches].join(); if (an !== eskiAnahtar) { tabanCiz(); eskiAnahtar = an; }
    g.clearRect(0, 0, w, h); g.drawImage(arka, 0, 0, w, h); const px = X(hx[sec]), py = Y(hy[sec]), yy = ucus ? ucus.by : yaw, f = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect), a = -yy - Math.PI / 2;
    g.fillStyle = iz.v; g.globalAlpha = .28; g.beginPath(); g.moveTo(px, py); g.arc(px, py, 74, a - f, a + f); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = iz.bg; g.stroke();
  }
  function enYakin(e) { const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; let en = 20 * 20, i = -1; for (let j = 0; j < m.n; j++) { const a = X(hx[j]) - px, b = Y(hy[j]) - py, d = a * a + b * b; if (d < en && !blok(j).kapali) { en = d; i = j; } } return [i, px, py]; }
  function yak(o, px, py) { px = px === undefined ? w / 2 : px; py = py === undefined ? h / 2 : py; const n = kis(k * o, taban, 40), wx = (px - w / 2) / k + x0, wy = (py - h / 2) / k + y0; k = n; x0 = wx - (px - w / 2) / k; y0 = wy - (py - h / 2) / k; sinir(); cizH(); }
  function sinir() { x0 = kis(x0, kutu[0], kutu[2]); y0 = kis(y0, kutu[1], kutu[3]); if (k <= taban * 1.001) { x0 = (kutu[0] + kutu[2]) / 2; y0 = (kutu[1] + kutu[3]) / 2; } }
  const Q = new Map(); let yol = 0, u0 = 0; const ip = $('ipucu');
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); Q.set(e.pointerId, [e.clientX, e.clientY]); yol = Q.size > 1 ? 99 : 0; u0 = 0; };
  c.onpointermove = e => { if (!m || sec < 0) return; const p = Q.get(e.pointerId); if (!p) { if (e.pointerType !== 'mouse') return; const [i, px, py] = enYakin(e); ip.hidden = i < 0; if (i >= 0) { ip.textContent = `${adi(i)}, ${altAdi(i)}`; ip.style.left = kis(px, 95, w - 95) + 'px'; ip.style.top = Math.max(py, 44) + 'px'; } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; Q.set(e.pointerId, [e.clientX, e.clientY]); yol += Math.abs(dx) + Math.abs(dy); if (Q.size === 2) { const [a, b] = [...Q.values()], u = Math.hypot(a[0] - b[0], a[1] - b[1]), r = c.getBoundingClientRect(); if (u0) yak(u / u0, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); u0 = u; } else if (yol > 6) { ip.hidden = true; x0 -= dx / k; y0 -= dy / k; sinir(); cizH(); } };
  c.onpointerup = e => { if (Q.size === 1 && yol <= 6 && m) { const [i] = enYakin(e); if (i >= 0) koltukSec(i, true); } Q.delete(e.pointerId); u0 = 0; }; c.onpointercancel = e => Q.delete(e.pointerId); c.onpointerleave = () => { ip.hidden = true; };
  c.addEventListener('wheel', e => { e.preventDefault(); if (!m) return; const r = c.getBoundingClientRect(); yak(Math.exp(-e.deltaY * .002), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const secOdak = o => { if (k <= taban * 1.05 && sec >= 0 && o > 1) { x0 = hx[sec]; y0 = hy[sec]; } yak(o); }; $('hArti').onclick = () => secOdak(1.8); $('hEksi').onclick = () => secOdak(1 / 1.8);
  return { sig, ciz: cizH };
})();
new MutationObserver(() => H.ciz()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => H.ciz());
if (document.fonts) document.fonts.ready.then(() => { H.sig(); H.ciz(); });

// ---- Arayüz ----
const dugme = (L, secili) => (Array.isArray(L) ? L : Object.entries(L)).map(([k, v]) => `<button data-v="${k}" aria-pressed="${k === String(secili)}">${v}</button>`).join('');
function arayuz() {
  $('mekanlar').innerHTML = dugme(Object.fromEntries(Object.entries(M.MEKANLAR).map(([k, v]) => [k, v.ad])), D.tur); $('olaylar').innerHTML = dugme(M.MEKANLAR[D.tur].olaylar, D.olay);
  const o = {}; m.bolgeler.forEach((b, i) => { if (!b.kapali) (o[b.kat] = o[b.kat] || []).push(`<option value="${i}">${b.ad}</option>`); }); $('sBlok').innerHTML = Object.entries(o).map(([k, v]) => `<optgroup label="${k}">${v.join('')}</optgroup>`).join('');
  const A = M.MEKANLAR[D.tur].ayar, v = D.ayar[D.tur] || {}; $('ayarlar').innerHTML = A.map(a => { const x = v[a.k] == null ? a.v : +v[a.k]; return `<label class="ayar">${a.ad}<output>${x}${a.birim}</output><input type="range" id="a-${a.k}" data-k="${a.k}" data-b="${a.birim}" min="${a.min}" max="${a.max}" step="${a.adim}" value="${x}"></label>`; }).join('');
  $('mAyar').hidden = !A.length;
  $('kosul').innerHTML = (M.MEKANLAR[D.tur].acik ? `<div class="sira" id="ortam" role="group" aria-label="Günün saati">${dugme({ gunduz: 'Gündüz', aksam: 'Akşam', gece: 'Gece' }, D.ortam)}</div>` : '') +
    `<div class="sira ust" id="doluluk" role="group" aria-label="Doluluk">${dugme([['0', 'Boş'], ['0.5', 'Yarı dolu'], ['0.9', 'Dolu'], ['1', 'Tam dolu']], D.doluluk)}</div><div class="sira ust"><button id="uzun" aria-pressed="${D.uzun}">Önüme uzun biri otursun (1,96 m)</button></div><label class="ayar ust">Senin boyun<output>${D.boy} cm</output><input id="boy" type="range" min="110" max="205" value="${D.boy}"></label>`;
}
function secimYaz() { const b = blok(sec), [a, k] = terim(b); $('lSira').textContent = a; $('lKol').textContent = k; $('sBlok').value = m.B[sec]; const op = (n, f) => Array.from({ length: n }, (_, i) => `<option value="${i}">${f ? f(i) : i + 1}</option>`).join(''); $('sSira').innerHTML = op(b.satir, i => M.siraNo(b, i)); $('sSira').value = m.S[sec]; $('sKol').innerHTML = op(M.satirSay(b, m.S[sec])); $('sKol').value = m.K[sec]; }
$('sBlok').onchange = e => { const b = m.bolgeler[+e.target.value], r = Math.min(m.S[sec], b.satir - 1); koltukSec(M.bul(m, +e.target.value, r, M.satirSay(b, r) >> 1), true); };
$('sSira').onchange = e => koltukSec(M.bul(m, m.B[sec], +e.target.value, m.K[sec]), true); $('sKol').onchange = e => koltukSec(M.bul(m, m.B[sec], m.S[sec], +e.target.value), true);
$('mekanlar').onclick = e => { const v = e.target.dataset.v; if (!v || v === D.tur) return; D.tur = v; D.olay = Object.keys(M.MEKANLAR[v].olaylar)[0]; zumla(1); mekanKur(); };
$('olaylar').onclick = e => { const v = e.target.dataset.v; if (!v || v === D.olay) return; D.olay = v; zumla(1); mekanKur(); };
function sahneYenile() { olcum(); yakin = S.yakinCevre(m, s, sec, yakin); if (disari) disBak(true); sakla(); }
$('kosul').onclick = e => { const t = e.target, v = t.dataset.v, p = t.parentElement.id; if (t.id === 'uzun') { D.uzun = !D.uzun; t.setAttribute('aria-pressed', D.uzun); sahneYenile(); return; } if (!v) return; if (p === 'ortam') { D.ortam = v; mekanKur(yer()); } else if (p === 'doluluk') { D.doluluk = +v; S.kalabalik(m, s, { doluluk: D.doluluk }); arayuz(); koltukSec(sec, false); } };
$('kosul').oninput = e => { if (e.target.id !== 'boy') return; D.boy = +e.target.value; e.target.previousElementSibling.textContent = D.boy + ' cm'; olcum(); if (!disari) { ucus = null; goz.set(...sonuc.goz); } sakla(); };
$('ayarlar').oninput = e => { const d = e.target.dataset; e.target.previousElementSibling.textContent = e.target.value + d.b; }; $('ayarlar').onchange = e => { (D.ayar[D.tur] = D.ayar[D.tur] || {})[e.target.dataset.k] = +e.target.value; mekanKur(yer()); };
$('sifirla').onclick = () => { delete D.ayar[D.tur]; mekanKur(yer()); };
$('eniyi').onclick = () => { // en yüksek puanlılar arasından kalabalıkla birlikte en iyisi
  if (sec < 0) return; const L = Array.from({ length: m.n }, (_, i) => i).filter(i => !blok(i).kapali).sort((a, b) => m.P[b] - m.P[a]).filter((_, i) => i % 5 === 0).slice(0, 60); let en = -1, q = sec; for (const i of L) { const r = M.gorus(m, i, { boy: D.boy / 100, kalk, dolu }), p = M.puan(m, r, r.gorunen); if (p > en) { en = p; q = i; } } koltukSec(q, true); };
$('ekle').onclick = () => {
  if (sec < 0) return; const e = [disari, ucus, zum, yaw, pit, goz.clone()], an = cam.aspect; ucus = null; goz.set(...sonuc.goz); yaw = hYaw; pit = hPit; zum = 1; if (e[0]) disBak(false); igne.visible = false;
  R.setPixelRatio(1); R.setSize(640, 400, false); cam.aspect = 1.6; ciz(performance.now()); const c = document.createElement('canvas'); c.width = 480; c.height = 300; c.getContext('2d').drawImage(R.domElement, 0, 0, 480, 300); const resim = c.toDataURL('image/jpeg', .8);
  [, ucus, zum, yaw, pit] = e; goz.copy(e[5]); if (e[0]) disBak(true); cam.aspect = an; boyut(); ciz(performance.now());
  D.kayit = D.kayit.filter(q => !(q.tur === D.tur && q.olay === D.olay && String(q.yer) === String(yer()))); D.kayit.unshift({ tur: D.tur, olay: D.olay, yer: yer(), ad: adi(sec), alt: altAdi(sec), ayar: Object.assign({}, D.ayar[D.tur]), uzak: sonuc.uzak, gor: sonuc.gorunen, puan: sonuc.puan, resim }); D.kayit.length = Math.min(6, D.kayit.length); kars(); sakla();
};
function kars() { $('kars').innerHTML = D.kayit.length ? D.kayit.map((q, i) => `<article><button class="git" data-i="${i}"><img src="${q.resim}" alt=""><strong>${kac(q.ad)}</strong><small>${kac(q.alt)}</small><small>${M.MEKANLAR[q.tur].ad}, ${M.MEKANLAR[q.tur].olaylar[q.olay]}</small><small>${sayi(+q.uzak)} m · %${sayi(q.gor * 100)} görünür · ${sayi(+q.puan)} puan</small></button><button class="sil" data-s="${i}" aria-label="Sil">×</button></article>`).join('') : '<p>Beğendiğin yerleri ekle, görünümleri burada yan yana dursun. En çok 6 yer saklanır.</p>'; }
$('kars').onclick = e => { const a = e.target.closest('[data-s]'), b = e.target.closest('[data-i]'); if (a) { D.kayit.splice(+a.dataset.s, 1); kars(); sakla(); } else if (b) { const q = D.kayit[+b.dataset.i]; if (disari) disBak(false); const ay = JSON.stringify(q.ayar || {}) === JSON.stringify(D.ayar[D.tur] || {}); if (q.tur === D.tur && q.olay === D.olay && ay) { const i = m.bolgeler.findIndex(x => x.ad === q.yer[0]); if (i >= 0) koltukSec(M.bul(m, i, q.yer[1], q.yer[2]), true); } else { D.tur = q.tur; D.olay = q.olay; D.ayar[q.tur] = q.ayar || {}; mekanKur(q.yer); } } };

// Adres: #stadyum-futbol-201-7-14
function adres() { const p = location.hash.slice(1).split('-'); if (p.length !== 5 || !M.MEKANLAR[p[0]] || !M.MEKANLAR[p[0]].olaylar[p[1]]) return null; D.tur = p[0]; D.olay = p[1]; const q = M.kur(D.tur, D.ayar[D.tur], D.olay).bolgeler.find(b => slug(b.ad) === p[2]); return q ? [q.ad, M.siraBul(q, +p[3]), p[4] - 1] : null; }
addEventListener('hashchange', () => { const y = adres(); if (y) mekanKur(y); });
kars(); disBak(false); mekanKur(adres() || D.yer); requestAnimationFrame(dongu);
window.__k = { get s() { return s; }, get yakin() { return yakin; }, get goz() { return goz; }, sec_(i) { koltukSec(i, false); }, get m() { return m; }, get sec() { return sec; }, get sonuc() { return sonuc; }, get R() { return R; }, get yavas() { return yavas; } };
}
