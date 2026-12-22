import {onRequest} from 'firebase-functions/v2/https'
import {initializeApp} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {getFirestore} from 'firebase-admin/firestore'
import {service,kinds,fail} from './links.js'
initializeApp()
const links=service(getFirestore(),getAuth())
// Deployment fails when a bound secret does not exist, so Naver's is bound only once Naver is configured.
const keys=['KAKAO_CLIENT_SECRET',...(process.env.NAVER_CLIENT_ID?['NAVER_CLIENT_SECRET']:[])]
async function read(url,init){
  const r=await fetch(url,{...init,redirect:'error',signal:AbortSignal.timeout(8000)})
  if(!r.ok)fail('provider')
  return r.json()
}
async function identity(provider,code,state){
  const k=provider==='kakao'
  const client_id=k?process.env.KAKAO_REST_KEY:process.env.NAVER_CLIENT_ID
  const client_secret=process.env[k?'KAKAO_CLIENT_SECRET':'NAVER_CLIENT_SECRET']
  if(!client_id||!client_secret)fail('configuration')
  const body=new URLSearchParams({grant_type:'authorization_code',client_id,client_secret,code,state,redirect_uri:process.env.APP_CALLBACK})
  const t=await read(k?'https://kauth.kakao.com/oauth/token':'https://nid.naver.com/oauth2.0/token',{method:'POST',body})
  if(!t.access_token)fail('provider')
  const user=await read(k?'https://kapi.kakao.com/v2/user/me':'https://openapi.naver.com/v1/nid/me',{headers:{Authorization:'Bearer '+t.access_token}})
  const id=k?user.id:user.response?.id
  if(k?!(Number.isSafeInteger(id)&&id>0):!(user.resultcode==='00'&&typeof id==='string'&&id.length>0))fail('provider')
  return String(id)
}
// Dedicated account: createCustomToken needs signBlob, which the default account lacks. Created by deploy-login.sh.
export const unified=onRequest({region:'asia-northeast3',maxInstances:3,timeoutSeconds:35,secrets:keys,serviceAccount:'couple-signin@'},async(req,res)=>{
  res.set('Cache-Control','no-store')
  const callback=process.env.APP_CALLBACK
  if(!callback?.startsWith('https://')||req.get('Origin')!==new URL(callback).origin)return res.sendStatus(403)
  res.set('Access-Control-Allow-Origin',new URL(callback).origin)
  res.set('Vary','Origin')
  res.set('Access-Control-Allow-Methods','POST, OPTIONS')
  res.set('Access-Control-Allow-Headers','Content-Type, Authorization')
  if(req.method==='OPTIONS')return res.status(204).end()
  if(req.method!=='POST'||!req.is('application/json'))return res.sendStatus(405)
  try{
    const {action,provider,code,state}=req.body||{}
    if(!['status','login','link','unlink','clear'].includes(action))fail('action')
    const uid=action==='login'?null:await links.owner(req.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1],action!=='status')
    if(action==='status')return res.json(await links.current(uid))
    if(action==='clear'){await links.remove(uid,'all');return res.json({ok:true})}
    if(!kinds.includes(provider))fail('provider')
    if(action==='unlink'){await links.remove(uid,provider);return res.json({ok:true})}
    if(typeof code!=='string'||!code||code.length>2048||typeof state!=='string'||!/^[a-f0-9]{64}$/.test(state))fail('callback')
    const id=await identity(provider,code,state)
    if(action==='login')return res.json(await links.login(provider,id))
    await links.connect(uid,provider,id)
    return res.json({ok:true})
  }catch(e){
    // Error codes only: never log codes, tokens or account ids.
    if(!e.reason)console.error('signin failed',e.code||e.name)
    res.status(400).json({reason:e.reason||'verify'})
  }
})

import {configured,lookup,parseTrip} from './traffic.js'
import {createHash} from 'node:crypto'
const trafficSecrets=['KAKAO_MOBILITY_KEY','NAVER_MAPS_SECRET']
async function reserveTrip(uid,now){
  // Only keep a per-account counter. No route, company name or coordinates.
  const db=getFirestore()
  const ref=db.collection('trafficLimits').doc(createHash('sha256').update(uid).digest('hex'))
  return db.runTransaction(async tx=>{
    const saved=(await tx.get(ref)).data()||{}
    const period=Math.floor(now/60000)
    const count=saved.period===period?saved.count:0
    if(count>=6)return false
    tx.set(ref,{period,count:count+1})
    return true
  })
}
export const commute=onRequest({region:'asia-northeast3',maxInstances:2,timeoutSeconds:32,secrets:trafficSecrets},async(req,res)=>{
  res.set('Cache-Control','no-store')
  const callback=process.env.APP_CALLBACK
  if(!callback?.startsWith('https://')||req.get('Origin')!==new URL(callback).origin)return res.sendStatus(403)
  res.set('Access-Control-Allow-Origin',new URL(callback).origin)
  res.set('Vary','Origin')
  res.set('Access-Control-Allow-Methods','GET, POST, OPTIONS')
  res.set('Access-Control-Allow-Headers','Content-Type, Authorization')
  if(req.method==='OPTIONS')return res.status(204).end()
  if(req.method==='GET')return res.json(configured(process.env))
  if(req.method!=='POST'||!req.is('application/json'))return res.sendStatus(405)
  let uid,trip
  try{uid=await links.owner(req.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1],false)}
  catch{return res.sendStatus(401)}
  try{trip=parseTrip(req.body,Date.now())}catch{return res.sendStatus(400)}
  try{
    const ready=configured(process.env)
    if(!ready.kakao&&!ready.naver)return res.sendStatus(503)
    if(!await reserveTrip(uid,trip.now))return res.sendStatus(429)
    const result=await lookup(trip,process.env)
    if(!result.kakao&&!result.naver&&!result.forecast)return res.sendStatus(502)
    return res.json(result)
  }catch{return res.sendStatus(503)}
})
