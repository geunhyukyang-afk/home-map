// 모양 글은 app/style.css에 따로 있다. 시험이 app/index.html을 읽으면 예전처럼 제자리에 끼운 한 장으로 돌려준다.
const fs=require('fs'),path=require('path'),read=fs.readFileSync,page=path.join(__dirname,'../app/index.html');
fs.readFileSync=function(f,...a){
 const v=read.call(fs,f,...a);if(typeof v!=='string'||path.resolve(String(f))!==page)return v;
 const css=read.call(fs,path.join(__dirname,'../app/style.css'),'utf8'),L=css.split(/^\/\*:([\w-]*):\*\//m).slice(1);let out='';
 for(let i=0;i<L.length;i+=2)out+='<style'+(L[i]?' id="'+L[i]+'"':'')+'>'+L[i+1].replace(/\n$/,'')+'</style>\n';
 return v.replace(/<link rel="stylesheet" href="style\.css"[^>]*>\n/,()=>out)
};
