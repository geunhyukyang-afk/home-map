const assert=require('assert');
global.window=global;global.document={addEventListener(){},querySelectorAll:()=>[]};
require('../app/apply-facts.js');const T=window.X_cmpetTest;
// 공고 번호는 청약홈 목록의 id나 손으로 적은 공고의 청약홈 주소에서 읽는다. 없으면 이 칸을 그리지 않는다
assert.strictEqual(T.noOf({id:'hm-2026000560'}),'2026000560');assert.strictEqual(T.noOf({id:'a1',u:'https://x/?houseManageNo=2026000123&pblancNo=1'}),'2026000123');
assert.strictEqual(T.noOf({id:'lh-1',u:'https://apply.lh.or.kr/'}),'');assert.strictEqual(window.X_cmpet({id:'lh-1'}),'');assert.strictEqual(window.X_cmpetPeek({id:'lh-1'}),'');
// 경쟁률은 낸 값 그대로, (△52)는 52세대 미달
assert.deepStrictEqual(['13.86','708.50','1042.00','20322.00','-52',''].map(T.ratio),['13.86 대 1','708.5 대 1','1,042 대 1','20,322 대 1','52세대 미달','']);
const A=(t,more={})=>({at:'2026-12-24 12:30',no:'2026000560',k:'apt',t,...more});
const a=A([{ty:'84㎡ A',n:51,r:[[1,'해당지역',707,'13.86'],[1,'기타지역',132,'']],g:[['해당지역',56,69,60.89]],sn:59,s:[['신혼부부',16,158,0,31],['기관추천',11,2,0,0]]},
 {ty:'84㎡ B',n:10,r:[[1,'해당지역',4,'-6'],[1,'기타경기',3,'-3'],[2,'해당지역',1200,'400.00']]}]);
assert(T.sound(a,'2026000560'));
// 주택형마다 한 줄로 견주고, 고른 주택형만 자세히 적는다. 없는 값은 "없음"
const h=T.bodyHTML(a,{ty:'민영 분양'},0);
assert(/aria-pressed="true" aria-label="84㎡ A, 1순위 13\.86 대 1, 최저 가점 56점, 특별공급 191건"/.test(h)&&/aria-pressed="false" aria-label="84㎡ B, 1순위 3세대 미달, 최저 가점 없음, 특별공급 없음"/.test(h));
assert(/<h4>84㎡ A<\/h4>.*일반공급.*1순위 해당지역 13\.86 대 1.*51세대 · 접수 1순위 839건.*당첨가점.*최저 56점.*최고 69점 · 평균 60\.89점.*특별공급.*59세대에 191건.*신혼부부 16세대에 189건.*기관추천 11세대에 2건/s.test(h));
assert(!/84㎡ B<\/h4>/.test(h)&&/한국부동산원 청약홈 · 12월 24일 12시 기준.*청약홈 확정값과 다를 수 있음/s.test(h));
// 1순위가 끝까지 미달이면 표에는 남은 세대수를, 자세한 줄에는 지역마다 낸 값을 모두 적는다
const b=T.bodyHTML(a,{},1);
assert(/<h4>84㎡ B<\/h4>.*1순위 해당지역 6세대 미달.*1순위 기타경기 3세대 미달.*2순위 해당지역 400 대 1.*10세대 · 접수 1순위 7건, 2순위 1,200건/s.test(b)&&!/당첨가점|특별공급<\/dt>/.test(b.split('<h4>')[1]));
assert.strictEqual(T.peek(a),'최고 13.86 대 1');assert.strictEqual(T.peek(A([a.t[1]])),'1순위 미달');assert.strictEqual(T.peek(A([{ty:'84㎡',n:10,r:[[1,'해당지역',4,'-6'],[2,'해당지역',1,'-5']]}])),'미달');assert.strictEqual(T.peek(A([{ty:'59㎡',sn:3,s:[['다자녀',3,1,0,0]]}])),'특별공급 접수');
// 주택형이 하나면 고르는 표를 그리지 않는다. 고른 번호가 범위를 벗어나도 틀린 주택형을 그리지 않는다
assert(!/cmpetT/.test(T.bodyHTML(A([a.t[0]]),{},0))&&/<h4>84㎡ B<\/h4>/.test(T.bodyHTML(a,{},9)));
// 당첨가점이 아직 없는 민영 분양만 발표 뒤에 나온다고 알린다(공공분양은 가점으로 뽑지 않는다)
const later=[['공고','2026-12-01'],['당첨 발표','2999-01-01']],wait=A([a.t[1]]);
assert(/당첨자 발표 뒤/.test(T.bodyHTML(wait,{ty:'민영 분양',s:later},0)));
assert(!/당첨자 발표 뒤/.test(T.bodyHTML(wait,{ty:'공공분양',s:later},0))&&!/당첨자 발표 뒤/.test(T.bodyHTML(a,{ty:'민영 분양',s:later},0))&&!/당첨자 발표 뒤/.test(T.bodyHTML(wait,{ty:'민영 분양',s:[['당첨 발표','2020-01-01']]},0)));
// 무순위와 계약 취소분
const left={at:'2026-12-24 12:30',no:'2026910323',k:'left',t:[{ty:'84㎡ A',n:2,r:[['',1417,'708.50']]},{ty:'84㎡ B',n:3,r:[['',0,'']]}]};
assert(T.sound(left,'2026910323')&&/84㎡ A<\/dt><dd>708\.5 대 1<small>2세대에 1,417건.*84㎡ B<\/dt><dd>접수 없음<small>3세대에 0건/s.test(T.bodyHTML(left,{})));assert.strictEqual(T.peek(left),'최고 708.5 대 1');
const cancel={at:'2026-12-24 12:30',no:'2026930045',k:'cancel',t:[{ty:'84㎡ D',n:2,k:[['일반공급',1,20322,'20322.00'],['신혼부부',1,10503,'10503.00']]}]};
assert(T.sound(cancel,'2026930045')&&/84㎡ D<\/dt><dd>20,322 대 1<small>일반공급 1세대에 20,322건.*<dt><\/dt><dd>10,503 대 1<small>신혼부부 1세대에 10,503건/s.test(T.bodyHTML(cancel,{})));
// 모양이 어긋난 파일은 통째로 쓰지 않는다
const broke=f=>{const d=JSON.parse(JSON.stringify(a));f(d);return T.sound(d,'2026000560')};
assert(!T.sound(a,'2026000561')&&!broke(d=>d.k='etc')&&!broke(d=>d.at='오늘')&&!broke(d=>d.t=[])&&!broke(d=>d.t[0].r[0][3]='높음')&&!broke(d=>d.t[0].r[0][2]=-1)&&!broke(d=>d.t[0].r[0][1]='해외')&&!broke(d=>d.t[0].g[0][1]=120)&&!broke(d=>d.t[0].s[0][2]='많음')&&!broke(d=>d.t[0].ty='<b>')===false);
assert(!broke(d=>d.t[0].n=1.5)&&!broke(d=>delete d.t[0].sn)&&!T.sound({...left,t:[{ty:'84㎡',r:[['',1,'1.00']]}]},'2026910323')&&!T.sound(null,'1'));
// 이름에 섞인 글자는 그대로 그리지 않는다
assert(!/<b>/.test(T.bodyHTML(A([{...a.t[0],ty:'<b>'}]),{},0)));
// 값이 없을 때: 접수 전이면 원래 문구, 접수가 시작됐으면 청약홈 자료에 없다고만 한다
assert(/접수 후 청약홈 공개/.test(T.none({s:[['공고','2026-12-01'],['1순위','2999-01-01']]}))&&/청약홈 자료에 아직 없어요/.test(T.none({s:[['공고','2020-01-01'],['1순위','2020-01-05']]})));
console.log('apply-facts ok');
