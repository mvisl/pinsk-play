// Verified offsets in the authenticated, patched v641 document. Refuse any
// other layout. Only the launch page uses this adapter, never save data.
export async function compact641(page,stage){
 const parts=[],decoder=new TextDecoder('utf-8',{fatal:true})
 const originalAssetEnd=107742570,assetEnd=page.assetEnd??originalAssetEnd
 async function replace(at,expected,replacement){
  if(at>=originalAssetEnd)at+=assetEnd-originalAssetEnd
  parts.push(await page.take(at),replacement)
  if(decoder.decode(await page.take(at+new TextEncoder().encode(expected).length))!==expected)throw Error('Unexpected layout')
 }
 function decode(str){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(str)
  const raw=atob(str),bytes=new Uint8Array(raw.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
  return bytes
 }
 await replace(20234,"const bytes=new Uint8Array(await new Response(stream).arrayBuffer());","const bytes=new Uint8Array(82996852),reader=stream.getReader()\n   let at=0\n   for(;;){\n    const {done,value}=await reader.read()\n    if(done)break\n    bytes.set(value,at);at+=value.byteLength\n   }\n   if(at!==bytes.length)throw Error('Incomplete player')")
 const vehicles=699773,carEnd=7887008
 const stop=7884951
 await replace(vehicles,'const vehicleFiles=','const vehicleFiles=parent.takeCars()')
 const cars=JSON.parse(decoder.decode(await page.take(stop+1)))
 for(const name of Object.keys(cars))cars[name]=decode(cars[name])
 await replace(carEnd,'const bytes=Uint8Array.from(atob(vehicleFiles[name]),c=>c.charCodeAt(0));','const bytes=vehicleFiles[name].slice();')
 // Decode one original chunk at a time. Keep the compressed model in a
 // Blob, outside the HTML parser, and release each encoded string promptly.
 await replace(7887851,"const map=loading.load(url,()=>{URL.revokeObjectURL(url);","const map=loading.load(url,()=>{URL.revokeObjectURL(url);fitTexture(map,index===0?1024:512);")
 const begin=9438101,end=73095321,total=47740008,chunk=1048576
 parts.push(await page.take(begin),'<script>window.rigData=parent.takeRig()</script>')
 let compressed
 if(page.skipRig){
  page.skipRig(begin,end)
 }else{
  let pos=begin
  const rig=[]
  for(let i=0;i<total;i+=chunk){
   const prefix="<script>pinskChunk("+i+",'",suffix="',"+total+");document.currentScript.remove()</script>\n"
   const size=Math.min(total-i,chunk),len=prefix.length+4*Math.ceil(size/3)+suffix.length
   const script=decoder.decode(await page.take(pos+len))
   if(!script.startsWith(prefix)||!script.endsWith(suffix))throw Error('Unexpected rig block')
   const bytes=decode(script.slice(prefix.length,-suffix.length))
   if(bytes.length!==size)throw Error('Incomplete rig')
   rig.push(new Blob([bytes]));pos+=len
   stage(81+Math.floor(5*(i+size)/total))
   if(i>0&&(i/chunk)%8===0)await new Promise(resolve=>setTimeout(resolve,0))
  }
  if(pos!==end)throw Error('Incomplete model')
  compressed=new Blob(rig)
  rig.length=0
 }

 // Incremental split at complete JSON values. Single files are bounded by
 // the largest shipped texture. Keep object URLs alive for return trips.
 const files={},start=73100219,finish=assetEnd
 await replace(start,'{','{}')
 let pending=''
 for(let p=start+1;p<finish-1;p+=524288){
  pending+=decoder.decode(await page.take(Math.min(finish-1,p+524288)),{stream:true})
  const cut=p+524288>=finish-1?pending.length:pending.lastIndexOf('", ')
  if(cut<0)continue
  const section=JSON.parse('{'+(cut===pending.length?pending:pending.slice(0,cut+1))+'}')
  pending=pending.slice(cut+3)
  for(const [name,url] of Object.entries(section)){
   const comma=url.indexOf(',')
   if(!/^data:(image|audio)\/[\w.+-]+;base64$/.test(url.slice(0,comma)))throw Error('Unexpected asset')
   files[name]=new Blob([decode(url.slice(comma+1))],{type:url.slice(5,comma-7)})
  }
 }
 if(Object.keys(files).length!==(page.assetCount??214)||pending)throw Error('Incomplete assets')
 if(decoder.decode(await page.take(finish))!=='}')throw Error('Incomplete table')
 stage(87)
 await replace(107883071,"const {scene:body,animations}=await new GLTFLoader().parseAsync(bytes.buffer,'');","const {scene:body,animations}=await new GLTFLoader().parseAsync(bytes.buffer,'');\n const seen=new Set();\n body.traverse(node=>{\n  if(!node.isMesh)return;\n  for(const m of [].concat(node.material))for(const t of Object.values(m)){\n   if(!t?.isTexture||seen.has(t.source))continue;\n   seen.add(t.source);\n   fitTexture(t,t===m.map?2048:1024);\n  }\n });")
 await replace(107950229,"const T=","performance.mark('scene-start');\nwindow.pinskStage?.(3,'Готовим ближайшие улицы');\nconst T=")
 await replace(107950307,'new T.WebGLRenderer({antialias:true})','new T.WebGLRenderer({antialias:false})')
 await replace(107951140,"function texture(name){","function fitTexture(t,limit){\n const img=t.image;\n if(!img?.width||!img?.height||img.data)return;\n const scale=limit/Math.max(img.width,img.height);\n if(scale>=1)return;\n const small=document.createElement('canvas');\n small.width=Math.max(1,Math.round(img.width*scale));small.height=Math.max(1,Math.round(img.height*scale));\n const ctx=small.getContext('2d');\n if(!ctx)return;\n ctx.drawImage(img,0,0,small.width,small.height);\n t.image=small;t.needsUpdate=true;\n}\nfunction texture(name){")
 await replace(107951165,"const t=loading.load(window.pinskFiles?.[name]||'materials/'+name,()=>{","const t=loading.load(window.pinskFiles?.[name]||'materials/'+name,()=>{fitTexture(t,name==='sky.jpg'?2048:name.startsWith('pbr_')?512:1024);")
 await replace(107953018,'sun.shadow.mapSize.set(4096,4096)','sun.shadow.mapSize.set(1536,1536)')
 await replace(107956803,"function shape(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){","// Temporary poses for static instances. These are never drawn or animated\n// individually. Keep the actual scene graph for emitters and shared props.\nconst turnX=new T.Vector3(1,0,0),turnY=new T.Vector3(0,1,0),turnZ=new T.Vector3(0,0,1);\nconst turnStep=new T.Quaternion(),initialEuler=new T.Euler();\nclass InstancePose{\n constructor(parent,x,y,z,w,h,d,rx,ry,rz){\n  this.parent=parent;\n  this.position=new T.Vector3().set(x,y,z);\n  this.scale=new T.Vector3().set(w,h,d);\n  this.quaternion=new T.Quaternion().setFromEuler(initialEuler.set(rx,ry,rz));\n  this.userData={};\n }\n get rotation(){\n  if(!this.angles){\n   const q=this.quaternion,e=this.angles=new T.Euler().setFromQuaternion(q);\n   e._onChange(()=>q.setFromEuler(e,false));\n   q._onChange(()=>e.setFromQuaternion(q,undefined,false))\n  }\n  return this.angles\n }\n rotateX(a){this.quaternion.multiply(turnStep.setFromAxisAngle(turnX,a));return this}\n rotateY(a){this.quaternion.multiply(turnStep.setFromAxisAngle(turnY,a));return this}\n rotateZ(a){this.quaternion.multiply(turnStep.setFromAxisAngle(turnZ,a));return this}\n updateMatrix(){(this.matrix??=new T.Matrix4()).compose(this.position,this.quaternion,this.scale)}\n updateWorldMatrix(){this.parent.updateWorldMatrix(true,false)}\n getWorldPosition(target){this.updateWorldMatrix();return target.setFromMatrixPosition(this.matrixWorld)}\n get matrixWorld(){\n  if(!this.parent)return this.matrix;\n  this.updateMatrix();\n  return this.matrix.premultiply(this.parent.matrixWorld)\n }\n removeFromParent(){this.parent=null}\n}\nfunction shape(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){")
 await replace(107957320,"const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);root.add(o);","let o;\n if(atSquare||displayEmitter){\n  o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);root.add(o)\n }else o=new InstancePose(root,x,y,z,w,h,d,rx,ry,rz);")
 await replace(108311143,"if(detail)return linden(x,z,size,wellId);","if(detail&&!wellId&&Math.abs(x)>12)return vistaCrown(x,z,size);if(detail)return linden(x,z,size,wellId);")
 await replace(108495518,"const canopyMask=new T.WebGLRenderTarget(1024,3072,","const canopyMask=new T.WebGLRenderTarget(512,1536,")
 await replace(108513847,'sun.shadow.mapSize.set(3072,3072)','sun.shadow.mapSize.set(1024,1024)')
 await replace(108515514,"function captureStreet(){\n if(probeReady || Object.values(textures).some(t=>!t.image))return;\n window.pinskStage?.(88,'\u041d\u0430\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u0435\u043c \u0441\u0432\u0435\u0442 \u0438 \u043e\u0442\u0440\u0430\u0436\u0435\u043d\u0438\u044f');\n prepareDaylight();\n probeReady=true;\n","function captureStreet(){\n if(probeReady || Object.values(textures).some(t=>!t.image))return;\n window.pinskStage?.(88,'\u041d\u0430\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u0435\u043c \u0441\u0432\u0435\u0442 \u0438 \u043e\u0442\u0440\u0430\u0436\u0435\u043d\u0438\u044f');\n prepareDaylight();\n probeReady=true;\n if(lowStartup){\n  junctionProbe.value=daylight.texture;\n  opalStreet.value=daylight.texture;\n  pane.envMap=daylight.texture;\n  queueStreetProbes();\n }else finishStreetProbes();\n}\nconst lowStartup=/Android/i.test(navigator.userAgent)&&(parent.navigator.deviceMemory??4)<=8;\nfunction queueStreetProbes(){\n const run=()=>{\n  if(!restoredGame||document.hidden||keys.size||mobileMove.x||mobileMove.y||Math.hypot(x-10,z+zone.door)>18){\n   setTimeout(run,1000);\n   return;\n  }\n  performance.mark('near-probes-start');\n  finishStreetProbes();\n  performance.mark('near-probes-end');\n  dirty=true;\n };\n setTimeout(run,1800);\n}\nfunction finishStreetProbes(){\n")
 await replace(108519391,"function prepareDaylight(){","function prepareDaylight(){\n performance.mark('daylight-start');")
 await replace(108520803,"new T.WebGLCubeRenderTarget(768,","new T.WebGLCubeRenderTarget(256,")
 await replace(108521170," scene.environment=scene.background=cubeTarget.texture"," scene.environment=scene.background=cubeTarget.texture;\n performance.mark('daylight-end');")
 await replace(108523862,"new T.WebGLRenderTarget(1,1,{samples:2,type:hdr","new T.WebGLRenderTarget(1,1,{samples:0,type:hdr")
 await replace(108549112,'r.setPixelRatio(Math.min(devicePixelRatio,1.5,2200/width))','r.setPixelRatio(Math.min(devicePixelRatio,1.25,1600/width))')
 await replace(108560990,"window.pinskStage?.(62","performance.mark('scene-built');\nwindow.pinskStage?.(62")
 await replace(108561208,"Promise.resolve().then(()=>prepareRig?prepareRig():rigData)","new Promise(resolve=>setTimeout(resolve,80)).then(()=>prepareRig?prepareRig():rigData)")
 await replace(108561268,"then(data=>loadWalker(data,","then(data=>(performance.mark('rig-inflated'),loadWalker(data,")
 await replace(108561621," })).then(w=>{"," }))).then(w=>{\n  performance.mark('rig-ready');")
 await replace(108597860,"function draw(){","function draw(){\n if(!performance.getEntriesByName('first-render').length)performance.mark('first-render');")
 await replace(108605735,"const saveKey='pinsk.save.v1'","const saveKey=new URLSearchParams(parent.location.search).get('family')==='2'?'pinsk.light.family2.v1':'pinsk.save.v1'")
 // v641 announces 100% before restoring the saved position. The bridge
 // waits for the restored view and checks for a blocking error instead.
 await replace(108608656,'restoredGame=true;',`restoredGame=true;
 if(saved){play.tick(0,0);draw()}
 if(r.getContext().isContextLost())throw Error('WebGL context lost');
 if(!id('err').textContent)parent.pinskLoadingStage(100,'Можно играть');`)
 parts.push(await page.finish())
 return {files,cars,compressed,html:new Blob(parts,{type:'text/html;charset=utf-8'})}
}
