// 단지 목록에 지번이 없는 단지를 이름으로 찾는 규칙. index.html 안의 함수를 그대로 꺼내 시험한다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(head,end)=>{const i=s.indexOf(head);assert.ok(i>=0,head);return s.slice(i,s.indexOf(end,i)+end.length)};
const find=new Function('const '+cut(',factName=t=>',';').slice(1)+cut('function factByName','\n}')+'\nreturn factByName')();
const row=(lot,name,kind,homes,built)=>({x:[lot,name,kind,1,homes,built,'','N'],name:'가동',code:'1'});
const home=o=>({n:'새빛 자이',jb:'가-',yr:2023,...o});
const hh=(rows,a,villa=false)=>find(home(a),rows,'가동',villa)[0]?.x[4]??null;
const fresh=row('','새빛자이',1,1052,'202306');
test('목록에 지번이 없는 새 단지는 이름과 지은 해가 같으면 잇는다',()=>{
 assert.strictEqual(hh([fresh]),1052);
 assert.strictEqual(hh([fresh],{jb:'1196'}),1052);
 assert.strictEqual(hh([fresh],{n:'새빛자이아파트'}),1052);
});
test('지은 해가 다르거나 모르면 잇지 않는다',()=>{
 assert.strictEqual(hh([fresh],{yr:2021}),null);
 assert.strictEqual(hh([fresh],{yr:undefined}),null);
 assert.strictEqual(hh([row('','새빛자이',1,1052,'')]),null);
});
test('이름이 같은 단지가 둘이거나 이름이 다르면 잇지 않는다',()=>{
 assert.strictEqual(hh([fresh,row('','새빛자이',1,300,'202306')]),null);
 assert.strictEqual(hh([fresh],{n:'새빛자이 2차'}),null);
 assert.strictEqual(hh([row('','가',1,10,'202306')],{n:'가'}),null);
});
test('목록에 지번이 있으면 아파트이고 본번이 같을 때만 잇는다',()=>{
 const lot=row('산51-18','새빛자이',1,160,'202306');
 assert.strictEqual(hh([lot],{jb:'산51-19'}),160);
 assert.strictEqual(hh([lot],{jb:'산52-1'}),null);
 assert.strictEqual(hh([row('603-5','새빛자이',3,8,'202306')],{jb:'603-14'},true),null);
 assert.strictEqual(hh([row('','새빛자이',3,8,'202306')],{},true),8);
});
test('이름이 같은 리가 둘이면 지역 이름이 같은 곳만 본다',()=>{
 const far={...fresh,name:'나읍 가동'},near={...row('','새빛자이',1,700,'202306'),name:'다읍 가동'};
 assert.strictEqual(find(home(),[far,near],'다읍 가동',false)[0]?.x[4],700);
 assert.strictEqual(find(home(),[far,near],'가동',false).length,0);
});
