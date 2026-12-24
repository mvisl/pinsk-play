// Encrypted parts can be staged while the old game is still running.
const cachePrefix='pinsk-play-update-'
async function updateCache(version){
 try{return await caches.open(cachePrefix+version)}
 catch{return null}
}
export async function stagedResponse(version,path){
 const url=new URL(path,location.href)
 try{
  const cache=await updateCache(version)
  const response=await cache?.match(url.href)
  if(response)return response
 }catch{}
 return fetch(url,url.searchParams.has('v')?{cache:'force-cache'}:undefined)
}
// Keep authenticated base parts across reloads and small updates.
export async function rememberBaseParts(base,parts){
 try{
  const cache=await updateCache(base.version)
  if(!cache)return
  for(const [i,part] of parts.entries()){
   const url=new URL('./v'+base.version+'/part'+i+'.bin',location.href)
   url.searchParams.set('v',base.revision)
   if(!await cache.match(url.href))await cache.put(url.href,new Response(part))
  }
 }catch{/* The browser may deny storage or evict these files. */}
}
export function updateLevel(current,{version,level}){
 if(level==='critical'||version-current>=3)return 'critical'
 if(level==='important'||version-current>=2)return 'important'
 return 'normal'
}
function validRelease(release,current){
 return Number.isSafeInteger(release.version)&&release.version>current&&
  Number.isSafeInteger(release.parts)&&release.parts>0&&release.parts<=40&&
  Number.isSafeInteger(release.bytes)&&release.bytes>0&&
  /^[a-f0-9]{24}$/.test(release.revision)
}
async function prepare(release,report){
 const cache=await updateCache(release.version)
 let nextPart=0,bytes=0,last=0
 const started=performance.now()
 function add(count){
  bytes+=count
  const now=performance.now(),elapsed=(now-started)/1000
  if(now-last>=300){
   last=now
   report(Math.min(99,Math.floor(bytes/release.bytes*100)),
    elapsed>=1.5&&bytes>0?(release.bytes-bytes)*elapsed/bytes:NaN)
  }
 }
 async function download(){
  while(nextPart<release.parts){
   const i=nextPart++
   const url=new URL('./v'+release.version+'/part'+i+'.bin',location.href)
   url.searchParams.set('v',release.revision)
   const existing=await cache?.match(url.href)
   const response=existing||await fetch(url,{cache:'no-store'})
   if(!response.ok)throw Error('Download failed')
   const store=cache&&!existing?cache.put(url.href,response.clone()).catch(()=>{}):null
   if(response.body){
    const reader=response.body.getReader()
    for(;;){
     const {done,value}=await reader.read()
     if(done)break
     add(value.byteLength)
    }
   }else add((await response.blob()).size)
   await store
  }
 }
 const results=await Promise.allSettled(Array.from({length:Math.min(3,release.parts)},download))
 const failure=results.find(result=>result.status==='rejected')
 if(failure||bytes!==release.bytes){
  try{await caches.delete(cachePrefix+release.version)}catch{}
  throw failure?.reason??Error('Incomplete update')
 }
 try{
  const keys=await caches.keys()
  const keep=new Set([cachePrefix+release.version]);
  if(Number.isSafeInteger(release.base)&&release.base>0&&release.base<release.version)keep.add(cachePrefix+release.base);
  await Promise.all(keys.filter(key=>key.startsWith(cachePrefix)&&!keep.has(key)).map(key=>caches.delete(key)))
 }catch{}
}
export function watchUpdates(current,button,save){
 const label=button.querySelector('span'),meter=button.querySelector('progress')
 let available=null,checking=false,lastCheck=0,busy=false
 async function check(){
  if(busy||checking||document.hidden||Date.now()-lastCheck<15000)return
  checking=true;lastCheck=Date.now()
  try{
   const url=new URL('./release.json',location.href)
   url.searchParams.set('check',String(lastCheck))
   const response=await fetch(url,{cache:'no-store'})
   if(!response.ok)return
   const manifest=await response.json()
   if(!validRelease(manifest,current))return
   available=manifest
   button.dataset.level=updateLevel(current,manifest)
   label.textContent='Обновить игру'
   button.hidden=false
  }catch{
   // A missed check should leave the current game playable.
  }finally{checking=false}
 }
 button.onclick=async()=>{
  if(!available||busy)return
  busy=true;button.disabled=true;meter.hidden=false;meter.value=0
  label.textContent='Загружаем обновление · 0%'
  const release=available
  try{
   await prepare(release,(percent,seconds)=>{
    meter.value=percent
    const time=Number.isFinite(seconds)?' · ≈ '+Math.max(1,Math.ceil(seconds))+' с':''
    label.textContent='Обновление · '+percent+'%'+time
   })
   meter.value=100
   if(!save()){
    label.textContent='Не удалось сохранить · Повторить'
    return
   }
   label.textContent='Обновление · 100%'
   const url=new URL(location.href)
   url.searchParams.set('release',String(release.version))
   location.replace(url)
  }catch{
   label.textContent='Загрузка прервалась · Повторить'
  }finally{
   busy=false;button.disabled=false;meter.hidden=true
  }
 }
 check()
 setInterval(check,75000)
 document.addEventListener('visibilitychange',check)
}
