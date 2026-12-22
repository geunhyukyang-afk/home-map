// 시험용 가짜 등기부등본. 인터넷등기소 서류의 칸 자리를 본떠 글자 자리만 만든다. 이름과 주소는 모두 지어낸 것이다.
const W=s=>[...s].reduce((n,c)=>n+(/[\x00-\x7f]/.test(c)?5:10),0);
const COL=[[29.8,'순위번호'],[98.8,'등 기 목 적'],[203.1,'접   수'],[272.2,'등 기 원 인'],[412.7,'권리자 및 기타사항']],AT=[44.8,80.4,182.4,264,345.6];
function sample({type='집합건물',addr='서울특별시 가상구 견본동 100-1 견본아파트 제101동 제5층 제501호',day='2026년12월23일',front,갑=[],을=[],sum=true,owners=[['김견본 (소유자)','단독소유']],sum갑=[],sum을=[],drop=[],unit='철근콘크리트구조',land=true}){
  const pages=[];let L,y;
  const put=(x,s,h=10)=>L.push({s,x,y,w:W(s)*h/10,h}),nl=(n=1)=>{y-=13*n};
  const open=()=>{L=[];pages.push({items:L,width:595.28});y=755;put(24.3,`[${type}] ${addr}`);nl(2);L.push({s:'열 람 용',x:195,y:434,w:208,h:52})};
  const table=(name,sub,rows)=>{put(60,`【   ${name}   】   ( ${sub} )`);nl(2);const head=()=>{for(const [x,s] of COL)put(x,s);nl(2)};head();
    if(!rows.length){put(200,'기록사항 없음');nl(2)}
    for(const r of rows){const c=r.map(v=>Array.isArray(v)?v:[v]),n=Math.max(...c.map(v=>v.length));for(let i=0;i<n;i++){if(y<90){open();head()}c.forEach((v,k)=>{if(v[i])put(AT[k],v[i])});nl()}nl()}};
  open();L.unshift({s:'등기사항전부증명서(말소사항 포함)',x:178,y:800,w:240,h:14});
  put(60,'【   표      제      부   】   ( 전유부분의 건물의 표시 )');nl(2);put(80,'1    2019년6월27일    제5층 제501호    '+unit);nl();put(300,'59.9㎡');nl(2);
  if(land){put(200,'( 대지권의 표시 )');nl();put(80,'1  소유권대지권   1000분의 30');nl(2)}
  for(const t of front||[]){put(300,t);nl()}
  table('갑      구','소유권에 관한 사항',갑);table('을      구','소유권 이외의 권리에 관한 사항',을);
  put(220,'--  이  하  여  백  --');
  pages.forEach((p,i)=>{p.items.push({s:`열람일시 : ${day} 09시00분00초`,x:24.3,y:53.4,w:190,h:10},{s:`${i+1}/${pages.length}`,x:297,y:40.5,w:15,h:10})});
  const out=pages.filter((_,i)=>!drop.includes(i+1));
  if(sum){L=[];out.push({items:L,width:595.28});y=767;put(178,'주요 등기사항 요약 (참고용)',18);nl(3);put(29,'본 주요 등기사항 요약은 증명서상에 말소되지 않은 사항을 간략히 요약한 것으로');nl(3);put(24.3,`[${type}] ${addr}`);nl(2);
    put(24.3,'1. 소유지분현황 ( 갑구 )');nl(2);for(const [x,s] of [[42.6,'등기명의인'],[116.8,'(주민)등록번호'],[205.7,'최종지분'],[356.4,'주'],[421.4,'소'],[532,'순위번호']])put(x,s);nl(2);
    for(const [n,sh] of owners){put(29.4,n);put(116.1,'800101-*******');put(197.6,sh);put(263.9,'서울특별시 가상구 견본로 1');put(534,'2');nl(2)}
    const part=(t,rows)=>{put(24.3,t);nl(2);if(!rows.length){put(40,'- 기록사항 없음');nl(2);return}for(const [x,s] of [[29.8,'순위번호'],[111.4,'등기목적'],[205.7,'접수정보'],[358.8,'주요등기사항'],[519,'대상소유자']])put(x,s);nl(2);
      for(const [no,g,d,who] of rows){put(44.8,no);put(80.4,g);put(192.5,d);const w=[].concat(who);put(269,w[0]);put(518.9,owners[0][0].split(' ')[0]);nl();put(192.5,'제1000호');if(w[1])put(269,w[1]);nl(2)}};
    part('2. 소유지분을 제외한 소유권에 관한 사항 ( 갑구 )',sum갑);part('3. (근)저당권 및 전세권 등 ( 을구 )',sum을);put(24,'[ 참 고 사 항 ]');nl();put(30,'가. 등기기록에서 유효한 지분을 가진 소유자');nl(2);put(330,'출력일시 : 2026년 12월 23일 오전 9시0분0초')}
  return out
}
const OWN=['2','소유권이전',['2020년3월2일','제2000호'],['2020년1월5일','매매'],['소유자 김견본 800101-*******','  서울특별시 가상구 견본로 1','거래가액 금500,000,000원']];
const FIRST=['1','소유권보존',['2019년6월27일','제1000호'],'',['소유자 견본건설주식회사 110111-0000001']];
module.exports={sample,OWN,FIRST};
