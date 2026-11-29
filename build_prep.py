import json,re
d=json.load(open('de3.json'))
LAND={'DE1':('BW','Baden-Württemberg'),'DE2':('BY','Bayern'),'DE3':('BE','Berlin'),'DE4':('BB','Brandenburg'),'DE5':('HB','Bremen'),'DE6':('HH','Hamburg'),'DE7':('HE','Hessen'),'DE8':('MV','Mecklenburg-Vorpommern'),'DE9':('NI','Niedersachsen'),'DEA':('NW','Nordrhein-Westfalen'),'DEB':('RP','Rheinland-Pfalz'),'DEC':('SL','Saarland'),'DED':('SN','Sachsen'),'DEE':('ST','Sachsen-Anhalt'),'DEF':('SH','Schleswig-Holstein'),'DEG':('TH','Thüringen')}
FIX={'Friesland (DE)':'Friesland','Weiden i. d. Opf':'Weiden i. d. OPf.','Dillingen a.d. Donau':'Dillingen a. d. Donau','Leipzig|DED52':'Landkreis Leipzig'}
for f in d['features']:
    p=f['properties']; i=p['id']; n=p['na']
    typ='Landkreis'
    if n.endswith(', Kreisfreie Stadt'): n=n[:-18]; typ='Kreisfreie Stadt'
    elif n.endswith(', Stadtkreis'): n=n[:-12]; typ='Stadtkreis'
    elif n.endswith(', Landkreis'): n='Landkreis '+n[:-11]
    if i in('DE300','DE600'): typ='Kreisfreie Stadt'
    n=FIX.get(n+'|'+i,FIX.get(n,n))
    f['properties']={'id':i,'name':n,'typ':typ,'land':LAND[i[:3]][0],'n2':i[:4]}
json.dump(d,open('de3_attr.json','w'),ensure_ascii=False)
import collections;print(collections.Counter(f['properties']['typ'] for f in d['features']))
