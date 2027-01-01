require('./_page');
// 사진 밑에 블로그 이름이 가게 설명처럼 보이지 않고, 출처는 빠지지 않는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),css=R('big.css');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('목록의 사진에는 이름을 붙이지 않고, 블로그 사진을 넣는 곳마다 출처가 함께 들어간다',()=>{
  A.ok(!s.includes('>사진 \'+esc(p.by)')&&!/<small>'\+esc\(p\.by\)\+'<\/small>/.test(s));
  for(const [a,b] of [['function fkPut(','// 맨 위 줄, 작은 지도'],['function fkInfo(','let fkEye='],['function evDraw(','function evLoad(']])A.ok(cut(a,b).includes('byHTML('),a);
  A.match(css,/:is\(\.fkC,\.fkR1,\.fkE,\.rkEv,\.dPh2,\.akT,\.akL\) \.phBy\{display:none/);
});
test('이름을 감춘 화면마다 맨 아래에 사진 출처가 있다',()=>{
  for(const k of ['const fkBody=','const akHTML=','data-dsend>코스 공유','function rhNearListHTML('])A.ok(s.slice(s.indexOf(k),s.indexOf(k)+9000).includes('PHSRC'),k);
  A.ok(cut('function akOpen(','d.addEventListener(\'cancel\'').includes('PHSRC'));
});
test('이름 아래에는 줄 제목보다 자세한 음식 종류만 적는다',()=>{
  const f=new Function('fkSub','fkName','dKind',cut('const fkSay1=','const fkCard=')+'return fkSay1'),N={gukbap:'국밥',kor:'한식',meat:'고깃집',chicken:'치킨'},g=(u,d,k)=>f(()=>u,i=>N[i],()=>d)({},k);
  A.equal(g('gukbap','국밥','kor'),'국밥');A.equal(g('','한정식','kor'),'한정식');A.equal(g('','한식','kor'),'');A.equal(g('','음식점','kor'),'');A.equal(g('','육류','meat'),'');A.equal(g('','치킨','chicken'),'');A.equal(g('','해물,생선','kor'),'해물,생선');
});
