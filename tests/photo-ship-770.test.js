// 올리는 동안의 줄, 사진 크게 보기
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const s=fs.readFileSync(path.join(__dirname,'..','app/priv/core.js'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('올리는 중에는 줄로 알리고, 못 올리면 다시 올릴 수 있고, 다 되면 사라진다',()=>{
  const el={style:{},setAttribute(){},remove(){el.on=false},on:false},c=vm.createContext({$:()=>el.on?el:null,me:'u',usSeq:d=>d.pics,innerHeight:800,document:{addEventListener(){},createElement:()=>el,body:{append(){el.on=true}},querySelector:()=>null}});
  vm.runInContext(cut('let USSHIP=null;',"document.addEventListener('click',e=>{const k=e.target.closest?.('[data-usship]')")+';this.go=d=>{USSHIP=d;usShipDraw()};this.now=()=>USSHIP',c);
  const d={uid:'u',busy:'저장 중',err:'',pics:['data:a','data:b']};c.go(d);A.match(el.innerHTML,/올리는 중/);A.match(el.innerHTML,/사진 2장/);A.ok(!/data-usship/.test(el.innerHTML));
  d.busy='';d.err='x';c.go(d);A.match(el.innerHTML,/다시 올리기/);d.done=true;c.go(d);A.equal(el.on,false);A.equal(c.now(),null);
  const o={uid:'다른 사람',busy:'x',pics:[]};c.go(o);A.equal(c.now(),null)});
test('고치는 기록과 인터넷이 끊긴 때에는 쓰던 화면에 그대로 있는다',()=>A.ok(s.includes("if(!orig&&navigator.onLine!==false&&(!form||form.classList.contains('usFull')))")));
test('올리는 사이 다른 기록을 쓰기 시작했으면 그 화면을 닫지 않는다',()=>{A.ok(s.includes("const away=USSHIP===d&&(RHEDIT||RHCOMP&&USD!==d)"));A.ok(s.includes("if(!away&&tab==='apt'"))});
test('크게 보기는 두 번 두드려 키우고 아래로 쓸어 닫는다',()=>{const b=cut('function usBig(L,at){','// ── 올리는 동안');for(const k of ["twice(t.x,t.y)","t.dy>110","Z.s*q/T.two","g.ondblclick"])A.ok(b.includes(k),k)});
