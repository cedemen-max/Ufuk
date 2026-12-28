"""Gece gökyüzü verisi: yıldızlar, takımyıldız çizgileri ve adları → veri/gok.json
Kaynak: d3-celestial 0.7 (Olaf Frohn, BSD-3): npm pack d3-celestial && tar xzf d3-celestial-*.tgz ; python3 yaz.py <package klasörü>"""
import json,sys,base64,struct,os
P=sys.argv[1]+'/data/'; al=lambda f:json.load(open(P+f,encoding='utf8'))['features']
ra=lambda x:int(round((x%360)/360*65536))%65536; de=lambda y:int(round(y/90*32767))
S=sorted((f['properties']['mag'],*f['geometry']['coordinates'],float(f['properties'].get('bv') or .5)) for f in al('stars.6.json')); S=[s for s in S if s[0]<=5.35]
y=b''.join(struct.pack('<HhBB',ra(a),de(d),max(0,min(255,int(round((m+2)*30)))),max(0,min(255,int(round((b+.4)*100))))) for m,a,d,b in S)
L=[]
for f in al('constellations.lines.json'):
    for c in f['geometry']['coordinates']:
        for a,b in zip(c,c[1:]): L.append((*a,*b))
c=b''.join(struct.pack('<HhHh',ra(a),de(b),ra(x),de(z)) for a,b,x,z in L)
# ad: Türkçe, İngilizce, Hollandaca
AD={'And':('Andromeda','Andromeda','Andromeda'),'Aqr':('Kova','Aquarius','Waterman'),'Aql':('Kartal','Aquila','Arend'),'Ari':('Koç','Aries','Ram'),'Aur':('Arabacı','Auriga','Voerman'),'Boo':('Çoban','Boötes','Ossenhoeder'),'Cnc':('Yengeç','Cancer','Kreeft'),'CMa':('Büyük Köpek','Canis Major','Grote Hond'),'CMi':('Küçük Köpek','Canis Minor','Kleine Hond'),'Cap':('Oğlak','Capricornus','Steenbok'),'Car':('Karina','Carina','Kiel'),'Cas':('Kraliçe','Cassiopeia','Cassiopeia'),'Cen':('Erboğa','Centaurus','Centaur'),'Cep':('Kral','Cepheus','Cepheus'),'Cet':('Balina','Cetus','Walvis'),'CrB':('Kuzey Tacı','Corona Borealis','Noorderkroon'),'Cru':('Güney Haçı','Southern Cross','Zuiderkruis'),'Cyg':('Kuğu','Cygnus','Zwaan'),'Dra':('Ejderha','Draco','Draak'),'Eri':('Irmak','Eridanus','Eridanus'),'Gem':('İkizler','Gemini','Tweelingen'),'Her':('Herkül','Hercules','Hercules'),'Hya':('Suyılanı','Hydra','Waterslang'),'Leo':('Aslan','Leo','Leeuw'),'Lib':('Terazi','Libra','Weegschaal'),'Lyr':('Çalgı','Lyra','Lier'),'Oph':('Yılancı','Ophiuchus','Slangendrager'),'Ori':('Avcı','Orion','Orion'),'Peg':('Kanatlı At','Pegasus','Pegasus'),'Per':('Kahraman','Perseus','Perseus'),'Phe':('Anka','Phoenix','Feniks'),'Psc':('Balıklar','Pisces','Vissen'),'PsA':('Güney Balığı','Piscis Austrinus','Zuidervis'),'Pup':('Pupa','Puppis','Achtersteven'),'Sgr':('Yay','Sagittarius','Boogschutter'),'Sco':('Akrep','Scorpius','Schorpioen'),'Tau':('Boğa','Taurus','Stier'),'TrA':('Güney Üçgeni','Triangulum Australe','Zuiderdriehoek'),'UMa':('Büyük Ayı','Ursa Major','Grote Beer'),'UMi':('Küçük Ayı','Ursa Minor','Kleine Beer'),'Vel':('Yelken','Vela','Zeilen'),'Vir':('Başak','Virgo','Maagd')}
T=[]
for f in al('constellations.json'):
    if f['id'] in AD: x,z=f['geometry']['coordinates'][:2]; T.append([f['id'],round(x%360,1),round(z,1),*AD[f['id']]])
assert len(T)==len(AD),set(AD)-{t[0] for t in T}
o=os.path.dirname(os.path.abspath(__file__))+'/../../veri/gok.json'; json.dump({'y':base64.b64encode(y).decode(),'c':base64.b64encode(c).decode(),'t':T},open(o,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(S),'yıldız',len(L),'çizgi',len(T),'ad',os.path.getsize(o),'bayt')
