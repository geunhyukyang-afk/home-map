"""앱의 단지 자료에서 법정동 이름과 시군구 코드를 모아 app/facts/dong.json을 만든다. 사는 곳을 동 이름만 적은 글을 읽는 데 쓴다."""
import collections
import json
import pathlib
import re

APP = pathlib.Path(__file__).resolve().parents[2] / 'app'


def rows(data):
    return data if isinstance(data, list) else [x for v in data.values() if isinstance(v, list) for x in v]


def main():
    found = collections.defaultdict(set)
    for path in sorted((APP / 'nat').glob('*.json')):
        if not re.match(r'(uv?|v|o)?\d+\.json$', path.name):
            continue
        for home in rows(json.loads(path.read_text(encoding='utf-8'))):
            if isinstance(home, dict) and home.get('sg') and home.get('um'):
                # "초월읍 쌍동리"는 읍 이름만 적어도 찾게 한다.
                for name in {home['um'], *home['um'].split()}:
                    found[name].add(str(home['sg']))
    if len(found) < 3000:
        raise SystemExit(f'동 이름이 {len(found)}개뿐이라 바꾸지 않음')
    text = json.dumps({k: ' '.join(sorted(v)) for k, v in sorted(found.items())}, ensure_ascii=False, separators=(',', ':'))
    (APP / 'facts' / 'dong.json').write_text(text, encoding='utf-8')
    print(len(found), '개')


if __name__ == '__main__':
    main()
