import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

// DAILY REWARD HARI KE-1.000 — v9 SPACED ALL-BLENDER pipeline (honest split):
// BLENDER authored (GLB in public/props, .blend proof in blender/):
//   world/world-emas (ground textures generated in Blender, plaza/road/
//   sidewalks/curbs, trees, lamps, hills, sky, clouds, cables, bunting),
//   houses x6 variants (real genteng+kerpus+lisplang, shutters/AC/antenna/
//   jemuran/pagar/pot), warung, pos ronda, tiang listrik, motor, sepeda,
//   gerobak, gift, gerbang+pintu, stiker, characters x7 (Roblox proportions,
//   geometry faces, expression variants, named ArmL/ArmR/LegL/LegR pivots),
//   phone/sapu/bola/tas/mangkok/koin/layangan.
// THREE.JS/REMOTION only: node animation, camera, lights/shadows, particles
// (sparkles/confetti/glow), text signs/labels, game UI, captions.
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const seg=(t:number,a:number,b:number)=>clamp((t-a)/(b-a));
const ease=(t:number)=>1-Math.pow(1-clamp(t),3);
const FONT="'Archivo Black','Arial Black',sans-serif";
const FONTUI="'Montserrat',Arial,sans-serif";
type V3=[number,number,number];
export const BEATS=[0,6,12,19,26,33,40,47,54,61,67,71,75];

// text sign + glow textures (UI/effects layer only)
const cache=new Map<string,THREE.Texture>();
function ctex(key:string,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  if(cache.has(key))return cache.get(key)!;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  draw(cv.getContext('2d')!);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  cache.set(key,tx); return tx;
}
const signTex=(text:string,bg:string,fg='#FFFFFF')=>ctex('sign'+text+bg,1024,256,c=>{
  c.fillStyle=bg;c.fillRect(0,0,1024,256);
  c.strokeStyle='rgba(255,255,255,0.95)';c.lineWidth=12;c.strokeRect(16,16,992,224);
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
  let size=140;c.font=`900 ${size}px Montserrat, Arial`;
  while(c.measureText(text).width>920&&size>40){size-=8;c.font=`900 ${size}px Montserrat, Arial`;}
  c.fillText(text,512,140);
});
const glowTex=()=>ctex('glow',256,256,c=>{
  const g=c.createRadialGradient(128,128,6,128,128,128);
  g.addColorStop(0,'rgba(255,246,200,1)');g.addColorStop(0.3,'rgba(255,216,120,0.85)');
  g.addColorStop(0.65,'rgba(255,180,90,0.28)');g.addColorStop(1,'rgba(255,180,90,0)');
  c.fillStyle=g;c.fillRect(0,0,256,256);
});
const Sign=({p,w,text,bg,ry=0}:{p:V3;w:number;text:string;bg:string;ry?:number})=>(
  <group position={p} rotation={[0,ry,0]}>
    <mesh position={[0,0,-0.04]}><planeGeometry args={[w*1.04,w/4*1.14]}/>
      <meshBasicMaterial color="#14101E"/></mesh>
    <mesh><planeGeometry args={[w,w/4]}/><meshBasicMaterial map={signTex(text,bg)}/></mesh>
  </group>);

// ---------- Blender GLB loading ----------
const glbCache=new Map<string,any>();const glbPending=new Map<string,Promise<any>>();
function loadGlb(name:string):Promise<any>{
  if(glbCache.has(name))return Promise.resolve(glbCache.get(name));
  let pr=glbPending.get(name);
  if(!pr){pr=fetch(staticFile(`props/${name}.glb.gz.b64`)).then(r=>r.text()).then(async b64=>{const bin=atob(b64.trim());const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}).then(async buf=>{
    const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
    const gltf:any=await new Promise((res,rej)=>new GLTFLoader().parse(buf,'',res,rej));
    gltf.scene.traverse((n:any)=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
    glbCache.set(name,gltf.scene);return gltf.scene;});
    glbPending.set(name,pr);}
  return pr;
}
function useGlbClone(name:string){
  const [tpl,setTpl]=useState<any>(()=>glbCache.get(name)??null);
  useEffect(()=>{if(tpl)return;const h=delayRender('glb-'+name);let live=true;
    loadGlb(name).then(sc=>{if(live)setTpl(sc);continueRender(h);}).catch(()=>continueRender(h));
    return ()=>{live=false;};},[name,tpl]);
  return React.useMemo(()=>tpl?tpl.clone(true):null,[tpl]);
}
const Glb=({name,p=[0,0,0],s=1,ry=0,rx=0,rz=0,sx,emissive}:{
  name:string;p?:V3;s?:number;ry?:number;rx?:number;rz?:number;sx?:number;emissive?:number})=>{
  const obj=useGlbClone(name);
  if(obj&&emissive!==undefined)obj.traverse((o:any)=>{
    if(o.isMesh&&!o.userData.emissiveDone){o.userData.emissiveDone=true;
      o.material=o.material.clone();
      o.material.emissive=new THREE.Color('#B87A08');
      o.material.emissiveIntensity=emissive;o.material.metalness=0.25;}});
  if(!obj)return null;
  return <primitive object={obj} position={p} rotation={[rx,ry,rz]}
    scale={sx!==undefined?[sx,s,s]:s}/>;
};

// ---------- Blender character, animated by named nodes ----------
type CharProps={model:string;p:V3;s?:number;ry?:number;expr?:string;
  armL?:number;armR?:number;armLz?:number;armRz?:number;walk?:number;bob?:number;
  lean?:number;label?:string};
const Char=({model,p,s=1,ry=0,expr='happy',armL=0.12,armR=0.12,armLz=0.16,armRz=-0.16,
  walk=0,bob=0,lean=0,label}:CharProps)=>{
  const obj=useGlbClone(model);
  if(obj){
    const legSwing=walk?Math.sin(walk)*0.58:0;
    const set=(n:string,rx:number,rz=0)=>{const o=obj.getObjectByName(n);
      if(o)o.rotation.set(rx,0,rz);};
    const raise=(rx:number)=>rx<-1.9?-1.9+(rx+1.9)*0.72:rx;
    set('ArmL',raise(armL),armL<-1.9?armLz*0.35:armLz);
    set('ArmR',raise(armR),armR<-1.9?armRz*0.35:armRz);
    set('LegL',-legSwing); set('LegR',legSwing);
    obj.traverse((o:any)=>{
      if(o.name.startsWith('Mouth_')||o.name.startsWith('Brows_'))
        o.visible=o.name.endsWith('_'+expr);});
  }
  return <group position={p} rotation={[lean,ry,0]} scale={s}>
    <mesh position={[0.32,0.025,0.1]} rotation={[-Math.PI/2,0,-0.3]}>
      <planeGeometry args={[2.0,1.05]}/>
      <meshBasicMaterial color="#2C2450" transparent opacity={0.34} depthWrite={false}/></mesh>
    <group position={[0,bob,0]}>
      {obj&&<primitive object={obj}/>}
      {label&&<Sign p={[0,3.95,0]} w={1.15} text={label} bg="#141B33"/>}
    </group>
  </group>;
};
const Afriezza=(pr:Omit<CharProps,'model'>)=><Char model="char-afriezza" label="AFRIEZZA" {...pr}/>;
const Ibu=(pr:Omit<CharProps,'model'>)=><Char model="char-ibu" s={0.97} {...pr}/>;
const Adik=(pr:Omit<CharProps,'model'>)=><Char model="char-adik" s={0.64} {...pr}/>;

// ---------- Blender hand props ----------
const Phone=({p,text='1000',rz=-0.1}:{p:V3;text?:string;rz?:number})=>(
  <group position={p} rotation={[0,0,rz]}>
    <Glb name="phone"/>
    <Sign p={[0,0.12,0.085]} w={0.26} text={text} bg="#E8A81C"/>
  </group>);
const Sapu=({p,rz=0.55}:{p:V3;rz?:number})=><Glb name="sapu" p={p} rz={rz}/>;
const Bola=({p}:{p:V3})=><Glb name="bola" p={p}/>;
const Tas=({p}:{p:V3})=><Glb name="tas" p={p}/>;
const Mangkok=({p}:{p:V3})=><Glb name="mangkok" p={p}/>;
const Koin=({p,s=1,rz=0}:{p:V3;s?:number;rz?:number})=>(
  <Glb name="koin" p={p} s={s} rx={Math.PI/2.4} rz={rz} emissive={0.4}/>);
const Sparkles=({t,center=[0,2.5,0],n=26,r=2.6,gold=true}:{t:number;center?:V3;n?:number;r?:number;gold?:boolean})=>(
  <group>{Array.from({length:n},(_,i)=>{
    const a=i*2.39996,ph=(t*0.55+i*0.37)%1;
    const x=center[0]+Math.cos(a)*r*(0.35+ph*0.75);
    const y=center[1]+ph*2.6-0.6;
    const z=center[2]+Math.sin(a)*r*0.45;
    const sc=0.045+0.055*Math.sin(ph*Math.PI);
    return <mesh key={i} position={[x,y,z]} rotation={[t*2+i,t*3+i,0]}>
      <octahedronGeometry args={[sc]}/>
      <meshBasicMaterial color={gold?'#FFD21F':['#FF5A8A','#37E08B','#4DC3FF','#FFD21F'][i%4]}
        transparent opacity={1-ph*0.75}/></mesh>;})}</group>);
const Confetti=({t,center=[0,3.6,0]}:{t:number;center?:V3})=>(
  <group>{Array.from({length:44},(_,i)=>{
    const a=i*2.39996,ph=clamp((t*0.5+i*0.13)%1.4);
    const x=center[0]+Math.cos(a)*(0.4+ph*2.7);
    const y=center[1]+Math.sin(ph*Math.PI)*1.7-ph*ph*2.4;
    const z=center[2]+Math.sin(a)*(0.3+ph*1.1);
    return <mesh key={i} position={[x,Math.max(0.25,y),z]} rotation={[t*4+i*1.7,t*3+i,0]}>
      <boxGeometry args={[0.15,0.04,0.1]}/>
      <meshBasicMaterial color={['#FF5A8A','#37E08B','#4DC3FF','#FFD21F','#B06BFF'][i%5]}/></mesh>;})}</group>);

// ---------- kampung set: all Blender GLBs, spacious, signs in frame ----------
const Kampung=({gold=false}:{gold?:boolean})=>(<group>
  <Glb name={gold?'world-emas':'world'}/>
  {/* v9 SPACING: only 3 detailed houses, centres 8.6 apart at z~-29,
      clear sky/grass gaps between roofs — no dempetan roof wall */}
  <Glb name={gold?'rumah-emas':'rumah-genteng-biru'} p={[-8.6,0,-29]} s={0.92} ry={0.38}/>
  <Glb name={gold?'rumah-emas':'rumah-genteng-krem'} p={[0,0,-31.5]} s={0.98} ry={0.04}/>
  <Glb name={gold?'rumah-emas':'rumah-2lantai'} p={[8.6,0,-29.5]} s={0.88} ry={-0.38}/>
  {/* warung + pos ronda pushed to far left/right midground, wide empty centre */}
  <group position={[-4.4,0,-20.5]} rotation={[0,0.45,0]} scale={0.78}>
    <Glb name="warung-kampung"/>
    <Sign p={[-1.6,4.85,1.55]} w={2.25} text="WARUNG SARI" bg="#C62828"/>
  </group>
  <group position={[4.6,0,-19.5]} rotation={[0,-0.5,0]} scale={0.82}>
    <Glb name="pos-ronda"/>
    <Sign p={[0,2.62,1.8]} w={2.0} text="POS RONDA" bg="#0E7A72"/>
  </group>
  <Glb name="tiang-listrik" p={[-6.4,0,-15]} s={0.9} ry={0.2}/>
  <Glb name="tiang-listrik" p={[6.5,0,-15]} s={0.9} ry={-0.15}/>
  <Glb name="motor-bebek" p={[-4.35,0,-5.2]} s={0.82} ry={1.1}/>
  <Glb name="sepeda" p={[4.35,0,-5.2]} s={0.87} ry={-1.1} rz={0.05}/>
  <Sign p={[-3.6,2.45,-4.9]} w={1.0} text="RT 05" bg="#128C4B"/>
</group>);
// foreground occluder: cropped Blender prop at frame edge (depth, not covering heroes)
const Foreground=({kind}:{kind:number;t?:number})=>{
  if(kind===0)return <Glb name="gerobak-bakso" p={[-4.15,0,2.9]} s={0.85} ry={0.55}/>;
  if(kind===1)return <Glb name="motor-bebek" p={[4.2,0,3.0]} s={0.88} ry={-0.85}/>;
  return <Glb name="gerobak-bakso" p={[4.15,0,2.9]} s={0.85} ry={-0.55}/>;
};
const Pedagang=({p,t,serve=false}:{p:V3;t:number;serve?:boolean})=>(<group>
  <Char model="char-pedagang" p={p} expr="happy"
    armL={serve?-1.25:-0.75} armR={serve?-1.35:-0.75} armLz={0.2} armRz={-0.2}
    bob={Math.abs(Math.sin(t*4.4))*0.05}/>
  <group position={[p[0],0,p[2]+1.55]}>
    <Glb name="gerobak-bakso"/>
    <Sign p={[0,1.18,0.72]} w={1.7} text="BAKSO" bg="#C62828"/>
  </group>
</group>);
const AnakLayangan=({p,t}:{p:V3;t:number})=>(<group>
  <Char model="char-anak" p={p} s={0.72} expr="joy"
    armR={-2.5} armRz={-0.35} armL={-0.5} bob={Math.abs(Math.sin(t*5.4))*0.09}/>
  <Glb name="layangan" p={[p[0]+1.65,5.25+Math.sin(t*1.8)*0.22,p[2]-0.4]}
    rz={0.5+Math.sin(t*2.2)*0.14}/>
</group>);
const Gift=({p,open=0,t=0}:{p:V3;open?:number;t?:number})=>(<group position={p}>
  <mesh position={[0,0.04,0.3]} rotation={[-Math.PI/2,0,-0.3]}>
    <planeGeometry args={[4.0,2.1]}/>
    <meshBasicMaterial color="#2C2450" transparent opacity={0.36} depthWrite={false}/></mesh>
  <Glb name="gift-body" s={0.84}/>
  <group position={[lerp(0,1.2,open),lerp(2.5,3.7,open)+Math.sin(t*1.6)*0.05*open,lerp(0,-0.7,open)]}
    rotation={[0,0,lerp(0,-0.62,open)]}>
    <Glb name="gift-lid" s={0.84}/>
  </group>
  {open>0.25&&<mesh position={[0,2.8,0.4]}><planeGeometry args={[4.4,4.4]}/>
    <meshBasicMaterial map={glowTex()} transparent depthWrite={false} opacity={0.85*open}/></mesh>}
</group>);
const Sticker=({p,s=0.62,t=0,glow=0}:{p:V3;s?:number;t?:number;glow?:number})=>(
  <group position={p}>
    {glow>0&&<mesh position={[0,0,-0.25]}><planeGeometry args={[3.2,3.2]}/>
      <meshBasicMaterial map={glowTex()} transparent depthWrite={false} opacity={glow}/></mesh>}
    <group rotation={[0,Math.sin(t*2.1)*0.22,Math.sin(t*1.7)*0.1]}>
      <Glb name="stiker-bintang" s={s*1.15} rx={Math.PI/2} emissive={0.55}/>
    </group>
  </group>);
const Gate=({p,open=0}:{p:V3;open?:number})=>(<group position={p}>
  <Glb name="gerbang-emas" s={1.0}/>
  <group position={[-2.05,0,0.15]} rotation={[0,-open*1.85,0]}>
    <Glb name="pintu-emas" emissive={0.22}/>
  </group>
  <group position={[2.05,0,0.15]} rotation={[0,open*1.85,0]}>
    <Glb name="pintu-emas" sx={-1} emissive={0.22}/>
  </group>
  {open>0.1&&<mesh position={[0,2.7,-0.9]}><planeGeometry args={[4.6,5.4]}/>
    <meshBasicMaterial map={glowTex()} transparent depthWrite={false} opacity={0.95*open}/></mesh>}
</group>);

// ---------- beats ----------
type BP={t:number;lt:number};
const B1=({t,lt}:BP)=>(<group><Kampung/><Foreground kind={1} t={t}/>
  <Afriezza p={[-0.55,0,0.4]} expr={lt>3.4?'joy':'happy'} ry={0.14}
    armR={-1.15+Math.sin(t*7)*0.14} armRz={-0.3} armL={-0.85} armLz={0.55}
    bob={lt>4.2?Math.abs(Math.sin(t*6))*0.13:Math.sin(t*2.4)*0.03}/>
  <Phone p={[0.62,2.0,1.05]} text={lt>3.4?'1000':'999'} rz={-0.08}/>
  <Ibu p={[-2.65,0,-4.2]} expr="happy" ry={0.42} armL={-0.95+Math.sin(t*3.4)*0.4}
    armR={-0.7+Math.sin(t*3.4)*0.4} armLz={0.4} armRz={-0.2} lean={0.06}/>
  <Sapu p={[-1.8,0.95,-3.5]} rz={0.62+Math.sin(t*3.4)*0.16}/>
  <Adik p={[2.25,0,-0.9]} expr="joy" ry={-0.4} armR={-0.6} armL={0.5}
    bob={Math.abs(Math.sin(t*5.6))*0.1}/>
  <Bola p={[2.6,0.36+Math.abs(Math.sin(t*5.6))*0.5,0.15]}/>
  <AnakLayangan p={[-4.1,0,-11.5]} t={t}/>
  <Sparkles t={t} center={[-0.4,3.3,0.6]} n={9} r={1.3}/>
</group>);
const B2=({t}:BP)=>(<group><Kampung/><Foreground kind={0} t={t}/>
  <Afriezza p={[-0.7,0,0.2]} expr="joy" ry={0.1} armR={-2.85} armRz={-0.45}
    armL={-2.6} armLz={0.6} bob={Math.abs(Math.sin(t*5.8))*0.16}/>
  <Phone p={[-1.7,3.6,0.7]} text="1000" rz={0.25}/>
  <Ibu p={[1.7,0,-3.4]} expr="joy" ry={-0.3}
    armL={-1.7+Math.sin(t*9)*0.35} armR={-1.7-Math.sin(t*9)*0.35} armLz={0.15} armRz={-0.15}/>
  <Adik p={[2.35,0,0.9]} expr="joy" ry={-0.35} armL={-1.15} armR={-1.15}
    armLz={0.5} armRz={-0.5} bob={Math.abs(Math.sin(t*6.4))*0.15}/>
  <Bola p={[2.35,1.6+Math.abs(Math.sin(t*6.4))*0.15,1.1]}/>
  <Pedagang p={[-3.9,0,-10.5]} t={t}/>
  <Sparkles t={t} center={[-0.6,3.1,0.4]} n={30} r={2.4}/>
  <Confetti t={t} center={[-0.5,4.3,0]}/>
</group>);
const B3=({t,lt}:BP)=>{const drop=ease(seg(lt,0.2,2.6));
  return <group><Kampung/><Foreground kind={2} t={t}/>
  <Gift p={[1.05,lerp(6.5,0,drop),-2.5]} t={t}/>
  <Afriezza p={[-1.65,0,0.5]} expr="shock" ry={0.34} armR={-2.2} armL={-1.9}
    armRz={-0.7} armLz={0.85} lean={-0.07}/>
  <Ibu p={[-2.75,0,-4.2]} expr="shock" ry={0.4} armL={-0.9} armR={-0.65} armLz={0.35}/>
  <Sapu p={[-2.1,0.95,-3.5]} rz={0.5}/>
  <Adik p={[2.5,0,-0.6]} expr="shock" ry={0.3} armL={-1.5} armR={-1.5}
    armLz={0.7} armRz={-0.7} bob={Math.sin(t*8)*0.04}/>
  <Sparkles t={t} center={[1.05,3.4,-2.2]} n={18} r={2.0}/>
</group>;};
const B4=({t,lt}:BP)=>{const open=ease(seg(lt,1.1,3.2));
  return <group><Kampung/><Foreground kind={1} t={t}/>
  <Gift p={[0.95,0,-2.4]} open={open} t={t}/>
  <Afriezza p={[-1.75,0,-0.35]} expr={open>0.6?'awe':'determined'} ry={0.52}
    armR={lerp(-1.5,-2.75,open)} armL={lerp(-1.3,-2.4,open)} armRz={-0.4} armLz={0.55}
    lean={lerp(0.13,-0.05,open)} bob={open>0.7?Math.abs(Math.sin(t*6))*0.12:0}/>
  <Ibu p={[-2.75,0,-5.0]} expr="joy" ry={0.38}
    armL={-1.7+Math.sin(t*9)*0.35} armR={-1.7-Math.sin(t*9)*0.35}/>
  <Adik p={[2.4,0,0.5]} expr="joy" ry={-0.42} armL={-2.5} armR={-2.5}
    armLz={0.65} armRz={-0.65} bob={Math.abs(Math.sin(t*6.6))*0.16}/>
  {open>0.45&&<Confetti t={t} center={[0.95,4.4,-2.2]}/>}
  <Sparkles t={t} center={[0.95,3.8,-2.2]} n={24} r={2.2}/>
</group>;};
const B5=({t,lt}:BP)=>(<group><Kampung/><Foreground kind={0} t={t}/>
  <Gift p={[1.55,0,-3.3]} open={1} t={t}/>
  <Afriezza p={[-0.95,0,0.35]} expr="sad" ry={0.16} armR={-1.32} armRz={-0.22}
    armL={0.32} armLz={0.34} lean={0.1}/>
  <Sticker p={[0.05,2.05+Math.sin(t*2.2)*0.07,1.0]} s={0.5} t={t} glow={0.35}/>
  <Ibu p={[-2.7,0,-4.4]} expr="sad" ry={0.44} armR={-1.05} armRz={-0.95} armL={0.2}/>
  <Adik p={[2.35,0,1.1]} expr="shock" ry={-0.38} armL={-1.85} armLz={0.95}
    armR={0.3} bob={Math.sin(t*3.4)*0.04}/>
</group>);
const B6=({t}:BP)=>(<group><Kampung/><Foreground kind={2} t={t}/>
  <Afriezza p={[-0.85,0,0.25]} expr="awe" ry={0.12} armR={-2.9} armRz={-0.3}
    armL={-0.7} armLz={0.7} lean={-0.05}/>
  <Sticker p={[0.2,3.85+Math.sin(t*2.4)*0.1,0.85]} s={0.78} t={t} glow={0.95}/>
  <Sparkles t={t} center={[0.2,3.7,0.8]} n={34} r={1.7}/>
  <Adik p={[2.3,0,0.9]} expr="joy" ry={-0.4} armL={-2.7} armR={-2.7}
    armLz={0.4} armRz={-0.4} bob={Math.abs(Math.sin(t*6.2))*0.18}/>
  <Ibu p={[-2.65,0,-4.4]} expr="shock" ry={0.4} armR={-2.15} armRz={-0.55}
    armL={-0.6} armLz={0.5}/>
</group>);
const B7=({t,lt}:BP)=>{const u=seg(lt,0,7);
  return <group><Kampung/><Foreground kind={1} t={t}/>
  <Gate p={[0,0,-9.5]} open={0}/>
  <Afriezza p={[lerp(-1.5,-0.45,u),0,lerp(1.4,-2.6,u)]} expr="determined" ry={0.08}
    walk={t*7.2} armR={-1.45} armRz={-0.25} armL={Math.sin(t*7.2)*0.55}
    bob={Math.abs(Math.sin(t*7.2))*0.09}/>
  <Sticker p={[lerp(-0.45,0.6,u),2.05,lerp(1.95,-2.05,u)]} s={0.52} t={t} glow={0.75}/>
  <Ibu p={[lerp(-2.6,-2.2,u),0,lerp(-1.8,-5.2,u)]} expr="happy" ry={0.18}
    walk={t*6.6+2} armL={-0.75} armR={Math.sin(t*6.6)*0.5}
    bob={Math.abs(Math.sin(t*6.6))*0.08}/>
  <Tas p={[lerp(-3.35,-2.95,u),1.15,lerp(-1.35,-4.75,u)]}/>
  <Adik p={[lerp(2.35,1.95,u),0,lerp(0.6,-3.2,u)]} expr="joy" ry={-0.15}
    walk={t*8.4+1} armL={-0.9} armR={Math.sin(t*8.4)*0.6}
    bob={Math.abs(Math.sin(t*8.4))*0.1}/>
  <Bola p={[lerp(2.05,1.5,u),0.95,lerp(1.05,-2.75,u)]}/>
  <Char model="char-npc-batik" p={[4.0,0,-11]} expr="happy" ry={-0.5}
    armL={-0.8} armR={-0.8} bob={Math.sin(t*3)*0.04}/>
  <Tas p={[3.35,1.1,-10.5]}/>
</group>;};
const B8=({t,lt}:BP)=>{const open=ease(seg(lt,1.6,4.4));
  return <group><Kampung/><Foreground kind={0} t={t}/>
  <Gate p={[0.35,0,-7.7]} open={open}/>
  <Afriezza p={[-1.15,0,-0.7]} expr={open>0.5?'awe':'determined'} ry={0.42}
    armR={-1.5} armRz={-1.05} armL={-0.5} armLz={0.7} lean={0.07}/>
  <Sticker p={[lerp(0.35,2.95,seg(lt,0.4,1.6)),lerp(2.1,2.45,seg(lt,0.4,1.6)),
    lerp(0.1,-7.0,seg(lt,0.4,1.6))]} s={0.55} t={t} glow={0.9}/>
  <Ibu p={[-2.7,0,-4.4]} expr="awe" ry={0.36} armR={-0.95} armRz={-0.8} armL={-0.4}/>
  <Adik p={[2.35,0,-1.2]} expr="awe" ry={0.25} armL={-1.15} armLz={0.85} armR={-0.6}/>
  <Sparkles t={t} center={[0.35,3.0,-6.8]} n={36} r={2.6}/>
</group>;};
const B9=({t,lt}:BP)=>{const u=seg(lt,0,7);
  return <group><Kampung gold/><Foreground kind={1} t={t}/>
  <Afriezza p={[lerp(-0.4,-0.9,u),0,lerp(0.8,-2.2,u)]} expr="awe" ry={0.14}
    walk={t*6.8} armR={-2.55} armRz={-0.5} armL={Math.sin(t*6.8)*0.5}
    bob={Math.abs(Math.sin(t*6.8))*0.09}/>
  <Ibu p={[lerp(2.0,1.85,u),0,lerp(-2.0,-4.8,u)]} expr="awe" ry={-0.28}
    walk={t*6.2+2} armL={-1.6} armLz={0.8} armR={Math.sin(t*6.2)*0.45}
    bob={Math.abs(Math.sin(t*6.2))*0.08}/>
  <Adik p={[lerp(2.45,2.35,u),0,lerp(1.2,-1.1,u)]} expr="joy" ry={-0.35}
    walk={t*8+1} armR={-2.2} armRz={-0.8} armL={-0.7}
    bob={Math.abs(Math.sin(t*8))*0.11}/>
  <Char model="char-npc-emas" p={[-4.0,0,-11]} expr="happy" ry={0.45}
    armL={-0.95+Math.sin(t*3.4)*0.4} armR={-0.7+Math.sin(t*3.4)*0.4}/>
  <Sapu p={[-3.3,0.95,-10.35]} rz={0.62+Math.sin(t*3.4)*0.16}/>
  <Sparkles t={t} center={[0,3.2,-3]} n={30} r={3.2}/>
  {[-2.2,-1.2,1.4,2.4].map((x,i)=><Koin key={i} p={[x,0.22,-3.6-i*0.9]} s={0.85} rz={i}/>)}
</group>;};
const B10=({t}:BP)=>(<group><Kampung gold/><Foreground kind={2} t={t}/>
  <Afriezza p={[-0.75,0,0.3]} expr="joy" ry={0.1} armR={-2.95} armRz={-0.35}
    armL={-2.3} armLz={0.85} bob={Math.abs(Math.sin(t*6))*0.17}/>
  <Sticker p={[0.3,3.95+Math.sin(t*2.6)*0.1,0.9]} s={0.8} t={t} glow={0.95}/>
  <Ibu p={[1.9,0,-3.4]} expr="joy" ry={-0.32}
    armL={-1.7+Math.sin(t*9)*0.35} armR={-1.7-Math.sin(t*9)*0.35}/>
  <Adik p={[2.4,0,1.0]} expr="joy" ry={-0.4} armL={-1.3} armR={-1.3}
    armLz={0.45} armRz={-0.45} bob={Math.abs(Math.sin(t*6.6))*0.15}/>
  <Koin p={[2.2,1.7,1.2]} s={1.25} rz={t*1.5}/>
  <Char model="char-npc-emas" p={[-4.0,0,-10.8]} expr="joy" ry={0.45}
    armR={-2.6+Math.sin(t*6)*0.4} armRz={-0.6} armL={0.25}/>
  <Confetti t={t} center={[-0.4,4.5,0]}/>
  <Sparkles t={t} center={[-0.4,3.4,0.4]} n={34} r={2.6}/>
  {[-1.9,-0.9,0.9,1.9].map((x,i)=><Koin key={i} p={[x,0.24,-1.8-(i%2)*0.8]} s={0.95} rz={i*1.3}/>)}
</group>);
const B11=({t,lt}:BP)=>{const u=seg(lt,0,4);
  return <group><Kampung/><Foreground kind={0} t={t}/>
  <Pedagang p={[2.5,0,-6.8]} t={t} serve/>
  <Afriezza p={[lerp(-1.9,-0.55,u),0,lerp(0.9,-0.9,u)]} expr="joy" ry={0.3}
    walk={lt<2.2?t*7:0} armR={lt<2.2?Math.sin(t*7)*0.55:-1.35} armL={lt<2.2?-Math.sin(t*7)*0.55:-1.2}
    armRz={-0.3} armLz={0.35} bob={lt<2.2?Math.abs(Math.sin(t*7))*0.09:Math.sin(t*3)*0.03}/>
  {lt>=2.2&&<Mangkok p={[0.4,1.8,0.0]}/>}
  <Ibu p={[-2.7,0,-4.6]} expr="happy" ry={0.38} walk={t*6.4}
    armL={-0.8} armR={Math.sin(t*6.4)*0.5} bob={Math.abs(Math.sin(t*6.4))*0.08}/>
  <Tas p={[-3.4,1.15,-4.15]}/>
  <Adik p={[-2.3,0,1.4]} expr="joy" ry={-0.3} armR={-2.1} armRz={-0.5}
    armL={-0.9} bob={Math.abs(Math.sin(t*6.8))*0.13}/>
  <Koin p={[-1.9,2.05,1.85]} s={0.7}/>
</group>;};
const B12=({t}:BP)=>(<group><Kampung gold/><Foreground kind={1} t={t}/>
  <Afriezza p={[-0.85,0,0.45]} expr="joy" ry={0.08} armR={-1.55} armRz={-0.12}
    armL={-2.45} armLz={0.7} bob={Math.abs(Math.sin(t*5.6))*0.12}/>
  <Phone p={[0.25,2.2,1.2]} text="1000"/>
  <Ibu p={[1.9,0,-3.3]} expr="joy" ry={-0.3} armR={-2.65+Math.sin(t*6.5)*0.45}
    armRz={-0.55} armL={0.2}/>
  <Adik p={[2.4,0,1.05]} expr="joy" ry={-0.38} armL={-1.35} armR={-1.35}
    armLz={0.4} armRz={-0.4} bob={Math.abs(Math.sin(t*6.4))*0.14}/>
  <Sticker p={[2.4,1.85,1.5]} s={0.58} t={t} glow={0.8}/>
  <AnakLayangan p={[-4.1,0,-11.2]} t={t}/>
  <Sparkles t={t} center={[0.4,3.4,0.5]} n={28} r={2.7}/>
  <Confetti t={t} center={[0.3,4.6,0]}/>
</group>);
const BEAT_FNS=[B1,B2,B3,B4,B5,B6,B7,B8,B9,B10,B11,B12];


// ---------- camera: FOV42, straight horizon, cut ~2s, push-in, heroes large ----------
const CAMS:{p:V3;l:V3}[]=[
  {p:[0.30,3.05,12.40],l:[-0.14,2.68,-1]},{p:[-0.33,2.75,12.90],l:[0.06,2.83,-1]},
  {p:[0.44,2.7,13.20],l:[-0.08,2.93,-1.4]},{p:[-0.50,3.3,13.00],l:[0.08,2.83,-1.6]},
  {p:[0.28,2.9,12.20],l:[-0.17,2.68,-0.6]},{p:[-0.30,2.65,12.40],l:[0.00,3.03,-0.8]},
  {p:[0.39,3.6,13.90],l:[-0.08,2.78,-3]},{p:[-0.41,3.15,13.10],l:[0.14,2.93,-3.4]},
  {p:[0.33,3.35,13.50],l:[0.00,2.83,-2.6]},{p:[-0.36,2.8,12.90],l:[0.06,3.03,-1.2]},
  {p:[0.30,3.1,13.20],l:[0.00,2.78,-1.8]},{p:[-0.28,2.8,12.60],l:[0.08,2.93,-0.8]},
];
function CamRig({t,bi,lt}:{t:number;bi:number;lt:number}){
  const {camera}=useThree();
  useEffect(()=>{
    const dur=BEATS[bi+1]-BEATS[bi];const u=clamp(lt/dur);
    const sub=Math.floor(lt/2.05)%2;
    const c=CAMS[bi];
    const dir=sub?1:-1;
    const pos:V3=[c.p[0]+dir*0.35,c.p[1]+(sub?0.45:-0.2),c.p[2]+1.7-(sub?0.9:0)-u*0.7];
    const look:V3=[c.l[0]-dir*0.2,c.l[1],c.l[2]];
    camera.position.set(pos[0],pos[1],pos[2]);
    camera.up.set(0,1,0);
    camera.lookAt(look[0],look[1],look[2]);
    (camera as THREE.PerspectiveCamera).fov=42;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  },[t,bi,lt,camera]);
  return null;
}
function Scene({t}:{t:number}){
  const bi=Math.max(0,BEATS.filter(s=>t>=s).length-1);
  const lt=t-BEATS[bi];const Beat=BEAT_FNS[bi];
  const gold=bi===8||bi===9||bi===11;
  return <>
    <color attach="background" args={[gold?'#FFD98A':'#5FA8E8']}/>
    <fog attach="fog" args={[gold?'#F2C96B':'#A8D8F5',40,110]}/>
    <hemisphereLight args={['#D6EBFF','#5A4A38',0.8]}/>
    <directionalLight position={[14,20,10]} intensity={3.1} color="#FFF0D0" castShadow
      shadow-mapSize={[2048,2048]} shadow-camera-left={-20} shadow-camera-right={20}
      shadow-camera-top={20} shadow-camera-bottom={-20} shadow-bias={-0.0004}/>
    <directionalLight position={[-12,9,16]} intensity={0.42} color="#BFD8FF"/>
    <CamRig t={t} bi={bi} lt={lt}/>
    <Beat t={t} lt={lt}/>
  </>;
}
// ---------- game UI overlay + one-word captions ----------
// placeholder timings until Ghaisan voice lands (approval blocker): evenly
// weighted by word length across 0.35..74.3s; re-time from words.json later.
const SCRIPT="Pagi ini Afriezza login seperti biasa tapi hari ini beda Streak-nya menyentuh seribu hari Seribu hari login tanpa putus hujan panas bahkan pas kuota sekarat Panel daily reward langsung menyala emas Katanya hadiah hari ke-seribu adalah yang paling langka di game ini Ibu sampai berhenti menyapu Adik berhenti main bola Tiba-tiba kotak hadiah raksasa jatuh pelan di tengah kampung Pitanya lebih besar dari Afriezza Semua orang menahan napas Afriezza menarik pitanya lalu membuka tutupnya pelan-pelan Isinya pasti skin emas motor terbang atau rumah sultan Kotaknya terbuka confetti meledak dan isinya cuma stiker bintang kecil Cuma stiker Afriezza langsung lemas Seribu hari cuma buat ini Tapi tunggu dulu Stikernya bersinar Makin Afriezza jalan ke gerbang tua di ujung kampung sinarnya makin terang seperti menuntunnya Di gerbang itu ada slot berbentuk bintang persis stikernya Stiker itu ternyata kunci Sekali ditempel gerbang emasnya terbuka Di baliknya ada kampung emas yang tersembunyi seribu hari Rumahnya emas pohonnya emas jalannya berkilau kena matahari Hadiah terbesarnya bukan barang tapi dunia baru yang cuma terbuka buat yang nggak pernah menyerah Jadi jangan remehkan hadiah kecil Streak terlamamu berapa hari Tulis di komentar ya";
const WORDS=(()=>{const ws=SCRIPT.split(' ');const tot=ws.reduce((a,w)=>a+w.length+2.2,0);
  let acc=0.35;return ws.map(w=>{const d=(w.length+2.2)/tot*73.95;const r:[number,number,string]=[acc,acc+d,w];acc+=d;return r;});})();
const KEYWORDS=new Set(['SERIBU','EMAS','STIKER','KUNCI','GERBANG','KAMPUNG','HADIAH','STREAK','KOMENTAR','RAKSASA','BERSINAR','MENYERAH']);
function Caption({t}:{t:number}){
  let cur=WORDS[0];for(const w of WORDS){if(t>=w[0])cur=w;else break;}
  const age=t-cur[0];
  const pop=age<0.15?lerp(0.82,1.07,ease(age/0.1)):1;
  const clean=cur[2].replace(/[^A-Za-z-]/g,'').toUpperCase();
  return <div style={{position:'absolute',left:30,right:120,bottom:262,textAlign:'center',
    fontFamily:FONT,fontSize:92,lineHeight:1.05,transform:`scale(${pop})`,
    color:KEYWORDS.has(clean)?'#FFD21F':'#FFFFFF',
    textShadow:'6px 7px 0 rgba(10,8,24,0.98)',WebkitTextStroke:'3px rgba(10,8,24,0.95)'}}>
    {cur[2].toUpperCase()}</div>;
}
const PANELS:{label:string;value:string;color:string}[]=[
  {label:'DAILY LOGIN',value:'DAY 1.000',color:'#E8A81C'},
  {label:'DAILY REWARD',value:'HARI KE-1.000!',color:'#B06BFF'},
  {label:'HADIAH LANGKA',value:'KOTAK RAKSASA!',color:'#7B2FBF'},
  {label:'MEMBUKA...',value:'ISI NYA APA?',color:'#E83A6B'},
  {label:'REWARD',value:'CUMA STIKER?!',color:'#546E7A'},
  {label:'ITEM LANGKA?',value:'STIKER BERSINAR',color:'#E8A81C'},
  {label:'QUEST BARU',value:'IKUTI SINARNYA',color:'#128C4B'},
  {label:'KUNCI DITEMUKAN',value:'GERBANG TERBUKA!',color:'#E8A81C'},
  {label:'DUNIA BARU',value:'KAMPUNG EMAS',color:'#C98A08'},
  {label:'REWARD FINAL',value:'DUNIA EMAS!',color:'#C98A08'},
  {label:'QUEST SELESAI',value:'+BAKSO GRATIS',color:'#128C4B'},
  {label:'STREAK TERLAMAMU',value:'BERAPA HARI?',color:'#E83A6B'},
];
function Overlay({t}:{t:number}){
  const bi=Math.max(0,BEATS.filter(s=>t>=s).length-1);
  const lt=t-BEATS[bi];const panel=PANELS[bi];
  const dayCount=bi===0?Math.round(lerp(999,1000,ease(seg(lt,2.6,4.2)))):1000;
  const value=bi===0?`DAY ${dayCount.toLocaleString('id-ID')}`:panel.value;
  const pop=lt<0.35?lerp(0.6,1.06,ease(lt/0.25)):1;
  return <AbsoluteFill style={{fontFamily:FONTUI,pointerEvents:'none'}}>
    <div style={{position:'absolute',inset:0,
      background:'linear-gradient(180deg, rgba(255,190,90,0.10) 0%, transparent 28%, transparent 62%, rgba(24,22,64,0.30) 100%)'}}/>
    {/* status panel: dark navy, glowing border, below safe zone */}
    <div style={{position:'absolute',top:228,left:'50%',transform:`translateX(-50%) scale(${pop})`,
      background:'rgba(16,22,48,0.92)',border:`5px solid ${panel.color}`,borderRadius:34,
      padding:'20px 46px 24px',textAlign:'center',boxShadow:`0 0 42px ${panel.color}88, 0 18px 40px rgba(0,0,0,0.4)`,
      minWidth:520}}>
      <div style={{color:'#FFD968',fontWeight:800,fontSize:33,letterSpacing:4}}>{panel.label}</div>
      <div style={{color:'#FFFFFF',fontFamily:FONT,fontSize:58,lineHeight:1.12,whiteSpace:'nowrap'}}>{value}</div>
      {bi===0&&<div style={{display:'flex',gap:6,marginTop:14,justifyContent:'center'}}>
        {Array.from({length:10},(_,i)=><div key={i} style={{width:44,height:16,borderRadius:8,
          background:i<9||dayCount>=1000?'#FFC21F':'rgba(255,255,255,0.25)'}}/>)}</div>}
    </div>
    {bi===11&&<div style={{position:'absolute',left:70,bottom:445,width:640,
      transform:'rotate(-2deg)',background:'linear-gradient(150deg,#7B2FBF,#4A148C)',
      border:'5px solid #FFFFFF',borderRadius:36,padding:'26px 32px',
      boxShadow:'0 24px 54px rgba(0,0,0,0.45)',textAlign:'center'}}>
      <div style={{color:'#E8D9FF',fontWeight:800,fontSize:32,letterSpacing:2}}>STREAK TERLAMAMU BERAPA HARI?</div>
      <div style={{color:'#FFE066',fontWeight:800,fontSize:34,marginTop:8}}>Tulis di komentar ya!</div>
    </div>}
    <Caption t={t}/>
  </AbsoluteFill>;
}
export const DailyReward:React.FC=()=>{
  const frame=useCurrentFrame();const {fps}=useVideoConfig();const t=frame/fps;
  const [ready]=useState(()=>delayRender('fonts'));
  useEffect(()=>{const done=()=>continueRender(ready);
    const loadFont=async(name:string,path:string,desc?:any)=>{const b64=await (await fetch(staticFile(path))).text();const bin=atob(b64.trim());const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const f=new FontFace(name,buf,desc);await f.load();document.fonts.add(f);};
    Promise.all([loadFont('Archivo Black','fonts/ArchivoBlack.ttf.gz.b64'),loadFont('Montserrat','fonts/Montserrat-ExtraBold.ttf.gz.b64',{weight:'800'})]).then(done).catch(done);
  },[ready]);
  // NOTE: no <Audio> in preview — Ghaisan voice pending approval; master mix
  // (-14 LUFS) muxed once at final render, chunks muted.
  return <AbsoluteFill style={{background:'#8EC9F2'}}>
    <ThreeCanvas width={1080} height={1920} shadows
      camera={{position:[0,3.1,11.6],fov:42,near:0.1,far:240}}
      gl={{antialias:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.12}}
      onCreated={({gl})=>{gl.shadowMap.type=THREE.PCFSoftShadowMap;
        gl.outputColorSpace=THREE.SRGBColorSpace;}} dpr={1}>
      <Scene t={t}/>
    </ThreeCanvas>
    <Overlay t={t}/>
  </AbsoluteFill>;
};
