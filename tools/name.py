#!/usr/bin/env python3
"""앱 이름을 한 번에 바꾼다: python3 tools/name.py 새이름
지금 이름은 app/manifest.json에서 읽는다. 되돌릴 때는 앞 이름을 넣어 다시 돌린다.
화면에 보이는 이름만 바꾼다. 앱 주소, 저장 열쇠(hc-, uriteo), 로그인, 서버 규칙은 건드리지 않는다.
공유 그림(app/icons/share-*)에 적힌 글자는 그림이라 따로 만든다."""
import json, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ['index.html', 'app/index.html', 'app/compare.html', 'app/compare.js', 'app/delete.html', 'app/privacy.html',
         'app/open-feed.js', 'app/keep-ui.js', 'app/keep.js', 'app/shop-info.js', 'app/shop-rate.js', 'app/record-hub.js',
         'app/shop/index.html', 'app/shop/shop.js', 'app/admin/admin.js', 'app/admin/index.html', 'app/manifest.json', 'app/manifest.webmanifest']
PAIR = [('은', '는'), ('이', '가'), ('을', '를'), ('과', '와')]

def last(w):
    c = ord(w[-1]) - 0xAC00
    return c % 28 if 0 <= c < 11172 else 0

def swap(s, old, new):
    b, l = last(new) > 0, last(new)
    def f(m):
        t = m.group(1) or ''
        for a, z in PAIR:
            if t in (a, z): return new + (a if b else z)
        if t in ('으로', '로'): return new + ('으로' if b and l != 8 else '로')
        return new + t
    # 조사는 바로 뒤에 다른 글자가 이어지지 않을 때만 맞춘다.
    out = re.sub(re.escape(old) + r'(?:(으로|은|는|이|가|을|를|과|와|로)(?![가-힣]))?', f, s)
    # '옛 이름 …'은 그대로 둔다.
    return out.replace('옛 이름 ' + new, '옛 이름 ' + old)

if __name__ == '__main__':
    new = sys.argv[1].strip()
    old = json.loads((ROOT / 'app/manifest.json').read_text())['name']
    if not re.fullmatch(r'[가-힣A-Za-z0-9]{2,12}', new) or new == old: sys.exit('이름을 다시 봐 주세요: ' + new)
    for f in FILES:
        p = ROOT / f; s = p.read_text(); t = swap(s, old, new)
        print(f, s.count(old)); p.write_text(t)
