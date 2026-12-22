# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import json
from pathlib import Path
folder = Path(__file__).parent
a,b=[list(map(json.loads,open(folder / ('noise'+s+'.jsonl')))) for s in ('','-second')]
assert len(a)==len(b)==160
assert len({(x["archive"],x["nr"],x["mc"],x["seed"]) for x in a})==160
for x,y in zip(a,b):
 assert all(x[k]==y[k] for k in ('archive','nr','mc','seed'))
 assert x['moves'][:2]==y['moves'][:2] and x['root']==y['root'] and x['nr']==y['nr']
 x['pre']=y['pre']
 x['moves'].append(y['moves'][2])
for phase in [0,1,2,3,4,None]:
 rows=[x for x in a if phase==None or x['mc']//40==phase]
 if not rows:continue
 nodes=[k for x in rows for k in x['stats']]
 print(phase,len(rows),'root pre set top >=5pp max',sum(x.get('pre',0) for x in rows),sum(x['root'][0] for x in rows),sum(x['root'][1] for x in rows),sum(x['root'][2]>=.05 for x in rows),max(x['root'][2] for x in rows))
 print('nodes flat set top >=5pp overlap',len(nodes),*[sum(k[i] for k in nodes) for i in range(3)],sum(k[3]>=.05 for k in nodes),sum(k[4]<8 for k in nodes))
 print('changed',*[sum(x['moves'][0]!=x['moves'][j] for x in rows if len(x['moves'])>j) for j in [1,2,3]])
print('positions',*[len(set((x['archive'],x['nr'],x['mc']) for x in a if len(x['moves'])>j and x['moves'][0]!=x['moves'][j])) for j in [1,2,3]])
