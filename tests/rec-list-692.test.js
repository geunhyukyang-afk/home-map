// v105.692: '모두 보기'는 목록을 펴고, 청약 줄의 글은 붙지 않는다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
test('추천 모두 보기는 목록부터 편다',()=>A.match(S,/\[data-mrec\]'\)\)\{[^\n]*setListBig\(true\)/));
test('예산 내와 전용 사이를 띄운다',()=>A.ok(S.includes("(tag?' · ':'')+'전용 '")));
