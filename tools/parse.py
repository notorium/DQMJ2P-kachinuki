import re,json,os,html
from collections import Counter
def txt(s): return html.unescape(re.sub(r'<[^>]+>','',s)).replace('\xa0',' ').strip()
mons=[];skipped=[]
for f in sorted(os.listdir('pages')):
    t=open('pages/'+f,'rb').read().decode('utf-8',errors='replace')
    m=re.search(r'<title>「(.*?)」の配合表',t)
    tb=re.search(r'<div id="rank">(.*?)</div>',t,flags=re.S)
    if not m or not tb: skipped.append(f);continue
    tabs=re.findall(r'<table.*?</table>',tb.group(1),flags=re.S)
    if len(tabs)<2: skipped.append(f);continue
    r1=[txt(c) for c in re.findall(r'<td[^>]*>(.*?)</td>',tabs[0],flags=re.S)]
    cells=re.findall(r'<td[^>]*>(.*?)</td>',tabs[1],flags=re.S)
    def lines(c):
        out=[]
        for part in re.split(r'<br\s*/?>',c):
            tier=0
            if 'c-purple2' in part: tier=1
            if 'c-red2' in part: tier=2
            s=txt(part)
            if s: out.append((s,tier))
        return out
    mons.append(dict(file=f,name=m.group(1),rank=r1[0],family=r1[2],size=r1[3],traits=lines(cells[0]),res=lines(cells[1]),loc=txt(cells[2])[:80]))
print(len(mons),'skipped',skipped)
c=Counter()
for x in mons:
    for s,t in x['res']:
        c[re.sub(r'^.*?(に弱い|を半減|を無効|を吸収|を反射|で回復|を激減|を.*|に.*)$',r'\1',s) if True else s]+=1
print(c.most_common(30))
json.dump(mons,open('mons.json','w',encoding='utf-8'),ensure_ascii=False)
for x in mons[:3]+mons[200:202]: print(x)
