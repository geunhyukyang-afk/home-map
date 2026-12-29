const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=require('./_full.js')();
test('방문 체크에 같은 확인 거리가 두 번 나오지 않는다',()=>{
 const cut=(a,b)=>{const i=html.indexOf(a);A.ok(i>=0,a);return html.slice(i,html.indexOf(b,i))};
 const c={homeAge:()=>21,stnOf:()=>null,window:{},me:'a',ckOf:()=>[],visitStatus:()=>'',markBusy:new Set(),esc:String,escT:String,comments:[],soloOn:()=>true,visitMeter:()=>'',arT:String,canWrite:false,db:null,$:()=>({open:false,querySelector:()=>null})};
 vm.createContext(c);vm.runInContext((cut('const CKL=','const ckOf=')+cut('const CKBASE=CKL.length','const ckMax=')+cut('const ckMax=','function visitMeter(')+cut('function ckHTML(a)',"document.addEventListener('click'")).replace(/const (CKL|CKG|CKBASE|ckMax|ckCount)=/g,'var $1='),c);
 const h=c.ckHTML({id:'x',ar:59,w:4,yr:2005,inf:{sc:['초',200]}}),ids=[...h.matchAll(/data-ick="x:(\d+)"/g)].map(m=>m[1]);
 A.equal(new Set(ids).size,ids.length);A.equal(ids.length-6,c.ckMax({w:4,yr:2005,inf:{sc:['초',200]}}));
 A.match(h,/본 집의 향/); // 본 집의 향 여섯은 체크한 개수에 넣지 않는다
 A.match(h,/꼭 먼저 볼 것<span>0\/5/);
});
