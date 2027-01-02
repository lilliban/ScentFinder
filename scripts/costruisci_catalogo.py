"""Fonte grezza + correzioni + Wikidata + aggiunte a mano -> data/catalogo.json
Uso: python scripts/costruisci_catalogo.py"""
import csv, gzip, html, json, math, re, sys, unicodedata, collections as C
from pathlib import Path
csv.field_size_limit(10**9)
D = Path(__file__).resolve().parent.parent / 'data'
FAM = {'zitrus':'agrumata','blumig':'floreale','fruchtig':'fruttata','wuerzig':'speziata','gruen':'verde e aromatica',
       'holzig':'legnosa','amber':'ambrata','gourmand':'gourmand','moschus':'muschiata e cipriata','frisch':'fresca e acquatica',
       'leder':'cuoio, oud e tabacco'}
FAMIGLIE = list(FAM.values())
STRATI = {'top':0, 'heart':1, 'base':2, 'unlayered':3}
PESO = [1, 1, 1.2, 1]                 # il fondo dura di piu' sulla pelle
S = lambda x: set(x.split(','))
BIANCHI = S("gelsomino,gelsomino sambac,tuberosa,fiori d'arancio,neroli,gardenia,ylang-ylang,frangipane,tiaré")
VANIGLIE, RESINE = S('vaniglia,vaniglia del Madagascar,bacca di vaniglia'), S('labdano,benzoino,opoponax,storace,balsamo del Perù,balsamo del Tolù,mirra,accordo ambrato')
DOLCI = S("caramello,pralina,cacao,cioccolato,caffè,miele,zucchero,zucchero filato,zucchero di canna,marshmallow,caramella mou,sciroppo d'acero,nocciola,pistacchio,latte,panna,mandorla,cocco")
def accordo(nomi):
    """Famiglie rafforzate da un accordo riconoscibile. Le stesse regole, piu' complete, stanno in sito/src/accordi.ts."""
    d = len(nomi & DOLCI)
    return ['floreale']*(len(nomi & BIANCHI) > 2) + ['gourmand']*(d > 1) + ['ambrata']*(bool(nomi & VANIGLIE and nomi & RESINE) and d < 2)
MIN_NOTE = 3
# Wikidata mescola nasi, marche, celebrita' e designer di flaconi: tengo solo profumieri
NASI = set('''Alberto Morillas|Annick Ménardo|Antonio Gardoni|Bogdan Wójcik|Carlos Benaim|Cristiano Canali|David Apel|Delphine Jelk
Dominique Ropion|Edmond Roudnitska|Ernest Daltroff|Erwin Creed|François Coty|François Demachy|Gaël Montero|Germaine Cellier|Henri Alméras
Henri Robert|Jacques Cavallier|Jacques Polge|Jean Amic|Jean-Christophe Hérault|Jean-Claude Ellena|Jean-Louis Sieuzac|Jean-Paul Guerlain
Jordi Fernández|Julien Rasquinet|Neil Morris|Olivier Creed|Olivier Cresp|Patricia de Nicolaï|Paul Vacher|Quentin Bisch
Rodrigo Flores-Roux|Sophia Grojsman|Sylvie Jourdet|Élodie Bernard'''.replace('\n','|').split('|'))

def norm(s):
    s = unicodedata.normalize('NFKD', s.lower()).encode('ascii','ignore').decode()
    s = re.sub(r"\b(eau de (parfum|toilette|cologne)|extrait( de parfum)?|edp|edt|edc|parfums?|perfumes?|fragrances?|beauty|paris)\b", ' ', s)
    return re.sub(r'[^a-z0-9]+', '', s)
def marca(s):
    m = norm(s)
    return {'christiandior':'dior','ysl':'yvessaintlaurent','giorgioarmani':'armani','hugoboss':'boss','rabanne':'pacorabanne'}.get(m, m)

def leggi_note():
    t, f = {}, None
    for r in (D/'manuale/note_it.txt').read_text(encoding='utf8').splitlines():
        if r.startswith('['): f = r[1:-1]; assert f in FAMIGLIE, f
        elif r and r[0] != '#':
            for c in r.split(';'):
                k, v = c.split('=', 1); assert k not in t, 'doppione '+k
                t[k] = (v, f)
    return t

SIGLE = dict(zip('agr flo fru spe ver leg amb gou mus fre cuo'.split(), range(11)))
SPARTIZIONE = {1: [1], 2: [.7, .3], 3: [.6, .25, .15], 4: [.55, .2, .15, .1]}
def leggi_sfumature():
    """nota -> {famiglia: peso}: la prima e' la principale."""
    r = {}
    for riga in (D/'manuale/sfaccettature.txt').read_text(encoding='utf8').splitlines():
        if not riga or riga[0] == '#': continue
        for v in riga.split(';'):
            k, x = v.strip().split('='); assert k not in r, 'doppione '+k; x = x.split(); d = {}
            fissi = {SIGLE[y.split(':')[0]]: float(y.split(':')[1]) for y in x if ':' in y}; liberi = [SIGLE[y] for y in x if ':' not in y]; resto = 1-sum(fissi.values())
            for f, w in zip(liberi, SPARTIZIONE.get(len(liberi), [])): d[f] = round(w*resto, 3)
            d.update(fissi); assert abs(sum(d.values())-1) < .01, k
            r[k] = d
    return r

def leggi_wikidata():
    per = {}
    for x in json.loads((D/'wikidata.json').read_text(encoding='utf8'))['results']['bindings']:
        x = {k: v['value'] for k, v in x.items()}
        w = per.setdefault(x['p'], {'nome': x['pLabel'], 'marche': set(), 'anni': set(), 'nasi': set(), 'wiki': None, 'q': x['p']})
        if 'brandLabel' in x: w['marche'].add(marca(x['brandLabel']))
        m = re.search(r'(?:perfume|fragrance|parfum) (?:from|by|of) (.+)$', x.get('descEn',''))
        if m: w['marche'].add(marca(m[1]))
        if x.get('date','')[:4].isdigit(): w['anni'].add(int(x['date'][:4]))
        if x.get('creatorLabel') in NASI: w['nasi'].add(x['creatorLabel'])
        w['wiki'] = x.get('article') or w['wiki']
    idx = C.defaultdict(list)
    for w in per.values():
        for m in w['marche']: idx[(m, norm(w['nome']))].append(w)
    return {k: v[0] for k, v in idx.items() if len(v) == 1 and k[1]}   # ambigui: scartati

def leggi_fatti():
    """Anno, creatore e genere con la fonte. Gli anni visti in un solo negozio sbagliano spesso: restano a parte."""
    per = C.defaultdict(lambda: C.defaultdict(list)); f = D/'raw/facts.csv.gz'
    if f.exists():
        for r in csv.DictReader(gzip.open(f, 'rt', encoding='utf8')): per[r['perfume_id']][r['field']].append((r['value'], r['status'] == 'confirmed'))
    return per
def anno_ok(v): return v.isdigit() and 1700 <= int(v) <= 2100

def main():
    fatti, gr = leggi_fatti(), C.defaultdict(lambda: {'anni': set(), 'forse': set(), 'nasi': C.Counter(), 'genere': C.Counter()})
    trad, wd, man = leggi_note(), leggi_wikidata(), json.loads((D/'manuale/aggiunte.json').read_text(encoding='utf8'))
    note, note_i, st = [], {}, C.Counter()
    def nota(nome, fam):
        if nome not in note_i: note_i[nome] = len(note); note.append([nome, FAMIGLIE.index(fam) if fam else -1])
        return note_i[nome]
    scelti, alias, usati = {}, {}, set()
    for r in csv.DictReader(gzip.open(D/'raw/perfumes.csv.gz', 'rt', encoding='utf8')):
        st['schede nella fonte'] += 1
        strati, visti = [[], [], [], []], set()
        for s, i in STRATI.items():
            for x in json.loads(r['notes'] or '{}').get(s) or []:
                nome, fam = trad.get(x['name_de']) or trad.get(x['name_en']) or ((x['name_en'] or x['name_de'], FAM.get(x['family'])))
                n = nota(nome, fam)
                if (i, n) not in visti: visti.add((i, n)); strati[i].append(n)
        if len({n for _, n in visti}) < MIN_NOTE or not any(note[n][1] >= 0 for _, n in visti): st['scartate: meno di 3 note'] += 1; continue
        k = (marca(r['house']), norm(r['name']))
        w = wd.get(k)
        g, fa = gr['/'.join(k)], fatti.get(r['id'], {})
        if r['year'] and anno_ok(r['year']): g['anni'].add(int(r['year']))
        for v, sicuro in fa.get('year', []):
            if anno_ok(v): g['anni' if sicuro else 'forse'].add(int(v))
        for v, sicuro in fa.get('perfumer', []): g['nasi'][v] += 2 if sicuro else 1
        for v, _ in fa.get('gender_label', []): g['genere'][v] += 1
        p = {'id': r['id'], 'nome': html.unescape(r['name']), 'marca': r['house'], 'conc': r['concentration'], 'anno': int(r['year']) if r['year'] else None,
             'note': strati, 'gruppo': '/'.join(k), 'negozi': len(json.loads(r['source_urls'] or '[]')) + len(json.loads(r['gtins'] or '[]')),
             'verifica': r['note_gate']}
        if w:
            usati.add(w['q'])
            if not p['anno'] and len(w['anni']) == 1: p['anno'] = min(w['anni']); st['anni aggiunti da Wikidata'] += 1
            if w['nasi']: p['creatore'] = ', '.join(sorted(w['nasi'])); st['creatori aggiunti da Wikidata'] += 1
            if w['wiki']: p['wiki'] = w['wiki']; st['con articolo Wikipedia'] += 1
        kk = (r['house'].lower(), r['name'].lower(), r['concentration'])
        if kk in scelti:                                    # stessa scheda ripetuta: tengo la piu' ricca
            a, b = scelti[kk], p; st['doppioni uniti'] += 1
            if sum(map(len, a['note'])) < sum(map(len, b['note'])): a, b = b, a
            alias[b['id']] = a['id']; scelti[kk] = a
        else: scelti[kk] = p
    prof = list(scelti.values()); ids = {p['id']: p for p in prof}
    fam_it = {v: f for v, f in trad.values()}
    for x in man['nuovi']:
        if x['id'] in ids: st['aggiunte a mano ora presenti nella fonte'] += 1; continue   # la fonte si e' completata: vale lei
        q = dict(x); q['note'] = [[nota(n, fam_it.get(n)) for n in s] for s in x['note']] + [[]]*(4-len(x['note']))
        q.setdefault('gruppo', marca(x['marca'])+'/'+norm(x['nome'])); q.setdefault('negozi', 1); q['verifica'] = 'manuale'
        prof.append(q); ids[q['id']] = q
    # Lo stesso profumo ha piu' schede (concentrazioni, negozi): la storia e' una, e l'anno e' quello del primo lancio.
    for p in prof:
        g = gr.get(p['gruppo'])
        if not g: continue
        if g['anni']: p['anno'] = min(g['anni'])
        elif g['forse'] and not p['anno']: p['forse'] = min(g['forse'])
        if g['nasi'] and not p.get('creatore'): p['creatore'] = g['nasi'].most_common(1)[0][0]
        if g['genere']: p['genere'] = {'women': 'donna', 'men': 'uomo'}.get(g['genere'].most_common(1)[0][0], 'unisex')
    for i, x in man['correzioni'].items():
        if i not in ids: st['correzioni senza profumo'] += 1; continue
        x = dict(x); da = x.pop('note_da', None)
        if da in ids: ids[i]['note'] = ids[da]['note']
        ids[i].update(x)
    sfu = leggi_sfumature(); ignote = set(sfu)-set(note_i); assert len(ignote) < 12, ignote
    for n in note:
        if n[0] in sfu: n[1] = next(iter(sorted(sfu[n[0]], key=lambda f: -sfu[n[0]][f]))) if n[0] not in ('vaniglia', 'vaniglia del Madagascar', 'bacca di vaniglia') else SIGLE['amb']; n.append([[f, w] for f, w in sfu[n[0]].items()])
    # Una nota presente ovunque (muschio, patchouli) dice poco: pesa meno di una rara. Pesi scelti su 59 profumi noti con verifica incrociata.
    uso = C.Counter(n for p in prof for n in {x for s in p['note'] for x in s}); rar = {n: (math.log(len(prof)/q)+.3)**.6 for n, q in uso.items()}
    # profilo per famiglia e famiglia dominante (corretta per quanto ogni famiglia e' comune ovunque)
    for p in prof:
        v = [0]*len(FAMIGLIE)
        for i, s in enumerate(p['note']):
            for n in s:
                for f, w in (note[n][2] if len(note[n]) > 2 else [[note[n][1], 1]] if note[n][1] >= 0 else []): v[f] += w*PESO[i]*rar[n]
        t = sum(v)
        for f in accordo({note[n][0] for s in p['note'] for n in s}): v[FAMIGLIE.index(f)] += .12*t   # piu' note dello stesso accordo contano piu' della loro somma
        t = sum(v); p['profilo'] = [round(x/t, 3) for x in v]
    media = [sum(p['profilo'][i] for p in prof)/len(prof) for i in range(len(FAMIGLIE))]
    for p in prof:
        o = sorted(range(len(FAMIGLIE)), key=lambda i: -p['profilo'][i]/media[i]**.3)
        p['famiglia'] = o[0]; p['seconda'] = o[1] if p['profilo'][o[1]] else None
    prof.sort(key=lambda p: p['id'])
    versione = next(iter(re.findall(r'd-\d{8}-\d{4}', (D/'raw/VERSIONE').read_text())), '?')
    out = {'versione': versione, 'fonti': ['riechtteuer.com, CC BY 4.0 (modificato)', 'Scento Team, scento.com, CC BY 4.0', 'Wikidata, CC0'],
           'famiglie': FAMIGLIE, 'note': note, 'alias': alias, 'profumi': prof}
    tmp = D/'catalogo.tmp'; tmp.write_text(json.dumps(out, ensure_ascii=False, separators=(',',':')), encoding='utf8'); tmp.replace(D/'catalogo.json')
    st['profumi nel catalogo'] = len(prof); st['con anno'] = sum(bool(p['anno']) for p in prof)
    st['con creatore'] = sum(bool(p.get('creatore')) for p in prof); st['con testa, cuore e fondo'] = sum(all(p['note'][:3]) for p in prof); st['schede Wikidata collegate'] = len(usati)
    for k, v in st.items(): print(f'{v:>7}  {k}')
    f = C.Counter(p['famiglia'] for p in prof)
    print('\nFamiglia dominante'); [print(f'{n:>7}  {FAMIGLIE[i]}') for i, n in f.most_common()]
if __name__ == '__main__': main()
