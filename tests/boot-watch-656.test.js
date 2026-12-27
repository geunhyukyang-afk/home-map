// 105.656 준비 화면에 멈추면 한 번 저절로 다시 열고, 그래도 멈추면 다시 열 단추를 준다.
const {test}=require('node:test'),A=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),src=/<script id="boot-watch">([\s\S]*?)<\/script>/.exec(html)[1];
function run({stuck,bad,last=0,search=''}){
 const on={},T=[],kept={'hc-boot-again':String(last)},made=[];let reloads=0;const gate={hidden:!stuck,append:x=>made.push(x)};
 const document={getElementById:id=>id==='gate'?gate:id==='hcBoot'?stuck&&{}:id==='hcAgain'?made[0]||null:null,createElement:()=>({setAttribute(){},append(){}})};
 new Function('addEventListener','document','location','sessionStorage','setTimeout',src)((k,f)=>on[k]=f,document,{origin:'https://a',search,hash:'',reload:()=>reloads++},{getItem:k=>kept[k],setItem:(k,v)=>kept[k]=v},(f,ms)=>T.push([ms,f]));
 if(bad)on.error({target:{tagName:'SCRIPT',src:'https://a/x.js'}});on.load();T.sort((a,b)=>a[0]-b[0]).forEach(([,f])=>reloads||f());return {reloads,button:made.length}
}
test('다 열렸으면 아무것도 하지 않는다',()=>A.deepEqual(run({stuck:false,bad:true}),{reloads:0,button:0}));
test('파일을 못 받아 멈추면 한 번 다시 연다',()=>A.deepEqual(run({stuck:true,bad:true}),{reloads:1,button:0}));
test('방금 다시 열었는데 또 멈추면 되풀이하지 않고 단추를 준다',()=>A.deepEqual(run({stuck:true,bad:true,last:Date.now()-5000}),{reloads:0,button:1}));
test('로그인에서 돌아온 주소나 느린 연결은 저절로 다시 열지 않는다',()=>{A.deepEqual(run({stuck:true,bad:true,search:'?code=1'}),{reloads:0,button:1});A.deepEqual(run({stuck:true,bad:false}),{reloads:0,button:1})});
test('공개 피드 파일이 없어도 앱은 열린다',()=>A.ok(html.includes('if(fdb&&window.OpenFeed)window.hcOpen=')));
