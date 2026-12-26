"""総合政策部の事業別予算概要(PDF 3〜5ページ)から 項→目→事業(千円)を読み、目・項・款の合計と議案の額で照合する。"""
import pdfplumber,re,json,unicodedata,sys
sys.stdout.reconfigure(encoding='utf-8')
p=pdfplumber.open('work/sogo_yosan.pdf'); K=[];v=lambda s:int(s.replace(',','')); tot=None
for i in (2,3,4):
    for l in unicodedata.normalize('NFKC',p.pages[i].extract_text()).split('\n'):
        l=re.sub(r'\s+',' ',l).strip(); t=l.replace(' ','')
        if re.match(r'令和8年度|項目事業|予算額特定|\(単位|-\d+-|2総合政策部事業別',t) or not t: continue
        m=re.fullmatch(r'(.+?) ([\d,]+) ([\d,]+) ([\d,]+)',l)
        if m and m[1].replace(' ','')=='総合政策費計': tot=v(m[2]);continue
        if m:
            a,s,g=map(v,m.groups()[1:]); assert a==s+g,l; n=m[1].replace(' ','')
            if q:=re.match(r'(\d+)(\D.*)',n): assert int(q[1])==len(K)+1,l; K.append(dict(no=int(q[1]),name=q[2],amount=a,tokutei=s,ippan=g,page=i+1,moku=[]))
            else: K[-1]['moku'].append(dict(name=n,amount=a,tokutei=s,ippan=g,page=i+1,jigyo=[]))
        elif m:=re.fullmatch(r'(.+?) ([\d,]+)',l): K[-1]['moku'][-1]['jigyo'].append(dict(name=m[1].replace(' ',''),amount=v(m[2]),page=i+1))
        else: K[-1]['moku'][-1]['jigyo'][-1]['name']+=t; print('折返し',K[-1]['moku'][-1]['jigyo'][-1]['name'])
G=next(x for x in json.load(open('data/hokkaido/yosan.json',encoding='utf-8'))['2026'][0]['exp'] if x['name']=='総合政策費')
assert tot==G['amount']==sum(k['amount'] for k in K); assert [(k['name'],k['amount']) for k in K]==[(q['name'],q['amount']) for q in G['kou']]
for k in K:
    assert sum(m['amount'] for m in k['moku'])==k['amount'],k['name']
    for m in k['moku']: assert sum(j['amount'] for j in m['jigyo'])==m['amount'],(m['name'],m)
json.dump(K,open('data/hokkaido/sogo_2026.json','w',encoding='utf-8',newline='\n'),ensure_ascii=False,indent=0)
print('照合OK 項',len(K),'目',sum(len(k['moku']) for k in K),'事業',sum(len(m['jigyo']) for k in K for m in k['moku']),tot)
