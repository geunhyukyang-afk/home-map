"""시군구마다 단지별로 가장 낮은 최근 신고가를 모은다. 예산으로 되는 지역이 몇 곳인지 셀 때만 받는다."""
import json, os, re, collections

def lowest(a):
    """한 단지에서 전용면적마다 마지막 계약일의 가장 높은 값을 구하고, 그중 가장 낮은 값을 쓴다."""
    out = []
    for trades in [a.get('tr')] + [z[4] for z in a.get('sz') or [] if len(z) > 4]:
        rows = [t for t in trades or [] if re.fullmatch(r'\d\d\.\d\d\.\d\d', str(t[0])) and isinstance(t[2], (int, float)) and t[2] > 0]
        if rows:
            day = max(t[0] for t in rows)
            out.append(max(t[2] for t in rows if t[0] == day))
    return min(out) if out else None

def save(folder='app/nat'):
    regions = json.load(open(f'{folder}/index.json'))['d']
    result = {'apt': {}, 'villa': {}}
    for name, r in regions.items():
        for kind, names in (('apt', ('', 'u')), ('villa', ('v', 'uv'))):
            rows = []
            for n in names:
                path = f"{folder}/{n}{r['f']}.json"
                rows += json.load(open(path)) if os.path.exists(path) else []
            result[kind][name] = sorted(p for p in map(lowest, rows) if p)
    json.dump(result, open(f'{folder}/low.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    return result

if __name__ == '__main__':
    r = save()
    print({k: {n: (len(v), v[0] if v else None) for n, v in x.items()} for k, x in r.items()})
