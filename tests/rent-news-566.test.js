const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8');
const code=src.match(/const NEWS=\{\}[^\n]*\n/)[0]+src.match(/function freshOf[\s\S]*?\n}/)[0];
const freshOf=new Function(code+';return freshOf')();
const H=(ref,ok,set=0)=>({c:'41450',ref,ar:59.9,set,ok,last:ok.at(-1)});
test('처음에는 세지 않고, 그 뒤에 늘어난 계약만 센다',()=>{
 const a=H('a',[['26.12.01',3,30000]]),b=H('b',[['26.12.02',4,40000]]);
 const first=freshOf([a,b],false,'26.10.28',null);assert.deepStrictEqual(first.L,[]);
 const next=freshOf([H('a',[['26.12.01',3,30000],['26.12.20',9,31000]]),b],false,'26.10.28',first.cur);
 assert.strictEqual(next.L.length,1);assert.strictEqual(next.L[0].n,1);assert.strictEqual(next.L[0].h.last[0],'26.12.20');
 assert.deepStrictEqual(freshOf([a,b],false,'26.10.28',first.cur).L,[]);
});
test('묶인 계약은 늘어난 건수만, 옛 계약과 예산 밖 묶음은 세지 않는다',()=>{
 const first=freshOf([H('a',[['26.12.01',3,30000,0,2]])],false,'26.10.28',null);
 assert.strictEqual(freshOf([H('a',[['26.12.01',3,30000,0,3]])],false,'26.10.28',first.cur).L[0].n,1);
 assert.deepStrictEqual(freshOf([H('b',[['26.08.01',3,30000]]),H('c',[['26.12.05',3,9000]],1),H('d',[['26.12.05',3,9000]],2)],false,'26.10.28',first.cur).L,[]);
});
test('월세는 월세까지 같아야 같은 계약이다',()=>{
 const first=freshOf([H('a',[['26.12.01',3,1000,50]])],true,'26.10.28',null);
 assert.strictEqual(freshOf([H('a',[['26.12.01',3,1000,50],['26.12.01',3,1000,55]])],true,'26.10.28',first.cur).L[0].n,1);
});
