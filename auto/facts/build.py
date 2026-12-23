"""Pure conversions from the official files to what the app reads. Any mismatch raises instead of publishing."""
import collections,csv,io,re
from math import isfinite
if __package__:from .places import sido
else:from places import sido

KIND={'1':'아파트','2':'연립','3':'다세대'}
LOT=re.compile(r'(산\s*)?(\d+)(?:-(\d+))?')

def table(data):
    for enc in ('utf-8-sig','cp949'):
        try:text=data.decode(enc);break
        except UnicodeDecodeError:continue
    else:raise ValueError('unknown encoding')
    return list(csv.DictReader(io.StringIO(text,newline='')))

def lot(text,pnu=''):
    """'산 77-3' -> '산77-3', '219-0' -> '219'. With a parcel number both must say the same.

    The published parcel numbers lost everything after the 15th digit, so only the main lot can be compared."""
    m=LOT.fullmatch(text.strip().rstrip('-'))
    if not m or not int(m[2]):return ''
    out=('산' if m[1] else '')+str(int(m[2]))+('-'+str(int(m[3])) if m[3] and int(m[3]) else '')
    if pnu and pnu[10:15]!=('2' if m[1] else '1')+m[2].zfill(4):return ''
    return out

def homes(rows,places):
    """Every apartment, row house and multiplex building group, by current district and town."""
    out=collections.defaultdict(dict);lost=collections.Counter();seen=set();kinds=collections.Counter()
    for r in rows:
        r={k:(v or '').strip() for k,v in r.items()}
        pnu=r['필지고유번호'];w=r['주소'].split()
        if r['단지고유번호'] in seen:raise ValueError('duplicate complex')
        seen.add(r['단지고유번호'])
        # The lot number is the tail of the address; the town and village are the words before it.
        n=2 if len(w)>2 and w[-2]=='산' else 1
        head,tail=w[:-n],' '.join(w[-n:])
        ri=head[-1] if len(head)>3 and head[-1].endswith('리') and head[-2][-1] in '읍면' else ''
        town=head[-2] if ri else head[-1]
        code=places.current(pnu[:10],head[0],' '.join(head[1:-2 if ri else -1]),town,ri)
        if not code:lost['지역 확인 못 함']+=1;continue
        if r['단지종류'] not in KIND:lost['종류 확인 못 함']+=1;continue
        name=r['단지명_공시가격'] or r['단지명_건축물대장'] or r['단지명_도로명주소']
        used=re.fullmatch(r'(\d{4})-(\d\d)-\d\d',r['사용승인일'])
        dong,units=int(r['동수']),int(r['세대수'])
        if units<=0:lost['세대수 없음']+=1;continue
        where=' '.join(filter(None,(town,ri)))
        out[code[:5]].setdefault(code,[where,[]])[1].append(
            [lot(tail,pnu),name,int(r['단지종류']),dong,units,used[1]+used[2] if used else '',r['도로명주소'],r['단지고유번호']])
        kinds[KIND[r['단지종류']]]+=1
    if sum(lost.values())>len(rows)*.01:raise ValueError('too many unplaced complexes '+str(dict(lost)))
    for towns in out.values():
        for t in towns.values():t[1].sort(key=lambda x:(x[2],-x[4],x[1],x[7]))
    return dict(out),dict(kinds),dict(lost)

def schools(rows):
    out=[];levels=collections.Counter();skipped=0
    for r in rows:
        if r.get('OPER_STTUS')!='운영':continue
        lat,lon=float(r.get('LATITUDE') or 0),float(r.get('LONGITUDE') or 0)
        if not (isfinite(lat) and 32<lat<39 and 124<lon<132):skipped+=1;continue
        out.append([r['SCHOOL_NM'].strip(),r['SCHOOL_SE'],r.get('FOND_TYPE') or '',round(lat,5),round(lon,5)]+(['분교'] if r.get('BNHH_SE')=='분교' else []))
        levels[r['SCHOOL_SE']]+=1
    if skipped>len(rows)*.01:raise ValueError('too many schools without a position')
    out.sort(key=lambda x:(x[3],x[4],x[0]))
    return out,dict(levels),skipped

def supply(rows,places):
    out=[];lost=0
    for r in rows:
        ym=r['입주예정월'].strip()
        if not re.fullmatch(r'20\d\d-(0\d|1[0-2])',ym):raise ValueError('month '+ym)
        units=int(r['세대수']);hit=places.address(r['주소'])
        if units<=0:raise ValueError('households')
        if not hit:lost+=1
        out.append([ym,hit[0][:5] if hit else '',r['아파트명'].strip(),units,r['사업유형'].strip(),r['주소'].strip()])
    if lost>len(rows)*.03:raise ValueError(f'too many unplaced supply rows {lost}')
    return sorted(out),lost

def population(rows,places):
    """Residents by today's districts. A district that lost rows on the way is left out, not understated."""
    total=collections.Counter();bad=set();lost=0;every=0
    for r in rows:
        n=int(r['계'].replace(',',''));every+=n
        if n!=int(r['남자'].replace(',',''))+int(r['여자'].replace(',','')):raise ValueError('men and women do not add up')
        code=places.current(r['법정동코드'],r['시도명'],r['시군구명'].strip(),r['읍면동명'].strip(),r['리명'].strip())
        if code:total[code[:5]]+=n
        elif n:
            lost+=n;s=sido(r['시도명']);g=r['시군구명'].strip()
            bad|={c for c,(a,b) in places.names.items() if a==s and (b==g or b.startswith(g+' ') or c in _wards(s,g))}
    if not 45_000_000<every<56_000_000 or lost>every*.01:raise ValueError(f'population {every} lost {lost}')
    return {c:n for c,n in total.items() if c not in bad},every,lost

def _wards(s,g):
    if __package__:from .places import NEW_WARDS
    else:from places import NEW_WARDS
    return NEW_WARDS.get((s,g),())

def unsold(rows,places):
    """Latest month and the one before, by city or ward as reported. Parts must equal the printed total."""
    months=collections.defaultdict(dict)
    for r in rows:
        key=(r['1'].strip(),r['2'].strip());n=int(str(r['3']).replace(',',''))
        if n<0 or key in months[r['0']]:raise ValueError('unsold row')
        months[r['0']][key]=n
    use=sorted(months)[-2:]
    out=[]
    for m in use:
        sums=collections.Counter()
        for (s,g),n in months[m].items():
            if g!='계':sums[s]+=n
        if len(sums)!=16 and len(sums)!=17:raise ValueError('provinces missing')
        if any(months[m].get((s,'계'))!=n for s,n in sums.items()):raise ValueError('unsold total mismatch')
    for (s,g),n in months[use[-1]].items():
        if g=='계':continue
        full=sido(s)
        codes=sorted(c for c,(a,b) in places.names.items() if a==full and (b==g or b.startswith(g+' ') or full=='세종특별자치시'))
        if not codes:raise ValueError('unsold district '+s+' '+g)
        before=months[use[0]].get((s,g)) if len(use)>1 else None
        out.append([codes,s+' '+g,n,before])
    return use[-1],use[0] if len(use)>1 else None,out

def number(v):
    try:return int(float(str(v).strip()))
    except ValueError:return None

def managed(entry,base,detail,places):
    """One complex from the management-information system. Blank stays blank; 0 spaces in both means not entered.

    kaptdaCnt counts one size band twice for many complexes (대곡9단지 2,696 for 1,348 homes), so hoCnt is used."""
    if base['kaptCode']!=entry['kaptCode'] or detail['kaptCode']!=entry['kaptCode']:raise ValueError('complex mismatch')
    code=entry.get('bjdCode') or '';names=[(entry.get(k) or '').strip() for k in ('as1','as2','as3','as4')]
    now=places.current(code,*names)
    addr=(base.get('kaptAddr') or '').strip();name=(entry.get('kaptName') or '').strip()
    tail=addr[:-len(name)].strip() if name and addr.endswith(name) else addr
    last=tail.split()[-1] if tail else '';words=tail.split()
    place=lot(('산 ' if len(words)>1 and words[-2]=='산' else '')+last)
    up,down=number(detail.get('kaptdPcnt')),number(detail.get('kaptdPcntu'))
    ev=[number(detail.get('groundElChargerCnt')),number(detail.get('undergroundElChargerCnt'))]
    used=str(base.get('kaptUsedate') or '')
    row=dict(k=entry['kaptCode'],n=name,b=now or '',l=place,hh=number(base.get('hoCnt')) or None,d=number(base.get('kaptDongCnt')) or None,
        u=used[:6] if re.fullmatch(r'(19|20)\d{6}',used) else None,heat=(base.get('codeHeatNm') or '').strip() or None,
        hall=(base.get('codeHallNm') or '').strip() or None,by=(base.get('kaptBcompany') or '').strip() or None,
        park=(up or 0)+(down or 0) or None,ev=sum(x or 0 for x in ev) or None)
    return {k:v for k,v in row.items() if v is not None}

def floors(rows,homes):
    """{complex: [floors of the tallest building, of the lowest, buildings with a known count]}"""
    size={r[7]:(c,r[3]) for c,towns in homes.items() for _,rs in towns.values() for r in rs}
    got=collections.defaultdict(list);stats=collections.Counter()
    for r in rows:
        key=r['단지고유번호'].strip();n=number(r['지상층수'])
        stats['buildings']+=1
        if key not in size:stats['unknown complex']+=1
        elif not n or n<0:stats['no floors']+=1
        elif n>130:raise ValueError(f'{n} floors')
        else:got[key].append(n)
    out=collections.defaultdict(dict)
    for k,v in got.items():
        code,dongs=size[k]
        if len(v)>dongs:stats['more buildings than listed']+=1;continue
        if len(v)<dongs:stats['some buildings unknown']+=1
        out[code][k]=[max(v),min(v),len(v)]
    return dict(out),dict(stats)
