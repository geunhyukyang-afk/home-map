const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const lum=h=>{const f=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]},k=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
test('회색 칸의 작은 글씨는 읽을 만큼 진하다',()=>{
 for(const c of ['#5C6577','#B93C1B']){A.ok(html.includes('color:'+c+'!important'));for(const g of ['#F4F3F1','#F6F4F2','#F3F3F2'])A.ok(k(c,g)>=4.5,c+' '+g)}
});
test('글자뿐인 탭도 옆 빈틈까지 눌린다',()=>A.match(html,/\.sw2,\.homeModes[^{]*::before\{content:"";position:absolute;inset:0 -9px\}/));
