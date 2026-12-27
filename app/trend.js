// 지금 뜨는 검색어. 구글 트렌드의 급상승 목록을 한 시간마다 받아 둔 파일 하나만 읽는다(auto/media/trend.py).
// 앱에서 찾을 수 있는 곳과 음식은 지도에서 찾고, 나머지는 왜 떴는지 구글에서 본다. 누른 말은 어디에도 남기지 않는다.
(function(root,make){const m=make();if(typeof module==='object'&&module.exports)module.exports=m;else root.Trend=m})(typeof self!=='undefined'?self:this,()=>{
'use strict';
const SRC='https://raw.githubusercontent.com/geunhyukyang-afk/home-map/trend/trend.json',OLD=6*36e5,AGAIN=20*6e4;
let doc=null,got=0,job=null;
const ok=(d,now)=>d&&Number.isFinite(d.at)&&now-d.at*1e3<OLD&&now-d.at*1e3>-36e5&&Array.isArray(d.L)?d.L.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&x[0].length>1).slice(0,10):[];
const clock=at=>{const t=new Date(at*1e3+9*36e5),h=t.getUTCHours();return (h<12?'오전 ':'오후 ')+(h%12||12)+'시'};
// 여섯 시간 넘게 묵었거나 다섯 개가 안 되면 칸을 비운다.
function html(d,now,esc,head){
  const L=ok(d,now);if(L.length<5)return '';
  return head('지금 뜨는 검색어')+'<ol class="trL">'+L.map((x,i)=>'<li>'+(x[2]?'<button type="button" data-trq="'+esc(x[0])+'">':'<a href="https://www.google.com/search?q='+encodeURIComponent(x[0])+'" target="_blank" rel="noopener noreferrer">')+'<i>'+(i+1)+'</i><span>'+esc(x[0])+'</span>'+(x[2]?'</button>':'<em aria-label="구글에서 보기">↗</em></a>')+'</li>').join('')+'</ol><p class="trS">전국 '+clock(d.at)+' 기준 · 자료 구글 트렌드</p>'
}
function load(fetch,now=Date.now()){
  if(doc&&now-got<AGAIN)return Promise.resolve(doc);
  return job||=fetch(SRC,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{job=null;got=now;if(d)doc=d;return doc})
}
return{SRC,ok,clock,html,load}
});
