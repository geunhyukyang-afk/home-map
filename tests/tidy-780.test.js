require('./_page');
// 105.780 정리 기준: 색은 하나로 모으고, 글씨 굵기는 둘만 쓴다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),R=f=>fs.readFileSync(path.join(__dirname,'../app/'+f),'utf8'),H=R('index.html');
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},con=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
test('예전의 남색과 여러 빨강은 화면에 남지 않는다',()=>{for(const h of ['#243048','#667085','#A83A16','#C9431F','#B62638','#E8552F'])A.ok(!H.includes(h),h)});
test('글과 바탕은 읽을 만큼 차이가 난다',()=>{for(const b of ['#FFFFFF','#F7F4F2','#FFF0EA'])for(const t of ['#1D1B1A','#CF3419','#716B67'])A.ok(con(t,b)>=4.5,t+' '+b+' '+con(t,b).toFixed(2))});
test('굵기는 보통과 굵게 둘이다',()=>{const L=[...H.matchAll(/font-weight:\s*(\d{3})\b/g)].map(m=>+m[1]).filter(n=>n>=500);A.deepEqual([...new Set(L)].sort(),[500,700])});
test('등급과 블로그 글 수는 접힌 줄에서만 감추고 지우지 않았다',()=>A.ok(R('shop-rate.js').includes("'<span>블로그 글 ' + count(v) + '</span>'")));
