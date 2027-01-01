"""Fogli di controllo: le boccette come le mostra il sito (stessa misura, stessa linea)."""
import json,io,urllib.request,concurrent.futures as F,os,re
from PIL import Image,ImageDraw,ImageEnhance
v=json.load(open('data/boccette.json',encoding='utf8'));S='sito/public/dati/';os.makedirs('prova',exist_ok=True)
ordine=[p[8] for f in('novita','profumi') for p in sorted(json.load(open(S+f+'.json',encoding='utf8'))['profumi'],key=lambda p:-p[9])]
k=[g for g in dict.fromkeys(ordine) if v.get(g) and len(v[g])==6 and v[g][5]]
def f(g,W=100,H=125):
    x=v[g]
    try: im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(x[0].replace('width=500','width=360'),headers={'User-Agent':'catalogo-profumi/1.0'}),timeout=12).read())).convert('RGBA')
    except Exception: return None
    im=Image.alpha_composite(Image.new('RGBA',im.size,'white'),im).convert('RGB'); x0,y0,x1,y1,a,fo,c=x[5]; w,h=im.size
    if 215<fo<255: im=im.point(lambda p:min(255,round(p*255/fo)))
    s=min(.82*W/((x1-x0)*w/1000),.86*H/((y1-y0)*h/1000)); im=im.resize((max(1,round(w*s)),max(1,round(h*s)))); w,h=im.size
    if c: im=im.crop((x0*w//1000,y0*h//1000,x1*w//1000,y1*h//1000)); pos=((W-im.width)//2,round(H*.95)-im.height)
    else: pos=(round(W/2-(x0+x1)/2000*w),round(H*.95-y1*h/1000))
    o=Image.new('RGB',(W,H),'white'); o.paste(im,pos); return o
for nome,q in(('belle',(2,0)),('sole',(1,0)),('tagliate',(1,1)),('scatola',(0,2)),('dubbie',(0,0))):
    x=[g for g in k if (v[g][3],v[g][5][6])==q];print(nome,len(x))
    for n in range(0,min(len(x),180),60):
        y=x[n:n+60]
        with F.ThreadPoolExecutor(16) as ex: I=list(ex.map(f,y))
        W=Image.new('RGB',(15*104,4*150),'white');d=ImageDraw.Draw(W)
        for i,(g,im) in enumerate(zip(y,I)):
            a,b=(i%15)*104,(i//15)*150
            if im: W.paste(im,(a+2,b))
            d.text((a+2,b+126),g.split('/')[0][:16]+'\n'+g.split('/')[1][:16],fill='black')
        W.save(f'prova/{nome}{n//60}.png')
