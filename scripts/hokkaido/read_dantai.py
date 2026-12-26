"""関与団体点検調書(work/dantai/001〜078.pdf と、住所の一覧 list.tsv。git には入れない)から、道の支払い(決算、千円)を読む。
照合: 補助金+交付金+負担金+委託料=補助金等合計、+貸付金=総計、2024年度の合計=1ページ目の「補助金等(R6決算)」の額。合わなければ止まる。
担当者・責任者・代表者・出資者の名前は取り込まない。
使い方: python scripts/hokkaido/read_dantai.py(pdfplumber が要る) → data/hokkaido/dantai.json
"""
import glob,json,re,sys,unicodedata
from concurrent.futures import ProcessPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
N=lambda s:unicodedata.normalize('NFKC',s)
num=lambda s:int(s.replace(',',''))
ROWS=['補助金','交付金','負担金','委託料','補助金等合計','貸付金','総計']; KEYS=['hojo','kofu','futan','itaku','kei','kashi','sokei']
def one(p):
    import pdfplumber
    d=pdfplumber.open(p); t=[N(g.extract_text() or '') for g in d.pages[:3]]; h=t[0]
    pg=next(i for i,x in enumerate(t) if '財政的' in x and '補助金等合計' in x.replace(' ',''))
    # 財政的関与の表は「法人の当期支出総額」の後
    L=[re.sub(r'\s+','',re.sub(r'(?<=[\d,])\s+(?=[\d△▲-])','|',l)) for l in t[pg][t[pg].index('法人の当期支出総額'):].split('\n')]
    v={}
    for name,k in zip(ROWS,KEYS):
        m=[re.fullmatch(r'(?:関与の|道の|財政的|状況|決算額)*'+name+r'((?:[\d,]+\|){2}[\d,]+)',l) for l in L]; m=[x for x in m if x]
        assert len(m)==1,(p,name,L[:24]); v[k]=[num(x) for x in m[0][1].split('|')]
    err=[]
    for i in range(3):
        if v['hojo'][i]+v['kofu'][i]+v['futan'][i]+v['itaku'][i]!=v['kei'][i]: err.append(('内訳',2022+i,[v[k][i] for k in KEYS]))
        if v['kei'][i]+v['kashi'][i]!=v['sokei'][i]: err.append(('総計',2022+i,[v[k][i] for k in KEYS]))
    a=re.search(r'\(金額\)\s*([\d,]+)\s*\(金額\)\s*([\d,]+)',h); r=re.search(r'\(比率\)\s*([\d.]+)%',h)
    if not a or num(a[2])!=v['kei'][2]: err.append(('1ページ目',a and a[0],v['kei'][2]))
    b=re.search(r'調書作成\s*(総務部|総合政策部|環境生活部|保健福祉部|経済部|農政部|水産林務部|建設部|教育庁|警察本部)\s*(.+)',h); assert b,(p,h[:200])
    return p[-7:-4],dict(no=int(re.search(r'団体番号\s*(\d+)',h)[1]),name=re.search(r'団体名\s*(.+?)\s*責任者',h)[1],form=re.search(r'種別\s*(\S+)',h)[1],bu=b[1],ka=b[2].strip(),
        share=float(r[1]) if r else None,capital=num(a[1]) if a else None,page=pg+1,**{k:v[k] for k in KEYS}),err
if __name__=='__main__':
    url={f'{i+1:03d}':l.split('\t') for i,l in enumerate(open('work/dantai/list.tsv',encoding='utf-8').read().strip().split('\n'))}
    with ProcessPoolExecutor(6) as ex: R=list(ex.map(one,sorted(glob.glob('work/dantai/*.pdf'))))
    out=[]; bad=0
    for i,o,e in R:
        o['url']=url[i][0].strip(); n=N(url[i][1]).replace(' ','')
        if o['name'].replace(' ','')!=n: print('名前が一覧と違う',o['name'],'/',n)
        if e: bad+=1; print('照合NG',i,o['name'],e)
        out.append(o)
    print('団体',len(out),'番号の重複',len(out)-len({o['no'] for o in out}),'照合NG',bad)
    for i in range(3): print(2022+i,'支払いのある団体',sum(o['kei'][i]>0 for o in out),'合計(千円)',sum(o['kei'][i] for o in out),'貸付',sum(o['kashi'][i] for o in out))
    from collections import Counter; print(Counter(o['bu'] for o in out),Counter(o['form'] for o in out)); print('出資・出えんあり',sum((o['share'] or 0)>0 for o in out),'比率なし',[o['name'] for o in out if o['share'] is None])
    if bad: sys.exit(1)
    json.dump(sorted(out,key=lambda o:o['no']),open('data/hokkaido/dantai.json','w',encoding='utf-8',newline='\n'),ensure_ascii=False,indent=0)
