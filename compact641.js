// Apply the release-specific split only after the original package has been authenticated.
import {compact641 as original} from './street-base641.js?startup=57'
export async function compact641(page,stage,safe=false,compactDevice=/Android/i.test(navigator.userAgent)){
 const result=await original(page,stage)
 if(!compactDevice&&!safe)return result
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
 change("const lowStartup=/Android/i.test(navigator.userAgent)&&(parent.navigator.deviceMemory??4)<=8;",
  "const lowStartup=(parent.navigator.deviceMemory??4)<=8;")
 change("const saveKey=new URLSearchParams(parent.location.search).get('family')==='2'",
  "const saveKey=!window.pinskRootProfile&&new URLSearchParams(parent.location.search).get('family')==='2'")
 change("function frame(t){",`
 var renderScales=[1,.85,.70,.55];
 let renderLevel=window.pinskRestrictLighting||window.pinskSafeGraphics?
  ((parent.navigator.deviceMemory??4)<=2?2:1):0;
 let renderSamples=[],renderSampleStart=0,renderCooldown=0;
 let slowWindows=0,fastWindows=0;
 function updateRenderBudget(t,elapsed){
  const active=restoredGame&&!document.hidden&&!pauseGame.open&&!mapPanel.open&&
   (keys.size||mobileMove.x||mobileMove.y||mobileLook.x||mobileLook.y||strideVelocity.lengthSq()||play.drive?.speed);
  // Avoid reallocating while the player makes short pauses between swipes.
  if(active||!restoredGame||document.hidden||pauseGame.open||mapPanel.open){
   window.pinskIdleStart=t;
   if(window.pinskStill){window.pinskStill=false;size()}
  }else if(!window.pinskStill&&t-(window.pinskIdleStart??=t)>1600&&renderLevel<3&&
           !window.pinskSafeGraphics&&innerWidth*innerHeight<=520000){
   window.pinskStill=true;size()
  }
  if(!active||t<renderCooldown||elapsed>5000){
   renderSamples.length=0;renderSampleStart=0;slowWindows=fastWindows=0;
   return
  }
  if(elapsed<=0)return;
  if(!renderSampleStart)renderSampleStart=t;
  renderSamples.push(elapsed);
  if(t-renderSampleStart<1600||renderSamples.length<4)return;
  const ordered=renderSamples.sort((a,b)=>a-b);
  const median=ordered[Math.floor(ordered.length*.5)];
  const p90=ordered[Math.floor((ordered.length-1)*.9)];
  slowWindows=median>31||p90>50?slowWindows+1:0;
  fastWindows=median<20&&p90<24?fastWindows+1:0;
  renderSamples=[];renderSampleStart=t;
  const next=(slowWindows>=2||median>55)?Math.min(renderScales.length-1,renderLevel+1):
   fastWindows>=3?Math.max(0,renderLevel-1):renderLevel;
  if(next===renderLevel)return;
  renderLevel=next;renderCooldown=t+2200;slowWindows=fastWindows=0;
  size();
  if(performance.getEntriesByName('pinsk-render-scale').length>=16)performance.clearMarks('pinsk-render-scale');
  performance.mark('pinsk-render-scale',{detail:{
   level:renderLevel,ratio:r.getPixelRatio(),pixels:r.domElement.width*r.domElement.height
  }})
 }
 function frame(t){
  if(!window.pinskBootComplete){requestAnimationFrame(frame);return}
  updateRenderBudget(t,t-last);
  updatePlayerLevel(t,t-last);`)

 // Resize on decode, before the GPU can see the source image. Only the
 // notifications wait for the declarations in later street batches.
 change("()=>{fitTexture(t,name==='sky.jpg'?2048:name.startsWith('pbr_')?512:1024);","()=>{")
 change("if(Object.values(textures).every(m=>m.image))draw();","")
 change("t.anisotropy=Math.min(12,r.capabilities.getMaxAnisotropy())","t.anisotropy=Math.min(window.pinskRestrictLighting?4:12,r.capabilities.getMaxAnisotropy())")
 change("function draw(){",`function drawSafeStreet(){
  // Reuse mapped geometry and textures with stock WebGL1 shaders.
  const materials=window.pinskSafeMaterials??=new WeakMap(),swapped=[];
  scene.traverseVisible(object=>{
   if(!object.isMesh)return;
   const original=object.material;
   const bronze=object.name==='pinchuk-casting';
   const simple=material=>{
    let fallback=materials.get(material);
    if(!fallback){
     fallback=new T.MeshLambertMaterial({
      color:bronze?0x79593f:material.color??material.uniforms?.diffuse?.value??0xa5a39b,
      side:material.side,transparent:material.transparent,depthWrite:material.depthWrite,
      alphaTest:material.alphaTest,vertexColors:material.vertexColors
     });
     materials.set(material,fallback)
    }
    const map=!bronze&&material.map?.isTexture?material.map:null;
    if(fallback.map!==map){fallback.needsUpdate=!!fallback.map!==!!map;fallback.map=map}
    fallback.visible=material.visible;fallback.opacity=material.opacity;return fallback
   };
   object.material=Array.isArray(original)?original.map(simple):simple(original);
   swapped.push([object,original])
  });
  // Draw the existing reduced meshes in the safety renderer. They keep
  // instances and silhouettes while reducing tessellation on software GL.
  const reduced=window.pinskSafeMeshCache??=reflectionMeshes.filter(({original,proxy})=>
   !original.attributes.color||!!proxy.attributes.color);
  for(const {mesh,proxy} of reduced)mesh.geometry=proxy;
  const figure=window.pinskSafeFigure??=scene.getObjectByName('pinchuk-casting');
  const original=figure?.geometry;
  const estimate=window.pinskSculpturePosition??=new T.Vector3();
  if(figure?.userData.safeGeometry){
   if(!original.boundingSphere)original.computeBoundingSphere();
   figure.localToWorld(estimate.copy(original.boundingSphere.center));
   const distance=estimate.distanceTo(cam.position);
   const pixels=original.boundingSphere.radius*cam.projectionMatrix.elements[5]*r.domElement.height/
    Math.max(distance,.1);
   const cutoff=figure.userData.safeCoarse?140:110;
   figure.userData.safeCoarse=pixels<cutoff;
   if(figure.userData.safeCoarse)figure.geometry=figure.userData.safeGeometry
  }
  try{r.setRenderTarget(null);r.render(scene,cam)}
  finally{
   if(figure)figure.geometry=original;
   for(const {mesh,original} of reduced)mesh.geometry=original;
   for(const [object,material] of swapped)object.material=material
  }
 }
 function finishLightFrame(){
  if(loadDone||!window.pinskBootComplete)return;
  if(r.getContext().isContextLost())throw Error('WebGL context lost');
  performance.mark('pinsk-first-drawn');
  parent.pinskLoadingStage(96,'Восстанавливаем позицию');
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
 change(" prepareDaylight();\n probeReady=true;",` if(!warmStreetLighting())return;
 probeReady=true;`)
 change("function captureStreet(){",`
 let streetWarmup;
 function collectLightVariants(known,knownMirrors){
   const groups=[],mirrorGroups=[];
   const frustum=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   );
   const mirrorFrusta=mirrors.map(m=>{
    const camera=cam.clone();
    camera.position.x=20*m.side-cam.position.x;
    camera.rotation.set(cam.rotation.x,-cam.rotation.y,0,'YXZ');
    camera.fov=2*Math.atan(1.09*Math.tan(cam.fov*pi/360))*180/pi;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return new T.Frustum().setFromProjectionMatrix(
     new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    );
   });
   function collect(object,actor=false){
    if(!object.material||!object.layers.test(cam.layers))return;
    const cull=!actor&&object.isMesh&&object.frustumCulled;
    const main=!cull||frustum.intersectsObject(object);
    const reflected=!cull||mirrorFrusta.some(view=>view.intersectsObject(object));
    if(!main&&!reflected)return;
    const layout=object.geometry?.attributes||{};
    const kind=Object.keys(layout).join(',')+':'+
     [object.isSkinnedMesh,object.isInstancedMesh,!!object.instanceColor,
      object.isPoints,object.isLine,object.isSprite,!!object.morphTargetInfluences,object.receiveShadow].join(',');
    function add(batch,known){
     const variants=[].concat(object.material).filter(material=>{
      const key=material.id+':'+kind;
      if(known.has(key))return false;
      known.add(key);return true;
     });
     if(variants.length)batch.push(Object.assign(Object.create(object),{material:variants}));
    }
    if(main)add(groups,known);
    if(reflected)add(mirrorGroups,knownMirrors);
   }
   scene.traverseVisible(object=>collect(object));
   walker?.root.traverse(object=>collect(object,true));
   return {groups,mirrorGroups};
 }
 function warmStreetLighting(){
  const gl=r.getContext();
  if(!streetWarmup){
   performance.mark('pinsk-qa-daylight-start');
   const oldEnvironment=scene.environment,oldBackground=scene.background;
   try{prepareDaylight()}finally{
    scene.environment=oldEnvironment;
    scene.background=oldBackground;
   }
   performance.mark('pinsk-qa-daylight-end');
   if(!r.extensions.has('KHR_parallel_shader_compile')){
    scene.environment=scene.background=daylight.texture;
    return true;
   }
   const mirrorTarget=new T.WebGLRenderTarget(1,1,{type:mirrors[0].target.texture.type});
   mirrorTarget.texture.colorSpace=mirrors[0].target.texture.colorSpace;
   const known=new Set(),knownMirrors=new Set();
   streetWarmup={...collectLightVariants(known,knownMirrors),known,knownMirrors,
    eye:cam.position.clone(),view:cam.quaternion.clone(),actor:walker,mirrorTarget,empty:new T.Scene(),
    next:0,programs:new Set(),pending:[],resumeAt:0};
   performance.mark('pinsk-qa-warm-start');
  }
  const warm=streetWarmup;
  if(gl.isContextLost())return false;
  const now=performance.now();
  if(now<warm.resumeAt||warm.pending.length&&now-warm.lastBatch<450&&
   warm.pending.some(program=>!program.isReady())){
   requestAnimationFrame(()=>{dirty=true});
   return false;
  }
  warm.pending=[];
  const main=warm.next<warm.groups.length;
  const limit=warm.groups.length+(main?0:warm.mirrorGroups.length);
  if(warm.next<limit){
   const start=performance.now(),target=r.getRenderTarget(),environment=scene.environment;
   const clip=r.clippingPlanes,firstProgram=r.info.programs.length;
   try{
    scene.environment=daylight.texture;
    r.setRenderTarget(main?renderTarget:warm.mirrorTarget);
    if(!main){
     r.clippingPlanes=[mirrors[0].plane];
     // r160 initializes the global clipping count during render, not compile.
     r.render(warm.empty,cam);
    }
    do{
     const object=main?warm.groups[warm.next]:warm.mirrorGroups[warm.next-warm.groups.length];
     warm.next++;
     r.compile({traverse:visit=>visit(object),traverseVisible:()=>{}},cam,scene);
    }while(warm.next<limit&&performance.now()-start<2&&r.info.programs.length===firstProgram);
    warm.pending=r.info.programs.slice(firstProgram);
    for(const program of warm.pending)warm.programs.add(program);
    warm.lastBatch=performance.now();
    warm.resumeAt=warm.lastBatch+(warm.pending.length?28:0);
   }finally{
    r.clippingPlanes=clip;
    r.setRenderTarget(target);
    scene.environment=environment;
   }
   requestAnimationFrame(()=>{dirty=true});
   return false;
  }
  if(performance.now()-warm.lastBatch<1800&&[...warm.programs].some(program=>!program.isReady())){
   requestAnimationFrame(()=>{dirty=true});
   return false;
  }
  // A walking player may be looking at a different block by the time
  // the first batch finishes. Compile the newly visible variants too.
  if(warm.actor!==walker||warm.eye.distanceToSquared(cam.position)>4||warm.view.angleTo(cam.quaternion)>.15){
   warm.actor=walker;
   warm.eye.copy(cam.position);warm.view.copy(cam.quaternion);
   const visible=collectLightVariants(warm.known,warm.knownMirrors);
   if(visible.groups.length||visible.mirrorGroups.length){
    Object.assign(warm,visible,{next:0});
    performance.mark('pinsk-qa-warm-view-changed',{detail:visible.groups.length+visible.mirrorGroups.length});
    requestAnimationFrame(()=>{dirty=true});
    return false;
   }
  }
  performance.mark('pinsk-qa-warm-end');
  warm.mirrorTarget.dispose();
  scene.environment=scene.background=daylight.texture;
  streetWarmup=null;
  return true;
 }
 function captureStreet(){`)
 change("  camera.update(r,scene);\n  const junction=","  performance.mark('pinsk-qa-street-cube-start');camera.update(r,scene);performance.mark('pinsk-qa-street-cube-end');\n  const junction=")
 change("  roadside.update(r,scene);\n  junctionProbe.value=","  performance.mark('pinsk-qa-junction-cube-start');roadside.update(r,scene);performance.mark('pinsk-qa-junction-cube-end');\n  junctionProbe.value=")
 change("  try{counter.update(r,scene)}finally{front.material.visible=true}","  try{performance.mark('pinsk-qa-room-cube-start');counter.update(r,scene);performance.mark('pinsk-qa-room-cube-end')}finally{front.material.visible=true}")
 change("  probe.update(r,scene)\n }finally{figure.visible=showFigure;","  performance.mark('pinsk-qa-monument-cube-start');probe.update(r,scene);performance.mark('pinsk-qa-monument-cube-end')\n }finally{figure.visible=showFigure;")
 change('r.setRenderTarget(probe);r.render(scene,cam);',`const draw=r.renderBufferDirect;
   performance.mark('pinsk-qa-solid-shadow-start');
   r.renderBufferDirect=function(view,...args){
    // The probe needs its shadow atlas only. Use the renderer's normal
    // shadow state but skip colour submissions from the eye camera.
    if(view!==cam)return draw.call(this,view,...args);
   };
   try{r.setRenderTarget(probe);r.render(scene,cam)}
   finally{r.renderBufferDirect=draw}
   performance.mark('pinsk-qa-solid-shadow-end');`);
 change(`  reflectWindows();reflectPaving();
  reflectDining(openness);
  if(openness&&probeReady)reflectSwing();
  reflectCafeFloor();reflectCase()`,`  if(pinskLightingFrames>=7){
   reflectWindows();reflectPaving();
   reflectDining(openness);
   if(openness&&probeReady)reflectSwing();
   reflectCafeFloor();reflectCase();
  }else{
   const initialize=[
    reflectWindows,reflectPaving,()=>reflectDining(openness),
    ()=>{if(openness&&probeReady)reflectSwing()},
    reflectCafeFloor,reflectCase
   ];
   performance.mark('pinsk-qa-reflection-'+pinskLightingFrames+'-start');
   initialize[pinskLightingFrames-1]();
   performance.mark('pinsk-qa-reflection-'+pinskLightingFrames+'-end');
  }`)
 change("for(const crown of playerCrowns)crown.update(cam);",`
 const constrained=window.pinskRestrictLighting||window.pinskSafeGraphics;
 const starting=constrained&&(!window.pinskInteractiveAt||performance.now()-window.pinskInteractiveAt<1200);
 const crownDetail=window.pinskSafeGraphics||starting?0:renderLevel>=2?.38:renderLevel===1?.72:1;
 if(constrained){
  for(const bed of gardenLevels)bed.levels[1].distance=starting?4:renderLevel>=2?6:renderLevel===1?9:13;
 }
 for(const crown of playerCrowns){
  const middle=crown.levels[1];
  const normalDistance=crown.userData.normalDetailDistance??=middle.distance;
  middle.distance=normalDistance*crownDetail;
  crown.update(cam)
 }`)
 change("let probeReady=false;","let probeReady=false,pinskLightingFrames=0;")
 change("  updateCanopy();captureReflections(openness)","  if(pinskLightingFrames<8)performance.mark('pinsk-qa-canopy-start');\n  if(pinskLightingFrames>=7)updateCanopy();\n  if(pinskLightingFrames<8)performance.mark('pinsk-qa-reflections-start');\n  if(pinskLightingFrames>=1)captureReflections(openness);\n  if(pinskLightingFrames<8)performance.mark('pinsk-qa-reflections-end');")
 change(" try{r.setRenderTarget(renderTarget);r.render(scene,cam)}finally{"," if(pinskLightingFrames<8)performance.mark('pinsk-qa-lit-render-start');\n try{r.setRenderTarget(renderTarget);r.render(scene,cam)}finally{\n  if(pinskLightingFrames<8)performance.mark('pinsk-qa-lit-render-end');\n  if(pinskLightingFrames<8){pinskLightingFrames++;requestAnimationFrame(()=>{dirty=true})}")
 change("restoredGame=true;","restoredGame=true;window.pinskSceneryAfter=performance.now()+30000;playerAfter=performance.now()+4000;")
 change("else if(saved.seated&&walker)play.restoreSeat(saved.seatView);","else if(saved.seated)play.restoreSeat(saved.seatView);")
 change("if(probeReady || Object.values(textures).some(t=>!t.image))return;","if(window.pinskSafeGraphics||window.pinskRestrictLighting||!restoredGame||performance.now()<(window.pinskSceneryAfter??Infinity)||probeReady||Object.values(textures).some(t=>!t.image))return;")
 change("const needsPlayer=!!(window.rigDataReady||window.rigData);","const needsPlayer=!window.pinskSafeGraphics&&!!(window.rigDataReady||window.rigData);")
 change("entranceLight,shade){","entranceLight,shade,attached=true){")
 change(" const {scene:body,animations}=await new GLTFLoader().parseAsync(bytes.buffer,'');"," performance.mark('pinsk-qa-rig-parse-start');\n const {scene:body,animations}=await new GLTFLoader().parseAsync(bytes.buffer,'');\n performance.mark('pinsk-qa-rig-parse-end');\n const ownedTextures=new Set();\n body.traverse(object=>{\n  for(const material of [].concat(object.material||[]))\n   for(const value of Object.values(material))if(value?.isTexture)ownedTextures.add(value)\n });")
 change(" const standing=new T.AnimationMixer(body);","\n const yieldWalkerPreparation=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));\n if(!attached)await yieldWalkerPreparation();\n const standing=new T.AnimationMixer(body);")
 change(" const mixer=new T.AnimationMixer(body);"," if(!attached)await yieldWalkerPreparation();\n const mixer=new T.AnimationMixer(body);")
 change(" const speeds=[0,groundSpeed('Walk',1.25),groundSpeed('Run',3.3)];"," const walkPace=groundSpeed('Walk',1.25);\n if(!attached)await yieldWalkerPreparation();\n const runPace=groundSpeed('Run',3.3);\n if(!attached)await yieldWalkerPreparation();\n const speeds=[0,walkPace,runPace];")
 change(" const fabric=[];"," if(!attached)await yieldWalkerPreparation();\n const fabric=[];")
 change(` if(fabric.length){
  // Probe small cavities`,` let seamSlice=performance.now();
 if(fabric.length){
  // Probe small cavities`)
 change(`     const w=x*n.getX(i)+y*n.getY(i)+z*n.getZ(i);`,`     if(!attached&&i%1024===0&&performance.now()-seamSlice>=4){
      await yieldWalkerPreparation();seamSlice=performance.now()
     }
     const w=x*n.getX(i)+y*n.getY(i)+z*n.getZ(i);`)
 change(" const materials=new Set();\n body.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())materials.add(m)});"," const materials=new Set();\n // Imported head parts can be authored around their own origin. Compare\n // bind vertices in a common coordinate system before deformations.\n body.updateMatrixWorld(true);\n const toBody=body.matrixWorld.clone().invert();\n const restFrames=new WeakMap();\n body.traverse(o=>{\n  if(!o.isMesh)return;\n  for(const material of [o.material].flat())materials.add(material);\n  const frame=new T.Matrix4().multiplyMatrices(toBody,o.matrixWorld).elements;\n  const vertical=[frame[1],frame[5],frame[9],frame[13]];\n  const prior=restFrames.get(o.geometry);\n  if(prior&&prior.some((value,index)=>Math.abs(value-vertical[index])>1e-7))\n   o.geometry=o.geometry.clone();\n  const {position}=o.geometry.attributes;\n  if(!restFrames.has(o.geometry)){\n   const [x,y,z,offset]=vertical;\n   const heights=new Float32Array(position.count);\n   for(let i=0;i<position.count;i++)\n    heights[i]=x*position.getX(i)+y*position.getY(i)+z*position.getZ(i)+offset;\n   o.geometry.setAttribute('walkerRestHeight',new T.BufferAttribute(heights,1));\n   restFrames.set(o.geometry,vertical)\n  }\n });")
 change("s.vertexShader='varying float restHeight;\\n'+s.vertexShader.replace('#include <begin_vertex>'","s.vertexShader='attribute float walkerRestHeight;varying float restHeight;\\n'+s.vertexShader.replace('#include <begin_vertex>'")
 change("\n    restHeight=position.y;\n   `);","\n    restHeight=walkerRestHeight;\n   `);")
 for(const part of ['capLocal','eyeLocal']){
  const old="replace('restHeight=position.y;',`\n     restHeight=position.y;\n     "+part;
  const updated="replace('restHeight=walkerRestHeight;',`\n     restHeight=walkerRestHeight;\n     "+part;
  change(old,updated)
 }
 change(" for(const material of materials){",`
 const eyeMeshes=[];
 body.traverse(mesh=>{
  if(mesh.isMesh)eyeMeshes.push({mesh,source:mesh.geometry,arms:null});
 });
 for(const part of eyeMeshes){
  const {mesh,source}=part;
  const {skinIndex,skinWeight,position}=source.attributes;
  if(!mesh.isSkinnedMesh||!source.index||!skinIndex||!skinWeight||
     Array.isArray(mesh.material)||!['skin','cloth','knit'].includes(mesh.material.name))continue;
  if(!attached)await yieldWalkerPreparation();
  const armBones=mesh.skeleton.bones.map(bone=>/^(arm|elbow|wrist|digit[0-4]|mid[0-4])-?1$/.test(bone.name));
  const vertex=new Uint8Array(position.count);
  for(let i=0;i<vertex.length;i++){
   const weight=(armBones[skinIndex.getX(i)]?skinWeight.getX(i):0)+
    (armBones[skinIndex.getY(i)]?skinWeight.getY(i):0)+
    (armBones[skinIndex.getZ(i)]?skinWeight.getZ(i):0)+
    (armBones[skinIndex.getW(i)]?skinWeight.getW(i):0);
   vertex[i]=weight>=.75?1:0;
  }
  const index=source.index,triangles=[];
  for(let i=0;i<index.count;i+=3){
   const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
   if(vertex[a]&&vertex[b]&&vertex[c])triangles.push(a,b,c);
  }
  if(!triangles.length)continue;
  const arms=new T.BufferGeometry();
  // Share the same skinning attributes and poses. Only the index differs.
  for(const [name,attribute] of Object.entries(source.attributes))arms.setAttribute(name,attribute);
  arms.morphAttributes=source.morphAttributes;
  arms.morphTargetsRelative=source.morphTargetsRelative;
  arms.setIndex(triangles);
  part.arms=arms;
 }
 function showEyeMeshes(show){
  for(const part of eyeMeshes){
   const {mesh,source,arms}=part;
   if(show){
    part.visible=mesh.visible;
    if(arms)mesh.geometry=arms;
    else mesh.visible=false;
   }else{
    mesh.visible=part.visible;
    mesh.geometry=source;
   }
  }
 }
 for(const material of materials){`)
 change(" function firstPersonArms(camera){",`
 const eyeHandPoint=new T.Vector3();
 function eyeHandsVisible(camera){
  if(!active)return false;
  for(const {chain,digits} of hands){
   for(const bone of [chain[2],digits[2]]){
    if(!bone)continue;
    eyeHandPoint.copy(world(bone)).project(camera);
    if(eyeHandPoint.z>=-1&&eyeHandPoint.z<=1&&
       Math.abs(eyeHandPoint.x)<1.22&&eyeHandPoint.y>-1.22&&eyeHandPoint.y<.15)return true;
   }
  }
  return false;
 }
 function firstPersonArms(camera,lightweight=false){`)
 change("weight=pump*(active===2?.91:.42)*viewWeight;","weight=pump*(active===2?.91:lightweight?.64:.42)*viewWeight;")
 change("const [arm,elbow,wrist]=chain,sign=i?1:-1;",`const [arm,elbow,wrist]=chain;
   const opposite=hands[1-i].chain[0];
   const sign=lightweight&&opposite?(world(arm).sub(world(opposite)).dot(side)>0?1:-1):i?1:-1;`)
 change("local.x=sign*T.MathUtils.clamp(sign*local.x,.21*width,.68*width);","local.x=sign*T.MathUtils.clamp(sign*local.x,(lightweight?.46:.21)*width,.68*width);")
 change(" scene.add(root);\n // Keep the authored blinks"," if(attached)scene.add(root);\n // Keep the authored blinks")
 change(" return {root,eyeCut,eyeHeight,stature,get hoodOffset(){return hoodMotion.value.clone()},get stationary(){return active===0},get reflectionFrame(){return Math.floor(mixer.time*(active?20:8))},tick,glance,reach,firstPersonArms,restore,contact,cast}"," function snapshotMotion(){\n  return {active,phase:actions[active].time/actions[active].getClip().duration,\n   rate:actions[active].getEffectiveTimeScale(),idleSeconds,attention,lookYaw,lookPitch}\n }\n function resumeMotion(previous){\n  active=previous.active;\n  const action=actions[active];\n  for(const [i,track] of actions.entries()){\n   track.stopFading();track.enabled=i===active;track.setEffectiveWeight(i===active?1:0)\n  }\n  action.time=previous.phase*action.getClip().duration;\n  action.setEffectiveTimeScale(previous.rate);\n  ({idleSeconds,attention,lookYaw,lookPitch}=previous);\n  observe?.setEffectiveWeight(attention);\n  walkingFace?.setEffectiveWeight(active?1:0);\n  mixer.update(0);lastHeading=root.rotation.y;\n }\n function* firstPersonTextures(){\n  const seen=new Set();\n  for(const {mesh,arms} of eyeMeshes){\n   if(!arms)continue;\n   for(const texture of Object.values(mesh.material)){\n    if(!texture?.isTexture||!texture.image||seen.has(texture))continue;\n    seen.add(texture);yield texture\n   }\n  }\n }\n function release(){\n  root.removeFromParent();mixer.stopAllAction();mixer.uncacheRoot(body);\n  const geometries=new Set(),materials=new Set(),skeletons=new Set();\n  root.traverse(object=>{\n   if(object.geometry)geometries.add(object.geometry);\n   if(object.skeleton)skeletons.add(object.skeleton);\n   for(const material of [].concat(object.material||[]))materials.add(material)\n  });\n  materials.add(silhouette);\n  for(const part of eyeMeshes)if(part.arms)geometries.add(part.arms);\n  for(const geometry of geometries)geometry.dispose();\n  for(const material of materials)material.dispose();\n  for(const skeleton of skeletons)skeleton.dispose();\n  for(const texture of ownedTextures)texture.dispose()\n }\n return {root,eyeCut,eyeHeight,stature,get hoodOffset(){return hoodMotion.value.clone()},get stationary(){return active===0},get reflectionFrame(){return Math.floor(mixer.time*(active?20:8))},tick,glance,reach,firstPersonArms,restore,contact,cast,snapshotMotion,resumeMotion,showEyeMeshes,eyeHandsVisible,firstPersonTextures,release}")
 change("if(needsPlayer){\n const rigData=window.rigData;\n const prepareRig=window.rigDataReady;\n delete window.rigData;\n delete window.rigDataReady;\n new Promise(resolve=>setTimeout(resolve,80)).then(()=>prepareRig?prepareRig():rigData).then(data=>(performance.mark('rig-inflated'),loadWalker(data,T,scene,cafeLimits,cafeOpenings,shoeStep,cafeDoor.userData.entranceLight,{\n  walkTracks:{value:cafeTracks},skyScreen,skyStrength,canopy:{value:canopyMask.texture},solidDepth,liveShade,shadeCenter:{value:shadeCenter},shadeSpan:{value:shadeSpan},\n  slope:{value:new T.Vector2(solarAxis.x,solarAxis.z).divideScalar(solarAxis.y)}\n }))).then(w=>{\n  performance.mark('rig-ready');\n  walker=w;walker.root.rotation.y=yaw+pi;dirty=true;if(probeReady)draw()\n }).catch(error=>{id('err').textContent=String(error)});\n}","const lowRigData=window.rigData,prepareFull=window.rigDataReady;\nconst hasPlayerLevels=needsPlayer&&typeof window.pinskLowAvatar==='function';\nconst fullAvatar=()=>prepareFull?prepareFull():lowRigData;\nlet forceFull=false,playerAfter=Infinity;\ndelete window.rigData;\ndelete window.rigDataReady;\nconst playerButton=document.createElement('button');\nif(needsPlayer){\n playerButton.type='button';playerButton.textContent='Загрузить модель Игорька';\n id('pause-game').append(playerButton);\n playerButton.onclick=()=>{forceFull=true;playerAfter=performance.now();playerButton.disabled=true}\n}\nfunction initializeWalker(data,attached=true){\n return loadWalker(data,T,scene,cafeLimits,cafeOpenings,shoeStep,cafeDoor.userData.entranceLight,{\n  walkTracks:{value:cafeTracks},skyScreen,skyStrength,canopy:{value:canopyMask.texture},solidDepth,liveShade,\n  shadeCenter:{value:shadeCenter},shadeSpan:{value:shadeSpan},\n  slope:{value:new T.Vector2(solarAxis.x,solarAxis.z).divideScalar(solarAxis.y)}\n },attached)\n}\nlet playerLevel='',requestedPlayerLevel='',playerRequestTime=0,playerLevelRetry=0,playerLoading=false;\nlet playerCadence=Infinity,playerPressure=0,lightRigBuffer=null,lightRigLease=0;\nconst playerHasDetail=hasPlayerLevels&&(parent.navigator.deviceMemory??(matchMedia('(pointer:coarse)').matches?4:8))>4&&\n (parent.navigator.hardwareConcurrency??8)>4&&r.capabilities.isWebGL2;\nfunction updatePlayerLevel(t,frameTime){\n if(!needsPlayer||(!hasPlayerLevels&&!forceFull)||!restoredGame||document.hidden||performance.now()<playerAfter)return;\n if(frameTime>5&&frameTime<100){\n  playerCadence=Math.min(frameTime,playerCadence);\n  playerPressure=T.MathUtils.lerp(playerPressure,frameTime/playerCadence,.06)\n }\n if(play.drive||play.seat||play.air||entry.pull)return;\n const distance=walker?cam.position.distanceTo(walker.root.position):Infinity;\n const detail=forceFull||playerHasDetail&&orbit&&distance<(playerLevel==='detail'?3.4:2.25)&&\n  playerPressure<(playerLevel==='detail'?1.42:1.15);\n const desired=detail?'detail':'light';\n if(desired!==requestedPlayerLevel){requestedPlayerLevel=desired;playerRequestTime=t}\n if(playerLoading||playerLevel===desired||t<playerLevelRetry||\n  t-playerRequestTime<(playerLevel?1150:450))return;\n const moving=keys.size||mobileMove.x||mobileMove.y||mobileLook.x||mobileLook.y||strideVelocity.lengthSq()>.0025;\n const movingLight=!forceFull&&desired==='light'&&!playerLevel&&moving;\n if(!forceFull&&!movingLight&&moving&&(desired==='light'||playerPressure>1.12))return;\n if(movingLight&&(!window.requestIdleCallback||playerPressure>1.12))return;\n playerLoading=true;\n const mount=async()=>{\n  let candidate,attachedPlayer=false;\n  try{\n   let data;\n   if(desired==='light'){\n    if(!lightRigBuffer){\n     const buffer=await window.pinskLowAvatar(AbortSignal.timeout(90000));\n     // Keep only one copy while waiting for a preparation slot.\n     lightRigBuffer=structuredClone(buffer,{transfer:[buffer]});\n    }\n    if(movingLight){\n     // Starting the request is cheap. Preparing the rig needs its own idle turn.\n     const canPrepare=await new Promise(resolve=>{\n      const requested=performance.now(),expires=requested+7000;\n      function queue(){\n       requestIdleCallback(deadline=>{\n        if(document.hidden||requestedPlayerLevel!==desired||play.drive||play.seat||play.air||entry.pull||performance.now()>expires)resolve(false);\n        else if((deadline.timeRemaining()>=3&&playerPressure<=1.12)||\n           (deadline.didTimeout&&performance.now()-requested>2500&&playerPressure<1.5))resolve(true);\n        else setTimeout(queue,250)\n       },{timeout:900})\n      }\n      queue()\n     });\n     if(!canPrepare){\n      playerLevelRetry=performance.now()+2800;\n      const deferred=++lightRigLease;\n      setTimeout(()=>{if(lightRigLease===deferred&&!playerLoading)lightRigBuffer=null},45000);\n      performance.mark('pinsk-player-prepare-deferred');\n      return\n     }\n    }\n    data=new Uint8Array(lightRigBuffer);lightRigBuffer=null;lightRigLease++;\n    parent.pinskAvatarProgress?.('prepare');\n   }else data=await fullAvatar();\n   performance.mark('pinsk-qa-rig-init-start');\n   candidate=await initializeWalker(data,false);\n   if(desired==='light'&&r.initTexture){\n    for(const texture of candidate.firstPersonTextures()){\n     await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));\n     if(requestedPlayerLevel!==desired||play.drive||play.seat||play.air||entry.pull||document.hidden||r.getContext().isContextLost())return;\n     const start=performance.now();\n     r.initTexture(texture);\n     performance.measure('pinsk-qa-rig-texture',{start,end:performance.now()});\n    }\n   }\n   performance.mark('pinsk-qa-rig-init-end');\n   if(requestedPlayerLevel!==desired||play.drive||play.seat||play.air||entry.pull||document.hidden)return;\n   if(walker){\n    candidate.root.position.copy(walker.root.position);\n    candidate.root.quaternion.copy(walker.root.quaternion);\n    candidate.resumeMotion(walker.snapshotMotion());\n    walker.release()\n   }else{\n    candidate.root.position.set(x,0,z);candidate.root.rotation.y=yaw+pi;\n    orbit=false\n   }\n   scene.add(candidate.root);walker=candidate;candidate=null;\n   playerLevel=desired;dirty=true;\n   attachedPlayer=true;parent.pinskAvatarProgress?.('done');\n   performance.mark('pinsk-player-level',{detail:desired});\n   if(forceFull)playerButton.textContent='Полная модель загружена'\n  }catch{\n   playerLevelRetry=performance.now()+15000;\n   performance.mark('pinsk-player-level-failed',{detail:desired});\n   if(forceFull){forceFull=false;playerButton.disabled=false}\n  }\n  finally{if(!attachedPlayer)parent.pinskAvatarProgress?.('hide');candidate?.release();playerLoading=false}\n };\n if(movingLight){\n  requestIdleCallback(deadline=>{\n   if(deadline.timeRemaining()>=1&&playerPressure<=1.12&&!document.hidden)mount();\n   else{playerLevelRetry=performance.now()+600;playerLoading=false}\n  },{timeout:1400});\n }else if(window.requestIdleCallback)requestIdleCallback(mount,{timeout:1400});\n else setTimeout(mount,0)\n}")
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
  // Keep the skyline. Only subpixel and small static detail is phased in.
  if(constrained&&restoredGame&&!window.pinskInteractiveAt){
   window.pinskInteractiveAt=performance.now();
   for(const delay of [1250,2450,3650])setTimeout(()=>{dirty=true},delay)
  }
  const hiddenSmall=[];
  if(constrained&&window.pinskSmallStatics){
   const px=r.domElement.height*cam.projectionMatrix.elements[5];
   const age=performance.now()-(window.pinskInteractiveAt??performance.now());
   const basePixels=renderLevel>=2?5:renderLevel?3:1;
   const threshold=Math.max(basePixels,age<1200?9:age<2400?6:age<3600?4:0)/px;
   for(const item of window.pinskSmallStatics){
    if(item.o.visible&&item.radius*item.radius<cam.position.distanceToSquared(item.center)*threshold*threshold){
     item.o.visible=false;hiddenSmall.push(item.o)
    }
   }
  }
  const reduced=[];
  if(window.pinskRestrictLighting&&!window.pinskSafeGraphics&&(starting||renderLevel)){
   for(const item of reflectionMeshes){
    const {mesh,original,proxy}=item;
    if(mesh.geometry!==original||original.attributes.color&&!proxy.attributes.color)continue;
    if(!original.attributes.uv||proxy.attributes.uv){
     if(!starting&&renderLevel<2&&mesh.boundingSphere&&
        mesh.boundingSphere.center.distanceToSquared(cam.position)<100)continue;
     mesh.geometry=proxy;reduced.push(item)
    }
   }
  }
  try{
  if(!window.pinskSafeGraphics){
   const shadows=r.shadowMap.enabled;
   const eyeView=walker&&!orbit;
   let handsInView=false;
   r.shadowMap.enabled=false;
   try{
    if(eyeView){
     walker.firstPersonArms(cam,true);
     handsInView=walker.eyeHandsVisible(cam);
     if(handsInView){
      walker.root.visible=true;
      walker.eyeCut.value=(walker.eyeHeight-.18)/walker.stature;
      walker.showEyeMeshes(true)
     }
    }
    r.setRenderTarget(null);r.render(scene,cam)
   }finally{
    if(eyeView)walker.restore();
    if(handsInView){walker.showEyeMeshes(false);walker.root.visible=false;walker.eyeCut.value=0}
    r.shadowMap.enabled=shadows
   }
  }else drawSafeStreet()
  }finally{
   for(const item of reduced)item.mesh.geometry=item.original;
   for(const o of hiddenSmall)o.visible=true;
  }
  finishLightFrame();
  dirty=false;return
 }`)
 change("r.shadowMap.enabled=true","const graphicsContext=r.getContext(),rendererInfo=graphicsContext.getExtension('WEBGL_debug_renderer_info');\nconst softwareRenderer=rendererInfo&&/SwiftShader|llvmpipe|softpipe|Software Rasterizer|Microsoft Basic Render Driver/i.test(graphicsContext.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL));\nwindow.pinskSafeGraphics||=!r.capabilities.isWebGL2||softwareRenderer===true;\nwindow.pinskRestrictLighting=(parent.navigator.deviceMemory??4)<=4||(parent.navigator.hardwareConcurrency??8)<=4;\nr.shadowMap.enabled=!window.pinskSafeGraphics")
 change("r.setPixelRatio(Math.min(devicePixelRatio,1.25,1600/width))",`
 const weak=window.pinskRestrictLighting||window.pinskSafeGraphics;
 // size() also runs before the animation loop is installed.
 const initial=weak?((parent.navigator.deviceMemory??4)<=2?2:1):0;
 const level=typeof renderScales==='undefined'?initial:renderLevel;
 // Detail distance and pixel density have separate budgets. For phones,
 // retain at least one sample per CSS pixel and supersample small views.
 const pixels=Math.max(1,width*height);
 const budget=Math.sqrt((weak?1280*800:1600*900)/pixels);
 const target=weak?[1.85,1.5,1.2,1][level]:
  Math.max(1,Math.min(Math.max(1.5,devicePixelRatio),1.8)*[1,.9,.78,.65][level]);
 const sharp=window.pinskStill&&pixels<=520000&&!window.pinskSafeGraphics;
 const ratio=Math.min(sharp?2:target,sharp?Math.sqrt(1200000/pixels):budget,1920/width,1920/height);
 r.setPixelRatio(ratio)`)

 const mirrorStart=source.indexOf('for(const m of mirrors)m.behind=[];');
 const mirrorEnd=source.indexOf('const traffic=crossStreetTraffic();',mirrorStart);
 if(mirrorStart<0||mirrorEnd<=mirrorStart)throw Error('Unexpected street reflection layout');
 const scanStart=source.indexOf('scene.traverse(o=>{',mirrorStart);
 const mirrorScan=source.slice(scanStart,mirrorEnd).trim();
 const scanBody=mirrorScan.match(/scene\.traverse\(o=>\{([\s\S]*)\}\);$/)?.[1];
 if(!scanBody)throw Error('Unexpected street reflection scan');
 change(mirrorScan,`function* prepareMirrorBounds(){
  const objects=[];
  // Weak profiles never capture mirrors. Reuse the static classification
  // for tiny-detail culling, excluding doors, actors and LOD children.
  scene.traverse(o=>{if(o.isMesh&&!o.parent?.isLOD)objects.push(o)});
  function add(o){${scanBody.replace('for(const m of mirrors){',`if(window.pinskRestrictLighting||window.pinskSafeGraphics){
   const radius=bounds.getSize(new T.Vector3()).length()*.5;
   if(radius>0&&radius<5&&o.visible&&!o.children.length){
    (window.pinskSmallStatics??=[]).push({o,radius,center:bounds.getCenter(new T.Vector3())});
   }
   return
  }
  for(const m of mirrors){`)}}
  for(let i=0;i<objects.length;i++){
   add(objects[i]);
   if((i+1)%32===0)yield;
  }
 }
 /* pinsk-street-mirrors */`);
 const gardenStart=source.indexOf('function gardenLight(samples,axis){');
 const gardenEnd=source.indexOf('function linden(',gardenStart);
 if(gardenStart<0||gardenEnd<=gardenStart)throw Error('Unexpected garden lighting layout');
 const gardenLight=source.slice(gardenStart,gardenEnd).trim();
 const gardenSlices=gardenLight.replace('function gardenLight(', 'function* gardenLightSlices(')
  .replace('for(const {a} of order){','let processed=0;\n for(const {a} of order){\n  if(++processed%64===0)yield;');
 if(!gardenSlices.includes('yield;'))throw Error('Unexpected garden lighting loop');
 change(gardenLight,`function gardenLight(...args){for(const _ of gardenLightSlices(...args)){}}
 ${gardenSlices}`);
 change('gardenLight(gardenLeaves,new T.Vector3(0,1,0));','/* pinsk-street-garden-sky */');
 change('gardenLight(gardenLeaves,solarAxis);','/* pinsk-street-garden-sun */');
 const batchStart=source.indexOf('for(const [geo,arr] of batch){');
 const batchEnd=source.indexOf('batch.clear();',batchStart);
 if(batchStart<0||batchEnd<=batchStart)throw Error('Unexpected street instance layout');
 const batchLoop=source.slice(batchStart,batchEnd).trim();
 const batchBody=batchLoop.replace('for(const group of groups.values()){','for(const group of groups.values()){\n  yield;');
 if(batchBody===batchLoop)throw Error('Unexpected street instance group');
 change(batchLoop,`function* prepareStreetInstances(){
 ${batchBody}
 }
 /* pinsk-street-instances */`);
 const propStart=source.indexOf('for(const prop of streetMap.props)stableObject(prop.id,()=>{');
 const propEnd=source.indexOf('provisionStand();',propStart);
 if(propStart<0||propEnd<=propStart)throw Error('Unexpected street prop layout');
 const propLoop=source.slice(propStart,propEnd).trim();
 change(propLoop,`function prepareStreetProp(prop){
  ${propLoop.replace('for(const prop of streetMap.props)','')}
 }
 /* pinsk-street-props */`);
 const facadeStart=source.indexOf('for(const [id,type,start,end,side,part,height,depth] of streetMap.buildings){')
 const facadeEnd=source.indexOf('\nfor(let k of [-1,1]){',facadeStart)
 if(facadeStart<0||facadeEnd<=facadeStart)throw Error('Unexpected facade layout')
 const facadeBlock=source.slice(facadeStart,facadeEnd).trim()
 const facadeHeader='for(const [id,type,start,end,side,part,height,depth] of streetMap.buildings){'
 const facadeBody=facadeBlock.slice(facadeHeader.length,-1)
 change(facadeBlock,`function* warmStreetFacade([id,type,start,end,side,part,height,depth]){
  if(!sets[type])throw Error('Unknown elevation '+id);
  yield* elevationSlices(type,start,end,side,part,height,depth,id);
  if(id==="len-10")summerTerrace(start,depth);
 }
 function prepareStreetFacade(row){
  const iterations=warmStreetFacade(row);
  let facadeRoot=root,facadeSeed=seed;
  return ()=>{
   const outsideRoot=root,outsideSeed=seed;
   let finished=false;
   root=facadeRoot;seed=facadeSeed;
   try{
    finished=iterations.next().done;
    facadeRoot=root;facadeSeed=seed;
    return finished;
   }finally{
    root=outsideRoot;seed=finished?facadeSeed:outsideSeed;
   }
  };
 }
 /* pinsk-street-facades */`)
 change('function elevation(type,from,to,side,part=[0,1],height=8,depth=10,parcel=null){',
 `function elevation(...args){for(const _ of elevationSlices(...args)){}}
 function* facadeLocal(x,y,z,angle,fn){
  const previous=root;root=new T.Group();
  root.position.set(x,y,z);root.rotation.y=angle;previous.add(root);
  try{yield* fn()}finally{root=previous}
 }
 function* elevationSlices(type,from,to,side,part=[0,1],height=8,depth=10,parcel=null){`)
 change(' local(side*depth,0,-mid,-side*pi/2,()=>{',' yield* facadeLocal(side*depth,0,-mid,-side*pi/2,function*(){')
 change(" stableObject('paragraph-room',()=>coffeeRoom(X,Y,windows.map(pair=>pair.map(X)),windowTables));",
 ` const beforeCafe=seed;seed=Math.floor(PinskMap.randomFor('paragraph-room')()*2147483647);
 try{yield* coffeeRoom(X,Y,windows.map(pair=>pair.map(X)),windowTables)}finally{seed=beforeCafe}`)
 change('function coffeeRoom(X,Y,bays,windowTables){','function* coffeeRoom(X,Y,bays,windowTables){')
 for(const boundary of [
  ' const pores=wallNorm.clone();pores.repeat.set(6,2);',
  ' const rear=mesh(new T.PlaneGeometry(width,3.14),finish.clone()',
  ' function firedClay(panel){',
  ' const weave=paint(256,256,g=>{',
  ' const bindings=paint(2048,512,g=>{',
  ' const bindingsGeo=new T.BufferGeometry();',
  ' const piping=new T.TubeGeometry(new T.CatmullRomCurve3(cordPath)',
  ' const glazing=paint(512,512,g=>{',
  ' const vein=paint(512,256,g=>{',
  "  plantWall.name='paragraph-ficus-wall';"
 ])change(boundary,' yield;\n'+boundary)
 const statueStart=source.indexOf(' let pts=[],indices=[],ranges=[];',source.indexOf('function sculpture(){'))
 const statueEnd=source.indexOf(' const figure=mesh(g,[mat,cast]',statueStart)
 if(statueStart<0||statueEnd<=statueStart)throw Error('Unexpected sculpture layout')
 const statueGeometry=source.slice(statueStart,statueEnd)
 change('figure.name="pinchuk-casting";figure.scale',`figure.name="pinchuk-casting";
 if(window.pinskSafeGraphics)figure.userData.safeGeometry=reduceSculpture(g);
 figure.scale`)
 change(statueGeometry,` const baked=window.pinskStreetSculpture;delete window.pinskStreetSculpture;
 const g=baked?readSculptureGeometry(baked):(()=>{${statueGeometry}return g})();
 function readSculptureGeometry(data){
  const mesh=new T.BufferGeometry();
  for(const [name,array,size,normalized] of data.attributes)
   mesh.setAttribute(name,new T.BufferAttribute(array,size,normalized));
  mesh.setIndex(new T.BufferAttribute(data.index,1));
  for(const {start,count,materialIndex} of data.groups)mesh.addGroup(start,count,materialIndex);
  return mesh;
 }
 function reduceSculpture(geometry){
  const source=geometry.attributes.position,index=geometry.index.array;
  const sampled=new Map(),remap=new Uint32Array(source.count),positions=[];
  // Preserve the cast's outline and material boundaries. The small facets
  // below this spacing are redundant at ordinary walking distance.
  for(let i=0;i<source.count;i++){
   const x=source.getX(i),y=source.getY(i),z=source.getZ(i);
   const key=(Math.round(x*56)+256)*1048576+(Math.round(y*56)+256)*1024+Math.round(z*56)+256;
   let vertex=sampled.get(key);
   if(vertex===undefined){
    vertex=positions.length/3;
    sampled.set(key,vertex);
    positions.push(x,y,z)
   }
   remap[i]=vertex
  }
  const low=new T.BufferGeometry(),faces=[];
  for(const {start,count,materialIndex} of geometry.groups){
   const groupStart=faces.length;
   for(let i=start;i<start+count;i+=3){
    const a=remap[index[i]],b=remap[index[i+1]],c=remap[index[i+2]];
    if(a!==b&&b!==c&&a!==c)faces.push(a,b,c)
   }
   low.addGroup(groupStart,faces.length-groupStart,materialIndex)
  }
  low.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  low.setIndex(faces);low.computeVertexNormals();
  return low
 }
 `)
 const runnerStart=source.indexOf(" const sample=PinskMap.randomFor('paragraph-runner');",source.indexOf('function entryRunner('))
 const runnerEnd=source.indexOf(' ctx.putImageData(pixels,0,0);',runnerStart)
 const brickStart=source.indexOf(' const brick=paint(2048,768,g=>{',source.indexOf('function coffeeRoom('))
 const brickEnd=source.indexOf(' const pores=wallNorm.clone();',brickStart)
 if(runnerStart<0||runnerEnd<=runnerStart||brickStart<0||brickEnd<=brickStart)
  throw Error('Unexpected cafe texture layout')
 const runnerBody=source.slice(runnerStart,runnerEnd)
 const brickBlock=source.slice(brickStart,brickEnd)
 const brickHeader=' const brick=paint(2048,768,g=>{'
 const randomStart=html.indexOf('function randomFor(name){')
 const randomEnd=html.indexOf(' function compile(',randomStart)
 if(randomStart<0||randomEnd<=randomStart)throw Error('Unexpected deterministic seed source')
 const randomFor=html.slice(randomStart,randomEnd)
 change(runnerBody,` if(window.pinskCafeBakes){
  pixels.data.set(window.pinskCafeBakes.runner);
  performance.mark('pinsk-qa-cafe-runner-reused');
 }else{${runnerBody}}
 `)
 change(brickHeader,`${brickHeader}
  const baked=window.pinskCafeBakes;delete window.pinskCafeBakes;
  if(baked&&baked.initialSeed===seed){
   g.putImageData(new ImageData(baked.brick,2048,768),0,0);
   courses.push(...baked.courses);seed=baked.seed;
   performance.mark('pinsk-qa-cafe-brick-reused');
   return;
  }
 `)
 const roomRow=html.match(/\['len-2','hotel',(-?[\d.]+),(-?[\d.]+),[-\d.]+,\[([-\d.]+),([-\d.]+)\]/)
 const roomAtlas=source.match(/hotel:\['houses\.jpg',(\d+),\d+,(\d+),\d+\]/)
 const washStart=source.indexOf(' const spacing=1.34,trackZ=-3.49,',brickEnd)
 const washFunction=source.indexOf(' function trackWash(panel,isArt=false){',washStart)
 const washLoop=source.indexOf('  const data=new Uint8Array(w*h*4),dz=bulbZ-panel.position.z;',washFunction)
 const washEnd=source.indexOf('  const wash=new T.DataTexture(data,w,h);',washLoop)
 if(!roomRow||!roomAtlas||washStart<0||washFunction<=washStart||washLoop<=washFunction||washEnd<=washLoop)
  throw Error('Unexpected cafe light map layout')
 const washSetup=source.slice(washStart,washFunction)
 const washDimensions=source.slice(washFunction+' function trackWash(panel,isArt=false){'.length,washLoop)
 const washPixels=source.slice(washLoop,washEnd)
 const [from,to,partStart,partEnd]=roomRow.slice(1).map(Number)
 const [origin,edge]=roomAtlas.slice(1).map(Number)
 const faceStart=origin+(edge-origin)*partStart,faceEnd=origin+(edge-origin)*partEnd
 const x=i=>((i-faceStart)/(faceEnd-faceStart)-.5)*(to-from)
 const washLocal=[x(18),x(726)]
 const washKey="([x,y,z,span,height,mid,isArt])=>[x,y,z,span,height,mid,+isArt].join(',')"
 change(washPixels,`  const key=(${washKey})([panel.position.x,panel.position.y,panel.position.z,span,height,mid,isArt]);
  const prepared=window.pinskCafeLight?.find(item=>item[0]===key)?.[1];
  if(prepared)performance.mark('pinsk-qa-cafe-light-reused');
  const data=prepared??(()=>{
  ${washPixels}
  return data})();
 `)
 const workerBody=`const T=THREE,{sin,cos,PI:pi}=Math;
 ${randomFor}
 if(typeof OffscreenCanvas!=='undefined')try{
  const PinskMap={randomFor},w=1024,h=640;
  const pixels=new ImageData(w,h),courses=[];
  ${runnerBody}
  const initialSeed=Math.floor(randomFor('paragraph-room')()*2147483647);
  let seed=initialSeed;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  function paint(width,height,draw){
   const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d');
   draw(ctx);return ctx.getImageData(0,0,width,height).data;
  }
  ${brickBlock}
  const [left,right]=${JSON.stringify(washLocal)},width=right-left,mid=(left+right)/2;
  ${washSetup}
  function prepareWash(x,y,z,panelWidth,panelHeight,isArt=false){
   const panel={position:{x,y,z},geometry:{parameters:{width:panelWidth,height:panelHeight}}};
   ${washDimensions}${washPixels}
   return [(${washKey})([x,y,z,span,height,mid,isArt]),data];
  }
  const light=[prepareWash(mid,1.57,-4.21,width,3.14),...frames.map(f=>
   prepareWash(mid+f.x,f.y,-4.104,f.w-.03,f.h-.03,true))];
  postMessage({kind:'cafe',runner:pixels.data,brick,courses,seed,initialSeed,light},
   [pixels.data.buffer,brick.buffer,...light.map(([,data])=>data.buffer)]);
 }catch{}
 function smooth(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 (()=>{${statueGeometry}
 const attributes=Object.entries(g.attributes).map(([name,a])=>[name,a.array,a.itemSize,a.normalized]);
 const index=g.index.array;
 postMessage({kind:'statue',attributes,index,groups:g.groups},[index.buffer,...attributes.map(([,a])=>a.buffer)]);
 })()`
 const splitScript=`(async function(){
 // Periodically yield at normal priority so input, image decode and the parent
 // watchdog can also run on browsers prioritising scheduler continuations.
 const bootStart=performance.now();
 let lastBreak=bootStart;
 // A throttled zero-delay timer used to consume the *next* budget too.
 // Use a normal task, and measure only elapsed work after it resumes.
 const channel=typeof MessageChannel==='function'?new MessageChannel():null;
 async function giveWay(){
  if(globalThis.scheduler?.yield&&performance.now()-lastBreak<40)return scheduler.yield();
  if(globalThis.scheduler?.postTask)await scheduler.postTask(()=>{});
  else if(channel)await new Promise(resolve=>{
   channel.port1.onmessage=()=>resolve();
   channel.port2.postMessage(0);
  });
  else await new Promise(resolve=>setTimeout(resolve,0));
  lastBreak=performance.now();
 }
 const report=(n,text)=>parent.pinskLoadingStage(n,text);
 const prototype=THREE.TextureLoader.prototype,load=prototype.load,queued=[]
 let drained=false
 const run=callback=>{try{callback()}catch(e){document.getElementById('err').textContent=String(e)}}
 const pending=fn=>fn&&function(...args){
  const callback=()=>fn.apply(this,args)
  if(drained)run(callback);else queued.push(callback)
 }
 prototype.load=function(url,onLoad,onProgress,onError){
  const notify=pending(onLoad)
  return load.call(this,url,function(texture){
   if(typeof textures!=='undefined'){
    const name=Object.keys(textures).find(key=>textures[key]===texture)
    if(name)fitTexture(texture,name==='sky.jpg'?2048:name.startsWith('pbr_')?512:1024)
   }
   notify?.call(this,texture)
  },onProgress,pending(onError))
 };
 try {
 let cafeReady=null;
 const startSculpture=()=>{
  if(!window.Worker||window.pinskSafeGraphics||(navigator.deviceMemory??4)<4||
     (navigator.hardwareConcurrency??0)<4||document.hidden)return Promise.resolve(null);
  const engine=[...document.scripts].find(script=>script.text.length>600000&&script.text.includes('WebGLRenderer='));
  if(!engine)return Promise.resolve(null);
  return new Promise(resolve=>{
   let worker,url,timer,completed=false;
   const finish=value=>{
    if(completed)return;
    completed=true;clearTimeout(timer);worker?.terminate();
    if(url)URL.revokeObjectURL(url);
    performance.mark(value?'pinsk-qa-statue-worker-ready':'pinsk-qa-statue-worker-fallback');
    resolve(value);
   };
   try{
    url=URL.createObjectURL(new Blob([engine.text,'\\n',${JSON.stringify(workerBody).replace(/</g,'\\u003c')}],{type:'text/javascript'}));
    worker=new Worker(url);
    performance.mark('pinsk-qa-statue-worker-start');
    worker.onmessage=event=>{
     if(event.data.kind==='cafe'){
      cafeReady=event.data;
      performance.mark('pinsk-qa-cafe-worker-ready');
     }else finish(event.data)
    };
    worker.onerror=event=>{event.preventDefault();finish(null)};
    timer=setTimeout(()=>finish(null),6500);
   }catch{finish(null)}
  });
 };
 const statue=startSculpture();
 const parts=${JSON.stringify(code).replace(/</g,'\\u003c')};
 function install(code){
  const script=document.createElement('script');
  script.text=code;document.head.append(script);script.remove();
  if(document.getElementById('err').textContent)throw Error('Street batch failed');
 }
 async function streetFacades(){
  const rows=streetMap.buildings;
  for(let i=0;i<rows.length;i++){
   const row=rows[i],rowStart=performance.now(),resume=prepareStreetFacade(row);
   if(row[0]==='len-2'&&cafeReady){
    window.pinskCafeBakes=cafeReady;window.pinskCafeLight=cafeReady.light;cafeReady=null;
   }
   try{
    for(;;){
     const start=performance.now(),done=resume();
     performance.measure('pinsk-qa-facade-slice',{start,end:performance.now()});
     if(done)break;
     report(36,'Готовим интерьер кафе');
     await giveWay();
    }
   }finally{delete window.pinskCafeBakes;delete window.pinskCafeLight}
   performance.measure('pinsk-qa-building-'+row[0],{start:rowStart,end:performance.now()});
   report(36,'Строим фасады · '+(i+1)+' из '+rows.length);
   if(i+1<rows.length)await giveWay();
  }
 }
 async function streetProps(){
  let start=performance.now();
  for(const prop of streetMap.props){
   performance.mark('pinsk-qa-street-prop-start');
   prepareStreetProp(prop);
   performance.measure('pinsk-qa-street-prop','pinsk-qa-street-prop-start');
   if(performance.now()-start<8)continue;
   performance.measure('pinsk-qa-props-slice',{start,end:performance.now()});
   await giveWay();
   start=performance.now();
  }
  performance.measure('pinsk-qa-props-slice',{start,end:performance.now()});
 }
 async function streetInstances(){
  let started=performance.now();
  for(const _ of prepareStreetInstances()){
   if(performance.now()-started<8)continue;
   performance.measure('pinsk-qa-instance-slice',{start:started,end:performance.now()});
   await giveWay();
   started=performance.now();
  }
  performance.measure('pinsk-qa-instance-slice',{start:started,end:performance.now()});
 }
 async function streetGarden(axis){
  let started=performance.now();
  if(window.pinskSafeGraphics&&performance.now()-bootStart>12000){
   for(const leaf of gardenLeaves)leaf.light=.68;
   performance.mark('pinsk-garden-budget');
   return
  }
  for(const _ of gardenLightSlices(gardenLeaves,axis)){
   if(performance.now()-started<8)continue;
   performance.measure('pinsk-qa-garden-slice',{start:started,end:performance.now()});
   await giveWay();
   started=performance.now();
  }
  performance.measure('pinsk-qa-garden-slice',{start:started,end:performance.now()});
 }
 async function streetMirrors(){
  let started=performance.now();
  for(const _ of prepareMirrorBounds()){
   if(performance.now()-started<8)continue;
   performance.measure('pinsk-qa-mirror-slice',{start:started,end:performance.now()});
   await giveWay();
   started=performance.now();
  }
  performance.measure('pinsk-qa-mirror-slice',{start:started,end:performance.now()});
 }
 for(let i=0;i<parts.length;i++){
  if(parts[i].startsWith('sculpture();')){
   cafeReady=null;
   performance.mark('pinsk-qa-statue-wait-start');
   window.pinskStreetSculpture=await statue;
   performance.mark('pinsk-qa-statue-wait-end');
  }
  const started=performance.now()
  const step=10+Math.floor(72*i/parts.length);
  const segments=parts[i].split(/(\\/\\* pinsk-street-(?:facades|props|instances|mirrors|garden-sky|garden-sun) \\*\\/)/);
  for(const segment of segments){
   if(segment==='/* pinsk-street-facades */')await streetFacades();
   else if(segment==='/* pinsk-street-props */'){report(step,'Ставим фонари и скамейки');await streetProps()}
   else if(segment==='/* pinsk-street-instances */'){report(step,'Объединяем объекты улицы');await streetInstances()}
   else if(segment==='/* pinsk-street-mirrors */'){report(step,'Готовим отражения');await streetMirrors()}
   else if(segment==='/* pinsk-street-garden-sky */'){report(step,'Готовим освещение деревьев');await streetGarden(new T.Vector3(0,1,0))}
   else if(segment==='/* pinsk-street-garden-sun */'){report(step,'Готовим освещение деревьев');await streetGarden(solarAxis)}
   else if(segment){
    const start=performance.now();
    install(segment);
    performance.measure('pinsk-qa-install-'+i,{start,end:performance.now()});
   }
  }
  performance.measure('pinsk-qa-chunk-'+i,{start:started,end:performance.now()})
  report(10+Math.floor(72*(i+1)/parts.length),'Собираем ближайшие улицы · '+(i+1)+' из '+parts.length)
  await giveWay()
 }
 }finally{prototype.load=load}
 // TextureLoader populates images before notifications. Don't gate input on callbacks.
 // Use the validated walking camera for the first pass as well. Inventory,
 // seats, vehicles and actual save restoration still belong to restoreOnStart.
 const resume=readGame(saveKey)
 if(resume&&!resume.drive&&!resume.seated){
  x=resume.x;z=resume.z;yaw=resume.yaw;pitch=resume.pitch
 }
 if(window.pinskRestrictLighting||window.pinskSafeGraphics){
  renderLevel=(parent.navigator.deviceMemory??4)<=2?2:1
  size()
 }
 performance.mark('pinsk-street-built')
 report(86,'Рисуем первый кадр улицы')
 window.pinskBootComplete=true;dirty=true
 await giveWay()
 if(!loadDone)draw()
 const assetsStarted=performance.now()
 let slice=performance.now()
 for(const callback of queued){
  run(callback)
  if(performance.now()-slice>=6){await giveWay();slice=performance.now()}
 }
 performance.measure('pinsk-qa-texture-callbacks',{start:assetsStarted,end:performance.now()})
 channel?.port1.close();channel?.port2.close();
 drained=true;queued.length=0;dirty=true

 })().catch(e=>{document.getElementById('err').textContent=String(e)})`
 let prefix=html.slice(0,start)
 const dialogueLoad="   const url=window.pinskFiles?.['voice:'+key]||'voices/'+key+'.mp3';\n   clips.set(key,fetch(url).then(res=>{";
 if(!prefix.includes(dialogueLoad))throw Error('Unexpected dialogue layout');
 prefix=prefix.replace(dialogueLoad,`   const name='voice:'+key;
   const url=window.pinskFiles?.[name]||await window.pinskDialogue?.(name)||'voices/'+key+'.mp3';
   if(current!==request||muted||document.hidden)return;
   if(!clips.has(key))clips.set(key,fetch(url).then(res=>{`);

 const soundInit="  ctx=new AudioContext();out=ctx.createGain();out.connect(ctx.destination);out.gain.value=.65;";
 const soundToggle="  if(muted)stopVoice()";
 if(!prefix.includes(soundInit)||!prefix.includes(soundToggle))throw Error('Unexpected sound activation layout');
 prefix=prefix.replace(soundInit,soundInit+"\n  setTimeout(()=>{if(!muted)window.pinskPrepareDialogue?.()},0);")
  .replace(soundToggle,soundToggle+";else window.pinskPrepareDialogue?.()");
 const voiceSignature='async function say(key,position,onStart){';
 const voiceGuard="  if(current!==request||muted||document.hidden||play.drive||play.seat||ctx.state!=='running'||Math.hypot(position.x-x,position.z-z)>=10)return;";
 const bubbleEnd="   if(version===bubbleVersion){p.speechSample=sample;until=Math.max(until,now+duration+.15)}\n  });";
 if(!prefix.includes(voiceSignature)||!prefix.includes(voiceGuard)||!prefix.includes(bubbleEnd))throw Error('Unexpected dialogue validity layout');
 prefix=prefix.replace(voiceSignature,'async function say(key,position,onStart,isCurrent=()=>true){')
  .replace(voiceGuard,voiceGuard.replace('if(current','if(!isCurrent()||current'))
  .replace(bubbleEnd,bubbleEnd.replace('});','},()=>version===bubbleVersion&&!bubble.hidden);'));
 if(page.skipRig){
  const inline='const stream=new Blob([compressed]).stream()'
  if(!prefix.includes(inline))throw Error('Unexpected avatar loader')
  prefix=prefix.replace(inline,"const archive=typeof compressed==='function'?await compressed():compressed;\n   const stream=new Blob([archive]).stream()")
 }
 result.html=new Blob([prefix,splitScript,html.slice(end)],{type:'text/html;charset=utf-8'})
 return result
}
