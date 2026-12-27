"""Classici da avere: presenti nel catalogo, solo nella fonte (senza note), o assenti."""
import csv, gzip, json
from costruisci_catalogo import D, norm, marca
csv.field_size_limit(10**9)
L = '''Guerlain|Shalimar;Mugler|Angel;Mugler|Alien;Calvin Klein|CK One;Lancôme|La Vie Est Belle;Yves Saint Laurent|Black Opium;Yves Saint Laurent|Libre;Yves Saint Laurent|Opium
Chanel|Coco Mademoiselle;Chanel|N°5;Chanel|Chance;Dior|J'adore;Dior|Miss Dior;Dior|Sauvage;Dior|Fahrenheit;Dior|Hypnotic Poison;Armani|Acqua di Giò;Armani|Sì;Hermès|Terre d'Hermès
Dolce & Gabbana|Light Blue;Dolce & Gabbana|The One;Paco Rabanne|1 Million;Paco Rabanne|Invictus;Jean Paul Gaultier|Le Male;Versace|Eros;Bvlgari|Omnia;Prada|Candy;Narciso Rodriguez|For Her
Viktor & Rolf|Flowerbomb;Carolina Herrera|Good Girl;Givenchy|L'Interdit;Creed|Aventus;Tom Ford|Black Orchid;Tom Ford|Tobacco Vanille;Le Labo|Santal 33;Diptyque|Philosykos;Byredo|Gypsy Water;Davidoff|Cool Water
Kenzo|Flower by Kenzo;Issey Miyake|L'Eau d'Issey;Maison Francis Kurkdjian|Baccarat Rouge 540;Acqua di Parma|Colonia;Xerjoff|Naxos;Tiziana Terenzi|Kirke;Cacharel|Anaïs Anaïs;Clinique|Aromatics Elixir'''
c = {p['gruppo'] for p in json.loads((D/'catalogo.json').read_text(encoding='utf8'))['profumi']}
f = {}
for r in csv.DictReader(gzip.open(D/'raw/perfumes.csv.gz', 'rt', encoding='utf8')):
    f.setdefault(marca(r['house'])+'/'+norm(r['name']), []).append(r['id'])
E = {'catalogo': [], 'solo nella fonte, senza note': [], 'assenti con questo nome': []}
for x in L.replace('\n', ';').split(';'):
    m, n = x.split('|'); k = marca(m)+'/'+norm(n)
    E['catalogo' if k in c else 'solo nella fonte, senza note' if k in f else 'assenti con questo nome'].append(x)
for k, v in E.items(): print(f'{len(v)} {k}: '+('' if k == 'catalogo' else '; '.join(v)))
