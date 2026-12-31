/* ara sunucunun tren kutusu: uykudan uyanınca kaynağa yeniden sormaz, 429'da bekler, son saatleri korur. cd kaynak && node test/ray_kutu.mjs */
import fs from 'node:fs';
const js = fs.readFileSync(new URL('../sunucu/src/ray.js', import.meta.url), 'utf8').replace("import HAT from './ray.json';", 'const HAT={};').replace(/ayikla\(new Uint8Array\(await r\.arrayBuffer\(\)\)[^;]*?hepsi\)/, '(await r.arrayBuffer(),{L:[[r.ad]],an:1})');
const { RayKutu } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
let saat = 1e12, iste = [], kod = {}, bas = {}, kotu = 0, n = 0; Date.now = () => saat;
globalThis.fetch = async (u) => { const ad = /(\w+)\.pb/.exec(u)[1]; iste.push(ad); const k = kod[ad] || 200; return { ad, status: k, ok: k === 200, headers: new Headers(bas[ad] || {}), body: null, arrayBuffer: async () => new ArrayBuffer(0) }; };
const D = new Map(), depo = { get: async k => structuredClone(D.get(k)), put: async (k, v) => { D.set(k, structuredClone(v)); } }, yeni = () => new RayKutu('x/', depo), T = (ad, ok, x = '') => { n++; if (!ok) kotu++; console.log(ok ? 'tamam' : 'YANLIS', ad, x); };
let r = JSON.parse(await yeni().iste()); T('ilk istek iki dosya', iste.length === 2 && r.T.length === 1 && r.M.length === 1);
iste = []; saat += 15e3; r = JSON.parse(await yeni().iste()); T('uyaninca kaynaga sormaz', !iste.length && r.M.length === 1);
const k = yeni(); saat += 50e3; await Promise.all([k.iste(), k.iste(), k.iste()]); T('bir dakika sonra bir kez', iste.length === 2, iste);
iste = []; kod.tripUpdates = 429; bas.tripUpdates = { 'retry-after': '300' }; saat += 61e3; r = JSON.parse(await yeni().iste()); T('429 iken eski saatler kalir', r.M.length === 1 && r.hata === '429');
iste = []; for (let i = 0; i < 4; i++) { saat += 61e3; await yeni().iste(); } T('beklerken sorulmaz', !iste.includes('tripUpdates') && iste.length === 4, iste);
kod = {}; saat += 61e3; iste = []; r = JSON.parse(await yeni().iste()); T('bekleme bitince duzelir', iste.includes('tripUpdates') && !r.hata);
kod = { trainUpdates: 503, tripUpdates: 503 }; bas = {}; saat += 61e3; r = JSON.parse(await yeni().iste()); T('kaynak dusunce eskisi', r.T.length === 1); saat += 12 * 60e3; r = await yeni().iste(); T('10 dakikadan eskisi verilmez', typeof r === 'object' && r.bekle >= 100, JSON.stringify(r));
const s = new RayKutu('x/'); kod = {}; T('kalici saklama yokken de calisir', JSON.parse(await s.iste()).T.length === 1);
console.log('sorunsuz', kotu ? `DEGIL ${n - kotu}/${n}` : n);
