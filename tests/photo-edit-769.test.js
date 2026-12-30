require('./_page');
// 사진 다듬기: 자르기, 돌리기, 색감, 크기 맞추기
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const s=fs.readFileSync(path.join(__dirname,'..','app/priv/core.js'),'utf8'),h=fs.readFileSync(path.join(__dirname,'..','app/index.html'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const env=(more={})=>{const c=vm.createContext({USPIC:170000,Math,Uint8ClampedArray,Map,JSON,Promise,Error,document:{addEventListener(){}},...more});vm.runInContext(cut('const USED=new Map();','async function usEdit(')+';this.x={usHold,usRatio,usTone,usToneOf,US0,USTONE,usPack,usSwap}',c);return c.x};
const im={naturalWidth:4000,naturalHeight:3000};
test('어디로 끌어도 틀 밖으로 빈 곳이 생기지 않는다',()=>{const x=env();
  for(const r of ['org','45','11'])for(const q of [0,1,2,3])for(const z of [1,1.7,4])for(const p of [[-9,-9],[9,9],[.5,.5],[0,1]]){const st={...x.US0,r,q,z,x:p[0],y:p[1]},{k,w,h}=x.usHold(im,st),R=x.usRatio(im,st);
    A.ok(st.x-R/k/w/2>-1e-9&&st.x+R/k/w/2<1+1e-9&&st.y-1/k/h/2>-1e-9&&st.y+1/k/h/2<1+1e-9)}});
test('세로 모양은 피드와 같은 4 대 5이고, 돌리면 원본 비율도 돌아간다',()=>{const x=env();A.equal(x.usRatio(im,{...x.US0,r:'45'}),.8);A.equal(x.usRatio(im,{...x.US0,q:1}),.75)});
test('그대로는 색을 건드리지 않고, 흑백은 세 색이 같다',()=>{const x=env(),D=()=>new Uint8ClampedArray([200,90,30,255]);A.deepEqual([...x.usTone(D(),x.usToneOf(x.US0))],[200,90,30,255]);const m=x.usTone(D(),x.usToneOf({...x.US0,f:'mono'}));A.ok(m[0]===m[1]&&m[1]===m[2]&&m[3]===255);
  for(const [f] of x.USTONE)A.equal(x.usTone(D(),x.usToneOf({...x.US0,f}))[3],255);A.ok(x.usTone(D(),x.usToneOf({...x.US0,b:30}))[1]>90)});
test('서버가 받는 크기 안에서 고르고, 못 맞추면 알린다',async()=>{
  const go=per=>{const seen=[];const x=env({document:{addEventListener(){},createElement:()=>({getContext:()=>({fillRect(){}}),toDataURL(t,q){const n=Math.round(this.width*this.height*q*per);seen.push([this.width,q,n]);return 'x'.repeat(n)}})}});return x.usPack(()=>{},4000,3000).then(v=>[v,seen])};
  const [v,L]=await go(.12);A.ok(v.length<=170000&&v.length>120000);A.ok(L.length<=12);A.equal((await go(.01))[1].length,2);await A.rejects(go(9))});
test('다듬은 사진은 순서와 자리를 지킨다',()=>{const x=env(),d={pics:['a','b','c'],seq:['c','a','b']};x.usSwap(d,'a','z');A.deepEqual(d.pics,['z','b','c']);A.deepEqual([...d.seq],['c','z','b'])});
test('원본에서 다시 만들어 거듭 고쳐도 흐려지지 않는다',()=>{A.ok(s.includes('USED.set(out,{src,st:{...st}})'));A.ok(s.includes('usMake(had.src,st)'))});
test('사진 크게 보기 창 규칙이 짝 없는 괄호에 막히지 않는다',()=>A.ok(!h.includes('.usTag small{font-size:13px;color:#716B67}}')));
