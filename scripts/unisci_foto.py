"""Unisce i risultati dei lavori paralleli in data/boccette.json. Uso: python scripts/unisci_foto.py CARTELLA"""
import json, sys
from pathlib import Path
F = Path(__file__).resolve().parent.parent/'data/boccette.json'; v = json.loads(F.read_text(encoding='utf8'))
for f in Path(sys.argv[1]).rglob('boccette.json'):
    for g, x in json.loads(f.read_text(encoding='utf8')).items():
        a = v.get(g)
        if x and len(x) == 6 and (not a or len(a) < 6 or (x[3], x[2]) > (a[3], a[2])): v[g] = x
F.write_text(json.dumps(dict(sorted(v.items())), ensure_ascii=False, indent=0), encoding='utf8')
print(len(v), 'profumi,', sum(bool(x) and len(x) == 6 for x in v.values()), 'guardati')
