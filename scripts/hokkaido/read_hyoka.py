"""令和8年度 基本評価調書(work/hyoka/001〜128.pdf と、住所の一覧 list.tsv。git には入れない)から、施策と事務事業を読む。
照合: 事務事業の数、事業費・一般財源・繰越・人員の計、R8の予算額。分かっている食い違いは KNOWN に書き、それ以外が合わなければ止まる。
道のページには、同じ調書が2回載っているものが7つある。中身がすべて同じことを確かめて1つにする(PDF 128個 → 施策121)。
事務事業は施策をまたいで重ねて載る。部局・整理番号・名前・事業費が同じものを1つにまとめ、名前か事業費が違えば別に残す。
使い方: python scripts/hokkaido/read_hyoka.py(pdfplumber が要る) → data/hokkaido/hyoka.json(金額は千円)
"""
import glob,json,os,re,sys,unicodedata
from collections import defaultdict,Counter
from concurrent.futures import ProcessPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
# 調書そのものの食い違い(原本を見て確かめた): 施策0313はR8の予算額と事業費の計が違う。人員の計は、小数1桁に丸めた行を足すとずれる
KNOWN={('0313','R8'),('1101','人員'),('0418','人員')}
N=lambda s:unicodedata.normalize('NFKC',s or '').strip()
J=lambda s:N(s).replace('\n','')
def num(s):
    s=N(s).replace(',','').replace('▲','-').replace('△','-')
    return None if s in('','-','－') else float(s) if '.' in s else int(s)
BULLET=re.compile(r'^(?:[・○●◯◆◇■□※＜<【〔*＊→⇒ー-]|[①-⑳]|[(（][0-9０-９ア-オa-z]{1,2}[)）]|\d+[.)）、]|[ア-オ][ 　.)])')
def para(s):
    """PDF の行の折り返しをつなぎ、箇条書きや見出しの前だけ改行を残す"""
    out=[]
    for l in (s or '').replace('\r','').split('\n'):
        l=l.strip()
        if not l: continue
        if out and not BULLET.match(l) and not re.match(r'^[【＜〔].*[】＞〕]$',out[-1]): out[-1]+=l
        else: out.append(l)
    return '\n'.join(out)
def dump(p):
    import pdfplumber
    return p[-7:-4],[((g.extract_text() or '')[:80],g.extract_tables()) for g in pdfplumber.open(p).pages]
def policy(pages):
    a=pages[0][1]; r=[[J(c) for c in x] for x in a[0]]; blocks={J(x[0]):x[1] for t in a[1:] for x in t}
    assert list(blocks)==['施策目標','現状と課題','今年度の取組','実績と成果'],list(blocks)
    code=[z for z in r[1] if re.fullmatch(r'\d{4}',z)]; assert len(code)==1
    y=[num(re.sub(r'千円','',z)) for z in r[6] if re.search(r'\d千円',z)]; assert len(y)==3
    ind=[]; T=pages[1][1][1]; assert len(T)==35
    for j in range(0,35,7):
        b=[[J(c) for c in x] for x in T[j:j+7]]
        if not b[2][0]: assert not any(b[2][4:7]+b[3][4:7]); continue
        ind.append(dict(name=b[2][0],direction=b[0][2].replace('増減:',''),unit=b[1][2].replace('単位:',''),years=b[1][4:7],target=b[2][4:7],actual=b[3][4:7],
            goalYear=b[1][7],goal=b[2][7],rate=b[2][8],grade=b[2][9],reason=para(T[j+4][1]),analysis=para(T[j+5][1])))
    plan=next(t for t in pages[3][1] if any('今後の' in J(x[0]) for x in t))
    plans=[para(x[2]) for x in plan if len(x)==3 and J(x[1]) in('1','2','3') and J(x[2])]
    rate=[z for z in r[5] if z][-1]; assert rate in('順調','概ね順調','やや遅れている','遅れている')
    return dict(code=code[0],name=r[1][1],bureau=N(a[0][0][5]).replace('\n','、'),divisions=next(z for z in r[0][r[0].index('所管課')+1:] if z),yosan=y,rating=rate,goal=para(blocks['施策目標']),issues=para(blocks['現状と課題']),
        actions=para(blocks['今年度の取組']),results=para(blocks['実績と成果']),indicators=ind,plans=plans),int([z for z in r[3] if z][-1])
def main():
    url=[l.split('\t')[0] for l in open('work/hyoka/list.tsv',encoding='utf-8').read().strip().split('\n')]
    cache='work/hyoka_dump.json'
    if os.path.exists(cache): D=json.load(open(cache,encoding='utf-8'))
    else:
        with ProcessPoolExecutor(8) as ex: D=dict(ex.map(dump,sorted(glob.glob('work/hyoka/*.pdf'))))
        json.dump(D,open(cache,'w',encoding='utf-8'),ensure_ascii=False)
    assert len(D)==len(url)==128 # PDF の数
    P=[];G=defaultdict(list);bad=[];nrow=0;done={}
    for k in sorted(D):
        body=[t for _,t in D[k]]; s,cnt=policy(D[k])
        if s['code'] in done: assert done[s['code']]==body,('同じ番号で中身が違う',s['code']); continue
        done[s['code']]=body; s['url']=url[int(k)-1]; P.append(s); rows=[];tot=None
        for i,(h,t) in enumerate(D[k]):
            if '事務事業評価調書' not in h: continue
            for x in t[1]:
                if J(x[0]).startswith('整理') or J(x[8]).startswith('うち'): continue
                if J(x[0])=='計': tot=x; continue
                if not any(J(c) for c in x[:6]): continue # 空の行
                rows.append((i+1,x))
        nrow+=len(rows); assert tot,k
        for c,name,eps in((6,'繰越',0),(7,'事業費',0),(8,'一般財源',0),(9,'人員',.05),(10,'人員',.05),(11,'人員',.05)):
            d=sum(num(x[c]) or 0 for _,x in rows)-(num(tot[c]) or 0)
            if abs(d)>eps and (s['code'],name) not in KNOWN: bad.append((s['code'],name,d))
        if len(rows)!=cnt: bad.append((s['code'],'件数',cnt,len(rows)))
        if s['yosan'][2]!=num(tot[7]) and (s['code'],'R8') not in KNOWN: bad.append((s['code'],'R8',s['yosan'][2],num(tot[7])))
        for pg,x in rows:
            g=lambda i:J(x[i]) if i<len(x) else ''
            # 担当の部局が2つ並ぶ施策(0409)は、課の名前で事業の部局を決める
            bs=s['bureau'].split('、'); b=bs[0] if len(bs)==1 else next((z for z in bs if g(5)==z),bs[0])
            G[(b,g(0),re.sub(r'\s','',g(3)),num(x[7]) or 0)].append((s['code'],pg,x,g))
    if bad: print('照合NG',bad); sys.exit(1)
    items=[];same=Counter((b,n) for b,n,_,_ in G)
    for (bureau,no,_,_),v in G.items():
        _,_,x,g=v[0]; pick=lambda i:next((num(r[2][i]) for r in v if num(r[2][i]) is not None),None); notes=[]
        for i,l in((8,'一般財源'),(9,'本庁の人員'),(10,'出先機関の人員'),(12,'フルコスト')):
            t=sorted({num(r[2][i]) or 0 for r in v})
            if len(t)>1: notes.append(f'{l}の数字が、施策の調書によって違います（{"、".join(f"{z:,}" for z in t)}{"人" if "人員" in l else "千円"}）。ここには施策{v[0][0]}の調書の数字を載せています。')
        if notes: vals={i:num(x[i]) for i in(8,9,10,11,12)}
        else: vals={i:pick(i) for i in(8,9,10,11,12)}
        if same[(bureau,no)]>1: notes.append('同じ整理番号で、名前か事業費が違うものが、別の施策の調書に載っています。')
        items.append(dict(bureau=bureau,no=no,name=J(x[3]),summary=para(x[4]),division=g(5),category=g(2),carry=pick(6),cost=pick(7),general=vals[8],hq=vals[9],branch=vals[10],staff=vals[11],full=vals[12],
            policies=[dict(code=c,page=p,direction=gg(14).replace('改善(取組分析)','改善（取組分析）').replace('改善(指標分析)','改善（指標分析）')) for c,p,_,gg in v],notes=notes))
    order=[]; [order.append(b) for p in sorted(P,key=lambda p:p['code']) for b in p['bureau'].split('、') if b not in order]
    items.sort(key=lambda e:(order.index(e['bureau']),e['no'].zfill(4),e['name'],e['cost'] or 0)); P.sort(key=lambda p:p['code'])
    print('照合OK 施策',len(P),'事務事業の行',nrow,'まとめた数',len(items),'重なりあり',sum(len(e['policies'])>1 for e in items),'同じ番号で別',sum(v>1 for v in same.values()),'注あり',sum(bool(e['notes']) for e in items))
    print('事業費の記載なし',sum(e['cost'] is None for e in items),'0円',sum(e['cost']==0 for e in items),Counter(p['rating'] for p in P),'指標',sum(len(p['indicators']) for p in P))
    r=[(e['full']-(e['cost'] or 0))/e['staff'] for e in items if e['staff'] and e['staff']>=5]; r.sort(); print('フルコスト-事業費 ÷ 人員(千円/人)',r[len(r)//50],r[len(r)//2],r[-len(r)//50])
    json.dump(dict(policies=P,items=items),open('data/hokkaido/hyoka.json','w',encoding='utf-8',newline='\n'),ensure_ascii=False,indent=0)
if __name__=='__main__': main()
