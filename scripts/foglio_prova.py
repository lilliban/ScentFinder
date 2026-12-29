import json,io,urllib.request,concurrent.futures as F,os
from PIL import Image,ImageDraw
v=json.load(open('data/boccette.json',encoding='utf8'));S='sito/public/dati/';os.makedirs('prova',exist_ok=True)
ordine=[p[8] for f in('novita','profumi') for p in sorted(json.load(open(S+f+'.json',encoding='utf8'))['profumi'],key=lambda p:-p[9])]
k=[g for g in dict.fromkeys(ordine) if v.get(g) and len(v[g])==5]
def f(g):
    try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(v[g][0].replace('width=500','width=200'),headers={'User-Agent':'catalogo-profumi/1.0'}),timeout=12).read())).convert('RGBA')
    except Exception: return None
for nome,q in(('belle',2),('cosi',1),('scatola',0)):
    x=[g for g in k if v[g][3]==q];print(nome,len(x))
    for n in range(0,min(len(x),216 if q==2 else 144),72):
        y=x[n:n+72]
        with F.ThreadPoolExecutor(16) as ex: I=list(ex.map(f,y))
        W=Image.new('RGB',(18*84,4*112),'white');d=ImageDraw.Draw(W)
        for i,(g,im) in enumerate(zip(y,I)):
            a,b=(i%18)*84,(i//18)*112
            if im: im.thumbnail((78,88));W.paste(im,(a+3,b),im)
            d.text((a+2,b+89),g.split('/')[0][:13]+'\n'+g.split('/')[1][:13],fill='black')
        W.save(f'prova/{nome}{n//72}.png')
json.dump({g:v[g] for g in k},open('prova/esito.json','w'))
