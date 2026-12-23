// 사람이 적는 금액 읽기. index.html 안의 함수를 그대로 꺼내 시험한다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(head,end)=>{const i=s.indexOf(head);assert.ok(i>=0,head);return s.slice(i,s.indexOf(end,i)+end.length)};
const read=new Function(cut('const parseEok=','\n};')+cut('const hanNum=','\n};')+cut('const readEok=','\n};')+cut('function wholeManwon','\n}')+'\nreturn wholeManwon')();
const all=L=>{for(const [text,want] of L)assert.strictEqual(read(text),want,text)};
test('숫자와 단위를 섞어 적은 금액',()=>all([['8000',8000],['8천',8000],['1억 2천',12000],['0.8억',8000],['5,000만원',5000],['0',0],['',null]]));
test('한글로 적은 금액',()=>all([['팔천만원',8000],['오천만',5000],['일억 이천',12000],['삼천오백만원',3500],['이십억',200000],['천만원',1000],['1억천만',11000]]));
test('원까지 적은 금액은 만원으로 읽는다',()=>all([['80,000,000원',8000],['80000000원',8000]]));
test('뜻이 정해지지 않으면 읽지 않는다',()=>all([['1억 3',undefined],['일억 삼',undefined],['5000원',undefined],['이오천',undefined],['많이',undefined]]));
