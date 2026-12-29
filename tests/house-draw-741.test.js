// 부동산 첫 화면: 늦게 온 자료 하나 때문에 화면 전체를 다시 그리지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),s=require('./_full.js')();
const cut=(a,n)=>{const i=s.indexOf(a);A.ok(i>0,a);return s.slice(i,i+n)};
test('가까운 지역 자료가 늦게 오면 그 자리만 채운다',()=>{const f=cut('function cheapHTML(){',700).split('const L=cheapAreas()')[0];A.match(f,/data-cheapin/);A.ok(!/renderApt|render\(/.test(f))});
test('집 목록을 합칠 때 화면을 그렸는지 알려 준다',()=>{const f=cut('function natMerge(){',2200);A.match(f,/classSoon\(\(\)=>\{MERGED\+\+;try\{renderApt\(\)\}finally\{MERGED--\}\}\);drew=true;/);A.match(f,/return drew\n\}/)});
test('이미 그렸으면 같은 화면을 또 그리지 않는다',()=>{A.match(s,/if\(ok\)\{if\(!natMerge\(\)&&peeked\|\|peeked&&tab!=='apt'\)rq\(\)\}/)});
test('늦게 오는 자료는 집 목록을 기다렸다가 한 번에 그린다',()=>{for(const k of ['stnSeen.clear();rqLate()','if(pickFacts.at)rqLate()','SCHOOLAT[f]=v;rqLate()','X_rqSoon=()=>rqLate()'])A.ok(s.includes(k),k);A.match(cut('function rqLate(',220),/natBusy\(\)&&n<8/)});
