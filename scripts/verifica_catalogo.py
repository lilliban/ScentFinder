"""Controlli sul catalogo. Esce con errore se qualcosa non torna (serve anche al controllo notturno)."""
import json, sys, collections as C
from pathlib import Path
c = json.loads((Path(__file__).resolve().parent.parent/'data/catalogo.json').read_text(encoding='utf8'))
P, N, F = c['profumi'], c['note'], c['famiglie']; ids = {p['id'] for p in P}; err = []
def ok(b, m): print('ok  ' if b else 'ERR ', m); b or err.append(m)
ok(len(P) >= 30000, f'almeno 30.000 profumi ({len(P)})')
ok(len(ids) == len(P), 'id unici')
ok(all(v in ids and k not in ids for k, v in c['alias'].items()), 'ogni alias porta a un profumo esistente')
ok(all(0 <= n < len(N) for p in P for s in p['note'] for n in s), 'ogni nota esiste')
ok(all(len({n for s in p['note'] for n in s}) >= 3 for p in P), 'almeno 3 note diverse')
ok(all(abs(sum(p['profilo'])-1) < .02 for p in P), 'profili normalizzati')
ok(all(p['anno'] is None or 1700 <= p['anno'] <= 2027 for p in P), 'anni plausibili')
u = [n for p in P for s in p['note'] for n in s]; sf = sum(N[n][1] < 0 for n in u)/len(u)
ok(sf < .02, f'usi di note senza famiglia sotto il 2% ({sf:.2%})')
ok(min(C.Counter(p['famiglia'] for p in P).values()) > 500, 'tutte le famiglie popolate')
if '-v' in sys.argv:
    for q in sys.argv[2:]:
        m, n = q.lower().split('|')
        for p in [p for p in P if m in p['marca'].lower() and p['nome'].lower().startswith(n)][:2]:
            print(f"\n{p['marca']} - {p['nome']} {p['conc']} | {F[p['famiglia']]} / {F[p['seconda']] if p['seconda'] is not None else '-'} | {p['anno']} {p.get('creatore','')} negozi={p['negozi']}\n   "+' || '.join(', '.join(N[n][0] for n in s) for s in p['note'] if s))
sys.exit(bool(err))
