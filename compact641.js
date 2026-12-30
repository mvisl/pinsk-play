// Apply the release-specific split only after the original package has been authenticated.
import {compact641 as original} from './street-base641.js?startup=4'
export async function compact641(page,stage){
 const result=await original(page,stage)
 const lowAndroid=/Android/i.test(navigator.userAgent)&&(navigator.deviceMemory??4)<=8
 if(!lowAndroid)return result
 let plan
 try{
  const response=await fetch('./street-batches641.json?startup=4',{signal:AbortSignal.timeout(8000)})
  if(!response.ok)return result
  plan=await response.json()
 }catch{return result}
 const html=await result.html.text(),{start,end,hoisted,chunks}=plan
 const source=html.slice(start,end)
 if(!source.startsWith('const toTrianglesDrawMode=')||html.slice(end,end+9)!=='</script>')return result
 const statements=ranges=>ranges.map(([a,b])=>source.slice(a,b)).join(';\n')
 const code=[statements(hoisted),...chunks.map(statements)]
 const splitScript=`(async function(){
 const prototype=THREE.TextureLoader.prototype,load=prototype.load,queued=[]
 const pending=fn=>fn&&function(...args){queued.push(()=>fn.apply(this,args))}
 prototype.load=function(url,onLoad,onProgress,onError){
  return load.call(this,url,pending(onLoad),onProgress,pending(onError))
 };
 try {
 const parts=${JSON.stringify(code).replace(/</g,'\\u003c')};
 for(let i=0;i<parts.length;i++){
  const part=document.createElement('script')
  part.text=parts[i]
  document.head.append(part)
  part.remove()
  if(i%5===0)window.pinskStage?.(20+Math.floor(i*40/parts.length),'Собираем ближайшие улицы')
  await new Promise(resolve=>setTimeout(resolve,0))
 }
 }finally{prototype.load=load}
 for(const callback of queued){callback();await new Promise(resolve=>setTimeout(resolve,0))}
 })().catch(e=>{document.getElementById('err').textContent=String(e)})`
 result.html=new Blob([html.slice(0,start),splitScript,html.slice(end)],{type:'text/html;charset=utf-8'})
 return result
}
