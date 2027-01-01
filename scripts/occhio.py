"""Guarda una foto e dice se c'e' la boccetta da sola, di fronte, su sfondo chiaro. 
Misura anche dov'e' la boccetta nella foto, cosi' il sito le mostra tutte grandi uguali. Servono torch, open_clip_torch e rembg."""
import threading
import numpy as np, torch, open_clip
from PIL import Image
from rembg import new_session, remove
torch.set_num_threads(4)
M, _, PRE = open_clip.create_model_and_transforms('ViT-B-32', pretrained='laion2b_s34b_b79k'); M.eval()
SI = ['a product photo of a single perfume bottle standing alone, front view, on a white background', 'one perfume bottle facing the camera, isolated on white, no box']
INSIEME = ['a perfume bottle next to its cardboard box', 'a perfume bottle standing in front of its packaging box', 'a perfume gift set with several products', 'two perfume bottles side by side']
CHIUSA = ['a closed cardboard perfume box without a bottle', 'only the packaging carton of a perfume']
SCENA = ['a perfume advertisement with flowers, fruit or fabric around the bottle', 'a perfume bottle in a decorated scene with a coloured background', 'a person, a face or hands', 'a poster with text about fragrance notes', 'a collage of several pictures']
MAI = ['a small plain glass sample vial with a black cap', 'a small decant atomizer spray tube', 'a generic grey placeholder drawing of a bottle', 'a sign that says no image available', 'text that says product image is coming soon']
NO = ['a perfume bottle seen from the side at an angle', 'a close-up detail of a perfume bottle', 'a perfume bottle lying down']
CLASSI = [SI, INSIEME, CHIUSA, SCENA, MAI, NO]; FINE = np.cumsum([0]+[len(x) for x in CLASSI])
with torch.no_grad(): T = M.encode_text(open_clip.get_tokenizer('ViT-B-32')(sum(CLASSI, []))); T /= T.norm(dim=-1, keepdim=True)
turno, turno2 = threading.Lock(), threading.Lock()
RITAGLIO = new_session('isnet-general-use')

def forma(im):
    """(sfondo chiaro e pulito 0-1, simmetria della sagoma 0-1, simmetria dei colori 0-1, non tagliata)"""
    a = np.asarray(im.resize((round(im.width*200/max(im.size)), round(im.height*200/max(im.size))))).astype(np.float32); h, w = a.shape[:2]
    bordo = np.concatenate([a[:3].reshape(-1, 3), a[-3:].reshape(-1, 3), a[:, :3].reshape(-1, 3), a[:, -3:].reshape(-1, 3)]); fondo = np.median(bordo, 0)
    chiaro = float((np.abs(bordo-fondo).max(1) < 12).mean()) * (1. if fondo.min() > 225 else .3)
    m = np.abs(a-fondo).max(2) > 22
    if m.mean() < .01: return chiaro, 0, 0, False
    righe, col = np.where(m.mean(1) > .015)[0], np.where(m.mean(0) > .015)[0]
    if not len(righe) or not len(col): return chiaro, 0, 0, False
    y0, y1, x0, x1 = righe[0], righe[-1]+1, col[0], col[-1]+1; s, c = m[y0:y1, x0:x1], a[y0:y1, x0:x1]; f = s[:, ::-1]
    return chiaro, float((s & f).sum()/max(1, (s | f).sum())), float(1-np.abs(c-c[:, ::-1]).mean()/90), bool(y0 > 1 and y1 < h-1 and x0 > 1 and x1 < w-1)

def guarda(foto):
    """Per ogni foto: (voto, 2 bella / 1 boccetta sola / 0 con scatola o in una scena, impronta), oppure None se non e' una boccetta."""
    x = torch.stack([PRE(quadra(i)) for i in foto])
    with turno, torch.no_grad(): e = M.encode_image(x); e /= e.norm(dim=-1, keepdim=True); s = (100*e @ T.T).softmax(-1)
    r = []
    for i, im in enumerate(foto):
        si, insieme, chiusa, scena, mai, _ = (float(s[i, a:b].sum()) for a, b in zip(FINE, FINE[1:]))
        if mai > .4: r.append(None); continue
        chiaro, sag, col, intera = forma(im)
        # Boccetta e scatola affiancate non sono mai simmetriche: se la sagoma lo e', il dubbio di CLIP sulla scatola non vale.
        sola = insieme < .45 or sag > .88 and col > .62 and insieme < .8
        if chiusa > .35 or scena > .5 or chiaro < .7 or not sola: b = 0
        else: b = 2 if sag > .86 and col > .6 and chiaro > .8 and si > .25 else 1
        motivo = '' if b else 'insieme' if not sola and chiusa < .35 and scena < .5 and chiaro > .7 else 'no' if chiusa > .35 or scena > .5 or not sola else ''
        r.append((3*si + 2*sag + col + chiaro + .3*intera + .5*(fondo(im) > 249) - 2.5*insieme*(not sola) - 5*chiusa - 5*scena - 3*(chiaro < .7), b, e[i].numpy(), motivo))
    return r
def quadra(im):
    n = max(im.size); o = Image.new('RGB', (n, n), 'white'); o.paste(im, ((n-im.width)//2, (n-im.height)//2)); return o
def somiglia(a, b): return float(a @ b)

def fondo(im):
    a = np.asarray(im.resize((60, 60))); return int(np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0).min())

def misura(im):
    """[x0, y0, x1, y1 in millesimi, larghezza/altezza in millesimi, chiarezza dello sfondo, 0]: dove sta la boccetta, senza ombre e riflessi."""
    with turno2: m = np.asarray(remove(im, session=RITAGLIO, only_mask=True)) > 120
    righe, col = np.where(m.mean(1) > .012)[0], np.where(m.mean(0) > .012)[0]
    if len(righe) < 12 or len(col) < 6: return None
    h, w = m.shape; return [int(col[0]/w*1000), int(righe[0]/h*1000), int((col[-1]+1)/w*1000), int((righe[-1]+1)/h*1000), int(w/h*1000), fondo(im), 0]

def intera(z):
    """Misura del pezzo tagliato, scartando le strisce di scatola. None se sembra mezza boccetta: tappo fuori centro o troppo stretta."""
    with turno2: m = np.asarray(remove(z, session=RITAGLIO, only_mask=True)) > 120
    piene = m.mean(0) > .03; tratti, i = [], 0
    while i < len(piene):
        if piene[i]:
            j = i
            while j < len(piene) and piene[j]: j += 1
            tratti.append((j-i, i, j)); i = j
        i += 1
    if not tratti: return None
    _, x0, x1 = max(tratti); s = m[:, x0:x1]; righe = np.where(s.mean(1) > .04)[0]
    if len(righe) < 20: return None
    y0, y1 = righe[0], righe[-1]+1; s = s[y0:y1]; h, w = s.shape
    if w/h < .27: return None
    for a, b in ((0, .1), (.1, .25), (.45, .6), (.85, 1)):   # tappo, collo, corpo e base devono stare sullo stesso asse
        c = np.where(s[int(h*a):max(int(h*b), int(h*a)+1)].any(0))[0]
        if not len(c) or abs((c[0]+c[-1]+1)/2/w-.5) > .07: return None
    H, W = m.shape; return [int(x0/W*1000), int(y0/H*1000), int(x1/W*1000), int(y1/H*1000)]

def separa(im):
    """Boccetta e scatola affiancate: cerca il taglio verticale che lascia solo la boccetta. Ritorna la misura del pezzo buono, o None."""
    q = misura(im)
    if not q: return None
    w, h = im.size; x0, y0, x1, y1 = q[0]*w//1000, q[1]*h//1000, q[2]*w//1000, q[3]*h//1000; prove = []
    for t in range(32, 72, 4):
        x = x0+(x1-x0)*t//100; prove += [(x0, x), (x, x1)]
    pezzi = [im.crop((a, y0, b, y1)) for a, b in prove]; buoni = []
    con_margine = []
    for z in pezzi: o = Image.new('RGB', (int(z.width*1.4), int(z.height*1.2)), 'white'); o.paste(z, (int(z.width*.2), int(z.height*.1))); con_margine.append(o)
    for (a, b), z, g in zip(prove, con_margine, guarda(con_margine)):
        if g and g[1] == 2 and g[3] == '':
            k = intera(z)
            if not k: continue
            # dalle misure del pezzo a quelle della foto intera
            f = lambda v, n: v*n/1000; X0, X1 = a+f(k[0], z.width)-(b-a)*.2, a+f(k[2], z.width)-(b-a)*.2; Y0, Y1 = y0+f(k[1], z.height)-(y1-y0)*.1, y0+f(k[3], z.height)-(y1-y0)*.1
            buoni.append((g[0], [int(X0/w*1000), int(Y0/h*1000), int(X1/w*1000), int(Y1/h*1000), q[4], q[5], 1]))
    return max(buoni, key=lambda x: x[0])[1] if buoni else None
