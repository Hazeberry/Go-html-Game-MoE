# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Alle Fassungen von index.html auf main seit c429df2d: Hat sich je eine Feldgrenze geändert?
# Aufruf im Checkout: python3 -I grenzen-verlauf.py. Die Tabelle CAND/R/D zählt mit ihren vier Vorlagen (17 Felder).
import re,subprocess,sys
g=lambda *a: subprocess.run(['git',*a],capture_output=True,text=True).stdout
def grenzen(t):
    o={}
    for m in re.finditer(r"\{[^{}]*?key:\s*'(\w+)'[^{}]*?\}",t):
        s=m.group(0); a=re.search(r"\bmin:\s*(-?[\d.]+)",s); b=re.search(r"\bmax:\s*(-?[\d.]+)",s)
        if a or b: o[m.group(1)]=(a and float(a.group(1)),b and float(b.group(1)))
    for m in re.finditer(r'id="pd-([^"]+)" min="([^"]*)" max="([^"]*)"',t): o[m.group(1)]=(float(m.group(2)),float(m.group(3)))
    return o
blobs={}
for c in g('log','--format=%H','c429df2d^..HEAD','--','index.html').split():
    b=g('rev-parse',c+':index.html').strip(); blobs.setdefault(b,c)
werte={}
for b,c in blobs.items():
    for k,v in grenzen(g('cat-file','blob',b)).items(): werte.setdefault(k,{}).setdefault(v,[]).append(c[:8])
heute=grenzen(open('index.html').read())
print(len(blobs),'Fassungen,',len(heute),'Felddefinitionen heute'); print('mehr als eine Grenze:',{k:{str(x):len(y) for x,y in v.items()} for k,v in werte.items() if len(v)>1}); print('früher da, heute weg:',[k for k in werte if k not in heute])
