import re,time,urllib.request,os,json
t=open('ci.html','rb').read().decode('utf-8',errors='replace')
links=re.findall(r'<a href="((?:[a-z]+)-[a-z0-9]+\.html)"[^>]*>(.*?)</a>',t,flags=re.S)
seen={};
for h,n in links:
    n=re.sub(r'<[^>]+>','',n).strip()
    seen.setdefault(h,n)
print(len(seen))
json.dump(seen,open('links.json','w',encoding='utf-8'),ensure_ascii=False)
for h in seen:
    p='pages/'+h
    if os.path.exists(p): continue
    try:
        r=urllib.request.urlopen(urllib.request.Request('http://capch.net/dqmj2/book/'+h,headers={'User-Agent':'Mozilla/5.0 (personal hobby tool data fetch)'}),timeout=30)
        open(p,'wb').write(r.read())
    except Exception as e: print('ERR',h,e)
    time.sleep(0.25)
print('done',len(os.listdir('pages')))
