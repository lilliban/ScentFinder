"""Foto vera della boccetta: la si legge dalla pagina prodotto che la fonte ha gia' collegato a quel profumo.
Si salva solo l'indirizzo dell'immagine e della pagina, non la foto. Se un negozio rifiuta la richiesta si passa a un altro.
Uso: python scripts/foto_profumi.py [secondi massimi]"""
import csv, gzip, hashlib, html, io, json, re, sys, threading, time, urllib.parse as U, urllib.request, collections as C, concurrent.futures as F
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from costruisci_catalogo import marca, norm
try: from PIL import Image, ImageOps
except ImportError: Image = None
csv.field_size_limit(10**9)
R = Path(__file__).resolve().parent.parent; D = R/'data'; FILE = D/'boccette.json'; SITO = R/'sito/public/dati'
LIMITE = time.time() + (int(sys.argv[1]) if len(sys.argv) > 1 else 100); QUANTI = 4
host = C.defaultdict(lambda: threading.Semaphore(2)); host['cdn.shopify.com'] = threading.Semaphore(12)   # i negozi piano, l'archivio immagini di Shopify regge di piu'
fermi = C.Counter()
SCARTA = re.compile(r'tester|sample|decant|campion|gift|set\b|cofanetto|refill|ricarica|body|lotion|cream|deodor|shower|gel\b|mist|travel|\d\s?pcs|bundle|miniature|dupe|inspired|type\b', re.I)

def prendi(url, limite=3_000_000):
    h = U.urlparse(url).netloc
    if fermi[h] >= 3: return None
    with host[h]:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'catalogo-profumi/1.0', 'Accept': '*/*'}), timeout=9) as r: return r.read(limite)
        except Exception: fermi[h] += 1; return None

def pagina(u):
    """(titolo, [immagini]) dalla scheda prodotto."""
    p = U.urlparse(u); m = re.search(r'/products/([^/?#]+)', p.path)
    if m:
        b = prendi(f'{p.scheme}://{p.netloc}/products/{m[1]}.json')
        try: x = json.loads(b)['product']; return x['title'], [i['src'] for i in x['images'][:3]]
        except Exception: return None
    b = prendi(u)
    if not b: return None
    t = b.decode('utf8', 'ignore'); g = lambda k: next((html.unescape(m[1] or m[2]) for m in [re.search(rf'<meta[^>]+property=["\']og:{k}["\'][^>]+content=["\']([^"\']+)|<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:{k}["\']', t)] if m), '')
    i = g('image'); return (g('title'), [U.urljoin(u, i)]) if i else None

def ridotta(src, w):
    if 'cdn.shopify.com' in src or '/cdn/shop/' in src: return re.sub(r'([?&])width=\d+', '', src).rstrip('?&') + ('&' if '?' in src else '?') + f'width={w}'
    return src

def voto(src):
    """Preferisce sfondo bianco, una boccetta sola in verticale, niente bordi tagliati."""
    if Image is None: return 0
    b = prendi(ridotta(src, 200), 8_000_000)
    try: im = Image.open(io.BytesIO(b)).convert('RGBA')
    except Exception: return None
    im = Image.alpha_composite(Image.new('RGBA', im.size, 'white'), im).convert('L'); im.thumbnail((160, 160)); w, h = im.size
    if min(w, h) < 40: return None
    px = im.load(); bordo = [px[x, y] for x in range(w) for y in (0, 1, h-2, h-1)] + [px[x, y] for y in range(h) for x in (0, 1, w-2, w-1)]
    bianco = sum(v > 238 for v in bordo)/len(bordo); box = ImageOps.invert(im).point(lambda v: 255 if v > 22 else 0).getbbox()
    if not box: return None
    lw, lh = box[2]-box[0], box[3]-box[1]
    return round(bianco*3 + (1 if lh > lw*1.15 else .3 if lh > lw*.95 else 0), 2)

def uno(g, urls):
    c = []
    for u in urls[:10]:
        if len(c) >= QUANTI or time.time() > LIMITE: break
        x = pagina(u)
        if not x or not x[1]: continue
        for k, s in enumerate(x[1][:2]):
            v = voto(s)
            if v is not None: c.append((v - .15*k - (1.2 if SCARTA.search(x[0]) else 0), ridotta(s, 500), u))
        if c and max(c)[0] >= 3.9: break
    return g, max(c) if c else None

def stessa(casa, nome):
    m, n = marca(casa), norm(nome); m = {'thierrymugler': 'mugler'}.get(m, m); n = n[len(m):] if n.startswith(m) and len(n) > len(m) else n
    return m+'/'+(re.sub(r'(donna|femei|damska|damski|pourfemme|femme|forwomen|women|woman|forher|ladies)$', '', n) or n)

def prova(g, urls):
    try: return uno(g, urls)
    except Exception as e: print('salto', g, repr(e)[:80]); return g, 0

def main():
    v = json.loads(FILE.read_text(encoding='utf8')) if FILE.exists() else {}
    per = {}; ordine = []
    for f, base in (('novita', 100), ('profumi', 0), ('altri', -4)):
        for p in json.loads((SITO/(f+'.json')).read_text(encoding='utf8'))['profumi']:
            if p[9] < {'novita': 0, 'profumi': 1, 'altri': 2}[f]: continue
            per[p[0]] = p[8]; ordine.append((base+p[9], p[8]))
    url = C.defaultdict(list); gruppi = set(per.values())
    for r in csv.DictReader(gzip.open(D/'raw/perfumes.csv.gz', 'rt', encoding='utf8')):
        g = stessa(r['house'], r['name'])   # "La Belle Donna" e "La Belle" sono la stessa boccetta
        for k in {per.get(r['id']), g if g in gruppi else None} - {None}:
            for u in json.loads(r['source_urls'] or '[]'):
                if 'riechtteuer' not in u and u not in url[k]: url[k].append(u)
    for g in url: url[g].sort(key=lambda u: (bool(SCARTA.search(u)), '/products/' not in u, hashlib.md5((g+u).encode()).digest()))   # ordine sparso: il lavoro si divide tra i negozi
    fare = [g for g in dict.fromkeys(g for _, g in sorted(ordine, key=lambda x: -x[0])) if not v.get(g) and url[g]]
    fare.sort(key=lambda g: g in v)   # quelli gia' cercati senza successo si ritentano per ultimi
    print('da cercare', len(fare), '| gia\' note', len(v)); fatti = 0
    with F.ThreadPoolExecutor(32) as ex:
        for g, m in ex.map(lambda g: prova(g, url[g]) if time.time() < LIMITE else (g, 0), fare):
            if m == 0: continue
            fatti += 1; v[g] = [m[1], m[2], m[0]] if m else None
    FILE.write_text(json.dumps(dict(sorted(v.items())), ensure_ascii=False, indent=0), encoding='utf8')
    # Per il sito: indirizzo dell'immagine e pagina del negozio da cui viene.
    # Prima quelle che si vedono subito (novita' e profumi facili da trovare), le altre in un secondo file.
    subito = {p[8] for f, m in (('novita', 0), ('profumi', 5)) for p in json.loads((SITO/(f+'.json')).read_text(encoding='utf8'))['profumi'] if p[9] >= m}
    for nome, serve in (('boccette', True), ('boccette-altre', False)):
        (SITO/(nome+'.json')).write_text(json.dumps({g: x[:2] for g, x in sorted(v.items()) if x and (g in subito) == serve}, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print('controllati', fatti, '| con foto', sum(bool(x) for x in v.values()), '| ottime', sum(bool(x) and x[2] >= 3.5 for x in v.values()), 'su', len(v))
if __name__ == '__main__': main()
