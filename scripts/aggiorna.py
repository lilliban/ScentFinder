"""Scarica l'ultima versione della fonte, la controlla e rifa' catalogo, novita' e dati del sito.
Se qualcosa non torna rimette tutto com'era. Uso: python scripts/aggiorna.py [--da CARTELLA_GIA_SCARICATA]"""
import csv, datetime, gzip, json, os, shutil, subprocess, sys, tempfile, time, urllib.request, concurrent.futures as F
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from costruisci_catalogo import marca, norm
csv.field_size_limit(10**9)
R = Path(__file__).resolve().parent.parent; D = R/'data'; RAW = D/'raw'; S = R/'scripts'; SITO = R/'sito/public/dati'
API = 'https://api.github.com/repos/vincent-vonberg-cloud/riechtteuer-data/releases/latest'
FILE = ['perfumes.csv.gz', 'facts.csv.gz', 'houses.csv', 'notes.csv', 'releases.csv']
SERVE = {'id', 'name', 'house', 'concentration', 'year', 'notes', 'note_gate', 'source_urls', 'gtins', 'line'}

def prendi(url, dove=None):
    h = {'User-Agent': 'aggiornamento-catalogo'}
    # Il permesso va solo all'API di GitHub, non agli indirizzi dei file.
    if url == API and os.environ.get('GITHUB_TOKEN'): h['Authorization'] = 'Bearer '+os.environ['GITHUB_TOKEN']
    for giro in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60) as r:
                if dove is None: return r.read()
                with open(dove, 'wb') as f: shutil.copyfileobj(r, f)
                return
        except OSError:
            if giro == 3: raise
            time.sleep(5*(giro+1))

def gruppi(f):
    with gzip.open(f, 'rt', encoding='utf8') as h:
        r = csv.DictReader(h); manca = SERVE - set(r.fieldnames or [])
        if manca: raise SystemExit(f'Colonne mancanti: {manca}')
        n, g = 0, set()
        for x in r: n += 1; g.add(marca(x['house'])+'/'+norm(x['name']))
    return n, g

def main():
    RAW.mkdir(parents=True, exist_ok=True); prima = (RAW/'VERSIONE').read_text().strip() if (RAW/'VERSIONE').exists() else ''
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        if '--da' in sys.argv:
            qui = Path(sys.argv[sys.argv.index('--da')+1]); vers = (qui/'VERSIONE').read_text().strip()
            for f in FILE: shutil.copy(qui/f, t/f)
        else:
            rel = json.loads(prendi(API)); vers = rel['tag_name'].removeprefix('open-data-')
            if vers == prima and all((RAW/f).exists() for f in FILE): print('gia\' aggiornato', vers); return
            url = {a['name']: a['browser_download_url'] for a in rel['assets']}
            with F.ThreadPoolExecutor(3) as ex: list(ex.map(lambda f: prendi(url[f], t/f), FILE))
            if 'offers_latest.csv.gz' in url and '--offerte' in sys.argv: prendi(url['offers_latest.csv.gz'], RAW/'offers_latest.csv.gz')   # serve solo a trovare le foto
        n, ora = gruppi(t/'perfumes.csv.gz')
        visti = D/'visti.txt'; noti = set(visti.read_text(encoding='utf8').splitlines()) if visti.exists() else gruppi(RAW/'perfumes.csv.gz')[1] if (RAW/'perfumes.csv.gz').exists() else ora
        if len(ora) < len(noti)*.9: raise SystemExit(f'La nuova versione ha molti meno profumi ({len(ora)} contro {len(noti)}): non la uso')
        fa = D/'arrivi.json'; arrivi = json.loads(fa.read_text(encoding='utf8')) if fa.exists() else {}
        nuovi = ora - noti
        # Tanti insieme non sono uscite: la fonte ha aggiunto un negozio intero.
        if len(nuovi) <= 1500: arrivi.update({k: datetime.date.today().isoformat() for k in nuovi})
        limite = (datetime.date.today() - datetime.timedelta(days=60)).isoformat(); arrivi = {k: v for k, v in sorted(arrivi.items()) if v >= limite}
        tenere = [RAW, SITO, D/'catalogo.json', visti, fa]; copia = t/'prima'; copia.mkdir()
        for i, p in enumerate(tenere):
            if p.is_dir(): shutil.copytree(p, copia/str(i))
            elif p.exists(): shutil.copy(p, copia/str(i))
        try:
            for f in FILE: shutil.copy(t/f, RAW/f)
            (RAW/'VERSIONE').write_text(vers); visti.write_text('\n'.join(sorted(noti | ora))+'\n', encoding='utf8', newline='\n')
            fa.write_text(json.dumps(arrivi, ensure_ascii=False, indent=0), encoding='utf8')
            for s in ('costruisci_catalogo', 'verifica_catalogo', 'prepara_sito'): subprocess.run([sys.executable, '-X', 'utf8', str(S/(s+'.py'))], check=True)
        except BaseException:
            for i, p in enumerate(tenere):
                q = copia/str(i)
                if q.is_dir(): shutil.copytree(q, p, dirs_exist_ok=True)
                elif q.exists(): shutil.copy(q, p)
                elif p.is_file(): p.unlink()
            print('Aggiornamento annullato: ho rimesso la versione', prima); raise
    print('versione', prima, '->', vers, '| schede', n, '| appena arrivati', len(nuovi))
if __name__ == '__main__': main()
