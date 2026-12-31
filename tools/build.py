import json,re,html
M=json.load(open('mons.json',encoding='utf-8'))
END='に弱い|を半減|を無効|を吸収|を反射'
LV={'に弱い':'weak','を半減':'half','を無効':'null','を吸収':'absorb','を反射':'reflect'}
TG={'踊り':'踊り封じ','吹雪':'吹雪ブレス'}
TR={'みかわしアッップ':'みかわしアップ','連続':'れんぞく','息ふうじブレイク':'息封じブレイク','体技ふうじブレイク':'体技封じブレイク','斬撃ふうじブレイク':'斬撃封じブレイク','踊りふうじブレイク':'踊り封じブレイク','メガボディ1～2回行動':'メガボディ1～2回'}
bad=[]
out=[]
for x in M:
    res=[]
    for s,t in x['res']:
        s=re.sub(r'\s+','',s).replace('軽減','半減').replace('半額','半減').replace('によわい','に弱い').replace('眠り。ダウン','眠り・ダウン')
        s=re.sub('('+END+')',r'\1\n',s)
        for p in s.split('\n'):
            if not p: continue
            m=re.fullmatch(r'(.+?)('+END+')',p)
            if not m: bad.append((x['name'],p));continue
            for a in m.group(1).split('・'):
                a=TG.get(a,a)
                if a: res.append([a,LV[m.group(2)],t])
    tr=[[TR.get(s,s),t] for s,t in x['traits'] if s not in('－','なし')]
    fam=x['family'].replace('まじゅう','魔獣')
    out.append(dict(n=x['name'],r=x['rank'],f=fam,tr=tr,rs=res))
print(bad)
# trait descriptions
t=open('ct.html','rb').read().decode('utf-8',errors='replace')
desc={}
for m in re.finditer(r'<td class="ttd-le">(.*?)</td>\s*<td[^>]*>(.*?)</td>',t,flags=re.S):
    n=html.unescape(re.sub(r'<[^>]+>|\s','',m.group(1)));d=html.unescape(re.sub(r'<[^>]+>','',m.group(2))).strip()
    desc[n]=re.sub(r'\s+',' ',d)
print(len(desc))
used={a for o in out for a,_ in o['tr']}
print('no desc:',sorted(used-set(desc)))
tg={a for o in out for a,_,_ in o['rs']};print(sorted(tg))
json.dump(dict(mons=out,desc={k:v for k,v in desc.items() if k in used}),open('data.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
