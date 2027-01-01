"""Foto vera della boccetta: la si legge dalla pagina prodotto che la fonte ha gia' collegato a quel profumo.
Si salva solo l'indirizzo dell'immagine e della pagina, non la foto. Se un negozio rifiuta la richiesta si passa a un altro.
Fra tutte le foto trovate si tiene quella con la boccetta da sola, di fronte e su sfondo chiaro (vedi scripts/occhio.py).
Uso: python scripts/foto_profumi.py [secondi massimi] [parte/parti]"""
import csv, gzip, hashlib, html, io, json, os, re, sys, threading, time, urllib.parse as U, urllib.request, collections as C, concurrent.futures as F
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from costruisci_catalogo import marca, norm
try: import occhio
except ImportError as e: occhio = None; print('senza occhio:', e)
try: from PIL import Image, ImageOps
except ImportError: Image = None
csv.field_size_limit(10**9)
R = Path(__file__).resolve().parent.parent; D = R/'data'; FILE = D/'boccette.json'; SITO = R/'sito/public/dati'
LIMITE = time.time() + (int(sys.argv[1]) if len(sys.argv) > 1 else 100); PARTE, PARTI = map(int, sys.argv[2].split('/')) if len(sys.argv) > 2 else (0, 1)
NEGOZI, FOTO, BASTA = 9, 6, 3   # negozi e foto per negozio da guardare; ci si ferma prima con 3 foto belle di negozi diversi
host = C.defaultdict(lambda: threading.Semaphore(2)); host['cdn.shopify.com'] = threading.Semaphore(12)   # i negozi piano, l'archivio immagini di Shopify regge di piu'
fermi = C.Counter()
MAI = re.compile(r'proefflesje|no[-_ ]?image|placeholder|sample|decant|vial|swatch|logo', re.I)
SCARTA = re.compile(r'tester|sample|decant|campion|gift|set\b|cofanetto|refill|ricarica|body|lotion|cream|deodor|shower|gel\b|mist|travel|\d\s?pcs|bundle|miniature|dupe|inspired|type\b', re.I)

def prendi(url, limite=3_000_000):
    h = U.urlparse(url).netloc
    if fermi[h] >= 4: return None
    with host[h]:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'catalogo-profumi/1.0', 'Accept': '*/*'}), timeout=9) as r: return r.read(limite)
        except Exception: fermi[h] += 1; return None

def pagina(u):
    """(titolo, [immagini]) dalla scheda prodotto."""
    p = U.urlparse(u); m = re.search(r'/products/([^/?#]+)', p.path)
    if m:
        b = prendi(f'{p.scheme}://{p.netloc}/products/{m[1]}.json')
        try: x = json.loads(b)['product']; return x['title'], [i['src'] for i in x['images'][:FOTO]]
        except Exception: return None
    b = prendi(u)
    if not b: return None
    t = b.decode('utf8', 'ignore'); g = lambda k: next((html.unescape(m[1] or m[2]) for m in [re.search(rf'<meta[^>]+property=["\']og:{k}["\'][^>]+content=["\']([^"\']+)|<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:{k}["\']', t)] if m), '')
    i = g('image'); return (g('title'), [U.urljoin(u, i)]) if i else None

def ridotta(src, w):
    if 'cdn.shopify.com' in src or '/cdn/shop/' in src: return re.sub(r'([?&])width=\d+', '', src).rstrip('?&') + ('&' if '?' in src else '?') + f'width={w}'
    return src

def apri(src):
    b = prendi(ridotta(src, 360), 8_000_000)
    try:
        im = Image.open(io.BytesIO(b)); im = im.convert('RGBA'); im.thumbnail((360, 360))
        return Image.alpha_composite(Image.new('RGBA', im.size, 'white'), im).convert('RGB') if min(im.size) >= 60 else None
    except Exception: return None

def uno(g, urls):
    """[foto, pagina, voto, 2 bella / 1 senza scatola / 0 con scatola, impronta] oppure None."""
    c, visti = [], set()
    for u in urls[:NEGOZI*3]:
        if len(visti) >= NEGOZI or time.time() > LIMITE: break
        x = pagina(u)
        if not x or not x[1]: continue
        n = U.urlparse(u).netloc; visti.add(n)
        foto = [(s, im) for s in x[1] if not MAI.search(s) and (im := apri(s))]
        for (s, im), o in zip(foto, occhio.guarda([im for _, im in foto]) if foto else []):
            if o is None: continue
            v, bella, segno, motivo = o; c.append(dict(im=im, motivo=motivo, v=v - (.6 if SCARTA.search(x[0]) else 0), bella=bella, segno=segno, s=ridotta(s, 500), u=u, n=n))
        if len({y['n'] for y in c if y['bella'] == 2}) >= BASTA: break
    if not c: return g, None
    # Contro le foto del profumo sbagliato: quella giusta somiglia a quelle degli altri negozi.
    for y in c:
        altri = [occhio.somiglia(y['segno'], z['segno']) for z in c if z['n'] != y['n'] and z['bella']]
        if altri: y['v'] += 1.5*max(altri) + 1.5*sum(altri)/len(altri)
    c.sort(key=lambda y: (y['bella'], y['v']), reverse=True); m = c[0]; q = None
    if m['bella'] == 0:   # solo foto con la scatola: provo a tenere la parte con la boccetta
        for y in [y for y in c if y['motivo'] == 'insieme'][:4]:
            if (q := occhio.separa(y['im'])): m = dict(y, bella=1); break
    else:
        # A parita' di giudizio, quella dove la boccetta e' piu' grande: si vede piu' nitida.
        pari = [y for y in c if y['bella'] == m['bella'] and y['v'] > m['v']-.8][:4]; mis = [(y, occhio.misura(y['im'])) for y in pari]; mis = [(y, k) for y, k in mis if k]
        if mis: m, q = max(mis, key=lambda x: x[0]['v'] + 1.2*min(.8, (x[1][3]-x[1][1])/1000))
    if not q:
        q = occhio.misura(m['im'])
        if q and m['motivo']: q[6] = 2   # c'e' ancora la scatola: il sito la mette in fondo
    return g, [m['s'], m['u'], round(float(m['v']), 2), m['bella'], impronta(m['im']), q]

def impronta(im): return hashlib.md5(bytes(p//24 for p in im.convert('L').resize((16, 16)).getdata())).hexdigest()[:8]
def solo_misura(x):
    im = apri(x[0]); return x[:5]+[occhio.misura(im)] if im else None

def stessa(casa, nome):
    m, n = marca(casa), norm(nome); m = {'thierrymugler': 'mugler'}.get(m, m); n = n[len(m):] if n.startswith(m) and len(n) > len(m) else n
    return m+'/'+(re.sub(r'(donna|femei|damska|damski|pourfemme|femme|forwomen|women|woman|forher|ladies)$', '', n) or n)

def prova(g, urls, x=None):
    try: return (g, solo_misura(x) or 0) if x else uno(g, urls)
    except Exception as e: print('salto', g, repr(e)[:80]); return g, 0

def main():
    v = json.loads(FILE.read_text(encoding='utf8')) if FILE.exists() else {}
    if occhio is None: return scrivi(v)
    per = {}; ordine = []
    for f, base in (('novita', 100), ('profumi', 0), ('altri', -4)):
        for p in json.loads((SITO/(f+'.json')).read_text(encoding='utf8'))['profumi']:
            if p[9] < {'novita': 0, 'profumi': int(os.environ.get('MIN_DONNA', 1)), 'altri': int(os.environ.get('MIN_ALTRI', 2))}[f]: continue
            per[p[0]] = p[8]; ordine.append((base+p[9], p[8]))
    url = C.defaultdict(list); gruppi = set(per.values())
    for r in csv.DictReader(gzip.open(D/'raw/perfumes.csv.gz', 'rt', encoding='utf8')):
        g = stessa(r['house'], r['name'])   # "La Belle Donna" e "La Belle" sono la stessa boccetta
        for k in {per.get(r['id']), g if g in gruppi else None} - {None}:
            for u in json.loads(r['source_urls'] or '[]'):
                if 'riechtteuer' not in u and u not in url[k]: url[k].append(u)
    off = D/'raw/offers_latest.csv.gz'
    if off.exists():
        for x in csv.DictReader(gzip.open(off, 'rt', encoding='utf8')):
            k = per.get(x['perfume_id'])
            if k and x['url'] and x['url'] not in url[k]: url[k].append(x['url'])
    for g in url: url[g].sort(key=lambda u: (bool(SCARTA.search(u)), '/products/' not in u, hashlib.md5((g+u).encode()).digest()))   # ordine sparso: il lavoro si divide tra i negozi
    # Prima chi non e' mai stato guardato con l'occhio, poi chi ha solo una foto cosi' cosi', per ultimo chi non ne ha.
    vetrina = {g for o, g in ordine if o >= 5}   # si vedono di piu': qui si sceglie di nuovo la foto, per le altre belle basta misurarle
    def turno(g): x = v.get(g); return (0 if len(x) < 6 else 3 if x[3] == 0 else 4) if x else 2 if g in v else 1
    fare = [g for g in dict.fromkeys(g for _, g in sorted(ordine, key=lambda x: -x[0])) if url[g] and not (v.get(g) and len(v[g]) == 6 and v[g][3] > 0)]   # quelle gia' senza scatola restano
    fare = [g for g in fare if int(hashlib.md5(g.encode()).hexdigest(), 16) % PARTI == PARTE]; fare.sort(key=turno)
    print('da guardare', len(fare), flush=True); fatti = 0
    with F.ThreadPoolExecutor(32) as ex:
        for g, m in ex.map(lambda g: prova(g, url[g], v[g] if v.get(g) and len(v[g]) == 5 and v[g][3] == 2 and g not in vetrina else None) if time.time() < LIMITE else (g, 0), fare):
            if m == 0: continue
            fatti += 1
            if m or not v.get(g) or len(v[g]) < 6: v[g] = m
    print('guardati', fatti); scrivi(v)

def scrivi(v):
    # La stessa identica immagine su tre profumi diversi e' un segnaposto del negozio, non una boccetta.
    v.update({g: x for g, x in json.loads((D/'manuale/foto.json').read_text(encoding='utf8')).items() if isinstance(x, list) and not (v.get(g) and v[g][0] == x[0])})   # scelte a mano: valgono sempre
    n = C.Counter(x[4] for x in v.values() if x and len(x) > 4); v = {g: None if x and len(x) > 4 and n[x[4]] > 2 else x for g, x in v.items()}
    FILE.write_text(json.dumps(dict(sorted(v.items())), ensure_ascii=False, indent=0), encoding='utf8')
    # Prima quelle che si vedono subito (novita' e profumi facili da trovare), le altre in un secondo file.
    subito = {p[8] for f, m in (('novita', 0), ('profumi', 5)) for p in json.loads((SITO/(f+'.json')).read_text(encoding='utf8'))['profumi'] if p[9] >= m}
    for nome, serve in (('boccette', True), ('boccette-altre', False)):
        (SITO/(nome+'.json')).write_text(json.dumps({g: x[:2]+x[5:6] for g, x in sorted(v.items()) if x and (g in subito) == serve}, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    s = [v.get(g) for g in subito]; print('in vista', len(s), '| con foto', sum(bool(x) for x in s), '| belle, senza scatola, con scatola', [sum(bool(x) and len(x) > 4 and x[3] == k for x in s) for k in (2, 1, 0)], '| in tutto', sum(bool(x) for x in v.values()))
if __name__ == '__main__': main()
