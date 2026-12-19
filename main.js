import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const wrap=document.querySelector('#canvas-wrap');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9b648c);
scene.fog=new THREE.FogExp2(0x9b648c,0.012);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,220);
camera.position.set(0,3.8,13);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
wrap.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffd9eb,0x263b32,2.0));
const sun=new THREE.DirectionalLight(0xffc7b1,2.6);sun.position.set(-7,12,5);scene.add(sun);
const fill=new THREE.PointLight(0xff8fc2,30,55);fill.position.set(0,7,-18);scene.add(fill);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:0x203b31,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.12;scene.add(ground);

// Distant glowing horizon and a soft, oversized moon.
const moon=new THREE.Mesh(new THREE.SphereGeometry(2.15,32,32),new THREE.MeshBasicMaterial({color:0xffd9df}));
moon.position.set(0,13,-75);scene.add(moon);
const moonGlow=new THREE.Mesh(new THREE.SphereGeometry(3.2,32,32),new THREE.MeshBasicMaterial({color:0xffb7d4,transparent:true,opacity:.09,depthWrite:false}));
moonGlow.position.copy(moon.position);scene.add(moonGlow);

// Flowers: individual low-poly blossoms with gentle wind sway.
const flowerGroups=[];
const petalMats=[0xff6f9e,0xffa4bd,0xe9a4df,0xffd0a6,0xc58be8,0xffe0e9,0xf27d9d].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.72}));
const stemMat=new THREE.MeshStandardMaterial({color:0x39734c,roughness:1});
const centerMat=new THREE.MeshStandardMaterial({color:0xffd36d,roughness:.8});
const petalGeo=new THREE.SphereGeometry(.19,8,6);
const stemGeo=new THREE.CylinderGeometry(.025,.045,.85,5);
const centerGeo=new THREE.SphereGeometry(.105,8,6);
let seed=8271;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<440;i++){
  const g=new THREE.Group();
  const x=(rand()-.5)*58, z=rand()*-105+12;
  const scale=.62+rand()*1.25;
  g.position.set(x,0,z);g.scale.setScalar(scale);
  const stem=new THREE.Mesh(stemGeo,stemMat);stem.position.y=.42;g.add(stem);
  const bloom=new THREE.Group();bloom.position.y=.88;g.add(bloom);
  const color=petalMats[Math.floor(rand()*petalMats.length)];
  for(let p=0;p<6;p++){
    const a=p*Math.PI/3;
    const petal=new THREE.Mesh(petalGeo,color);
    petal.position.set(Math.cos(a)*.2,0,Math.sin(a)*.2);
    petal.scale.set(1.05,.48,.72);petal.rotation.y=-a;
    bloom.add(petal);
  }
  const center=new THREE.Mesh(centerGeo,centerMat);center.position.y=.025;bloom.add(center);
  g.userData={phase:rand()*Math.PI*2,bloom};
  flowerGroups.push(g);scene.add(g);
}
// A few larger foreground flowers frame the walk.
for(let i=0;i<26;i++){
 const g=new THREE.Group();g.position.set((rand()-.5)*17,-.02,rand()*-13+2);g.scale.setScalar(1.3+rand()*1.1);
 const stem=new THREE.Mesh(stemGeo,stemMat);stem.position.y=.48;g.add(stem);
 const bloom=new THREE.Group();bloom.position.y=.92;g.add(bloom);
 const mat=petalMats[Math.floor(rand()*petalMats.length)];
 for(let p=0;p<7;p++){let a=p*Math.PI*2/7;let m=new THREE.Mesh(petalGeo,mat);m.position.set(Math.cos(a)*.22,0,Math.sin(a)*.22);m.scale.set(1.2,.5,.75);bloom.add(m)}
 let c=new THREE.Mesh(centerGeo,centerMat);bloom.add(c);g.userData={phase:rand()*6,bloom};flowerGroups.push(g);scene.add(g);
}
// Stars and drifting fireflies.
const starGeo=new THREE.BufferGeometry(),starPos=[];
for(let i=0;i<700;i++)starPos.push((rand()-.5)*130,rand()*42+3,-rand()*115-5);
starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffe8f1,size:.12,transparent:true,opacity:.85}));
scene.add(stars);
const fireflies=[];
const fireGeo=new THREE.SphereGeometry(.055,6,6),fireMat=new THREE.MeshBasicMaterial({color:0xffd98a});
for(let i=0;i<65;i++){const f=new THREE.Mesh(fireGeo,fireMat);f.position.set((rand()-.5)*34,rand()*5+.4,-rand()*62);scene.add(f);fireflies.push({mesh:f,phase:rand()*6,speed:.3+rand()*.7})}

let started=false,ending=false,startTime=0,progress=0;
const clock=new THREE.Clock();
const intro=document.querySelector('#intro'),end=document.querySelector('#ending');
function begin(){started=true;ending=false;startTime=performance.now();progress=0;intro.classList.add('hidden');end.classList.add('hidden');document.querySelector('#top-note').style.opacity=1;startMusic();}
document.querySelector('#enter').addEventListener('click',begin);
document.querySelector('#replay').addEventListener('click',begin);

function animate(){
 requestAnimationFrame(animate);
 const t=clock.getElapsedTime();
 flowerGroups.forEach(g=>{g.rotation.z=Math.sin(t*.8+g.userData.phase)*.055;g.rotation.x=Math.cos(t*.55+g.userData.phase)*.025;});
 fireflies.forEach(o=>{o.mesh.position.y+=Math.sin(t*o.speed+o.phase)*.0018;o.mesh.position.x+=Math.cos(t*.35+o.phase)*.0015;});
 if(started&&!ending){
   progress=Math.min((performance.now()-startTime)/26000,1);
   camera.position.z=13-progress*34;
   camera.position.x=Math.sin(progress*Math.PI*1.25)*1.6;
   camera.position.y=3.8+Math.sin(progress*Math.PI)*.65;
   camera.lookAt(camera.position.x*.25,1.1,camera.position.z-15);
   const night=Math.max(0,(progress-.42)/.58);
   const sky=new THREE.Color(0xb77b9b).lerp(new THREE.Color(0x15162f),night);
   scene.background.copy(sky);scene.fog.color.copy(sky);
   sun.intensity=2.6*(1-night*.78);fill.intensity=30+night*35;
   moon.material.color.setHex(0xffe4ed);moonGlow.material.opacity=.09+night*.1;
   stars.material.opacity=.15+night*.85;
   if(progress>.98){ending=true;document.querySelector('#top-note').style.opacity=0;end.classList.remove('hidden');}
 }
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});

// Original gentle ambient music synthesized in the browser; no copyrighted recording.
let audioCtx=null,master=null,musicOn=false,loopTimer=null;
function startMusic(){
 if(musicOn)return;
 try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  audioCtx.resume();master=audioCtx.createGain();master.gain.value=.12;master.connect(audioCtx.destination);
  musicOn=true;document.querySelector('#sound').innerHTML='♫ <span>Sonido: sí</span>';
  const notes=[261.63,329.63,392,329.63,293.66,349.23,440,349.23,261.63,329.63,392,523.25];
  let n=0;
  const play=()=>{if(!musicOn)return;const now=audioCtx.currentTime;const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='sine';osc.frequency.value=notes[n%notes.length];gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.18,now+.12);gain.gain.exponentialRampToValueAtTime(.0001,now+1.5);osc.connect(gain);gain.connect(master);osc.start(now);osc.stop(now+1.6);n++;loopTimer=setTimeout(play,780);};
  play();
 }catch(e){console.warn('Audio no disponible',e)}
}
function stopMusic(){musicOn=false;if(loopTimer)clearTimeout(loopTimer);if(master)master.gain.setTargetAtTime(.0001,audioCtx.currentTime,.08);document.querySelector('#sound').innerHTML='♫ <span>Sonido: no</span>'}
document.querySelector('#sound').addEventListener('click',()=>{if(musicOn)stopMusic();else startMusic()});
