import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { EffectComposer } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js';

const wrap=document.querySelector('#canvas-wrap');
const scene=new THREE.Scene();
const dawn=new THREE.Color(0x9d627e), nightSky=new THREE.Color(0x10172d);
scene.background=dawn; scene.fog=new THREE.FogExp2(dawn,.0125);
const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,240);
camera.position.set(0,2.55,11.5);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
wrap.appendChild(renderer.domElement);
let composer;
try{
 composer=new EffectComposer(renderer);
 composer.addPass(new RenderPass(scene,camera));
 composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.62,.65,.78));
}catch(e){composer=null;}

scene.add(new THREE.HemisphereLight(0xffe6ef,0x26372b,1.85));
const sun=new THREE.DirectionalLight(0xffc7a8,3.1);sun.position.set(-8,13,7);scene.add(sun);
const rim=new THREE.DirectionalLight(0xff8fc0,1.25);rim.position.set(8,5,-12);scene.add(rim);
const fill=new THREE.PointLight(0xff9bc5,24,70);fill.position.set(0,8,-25);scene.add(fill);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshStandardMaterial({color:0x233d30,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.12;scene.add(ground);

// Sky dome with a warm horizon gradient.
const skyGeo=new THREE.SphereGeometry(180,32,20);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(0x49385f)},horizon:{value:new THREE.Color(0xf1a58f)},bottom:{value:new THREE.Color(0x7d526e)}},vertexShader:`varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 top;uniform vec3 horizon;uniform vec3 bottom;varying vec3 vPos;void main(){float h=normalize(vPos).y;vec3 c=mix(bottom,horizon,smoothstep(-.25,.18,h));c=mix(c,top,smoothstep(.12,.85,h));gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(skyGeo,skyMat);scene.add(sky);

// A softly glowing sun and moon.
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(2.0,32,24),new THREE.MeshBasicMaterial({color:0xffd5bd}));
sunDisc.position.set(-8,8,-72);scene.add(sunDisc);
const sunHalo=new THREE.Mesh(new THREE.SphereGeometry(3.2,32,24),new THREE.MeshBasicMaterial({color:0xffb5c5,transparent:true,opacity:.11,depthWrite:false}));
sunHalo.position.copy(sunDisc.position);scene.add(sunHalo);
const moon=new THREE.Mesh(new THREE.SphereGeometry(1.45,32,24),new THREE.MeshBasicMaterial({color:0xfff0e5}));
moon.position.set(9,11,-68);scene.add(moon);moon.visible=false;

// A hand-built curved petal mesh, reused through InstancedMesh for mobile performance.
function makePetal(){
 const verts=[],norms=[],uv=[],idx=[];
 const along=12, across=8;
 for(let i=0;i<=along;i++){
  const t=i/along;
  for(let j=0;j<=across;j++){
   const v=j/across*2-1;
   const width=Math.pow(Math.sin(Math.PI*t),.78)*(.17+.05*t);
   const x=t*.78;
   const y=v*width;
   const z=.10*Math.sin(Math.PI*t)+.075*(1-v*v)*Math.sin(Math.PI*t);
   verts.push(x,y,z);uv.push(t,j/across);
  }
 }
 for(let i=0;i<along;i++)for(let j=0;j<across;j++){
  const a=i*(across+1)+j,b=a+across+1;
  idx.push(a,b,a+1,b,b+1,a+1);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();return g;
}
function petalTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=256;
 const x=c.getContext('2d');
 const grad=x.createLinearGradient(0,0,0,256);
 grad.addColorStop(0,'rgba(255,255,255,.98)');grad.addColorStop(.55,'rgba(255,255,255,.84)');grad.addColorStop(1,'rgba(255,255,255,.62)');
 x.fillStyle=grad;x.fillRect(0,0,128,256);
 x.strokeStyle='rgba(255,255,255,.22)';x.lineWidth=1;
 for(let i=0;i<9;i++){x.beginPath();x.moveTo(64,256);x.quadraticCurveTo(64+(i-4)*9,120,64+(i-4)*13,5);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const tex=petalTexture();
const palette=[0xff668e,0xff9db5,0xd990c9,0xffc5a6,0xb58add,0xffe0e6,0xe85f83,0xf6a6d2];
const petalGeo=makePetal();
const petalMats=palette.map(c=>new THREE.MeshStandardMaterial({color:c,map:tex,roughness:.48,metalness:0,side:THREE.DoubleSide}));
const stemMat=new THREE.MeshStandardMaterial({color:0x315e3d,roughness:.95});
const leafMat=new THREE.MeshStandardMaterial({color:0x477b4c,roughness:.9,side:THREE.DoubleSide});
const centerMat=new THREE.MeshStandardMaterial({color:0xffd06a,roughness:.75});
const stemGeo=new THREE.CylinderGeometry(.018,.035,.92,6);
const leafGeo=new THREE.SphereGeometry(1,8,6);
const centerGeo=new THREE.SphereGeometry(.105,10,8);
const dummy=new THREE.Object3D();
const FLOWERS=innerWidth<700?650:1050;
const PETALS=7;
const petalMeshes=petalMats.map(m=>{const mesh=new THREE.InstancedMesh(petalGeo,m,FLOWERS*PETALS);mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);scene.add(mesh);return mesh});
const stems=new THREE.InstancedMesh(stemGeo,stemMat,FLOWERS);
const centers=new THREE.InstancedMesh(centerGeo,centerMat,FLOWERS);
const leaves=new THREE.InstancedMesh(leafGeo,leafMat,FLOWERS*2);
scene.add(stems,centers,leaves);
const flowerData=[];
let seed=49381;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const petalCounts=Array(petalMeshes.length).fill(0);
for(let i=0;i<FLOWERS;i++){
 const x=(rand()-.5)*66;
 const z=rand()*-112+10;
 const scale=.42+Math.pow(rand(),1.7)*1.12;
 const height=.65+rand()*.45;
 const colorIndex=Math.floor(rand()*petalMeshes.length);
 const bloomY=.78*scale;
 dummy.position.set(x,.45*scale,z);dummy.scale.set(scale,scale,scale);dummy.rotation.set(0,0,(rand()-.5)*.12);dummy.updateMatrix();stems.setMatrixAt(i,dummy.matrix);
 dummy.position.set(x,bloomY,z);dummy.scale.setScalar(scale);dummy.updateMatrix();centers.setMatrixAt(i,dummy.matrix);
 for(let l=0;l<2;l++){
  const a=rand()*Math.PI*2;
  dummy.position.set(x+Math.cos(a)*.12*scale,.34*scale,z+Math.sin(a)*.12*scale);
  dummy.rotation.set(Math.cos(a)*-.5,a,Math.sin(a)*.5);
  dummy.scale.set(.32*scale,.10*scale,.08*scale);dummy.updateMatrix();leaves.setMatrixAt(i*2+l,dummy.matrix);
 }
 for(let p=0;p<PETALS;p++){
  const a=p*Math.PI*2/PETALS+(rand()-.5)*.12;
  const mesh=petalMeshes[colorIndex],slot=petalCounts[colorIndex]++;
  dummy.position.set(x+Math.cos(a)*.025*scale,bloomY,z+Math.sin(a)*.025*scale);
  dummy.rotation.set(-.12+rand()*.12,-a,Math.PI/2-.16+rand()*.25);
  dummy.scale.set(scale*(.84+rand()*.24),scale*(.78+rand()*.2),scale);
  dummy.updateMatrix();mesh.setMatrixAt(slot,dummy.matrix);
 }
 flowerData.push({x,z,scale,phase:rand()*Math.PI*2});
}
petalMeshes.forEach((m,i)=>{m.count=petalCounts[i];m.instanceMatrix.needsUpdate=true});
stems.instanceMatrix.needsUpdate=true;centers.instanceMatrix.needsUpdate=true;leaves.instanceMatrix.needsUpdate=true;

// Small distant blossoms add density at the horizon.
const distantGeo=new THREE.BufferGeometry(),distantPos=[],distantCol=[];
for(let i=0;i<9000;i++){
 const z=-10-rand()*115,x=(rand()-.5)*90,y=.12+rand()*.35;
 distantPos.push(x,y,z);
 const c=new THREE.Color(palette[Math.floor(rand()*palette.length)]);distantCol.push(c.r,c.g,c.b);
}
distantGeo.setAttribute('position',new THREE.Float32BufferAttribute(distantPos,3));
distantGeo.setAttribute('color',new THREE.Float32BufferAttribute(distantCol,3));
const distant=new THREE.Points(distantGeo,new THREE.PointsMaterial({size:.13,vertexColors:true,transparent:true,opacity:.9,sizeAttenuation:true}));
scene.add(distant);

// Stars and fireflies.
const starGeo=new THREE.BufferGeometry(),starPos=[];
for(let i=0;i<850;i++)starPos.push((rand()-.5)*150,rand()*48+2,-rand()*135-5);
starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffeaf4,size:.13,transparent:true,opacity:0}));
scene.add(stars);
const fireflies=[];
const fireGeo=new THREE.SphereGeometry(.045,6,6),fireMat=new THREE.MeshBasicMaterial({color:0xffd78b});
for(let i=0;i<95;i++){const f=new THREE.Mesh(fireGeo,fireMat);f.position.set((rand()-.5)*38,rand()*4+.3,-rand()*78);scene.add(f);fireflies.push({mesh:f,phase:rand()*6,speed:.4+rand()*.8,baseY:f.position.y})}

let started=false,ending=false,startTime=0,progress=0;
const clock=new THREE.Clock();
function begin(){started=true;ending=false;startTime=performance.now();progress=0;camera.position.set(0,2.55,11.5);document.querySelector('#intro').classList.add('hidden');document.querySelector('#ending').classList.add('hidden');document.querySelector('#top-note').style.opacity=1;startMusic();}
document.querySelector('#enter').addEventListener('click',begin);
document.querySelector('#replay').addEventListener('click',begin);
function animate(){
 requestAnimationFrame(animate);
 const t=clock.getElapsedTime();
 fireflies.forEach(o=>{o.mesh.position.y=o.baseY+Math.sin(t*o.speed+o.phase)*.22;o.mesh.position.x+=Math.cos(t*.25+o.phase)*.0015;});
 if(started&&!ending){
  progress=Math.min((performance.now()-startTime)/34000,1);
  const ease=progress*progress*(3-2*progress);
  camera.position.z=11.5-ease*42;
  camera.position.x=Math.sin(ease*Math.PI*1.35)*1.25;
  camera.position.y=2.55+Math.sin(ease*Math.PI)*.52;
  camera.lookAt(camera.position.x*.22,1.05,camera.position.z-18);
  const night=THREE.MathUtils.smoothstep(progress,.43,.93);
  const skyColor=dawn.clone().lerp(nightSky,night);
  scene.background.copy(skyColor);
  scene.fog.color.copy(dawn.clone().lerp(nightSky,night));
  skyMat.uniforms.top.value.set(0x49385f).lerp(new THREE.Color(0x11182e),night);
  skyMat.uniforms.horizon.value.set(0xf1a58f).lerp(new THREE.Color(0x413b62),night);
  skyMat.uniforms.bottom.value.set(0x7d526e).lerp(new THREE.Color(0x17192f),night);
  sun.intensity=3.1*(1-night*.86);rim.intensity=1.25+night*.25;fill.intensity=24+night*32;
  sunDisc.visible=progress<.7;sunHalo.visible=sunDisc.visible;moon.visible=progress>.65;
  stars.material.opacity=night*.95;
  if(progress>.985){ending=true;document.querySelector('#top-note').style.opacity=0;document.querySelector('#ending').classList.remove('hidden');}
 }
 if(composer)composer.render();else renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));if(composer){composer.setSize(innerWidth,innerHeight)} });

// Original ambient melody generated in-browser, no commercial recording required.
let audioCtx=null,master=null,musicOn=false,loopTimer=null;
function startMusic(){
 if(musicOn)return;
 try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();
  master=audioCtx.createGain();master.gain.value=.105;master.connect(audioCtx.destination);musicOn=true;
  document.querySelector('#sound').innerHTML='♫ <span>Sonido: sí</span>';
  const notes=[261.63,329.63,392,329.63,293.66,349.23,440,392,261.63,329.63,392,523.25];
  let n=0;
  const play=()=>{if(!musicOn)return;const now=audioCtx.currentTime;const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),low=audioCtx.createBiquadFilter();osc.type='sine';osc.frequency.value=notes[n%notes.length];low.type='lowpass';low.frequency.value=1400;gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.15,now+.16);gain.gain.exponentialRampToValueAtTime(.0001,now+1.9);osc.connect(low);low.connect(gain);gain.connect(master);osc.start(now);osc.stop(now+2);n++;loopTimer=setTimeout(play,900);};play();
 }catch(e){console.warn('Audio no disponible',e)}
}
function stopMusic(){musicOn=false;if(loopTimer)clearTimeout(loopTimer);if(master)master.gain.setTargetAtTime(.0001,audioCtx.currentTime,.08);document.querySelector('#sound').innerHTML='♫ <span>Sonido: no</span>'}
document.querySelector('#sound').addEventListener('click',()=>{if(musicOn)stopMusic();else startMusic()});

