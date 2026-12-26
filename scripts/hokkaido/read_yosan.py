"""予算の要領(work/r6〜r8_yoryo.pdf。git には入れない)から 18会計の款・項(千円)を読み、合計と千円単位で照合する。合わなければ止まる。
照合: 款と項の合計、第1条の総額(一般・特別会計)、資本的収支の「不足する額」(企業会計)
使い方: python scripts/hokkaido/read_yosan.py(pdfplumber が要る) → data/hokkaido/yosan.json
"""
import re,json,unicodedata,sys,pdfplumber
sys.stdout.reconfigure(encoding='utf-8')
N=lambda s:re.sub(r'^[lI](?= )','1',unicodedata.normalize('NFKC',s))
num=lambda s:int(re.sub(r'[ ,]','',s))
def text(y):
    p=pdfplumber.open(f'work/r{y}_yoryo.pdf'); return ''.join(f'=== {i+1}\n{g.extract_text() or ""}\n' for i,g in enumerate(p.pages))
def tree(rows,total,where):
    out=[];k=0
    while k<len(rows):
        no,name,a,pg=rows[k]; assert no==len(out)+1,(where,'款番号',rows[k],len(out)); k+=1; s=0;c=[]
        while s<a or (a==0 and k<len(rows) and rows[k][0]==1 and rows[k][2]==0 and not c):
            assert k<len(rows) and rows[k][0]==len(c)+1,(where,name,a,s,rows[k:k+2]); c.append(dict(no=rows[k][0],name=rows[k][1],amount=rows[k][2],page=rows[k][3])); s+=rows[k][2];k+=1
        # 0円の項が最後に続く場合
        while k<len(rows) and rows[k][2]==0 and rows[k][0]==len(c)+1 and c and not(rows[k][0]==len(out)+2 and k+1<len(rows) and rows[k+1][0]==1): c.append(dict(no=rows[k][0],name=rows[k][1],amount=0,page=rows[k][3]));k+=1
        assert s==a,(where,name,s,a); out.append(dict(no=no,name=name,amount=a,page=pg,kou=c))
    if total is not None: assert sum(x['amount'] for x in out)==total,(where,sum(x['amount'] for x in out),total)
    return out
def year(y):
    pre='';A=[];cur=None;mode=None;pg=0;chk=0
    def close():
        nonlocal cur
        if cur: A.append(cur)
    X=text(y)
    for raw in X.split('\n'):
        l=re.sub(r'\s+',' ',N(raw)).strip(); t=l.replace(' ','')
        if m:=re.fullmatch(r'=== (\d+)',l): pg=int(m[1]);continue
        if m:=re.fullmatch(r'議案第(\d+)号',t): close();cur=dict(gian=int(m[1]),name=None,rev=[],exp=[],tr=None,te=None,p=pg);mode=None;continue
        if not cur: continue
        if cur['name'] is None and (m:=re.fullmatch(r'令和\d+年度北海道(.+会計)予算',t)): cur['name']='道'+m[1] if m[1].startswith('営住宅') else m[1];continue
        if cur['gian']<=13:
            if t=='歳入':mode='rev';continue
            if t=='歳出':mode='exp';continue
            if m:=re.fullmatch(r'歳入合計([\d,]+)',t): cur['tr']=num(m[1]);mode=None;continue
            if m:=re.fullmatch(r'歳出合計([\d,]+)',t): cur['te']=num(m[1]);mode=None;continue
            if mode and (m:=re.match(r'^(\d ?\d?) (\D.*?) ((?:\d[\d ,]*)?\d)$',l)):
                cur[mode].append((num(m[1]),m[2].replace(' ',''),num(m[3]),pg))
                pre=''
            elif mode and (m:=re.fullmatch(r'(\d ?\d?) (\d[\d ,]*)',l)) and pre: # 名前が上下2行に折り返された行
                cur[mode].append((num(m[1]),pre,num(m[2]),pg)); pre='>'
            elif mode and pre=='>' and re.fullmatch(r'\D+',t):
                r=cur[mode][-1]; cur[mode][-1]=(r[0],r[1]+t,*r[2:]); cur.setdefault('fold',[]).append((r[3],r[1]+t)); pre=''
            elif mode and t and not re.fullmatch(r'款項金額|\(単位千円\)|\d+|第\d表|歳入歳出予算',t): cur.setdefault('skip',[]).append((pg,l)); pre=t if re.fullmatch(r'\D+',t) else ''
        else:
            l2=re.sub(r'第[l1I]([款項])',r'第1\1',t)
            if t in('収入','収収入入'):mode='rev';continue
            if t in('支出','支支出出'):mode='exp';continue
            if re.match(r'\(.*\)$',t) and '千円' not in t and mode and not re.search('収益的|資本的',t): mode=None
            if mode and (m:=re.fullmatch(r'第([\dl]+)([款項])(\D+?)([\d,]+)千円',l2)):
                cur[mode].append((m[2],int(m[1]),m[3],num(m[4]),pg))
    close(); assert len(A)==18,len(A)
    T=re.sub(r'[\s]','',N(X)); T=re.sub(r'\d*===\d+','',T)
    parts=re.split(r'議案第(\d+)号',T); body={int(parts[i]):parts[i+1] for i in range(1,len(parts),2)}
    for a in A:
        w=(y,a['name'])
        if a['gian']<=13:
            assert a['tr']==a['te']==num(re.search(r'総額は、歳入歳出それぞれ([\d,]+)千円',body[a['gian']])[1]),(w,a['tr'],a['te']); a['rev']=tree(a['rev'],a['tr'],w+('歳入',));a['exp']=tree(a['exp'],a['te'],w+('歳出',))
        else:
            for k in('rev','exp'):
                o=[]
                for q,n,name,v,p in a[k]:
                    if q=='款': o.append(dict(no=n,name=name,amount=v,page=p,kou=[]))
                    else: o[-1]['kou'].append(dict(no=n,name=name,amount=v,page=p))
                for x in o:
                    assert sum(z['amount'] for z in x['kou'])==x['amount'],(w,k,x)
                    assert [z['no'] for z in x['kou']]==list(range(1,len(x['kou'])+1)),(w,k,x)
                assert len(o)==2,(w,k,len(o)); a[k]=o
            sh=re.search(r'資本的支出額に対し不足する額([\d,]+)千円',body[a['gian']]); assert sh and num(sh[1])==a['exp'][1]['amount']-a['rev'][1]['amount'],(w,'不足額',sh and sh[1])
            a['tr']=sum(x['amount'] for x in a['rev']);a['te']=sum(x['amount'] for x in a['exp'])
    return A
bad=0;D={}
for y in (6,7,8):
    try: D[2018+y]=year(y)
    except AssertionError as e: bad=1;print('照合NG',y,e)
for y,A in D.items():
    print(y,'全会計 歳入',sum(a['tr'] for a in A),'歳出',sum(a['te'] for a in A))
    for a in A: print('  ',a['gian'],a['name'],a['tr'],a['te'],'款',len(a['rev']),len(a['exp']),'項',sum(len(x['kou']) for x in a['rev']),sum(len(x['kou']) for x in a['exp']),'読み飛ばし',[z for z in a.get('skip',[]) if not any(z[1].replace(' ','') in f[1] for f in a.get('fold',[]))],'折返し',[f[1] for f in a.get('fold',[])])
if not bad: json.dump(D,open('data/hokkaido/yosan.json','w',encoding='utf-8',newline='\n'),ensure_ascii=False,indent=0)
