"""워크북 입력칸 자료(fields.js) 만들기.
source.pdf의 선·사각형·글을 읽어 빈칸을 찾고, tools/fields_manual_*.json의 손질을 얹어
docs/reports/<권>-workbook/fields.js 를 쓴다.
사용: python tools/build_fields.py [elementary|secondary ...]
"""
import fitz, sys, json, numpy as np
from scipy import ndimage
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
base=os.path.join(ROOT,'docs','assets')+os.sep
S=3  # px per pt
def barrier(page):
    W,H=int(page.rect.width*S)+1,int(page.rect.height*S)+1
    m=np.zeros((H,W),bool)
    dashed=[]
    hs=[]
    def box(r,pad=0):
        x0,y0,x1,y1=[int(round(v*S)) for v in r]
        m[max(0,y0-pad):max(0,y1+pad+1),max(0,x0-pad):max(0,x1+pad+1)]=True
    for d in page.get_drawings():
        fill=d.get('fill'); col=d.get('color'); r=d['rect']
        if r.width>page.rect.width*0.9 and r.height>page.rect.height*0.9: continue
        if d.get('dashes') and d['dashes'] not in ('[] 0',) and col and r.height<2 and r.width>40:
            dashed.append((r.x0,r.x1,r.y0)); continue
        if fill and not all(c>0.96 for c in fill) and r.width>100 and 8<r.height<40:
            hs.append((r.x0,r.x1,r.y1)); hs.append((r.x0,r.x1,r.y0))
        if fill and not all(c>0.96 for c in fill):
            if r.width>=0.5 and r.height>=0.5 and len(d['items'])<=14 or (r.width*r.height>400):
                # fill of complex shape -> bbox only if big
                if len(d['items'])<=14 or r.width*r.height>400: box(r)
        if col and d.get('width') is not None and (d['type'] in ('s','fs')):
            for it in d['items']:
                if it[0]=='l':
                    a,b=it[1],it[2]
                    if abs(a.y-b.y)<0.8 and abs(a.x-b.x)>25: hs.append((min(a.x,b.x),max(a.x,b.x),a.y))
                    if abs(a.x-b.x)<0.8 or abs(a.y-b.y)<0.8:
                        box(fitz.Rect(min(a.x,b.x),min(a.y,b.y),max(a.x,b.x),max(a.y,b.y)),pad=1)
                elif it[0]=='re':
                    r2=it[1]
                    for rr in (fitz.Rect(r2.x0,r2.y0,r2.x1,r2.y0),fitz.Rect(r2.x0,r2.y1,r2.x1,r2.y1),fitz.Rect(r2.x0,r2.y0,r2.x0,r2.y1),fitz.Rect(r2.x1,r2.y0,r2.x1,r2.y1)):
                        box(rr,pad=1)
        elif fill and all(c>0.96 for c in fill) and False: pass
        # thin fills as lines are covered by box(r) above only if non-white
    hs.sort(key=lambda t:(round(t[2]*2),t[0]))
    mg=[]
    for h in hs:
        if mg and abs(mg[-1][2]-h[2])<0.6 and h[0]-mg[-1][1]<1.5: mg[-1]=(mg[-1][0],max(mg[-1][1],h[1]),mg[-1][2])
        else: mg.append(h)
    hs=sorted(mg,key=lambda t:(round(t[0]),round(t[1]),t[2]))
    for i in range(len(hs)-1):
        a,b=hs[i],hs[i+1]
        if abs(a[0]-b[0])<1.5 and abs(a[1]-b[1])<1.5 and 0<b[2]-a[2]<200:
            box(fitz.Rect(a[0],a[2],a[0],b[2]),pad=1); box(fitz.Rect(a[1],a[2],a[1],b[2]),pad=1)
    return m,dashed
def cells(page):
    m,dashed=barrier(page)
    lab,n=ndimage.label(~m)
    H,W=m.shape
    out=[]
    objs=ndimage.find_objects(lab)
    for i,sl in enumerate(objs,1):
        y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
        if x0<=1 or y0<=1 or x1>=W-1 or y1>=H-1: continue
        w=(x1-x0)/S;h=(y1-y0)/S
        if w<14 or h<9: continue
        area=(lab[sl]==i).sum()/S/S
        if area<0.8*w*h: continue   # non rectangular
        out.append(fitz.Rect(x0/S,y0/S,x1/S,y1/S))
    return out,dashed
def run(vol,pages):
    d=fitz.open(base+f'{vol}-workbook/source.pdf')
    res={}
    for n in pages:
        p=d[n-1]; Wp,Hp=p.rect.width,p.rect.height
        cs,dashed=cells(p)
        words=p.get_text('words')
        F=[]  # (kind,rect,extra)
        for c in cs:
            ws=[w for w in words if c.x0-1<=(w[0]+w[2])/2<=c.x1+1 and c.y0-1<=(w[1]+w[3])/2<=c.y1+1 and w[4].strip() not in ('○','◯','○︎')]
            r=fitz.Rect(c.x0+1,c.y0+1,c.x1-1,c.y1-1)
            if ws:
                tx1=max(w[2] for w in ws); tx0=min(w[0] for w in ws)
                ty0=min(w[1] for w in ws); ty1=max(w[3] for w in ws)
                tw=tx1-tx0
                if c.height<40 and ty1-ty0>c.height*0.35 and tx0-c.x0<c.width*0.25 and c.x1-tx1>60 and tw<70:
                    r=fitz.Rect(tx1+4,c.y0+1,c.x1-1,c.y1-1)
                else:
                    continue
            if r.width<12 or r.height<16: continue
            F.append(['text' if r.height<22 else 'textarea',r,None])
        for (xa,xb,y) in dashed:
            dr_=fitz.Rect(xa,y-15,xb,y-1)
            F=[f for f in F if not (f[0]=='textarea' and f[1].contains(dr_))]
            F.append(['text',dr_,None])
        # rating rows
        used=set()
        rows={}
        for i,f in enumerate(F):
            if f[0] in ('text','textarea') and f[1].height<40: rows.setdefault((round(f[1].y0),round(f[1].y1)),[]).append(i)
        for k,idx in rows.items():
            idx=sorted(idx,key=lambda i:F[i][1].x0)
            # split into adjacent runs
            runs=[[idx[0]]]
            for i in idx[1:]:
                if F[i][1].x0-F[runs[-1][-1]][1].x1<4: runs[-1].append(i)
                else: runs.append([i])
            for run_ in runs:
                nn=len(run_)
                if nn<3: continue
                ok=True
                for j,i in enumerate(run_):
                    r=F[i][1]
                    if not any(w[4].strip()==str(j+1) and r.x0-2<=(w[0]+w[2])/2<=r.x1+2 and r.y0-220<=w[1]<=r.y0 for w in words): ok=False;break
                if ok:
                    r0=F[run_[0]][1]; r1=F[run_[-1]][1]
                    F[run_[0]]=['choice',fitz.Rect(r0.x0,r0.y0,r1.x1,r0.y1),[str(j+1) for j in range(nn)]]
                    for i in run_[1:]: used.add(i)
        F=[f for i,f in enumerate(F) if i not in used]
        # parens blanks
        ws=sorted([w for w in words if w[4].strip()],key=lambda w:(round(w[1]/4),w[0]))
        for a,b in zip(ws,ws[1:]):
            if a[4].strip()=='(' and b[4].strip().startswith(')') and abs(a[1]-b[1])<4 and b[0]-a[2]>=14:
                F.append(['text',fitz.Rect(a[2]+1,a[1]-1,b[0]-1,a[3]+1),None])
        # em-space middle between ( and ): handled above if '(' and ')' adjacent; also words like "( " then ")" 
        # stars & checkboxes
        stars=[w for w in words if w[4].strip() and set(w[4].strip())=={'☆'}]
        stars.sort(key=lambda w:(round(w[1]/4),w[0]))
        groups=[]
        for w in stars:
            if groups and abs(groups[-1]['y']-w[1])<4 and w[0]-groups[-1]['x1']<30: g=groups[-1]; g['x1']=w[2]; g['n']+=len(w[4].strip())
            else: groups.append(dict(y=w[1],y1=w[3],x0=w[0],x1=w[2],n=len(w[4].strip())))
        for g in groups:
            if g['n']>=3:
                F.append(['choice',fitz.Rect(g['x0']-1,g['y']-2,g['x1']+1,g['y1']+2),[str(j+1) for j in range(g['n'])]])
        for w in words:
            if w[4].strip() in ('□','☐',''):
                cx=(w[0]+w[2])/2; cy=(w[1]+w[3])/2; sd=min(max(w[2]-w[0],w[3]-w[1]),(w[2]-w[0])*1.1)
                F.append(['choice',fitz.Rect(cx-sd/2,cy-sd/2,cx+sd/2,cy+sd/2),['O']])
        res[str(n)]=[]
        for kind,r,opt in F:
            f=dict(kind=kind,x=round(r.x0/Wp,4),y=round(r.y0/Hp,4),w=round(r.width/Wp,4),h=round(r.height/Hp,4))
            if opt: f['options']=opt
            res[str(n)].append(f)
    return res

PAGES={
 'elementary':[5,6,7,8,10,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,29,30,31,32,33,35,36,37,38,39,40,41,43,44,45,47,48,49,50,51,52,53,54,55,56,57,59,60,61,62,63,64,65],
 'secondary':[5,6,7,8,9,10,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,29,31,33,34,35,37,39,40,41,42,43,44,45,46,47,48,49,51,52,53,55,56,57,58,59,60,61,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80,81,82,83,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127],
}
COVER={'elementary':{5,29,47,59},'secondary':set()}

def build(vol,auto_only=False):
    pages=PAGES[vol]
    auto=run(vol,pages)
    man={}
    if not auto_only:
        import glob
        for mp in sorted(glob.glob(os.path.join(glob.escape(os.path.join(ROOT,'tools')),f'fields_manual_{vol}*.json'))):
            man.update(json.load(open(mp,encoding='utf8')))
    d=fitz.open(base+f'{vol}-workbook/source.pdf')
    out={}
    for n in pages:
        Wp,Hp=d[n-1].rect.width,d[n-1].rect.height
        cover=n in COVER[vol] or any(w[4].startswith('학년/반') for w in d[n-1].get_text('words'))
        fl=[] if cover else list(auto.get(str(n),[]))
        m=man.get(str(n),{})
        if m.get('replace'): fl=[]
        for r in m.get('remove',[]):
            x0,y0,x1,y1=r
            fl=[f for f in fl if not (x0<=(f['x']+f['w']/2)*Wp<=x1 and y0<=(f['y']+f['h']/2)*Hp<=y1)]
        for a in m.get('add',[]):
            x0,y0,x1,y1=a['r']
            f=dict(kind=a['k'],x=round(x0/Wp,4),y=round(y0/Hp,4),w=round((x1-x0)/Wp,4),h=round((y1-y0)/Hp,4))
            if a.get('o'): f['options']=a['o']
            fl.append(f)
        fl.sort(key=lambda f:(round(f['y']*40),f['x']))
        for i,f in enumerate(fl): f['id']=f'p{n}-{i}'; 
        out[str(n)]=[{'id':f['id'],**{k:v for k,v in f.items() if k!='id'}} for f in fl]
    return out

if __name__=='__main__':
    vols=sys.argv[1:] or list(PAGES)
    for v in vols:
        out=build(v)
        p=os.path.join(ROOT,'docs','reports',f'{v}-workbook','fields.js')
        with open(p,'w',encoding='utf8') as fh:
            fh.write('window.WORKBOOK_FIELDS='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';'+chr(10))
        print(v,len(out),'pages',sum(len(x) for x in out.values()),'fields')
