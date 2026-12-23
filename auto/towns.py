"""단지 목록(app/facts/homes)에 있는 동, 읍, 면 이름과 그 시군구를 모아 app/facts/towns.json으로 적는다.
말로 적은 동네("상계동")가 어느 시군구인지 찾는 데 쓴다. 모양: {동 이름: [시군구 번호, ...]}"""
import json,pathlib,re
ROOT=pathlib.Path(__file__).resolve().parent.parent/'app'/'facts'
def main():
    out={}
    for f in sorted((ROOT/'homes').glob('*.json')):
        for name,_ in json.loads(f.read_text(encoding='utf-8')).values():
            for part in name.split(' '):
                part=re.sub(r'(?<=[동로])\d*가$','',part)
                if re.search(r'[가-힣](동|읍|면|로)$',part):out.setdefault(part,set()).add(f.stem)
    (ROOT/'towns.json').write_text(json.dumps({k:sorted(v) for k,v in sorted(out.items())},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(len(out),'곳')
if __name__=='__main__':main()
