"""One national list of railway stations. The per-line files come first; the older national table fills the lines
they lack, but only where the position agrees with the station's own address, because some of its rows are swapped.
The 경의중앙선 file (15041487) is not used: since June 2026 it holds the stations of 부산 1호선."""
import re
from collections import defaultdict
if __package__:from . import spots
else:import spots

LINES={'15041300':'수도권 1호선','15041301':'수도권 2호선','15041302':'수도권 3호선','15041303':'수도권 4호선','15041304':'수도권 5호선','15041305':'수도권 6호선',
 '15041306':'수도권 7호선','15041334':'수도권 8호선','15041335':'수도권 9호선','15041324':'우이신설선','15041325':'의정부경전철','15041326':'용인에버라인',
 '15041329':'동해선','15041331':'공항철도','15041333':'수인분당선','15041337':'신분당선','15041338':'인천 1호선','15041339':'인천 2호선',
 '15041483':'경춘선','15041486':'경강선','15041165':'부산 1호선','15041166':'부산 2호선','15041167':'부산 3호선','15041168':'부산 4호선'}
OTHER={'대구 도시철도 1호선':'대구 1호선','대구 도시철도 2호선':'대구 2호선','대구 도시철도 3호선':'대구 3호선','대전도시철도 1호선':'대전 1호선','광주도시철도 1호선':'광주 1호선','부산-김해경전철':'부산김해경전철','경의중앙선':'경의중앙선'}

def name(text):
    """'잠실(송파구청)' -> '잠실', '용 지' -> '용지', '다대포해수욕장역' -> '다대포해수욕장'"""
    t=re.sub(r'\s|\(.*?\)','',text or '').replace('·','.')
    return '서울' if t=='서울역' else re.sub(r'(?<=..)역$','',t)

def distance(address,at,places,streets):
    """Metres between a position and its road address, or None when the address cannot be placed."""
    r=spots.road(re.sub(r'\s*\(.*','',address or ''));found=[]
    for g in places.districts(address):
        street=r and streets.get((g,r[0]));p=spots.beside(street,r[1],r[2]) if street else None
        if p:found.append(spots.metres(at,p[0]))
    return min(found,default=None)

def checked(lines,table,places,streets):
    """Line files with their own mistakes taken out: copied files, and stations given a neighbour's position."""
    seen={};out={};known=defaultdict(list)
    for r in table:
        try:p=float(r['LATITUDE']),float(r['LONGITUDE'])
        except ValueError:continue
        known[name(r['STATN_NM'])].append((p,r['RDNMADR']))
    for line,rows in lines.items():
        rows=[(name(n),(a,b)) for n,a,b in rows];key=frozenset(rows)
        if key in seen:raise ValueError(f'{line} and {seen[key]} hold the same stations')
        seen[key]=line;fixed=[]
        for n,p in rows:
            for q,address in known[n]:
                if 400<spots.metres(p,q)<50000 and (distance(address,q,places,streets) or 9e9)<300:p=q
            fixed.append((n,p))
        twice={n for n,p in fixed for m,q in fixed if n!=m and spots.metres(p,q)<100 and not any(spots.metres(p,k)<300 for k,_ in known[n])}
        out[line]=[(n,p) for n,p in fixed if n not in twice]
    return out

def merge(lines,table,places,lots,streets):
    """lines: {line: [(name, lat, lon)]}, table: rows of the national list -> ([[name, [lines], lat, lon]], left out)"""
    grid=defaultdict(set)
    for code,(a,b) in lots.items():grid[round(a,2),round(b,2)].add(code[:5])
    def lots_near(p):
        a,b=round(p[0],2),round(p[1],2)
        return set().union(*(grid.get((round(a+i/100,2),round(b+j/100,2)),set()) for i in(-1,0,1) for j in(-1,0,1)))
    out=[];left=[]
    def add(n,line,p):
        if not (33<p[0]<39 and 125<p[1]<130):left.append(n);return
        for s in out:
            if s[0]==n and spots.metres(s[2:],p)<=800:
                if line not in s[1]:s[1].append(line)
                return
        out.append([n,[line],round(p[0],5),round(p[1],5)])
    for line,rows in checked(lines,table,places,streets).items():
        for n,p in rows:add(n,line,p)
    for r in table:
        line=OTHER.get(r['ROUTE_NM'].strip())
        if not line:continue
        n=name(r['STATN_NM'])
        try:p=float(r['LATITUDE']),float(r['LONGITUDE'])
        except ValueError:left.append(n);continue
        if any(s[0]==n and line in s[1] for s in out):continue
        d=distance(r['RDNMADR'],p,places,streets)
        # Without a usable road number the district must at least match.
        if d<=500 if d is not None else lots_near(p)&set(places.districts(r['RDNMADR'])):add(n,line,p)
        else:left.append(n)
    return sorted(out),left
