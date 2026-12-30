// Apply the release-specific split only after the original package has been authenticated.
import {compact641 as original} from './street-base641.js?startup=5'
export async function compact641(page,stage,safe=false){
 const result=await original(page,stage)
 const lowAndroid=/Android/i.test(navigator.userAgent)
 if(!lowAndroid&&!safe)return result
 const response=await fetch('./street-batches641.json?startup=4',{signal:AbortSignal.timeout(8000)})
 if(!response.ok)throw Error('Street layout unavailable')
 const plan=await response.json()
 const html=await result.html.text(),{start,end,hoisted,chunks}=plan
 const source=html.slice(start,end)
 if(!source.startsWith('const toTrianglesDrawMode=')||html.slice(end,end+9)!=='</script>')throw Error('Unexpected street layout')
 const statements=ranges=>ranges.map(([a,b])=>source.slice(a,b)).join(';\n')
 const code=[statements(hoisted),...chunks.map(statements)]
 function change(before,after){
  const index=code.findIndex(part=>part.includes(before))
  if(index<0||code[index].indexOf(before)!==code[index].lastIndexOf(before)||
   code.slice(index+1).some(part=>part.includes(before)))throw Error('Unexpected startup layout')
  code[index]=code[index].replace(before,after)
 }
 change("function frame(t){","function frame(t){\n if(!window.pinskBootComplete){requestAnimationFrame(frame);return}")
 change("function draw(){",`function drawSafeStreet(){
  // Reuse mapped geometry and textures with stock WebGL1 shaders.
  const materials=window.pinskSafeMaterials??=new WeakMap(),swapped=[];
  scene.traverseVisible(object=>{
   if(!object.isMesh)return;
   const original=object.material;
   const simple=material=>{
    let fallback=materials.get(material);
    if(!fallback){
     fallback=new T.MeshLambertMaterial({
      color:material.color??material.uniforms?.diffuse?.value??0xa5a39b,
      side:material.side,transparent:material.transparent,depthWrite:material.depthWrite,
      alphaTest:material.alphaTest,vertexColors:material.vertexColors
     });
     materials.set(material,fallback)
    }
    const map=material.map?.isTexture?material.map:null;
    if(fallback.map!==map){fallback.needsUpdate=!!fallback.map!==!!map;fallback.map=map}
    fallback.visible=material.visible;fallback.opacity=material.opacity;return fallback
   };
   object.material=Array.isArray(original)?original.map(simple):simple(original);
   swapped.push([object,original])
  });
  try{r.setRenderTarget(null);r.render(scene,cam)}
  finally{for(const [object,material] of swapped)object.material=material}
 }
 function finishLightFrame(){
  if(loadDone||!window.pinskBootComplete)return;
  if(r.getContext().isContextLost())throw Error('WebGL context lost');
  loadDone=true;id('load').classList.add('ready');queueMicrotask(restoreOnStart)
 }
 function draw(){
  if(!window.pinskBootComplete)return;`)
 change(`if(probeReady&&!loadDone){
  if((needsPlayer&&!walker)||window.pendingPeople)window.pinskStage?.(94,'Оживляем Игорька');
  else{
   window.pinskStage?.(100,'Можно играть');
   id('load').classList.add('ready');loadDone=true;queueMicrotask(restoreOnStart)
  }
 }`,"finishLightFrame();")
 change("restoredGame=true;","restoredGame=true;window.pinskSceneryAfter=performance.now()+30000;")
 change("else if(saved.seated&&walker)play.restoreSeat(saved.seatView);","else if(saved.seated)play.restoreSeat(saved.seatView);")
 change("if(probeReady || Object.values(textures).some(t=>!t.image))return;","if(window.pinskSafeGraphics||window.pinskRestrictLighting||!restoredGame||performance.now()<(window.pinskSceneryAfter??Infinity)||probeReady||Object.values(textures).some(t=>!t.image))return;")
 change("const needsPlayer=!!(window.rigDataReady||window.rigData);","const needsPlayer=!window.pinskSafeGraphics&&!!(window.rigDataReady||window.rigData);")
 change(" new Promise(resolve=>setTimeout(resolve,80)).then(()=>prepareRig?prepareRig():rigData)",` const playerButton=document.createElement('button');
 playerButton.type='button';playerButton.textContent='Загрузить модель Игорька';
 id('pause-game').append(playerButton);
 const preparePlayer=()=>{
  playerButton.disabled=true;playerButton.textContent='Загружаем модель Игорька…';
  performance.mark('rig-optional-start');
  Promise.resolve().then(()=>prepareRig?prepareRig():rigData)`)
 change(" }).catch(error=>{id('err').textContent=String(error)});",` }).then(()=>playerButton.remove()).catch(()=>{
  playerButton.textContent='Модель недоступна · вид от первого лица';
  performance.mark('rig-optional-failed')
 });
 };
 playerButton.onclick=preparePlayer;
`)
 change("undefined,()=>document.getElementById('err').textContent='Не загружен материал '+name",`undefined,()=>{
   const fallback=document.createElement('canvas');fallback.width=fallback.height=1;
   const ctx=fallback.getContext('2d');
   if(ctx){
    ctx.fillStyle=/nor_gl/i.test(name)?'#8080ff':name==='sky.jpg'?'#aec2d6':'#a19d92';
    ctx.fillRect(0,0,1,1);t.image=fallback;t.needsUpdate=true
   }
   dirty=true;performance.mark('texture-optional-failed')
 }`)
 change("wet.strength.value=0;captureStreet();",`wet.strength.value=0;captureStreet();
 if(window.pinskSafeGraphics||!probeReady){
  if(!window.pinskSafeGraphics){
   const shadows=r.shadowMap.enabled;
   r.shadowMap.enabled=false;
   try{r.setRenderTarget(null);r.render(scene,cam)}finally{r.shadowMap.enabled=shadows}
  }else drawSafeStreet()
  finishLightFrame();
  dirty=false;return
 }`)
 change("r.shadowMap.enabled=true","window.pinskSafeGraphics||=!r.capabilities.isWebGL2;\nwindow.pinskRestrictLighting=(parent.navigator.deviceMemory??4)<=4||(parent.navigator.hardwareConcurrency??8)<=4;\nr.shadowMap.enabled=!window.pinskSafeGraphics")
 change("r.setPixelRatio(Math.min(devicePixelRatio,1.25,1600/width))","r.setPixelRatio(Math.min(devicePixelRatio,window.pinskSafeGraphics?.85:1.15,1600/width))")

 const splitScript=`(async function(){
 const prototype=THREE.TextureLoader.prototype,load=prototype.load,queued=[]
 let drained=false
 const run=callback=>{try{callback()}catch(e){document.getElementById('err').textContent=String(e)}}
 const pending=fn=>fn&&function(...args){
  const callback=()=>fn.apply(this,args)
  if(drained)run(callback);else queued.push(callback)
 }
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
  if(document.getElementById('err').textContent)throw Error('Street batch failed')
  if(i%5===0)window.pinskStage?.(20+Math.floor(i*40/parts.length),'Собираем ближайшие улицы')
  await new Promise(resolve=>setTimeout(resolve,0))
 }
 }finally{prototype.load=load}
 for(const callback of queued){run(callback);await new Promise(resolve=>setTimeout(resolve,0))}
 drained=true;queued.length=0;window.pinskBootComplete=true;dirty=true
 window.pinskStage?.(90,'Рисуем первый кадр улицы')
 })().catch(e=>{document.getElementById('err').textContent=String(e)})`
 let prefix=html.slice(0,start)
 if(page.skipRig){
  const inline='const stream=new Blob([compressed]).stream()'
  if(!prefix.includes(inline))throw Error('Unexpected avatar loader')
  prefix=prefix.replace(inline,"const archive=typeof compressed==='function'?await compressed():compressed;\n   const stream=new Blob([archive]).stream()")
 }
 result.html=new Blob([prefix,splitScript,html.slice(end)],{type:'text/html;charset=utf-8'})
 return result
}
