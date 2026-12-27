const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8'),rent=fs.readFileSync(__dirname+'/../app/rent-guide.js','utf8');
const fee=new Function(html.match(/function rentFee\(P\)\{.*\}/)[0]+'return rentFee')();
const body=html.match(/const rentTop=!b&&PRO&&!price\.dataset\.manual\?\(\(\)=>\{(.*)\}\)\(\):0;/)[1];
const top=(own,loan)=>new Function('readMan','cashInput','window','rentFee',body)(()=>own,{value:''},{X_rentLoan:()=>({max:{loan}}),X_rentSeed:()=>({home:[]})},fee);
test('전세 계산은 복비까지 내 돈으로 되는 보증금에서 시작한다',()=>{
 for(const [o,l] of [[23000,40000],[5000,10000],[800,0]]){const d=top(o,l);A.ok(d>0&&d+fee(d)<=o+l,o+' '+d);A.ok(o+l-d-fee(d)<200)}
});
test('찜한 전셋집을 고르고 맞는 전세로 이어진다',()=>{
 A.match(html,/data-calcrent=/);A.match(html,/data-rentgo="find" data-rentkind="jeon">예산에 맞는 전세 보기/);A.match(rent,/if\(open===3\)return L\.filter\(f=>f\.k!=='wol'/);
});
