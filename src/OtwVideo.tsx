import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree,useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import * as THREE from 'three';
import {Pen, bodyFront, Outfit, Expr} from './videos/indonesia-maju/rail/toon';
import {LIGHTS} from './videos/indonesia-maju/rail/lights';

// BILANG OTW LANGSUNG TELEPORT — cartoon-3d-short-v3 template #1 Rail look
// (Indonesia Maju v3 approved style): painted mode, face v3.3 emote, hit()
// acting, life-layer idle, ink->DOF->grade, flat 2D bean-head ink-outline
// characters (canvas textures) in a painted 3D kampung, golden-hour light,
// LONG soft shadows, vignette, insert close-ups, gliding camera, aerial
// sunrise ending. Afriezza overrides: burned-in phrase captions (2-4 words,
// white uppercase, yellow keyword), 30fps, 125.88s. Original story/cast.
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const seg=(t:number,a:number,b:number)=>clamp((t-a)/(b-a));
const ease=(t:number)=>1-Math.pow(1-clamp(t),3);
const FONT="'Archivo Black','Arial Black',sans-serif";
const FONTUI="'Montserrat',Arial,sans-serif";
type V3=[number,number,number];
const INK='#241726'; // plum ink (skill bible/characters.md)
const smoother=(t:number)=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10);};
// hit(): fast out, 28% overshoot, hold (skill acting curve, never smooth())
const hit=(n:number,d=4,os=0.28)=>{const u=clamp(n/d);return u>=1?1:1-Math.pow(1-u,3)+os*Math.sin(u*Math.PI)*(1-u);};

// ---------- canvas textures ----------
const cache=new Map<string,THREE.Texture>();
function ctex(key:string,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  if(cache.has(key))return cache.get(key)!;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  draw(cv.getContext('2d')!);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  cache.set(key,tx);
  if(cache.size>220){const k=cache.keys().next().value as string;cache.get(k)?.dispose();cache.delete(k);}
  return tx;
}
const signTex=(text:string,bg:string,fg='#FFFFFF')=>ctex('sign'+text+bg,1024,256,c=>{
  c.fillStyle=bg;c.fillRect(0,0,1024,256);
  c.strokeStyle='rgba(255,255,255,0.92)';c.lineWidth=10;c.strokeRect(14,14,996,228);
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
  let size=128;c.font=`900 ${size}px Montserrat, Arial`;
  while(c.measureText(text).width>930&&size>36){size-=8;c.font=`900 ${size}px Montserrat, Arial`;}
  c.fillText(text,512,138);
});
const skyTex=(kind:string)=>ctex('sky'+kind,64,512,c=>{
  const g=c.createLinearGradient(0,0,0,512);
  if(kind==='night'){g.addColorStop(0,'#101736');g.addColorStop(0.5,'#26306B');g.addColorStop(0.82,'#5A4A8A');g.addColorStop(1,'#C96A4A');}
  else if(kind==='dusk'){g.addColorStop(0,'#2B3A7A');g.addColorStop(0.45,'#7A4A8A');g.addColorStop(0.78,'#E8734A');g.addColorStop(1,'#FFB35C');}
  else if(kind==='sunset'){g.addColorStop(0,'#5A7AC8');g.addColorStop(0.4,'#E88A5A');g.addColorStop(0.75,'#FFB35C');g.addColorStop(1,'#FFD98A');}
  else{g.addColorStop(0,'#3E7FD2');g.addColorStop(0.38,'#7FA8D8');g.addColorStop(0.72,'#E8A868');g.addColorStop(1,'#FFD08A');}
  c.fillStyle=g;c.fillRect(0,0,64,512);
});
const glowTex=()=>ctex('glow',256,256,c=>{
  const g=c.createRadialGradient(128,128,8,128,128,128);
  g.addColorStop(0,'rgba(255,244,190,1)');g.addColorStop(0.28,'rgba(255,214,120,0.85)');
  g.addColorStop(0.62,'rgba(255,180,90,0.30)');g.addColorStop(1,'rgba(255,180,90,0)');
  c.fillStyle=g;c.fillRect(0,0,256,256);
});
const groundTex=(base:string,line:string,key:string,rx=9,ry=9)=>{const tx=ctex('g'+key,256,256,c=>{
  c.fillStyle=base;c.fillRect(0,0,256,256);
  for(let i=0;i<1500;i++){const g=Math.random()*34-17|0;
    c.fillStyle=`rgba(${140+g},${125+g},${105+g},0.32)`;
    c.fillRect(Math.random()*256,Math.random()*256,3,3);}
  c.strokeStyle=line;c.lineWidth=5;c.strokeRect(0,0,256,256);
  c.beginPath();c.moveTo(128,0);c.lineTo(128,256);c.moveTo(0,128);c.lineTo(256,128);c.stroke();
});tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(rx,ry);return tx;};
const wallTex=(base:string)=>{const tx=ctex('wall'+base,256,256,c=>{
  c.fillStyle=base;c.fillRect(0,0,256,256);
  let seed=base.length*131+7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<260;i++){c.strokeStyle=rnd()>0.5?'rgba(255,244,220,0.13)':'rgba(60,44,70,0.10)';
    c.lineWidth=2+rnd()*5;c.beginPath();const x=rnd()*256,y=rnd()*256;
    c.moveTo(x,y);c.lineTo(x+18+rnd()*42,y+(rnd()-0.5)*7);c.stroke();}
  c.strokeStyle='rgba(52,38,58,0.34)';c.lineWidth=2.4;
  for(let y=0;y<=256;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();
    for(let x=((y/32)%2)*32;x<256;x+=64){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+32);c.stroke();}}
  const vg=c.createLinearGradient(0,0,0,256);vg.addColorStop(0,'rgba(255,220,170,0.14)');
  vg.addColorStop(1,'rgba(38,34,84,0.24)');c.fillStyle=vg;c.fillRect(0,0,256,256);
});tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(2,2);return tx;};
// modern glass tower facade with lit windows
const towerTex=(base:string,lit:string)=>ctex('tower'+base+lit,256,512,c=>{
  c.fillStyle=base;c.fillRect(0,0,256,512);
  for(let y=0;y<14;y++)for(let x=0;x<6;x++){
    const on=((x*7+y*13)%5)<2;
    c.fillStyle=on?lit:'rgba(190,228,250,0.85)';
    c.fillRect(14+x*40,16+y*35,28,24);c.strokeStyle='rgba(10,10,24,0.65)';c.lineWidth=3;c.strokeRect(14+x*40,16+y*35,28,24);}
});
// big-screen president speech / TV headline textures (drawn, clean text)
const screenTex=(kind:string)=>ctex('screen'+kind,1024,640,c=>{
  if(kind==='presiden'){
    const g=c.createLinearGradient(0,0,0,640);
    g.addColorStop(0,'#BFE3F7');g.addColorStop(1,'#FFE3B3');c.fillStyle=g;c.fillRect(0,0,1024,640);
    c.fillStyle='#E83A3A';c.fillRect(0,0,150,640);c.fillStyle='#FFFFFF';c.fillRect(150,0,60,640);
    // president bust: jas hitam, dasi merah, peci
    c.fillStyle='#1C1E26';c.beginPath();c.moveTo(330,640);c.quadraticCurveTo(350,430,512,420);
    c.quadraticCurveTo(674,430,694,640);c.closePath();c.fill();
    c.strokeStyle=INK;c.lineWidth=10;c.stroke();
    c.fillStyle='#FFFFFF';c.beginPath();c.moveTo(452,425);c.lineTo(572,425);c.lineTo(512,560);c.closePath();c.fill();
    c.fillStyle='#D92B2B';c.beginPath();c.moveTo(492,435);c.lineTo(532,435);c.lineTo(524,600);c.lineTo(500,600);c.closePath();c.fill();
    c.fillStyle='#FFD93B';c.beginPath();c.arc(612,500,20,0,7);c.fill();c.strokeStyle='#B8860B';c.lineWidth=5;c.stroke();
    c.fillStyle='#F0BE96';c.beginPath();c.ellipse(512,285,128,142,0,0,7);c.fill();
    c.strokeStyle=INK;c.lineWidth=12;c.stroke();
    c.fillStyle='#14161C';c.beginPath();c.moveTo(392,205);c.quadraticCurveTo(512,92,632,205);
    c.lineTo(622,258);c.quadraticCurveTo(512,222,402,258);c.closePath();c.fill();c.stroke();
    c.strokeStyle=INK;c.lineCap='round';c.lineWidth=15;
    c.beginPath();c.moveTo(424,272);c.lineTo(492,256);c.stroke();
    c.beginPath();c.moveTo(600,272);c.lineTo(532,256);c.stroke();
    c.lineWidth=13;
    c.beginPath();c.moveTo(430,308);c.lineTo(494,308);c.stroke();
    c.beginPath();c.moveTo(530,308);c.lineTo(594,308);c.stroke();
    c.strokeStyle='#7A2E2E';c.lineWidth=11;
    c.beginPath();c.moveTo(472,352);c.quadraticCurveTo(514,372,556,344);c.stroke();
    c.fillStyle='#C62828';c.fillRect(0,512,1024,128);
    c.fillStyle='#FFFFFF';c.textAlign='center';c.font='900 62px Montserrat, Arial';
    c.fillText('UANG RAKYAT KEMBALI',512,568);c.fillText('KE RAKYAT!',512,628);
  }else{ // tv korupsi
    c.fillStyle='#16264D';c.fillRect(0,0,1024,640);
    c.fillStyle='#E83A3A';c.fillRect(0,0,1024,110);
    c.fillStyle='#FFFFFF';c.textAlign='center';c.font='900 72px Montserrat, Arial';
    c.fillText('BERITA PAGI',512,80);
    // handcuffs
    c.strokeStyle='#D7DEE6';c.lineWidth=34;
    c.beginPath();c.arc(330,330,105,0,7);c.stroke();
    c.beginPath();c.arc(640,330,105,0,7);c.stroke();
    c.strokeStyle=INK;c.lineWidth=6;
    c.beginPath();c.arc(330,330,124,0,7);c.stroke();c.beginPath();c.arc(330,330,86,0,7);c.stroke();
    c.beginPath();c.arc(640,330,124,0,7);c.stroke();c.beginPath();c.arc(640,330,86,0,7);c.stroke();
    c.fillStyle='#FFD93B';for(let i=0;i<4;i++){c.beginPath();c.arc(455+i*22,300+((i%2)*36),15,0,7);c.fill();}
    // seized money stack
    c.fillStyle='#2E9E6B';c.fillRect(770,380,210,52);c.fillRect(782,326,210,52);c.fillRect(770,272,210,52);
    c.strokeStyle=INK;c.lineWidth=7;c.strokeRect(770,380,210,52);c.strokeRect(782,326,210,52);c.strokeRect(770,272,210,52);
    c.fillStyle='#FFFFFF';c.font='900 44px Montserrat, Arial';c.fillText('Rp',875,316);
    c.fillStyle='#FFD93B';c.font='900 84px Montserrat, Arial';
    c.fillText('KORUPSI',512,540);c.fillText('DIBERANTAS!',512,622);
  }
});

// ---------- 2D bean-head character painter (thick ink outline) ----------
type CharDef={skin?:string;hair?:string;hairStyle?:string;outfit:string;top:string;bottom?:string;
  accent?:string;expr?:string;armUp?:number;glasses?:boolean;mustache?:boolean;hijab?:string;
  beard?:string;build?:'adult'|'stout'|'kid'|'tall';tie?:string;bowtie?:string;sash?:string;
  mcFace?:boolean;pita?:boolean;meter?:'on'|'red'|'off';monocle?:boolean;gelang?:boolean;
  capHood?:boolean;twin?:boolean;ibuFace?:boolean;adikFace?:boolean};
// cast presets (Indonesian wardrobe)
const CAST:Record<string,CharDef>={
  afPajama:{outfit:'pajama',top:'#5AB0E8',bottom:'#3E7CB8',accent:'#FFD93B'},
  afKaos:{outfit:'kaos',top:'#FF7A1A',bottom:'#3E4A63'},
  adikPajama:{outfit:'pajamaPink',top:'#FF9EBB',bottom:'#FF7BAC',accent:'#FFFFFF',hair:'#4A2C17',hairStyle:'twintails'},
  adikDress:{outfit:'dress',top:'#FF7BAC',bottom:'#FFD93B',hair:'#4A2C17',hairStyle:'twintails'},
  ibuDaster:{outfit:'daster',top:'#8E44AD',bottom:'#7B2FBF',hairStyle:'bun'},
  ibuKebaya:{outfit:'kebaya',top:'#C6285A',bottom:'#7B2FBF',accent:'#FFD93B',hairStyle:'sanggul'},
  presiden:{outfit:'jas',top:'#1C1E26',bottom:'#1C1E26',hairStyle:'peci',skin:'#F5C9A0'},
  kakek:{outfit:'batikSogan',top:'#7A4A21',bottom:'#5D4037',hairStyle:'peci',glasses:true,mustache:true,skin:'#C99067'},
  nenek:{outfit:'kebaya',top:'#5D7A3A',bottom:'#4A5D2F',accent:'#FFD93B',hairStyle:'sanggul',hair:'#8A8F98',glasses:true,skin:'#C99067'},
  bapakSarung:{outfit:'sarung',top:'#2E6B8A',bottom:'#7A3A5A',hairStyle:'peci',mustache:true},
  ojek:{outfit:'ojek',top:'#2E9E4F',bottom:'#263238',hairStyle:'helmet'},
  satpam:{outfit:'satpam',top:'#37474F',bottom:'#263238',hairStyle:'cap'},
  guru:{outfit:'guru',top:'#B8860B',bottom:'#5D4037',hairStyle:'bun',glasses:true},
  dokter:{outfit:'dokter',top:'#FFFFFF',bottom:'#37474F',hairStyle:'bun'},
  petani:{outfit:'petani',top:'#4A7A3A',bottom:'#5D4037',hairStyle:'caping',skin:'#C99067'},
  office:{outfit:'office',top:'#26355E',bottom:'#37474F',accent:'#C62828'},
  batikModern:{outfit:'batik',top:'#1E6B8A',bottom:'#263238'},
  batikMerah:{outfit:'batik',top:'#A62B2B',bottom:'#3E2723'},
};
Object.assign(CAST,{
  mc:{outfit:'kaos',top:'#FF7A1A',bottom:'#2E4A7A',skin:'#F5C9A0',hair:'#14100E',mcFace:true,meter:'on'},
  mcOff:{outfit:'kaos',top:'#FF7A1A',bottom:'#2E4A7A',skin:'#F5C9A0',hair:'#14100E',mcFace:true,meter:'off'},
  mcVest:{outfit:'petugas',top:'#FF8A1E',bottom:'#26355E',skin:'#F5C9A0',hairStyle:'cap',accent:'#26355E',mcFace:true,meter:'on',sash:'#FFE066'},
  ibu:{outfit:'kebaya',top:'#C6285A',bottom:'#6A2FBF',accent:'#FFD93B',hairStyle:'sanggul',skin:'#E8B088',meter:'on'},
  ibuOff:{outfit:'kebaya',top:'#C6285A',bottom:'#6A2FBF',accent:'#FFD93B',hairStyle:'sanggul',skin:'#E8B088',meter:'off'},
  adik:{outfit:'dress',top:'#FF7BAC',bottom:'#FFD93B',hair:'#3A2110',hairStyle:'twintails',skin:'#F8D2AC',pita:true,meter:'on',build:'kid'},
  adikRed:{outfit:'dress',top:'#FF7BAC',bottom:'#FFD93B',hair:'#3A2110',hairStyle:'twintails',skin:'#F8D2AC',pita:true,meter:'red',build:'kid'},
  adikOff:{outfit:'dress',top:'#FF7BAC',bottom:'#FFD93B',hair:'#3A2110',hairStyle:'twintails',skin:'#F8D2AC',pita:true,meter:'off',build:'kid'},
  kakekPipa:{outfit:'batikSogan',top:'#6B4A2A',bottom:'#4A3626',hair:'#C9CDD4',hairStyle:'hair',glasses:true,beard:'#D8DCE2',mustache:true,skin:'#C99067'},
  direktur:{outfit:'jas',top:'#1B2340',bottom:'#141A30',tie:'#FFC21F',mustache:true,monocle:true,build:'stout',skin:'#E8B088',hair:'#0E0C10'},
  kepala:{outfit:'satpam',top:'#263238',bottom:'#1B242B',hairStyle:'cap',accent:'#C62828',sash:'#C62828',mustache:true,skin:'#B87A4E'},
  petugas:{outfit:'petugas',top:'#FF8A1E',bottom:'#37474F',hairStyle:'cap',accent:'#1565C0',sash:'#FFE066',skin:'#C99067'},
  rich1:{outfit:'jas',top:'#0E5A5A',bottom:'#123A3A',bowtie:'#FFD93B',skin:'#F0BE96',hair:'#241812'},
  rich2:{outfit:'jas',top:'#6E1423',bottom:'#2A0E18',tie:'#FFD93B',mustache:true,build:'stout',skin:'#C99067'},
  rich3:{outfit:'skirt',top:'#8A6D1F',bottom:'#6E5410',hijab:'#FFD93B',hairStyle:'hijab',skin:'#E8B088'},
  pedagang:{outfit:'batik',top:'#1E7A46',bottom:'#263238',mustache:true,skin:'#B87A4E',hairStyle:'peci'},
});
const hijabNPC=(color:string,top:string):CharDef=>({outfit:'skirt',top,bottom:top,hijab:color,hairStyle:'hijab'});

// ---- Rail template #1 adaptation: characters drawn by rail/toon.ts bodyFront
// (600x1000 design, soles y=975, face v3.3 emote, plum ink, batik/jarik/hijab).
const EXPR_MAP:Record<string,Expr>={happy:'delighted',joy:'delighted',shock:'alarmed',awe:'awe',
  serious:'unimpressed',smug:'smug_content'};
function outfitOf(d:CharDef):Outfit{
  const skin=d.skin||'#F5C9A0'; // rail SKINS
  const base:Outfit={jacket:d.top,pants:d.bottom||'#37474F',boots:'#2A2438',skin,
    hat:d.capHood?'cap':d.hijab?'hijab':d.hairStyle==='peci'?'blangkon':d.hairStyle==='caping'?'cap':
      d.hairStyle==='helmet'?'cap':d.hairStyle==='cap'?'police':
      (d.hairStyle==='bun'||d.hairStyle==='sanggul')?'hair':'hair',
    cap:d.capHood?'#E83A3A':d.hijab||(d.hairStyle==='peci'?'#14161C':d.hairStyle==='caping'?'#D9B96A':d.accent||d.top),
    hair:d.hair||'#1E1A24',hairTop:0.30,hairdo:(d.hairStyle==='bun'||d.hairStyle==='sanggul')?'bun':undefined,
    glasses:d.glasses,moustache:d.mustache?d.hair||'#1E1A24':undefined,
    build:d.build||(d.outfit==='dress'||d.outfit==='pajamaPink'?'kid':'adult'),
    beard:d.beard,tie:d.tie,bowtie:d.bowtie,sash:d.sash,monocle:d.monocle};
  if(['batik','batikSogan','guru','daster'].includes(d.outfit))base.shirtBatik='rgba(255,214,130,0.95)';
  if(['dress','daster','kebaya','skirt','handuk'].includes(d.outfit)){base.jarik=d.bottom||d.top;(base as Outfit).jarikPlain=['dress','skirt','handuk'].includes(d.outfit);}
  if(d.outfit==='sarung'){base.jarik=d.bottom;base.jarikShort=false;}
  if(d.outfit==='jas'){base.tie=d.tie||'#B71C1C';base.beskap=false;}
  if(d.outfit==='office')base.tie=d.accent||'#C62828';
  if(d.outfit==='dokter')base.stetho=true;
  if(d.outfit==='kebaya')base.beskap=true;
  return base;
}
function railCharTex(d:CharDef,frame:number,seed:number):THREE.Texture{
  const armUp=Math.round((d.armUp||0)*2)/2; // quantize: texture cache bounded
  const blink=((frame+Math.floor(seed*37))%83)<4;
  const phase=Math.round(((frame/45)*1.6+seed)%1*4)/4;
  const key='rail'+JSON.stringify(d)+armUp+blink+phase;
  return ctex(key,600,1000,c=>{
    const pen=new Pen(c);
    bodyFront(pen,outfitOf(d),{mode:'stand',expr:(EXPR_MAP[d.expr||'happy']||(d.expr as Expr)||'delighted'),
      arm:armUp>0.25?'up':undefined,armK:armUp,armRaw:true,blink,phase,
      wave:armUp>0.75?phase:undefined,lean:armUp>0.25?-4:2,seed:Math.floor(seed*10)+3,
      talk:0});
    const kid=(d.build==='kid'||d.outfit==='dress'||d.outfit==='pajamaPink');
    // mcFace: natural brows from toon face (no double-drawn thick overlay)
    if(d.pita){ // adik ribbon, clear of the face
      c.fillStyle='#E83A6B';c.strokeStyle=INK;c.lineWidth=6;
      for(const sd of [-1,1]){c.beginPath();c.ellipse(398+sd*34,372,36,22,sd*0.55,0,7);c.fill();c.stroke();}
      c.beginPath();c.arc(398,372,17,0,7);c.fillStyle='#FFD93B';c.fill();c.stroke();
    }
    if(d.meter){ // chest meter: dial + saldo bar, red when critical, grey when off
      const y=kid?648:492,red=d.meter==='red',off=d.meter==='off';
      c.fillStyle=off?'#5A6270':'#1B2340';c.strokeStyle=INK;c.lineWidth=7;
      c.beginPath();(c as any).roundRect(246,y,108,92,18);c.fill();c.stroke();
      c.fillStyle=off?'#9AA2AE':red?'#FF3B30':'#37E08B';
      c.beginPath();c.arc(300,y+34,21,0,7);c.fill();c.strokeStyle='#FFFFFF';c.lineWidth=5;c.stroke();
      c.strokeStyle=INK;c.lineWidth=6;c.beginPath();c.moveTo(300,y+34);
      c.lineTo(300+(off?-14:red?15:9),y+(off?46:red?20:24));c.stroke();
      c.fillStyle='#FFFFFF';c.fillRect(262,y+66,76,13);
      c.fillStyle=off?'#6E7682':red?'#FF3B30':'#FFD93B';
      c.fillRect(262,y+66,off?0:red?23:58,13);
      c.strokeStyle=INK;c.lineWidth=4;c.strokeRect(262,y+66,76,13);
    }
    if(d.twin){ // adik twin ponytails, clear of face
      for(const sd of [-1,1]){
        c.fillStyle=d.hair||'#3A2110';c.strokeStyle=INK;c.lineWidth=7;
        c.beginPath();c.ellipse(300+sd*205,355,58,128,sd*0.28,0,7);c.fill();c.stroke();
        c.fillStyle='#E83A6B';c.beginPath();c.arc(300+sd*172,238,30,0,7);c.fill();c.stroke();
        c.fillStyle='#FFD93B';c.beginPath();c.arc(300+sd*172,238,13,0,7);c.fill();}
    }
    if(d.adikFace){c.fillStyle='rgba(255,110,150,0.5)';
      for(const sd of [-1,1]){c.beginPath();c.arc(300+sd*98,362,27,0,7);c.fill();}}
    if(d.ibuFace){c.fillStyle='#241726';c.beginPath();c.arc(394,366,8,0,7);c.fill();
      c.strokeStyle='#C6285A';c.lineWidth=8;c.lineCap='round';
      c.beginPath();c.moveTo(272,392);c.quadraticCurveTo(300,406,328,392);c.stroke();}
    if(d.capHood){ // red cap SEATED on head: dome bottom overlaps forehead, brim attached
      c.fillStyle='#E83A3A';c.strokeStyle=INK;c.lineWidth=8;
      c.beginPath();c.ellipse(300,206,126,80,0,Math.PI,0);c.closePath();c.fill();c.stroke();
      c.strokeStyle='rgba(0,0,0,0.25)';c.lineWidth=5;
      c.beginPath();c.moveTo(300,130);c.quadraticCurveTo(268,168,262,204);c.stroke();
      c.beginPath();c.moveTo(300,130);c.quadraticCurveTo(334,168,340,204);c.stroke();
      c.fillStyle='#C62828';c.strokeStyle=INK;c.lineWidth=8;
      c.beginPath();(c as any).roundRect(286,192,186,32,16);c.fill();c.stroke();
      c.fillStyle='#FFD93B';c.beginPath();c.arc(300,128,16,0,7);c.fill();c.stroke();
      c.strokeStyle=INK;c.lineWidth=7;c.fillStyle='rgba(0,0,0,0.14)';
      c.beginPath();(c as any).roundRect(208,648,184,104,26);c.fill();c.stroke();
      c.strokeStyle='#FFFFFF';c.lineWidth=10;c.lineCap='round';
      c.beginPath();c.moveTo(272,478);c.lineTo(262,552);c.stroke();
      c.beginPath();c.moveTo(328,478);c.lineTo(338,552);c.stroke();
      c.fillStyle='#FFD93B';c.beginPath();c.arc(262,560,11,0,7);c.fill();
      c.beginPath();c.arc(338,560,11,0,7);c.fill();}
    if(d.hairStyle==='helmet'){ // ojol helmet seated on head + strap
      c.fillStyle='#2E9E4F';c.strokeStyle=INK;c.lineWidth=8;
      c.beginPath();c.ellipse(300,214,132,88,0,Math.PI,0);c.closePath();c.fill();c.stroke();
      c.fillStyle='#FFFFFF';c.fillRect(282,132,36,76);
      c.strokeStyle=INK;c.lineWidth=6;c.strokeRect(282,132,36,76);
      c.fillStyle='#1B7A4B';c.beginPath();(c as any).roundRect(168,198,264,30,15);c.fill();c.stroke();
      c.strokeStyle='#37474F';c.lineWidth=9;c.beginPath();c.moveTo(392,226);c.quadraticCurveTo(400,300,356,352);c.stroke();}
    if(d.outfit==='pajama'){ // piyama stripes + buttons
      c.fillStyle='rgba(255,255,255,0.30)';
      for(const y of [520,600,680])c.fillRect(178,y,244,20);
      c.fillStyle='#FFD93B';c.strokeStyle=INK;c.lineWidth=4;
      for(const y of [500,565,630,695]){c.beginPath();c.arc(300,y,13,0,7);c.fill();c.stroke();}}
    if(d.outfit==='daster'){ // daster flower pattern
      for(let i=0;i<14;i++){const x=195+(i%4)*72,y=515+Math.floor(i/4)*78;
        c.fillStyle=i%2?'#FFD93B':'#FF9EBB';
        for(let k=0;k<5;k++){const a=k/5*Math.PI*2;
          c.beginPath();c.arc(x+Math.cos(a)*13,y+Math.sin(a)*13,10,0,7);c.fill();}
        c.fillStyle='#FFFFFF';c.beginPath();c.arc(x,y,8,0,7);c.fill();}}
    if(d.gelang){c.strokeStyle='#FFC21F';c.lineWidth=13;
      c.beginPath();c.arc(118,kid?760:640,30,0,7);c.stroke();
      c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.arc(118,kid?760:640,38,0,7);c.stroke();}
  });
}

type BeanProps={p:V3;def:CharDef;h?:number;ry?:number;bob?:number;tilt?:number;shadow?:boolean};
const Bean=({p,def,h=3.4,ry=0,bob=0,tilt=0,shadow=true}:BeanProps)=>{
  const frame=useCurrentFrame();const t=frame/45;
  const seed=p[0]*1.37+p[2]*2.11+h; // staggered, crowd never in sync
  const lifeBob=Math.sin(t*2.1+seed)*0.035+Math.sin(t*5.3+seed*2)*0.012; // breath
  const lifeTilt=Math.sin(t*0.9+seed)*0.028; // weight shift / head drift
  const H=h*1.38;const w=H*0.6;
  return <group position={p} rotation={[0,ry,tilt+lifeTilt]}>
    {shadow&&<mesh position={[h*0.62,0.03,0.16]} rotation={[-Math.PI/2,0,-0.34]}>
      <planeGeometry args={[h*1.85,w*0.5]}/>
      <meshBasicMaterial color="#2C2450" transparent opacity={0.38} depthWrite={false}/></mesh>}
    <mesh position={[0,H/2+bob+lifeBob,0]} castShadow>
      <planeGeometry args={[w,H]}/>
      <meshStandardMaterial map={railCharTex(def,frame,seed)} transparent alphaTest={0.08} roughness={0.9} side={THREE.DoubleSide}/>
    </mesh>
  </group>;
};
const beanAt=(def:CharDef,expr:string,armUp=0):CharDef=>({...def,expr,armUp});

// ---------- primitives / set pieces ----------
const B=({p,s,c,r=[0,0,0]}:{p:V3;s:V3;c:string;r?:V3})=>(
  <group position={p} rotation={r}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={s}/><meshStandardMaterial color={c} roughness={0.9}/></mesh>
    <lineSegments><edgesGeometry args={[new THREE.BoxGeometry(s[0]*1.002,s[1]*1.002,s[2]*1.002)]}/>
      <lineBasicMaterial color="#120E1C" transparent opacity={0.52}/></lineSegments>
  </group>);
const RB=({p,s,c,r=[0,0,0],rad=0.14}:{p:V3;s:V3;c:string;r?:V3;rad?:number})=>(
  <RoundedBox position={p} args={s} radius={rad} rotation={r} castShadow receiveShadow>
    <meshStandardMaterial color={c} roughness={0.85}/></RoundedBox>);
const Sph=({p,s,c}:{p:V3;s:V3;c:string})=>(
  <mesh position={p} scale={s} castShadow><sphereGeometry args={[1,20,16]}/>
    <meshStandardMaterial color={c} roughness={0.92}/></mesh>);
const Sign=({p,w,text,bg,ry=0}:{p:V3;w:number;text:string;bg:string;ry?:number})=>(
  <group position={p} rotation={[0,ry,0]}>
    <mesh position={[0,0,-0.035]}><planeGeometry args={[w*1.03,w/4*1.1]}/>
      <meshBasicMaterial color="#120E1C"/></mesh>
    <mesh><planeGeometry args={[w,w/4]}/><meshBasicMaterial map={signTex(text,bg)}/></mesh>
  </group>);
const Cloud=({p,s=1,warm=false}:{p:V3;s?:number;warm?:boolean})=>(
  <group position={p} scale={s}>
    <Sph p={[0,0,0]} s={[1.9,1.25,1.3]} c={warm?'#FFD9C4':'#F4F6FF'}/>
    <Sph p={[1.45,-0.3,0.15]} s={[1.25,0.95,1.1]} c={warm?'#FFD2BE':'#F2F8FF'}/>
    <Sph p={[-1.45,-0.35,-0.1]} s={[1.15,0.9,1.05]} c="#C9C4E4"/>
    <Sph p={[0.3,0.85,-0.15]} s={[1.25,1.05,1.05]} c={warm?'#FFF0E2':'#FFFFFF'}/>
    <Sph p={[-0.75,0.62,0.25]} s={[0.95,0.85,0.9]} c="#FFFFFF"/>
    <Sph p={[0.1,-0.55,0.3]} s={[1.5,0.7,1.1]} c="#E8E4F4"/>
  </group>);
const Tree=({p,s=1}:{p:V3;s?:number})=>(<group position={p} scale={s}>
  <mesh position={[0,1.6,0]} castShadow><cylinderGeometry args={[0.3,0.46,3.2,12]}/>
    <meshStandardMaterial color="#7A4A2B" roughness={1}/></mesh>
  <Sph p={[0,4.4,0]} s={[1.95,1.75,1.95]} c="#3E9E4F"/>
  <Sph p={[1.2,3.7,0.4]} s={[1.25,1.12,1.25]} c="#55B765"/>
  <Sph p={[-1.2,3.8,-0.3]} s={[1.15,1.05,1.15]} c="#2F8A42"/>
  <Sph p={[0.2,5.6,-0.2]} s={[1.15,0.98,1.15]} c="#6CC477"/>
  {[0.85,-0.75,0.25].map((x,i)=><Sph key={i} p={[x,3.9+i*0.55,1.45]} s={[0.18,0.18,0.18]} c="#E83A3A"/>)}
</group>);
const Lamp=({p,glow=0.35}:{p:V3;glow?:number})=>(<group position={p}>
  <mesh position={[0,2.6,0]} castShadow><cylinderGeometry args={[0.09,0.13,5.2,10]}/>
    <meshStandardMaterial color="#3A3F4A"/></mesh>
  <Sph p={[0,5.45,0]} s={[0.36,0.36,0.36]} c="#FFF3C4"/>
  <mesh position={[0,5.45,0]}><sphereGeometry args={[0.85,16,12]}/>
    <meshBasicMaterial color="#FFECB3" transparent opacity={glow} depthWrite={false}/></mesh>
</group>);
const Flag=({p,h=7,t=0}:{p:V3;h?:number;t?:number})=>(<group position={p}>
  <mesh position={[0,h/2,0]} castShadow><cylinderGeometry args={[0.07,0.09,h,10]}/>
    <meshStandardMaterial color="#D7DEE6" metalness={0.5} roughness={0.4}/></mesh>
  <Sph p={[0,h+0.14,0]} s={[0.16,0.16,0.16]} c="#FFD93B"/>
  {[0,1,2].map(i=><group key={i} position={[0.55+i*0.72,h-0.62+Math.sin(t*3+i*1.2)*0.07,0]}
      rotation={[0,Math.sin(t*3+i*1.2)*0.28,0]}>
    <B p={[0,0.36,0]} s={[0.74,0.72,0.05]} c="#E83A3A"/>
    <B p={[0,-0.36,0]} s={[0.74,0.72,0.05]} c="#FFFFFF"/></group>)}
</group>);
const Tower=({p,w,h,c,lit='#FFE9A8'}:{p:V3;w:number;h:number;c:string;lit?:string})=>(
  <group position={p}>
    <mesh position={[0,h/2,0]} castShadow receiveShadow>
      <boxGeometry args={[w,h,w*0.8]}/><meshStandardMaterial map={towerTex(c,lit)} roughness={0.6}/></mesh>
    <B p={[0,h+0.22,0]} s={[w+0.35,0.44,w*0.8+0.35]} c="#3A4A5E"/>
    <Sph p={[0,h+0.75,0]} s={[0.17,0.17,0.17]} c="#FF5A5A"/>
  </group>);
const Shop=({p,w=7,h=6.2,c,sign,signBg,awning}:{p:V3;w?:number;h?:number;c:string;sign?:string;signBg?:string;awning?:string})=>(
  <group position={p}>
    <mesh position={[0,h/2,0]} castShadow receiveShadow>
      <boxGeometry args={[w,h,4.6]}/><meshStandardMaterial map={wallTex(c)} roughness={0.95}/></mesh>
    <B p={[0,h+0.28,0.15]} s={[w+0.85,0.55,5.4]} c="#8A4B2F"/>
    <mesh position={[0,h+1.45,0]} rotation={[0,Math.PI/4,0]} castShadow>
      <coneGeometry args={[w*0.7,2.2,4]}/><meshStandardMaterial color="#B7412E" roughness={0.92}/></mesh>
    <B p={[-w/2+1.4,1.9,2.33]} s={[1.5,3.8,0.14]} c="#6B4226"/>
    <B p={[-w/2+1.4,1.9,2.42]} s={[1.22,3.5,0.08]} c="#8A5A33"/>
    <Sph p={[-w/2+1.9,1.9,2.52]} s={[0.1,0.1,0.1]} c="#FFD93B"/>
    <B p={[w/2-2.0,2.25,2.33]} s={[3.1,3.0,0.14]} c="#FFFFFF"/>
    <B p={[w/2-2.0,2.25,2.4]} s={[2.82,2.72,0.1]} c="#AEE3F7"/>
    {[-1,0,1].map(i=><group key={i}>
      <B p={[w/2-2.0+i*0.9,1.5,2.48]} s={[0.68,0.6,0.1]} c={['#E83A3A','#FFB020','#2E9E6B'][i+1]}/>
      <B p={[w/2-2.0+i*0.9,2.45,2.48]} s={[0.68,0.6,0.1]} c={['#1E88E5','#FF5A8A','#7B2FBF'][i+1]}/></group>)}
    {[-w/2+1.5,w/2-1.5].map((x,i)=><group key={i}>
      <B p={[x,h-2.55,2.33]} s={[1.6,1.6,0.14]} c="#FFFFFF"/>
      <B p={[x,h-2.55,2.4]} s={[1.34,1.34,0.1]} c="#FFE9A8"/>
      <B p={[x,h-3.5,2.58]} s={[1.75,0.34,0.5]} c="#7A4A2B"/>
      {[-0.52,0,0.52].map((dx,j)=><Sph key={j} p={[x+dx,h-3.24,2.62]} s={[0.22,0.22,0.22]}
        c={['#FF5A8A','#FFD93B','#FF7A1A'][j]}/>)}</group>)}
    {awning&&<group>
      <B p={[w/2-2.0,4.15,3.1]} s={[3.7,0.17,1.8]} c={awning} r={[0.32,0,0]}/>
      {[-1.5,-0.5,0.5,1.5].map((dx,i)=>
        <B key={i} p={[w/2-2.0+dx,4.18,3.1]} s={[0.48,0.19,1.82]} c="#FFFFFF" r={[0.32,0,0]}/>)}
    </group>}
    {sign&&<Sign p={[0,h-0.9,2.42]} w={Math.min(w-0.6,6.4)} text={sign} bg={signBg||'#1E5BD8'}/>}
  </group>);
const Stall=({p,sign,bg,awning}:{p:V3;sign:string;bg:string;awning:string})=>(
  <group position={p}>
    <B p={[0,1.05,0]} s={[4.4,1.55,2.3]} c="#A9743F"/>
    <B p={[0,1.92,0.32]} s={[4.65,0.2,2.75]} c="#C98F52"/>
    {[[-2.0,-1.0],[2.0,-1.0],[-2.0,1.0],[2.0,1.0]].map(([x,z],i)=>
      <mesh key={i} position={[x,2.6,z]} castShadow><cylinderGeometry args={[0.1,0.1,3.5,10]}/>
        <meshStandardMaterial color="#6B4226"/></mesh>)}
    <B p={[0,4.5,0]} s={[5.3,0.24,3.7]} c={awning} r={[0.15,0,0]}/>
    {[-2,-1,0,1,2].map(i=><B key={i} p={[i*1.02,4.53,0]} s={[0.5,0.26,3.72]} c="#FFFFFF" r={[0.15,0,0]}/>)}
    <Sign p={[0,5.25,1.85]} w={3.1} text={sign} bg={bg}/>
    {[-1.55,-0.52,0.52,1.55].map((x,i)=><group key={i}>
      <B p={[x,2.2,0.7]} s={[0.82,0.36,0.82]} c={['#E83A3A','#FFB020','#2E9E6B','#FF7A1A'][i]}/>
      <Sph p={[x,2.57,0.7]} s={[0.32,0.28,0.32]} c={['#FF8A5A','#FFD93B','#7ED957','#FF5A8A'][i]}/></group>)}
    <Sph p={[0,4.02,0.85]} s={[0.23,0.23,0.23]} c="#FFF3C4"/>
    <mesh position={[0,4.02,0.85]}><sphereGeometry args={[0.55,14,10]}/>
      <meshBasicMaterial color="#FFECB3" transparent opacity={0.32} depthWrite={false}/></mesh>
    <B p={[-2.95,0.48,0.85]} s={[0.95,0.95,0.95]} c="#A9743F"/>
    <B p={[-2.9,1.36,0.8]} s={[0.8,0.8,0.8]} c="#C98F52"/>
    <mesh position={[2.95,0.46,0.85]} castShadow><cylinderGeometry args={[0.44,0.52,0.92,14]}/>
      <meshStandardMaterial color="#8A5A33" roughness={1}/></mesh>
  </group>);
const Bus=({p,ry=0}:{p:V3;ry?:number})=>(<group position={p} rotation={[0,ry,0]}>
  <RB p={[0,1.85,0]} s={[7.6,2.5,2.5]} c="#2E9E6B" rad={0.5}/>
  <RB p={[0,2.45,1.06]} s={[6.9,1.15,0.5]} c="#BFE6F7" rad={0.22}/>
  {[-2.7,-1.35,0,1.35,2.7].map(x=><B key={x} p={[x,2.45,1.32]} s={[0.14,1.15,0.06]} c="#1B5E20"/>)}
  <B p={[0,1.28,1.27]} s={[7.0,0.5,0.06]} c="#FFFFFF"/>
  <Sign p={[0,3.42,0.4]} w={4.6} text="BUS LISTRIK" bg="#1B5E20"/>
  {[-2.6,2.6].map(x=><group key={x} position={[x,0.62,1.05]} rotation={[Math.PI/2,0,0]}>
    <mesh castShadow><cylinderGeometry args={[0.62,0.62,0.4,22]}/>
      <meshStandardMaterial color="#22242A" roughness={0.95}/></mesh>
    <mesh position={[0,0.22,0]}><cylinderGeometry args={[0.32,0.32,0.06,18]}/>
      <meshStandardMaterial color="#D7DEE6" metalness={0.6} roughness={0.35}/></mesh></group>)}
  <Sph p={[3.82,1.5,0.7]} s={[0.1,0.26,0.3]} c="#FFF3C4"/>
  <Sph p={[3.82,1.5,-0.7]} s={[0.1,0.26,0.3]} c="#FFF3C4"/>
  <B p={[0,3.28,0]} s={[2.6,0.3,1.4]} c="#37474F"/>
</group>);
const Train=({p}:{p:V3})=>(<group position={p}>
  <RB p={[0,0,0]} s={[13,1.9,2.1]} c="#E8EEF4" rad={0.7}/>
  <B p={[0,0.28,1.06]} s={[12.2,0.85,0.08]} c="#7ED6F7"/>
  <B p={[0,-0.62,1.06]} s={[12.4,0.42,0.08]} c="#E83A3A"/>
  {[-4.8,-2.4,0,2.4,4.8].map(x=><B key={x} p={[x,0.28,1.12]} s={[0.16,0.85,0.05]} c="#37474F"/>)}
  <RB p={[6.7,0,0]} s={[1.6,1.7,2.0]} c="#C62828" rad={0.6}/>
  <mesh position={[0,-1.55,0]}><sphereGeometry args={[1,16,10]}/>
    <meshBasicMaterial color="#7ED6F7" transparent opacity={0.28} depthWrite={false}/></mesh>
</group>);
const Motor=({p,ry,c}:{p:V3;ry:number;c:string})=>(<group position={p} rotation={[0,ry,0]}>
  <RB p={[0,0.82,0]} s={[0.6,0.6,2.25]} c={c} rad={0.24}/>
  <RB p={[0,1.28,-0.32]} s={[0.64,0.24,1.1]} c="#263238" rad={0.1}/>
  <RB p={[0,1.5,1.02]} s={[0.56,0.7,0.3]} c={c} rad={0.14}/>
  <B p={[0,1.9,0.97]} s={[1.0,0.14,0.14]} c="#37474F"/>
  {[1.02,-1.02].map((zz,j)=><group key={j} position={[0,0.45,zz]} rotation={[0,0,Math.PI/2]}>
    <mesh castShadow><cylinderGeometry args={[0.45,0.45,0.3,18]}/>
      <meshStandardMaterial color="#22242A"/></mesh></group>)}
  <Sph p={[0,1.58,1.2]} s={[0.2,0.16,0.07]} c="#FFF3C4"/>
</group>);
const solarTex=()=>ctex('solar',512,340,c=>{
  const g=c.createLinearGradient(0,0,512,340);g.addColorStop(0,'#3E8FE0');g.addColorStop(1,'#17457E');
  c.fillStyle=g;c.fillRect(0,0,512,340);
  c.strokeStyle='rgba(190,235,255,0.9)';c.lineWidth=5;
  for(let x=0;x<=512;x+=64){c.beginPath();c.moveTo(x,0);c.lineTo(x,340);c.stroke();}
  for(let y=0;y<=340;y+=57){c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke();}
  c.fillStyle='rgba(255,255,255,0.20)';c.beginPath();c.moveTo(0,340);c.lineTo(210,0);c.lineTo(330,0);c.lineTo(120,340);c.fill();
  c.strokeStyle='#0E1E38';c.lineWidth=16;c.strokeRect(0,0,512,340);});
const SolarPanel=({p,ry=0}:{p:V3;ry?:number})=>(<group position={p} rotation={[0,ry,0]}>
  <B p={[0,0.55,0]} s={[0.18,1.1,0.18]} c="#607080"/>
  <group position={[0,1.5,0]} rotation={[0.55,0,0]}>
    <B p={[0,0,0]} s={[3.3,0.12,2.2]} c="#17457E"/>
    <mesh position={[0,0.085,0]} rotation={[-Math.PI/2,0,0]}>
      <planeGeometry args={[3.24,2.14]}/><meshBasicMaterial map={solarTex()}/></mesh>
  </group>
</group>);
const Robot=({p,t}:{p:V3;t:number})=>(<group position={[p[0],p[1]+Math.sin(t*2.4)*0.09,p[2]]}>
  <RB p={[0,1.55,0]} s={[1.7,1.7,1.25]} c="#E8EEF4" rad={0.42}/>
  <RB p={[0,1.62,0.55]} s={[1.35,1.05,0.35]} c="#263238" rad={0.3}/>
  <Sph p={[-0.34,1.78,0.76]} s={[0.15,0.2,0.07]} c="#5AE8D8"/>
  <Sph p={[0.34,1.78,0.76]} s={[0.15,0.2,0.07]} c="#5AE8D8"/>
  <mesh position={[0,1.38,0.76]} rotation={[0,0,Math.PI]}><torusGeometry args={[0.24,0.06,8,20,Math.PI]}/>
    <meshStandardMaterial color="#5AE8D8"/></mesh>
  <RB p={[0,0.42,0]} s={[1.25,0.62,1.0]} c="#2E9E6B" rad={0.24}/>
  {[-1,1].map(s=><group key={s} position={[s*1.02,1.85,0]} rotation={[0,0,s*(0.5+Math.sin(t*2.4+s)*0.16)]}>
    <RB p={[0,-0.62,0]} s={[0.44,1.3,0.44]} c="#C9D4DE" rad={0.2}/>
    <Sph p={[0,-1.38,0]} s={[0.3,0.3,0.3]} c="#2E9E6B"/></group>)}
  <mesh position={[0,2.72,0]} castShadow><cylinderGeometry args={[0.05,0.05,0.55,8]}/>
    <meshStandardMaterial color="#607080"/></mesh>
  <Sph p={[0,3.08,0]} s={[0.17,0.17,0.17]} c="#FFD93B"/>
  <mesh position={[0,3.08,0]}><sphereGeometry args={[0.4,14,10]}/>
    <meshBasicMaterial color="#FFECB3" transparent opacity={0.35} depthWrite={false}/></mesh>
  <mesh position={[0,0.06,0.1]} rotation={[-Math.PI/2,0,-0.32]}>
    <planeGeometry args={[4.6,1.5]}/><meshBasicMaterial color="#3A2410" transparent opacity={0.26} depthWrite={false}/></mesh>
</group>);
const Drone=({p,t}:{p:V3;t:number})=>(<group position={[p[0]+Math.sin(t*0.9)*0.7,p[1]+Math.sin(t*2.8)*0.16,p[2]]}>
  <RB p={[0,0,0]} s={[1.15,0.42,1.15]} c="#37474F" rad={0.18}/>
  <Sph p={[0,-0.3,0.3]} s={[0.24,0.24,0.24]} c="#5AE8D8"/>
  {[[-0.85,-0.85],[0.85,-0.85],[-0.85,0.85],[0.85,0.85]].map(([x,z],i)=><group key={i} position={[x,0.16,z]}>
    <B p={[0,0,0]} s={[0.95,0.06,0.16]} c="#D7DEE6" r={[0,t*22+i,0]}/>
    <Sph p={[0,-0.06,0]} s={[0.13,0.13,0.13]} c="#E83A3A"/></group>)}
  {[-0.4,0,0.4].map((x,i)=><mesh key={i} position={[x,-1.15,0]} rotation={[Math.PI,0,0]}>
    <coneGeometry args={[0.3,1.9,12]}/>
    <meshBasicMaterial color="#7ED6F7" transparent opacity={0.30} depthWrite={false}/></mesh>)}
</group>);
const Bunting=({y=-9.5,z=-9.5,t=0}:{y?:number;z?:number;t?:number})=>(
  <>{Array.from({length:13},(_,i)=>{const u=i/12;const x=lerp(-11,11,u);
    const yy=y-Math.sin(u*Math.PI)*1.05;
    return <mesh key={i} position={[x,yy,z]} rotation={[0,Math.sin(t*2+i)*0.2,Math.PI]} castShadow>
      <coneGeometry args={[0.34,0.64,3]}/>
      <meshStandardMaterial color={['#E83A3A','#FFD93B','#1E88E5','#2E9E6B','#FF5A8A'][i%5]}/></mesh>;})}</>);

// ---------- golden-hour backdrop ----------
function Sky({t,kind='golden',sunY=16.8,sunX=-7.8,hills=true}:{t:number;kind?:string;sunY?:number;sunX?:number;hills?:boolean}){
  return <group>
    <mesh position={[0,17,-52]}><planeGeometry args={[170,72]}/>
      <meshBasicMaterial map={skyTex(kind)} fog={false}/></mesh>
    <mesh position={[sunX,sunY,-50]}><planeGeometry args={[13,13]}/>
      <meshBasicMaterial map={glowTex()} transparent depthWrite={false} fog={false}/></mesh>
    <mesh position={[sunX,sunY,-49.5]} scale={[2.0,2.0,0.4]}><sphereGeometry args={[1,20,16]}/><meshBasicMaterial color="#FFF0B0" fog={false}/></mesh>
    {[[-9,19.5,-46,0.75],[7,21,-48,0.9],[15,18.5,-44,0.6],[-17,18,-43,0.55],[0,22.5,-50,0.8],[-13,21.5,-48,0.65],[12,22,-49,0.7],[3,19,-45,0.5]]
      .map(([x,y,z,s],i)=><Cloud key={i} p={[x+Math.sin(t*0.08+i*1.7)*1.7,y,z]} s={s} warm={kind!=='golden'||i%2===0}/>)}
    {[0,1,2,3,4].map(i=>{const bx=-22+((t*1.1+i*9)%46),by=14.5+Math.sin(t*2+i*2.1)*0.5+(i%3);
      return <group key={'bird'+i} position={[bx,by,-40-i*1.5]}>
        {[-1,1].map(sd=><mesh key={sd} position={[sd*0.42,Math.sin(t*9+i)*0.16,0]} rotation={[0,0,sd*(0.5+Math.sin(t*9+i)*0.45)]}>
          <boxGeometry args={[0.85,0.09,0.22]}/><meshBasicMaterial color="#2E2A44" fog={false}/></mesh>)}
      </group>;})}
    {hills&&[[-28,-44,18],[0,-49,24],[29,-44,17]].map(([x,z,s],i)=>
      <Sph key={i} p={[x,-s*0.55,z]} s={[s,s*0.64,s*0.5]} c={i%2?'#5FA463':'#47854F'}/>)}
  </group>;
}
function Ground({base='#D8BE96',line='rgba(100,80,55,0.55)',keyName='pave'}:{base?:string;line?:string;keyName?:string}){
  return <group>
    <mesh position={[0,-0.02,-10]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[110,72]}/><meshStandardMaterial map={groundTex(base,line,keyName)} roughness={1}/></mesh>
    <mesh position={[0,0.01,6.5]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[110,7]}/><meshStandardMaterial map={groundTex('#C9A876','rgba(110,85,55,0.5)','path')} roughness={1}/></mesh>

  </group>;
}
function Skyline({z=-27,lit='#FFE9A8'}:{z?:number;lit?:string}){
  const towers:[number,number,number,string][]=[
    [-19,4.6,17,'#7A9CC4'],[-13.5,4,12.5,'#8FB4D8'],[-8.5,5,20,'#6E93BE'],
    [-2.5,4.2,14.5,'#93B8DC'],[3,5.2,22,'#7A9CC4'],[9,4,13,'#8FB4D8'],
    [14,4.8,18.5,'#6E93BE'],[19.5,4.2,11.5,'#93B8DC']];
  return <>{towers.map(([x,w,h,c],i)=><Tower key={i} p={[x,0,z-(i%3)*2.2]} w={w} h={h} c={c} lit={lit}/>)}</>;
}
function ForegroundProps(){
  return <group>
    <group position={[-3.55,0,3.6]}>
      <mesh position={[0,0.55,0]} castShadow><cylinderGeometry args={[0.74,0.57,1.1,14]}/>
        <meshStandardMaterial color="#C65B39"/></mesh>
      <Sph p={[0,1.68,0]} s={[0.98,1.02,0.98]} c="#3E9E4F"/>
      {[-0.42,0.15,0.52].map((x,i)=><Sph key={i} p={[x,2.3,0.46]} s={[0.21,0.21,0.21]}
        c={['#FF5A8A','#FFD93B','#FF7A1A'][i]}/>)}
    </group>
    <group position={[3.6,0,3.9]}>
      <B p={[0,0.5,0]} s={[1.08,1.0,1.08]} c="#A9743F"/>
      <B p={[0.12,1.44,-0.08]} s={[0.9,0.86,0.9]} c="#C98F52"/>
      <Sph p={[0.12,2.08,-0.08]} s={[0.35,0.31,0.35]} c="#FF8A5A"/>
      <Sph p={[-0.5,1.95,0.3]} s={[0.3,0.27,0.3]} c="#FFD93B"/>
    </group>
  </group>;
}
// background NPC slots: spaced, gentle bob, faces to camera — never overlapping actors
function CrowdRow({t,items}:{t:number;items:[number,number,CharDef,number][]}){
  return <>{items.map(([x,z,def,h],i)=>
    <Bean key={i} p={[x,0,z]} def={beanAt(def,i%3===0?'serious':'happy',0.55+Math.sin(t*3.4+i*1.3)*0.45)}
      h={h} bob={Math.abs(Math.sin(t*3.4+i*1.3))*0.14} tilt={Math.sin(t*3.4+i*1.3)*0.045}/>)}</>;
}

const grassTex=()=>ctex('grass',1024,256,c=>{
  c.clearRect(0,0,1024,256);
  let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<900;i++){
    const x=rnd()*1024,h=60+rnd()*165,w=2+rnd()*3.5,lean=(rnd()-0.5)*46;
    const cols=['#14532D','#1F6B34','#2E8A42','#3E9E4F','#0F4023'];
    c.strokeStyle=cols[i%5];c.lineWidth=w;c.lineCap='round';
    c.beginPath();c.moveTo(x,256);
    c.quadraticCurveTo(x+lean*0.4,256-h*0.6,x+lean,256-h);c.stroke();}
  for(let i=0;i<26;i++){c.fillStyle=['#FFD93B','#FF8FA8','#FFFFFF'][i%3];
    c.beginPath();c.arc(rnd()*1024,120+rnd()*110,5,0,7);c.fill();}
});
const GrassRow=({z=4.9}:{z?:number})=>(<group>
  <mesh position={[0,0.42,z]}><planeGeometry args={[30,1.25]}/>
    <meshStandardMaterial map={grassTex()} transparent alphaTest={0.12} roughness={1} side={THREE.DoubleSide}/></mesh>
  <mesh position={[0,0.24,z+1.15]}><planeGeometry args={[30,0.9]}/>
    <meshStandardMaterial map={grassTex()} transparent alphaTest={0.12} roughness={1} side={THREE.DoubleSide}/></mesh>
</group>);
// ---------- scenes ----------
// ---------- Blender GLB props (house, tombol, tangki, meteran, pipa, doll) ----------
const glbCache=new Map<string,any>(); const glbPending=new Map<string,Promise<any>>();
function loadGlb(name:string):Promise<any>{
  if(glbCache.has(name))return Promise.resolve(glbCache.get(name));
  let pr=glbPending.get(name);
  if(!pr){pr=fetch(staticFile(`props/${name}.glb.gz.b64`)).then(r=>r.text()).then(async b64=>{const bin=atob(b64.trim());const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
    const gltf:any=await new Promise((res,rej)=>new GLTFLoader().parse(buf,'',res,rej));
    gltf.scene.traverse((n:any)=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
    glbCache.set(name,gltf.scene);return gltf.scene;});
    glbPending.set(name,pr);}
  return pr;
}
const Glb=({name,p=[0,0,0],s=1,ry=0,rz=0}:{name:string;p?:V3;s?:number;ry?:number;rz?:number})=>{
  const [tpl,setTpl]=useState<any>(()=>glbCache.get(name)??null);
  useEffect(()=>{if(tpl)return;const h=delayRender('glb-'+name);let live=true;
    loadGlb(name).then(sc=>{if(live)setTpl(sc);continueRender(h);}).catch(()=>continueRender(h));
    return ()=>{live=false;};},[name,tpl]);
  const obj=React.useMemo(()=>tpl?tpl.clone(true):null,[tpl]);
  if(!obj)return null;
  return <primitive object={obj} position={p} rotation={[0,ry,rz]} scale={s}/>;
};
// president doll (Afriezza's model, Blender-imported): adik's comfort doll prop
const Doll=({p,s=0.62,t=0}:{p:V3;s?:number;t?:number})=>(
  <group position={[p[0],p[1]+Math.abs(Math.sin(t*2.2))*0.05,p[2]]} rotation={[0,Math.sin(t*0.9)*0.14,Math.sin(t*1.7)*0.03]}>
    <mesh position={[0,0.03,0.25]} rotation={[-Math.PI/2,0,-0.3]}>
      <planeGeometry args={[1.9*s,0.8*s]}/>
      <meshBasicMaterial color="#2C2450" transparent opacity={0.35} depthWrite={false}/></mesh>
    <Glb name="boneka-presiden" p={[0,0,0]} s={s}/>
  </group>);




// ---------- BILANG OTW LANGSUNG TELEPORT ----------
// 12 beats x 5s = 60s, 45fps, 2700 frames. Houses/warung/sekolah are Blender
// GLBs (blender_houses.py), spaced generously, never crammed/clipping.
Object.assign(CAST,{
  af:{outfit:'hoodie',top:'#12A5A0',bottom:'#2E4A7A',skin:'#F5C9A0',hair:'#14100E',mcFace:true,capHood:true},
  afPiyama:{outfit:'pajama',top:'#5AB0E8',bottom:'#3E7CB8',accent:'#FFD93B',skin:'#F5C9A0',hair:'#14100E',mcFace:true},
  afSeragam:{outfit:'kaos',top:'#FFFFFF',bottom:'#C62828',skin:'#F5C9A0',hair:'#14100E',mcFace:true,capHood:true},
  ibuTp:{outfit:'daster',top:'#8E44AD',bottom:'#7B2FBF',hairStyle:'bun',skin:'#E8B088',ibuFace:true},
  adikTp:{outfit:'dress',top:'#FF7BAC',bottom:'#FFD93B',hair:'#3A2110',hairStyle:'twintails',skin:'#F8D2AC',pita:true,twin:true,adikFace:true,build:'kid'},
  teman:{outfit:'kaos',top:'#2E9E4F',bottom:'#37474F',skin:'#B87A4E',hair:'#0E0C10'},
  temanHanduk:{outfit:'handuk',top:'#FFFFFF',bottom:'#26A6B5',skin:'#B87A4E',hair:'#0E0C10'},
  temanSeragam:{outfit:'kaos',top:'#FFFFFF',bottom:'#C62828',skin:'#B87A4E',hair:'#0E0C10'},
  ojolTp:{outfit:'ojek',top:'#2E9E4F',bottom:'#263238',hairStyle:'helmet',skin:'#C99067'},
  guruTp:{outfit:'guru',top:'#B8860B',bottom:'#5D4037',hairStyle:'bun',glasses:true,skin:'#E8B088'},
  pedagangTp:{outfit:'batik',top:'#1E7A46',bottom:'#263238',mustache:true,skin:'#B87A4E',hairStyle:'peci'},
  anak1:{outfit:'kaos',top:'#FFD93B',bottom:'#1565C0',skin:'#C99067',build:'kid'},
  anak2:{outfit:'kaos',top:'#FF5A8A',bottom:'#7B2FBF',skin:'#F0BE96',build:'kid',hairStyle:'bun'},
});

// ---------- props with hand contact ----------
const Phone=({p,text='OTW',s=1,rz=-0.08}:{p:V3;text?:string;s?:number;rz?:number})=>(
  <group position={p} rotation={[0,0,rz]} scale={s*0.68}>
    <RB p={[0,0,0]} s={[0.68,1.22,0.12]} c="#14161C" rad={0.14}/>
    <RB p={[0,0.02,0.07]} s={[0.56,1.06,0.04]} c="#DFF6FF" rad={0.08}/>
    <B p={[0,0.52,0.1]} s={[0.2,0.06,0.03]} c="#14161C"/>
    <Sign p={[0,0.2,0.12]} w={0.52} text={text} bg="#25D366"/>
    <RB p={[-0.12,-0.12,0.1]} s={[0.34,0.14,0.03]} c="#FFFFFF" rad={0.06}/>
    <RB p={[0.1,-0.32,0.1]} s={[0.38,0.14,0.03]} c="#C8F7C5" rad={0.06}/>
    <Sph p={[0,-0.52,0.1]} s={[0.05,0.05,0.03]} c="#37474F"/>
    <B p={[0.36,0.18,0]} s={[0.04,0.28,0.08]} c="#37474F"/>
  </group>);
const Chat=({p,text,w=2.2,bg='#25D366'}:{p:V3;text:string;w?:number;bg?:string})=>(
  <group position={p}>
    <Sign p={[0,0,0]} w={w} text={text} bg={bg}/>
    <mesh position={[-w*0.28,-w/8-0.22,-0.02]} rotation={[0,0,Math.PI]}>
      <coneGeometry args={[0.24,0.5,3]}/><meshBasicMaterial color={bg}/></mesh>
  </group>);
const Tas=({p,c='#E83A3A',s=1}:{p:V3;c?:string;s?:number})=>(
  <group position={p} scale={s}>
    <RB p={[0,0,0]} s={[1.0,1.25,0.55]} c={c} rad={0.24}/>
    <RB p={[0,0.34,0.3]} s={[0.82,0.5,0.12]} c="#FFD93B" rad={0.16}/>
    <RB p={[0,-0.28,0.31]} s={[0.6,0.55,0.12]} c="#FFFFFF" rad={0.14}/>
    <mesh position={[0,0.78,0]}><torusGeometry args={[0.3,0.07,10,24,Math.PI]}/>
      <meshStandardMaterial color="#263238"/></mesh>
    <Sph p={[0,0.34,0.4]} s={[0.13,0.13,0.07]} c="#E83A3A"/>
  </group>);
const Belanja=({p,s=1}:{p:V3;s?:number})=>(
  <group position={p} scale={s}>
    {[-0.42,0.42].map((x,i)=><group key={i} position={[x,0,0]}>
      <RB p={[0,0,0]} s={[0.78,0.95,0.5]} c={i?'#FFB020':'#26A6B5'} rad={0.14}/>
      <mesh position={[0,0.62,0]}><torusGeometry args={[0.24,0.055,8,20,Math.PI]}/>
        <meshStandardMaterial color="#263238"/></mesh>
      <Sph p={[-0.16,0.52,0.12]} s={[0.2,0.24,0.2]} c="#55B765"/>
      <Sph p={[0.18,0.56,0.1]} s={[0.17,0.2,0.17]} c={i?'#E83A3A':'#FF8A5A'}/>
      <B p={[0.02,0.78,-0.05]} s={[0.13,0.5,0.13]} c="#2E9E4F" r={[0,0,0.35]}/>
    </group>)}
  </group>);
const Paket=({p,s=1,rz=0}:{p:V3;s?:number;rz?:number})=>(
  <group position={p} rotation={[0,0,rz]} scale={s}>
    <B p={[0,0,0]} s={[1.15,0.9,0.85]} c="#C98F52"/>
    <B p={[0,0.47,0]} s={[1.17,0.08,0.3]} c="#8A5A33"/>
    <B p={[0,0,0.44]} s={[0.26,0.92,0.04]} c="#8A5A33"/>
    <Sign p={[0.02,-0.05,0.48]} w={0.78} text="PAKET" bg="#E8730C"/>
  </group>);
const Sapu=({p,rz=0.5}:{p:V3;rz?:number})=>(
  <group position={p} rotation={[0,0,rz]}>
    <mesh position={[0,1.15,0]} castShadow><cylinderGeometry args={[0.06,0.06,2.7,10]}/>
      <meshStandardMaterial color="#8A5A33"/></mesh>
    <mesh position={[0,-0.55,0]} castShadow><coneGeometry args={[0.42,1.15,14]}/>
      <meshStandardMaterial color="#E8C96A" roughness={1}/></mesh>
    <mesh position={[0,-0.08,0]}><torusGeometry args={[0.2,0.06,8,18]}/>
      <meshStandardMaterial color="#C62828"/></mesh>
  </group>);
const Gerobak=({p,sign='BAKSO'}:{p:V3;sign?:string})=>(
  <group position={p}>
    <B p={[0,1.35,0]} s={[2.5,1.5,1.5]} c="#26A6B5"/>
    <B p={[0,2.28,0.45]} s={[2.3,0.65,0.14]} c="#BFE6F7"/>
    <Sign p={[0,1.55,0.82]} w={2.1} text={sign} bg="#C62828"/>
    <B p={[0,2.95,0]} s={[2.9,0.18,2.0]} c="#E83A3A" r={[0.1,0,0]}/>
    {[-1.25,1.25].map(x=><mesh key={x} position={[x,2.45,0.8]} castShadow>
      <cylinderGeometry args={[0.06,0.06,1.15,8]}/><meshStandardMaterial color="#6B4226"/></mesh>)}
    {[-0.95,0.95].map(x=><group key={x} position={[x,0.48,0.72]} rotation={[0,0,Math.PI/2]}>
      <mesh castShadow><cylinderGeometry args={[0.48,0.48,0.22,20]}/>
        <meshStandardMaterial color="#22242A"/></mesh></group>)}
    <B p={[1.75,1.15,0.35]} s={[1.15,0.13,0.13]} c="#6B4226" r={[0,0,-0.18]}/>
    <B p={[1.75,1.15,-0.35]} s={[1.15,0.13,0.13]} c="#6B4226" r={[0,0,-0.18]}/>
    <mesh position={[-0.7,2.75,0.3]} castShadow><cylinderGeometry args={[0.42,0.42,0.5,18]}/>
      <meshStandardMaterial color="#D7DEE6" metalness={0.55} roughness={0.35}/></mesh>
    <Sph p={[0.55,2.72,0.35]} s={[0.3,0.24,0.3]} c="#FFD93B"/>
    <Sph p={[1.0,2.72,0.3]} s={[0.26,0.22,0.26]} c="#FF8A5A"/>
  </group>);
const Teddy=({p,s=1}:{p:V3;s?:number})=>(
  <group position={p} scale={s}>
    <Sph p={[0,0,0]} s={[0.62,0.72,0.5]} c="#B07A4A"/>
    <Sph p={[0,0.95,0.05]} s={[0.52,0.5,0.46]} c="#C98F52"/>
    {[-0.42,0.42].map(x=><group key={x}>
      <Sph p={[x,1.38,0]} s={[0.22,0.22,0.16]} c="#B07A4A"/>
      <Sph p={[x,1.38,0.13]} s={[0.12,0.12,0.07]} c="#FFD1DC"/>
      <Sph p={[x*1.55,0.28,0.28]} s={[0.24,0.42,0.24]} c="#B07A4A"/>
      <Sph p={[x*0.95,-0.72,0.32]} s={[0.27,0.24,0.34]} c="#B07A4A"/></group>)}
    <Sph p={[0,0.82,0.48]} s={[0.26,0.2,0.14]} c="#FFE3C9"/>
    <Sph p={[-0.2,1.05,0.46]} s={[0.07,0.09,0.05]} c="#14161C"/>
    <Sph p={[0.2,1.05,0.46]} s={[0.07,0.09,0.05]} c="#14161C"/>
    <Sph p={[0,0.88,0.6]} s={[0.1,0.08,0.06]} c="#7A2E2E"/>
    <Sph p={[0,-0.05,0.46]} s={[0.36,0.44,0.16]} c="#FFE3C9"/>
  </group>);
const Buku=({p,c='#1565C0'}:{p:V3;c?:string})=>(
  <group position={p} rotation={[0,0,-0.12]}>
    <B p={[0,0,0]} s={[0.85,1.1,0.18]} c={c}/>
    <B p={[0.05,0,0.1]} s={[0.72,0.98,0.04]} c="#FFFFFF"/>
    <Sign p={[0.02,0.18,0.14]} w={0.62} text="BUKU" bg={c}/>
  </group>);
const Ember=({p}:{p:V3})=>(
  <group position={p}>
    <mesh castShadow><cylinderGeometry args={[0.52,0.4,0.85,20]}/>
      <meshStandardMaterial color="#1E88E5" roughness={0.6}/></mesh>
    <mesh position={[0,0.44,0]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[0.47,20]}/><meshBasicMaterial color="#7ED6F7"/></mesh>
    <group position={[0.55,0.62,0.25]} rotation={[0,0,-0.5]}>
      <mesh castShadow><cylinderGeometry args={[0.24,0.19,0.34,16]}/>
        <meshStandardMaterial color="#FF5A8A"/></mesh>
      <B p={[0.34,0.12,0]} s={[0.5,0.09,0.09]} c="#FF5A8A"/></group>
  </group>);
const Baskom=({p}:{p:V3})=>(
  <group position={p}>
    <mesh castShadow><cylinderGeometry args={[0.62,0.42,0.5,20]}/>
      <meshStandardMaterial color="#E83A6B" roughness={0.6}/></mesh>
    <Sph p={[-0.25,0.32,0.1]} s={[0.3,0.26,0.3]} c="#55B765"/>
    <Sph p={[0.28,0.34,0.05]} s={[0.27,0.24,0.27]} c="#FF8A5A"/>
    <Sph p={[0,0.48,-0.12]} s={[0.28,0.24,0.28]} c="#FFD93B"/>
  </group>);
const TeleportFX=({p,lt,t,s=1}:{p:V3;lt:number;t:number;s?:number})=>{
  const pulse=0.85+Math.sin(t*9+p[0]*3)*0.13;
  return <group position={p} scale={s}>
    <mesh position={[0,2.5,-0.55]}><cylinderGeometry args={[1.25,1.5,5.2,24,1,true]}/>
      <meshBasicMaterial color="#7ED6F7" transparent opacity={0.04} depthWrite={false} side={THREE.DoubleSide}/></mesh>
    {[0.25,2.2,4.15].map((y,i)=><mesh key={i} position={[0,y,-0.2]} rotation={[Math.PI/2,0,t*(2+i)]}
      scale={pulse*(1-i*0.13)}>
      <torusGeometry args={[1.35,0.09,10,44]}/>
      <meshBasicMaterial color={i%2?'#FFD93B':'#35E0E6'} transparent opacity={0.9} depthWrite={false}/></mesh>)}
    {Array.from({length:12},(_,i)=>{const a=t*3.4+i/12*Math.PI*2;
      return <Sph key={i} p={[Math.cos(a)*1.55,0.5+((lt*1.4+i*0.43)%4.2),Math.sin(a)*0.55]}
        s={[0.11,0.11,0.11]} c={i%3?'#FFF3C4':'#35E0E6'}/>;})}
    <mesh position={[0,2.6,0.75]}><planeGeometry args={[3.6,5.6]}/>
      <meshBasicMaterial map={glowTex()} transparent opacity={0.10} depthWrite={false}/></mesh>
  </group>;
};
const Pop=({lt,at=0.4,children}:{lt:number;at?:number;children:React.ReactNode})=>{
  const k=hit((lt-at)*45,16,0.22);
  return <group scale={[Math.max(0.001,k),Math.max(0.001,k),1]}>{children}</group>;
};
// low flower foreground only — breathing room, nothing blocking actors
const FlowersFG=()=>(
  <group>
    {[-3.5,-2.9,2.9,3.5].map((x,i)=><group key={i} position={[x,0,4.7]}>
      <mesh position={[0,0.32,0]} castShadow><cylinderGeometry args={[0.42,0.33,0.64,12]}/>
        <meshStandardMaterial color={i%2?'#2E7D9E':'#C65B39'}/></mesh>
      <Sph p={[0,0.85,0]} s={[0.52,0.48,0.52]} c="#3E9E4F"/>
      {[-0.25,0.2].map((dx,j)=><Sph key={j} p={[dx,1.18,0.32]} s={[0.14,0.14,0.14]}
        c={j?'#FFD93B':'#FF5A8A'}/>)}
    </group>)}
  </group>);
// Blender kampung, houses far apart (centres 8.2 apart, clear gaps between fences)
const KampungWide=({t,center='rumah-krem',left='rumah-pink',right='rumah-biru',sign,signBg='#C62828'}:
  {t:number;center?:string;left?:string;right?:string;sign?:string;signBg?:string})=>(
  <group>
    <Sky t={t}/><Ground/>
    <Glb name={left} p={[-9.6,0,-15.2]} s={0.95}/>
    <Glb name={center} p={[0,0,-15.0]} s={center==='sekolah-kampung'?1.0:0.98}/>
    <Glb name={right} p={[9.6,0,-15.2]} s={0.95}/>
    {sign&&<Sign p={[0,7.4,-11.6]} w={4.8} text={sign} bg={signBg}/>}
    <Glb name="pohon-rindang" p={[-6.4,0,-9.2]} s={0.78}/>
    <Glb name="pohon-rindang" p={[6.5,0,-9.4]} s={0.75}/>
    <Lamp p={[-5.6,0,-4.6]}/><Lamp p={[5.7,0,-4.8]}/>
    <group position={[-5.9,0,-11.8]}>
      {[-1.6,1.6].map(x=><mesh key={x} position={[x,2.1,0]} castShadow>
        <cylinderGeometry args={[0.07,0.09,4.2,8]}/><meshStandardMaterial color="#6B4226"/></mesh>)}
      <B p={[0,4.05,0]} s={[3.3,0.05,0.05]} c="#37474F"/>
      {[-1.1,-0.35,0.45,1.15].map((x,i)=>
        <B key={i} p={[x,3.55+Math.sin(t*2.4+i)*0.05,0.04]} s={[0.62,0.95,0.05]}
          c={['#FF5A8A','#FFD93B','#35E0E6','#FFFFFF'][i]} r={[0,Math.sin(t*2.4+i)*0.14,0]}/>)}
    </group>
  </group>);
const Interior=({t,bath=false}:{t:number;bath?:boolean})=>(
  <group>
    <mesh position={[0,5.5,-7.2]} receiveShadow><planeGeometry args={[26,13]}/>
      <meshStandardMaterial map={wallTex(bath?'#BFE6F7':'#FFE3C9')} roughness={1}/></mesh>
    <mesh position={[0,-0.02,2]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[30,26]}/>
      <meshStandardMaterial map={groundTex(bath?'#9ED8E8':'#C98F52','rgba(110,70,35,0.5)',bath?'tile':'wood',7,5)} roughness={1}/></mesh>
    {/* window with living sky */}
    <group position={[-3.3,6.2,-7.0]}>
      <B p={[0,0,0]} s={[3.3,3.7,0.18]} c="#FFFFFF"/>
      <B p={[0,0,0.08]} s={[2.95,3.35,0.1]} c="#8ED0F7"/>
      <mesh position={[-0.75,0.95,0.16]}><planeGeometry args={[1.7,1.7]}/>
        <meshBasicMaterial map={glowTex()} transparent depthWrite={false}/></mesh>
      <Sph p={[-0.75,0.95,0.18]} s={[0.42,0.42,0.1]} c="#FFF0B0"/>
      <Cloud p={[0.75,0.75,0.15]} s={0.42}/>
      <Cloud p={[-0.55,-0.55,0.15]} s={0.34}/>
      <B p={[0,0,0.16]} s={[0.13,3.35,0.06]} c="#FFFFFF"/>
      <B p={[0,0,0.16]} s={[2.95,0.13,0.06]} c="#FFFFFF"/>
      <B p={[-1.78,0,0.22]} s={[0.55,3.9,0.14]} c="#FF8FA8"/>
      <B p={[1.78,0,0.22]} s={[0.55,3.9,0.14]} c="#FF8FA8"/>
    </group>
    <Sign p={[2.55,7.95,-7.0]} w={2.6} text={bath?'KAMAR MANDI':'OTW?'} bg={bath?'#1E88E5':'#E83A3A'}/>
    {/* rug */}
    <mesh position={[0,0.03,0.6]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <circleGeometry args={[3.1,36]}/><meshStandardMaterial color="#C6285A" roughness={1}/></mesh>
    <mesh position={[0,0.045,0.6]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[2.35,36]}/><meshStandardMaterial color="#FFD93B" roughness={1}/></mesh>
    {/* hanging lamp */}
    <mesh position={[0,10.6,-2.5]}><cylinderGeometry args={[0.04,0.04,2.2,8]}/>
      <meshStandardMaterial color="#37474F"/></mesh>
    <mesh position={[0,9.35,-2.5]} castShadow><coneGeometry args={[0.85,0.8,20]}/>
      <meshStandardMaterial color="#FFB020"/></mesh>
    <Sph p={[0,9.05,-2.5]} s={[0.3,0.3,0.3]} c="#FFF3C4"/>
    
  </group>);


// ---------- SPACIOUS REBUILD: 8 audio beats, breathing kampung ----------
// Camera wide (FOV42, z~21), max 4 actors/beat spaced far apart, Blender GLB
// houses/musholla/pos ronda/pohon/gerobak with generous gaps, everyone acting.
const BEAT_START=[0,8.504,16.706,23.874,31.107,38.256,45.426,53.29,60];
const typeArm=(t:number,ph=0)=>0.62+Math.sin(t*9+ph)*0.22;      // ketik HP
const waveArm=(t:number,ph=0)=>0.88+Math.sin(t*6+ph)*0.14;      // melambai
const carryArm=(t:number,ph=0)=>0.55+Math.sin(t*3.2+ph)*0.1;    // bawa barang
const sweepArm=(t:number)=>0.5+Math.sin(t*3.6)*0.3;             // menyapu

function W1Kamar({t,lt}:{t:number;lt:number}){
  return <group><Interior t={t}/>
    <group position={[-3.6,0,-3.6]}>
      <B p={[0,0.75,0]} s={[3.6,0.85,2.2]} c="#8A5A33"/>
      <RB p={[0,1.42,0]} s={[3.55,0.55,2.15]} c="#7ED6F7" rad={0.2}/>
      <RB p={[-0.4,1.72,0.25]} s={[2.4,0.28,1.8]} c="#FF8FA8" rad={0.14}/>
      <RB p={[-1.4,1.82,-0.25]} s={[1.0,0.34,1.2]} c="#FFFFFF" rad={0.16}/>
      <B p={[-1.9,1.7,0]} s={[0.28,2.6,2.25]} c="#6B4226"/>
      <Teddy p={[1.3,1.95,-0.5]} s={0.55}/>
    </group>
    <group position={[3.8,0,-3.4]}>
      <B p={[0,1.55,0]} s={[2.7,0.18,1.6]} c="#C98F52"/>
      {[[-1.2,-0.6],[1.2,-0.6],[-1.2,0.6],[1.2,0.6]].map(([x,z],i)=>
        <B key={i} p={[x,0.75,z]} s={[0.18,1.5,0.18]} c="#6B4226"/>)}
      <Buku p={[-0.7,2.05,0.15]} c="#E83A3A"/>
      <Tas p={[0.55,0.75,1.15]} c="#1565C0"/>
    </group>
    {/* Afriezza bangun, jalan kecil sambil ketik OTW */}
    <Bean p={[Math.sin(lt*0.9)*0.55,0,1.3]}
      def={beanAt(CAST.afPiyama,lt<4.6?'sleepy':'alarmed',typeArm(t))}
      h={3.85} bob={Math.abs(Math.sin(t*4.4))*0.1} tilt={Math.sin(t*4.4)*0.03}/>
    <Phone p={[Math.sin(lt*0.9)*0.55+0.68,3.15,1.78]} text="OTW" s={1.2}/>
    <Chat p={[1.65,5.9,0.8]} text="OTW!" w={2.1}/>
    {((lt>2.0&&lt<3.6)||lt>7.4)&&<TeleportFX p={[0,0,0.8]} lt={lt} t={t}/>}
  </group>;
}
function W2SekolahPiyama({t,lt}:{t:number;lt:number}){
  return <group><KampungWide t={t} center="sekolah-kampung" sign="SEKOLAH" signBg="#C62828"/>
    <Pop lt={lt} at={4.05}><group>
      <TeleportFX p={[-0.4,0,0.2]} lt={lt} t={t}/>
      <Bean p={[-1.0,0,1.7]} def={beanAt(CAST.afPiyama,'alarmed',waveArm(t))} h={3.85}
        bob={Math.abs(Math.sin(t*5.6))*0.12}/>
      <Phone p={[-0.28,3.35,2.18]} text="OTW" s={1.05}/>
      <Tas p={[-2.15,0.68,2.2]} c="#E83A3A"/>
    </group></Pop>
    <Bean p={[-3.05,0,-1.1]} def={beanAt(CAST.temanSeragam,'alarmed',waveArm(t,2))} h={3.6}/>
    <Buku p={[-3.65,2.4,-0.6]} c="#2E9E6B"/>
    <Bean p={[2.95,0,-0.9]} def={beanAt(CAST.guruTp,'alarmed',carryArm(t,1))} h={3.65}/>
    <Buku p={[3.6,2.55,-0.4]} c="#7B2FBF"/>
  </group>;
}
function W3TemanHanduk({t,lt}:{t:number;lt:number}){
  return <group><KampungWide t={t} center="sekolah-kampung" sign="SEKOLAH" signBg="#C62828"
      left="musholla-kampung"/>
    <Sign p={[-3.85,8.1,-12.6]} w={3.1} text="MUSHOLLA" bg="#1B7A4B"/>
    <Pop lt={lt} at={2.15}><group>
      <TeleportFX p={[0.3,0,0.1]} lt={lt} t={t}/>
      <Bean p={[0.3,0,1.7]} def={beanAt(CAST.temanHanduk,'alarmed',waveArm(t,1))} h={3.65}
        bob={Math.abs(Math.sin(t*5.8))*0.1}/>
      <B p={[-0.38,3.85,2.03]} s={[0.55,1.15,0.15]} c="#FFD93B" r={[0,0,0.16]}/>
      <Ember p={[1.7,0.45,2.3]}/>
      <Phone p={[1.05,3.35,2.18]} text="OTW" s={1.0}/>
    </group></Pop>
    <Chat p={[-1.35,5.55,0.6]} text="OTW!" w={2.0}/>
    <Bean p={[-3.05,0,-1.0]} def={beanAt(CAST.afPiyama,'laugh_xd',waveArm(t,3))} h={3.8}
      bob={Math.abs(Math.sin(t*5.2))*0.13}/>
    <Tas p={[-3.7,1.5,-0.5]} c="#E83A3A" s={0.92}/>
    <Bean p={[3.0,0,-1.1]} def={beanAt(CAST.guruTp,'alarmed',carryArm(t,2))} h={3.65}/>
    <Buku p={[3.65,2.55,-0.6]} c="#E83A3A"/>
  </group>;
}
const MotorDetail=({p}:{p:V3})=>(
  <group position={p}>
    {[-1.05,1.05].map((x,i)=><group key={i} position={[x,0.52,0]}>
      <mesh castShadow><torusGeometry args={[0.5,0.14,12,28]}/>
        <meshStandardMaterial color="#22242A" roughness={0.95}/></mesh>
      <mesh><cylinderGeometry args={[0.2,0.2,0.16,16]}/>
        <meshStandardMaterial color="#D7DEE6" metalness={0.6} roughness={0.35}/></mesh>
      {[0,1,2].map(k=><B key={k} p={[0,0,0.02]} s={[0.92,0.09,0.05]} c="#90A4AE" r={[0,0,k*Math.PI/3]}/>)}
    </group>)}
    <RB p={[-0.1,1.02,0]} s={[1.85,0.55,0.52]} c="#2E9E4F" rad={0.22}/>
    <RB p={[-0.55,1.42,0]} s={[1.15,0.28,0.55]} c="#263238" rad={0.12}/>
    <RB p={[0.88,1.45,0]} s={[0.42,1.05,0.55]} c="#2E9E4F" rad={0.16}/>
    <B p={[1.02,2.12,0]} s={[0.14,0.62,0.14]} c="#37474F" r={[0,0,-0.25]}/>
    <B p={[0.92,2.42,0]} s={[0.14,0.13,1.05]} c="#37474F"/>
    <Sph p={[1.14,1.78,0]} s={[0.16,0.2,0.24]} c="#FFF3C4"/>
    <RB p={[0.25,0.78,0.3]} s={[0.85,0.34,0.14]} c="#1B5E20" rad={0.1}/>
    <B p={[-1.28,1.35,0]} s={[0.55,0.42,0.6]} c="#37474F"/>
    <Sign p={[-1.28,1.38,0.32]} w={0.5} text="OJOL" bg="#2E9E4F"/>
  </group>);
function W4Ojol({t,lt}:{t:number;lt:number}){
  const ride=lerp(-2.3,0.7,seg(lt,0.6,6.4));
  return <group>
    <Sky t={t}/><Ground/>
    <Glb name="warung-kampung" p={[-5.2,0,-14.2]} s={0.98}/>
    <Sign p={[-3.6,6.55,-11.2]} w={3.6} text="WARUNG" bg="#2E7D32"/>
    <Glb name="pos-ronda" p={[5.6,0,-12.4]} s={1.0}/>
    <Sign p={[3.6,5.6,-10.2]} w={3.0} text="POS RONDA" bg="#37474F"/>
    <Glb name="rumah-pink" p={[-12.5,0,-16.5]} s={0.92}/>
    <Glb name="pohon-rindang" p={[0.2,0,-11.5]} s={0.8}/>
    <Lamp p={[-5.6,0,-4.8]}/><Lamp p={[5.7,0,-5.0]}/>
    
    {/* ojol naik motor melintasi kampung sambil bawa paket + HP */}
    <group position={[ride,0,1.9]}>
      <MotorDetail p={[0,0,0]}/>
      <Bean p={[-0.42,-0.18,-0.3]} def={beanAt(CAST.ojolTp,'laugh_xd',waveArm(t))} h={3.5}
        bob={Math.abs(Math.sin(t*8))*0.05} tilt={0.07}/>
      {/* bent seated legs: thigh forward, shin down to footboard */}
      <B p={[0.02,1.32,0.34]} s={[0.95,0.3,0.3]} c="#263238" r={[0,0,-0.18]}/>
      <B p={[0.42,0.92,0.36]} s={[0.28,0.85,0.28]} c="#263238" r={[0,0,0.1]}/>
      <B p={[0.55,0.52,0.38]} s={[0.55,0.16,0.3]} c="#37474F"/>
      <Paket p={[-1.42,1.95,0.1]} s={0.85} rz={0.04}/>
      <Phone p={[0.18,2.85,0.42]} text="OTW" s={0.95}/>
    </group>
    <TeleportFX p={[ride,0,1.3]} lt={lt} t={t} s={0.9}/>
    <Chat p={[ride+1.0,6.45,0.7]} text="OTW! OTW!" w={3.0}/>
    {/* Ibu melayani di warung, pelanggan menerima paket di pos ronda */}
    <Bean p={[-4.35,0,-6.4]} def={beanAt(CAST.ibuTp,'delighted',carryArm(t,1))} h={3.55}/>
    <Belanja p={[-5.25,1.9,-5.9]} s={0.95}/>
    <Bean p={[3.15,0,-1.1]} def={beanAt(CAST.teman,'delighted',waveArm(t,2))} h={3.6}/>
    <Paket p={[3.8,2.15,-0.6]} s={0.9}/>
  </group>;
}
function W5Pasar({t,lt}:{t:number;lt:number}){
  return <group>
    <Sky t={t}/><Ground/>
    <Glb name="rumah-pink" p={[-11,0,-16.5]} s={0.9}/>
    <Glb name="musholla-kampung" p={[11,0,-16.5]} s={0.9}/>
    <Sign p={[0,9.3,-12.5]} w={4.6} text="PASAR" bg="#2E7D32"/>
    <Stall p={[-3.3,0,-9.4]} sign="SAYUR SEGAR" bg="#2E7D32" awning="#2E9E6B"/>
    <Stall p={[3.3,0,-9.4]} sign="BUAH MANIS" bg="#E8730C" awning="#FFB020"/>
    <Glb name="pohon-rindang" p={[-7.2,0,-7.5]} s={0.72}/>
    <Glb name="gerobak-bakso" p={[4.6,0,-6.2]} s={0.85}/>
    <Sign p={[3.55,2.3,-5.3]} w={1.9} text="BAKSO" bg="#C62828"/>
    <Lamp p={[-5.6,0,-4.4]}/>
    <TeleportFX p={[0,0,-0.8]} lt={lt} t={t} s={1.3}/>
    <Bean p={[-3.15,0,-0.9]} def={beanAt(CAST.ibuTp,'alarmed',carryArm(t))} h={3.6} tilt={0.08}/>
    <Belanja p={[-3.85,1.9,-0.42]} s={0.95}/>
    <Bean p={[-1.15,0,1.8]} def={beanAt(CAST.af,'alarmed',typeArm(t))} h={3.85}
      bob={Math.abs(Math.sin(t*6))*0.1}/>
    <Phone p={[-0.45,3.3,2.28]} text="OTW" s={1.05}/>
    <Bean p={[1.35,0,0.5]} def={beanAt(CAST.teman,'alarmed',carryArm(t,2))} h={3.6} tilt={-0.06}/>
    <Baskom p={[2.15,1.8,0.98]}/>
    <Bean p={[3.2,0,-1.2]} def={beanAt(hijabNPC('#E83A6B','#C6285A'),'alarmed',carryArm(t,4))} h={3.5} tilt={-0.08}/>
    <Belanja p={[3.85,1.85,-0.72]} s={0.9}/>
    <Chat p={[0,6.15,0.4]} text="OTW!!!" w={2.7} bg="#E83A3A"/>
  </group>;
}
function W6IbuChaos({t,lt}:{t:number;lt:number}){
  return <group><KampungWide t={t} center="rumah-krem" right="musholla-kampung"/>
    <Sign p={[3.7,6.9,-12.6]} w={3.1} text="MUSHOLLA" bg="#1B7A4B"/>
    <Glb name="gerobak-bakso" p={[-4.6,0,-6.2]} s={0.85}/>
    <Sign p={[-3.3,2.65,-5.3]} w={1.9} text="BAKSO" bg="#C62828"/>
    <Pop lt={lt} at={1.85}><group>
      <TeleportFX p={[-0.7,0,0.1]} lt={lt} t={t}/>
      <Bean p={[-0.85,0,1.7]} def={beanAt(CAST.ibuTp,'alarmed',carryArm(t))} h={3.7}
        bob={Math.abs(Math.sin(t*5.6))*0.1}/>
      <Belanja p={[-1.8,1.95,2.18]} s={1.02}/>
      <Phone p={[-0.1,3.45,2.18]} text="OTW" s={1.02}/>
    </group></Pop>
    <Belanja p={[1.5,4.9+Math.sin(t*3)*0.16,-1.2]} s={0.85}/>
    <Baskom p={[-2.9,4.6+Math.cos(t*2.7)*0.14,-1.5]}/>
    <Bean p={[2.45,0,-0.3]} def={beanAt(CAST.af,'alarmed',typeArm(t,2))} h={3.85}/>
    <Phone p={[3.15,3.3,0.18]} text="OTW" s={1.0}/>
    <Bean p={[-2.85,0,-0.1]} def={beanAt(CAST.adikTp,'delighted',waveArm(t,1))} h={2.7}
      bob={Math.abs(Math.sin(t*5.8))*0.15}/>
    <Teddy p={[-3.5,1.45,0.4]} s={0.7}/>
  </group>;
}
function W7Jujur({t,lt}:{t:number;lt:number}){
  return <group><Interior t={t} bath/>
    <group position={[-4.1,0,-3.8]}>
      <mesh position={[0,4.4,0]} castShadow><cylinderGeometry args={[0.09,0.09,5.4,10]}/>
        <meshStandardMaterial color="#90A4AE" metalness={0.6} roughness={0.35}/></mesh>
      <B p={[0.55,7.05,0]} s={[1.2,0.16,0.16]} c="#90A4AE"/>
      <mesh position={[1.1,6.75,0]} castShadow><coneGeometry args={[0.55,0.55,18]}/>
        <meshStandardMaterial color="#D7DEE6" metalness={0.6} roughness={0.3}/></mesh>
      {[-0.3,0,0.3].map((dx,i)=><B key={i} p={[1.1+dx,5.55-((t*2.2+i*0.33)%1)*0.7,0.15]}
        s={[0.07,0.55,0.07]} c="#7ED6F7"/>)}
      <Ember p={[0.8,0.45,0.9]}/>
    </group>
    <Bean p={[0.2,0,1.6]} def={beanAt(CAST.afPiyama,'sheepish',typeArm(t))} h={3.85}/>
    <Phone p={[0.92,3.2,2.08]} text="JUJUR" s={1.25}/>
    <B p={[-0.55,3.95,1.92]} s={[0.52,1.05,0.15]} c="#35E0E6" r={[0,0,0.16]}/>
    <Chat p={[0.3,6.05,0.8]} text="BARU MAU MANDI" w={4.0}/>
    <Bean p={[-3.1,0,-0.5]} def={beanAt(CAST.ibuTp,'laugh_xd',carryArm(t,1))} h={3.6}
      bob={Math.abs(Math.sin(t*5))*0.11}/>
    <Belanja p={[-3.8,1.9,-0.02]} s={0.9}/>
    <Bean p={[3.15,0,-0.2]} def={beanAt(CAST.adikTp,'laugh_xd',waveArm(t,2))} h={2.7}
      bob={Math.abs(Math.sin(t*5.6))*0.14}/>
    <Teddy p={[3.8,1.45,0.3]} s={0.7}/>
  </group>;
}
function W8Jalan({t,lt}:{t:number;lt:number}){
  const walk=lerp(-1.7,0.9,seg(lt,0,3.6));
  return <group><KampungWide t={t} center="rumah-krem" left="pos-ronda"/>
    <Sign p={[-3.7,5.6,-12.4]} w={3.0} text="POS RONDA" bg="#37474F"/>
    <Glb name="gerobak-bakso" p={[4.6,0,-5.6]} s={0.85}/>
    <Sign p={[3.55,2.3,-4.7]} w={1.9} text="BAKSO" bg="#C62828"/>
    {/* Afriezza jalan kaki santai melambai */}
    <Bean p={[walk,0,1.85]} def={beanAt(CAST.afSeragam,'delighted',waveArm(t))} h={3.9}
      bob={Math.abs(Math.sin(t*5.4))*0.17} tilt={Math.sin(t*5.4)*0.045}/>
    <Tas p={[walk-1.05,2.1,1.3]} c="#E83A3A" s={0.95}/>
    <Chat p={[walk+1.7,6.1,0.8]} text="PAGI, BU!" w={2.7} bg="#1E88E5"/>
    {/* tetangga menyapu halaman, sapu bergerak */}
    <Bean p={[-3.1,0,-1.2]} def={beanAt(hijabNPC('#FFB020','#EF6C00'),'happy',sweepArm(t))} h={3.5}
      tilt={Math.sin(t*3.6)*0.05}/>
    <group position={[-2.4,0.1,-0.6]} rotation={[0,0,Math.sin(t*3.6)*0.28]}>
      <Sapu p={[0,0,0]} rz={-0.5}/></group>
    <group position={[3.15,0,-4.1]}>
      <B p={[0,0.72,0]} s={[1.9,0.16,0.62]} c="#8A5A33"/>
      <B p={[0,1.28,-0.3]} s={[1.9,0.14,0.12]} c="#A9743F"/>
      {[-0.8,0.8].map(x=><B key={x} p={[x,0.36,0]} s={[0.16,0.72,0.5]} c="#6B4226"/>)}
    </group>
    <Bean p={[3.15,0.62,-4.05]} def={beanAt(CAST.anak1,'delighted',waveArm(t,5))} h={2.25}
      bob={Math.abs(Math.sin(t*4.2))*0.05}/>
    {/* pedagang mendorong gerobak */}
    <Bean p={[3.25,0,-2.3]} def={beanAt(CAST.pedagangTp,'happy',carryArm(t,2))} h={3.5}
      bob={Math.abs(Math.sin(t*4.6))*0.08} tilt={0.06}/>
    <Bean p={[-3.05,0,-5.2]} def={beanAt(CAST.ibuTp,'happy',carryArm(t,3))} h={3.45}/>
    <Belanja p={[-3.8,1.85,-4.72]} s={0.88}/>
  </group>;
}
function W9SekolahRapi({t,lt}:{t:number;lt:number}){
  return <group><KampungWide t={t} center="sekolah-kampung" sign="SEKOLAH" signBg="#C62828"/>
    <Bean p={[-0.75,0,1.75]} def={beanAt(CAST.afSeragam,'delighted',waveArm(t))} h={3.9}
      bob={Math.abs(Math.sin(t*4.8))*0.1}/>
    <Tas p={[-1.8,2.1,1.23]} c="#1565C0" s={0.95}/>
    <Buku p={[0.0,2.65,2.23]} c="#E83A3A"/>
    <Bean p={[2.95,0,-0.5]} def={beanAt(CAST.guruTp,'delighted',waveArm(t,2))} h={3.65}/>
    <Buku p={[3.65,2.55,0.0]} c="#2E9E6B"/>
    <Chat p={[1.7,5.15,0.6]} text="PAGI, AFRIEZZA!" w={3.2} bg="#1E88E5"/>
    <Bean p={[-3.1,0,-0.6]} def={beanAt(CAST.temanSeragam,'delighted',waveArm(t,4))} h={3.6}/>
    <Tas p={[-3.8,1.55,-0.1]} c="#FFB020" s={0.9}/>
  </group>;
}
function W10Ending({t,lt}:{t:number;lt:number}){
  return <group>
    <Sky t={t} kind="sunset" sunY={13.5} sunX={8.5}/><Ground/>
    <Glb name="rumah-pink" p={[-9.6,0,-15.2]} s={0.95}/>
    <Glb name="rumah-krem" p={[0,0,-15.0]} s={0.98}/>
    <Glb name="musholla-kampung" p={[9.6,0,-15.2]} s={0.92}/>
    <Glb name="pohon-rindang" p={[-6.4,0,-9.2]} s={0.78}/>
    <Glb name="pohon-rindang" p={[6.5,0,-9.4]} s={0.75}/>
    <Lamp p={[-5.6,0,-4.6]} glow={0.55}/><Lamp p={[5.7,0,-4.8]} glow={0.55}/>
    
    <Bean p={[0,0,1.75]} def={beanAt(CAST.af,'alarmed',typeArm(t))} h={3.9}
      bob={Math.abs(Math.sin(t*5.2))*0.1}/>
    <Phone p={[0.8,3.4,2.23]} text="OTW?" s={1.3} rz={Math.sin(t*13)*0.05}/>
    <Chat p={[-1.9,6.3,0.7]} text="OTW?" w={2.4} bg="#E83A3A"/>
    {lt>1.0&&<TeleportFX p={[0,0,0.45]} lt={lt} t={t} s={0.9}/>}
    <Bean p={[-3.1,0,-0.5]} def={beanAt(CAST.ibuTp,'laugh_xd',carryArm(t,1))} h={3.65}/>
    <Belanja p={[-3.8,1.95,-0.02]} s={0.92}/>
    <Bean p={[3.15,0,-0.3]} def={beanAt(CAST.adikTp,'delighted',waveArm(t,2))} h={2.7}
      bob={Math.abs(Math.sin(t*5.8))*0.15}/>
    <Teddy p={[3.8,1.45,0.2]} s={0.72}/>
  </group>;
}
function Scene({t}:{t:number}){
  const bi=Math.max(0,BEAT_START.filter(s=>t>=s).length-1);
  const lt=t-BEAT_START[bi];
  const Beat=bi===0?W1Kamar:bi===1?W2SekolahPiyama:bi===2?W3TemanHanduk:bi===3?W4Ojol
    :bi===4?W5Pasar:bi===5?W6IbuChaos
    :bi===6?(lt<3.9?W7Jujur:W8Jalan):(lt<2.9?W9SekolahRapi:W10Ending);
  const slt=bi===6&&lt>=3.9?lt-3.9:bi===7&&lt>=2.9?lt-2.9:lt;
  return <>
    <color attach="background" args={[bi===7?'#F2A65A':'#F7C98A']}/>
    <fog attach="fog" args={['#E4CCA4',26,72]}/>
    <hemisphereLight args={['#BFD4F2','#3A3468',0.95]}/>
    <directionalLight position={[-21,11,14]} intensity={2.85} color="#FFB36B" castShadow
      shadow-mapSize={[1024,1024]} shadow-camera-left={-26} shadow-camera-right={26}
      shadow-camera-top={26} shadow-camera-bottom={-26} shadow-bias={-0.0004} shadow-radius={4}/>
    <directionalLight position={[16,10,20]} intensity={0.42} color="#6E7FD8"/>
    <CamRig t={t} bi={bi} lt={lt}/>
    <Beat t={t} lt={slt}/>
    <PostFX/>
  </>;
}
function CamRig({t,bi,lt}:{t:number;bi:number;lt:number}){
  const {camera}=useThree();
  useEffect(()=>{
    const u=lt/(BEAT_START[bi+1]-BEAT_START[bi]), dir=bi%2?1:-1;
    const interior=bi===0||(bi===6&&lt<3.9);
    const pos:V3=interior?[dir*lerp(0.4,-0.4,u),4.15,18.4-u*0.8]
      :[dir*lerp(0.45,-0.45,u),4.3,20.0-u*1.0];
    const look:V3=[0,3.95,-2.0];
    camera.position.set(pos[0],pos[1],pos[2]);
    camera.up.set(0,1,0);
    camera.lookAt(look[0],look[1],look[2]);
    (camera as THREE.PerspectiveCamera).fov=42;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  },[t,bi,lt,camera]);
  return null;
}
const POST_FRAG=`
precision highp float;
uniform sampler2D tCol; uniform sampler2D tDep;
uniform vec2 uRes; uniform float uCInf; uniform float uFocus; uniform float uNear; uniform float uFar;
varying vec2 vUv;
float linZ(vec2 uv){ float d=texture2D(tDep,uv).x;
  return (uNear*uFar)/((uFar-uNear)*d-uFar); }
float coc(float dist){ float c=uCInf*(1.0-uFocus/max(dist,0.1));
  if(c<0.0)c*=1.6; return clamp(c,-16.0,16.0); }
void main(){
  vec2 px=1.0/uRes;
  float dist=-linZ(vUv);
  float R=abs(coc(dist));
  vec3 col=texture2D(tCol,vUv).rgb; float wsum=1.0;
  if(R>0.6){
    for(int i=0;i<24;i++){
      float fi=float(i);
      float ang=fi*2.39996; float rr=sqrt((fi+0.5)/24.0)*R;
      vec2 suv=vUv+vec2(cos(ang),sin(ang))*rr*px;
      float sd=-linZ(suv); float sr=abs(coc(sd));
      if(sd>dist)sr=min(sr,R);
      float w=clamp(sr-rr+0.5,0.0,1.0);
      col+=texture2D(tCol,suv).rgb*w; wsum+=w;
    }
    col/=wsum;
  }
  float ink=0.0;
  for(int i=0;i<4;i++){
    vec2 o=(i==0?vec2(2.0,0.0):i==1?vec2(-2.0,0.0):i==2?vec2(0.0,2.0):vec2(0.0,-2.0))*px;
    float nd=-linZ(vUv+o);
    float jump=abs(nd-dist)/max(dist,1.0);
    ink=max(ink,smoothstep(0.012,0.05,jump));
    float l0=dot(texture2D(tCol,vUv).rgb,vec3(0.333));
    float l1=dot(texture2D(tCol,vUv+o).rgb,vec3(0.333));
    ink=max(ink,smoothstep(0.34,0.62,abs(l1-l0))*0.55);
  }
  col=mix(col,vec3(0.012,0.01,0.02),ink*0.94);
  col=pow(clamp(col*1.22,0.0,1.6),vec3(0.4545));
  col=clamp(col,0.0,1.0);
  col=mix(col,col*col*(3.0-2.0*col),0.22);
  float y=dot(col,vec3(0.2126,0.7152,0.0722));
  col=vec3(y)+1.06*(col-vec3(y));
  float wS=1.0-smoothstep(0.0,0.55,y); float wH=smoothstep(0.45,1.0,y);
  col+=wS*vec3(-0.018,-0.006,0.045)+wH*vec3(0.030,0.008,-0.026);
  vec2 p=vUv*2.0-1.0; float r=length(p)*0.7071;
  col*=1.0-0.32*smoothstep(0.48,1.0,r);
  col+=smoothstep(0.82,1.0,y)*vec3(0.05,0.035,0.01);
  gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);
}`;
function PostFX(){
  const {gl,scene,camera}=useThree();
  const state=React.useMemo(()=>{
    const rt=new THREE.WebGLRenderTarget(1080,1920,{samples:2});
    rt.depthTexture=new THREE.DepthTexture(1080,1920);
    const mat=new THREE.ShaderMaterial({
      uniforms:{tCol:{value:rt.texture},tDep:{value:rt.depthTexture},
        uRes:{value:new THREE.Vector2(1080,1920)},uCInf:{value:4},
        uFocus:{value:20},uNear:{value:0.1},uFar:{value:240}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
      fragmentShader:POST_FRAG,depthTest:false,depthWrite:false});
    const quadScene=new THREE.Scene();
    quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));
    const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    return {rt,mat,quadScene,quadCam};
  },[]);
  useFrame(()=>{
    gl.setRenderTarget(state.rt);
    gl.render(scene,camera);
    gl.setRenderTarget(null);
    gl.render(state.quadScene,state.quadCam);
  },1);
  return null;
}
// ---------- one-word captions (real timings from audio/words.json) ----------
const WORDS:[number,number,string][]=[[0.25,0.907,"Bayangin,"],[0.907,1.372,"bilang"],[1.372,1.719,"OTW,"],[1.719,2.308,"langsung"],[2.308,3.046,"teleport!"],[3.046,3.573,"Padahal"],[3.573,4.162,"Afriezza"],[4.162,4.503,"baru"],[4.503,5.036,"bangun,"],[5.036,5.377,"mata"],[5.377,5.966,"setengah"],[5.966,6.437,"merem,"],[6.437,6.902,"rambut"],[6.902,7.305,"kayak"],[7.305,7.77,"sarang"],[7.77,8.384,"burung."],[8.504,8.916,"Teman"],[8.916,9.398,"nanya,"],[9.398,9.873,"sampai"],[9.873,10.374,"mana?"],[10.374,10.976,"Afriezza"],[10.976,11.458,"jawab,"],[11.458,11.743,"OTW"],[11.743,12.434,"sekolah!"],[12.434,12.935,"Wush!"],[12.935,13.41,"Muncul"],[13.41,13.632,"di"],[13.632,14.241,"gerbang,"],[14.241,14.786,"piyama,"],[14.786,15.261,"sandal"],[15.261,15.673,"jepit"],[15.673,16.022,"beda"],[16.022,16.586,"warna."],[16.706,17.305,"Temannya"],[17.305,17.777,"bilang"],[17.777,18.06,"OTW"],[18.06,18.47,"kamar"],[18.47,19.03,"mandi."],[19.03,19.528,"Wush!"],[19.528,20.126,"Teleport"],[20.126,20.346,"ke"],[20.346,20.882,"antrean"],[20.882,21.354,"toilet"],[21.354,21.959,"sekolah,"],[21.959,22.305,"bawa"],[22.305,22.847,"handuk,"],[22.847,23.256,"pasta"],[23.256,23.754,"gigi."],[23.874,24.274,"Abang"],[24.274,24.613,"ojol"],[24.613,25.075,"bilang"],[25.075,25.419,"OTW,"],[25.419,25.881,"pindah"],[25.881,26.097,"ke"],[26.097,26.645,"rumah."],[26.645,26.922,"OTW"],[26.922,27.329,"lagi,"],[27.329,27.544,"ke"],[27.544,28.154,"warung."],[28.154,28.616,"Sekali"],[28.616,29.022,"lagi,"],[29.022,29.607,"nyangkut"],[29.607,29.823,"di"],[29.823,30.161,"atap"],[30.161,30.439,"pos"],[30.439,30.987,"ronda!"],[31.107,31.491,"Semua"],[31.491,32.053,"serempak"],[32.053,32.497,"bilang"],[32.497,32.905,"OTW."],[32.905,33.231,"Wush"],[33.231,33.556,"wush"],[33.556,34.024,"wush!"],[34.024,34.349,"Satu"],[34.349,34.674,"kota"],[34.674,35.236,"teleport"],[35.236,35.443,"ke"],[35.443,35.769,"satu"],[35.769,36.219,"titik,"],[36.219,36.84,"bertumpuk"],[36.84,37.224,"kayak"],[37.224,37.55,"nasi"],[37.55,38.136,"kucing."],[38.256,38.531,"Ibu"],[38.531,39.12,"telepon,"],[39.12,39.463,"Nak,"],[39.463,39.739,"Ibu"],[39.739,40.015,"OTW"],[40.015,40.622,"pulang!"],[40.622,41.106,"Wush!"],[41.106,41.382,"Ibu"],[41.382,41.842,"muncul"],[41.842,42.057,"di"],[42.057,42.522,"dapur,"],[42.522,42.86,"bawa"],[42.86,43.503,"belanjaan"],[43.503,43.779,"dan"],[43.779,44.3,"gerobak"],[44.3,44.699,"bakso"],[44.699,45.306,"nyasar."],[45.426,46.054,"Akhirnya"],[46.054,46.682,"Afriezza"],[46.682,47.185,"jujur,"],[47.185,47.482,"aku"],[47.482,47.846,"baru"],[47.846,48.144,"mau"],[48.144,48.646,"mandi,"],[48.646,49.076,"belum"],[49.076,49.532,"OTW."],[49.532,49.962,"Jalan"],[49.962,50.326,"kaki"],[50.326,50.895,"santai,"],[50.895,51.589,"menikmati"],[51.589,51.953,"pagi"],[51.953,52.383,"tanpa"],[52.383,53.17,"teleport."],[53.29,53.66,"Jujur"],[53.66,54.03,"lebih"],[54.03,54.536,"cepat."],[54.536,54.849,"Kamu"],[54.849,55.106,"tim"],[55.106,55.362,"OTW"],[55.362,55.908,"beneran,"],[55.908,56.221,"atau"],[56.221,56.477,"tim"],[56.477,56.791,"baru"],[56.791,57.354,"bangun?"],[57.354,57.724,"Tulis"],[57.724,57.923,"di"],[57.923,58.464,"komentar"],[58.464,58.8,"ya!"]];
const KEYWORDS=new Set(['OTW','TELEPORT','WUSH','PIYAMA','HANDUK','OJOL','WARUNG','DAPUR','BAKSO','JUJUR','MANDI','KOMENTAR','SEKOLAH','BANGUN']);
function Caption({t}:{t:number}){
  let cur=WORDS[0];
  for(const w of WORDS){if(t>=w[0])cur=w;else break;}
  if(t>59.2)return null;
  const age=t-cur[0];
  const pop=age<0.16?lerp(0.8,1.08,ease(age/0.1))-(age>0.1?(age-0.1)/0.06*0.08:0):1;
  const clean=cur[2].replace(/[^A-Za-z]/g,'').toUpperCase();
  return <div style={{position:'absolute',left:30,right:110,bottom:255,textAlign:'center',
    fontFamily:FONT,fontSize:96,lineHeight:1.05,transform:`scale(${pop})`,
    color:KEYWORDS.has(clean)?'#FFD21F':'#FFFFFF',
    textShadow:'6px 7px 0 rgba(10,8,24,0.98)',WebkitTextStroke:'3px rgba(10,8,24,0.95)'}}>
    {cur[2].toUpperCase()}
  </div>;
}
function Overlay({t}:{t:number}){
  const bi=Math.max(0,BEAT_START.filter(s=>t>=s).length-1);
  return <AbsoluteFill style={{fontFamily:FONTUI,pointerEvents:'none'}}>
    <div style={{position:'absolute',inset:0,
      background:'linear-gradient(180deg, rgba(255,150,60,0.16) 0%, transparent 30%, transparent 60%, rgba(30,28,84,0.38) 100%)'}}/>
    <div style={{position:'absolute',top:32,left:44,right:44,display:'flex',gap:7}}>
      {BEAT_START.slice(0,-1).map((_,i)=><div key={i} style={{flex:1,height:12,borderRadius:6,
        background:'rgba(36,22,16,0.45)',overflow:'hidden'}}>
        <div style={{height:'100%',width:`${seg(t,BEAT_START[i],BEAT_START[i+1])*100}%`,background:'#FFD93B',borderRadius:6}}/></div>)}
    </div>
    <div style={{position:'absolute',top:66,left:44,background:'#128C4B',border:'4px solid #FFFFFF',
      borderRadius:999,padding:'14px 34px 16px',boxShadow:'0 16px 38px rgba(0,0,0,0.42)'}}>
      <span style={{color:'#FFFFFF',fontFamily:FONT,fontSize:38,whiteSpace:'nowrap'}}>BILANG OTW = TELEPORT!</span>
    </div>
    {bi===7&&t>56.4&&<div style={{position:'absolute',left:300,bottom:470,width:520,
      transform:'rotate(-2deg)',background:'linear-gradient(150deg,#1B7A4B,#127A38)',
      border:'5px solid #FFFFFF',borderRadius:36,padding:'26px 32px',
      boxShadow:'0 24px 54px rgba(0,0,0,0.45)',textAlign:'center'}}>
      <div style={{color:'#D9F5E2',fontWeight:800,fontSize:31,letterSpacing:2}}>KALAU KAMU BILANG OTW…</div>
      <div style={{color:'#FFFFFF',fontFamily:FONT,fontSize:52,lineHeight:1.15,marginTop:8}}>JUJUR ATAU TELEPORT?</div>
      <div style={{color:'#FFE066',fontWeight:800,fontSize:32,marginTop:8}}>Tulis di komentar ya!</div>
    </div>}
    <Caption t={t}/>
  </AbsoluteFill>;
}
export const OtwTeleport:React.FC=()=>{
  const frame=useCurrentFrame();const {fps}=useVideoConfig();const t=frame/fps;
  const [ready]=useState(()=>delayRender('fonts'));
  useEffect(()=>{const done=()=>continueRender(ready);
    const loadFont=async(name:string,path:string,desc?:any)=>{const b64=await (await fetch(staticFile(path))).text();const bin=atob(b64.trim());const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const f=new FontFace(name,buf,desc);await f.load();document.fonts.add(f);};
    Promise.all([loadFont('Archivo Black','fonts/ArchivoBlack.ttf.gz.b64'),loadFont('Montserrat','fonts/Montserrat-ExtraBold.ttf.gz.b64',{weight:'800'})]).then(done).catch(done);
  },[ready]);
  return <AbsoluteFill style={{background:'#F7C98A'}}>
    <div style={{position:'absolute',inset:0,filter:'saturate(1.06) contrast(1.10) brightness(0.99)'}}>
    <ThreeCanvas width={1080} height={1920} shadows
      camera={{position:[0,4.3,20],fov:42,near:0.1,far:240}}
      gl={{antialias:true}} dpr={1}>
      <Scene t={t}/>
    </ThreeCanvas>
    </div>
    <Overlay t={t}/>
  </AbsoluteFill>;
};
