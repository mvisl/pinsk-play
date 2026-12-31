import { watchUpdates } from './updates.js?base-cache=2'
import {read641,readCore641} from './read641.js?startup=57'
import {compact641} from './compact641.js?startup=72'
import {base,delta,download641,openParts,makeLazy,parts,readPart,street641,classicStreet641,avatar641,readAvatar641,street60,street57,dialogue57} from './parts641.js?startup=70'
const release=delta.version
const android=/Android/i.test(navigator.userAgent)
const lowDesktop=!android&&((navigator.deviceMemory??Infinity)<=4||navigator.hardwareConcurrency<=4)
const compactDevice=android||lowDesktop
const address=new URL(location.href)
if(address.searchParams.has('release')){
 address.searchParams.delete('release')
 history.replaceState(null,'',address)
}
const el=id=>document.getElementById(id)
const status=el('phase'),activity=el('phaseActivity')
let shown=0,safe=false,recovering=false
let rootProfile=false,safeKey
function retrySafe(){
 if(recovering)return true
 if(safe)return false
 try{sessionStorage.setItem(safeKey,'1')}catch{return false}
 recovering=true
 el('load').classList.remove('ready')
 display(shown,'Перезапуск с облегчённой графикой…',NaN,true)
 setTimeout(()=>location.reload(),350)
 return true
}
function fail(message){
 el('load').classList.remove('ready')
 el('load').dataset.failed='true'
 activity.hidden=true
 el('eta').textContent='Загрузка остановлена'
 status.textContent=message
 el('retry').hidden=false
 el('retry').onclick=()=>location.reload()
}
function display(percent,label,seconds,busy=false){
 percent=shown=Math.max(shown,percent)
 activity.hidden=!busy||percent===100
 el('loadTrack').setAttribute('aria-valuenow',percent)
 el('bar').style.width=percent+'%'
 el('percent').textContent=percent+'%'
 if(status.textContent!==label)status.textContent=label
 const secondsLeft=Math.max(1,Math.ceil(seconds))
 const minutes=Math.floor(secondsLeft/60)
 el('eta').textContent=percent===100?'Готово':!Number.isFinite(seconds)?'':
  minutes?`Осталось ≈ ${minutes} мин ${secondsLeft%60} с`:`Осталось ≈ ${secondsLeft} с`
}
async function start(){
 const key=location.hash.slice(1)
 if(!key)return
 if(!window.DecompressionStream||!window.crypto?.subtle){
  status.textContent='Для запуска нужен современный Safari или Chrome.'
  return
 }
 const rawKey=key.length===22?await crypto.subtle.digest('SHA-256',new TextEncoder().encode('pinsk-play:'+key)):
  Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),v=>v.charCodeAt(0))
 const secret=await crypto.subtle.importKey('raw',rawKey,'AES-GCM',false,['decrypt'])
 display(0,'Проверяем сохранённые файлы…',NaN)
 const cache=await openParts()
 const legacyKey='pinsk-light-old-package'
 let preferLegacy=false,legacyCached=false
 let street=window.Worker?street60:street641
 try{preferLegacy=sessionStorage.getItem(legacyKey)==='1'}catch{}
 if(!preferLegacy&&cache){
  try{
   if(!await cache.has(street.key)){
    if(window.Worker&&await cache.has(street57.key))street=street57
    else if(await cache.has(street641.key))street=street641
    else if(await cache.has(classicStreet641.key))street=classicStreet641
    else legacyCached=(await Promise.all(parts.map(part=>cache.has(part.key)))).every(Boolean)
   }
  }catch{}
 }
 const useCore=compactDevice&&!preferLegacy&&!legacyCached
 let total=useCore?street.length:base.bytes+delta.bytes
 const download=(version,path)=>fetch(path,{signal:AbortSignal.timeout(180000)})
 const samples=[]
 let loaded=0, lastUpdate=0, fromCache=0
 const started=performance.now(), setupKey='pinsk-light-setup-seconds'
 let startupSeconds=46
 try{
  const measured=Number(localStorage.getItem(setupKey))
  if(measured>=2&&measured<=120)startupSeconds=measured
 }catch{}
 samples.push([started,0])
 function progress(bytes,force=false){
  loaded+=bytes
  const now=performance.now()
  if(!force&&now-lastUpdate<200)return
  lastUpdate=now
  samples.push([now,loaded-fromCache])
  while(samples.length>2&&samples[1][0]<now-6000)samples.shift()
  const [then,before]=samples[0]
  const rate=(loaded-fromCache-before)/Math.max(1,now-then)
  const netSeconds=now-started>=1500&&rate>0?(total-loaded)/rate/1000:NaN
  const percent=force?80:Math.min(79,Math.floor(80*loaded/total))
  const megabytes=bytes=>Math.floor(bytes/1000000)
  display(percent,force?'Проверяем файлы игры…':`Скачиваем блоки · ${megabytes(loaded)} из ${megabytes(total)} МБ`,
   force?NaN:startupSeconds+netSeconds,force)
 }
 function unpack(bytes){
  return bytes.slice(0,12).arrayBuffer().then(async iv=>
   new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv},secret,await bytes.slice(12).arrayBuffer())]))
 }
 let packed,patch
 const bytesLoaded=(length,hit)=>{
  if(hit)fromCache+=length
  progress(length)
 }
 try{
  if(useCore){
   async function receiveStreet(){
    packed=new Uint8Array(street.length)
    await readPart(street,packed,cache,()=>download(641,street.path),bytesLoaded)
   }
   try{await receiveStreet()}catch(error){
    if(street===classicStreet641)throw error
    street=street===street60?street57:street===street57?street641:classicStreet641
    total=street.length
    packed=null;loaded=0;fromCache=0;shown=0
    lastUpdate=0;samples.length=0;samples.push([performance.now(),0])
    display(0,'Пробуем запасной пакет улиц…',NaN,true)
    performance.mark('pinsk-core-fallback')
    await new Promise(resolve=>setTimeout(resolve,0))
    await receiveStreet()
   }
   performance.mark('pinsk-core-kind',{detail:street===classicStreet641?'classic':'fit'})
  }else{
   const result=await download641(cache,download,bytesLoaded)
   packed=result.packed
   const clear=await unpack(new Blob([result.patch]))
   patch=await new Response(clear.stream().pipeThrough(new DecompressionStream('gzip'))).json()
  }
 }catch{
  fail('Не удалось получить все файлы. Проверьте интернет и продолжите загрузку.')
  if(useCore)el('retry').onclick=()=>{
   try{sessionStorage.setItem(legacyKey,'1')}catch{}
   location.reload()
  }
  return
 }finally{cache?.close()}
 performance.mark('pinsk-cached',{detail:fromCache})
 if(loaded!==total)throw Error()
 progress(0,true)
 performance.mark('pinsk-package')
 performance.mark('pinsk-start-bytes',{detail:total})
 const setupStarted=performance.now()
 const stage=v=>display(v,v<87?'Распаковываем улицу и модель…':'Готовим игровые материалы…',NaN,true)
 const game=await (async()=>{
  const source=new Uint8Array(await crypto.subtle.decrypt(
   {name:'AES-GCM',iv:packed.subarray(0,12)},secret,packed.subarray(12)))
  performance.mark('pinsk-auth')
  stage(81)
  packed.buffer.transfer?.(0)
  let at=0
  const stream=new ReadableStream({
   pull(controller){
    if(at>=source.length){controller.close();return}
    controller.enqueue(source.subarray(at,at+65536))
    at+=65536
   }
  }).pipeThrough(new DecompressionStream('gzip'))
  try{
   return await compact641(useCore?readCore641(stream,street.assetEnd,street.assetCount):read641(stream,patch,base.revision),stage,safe,compactDevice)
  }finally{source.buffer.transfer?.(0)}
 })()
 performance.mark('pinsk-split')
 if(useCore&&(street===street57||street===street60)){
  let dialogue
  const urls=new Map()
  const startDialogue=()=>dialogue??=loadStreetDialogue().catch(()=>{dialogue=null;return null})
  window.pinskPrepareDialogue=startDialogue
  window.pinskDialogue=async name=>{
   if(!/^voice:(near|talk)-/.test(name))return
   const files=await startDialogue()
   if(!files?.[name])return
   if(!urls.has(name))urls.set(name,URL.createObjectURL(files[name]))
   return urls.get(name)
  }
  function loadStreetDialogue(){
   const fallback=()=>import('./dialogue-reader641.js?startup=58')
    .then(({readDialogue})=>readDialogue(secret,AbortSignal.timeout(90000)))
   let worker
   try{worker=new Worker('./dialogue-reader641.js?startup=58',{type:'module'})}
   catch{return fallback()}
   return new Promise((resolve,reject)=>{
    let started=false
    const timer=setTimeout(()=>finish(reject,Error('Dialogue download timed out')),90000)
    const finish=(fn,value)=>{clearTimeout(timer);worker.terminate();fn(value)}
    worker.onmessage=({data})=>{
     if(data.kind==='started')started=true
     else if(data.kind==='loaded')finish(resolve,data.files)
     else finish(reject,Error('Dialogue package unavailable'))
    }
    worker.onerror=event=>{
     event.preventDefault()
     if(started)finish(reject,Error('Dialogue worker failed'))
     else finish(resolve,fallback())
    }
    try{worker.postMessage(secret)}catch{finish(resolve,fallback())}
   })
  }
 }
 const {html}=game
 window.takeCars=()=>{delete window.takeCars;const value=game.cars;delete game.cars;return value}
 const assetBadge=el('asset-progress'),assetLabel=assetBadge.firstElementChild
 let assetHideTimer
 function avatarProgress(phase,percent){
  if(phase==='done'&&assetBadge.hidden)return
  clearTimeout(assetHideTimer)
  if(phase==='hide'){assetBadge.hidden=true;return}
  assetBadge.hidden=false
  assetBadge.dataset.phase=phase
  if(phase==='download'){
   assetBadge.setAttribute('aria-label','Загрузка модели Игорька')
   assetBadge.setAttribute('aria-valuenow',String(percent))
   assetBadge.style.setProperty('--percent',percent)
   assetLabel.textContent=percent+'%'
  }else{
   assetBadge.removeAttribute('aria-valuenow')
   assetBadge.setAttribute('aria-label',phase==='done'?'Модель Игорька готова':'Подготовка модели Игорька')
   assetLabel.textContent=phase==='done'?'✓':'…'
   if(phase==='done')assetHideTimer=setTimeout(()=>{assetBadge.hidden=true},1300)
  }
 }
 async function loadAvatar(entry,signal,showProgress=false){
  let received=0,lastPercent=-1
  const report=count=>{
   if(!showProgress)return
   received+=count
   const percent=Math.min(100,Math.floor(received/entry.length*100))
   if(percent===lastPercent)return
   lastPercent=percent
   avatarProgress('download',percent)
  }
  report(0)
  const preparing=()=>{if(showProgress)avatarProgress('prepare')}
  return readAvatar641(entry,secret,signal,report,preparing)
 }
 const loadRemoteAvatar=()=>loadAvatar(avatar641,AbortSignal.timeout(180000),true).then(bytes=>new Blob([bytes]))
 window.pinskAvatarProgress=phase=>avatarProgress(phase)
 window.takeRig=()=>{
  delete window.takeRig
  const value=safe?null:useCore?loadRemoteAvatar:game.compressed
  delete game.compressed
  return value
 }
 const files={}
 for(const [name,blob] of Object.entries(game.files))files[name]=URL.createObjectURL(blob)
 delete game.files
 window.takeFiles=()=>{delete window.takeFiles;return files}
 display(88,'Готовим ближайшие улицы и графику…',NaN,true)
 await new Promise(resolve=>setTimeout(resolve,100))
 // A renderer killed by the OS cannot fire timers. Detect an interrupted
 // scene build on the next launch in this tab without changing player saves.
 try{sessionStorage.setItem(safeKey+'-building',String(Date.now()))}catch{}
 const frame=document.createElement('iframe')
 let lastStage=performance.now(),highestStage=-1
 const monitor=setInterval(()=>{
  try{
   const msg=frame.contentDocument?.getElementById('err')?.textContent
   if(document.hidden){lastStage=performance.now();return}
   const stalled=performance.now()-lastStage
   if(stalled>8000){
    el('retry').hidden=false
    el('retry').onclick=()=>{if(!retrySafe())location.reload()}
   }
   if(msg||stalled>(safe?40000:20000)){
    clearInterval(monitor)
    frame.remove()
    if(retrySafe())return
    fail(msg?'Браузер не смог запустить графику. Попробуйте ещё раз.':'Подготовка улицы заняла слишком много времени. Попробуйте ещё раз.')
   }
  }catch{}
 },1000)
 frame.title='Пинск · Улица Ленина'
 frame.allow='autoplay'
 const pathFor=id=>id==='16'?'./v623/extra16.bin?v=447dd13940376782915700e0':id==='17'?'./v623/extra17.bin?v=ca7698d83e5c014a6ba7c20c':id==='15'?'./v621/extra15.bin?v=6b95ceaf23d0918e60444875':/^(10|11|12|13|14)$/.test(id)?'./v617/extra'+id+'.bin?v=68e57ce432e173115506ad4b':id==='9'?'./v610/extra9.bin?v=b86bb86fb58ff2b9379ff15a':id==='8'?'./v606/extra8.bin?v=eb8cda78e987ff2772d892d8':'./v604/extra'+id+'.bin?v=3da246d73c9d9a21976cd790'
 const optionalModels=new Set(['2','8','9','15','16','17'])
 const cautious=lowDesktop||android&&(navigator.deviceMemory??4)<=4
 let optionalAfter=Infinity
 function waitForModel(id){
  if(!cautious||!optionalModels.has(id))return
  return new Promise(resolve=>{
   // The 0.83 MB model can use genuine idle time during movement.
   // Larger models still wait for stationary play.
   const ready=()=>!document.hidden&&performance.now()>=optionalAfter&&
    (id==='2'&&!!window.requestIdleCallback||frame.contentWindow?.pinskIdleAssets?.())
   const retry=()=>setTimeout(check,600)
   function check(){
    if(!ready()){retry();return}
    if(window.requestIdleCallback){
     requestIdleCallback(deadline=>{
      if(ready()&&deadline.timeRemaining()>=6)resolve()
      else retry()
     },{timeout:1000})
    }else resolve()
   }
   check()
  })
 }
 window.pinskLazy=makeLazy(pathFor,secret,unpack,undefined,waitForModel)
 window.pinskGraphicsLost=()=>{if(!retrySafe())fail('Браузер потерял графику. Попробуйте снова.')}
 window.pinskLoadingStage=(value,label)=>{
  if(el('load').dataset.failed||el('load').classList.contains('ready'))return
  const now=performance.now()
  if(value>highestStage){
   highestStage=value
   lastStage=now
  }
  const elapsed=(now-setupStarted)/1000
  const setup=value/100
  const estimate=setup>.15?Math.max(startupSeconds,elapsed/setup):startupSeconds
  display(Math.min(100,88+Math.floor(.12*value)),label,compactDevice||safe?NaN:estimate*(1-setup),value<100)
  if(value>=100){
   try{
    if(elapsed>=2&&elapsed<=120)localStorage.setItem(setupKey,String(elapsed))
   }catch{}
   try{sessionStorage.removeItem(safeKey+'-building')}catch{}
   performance.mark('pinsk-control')
   optionalAfter=now+4000
   clearInterval(monitor)
   el('load').classList.add('ready')
   watchUpdates(release,el('update-game'),()=>{
    try{return frame.contentWindow.pinskSaveForUpdate?.()===true}
    catch{return false}
   })
   el('retry').hidden=true
   frame.contentWindow.focus()
  }
 }
 const bridge=`<style>#load{visibility:hidden!important}</style><script>
 window.pinskSafeGraphics=${safe};
 window.pinskRootProfile=${rootProfile};
 window.pinskDialogue=name=>parent.pinskDialogue?.(name);
 window.pinskPrepareDialogue=()=>parent.pinskPrepareDialogue?.();
 document.addEventListener('webglcontextlost',()=>parent.pinskGraphicsLost(),true);
 Object.defineProperty(window,'pinskFiles',{set(){
  Object.defineProperty(window,'pinskFiles',{value:parent.takeFiles(),writable:true,configurable:true})
 },configurable:true})
 Object.defineProperty(window,'pinskStage',{set(fn){
  Object.defineProperty(window,'pinskStage',{value:(value,label)=>{
   fn(value,label);if(!${compactDevice||safe}&&value<100)parent.pinskLoadingStage(value,label)
  },writable:true,configurable:true})
 },configurable:true});
 window.pinskLazy=(id,type)=>parent.pinskLazy(id,type);
 window.pinskSaveForUpdate=()=>typeof saveGame==='function'&&saveGame(saveKey);
 window.pinskIdleAssets=()=>{
  if(typeof restoredGame==='undefined'||!restoredGame||document.hidden)return false;
  return !keys.size&&!mobileMove.x&&!mobileMove.y&&!mobileLook.x&&!mobileLook.y&&
   !strideVelocity.lengthSq()&&!play.drive?.speed
 };
 <\/script>`
 const doctypeEnd='<!doctype html>'.length
 frame.src=URL.createObjectURL(new Blob([html.slice(0,doctypeEnd),bridge,html.slice(doctypeEnd)],{type:'text/html;charset=utf-8'}))
 frame.addEventListener('load',()=>URL.revokeObjectURL(frame.src),{once:true})
 performance.mark('pinsk-frame')
 document.body.prepend(frame)
}
export function startLight641({rootProfile:root=false}={}){
 rootProfile=root
 safeKey=root?'pinsk-root-safe641':'pinsk-light-safe641'
 try{
  const interrupted=Number(sessionStorage.getItem(safeKey+'-building'))
  safe=sessionStorage.getItem(safeKey)==='1'||Date.now()-interrupted<180000
 }catch{}
 return start().catch(()=>fail('Не удалось подготовить игру. Попробуйте снова.'))
}
