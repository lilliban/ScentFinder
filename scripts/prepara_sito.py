"""data/catalogo.json + data/raw -> sito/public/dati/profumi.json (solo profumi femminili)
Il genere non e' nella fonte: si stima da nomi e link dei negozi, sommando le schede dello stesso profumo.
Correzioni: data/manuale/aggiunte.json, chiave "genere": {"id": "donna" | "uomo" | "unisex"}.
Uso: python scripts/prepara_sito.py"""
import csv, datetime, gzip, html, json, re, collections as C
from pathlib import Path
import sys; sys.path.insert(0, str(Path(__file__).resolve().parent))
csv.field_size_limit(10**9)
R = Path(__file__).resolve().parent.parent; D = R/'data'
def rx(s): return re.compile(r'(?<![a-z])(' + s + r')(?![a-z])', re.I)
DONNA = rx(r'damen\w*|womens?|woman|femme|donna|her|ladies|lady|female|elle|mujer|feminin\w*|girl|frauen|damski\w*|kobiet\w*')
UOMO = rx(r'herren\w*|mens?|man|homme|uomo|him|male|gentleman|hombre|masculin\w*|boy|maenner|meski\w*|mezczyzn\w*')
UNI = rx(r'unisex')

NOMI = {'linterdit': "L'Interdit", 'no 5': 'N°5', 'no 19': 'N°19', "l'interdit": "L'Interdit"}
def nome(s):
    if s.lower() in NOMI: return NOMI[s.lower()]
    return ' '.join(w if len(w) < 4 else w.capitalize() for w in s.split()) if s.isupper() and len(s) > 5 else s

def riga(p, usate):
    nn = [[usate.setdefault(n, len(usate)) for n in s] for s in p['note']]
    return [p['id'], nome(p['nome']), p['marca'], p['conc'], p['anno'], p.get('creatore'), p.get('wiki'), nn, p['gruppo'], p['negozi'], p['famiglia'], p['seconda']]

def novita(c, per, genere):
    """Nuove uscite: anno confermato (o segnalato da un solo negozio) di quest'anno o dello scorso, piu' cio' che e' appena entrato nella fonte.
    L'etichetta 'nuovo' dei negozi (releases.csv) non si usa: compare anche su profumi di decenni fa."""
    from costruisci_catalogo import marca, norm, leggi_fatti, anno_ok
    oggi = datetime.date.today(); da = oggi.year - 1
    arrivi = {k: v for k, v in json.loads((D/'arrivi.json').read_text(encoding='utf8')).items() if (oggi - datetime.date.fromisoformat(v)).days <= 60} if (D/'arrivi.json').exists() else {}
    fatti, x = leggi_fatti(), {}
    def metti(p, anno, tipo, g):
        k = re.sub(r'[^a-z0-9/]', '', p['gruppo']); a = x.get(k)
        if a is None or p['negozi'] > a[0]['negozi']: x[k] = (p, anno, tipo, g)
    vecchi = set()
    for p in c['profumi']:
        if p['anno'] and p['anno'] < da: vecchi.add(p['gruppo'])
        elif p['anno']: metti(p, p['anno'], 'uscita', genere(p))
        elif p.get('forse', 0) >= da: metti(p, p['forse'], 'forse', genere(p))
        elif p['gruppo'] in arrivi: metti(p, None, 'arrivo', genere(p))
    # Uscite ancora senza abbastanza note: si mostrano, ma non si possono ancora consigliare.
    presenti = {p['gruppo'] for p in c['profumi']}; primo = C.defaultdict(lambda: [9999, False])
    righe = {}
    for r in csv.DictReader(gzip.open(D/'raw/perfumes.csv.gz', 'rt', encoding='utf8')):
        k = marca(r['house'])+'/'+norm(r['name'])
        if k in presenti: continue
        for v, s in [(r['year'], True)] + fatti.get(r['id'], {}).get('year', []):
            if v and anno_ok(v): primo[k] = min(primo[k], [int(v), not s])
        if k in primo or k in arrivi: righe[k] = r
    for k, r in righe.items():
        y, incerto = primo[k] if k in primo else (None, False)
        if y and y < da or not y and k not in arrivi: continue
        t = ' '.join([r['name'], r['source_urls']]); g = 'donna' if DONNA.search(t) else 'uomo' if UOMO.search(t) else '?'
        metti({'id': r['id'], 'nome': html.unescape(r['name']), 'marca': r['house'], 'conc': r['concentration'], 'anno': None, 'note': [[], [], [], []], 'gruppo': k,
               'negozi': len(json.loads(r['source_urls'] or '[]')), 'famiglia': 0, 'seconda': None}, y, ('forse' if incerto else 'uscita') if y else 'arrivo', g)
    ordine = {'uscita': 0, 'arrivo': 1, 'forse': 2}
    v = sorted(x.values(), key=lambda t: (ordine[t[2]], -(t[1] or 0), -t[0]['negozi'], t[0]['nome'].lower())); usate = {}
    righe = [riga(p, usate) for p, *_ in v]
    out = {'aggiornato': re.sub(r'd-(\d{4})(\d\d)(\d\d).*', r'\1-\2-\3', c['versione']), 'note': [c['note'][i] for i in usate], 'profumi': righe,
           'info': [[t, a, g, arrivi.get(p['gruppo'])] for p, a, t, g in v]}
    f = R/'sito/public/dati/novita.json'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print('novita', dict(C.Counter((i[0], i[2]) for i in out['info'])), '| byte', f.stat().st_size)

def main():
    c = json.loads((D/'catalogo.json').read_text(encoding='utf8')); man = json.loads((D/'manuale/aggiunte.json').read_text(encoding='utf8'))
    per = {p['id']: p for p in c['profumi']}; voti = C.defaultdict(lambda: [0, 0, 0])
    for r in csv.DictReader(gzip.open(D/'raw/perfumes.csv.gz', 'rt', encoding='utf8')):
        i = c['alias'].get(r['id'], r['id'])
        if i not in per: continue
        t = ' '.join([r['name'], r['line'], r['source_urls']]); v = voti[per[i]['gruppo']]
        for k, x in enumerate((DONNA, UOMO, UNI)): v[k] += len(x.findall(t))
    def genere(p):
        if p['id'] in man.get('genere', {}): return man['genere'][p['id']]
        if p.get('genere'): return p['genere']
        d, u, n = voti[p['gruppo']]
        return '?' if not d + u + n else 'unisex' if n >= max(d, u) else 'donna' if d > u else 'uomo' if u > d else '?'
    st = C.Counter(); prof, usate, altri, usate2 = [], {}, {}, {}
    for p in c['profumi']:
        g = genere(p); st[g] += 1
        if g != 'donna':                                    # servono solo per cercare i profumi che uno ha gia': una scheda per profumo
            a = altri.get(p['gruppo'])
            if a is None or (p['negozi'], sum(map(len, p['note']))) > (a['negozi'], sum(map(len, a['note']))): altri[p['gruppo']] = p
            continue
        prof.append(riga(p, usate))
    presenti = {r[8] for r in prof}; resto = [riga(p, usate2) for p in altri.values() if p['gruppo'] not in presenti]
    (R/'sito/public/dati').mkdir(parents=True, exist_ok=True)
    fa = R/'sito/public/dati/altri.json'; fa.write_text(json.dumps({'note': [c['note'][i] for i in usate2], 'profumi': resto}, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print('altri', len(resto), '| byte', fa.stat().st_size)
    note = [c['note'][i] for i in usate]
    out = {'versione': c['versione'], 'fonti': c['fonti'], 'famiglie': c['famiglie'], 'note': note, 'profumi': prof}
    f = R/'sito/public/dati/profumi.json'; f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    novita(c, per, genere)
    print(dict(st)); print('nel sito', len(prof), '| in almeno 5 negozi', sum(p[9] >= 5 for p in prof), '| byte', f.stat().st_size)
    uso = C.Counter(n for p in prof for n in {x for s in p[7] for x in s})
    return out, uso
if __name__ == '__main__':
    out, uso = main()
    print(*[f"{out['note'][i][0]}={n}" for i, n in uso.most_common(170)], sep='; ')
    cerca = "j'adore|coco mademoiselle|shalimar|la vie est belle|eros|sauvage|aventus|black opium|libre|chance|flowerbomb|my way|light blue|angel|no 5|good girl|miss dior|mon guerlain|candy|linterdit|mitsouko|brit|invictus|chloé|lady million|alien|si|idôle".split('|')
    nomi = C.Counter(p[1].lower() for p in out['profumi']); print({k: nomi[k] for k in cerca})
