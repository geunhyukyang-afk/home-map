// 679: 지도에서 찾기. 가까운 곳 먼저, 보고 나오면 찾던 목록으로
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
const html=require('./_full.js')();
const cut=(a,b)=>{const i=html.indexOf(a);A.ok(i>=0,a);const j=html.indexOf(b,i);A.ok(j>i,b);return html.slice(i,j)};
function make(){
  const DB={},inp={value:'',blur(){}},sheet={innerHTML:'',scrollTop:0},H=[];
  const c={console,Map,Set,Promise,Array,Object,String,Number,esc:x=>String(x??'').replace(/[<>&"]/g,''),store:{get:(k,d)=>k in DB?DB[k]:d,set:(k,v)=>{DB[k]=v}},
    RH:{fmtDist:d=>d+'m'},DCK:{},plLoves:()=>[],plWho:()=>'',srSlot:()=>'',window:{},$:id=>id==='rhFind'?inp:id==='rhSheetIn'?sheet:null,document:{addEventListener:(t,f)=>H.push([t,f]),querySelector:()=>null},
    setTimeout:f=>{f();return 1},clearTimeout(){},rhCenterLabel:()=>'석촌호수',rhNearOn:()=>true,rhNearSheet:()=>'',rhSheetSet(){},rhAfterCenter(){},rhTripLineClear(){},nearFitSoon(){},RHSH:'mid',RHSC:0,
    RHNEAR:{ll:[37.5,127.1],src:'pick',name:'석촌호수',centerName:'',only:false,seq:0,items:[]},CALLS:[],plPoint:ll=>({id:'pt',lat:ll[0],lng:ll[1]})};
  c.plOnly=(items,o)=>Object.assign(c.RHNEAR,{items,only:true,course:'',back:{ll:c.RHNEAR.ll,name:'석촌호수'},...o});
  c.plFind=(q,ll,rad,only)=>{c.CALLS.push([q,ll,rad,only]);return Promise.resolve(only?{a:[],p:[{id:'2',name:'나',dist:300,lat:1,lng:2},{id:'1',name:'가',dist:100,lat:1,lng:2}]}:{a:[],p:[{id:'1',name:'가',addr:'서울'},{id:'9',name:'먼곳',addr:'부산'}]})};
  c.msFind=async()=>[];c.msAdd=()=>'';vm.createContext(c);vm.runInContext(cut('const MFFOOD=','// 화면을 열 때는 위치를 묻지 않는다.')+';this.G={rhFindGo,mapFindHTML,mapFindHome,rhFindPick,rhFindBack,rhFindMap,mfKeep,mfWords,st:()=>({q:RHFQ,r:RHFR}),open:rhFO}',c);
  return {c,DB,inp};
}
test('가까운 곳을 거리순으로 먼저 두고 전국 결과와 겹치지 않는다',async()=>{
  const {c}=make();c.G.rhFindGo('파스타',true);await new Promise(r=>setImmediate(r));
  const r=c.G.st().r;A.deepEqual([...r.n].map(x=>x.id),['1','2']);A.deepEqual([...r.p].map(x=>x.id),['9']);
  const h=c.G.mapFindHTML();A.ok(h.indexOf('석촌호수 근처 2곳')<h.indexOf('다른 지역'));A.ok(h.includes('지도에서 모두 보기'));
});
test('찾은 곳을 보고 나오면 찾던 말과 목록, 보던 동네가 그대로다',async()=>{
  const {c,inp}=make();c.G.rhFindGo('파스타',true);await new Promise(r=>setImmediate(r));
  c.G.rhFindPick('n1');A.equal(c.RHNEAR.only,true);A.equal(c.G.st().q,'');A.equal(c.G.rhFindBack(),true);
  A.equal(c.G.st().q,'파스타');A.equal(inp.value,'파스타');A.equal(c.RHNEAR.name,'석촌호수');A.equal(c.RHNEAR.only,false);A.equal(c.G.rhFindBack(),false);
});
test('내가 적은 말만 여섯 개까지 남기고 결과는 남기지 않는다',()=>{
  const {c,DB}=make();for(const q of ['가가','나나','다다','라라','마마','바바','사사','가가'])c.G.mfKeep(q);
  A.deepEqual([...c.G.mfWords()],['가가','사사','바바','마마','라라','다다']);A.deepEqual(Object.keys(DB),['hc-mapq']);
  A.ok(c.G.mapFindHome().includes('최근 찾은 말'));
});
