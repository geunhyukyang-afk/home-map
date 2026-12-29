// 큰 사진 모습(캘린더): 옮긴 단추와 일정 줄이 그대로 일하는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const draw=(o={})=>{const el={innerHTML:''},T=[],pic={id:'r1',pics:['a']},x={$:i=>i==='p-cal'?el:null,tab:o.tab||'cal',NAT:{},planToday:()=>'2026-12-29',CALMONTH:o.month||'2026-12',CALSEL:o.sel||'2026-12-29',CALCAT:'all',CALYEAR:o.year||0,CALLIST:[],
  calTabItems:()=>[{day:'2026-12-29',kind:'rec',type:'기록',title:'같이 걸은 날',id:'r1',place:'서울숲',g:'date'},{day:'2026-12-29',kind:'plan',type:'약속',title:'저녁',time:'19:00',place:'성수',g:'date'},{day:'2027-01-02',kind:'plan',type:'약속',title:'해돋이',g:'date'}],
  RH:{undated:()=>false,picsOf:c=>c.pics,kstDate:()=>'2026-12-29'},rhOf:()=>[pic,{id:'r2',pics:['b']}],rhRec:id=>id==='r1'?pic:null,likeN:()=>1,BIGHEART:'[하트]',dShot:()=>'[사진]',rhTitle:()=>'다른 기록',WD:'일월화수목금토',P:d=>new Date(d+'T00:00:00'),ourW:()=>'우리',esc:t=>String(t),calTCls:()=>'cT0',calTLab:t=>t,calPickHTML:()=>'[고르는 판]',bigTitle:(...a)=>T.push(a)};
  vm.runInNewContext(cut('function renderCal(){',"document.addEventListener('click'")+';renderCal()',x);return [el.innerHTML,T]};
test('맨 위 줄은 달을 고르고, 빨간 더하기는 일정을 더한다',()=>{
  const [h,T]=draw();A.deepEqual(T[0],['12월','data-calpick','연도와 월 고르기','data-caladd','일정 추가']);
  for(const t of ['data-calcat="ben"','data-calmon="-1"','data-calmon="1"','data-calday="2026-12-31"','data-caladd'])A.ok(h.includes(t),t);
  A.equal(draw({month:'2027-03',sel:'2027-03-01'})[1][0][0],'2027년 3월','다른 해는 연도까지 적는다');A.equal(draw({tab:'us'})[1].length,0,'다른 화면의 제목은 건드리지 않는다');A.ok(draw({year:2026})[0].includes('[고르는 판]'));
});
test('기록은 사진과 하트로, 일정은 시각과 곳으로, 다음 일정도 함께 보인다',()=>{
  const [h]=draw();A.ok(h.includes('data-rhopen="r1">[사진]'));A.ok(h.includes('[하트]'));A.ok(h.includes('data-calit="1"'));A.ok(h.includes('약속 · 19:00 · 성수'));
  A.ok(h.includes('data-rhopen="r2"'),'목록에 없는 사진 기록도 남는다');A.equal(h.split('data-rhopen="r1"').length,2,'같은 기록을 두 번 보이지 않는다');A.ok(h.includes('2027년 1월 2일 토요일'));
});
test('오늘이 아닌 날을 보면 오늘로 돌아가는 단추가 있다',()=>{A.ok(!draw()[0].includes('data-caltoday'));A.ok(draw({sel:'2026-12-05'})[0].includes('data-caltoday'))});
