import json
K=json.load(open('kreise_p.json'))['features']
inner={f['properties']['id']:f['geometry']['coordinates'] for f in json.load(open('inner.json'))['features']}
X0,X1,Y0,Y1=-324144.19,316342.54,-414596.52,452056.15  # Ausdehnung der Projektion
PAD=8; W=1000; s=(W-2*PAD)/(X1-X0); H=round((Y1-Y0)*s+2*PAD)
def T(x,y): return (round((x-X0)*s+PAD,1), round((Y1-y)*s+PAD,1))
def rings(g):
    if g['type']=='Polygon': return g['coordinates']
    if g['type']=='MultiPolygon': return [r for p in g['coordinates'] for r in p]
    if g['type']=='LineString': return [g['coordinates']]
    if g['type']=='MultiLineString': return g['coordinates']
    return []
def path(g,close=True):
    out=[]; bb=[1e9,1e9,-1e9,-1e9]
    for r in rings(g):
        pts=[T(*p) for p in r]
        if close and len(pts)>1 and pts[0]==pts[-1]: pts=pts[:-1]
        # dedupe consecutive
        q=[pts[0]]
        for p in pts[1:]:
            if p!=q[-1]: q.append(p)
        if close and len(q)<3: continue
        for x,y in q: bb=[min(bb[0],x),min(bb[1],y),max(bb[2],x),max(bb[3],y)]
        seg='M%g %g'%q[0]; px,py=q[0]
        rel=[]
        for x,y in q[1:]:
            rel.append('%g %g'%(round(x-px,1),round(y-py,1))); px,py=x,y
        seg+='l'+' '.join(rel)
        if close: seg+='z'
        out.append(seg)
    return ''.join(out).replace(' -','-'),bb
F=[]
for f in sorted(K,key=lambda f:f['properties']['id']):
    p=f['properties']; d,bb=path(f['geometry'])
    c=T(*inner[p['id']])
    F.append(dict(id=p['id'],n=p['name'],t=p['typ'],l=p['land'],r=p['n2'],d=d,c=list(c),b=[round(v,1) for v in bb]))
lines={}
for k,fn in (('land','land_lines.json'),('rb','rb_lines.json')):
    j=json.load(open(fn)); gs=[f['geometry'] for f in j['features']] if 'features' in j else j['geometries']
    lines[k]=''.join(path(g,False)[0] for g in gs)
j=json.load(open('outline.json')); gs=[f['geometry'] for f in j['features']] if 'features' in j else j['geometries']
lines['outline']=''.join(path(g)[0] for g in gs)
out={'w':W,'h':H,'kreise':F,'lines':lines}
open('geo.js','w').write('window.GEO='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
import os;print(W,H,os.path.getsize('geo.js'))
small=sorted(F,key=lambda f:max(f['b'][2]-f['b'][0],f['b'][3]-f['b'][1]))[:8]
print([(f['n'],round(max(f['b'][2]-f['b'][0],f['b'][3]-f['b'][1]),1)) for f in small])
