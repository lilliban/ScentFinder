"""Guarda una foto e dice se c'e' la boccetta da sola, di fronte, su sfondo chiaro. Servono torch e open_clip_torch."""
import threading
import numpy as np, torch, open_clip
from PIL import Image
torch.set_num_threads(4)
M, _, PRE = open_clip.create_model_and_transforms('ViT-B-32', pretrained='laion2b_s34b_b79k'); M.eval()
SI = ['a product photo of a single perfume bottle standing alone, front view, on a white background', 'one perfume bottle facing the camera, isolated on white, no box']
INSIEME = ['a perfume bottle next to its cardboard box', 'a perfume bottle standing in front of its packaging box', 'a perfume gift set with several products', 'two perfume bottles side by side']
CHIUSA = ['a closed cardboard perfume box without a bottle', 'only the packaging carton of a perfume']
SCENA = ['a perfume advertisement with flowers, fruit or fabric around the bottle', 'a perfume bottle in a decorated scene with a coloured background', 'a person, a face or hands', 'a poster with text about fragrance notes', 'a collage of several pictures']
MAI = ['a small plain glass sample vial with a black cap', 'a small decant atomizer spray tube', 'a generic grey placeholder drawing of a bottle', 'a sign that says no image available']
NO = ['a perfume bottle seen from the side at an angle', 'a close-up detail of a perfume bottle', 'a perfume bottle lying down']
CLASSI = [SI, INSIEME, CHIUSA, SCENA, MAI, NO]; FINE = np.cumsum([0]+[len(x) for x in CLASSI])
with torch.no_grad(): T = M.encode_text(open_clip.get_tokenizer('ViT-B-32')(sum(CLASSI, []))); T /= T.norm(dim=-1, keepdim=True)
turno = threading.Lock()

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
        r.append((3*si + 2*sag + col + chiaro + .3*intera - 2.5*insieme*(not sola) - 5*chiusa - 5*scena - 3*(chiaro < .7), b, e[i].numpy()))
    return r
def quadra(im):
    n = max(im.size); o = Image.new('RGB', (n, n), 'white'); o.paste(im, ((n-im.width)//2, (n-im.height)//2)); return o
def somiglia(a, b): return float(a @ b)
