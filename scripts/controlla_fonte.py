import csv,gzip,json,sys,collections as C
csv.field_size_limit(10**9)
d=sys.argv[1]
c=C.Counter();fam=C.Counter();kind=C.Counter();gate=C.Counter();nt=C.Counter();keys=C.Counter();yrs=C.Counter();ids=set();names=C.Counter();ex=[]
for r in csv.DictReader(gzip.open(d+'/perfumes.csv.gz','rt',encoding='utf8')):
    c['tot']+=1;ids.add(r['id']);kind[r['product_kind']]+=1;gate[r['note_gate']]+=1
    names[(r['house'].lower(),r['name'].lower(),r['concentration'])]+=1
    n=json.loads(r['notes'] or '{}') or {}
    for k,v in n.items():
        if v: keys[k]+=1
    L=[k for k in('top','heart','middle','base') if n.get(k)]
    tot=sum(len(v) for v in n.values() if isinstance(v,list))
    c['con_note']+=tot>0;c['piramide_3']+=len(L)>=3;c['note>=3']+=tot>=3
    f=json.loads(r['families'] or '[]') or [];c['famiglia']+=bool(f);c['famiglia+note>=3']+=bool(f) and tot>=3
    for x in f:fam[x if isinstance(x,str) else str(x)]+=1
    if f: c['prima:'+str(f[0])]+=1
    c['anno']+=bool(r['year']);c['simili']+=(r['similar_to'] not in('','[]'))
    for v in n.values():
        if isinstance(v,list):
            for x in v:nt[x.get('name_en') if isinstance(x,dict) else str(x)]+=1
    if tot and len(ex)<2: ex.append((r['name'],r['house'],r['notes'][:700],r['families']))
for t in(c,kind,gate,keys,fam):print(dict(t.most_common(40)),'\n')
print('id unici',len(ids),'duplicati nome/marca/conc',sum(v-1 for v in names.values()))
print('note diverse',len(nt),nt.most_common(25));print(*ex,sep='\n')
