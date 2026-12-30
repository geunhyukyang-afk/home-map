// 부동산 예산 칸: 세 줄(집값, 대출 말고 필요한 돈, 매달 갚을 돈)만 먼저 보이고 나머지는 "계산 자세히 보기"에 접는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const S=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8'),cut=(a,b)=>S.slice(S.indexOf(a),S.indexOf(b,S.indexOf(a)));
const make=src=>{const x={priceSource:()=>src,esc:String,kr:n=>n+'만',won:n=>n+'만',PM:()=>'매달',payName:()=>'다달이',Date};vm.createContext(x);vm.runInContext(cut('function topThree(','// "계산 자세히 보기" 안에'),x);return x.topThree};
const yy=String(new Date().getFullYear()%100).padStart(2,'0');
test('집값 옆에 어느 달 실거래인지 남기고 세 줄만 보인다',()=>{
 const h=make({day:yy+'.12.03'})({}, {P:52500}, {need:16682,pay:202}, {loan:36000});
 A.equal((h.match(/<dt>/g)||[]).length,3);A.match(h,/집값 <small>12월 실거래<\/small><\/dt><dd>52500만/);A.match(h,/대출 말고 필요한 돈<\/dt><dd>16682만/);A.match(h,/매달 갚을 돈<\/dt><dd>202만/);
});
test('지난해 거래, 직거래, 직접 적은 값, 추정한 값은 그대로 적는다',()=>{
 A.match(make({day:'20.05.01',direct:1})({}, {P:1}, null,null),/2020년 5월 실거래 · 직거래/);A.match(make({day:yy+'.12.03'})({}, {P:1,p:1,name:'호가'},null,null),/집값 <small>호가</);A.match(make({day:''})({}, {P:1},null,null),/집값 <small>추정</);
});
test('갚을 돈을 못 셈하면 대출을, 대출이 없으면 없다고 적는다',()=>{const t=make({day:''});A.match(t({}, {P:1},{need:1,pay:0},{loan:500}),/대출<\/dt><dd>500만/);A.match(t({}, {P:1},{need:1,pay:0},{loan:0}),/대출<\/dt><dd>없음/)});
test('빠진 기능 없이 접힌 칸 안에 있다',()=>{const c=cut('<details class="calcAll"',"</details></section>'};");for(const k of ['topFull(a)','topBasis(a)','needEdit(a)','trustNote(a,row,true)','추천에서 제외'])A.ok(c.includes(k),k);A.ok(S.includes("B.querySelector('.topFull').innerHTML=topFull(a,v)"))});
