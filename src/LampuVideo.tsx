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
  const phase=Math.round(((frame/30)*1.6+seed)%1*4)/4;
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
        c.beginPath();c.ellipse(300+sd*192,382,42,102,sd*0.24,0,7);c.fill();c.stroke();
        c.fillStyle='#E83A6B';c.beginPath();c.arc(300+sd*168,262,26,0,7);c.fill();c.stroke();
        c.fillStyle='#FFD93B';c.beginPath();c.arc(300+sd*168,262,12,0,7);c.fill();}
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
  const frame=useCurrentFrame();const t=frame/30;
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

// ---------- LAMPU JALAN TERAKHIR TAKUT GELAP ----------
// 10 beats x 6s = 60s, 30fps, 1800 frames. Night kampung, Rail toon look.
Object.assign(CAST,{
  afN:{outfit:'kaos',top:'#FF7A1A',bottom:'#2E4A7A',skin:'#F5C9A0',hair:'#14100E',mcFace:true},
  adikN:{outfit:'dress',top:'#FF7BAC',bottom:'#FFD93B',hair:'#3A2110',hairStyle:'twintails',skin:'#F8D2AC',pita:true,twin:true,adikFace:true,build:'kid'},
  ibuN:{outfit:'kebaya',top:'#C6285A',bottom:'#6A2FBF',accent:'#FFD93B',hairStyle:'sanggul',skin:'#E8B088',ibuFace:true},
  pedagangN:{outfit:'batik',top:'#1E7A46',bottom:'#263238',mustache:true,skin:'#B87A4E',hairStyle:'peci'},
  rondaN:{outfit:'sarung',top:'#2E6B8A',bottom:'#7A3A5A',hairStyle:'peci',mustache:true,skin:'#C99067'},
  pembeliN:{outfit:'batik',top:'#A62B2B',bottom:'#3E2723',skin:'#F0BE96'},
  anakN:{outfit:'kaos',top:'#FFD93B',bottom:'#1565C0',skin:'#C99067',build:'kid'},
});
const DUR=62;
const STARTS=[0,8.806,15.758,21.319,25.491,35.223,43.102,47.6,51.908,57.006,69.056].map(s=>s*DUR/69.056);
const armWork=(t:number,ph=0)=>0.55+Math.sin(t*4.2+ph)*0.3;
const armHold=(t:number,ph=0)=>0.62+Math.sin(t*2.6+ph)*0.08;
const armPoint=(t:number)=>0.95+Math.sin(t*3)*0.05;
const walkBob=(t:number,ph=0)=>Math.abs(Math.sin(t*6.4+ph))*0.13;

// flicker amount 0..1 for hero lamp by beat
function lampLevel(bi:number,t:number,lt:number){
  if(bi===0){ if(lt<0.8)return 1; const p=(lt-0.8)%0.9; return p<0.45?0.95:0.12; } // panik kedip
  if(bi===3){ const p=lt%0.42; return p<0.2?1:0.08; } // makin panik
  if(bi===5){ const seq=[1,0,1,0,1,0,0,1,1,0,1,1,0,0]; return seq[Math.floor(lt*2.4)%seq.length]?1:0.1; } // sinyal
  if(bi>=9)return 1;
  if(bi===8)return 0.55+0.45*seg(lt,2.5,5.5);
  return 0.82+Math.sin(t*7)*0.1;
}
const HeroLamp=({p,level,mood}:{p:V3;level:number;mood:'scared'|'signal'|'proud'|'calm'})=>{
  const glow=0.12+level*0.5;
  return <group position={p}>
    <mesh position={[0,0.28,0]} castShadow><cylinderGeometry args={[0.42,0.55,0.56,14]}/>
      <meshStandardMaterial color="#2E3444"/></mesh>
    <mesh position={[0,3.1,0]} castShadow><cylinderGeometry args={[0.11,0.16,5.7,12]}/>
      <meshStandardMaterial color="#3A4152" metalness={0.4} roughness={0.5}/></mesh>
    {/* bracket arm + hanging cable box */}
    <B p={[0.55,5.62,0]} s={[1.25,0.14,0.14]} c="#3A4152"/>
    <B p={[-0.34,4.55,0.16]} s={[0.52,0.72,0.3]} c="#546E7A"/>
    <Sph p={[-0.34,4.72,0.34]} s={[0.09,0.09,0.05]} c={level>0.5?'#37E08B':'#FF3B30'}/>
    {/* lamp head: glass globe with face */}
    <mesh position={[1.05,5.98,0]} castShadow><coneGeometry args={[0.78,0.62,18]}/>
      <meshStandardMaterial color="#263238"/></mesh>
    <Sph p={[1.05,5.42,0]} s={[0.58,0.62,0.58]} c={level>0.4?'#FFE9A8':'#8A93A8'}/>
    <mesh position={[1.05,5.42,0]}><sphereGeometry args={[1.5,18,14]}/>
      <meshBasicMaterial color="#FFB35C" transparent opacity={glow*0.55} depthWrite={false}/></mesh>
    <mesh position={[1.05,5.42,0.75]}><planeGeometry args={[3.7,3.7]}/>
      <meshBasicMaterial map={glowTex()} transparent opacity={glow} depthWrite={false}/></mesh>
    {/* eyes on globe */}
    {[-0.2,0.2].map((dx,i)=><group key={i}>
      <Sph p={[1.05+dx,5.56,0.55]} s={[0.11,mood==='proud'?0.05:0.14,0.06]} c="#FFFFFF"/>
      <Sph p={[1.05+dx+(mood==='scared'?0.04:0),5.54,0.62]} s={[0.055,0.07,0.04]} c="#14161C"/>
    </group>)}
    {mood==='scared'
      ? <Sph p={[1.05,5.2,0.57]} s={[0.1,0.13,0.05]} c="#7A2E2E"/>
      : <mesh position={[1.05,5.24,0.57]} rotation={[0,0,Math.PI]}>
          <torusGeometry args={[0.15,0.04,8,18,Math.PI]}/><meshBasicMaterial color="#7A2E2E"/></mesh>}
    {/* cheek blush */}
    {[-0.36,0.36].map((dx,i)=><Sph key={i} p={[1.05+dx,5.34,0.5]} s={[0.1,0.07,0.04]} c="#FF9E7A"/>)}
    <pointLight position={[1.05,5.42,0.9]} intensity={level*46} distance={17} decay={1.7} color="#FFB35C"/>
    {/* light pool on wet road */}
    <mesh position={[1.05,0.04,0.9]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[2.7,28]}/>
      <meshBasicMaterial color="#FFB35C" transparent opacity={level*0.3} depthWrite={false}/></mesh>
  </group>;
};
const Cat=({p,s=1,shiver=0,sleep=false,rz=0}:{p:V3;s?:number;shiver?:number;sleep?:boolean;rz?:number})=>{
  const frame=useCurrentFrame();const t=frame/30;
  const sh=shiver*Math.sin(t*26)*0.035;
  return <group position={[p[0]+sh,p[1],p[2]]} rotation={[0,0,rz]} scale={s}>
    <Sph p={[0,0,0]} s={[0.52,0.42,0.4]} c="#F59A3C"/>
    <Sph p={[0.08,-0.12,0.3]} s={[0.36,0.3,0.18]} c="#FFE3C9"/>
    <Sph p={[0,0.52,0.08]} s={[0.42,0.4,0.38]} c="#F7A94B"/>
    {[-0.26,0.26].map((x,i)=><group key={i}>
      <mesh position={[x,0.92,0.05]} rotation={[0,0,x>0?-0.22:0.22]} castShadow>
        <coneGeometry args={[0.17,0.36,4]}/><meshStandardMaterial color="#F59A3C"/></mesh>
      <mesh position={[x,0.9,0.16]} rotation={[0,0,x>0?-0.22:0.22]}>
        <coneGeometry args={[0.09,0.2,4]}/><meshStandardMaterial color="#FFB3C1"/></mesh>
      {sleep
        ? <mesh position={[x*0.62,0.56,0.44]} rotation={[0,0,Math.PI]}><torusGeometry args={[0.09,0.028,8,14,Math.PI]}/><meshBasicMaterial color="#14161C"/></mesh>
        : <><Sph p={[x*0.62,0.58,0.43]} s={[0.075,0.1,0.04]} c="#1E4634"/>
            <Sph p={[x*0.62+0.03,0.63,0.47]} s={[0.03,0.04,0.02]} c="#FFFFFF"/></>}
      <Sph p={[x*1.5,-0.38,0.28]} s={[0.15,0.13,0.24]} c="#F59A3C"/>
    </group>)}
    <Sph p={[0,0.42,0.46]} s={[0.07,0.05,0.04]} c="#E83A6B"/>
    {[-0.34,0,0.34].map((x,i)=><B key={i} p={[x,0.3,0.34]} s={[0.11,0.3,0.06]} c="#D97A26" r={[0,0,x]}/>)}
    <group position={[-0.5,-0.1,-0.1]} rotation={[0,0,sleep?0.4:0.9+Math.sin(t*3.2)*0.25]}>
      <mesh position={[0,0.42,0]} castShadow><cylinderGeometry args={[0.09,0.12,0.95,10]}/>
        <meshStandardMaterial color="#F59A3C"/></mesh>
      <Sph p={[0,0.92,0]} s={[0.13,0.13,0.13]} c="#FFE3C9"/>
    </group>
    {sleep&&<Sign p={[0.62,1.05,0.3]} w={0.55} text="Zzz" bg="#26306B"/>}
  </group>;
};
const Ladder=({p,rz=0.32}:{p:V3;rz?:number})=>(<group position={p} rotation={[0,0,rz]}>
  {[-0.42,0.42].map(x=><mesh key={x} position={[x,2.6,0]} castShadow>
    <cylinderGeometry args={[0.09,0.09,5.4,10]}/><meshStandardMaterial color="#B07A4A" roughness={0.9}/></mesh>)}
  {[0.55,1.45,2.35,3.25,4.15,5.0].map(y=><mesh key={y} position={[0,y,0]} rotation={[0,0,Math.PI/2]} castShadow>
    <cylinderGeometry args={[0.07,0.07,0.86,10]}/><meshStandardMaterial color="#C98F52"/></mesh>)}
</group>);
const Senter=({p,rz=0,on=true}:{p:V3;rz?:number;on?:boolean})=>(<group position={p} rotation={[0,0,rz]}>
  <mesh rotation={[0,0,Math.PI/2]} castShadow><cylinderGeometry args={[0.13,0.16,0.62,14]}/>
    <meshStandardMaterial color="#E83A3A"/></mesh>
  <mesh position={[0.36,0,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[0.2,0.15,0.18,14]}/>
    <meshStandardMaterial color="#37474F"/></mesh>
  <Sph p={[0.46,0,0]} s={[0.07,0.15,0.15]} c={on?'#FFF3C4':'#9AA2AE'}/>
  {on&&<mesh position={[2.1,0,0]} rotation={[0,0,Math.PI/2]}>
    <coneGeometry args={[1.05,3.4,20,1,true]}/>
    <meshBasicMaterial color="#FFE9A8" transparent opacity={0.16} depthWrite={false} side={THREE.DoubleSide}/></mesh>}
</group>);
const Candle=({p,s=1,lit=true,t=0}:{p:V3;s?:number;lit?:boolean;t?:number})=>(<group position={p} scale={s}>
  <mesh position={[0,0.26,0]} castShadow><cylinderGeometry args={[0.13,0.15,0.52,12]}/>
    <meshStandardMaterial color="#FFF6E0"/></mesh>
  <B p={[0,0.06,0]} s={[0.42,0.1,0.42]} c="#C62828"/>
  {lit&&<><Sph p={[Math.sin(t*9+p[0]*7)*0.03,0.68,0]} s={[0.09,0.17,0.09]} c="#FFC21F"/>
    <mesh position={[0,0.68,0.12]}><planeGeometry args={[0.95,0.95]}/>
      <meshBasicMaterial map={glowTex()} transparent opacity={0.75} depthWrite={false}/></mesh>
    <pointLight position={[0,0.75,0.35]} intensity={3.2} distance={5.5} decay={1.8} color="#FFB35C"/></>}
</group>);
const Ketel=({p,rz=0}:{p:V3;rz?:number})=>(<group position={p} rotation={[0,0,rz]}>
  <Sph p={[0,0,0]} s={[0.42,0.4,0.42]} c="#B8C4CE"/>
  <mesh position={[0.44,0.14,0]} rotation={[0,0,-0.8]}><cylinderGeometry args={[0.07,0.11,0.5,10]}/>
    <meshStandardMaterial color="#8A97A5" metalness={0.6} roughness={0.35}/></mesh>
  <mesh position={[0,0.48,0]}><torusGeometry args={[0.3,0.05,8,20,Math.PI]}/>
    <meshStandardMaterial color="#37474F"/></mesh>
  <Sph p={[0,0.42,0]} s={[0.14,0.1,0.14]} c="#37474F"/>
</group>);
const Gelas=({p}:{p:V3})=>(<group position={p}>
  <mesh castShadow><cylinderGeometry args={[0.17,0.13,0.34,14]}/>
    <meshStandardMaterial color="#DFF6FF" transparent opacity={0.75} roughness={0.2}/></mesh>
  <mesh position={[0,-0.03,0]}><cylinderGeometry args={[0.145,0.115,0.24,14]}/>
    <meshStandardMaterial color="#B5651D"/></mesh>
</group>);
const Kentongan=({p,rz=0}:{p:V3;rz?:number})=>(<group position={p} rotation={[0,0,rz]}>
  <mesh castShadow><cylinderGeometry args={[0.17,0.2,0.95,14]}/><meshStandardMaterial color="#8A5A33"/></mesh>
  <B p={[0,0.1,0.18]} s={[0.1,0.55,0.05]} c="#3E2723"/>
  <mesh position={[0.42,-0.28,0.1]} rotation={[0,0,0.7]}><cylinderGeometry args={[0.045,0.045,0.62,8]}/>
    <meshStandardMaterial color="#C98F52"/></mesh>
  <Sph p={[0.62,-0.02,0.1]} s={[0.09,0.09,0.09]} c="#8A5A33"/>
</group>);
const Sepeda=({p,ry=0,t=0}:{p:V3;ry?:number;t?:number})=>(<group position={p} rotation={[0,ry,0]}>
  {[-0.95,0.95].map(x=><group key={x} position={[x,0.62,0]}>
    <mesh castShadow><torusGeometry args={[0.6,0.07,10,28]}/><meshStandardMaterial color="#22242A"/></mesh>
    {[0,1,2].map(i=><B key={i} p={[0,0,0]} s={[1.14,0.045,0.045]} c="#B8C4CE" r={[0,0,i*Math.PI/3+t*2.2]}/>)}
  </group>)}
  <B p={[0,1.05,0]} s={[1.7,0.1,0.1]} c="#E83A3A" r={[0,0,0.12]}/>
  <B p={[-0.55,0.95,0]} s={[1.0,0.09,0.09]} c="#C62828" r={[0,0,-0.62]}/>
  <B p={[0.72,1.15,0]} s={[0.09,0.85,0.09]} c="#37474F" r={[0,0,-0.3]}/>
  <B p={[0.92,1.62,0]} s={[0.09,0.09,0.72]} c="#37474F"/>
  <RB p={[-0.62,1.62,0]} s={[0.62,0.16,0.4]} c="#263238" rad={0.07}/>
  <B p={[1.18,1.05,0]} s={[0.5,0.55,0.6]} c="#C98F52"/>
  <Sph p={[1.28,1.02,0]} s={[0.12,0.12,0.12]} c="#FFF3C4"/>
  <mesh position={[1.7,0.95,0]} rotation={[0,0,Math.PI/2]}><coneGeometry args={[0.42,1.1,16,1,true]}/>
    <meshBasicMaterial color="#FFE9A8" transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide}/></mesh>
</group>);
const Sparks=({p,t,on}:{p:V3;t:number;on:boolean})=>{
  if(!on)return null;
  const burst=(t*2.7)%1<0.32;
  if(!burst)return null;
  return <group position={p}>
    {Array.from({length:9},(_,i)=>{const a=i/9*Math.PI*2+t*7;
      return <Sph key={i} p={[Math.cos(a)*0.34,Math.sin(a)*0.3,0.15]} s={[0.045,0.045,0.045]} c={i%2?'#FFD21F':'#7ED6F7'}/>;})}
    <mesh position={[0,0,0.2]}><planeGeometry args={[1.5,1.5]}/>
      <meshBasicMaterial map={glowTex()} transparent opacity={0.85} depthWrite={false}/></mesh>
  </group>;
};
function NightSky({t}:{t:number}){
  return <group>
    <mesh position={[0,17,-52]}><planeGeometry args={[170,72]}/>
      <meshBasicMaterial map={skyTex('night')} fog={false}/></mesh>
    {Array.from({length:70},(_,i)=>{
      const x=((i*37.7)%90)-45, y=9+((i*23.3)%26);
      const tw=0.5+0.5*Math.sin(t*2.4+i*1.9);
      return <mesh key={i} position={[x,y,-50]}><planeGeometry args={[0.16+tw*0.14,0.16+tw*0.14]}/>
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.35+tw*0.6} fog={false}/></mesh>;})}
    {/* crescent moon + glow, high right */}
    <mesh position={[10.5,20.5,-49]}><planeGeometry args={[11,11]}/>
      <meshBasicMaterial map={glowTex()} transparent opacity={0.38} depthWrite={false} fog={false}/></mesh>
    <mesh position={[10.5,20.5,-48.5]} scale={[1.7,1.7,0.35]}><sphereGeometry args={[1,24,18]}/>
      <meshBasicMaterial color="#FFF6D8" fog={false}/></mesh>
    <mesh position={[11.55,21.15,-48.2]} scale={[1.42,1.42,0.35]}><sphereGeometry args={[1,24,18]}/>
      <meshBasicMaterial color="#252E5E" fog={false}/></mesh>
    {[[-11,20,-46,0.8],[4,22.5,-48,0.95],[16,18.5,-44,0.62],[-19,18,-43,0.58],[-3,24,-50,0.85],[13,23.5,-49,0.7]]
      .map(([x,y,z,s],i)=><group key={i} position={[Math.sin(t*0.07+i*1.7)*1.6,0,0]}>
        <Cloud p={[x,y,z]} s={s}/></group>)}
    {[[-28,-44,18],[0,-49,24],[29,-44,17]].map(([x,z,s],i)=>
      <Sph key={i} p={[x,-s*0.55,z]} s={[s,s*0.64,s*0.5]} c={i%2?'#1E3A4A':'#16283E'}/>)}
  </group>;
}
function NightGround(){
  return <group>
    <mesh position={[0,-0.02,-10]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[110,72]}/><meshStandardMaterial map={groundTex('#2A3050','rgba(140,150,200,0.35)','nightpave')} roughness={1}/></mesh>
    {/* wet asphalt road strip */}
    <mesh position={[0,0.015,-2.2]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[110,6.4]}/><meshStandardMaterial color="#232842" roughness={0.35} metalness={0.25}/></mesh>
    {[-9,-6,-3,0,3,6,9].map(x=><mesh key={x} position={[x,0.03,-2.2]} rotation={[-Math.PI/2,0,0]}>
      <planeGeometry args={[1.5,0.22]}/><meshBasicMaterial color="#E8E4C8" transparent opacity={0.75}/></mesh>)}
    <mesh position={[0,0.01,3.4]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[110,4.6]}/><meshStandardMaterial map={groundTex('#3A4066','rgba(160,170,220,0.4)','nightwalk')} roughness={1}/></mesh>
    {/* puddle reflections */}
    {[[-3.4,-0.9,1.5],[2.9,-3.6,1.9],[-0.6,-4.6,1.2]].map(([x,z,s],i)=>
      <mesh key={i} position={[x,0.035,z]} rotation={[-Math.PI/2,0,0]} scale={[s,s*0.42,1]}>
        <circleGeometry args={[1,24]}/><meshBasicMaterial color="#FFB35C" transparent opacity={0.22} depthWrite={false}/></mesh>)}
  </group>;
}
// static kampung set, reused every beat (lit windows toggle with blackout)
function Kampung({t,lit}:{t:number;lit:number}){
  return <group>
    <NightSky t={t}/><NightGround/>
    <Glb name="rumah-pink" p={[-9.8,0,-15.4]} s={0.95}/>
    <Glb name="rumah-krem" p={[0.4,0,-15.2]} s={0.98}/>
    <Glb name="rumah-biru" p={[10.2,0,-15.4]} s={0.95}/>
    <Glb name="warung-kampung" p={[-6.9,0,-10.6]} s={0.8} ry={0.12}/>
    <Glb name="pos-ronda" p={[7.1,0,-10.8]} s={0.8} ry={-0.12}/>
    <Glb name="pohon-rindang" p={[-6.6,0,-8.6]} s={0.8}/>
    <Glb name="pohon-rindang" p={[6.7,0,-8.8]} s={0.76}/>
    {/* FULL BLENDER WORLD (saved .blend): jalan, pagar, bunting, tiang kabel, kendaraan parkir berjarak */}
    <Glb name="jalan-kampung" p={[0,0.03,-3.4]} s={1.35}/>
    <Glb name="pagar-pot" p={[-4.6,0,-9.8]} s={1.15}/>
    <Glb name="pagar-pot" p={[4.8,0,-9.8]} s={1.15}/>
    <Glb name="bunting-lampu" p={[0,6.9,-8.2]} s={1.25}/>
    <Glb name="tiang-listrik-kabel" p={[6.1,0,-8.4]} s={0.92}/>
    <Glb name="sepeda" p={[5.9,0,-4.9]} s={0.9} ry={0.35}/>
    <Glb name="motor-bebek" p={[-6.1,0,-4.7]} s={0.9} ry={-0.3}/>
    <Glb name="angkringan" p={[-3.35,0,-7.4]} s={0.92}/>
    <Glb name="lampu-jalan-hero" p={[-6.4,0,-5.4]} s={0.82}/>
    <Glb name="lampu-jalan-hero" p={[6.6,0,-5.4]} s={0.82} ry={3.14}/>
    {/* lit windows glow (fade with blackout) */}
    {[[-9.8,3.4],[0.4,3.6],[10.2,3.4],[-6.9,2.8],[7.1,2.9]].map(([x,y],i)=>
      <mesh key={i} position={[x,y,-12.4]}><planeGeometry args={[2.6,2.2]}/>
        <meshBasicMaterial map={glowTex()} transparent opacity={lit*0.55} depthWrite={false}/></mesh>)}
    {/* side street lamps: off during blackout, on at ending */}
    {[-6.2,6.4].map((x,i)=><group key={i} position={[x,0,-5.2]}>
      <mesh position={[0,2.6,0]} castShadow><cylinderGeometry args={[0.09,0.13,5.2,10]}/>
        <meshStandardMaterial color="#3A4152"/></mesh>
      <Sph p={[0,5.45,0]} s={[0.36,0.36,0.36]} c={lit>0.4?'#FFF3C4':'#5A6274'}/>
      <mesh position={[0,5.45,0.4]}><planeGeometry args={[3.2,3.2]}/>
        <meshBasicMaterial map={glowTex()} transparent opacity={lit*0.65} depthWrite={false}/></mesh>
      <pointLight position={[0,5.45,0.8]} intensity={lit*22} distance={14} decay={1.7} color="#FFD9A0"/>
    </group>)}
    {/* tiang listrik + sagging cables high above heads */}
    <group position={[-5.4,0,-7.6]}>
      <mesh position={[0,4.4,0]} castShadow><cylinderGeometry args={[0.14,0.2,8.8,10]}/>
        <meshStandardMaterial color="#4A4238"/></mesh>
      <B p={[0,8.3,0]} s={[2.6,0.16,0.16]} c="#4A4238"/>
      <B p={[0,7.6,0]} s={[2.0,0.14,0.14]} c="#4A4238"/>
    </group>
    {[8.3,7.6].map((y,i)=><group key={i}>
      {Array.from({length:22},(_,k)=>{const u0=k/22,u1=(k+1)/22;
        const x0=lerp(-6.6,7.6,u0),x1=lerp(-6.6,7.6,u1);
        const y0=y-Math.sin(u0*Math.PI)*1.15,y1=y-Math.sin(u1*Math.PI)*1.15;
        const len=Math.hypot(x1-x0,y1-y0);
        return <mesh key={k} position={[(x0+x1)/2,(y0+y1)/2,-7.6]}
          rotation={[0,0,Math.atan2(y1-y0,x1-x0)-Math.PI/2]}>
          <cylinderGeometry args={[0.028,0.028,len,6]}/>
          <meshBasicMaterial color="#0E1226"/></mesh>;})}
    </group>)}
    {/* jemuran + pagar + pots foreground edges */}
    <group position={[5.6,0,-6.4]}>
      {[-1.5,1.5].map(x=><mesh key={x} position={[x,2.0,0]} castShadow>
        <cylinderGeometry args={[0.07,0.09,4.0,8]}/><meshStandardMaterial color="#6B4226"/></mesh>)}
      <B p={[0,3.9,0]} s={[3.1,0.05,0.05]} c="#9AA2AE"/>
      {[-1.05,-0.35,0.4,1.1].map((x,i)=>
        <B key={i} p={[x,3.42+Math.sin(t*2.2+i)*0.05,0.04]} s={[0.58,0.9,0.05]}
          c={['#FF5A8A','#FFD93B','#35E0E6','#FFFFFF'][i]} r={[0,Math.sin(t*2.2+i)*0.14,0]}/>)}
    </group>
    {[-3.9,-2.6,3.1,4.2].map((x,i)=><group key={i} position={[x,0,2.6]}>
      <mesh position={[0,0.3,0]} castShadow><cylinderGeometry args={[0.4,0.32,0.6,12]}/>
        <meshStandardMaterial color={i%2?'#2E7D9E':'#C65B39'}/></mesh>
      <Sph p={[0,0.82,0]} s={[0.5,0.46,0.5]} c="#26543C"/>
      {[-0.22,0.2].map((dx,j)=><Sph key={j} p={[dx,1.12,0.3]} s={[0.13,0.13,0.13]}
        c={j?'#FFD93B':'#FF5A8A'}/>)}
    </group>)}
    <mesh position={[2.4,0.04,0.6]} rotation={[-Math.PI/2,0,0]} scale={[0.55,2.6,1]}>
      <circleGeometry args={[1,24]}/><meshBasicMaterial color="#FFB35C" transparent opacity={0.18} depthWrite={false}/></mesh>
    <FlowersFG/>
    {/* foreground leaf occlusion top corners */}
    <Sph p={[-5.6,9.8,3.2]} s={[1.25,0.95,1.0]} c="#1E4634"/>
    <Sph p={[5.7,10.1,3.0]} s={[1.1,0.85,0.95]} c="#26543C"/>
    <Sph p={[-4.7,10.3,3.4]} s={[0.85,0.65,0.8]} c="#26543C"/>
  </group>;
}
const Angkringan=({t,pedagangArm}:{t:number;pedagangArm:number})=>(
  <group position={[1.15,0,0]}>
    <Stall p={[-4.15,0,-6.3]} sign="ANGKRINGAN" bg="#7A2E2E" awning="#2E6B8A"/>
    <Bean p={[-4.55,0,-7.6]} def={beanAt(CAST.pedagangN,'delighted',pedagangArm)} h={3.55}/>
    <Ketel p={[-3.85,2.75,-5.55]} rz={-0.5+Math.sin(t*2.2)*0.14}/>
    {/* bangku + sate grill smoke */}
    {[-5.3,-3.1].map((x,i)=><group key={i} position={[x,0,-4.35]}>
      <B p={[0,0.72,0]} s={[1.5,0.16,0.55]} c="#8A5A33"/>
      {[-0.6,0.6].map(dx=><B key={dx} p={[dx,0.34,0]} s={[0.16,0.68,0.5]} c="#6B4226"/>)}
    </group>)}
    <B p={[-2.55,1.0,-5.9]} s={[0.95,0.55,0.7]} c="#37474F"/>
    {[0,1,2].map(i=><group key={i} position={[-2.8+i*0.26,1.42,-5.9]} rotation={[0,0,0.5]}>
      <mesh><cylinderGeometry args={[0.03,0.03,0.85,6]}/><meshStandardMaterial color="#C98F52"/></mesh>
      {[0.12,0.3].map((y,j)=><Sph key={j} p={[0,y,0]} s={[0.11,0.13,0.11]} c="#A6542E"/>)}
    </group>)}
    {[0,1,2].map(i=><Sph key={i} p={[-2.55+Math.sin(t*1.8+i*2)*0.22,1.9+((t*0.55+i*0.5)%1.5),-5.9]}
      s={[0.24,0.3,0.24]} c="#C9D2E8"/>)}
    <Candle p={[-3.35,2.05,-5.35]} s={0.85} t={t}/>
  </group>);

function BeatScene({bi,t,lt}:{bi:number;t:number;lt:number}){
  const level=lampLevel(bi,t,lt);
  const lit=bi===0?(lt<0.8?1:0.06):bi>=9?seg(lt,0.4,1.6):bi===8?0.25+0.4*seg(lt,3,6):0.06;
  const mood=bi<=4?'scared':bi===5?'signal':bi>=9?'proud':'calm';
  const catOnPole=bi>=4&&bi<=7;
  const catRescued=bi===8;
  // walking helpers
  const rondaX=bi===2?lerp(5.4,3.9,seg(lt,0,6)):(bi===6||bi===7)?2.05:4.35;
  const rondaZ=(bi===6||bi===7)?-1.7:-2.6;
  const sepedaX=lerp(-8.5,8.5,seg(t%18,0,18));
  return <group>
    <Kampung t={t} lit={lit}/>
    <Angkringan t={t} pedagangArm={armWork(t,1)}/>
    <HeroLamp p={[1.35,0,-3.1]} level={level} mood={mood as any}/>
    {/* cat on bracket / rescued / sleeping */}
    {catOnPole&&<Cat p={[1.95,5.98,-2.85]} s={0.82} shiver={bi<=6?1:0.3}/>}
    {bi===3&&<>{/* big cat shadow on house wall */}
      <group position={[-1.7,4.35,-12.2]} scale={1.65} rotation={[0,0,Math.sin(t*1.4)*0.06]}>
        <Sph p={[0,0,0]} s={[0.52,0.42,0.1]} c="#0C1026"/>
        <Sph p={[0,0.52,0]} s={[0.42,0.4,0.1]} c="#0C1026"/>
        {[-0.26,0.26].map((x,i)=><mesh key={i} position={[x,0.95,0]} rotation={[0,0,x>0?-0.22:0.22]}>
          <coneGeometry args={[0.18,0.4,4]}/><meshBasicMaterial color="#0C1026"/></mesh>)}
      </group></>}
    <Sparks p={[1.0,4.62,-2.8]} t={t} on={bi>=4&&bi<=7}/>
    {/* ladder: carried beat2, leaning beat7-8 */}
    {bi===1&&<group position={[lerp(-2.9,-1.4,seg(lt,0.4,5.2)),1.15,0.15]} rotation={[0,0,1.32]}>
      <Ladder p={[0,-2.6,0]} rz={0}/></group>}
    {(bi===6||bi===7)&&<Ladder p={[-0.15,0,-2.3]} rz={-0.26}/>}
    {/* ===== Afriezza ===== */}
    {bi===0&&<group>
      <Bean p={[-2.15,0,-3.55]} def={beanAt(CAST.afN,lt<0.8?'delighted':'alarmed',armHold(t))} h={3.85}/>
      <Gelas p={[-1.55,2.35,-3.15]}/>
    </group>}
    {bi===1&&<group>
      <Bean p={[lerp(-3.1,-1.25,seg(lt,0.4,5.2)),0,0.55]} def={beanAt(CAST.afN,'alarmed',armHold(t,2))}
        h={3.85} bob={walkBob(t)}/>
      <Senter p={[lerp(-3.1,-1.25,seg(lt,0.4,5.2))+0.72,2.5,0.95]} rz={Math.sin(t*1.7)*0.22}/>
    </group>}
    {bi>=2&&bi<=5&&<group>
      <Bean p={[-1.35,0,0.35]} def={beanAt(CAST.afN,bi===5?'awe':bi===2?'serious':'alarmed',
        bi===5?armPoint(t):armHold(t,2))} h={3.85}/>
      <Senter p={[-0.62,2.55,0.75]} rz={bi>=3?0.72:Math.sin(t*1.7)*0.25}/>
    </group>}
    {bi===6&&<group>{/* climbing ladder */}
      <Bean p={[lerp(-0.05,0.58,seg(lt,0.6,4.2)),lerp(0.3,2.3,seg(lt,0.6,4.2)),-2.0]}
        def={beanAt(CAST.afN,'serious',armWork(t,3))} h={3.7}/>
    </group>}
    {bi===7&&<group>{/* on ladder, hand to cable box */}
      <Bean p={[0.58,2.3,-2.0]} def={beanAt(CAST.afN,lt<3?'serious':'delighted',armPoint(t))} h={3.7}/>
      {lt>=2.6&&<Sparks p={[1.0,4.62,-2.8]} t={t} on={false}/>}
    </group>}
    {(bi===8||bi===9)&&<group>
      <Bean p={[-0.9,0,0.5]} def={beanAt(CAST.afN,'delighted',bi===9?armPoint(t):armWork(t,4))} h={3.85}
        bob={bi===9?Math.abs(Math.sin(t*4.4))*0.09:0}/>
      {bi===8&&<Candle p={[-0.18,2.3,0.9]} t={t}/>}
    </group>}
    {/* ===== Adik ===== */}
    {bi===0&&<Bean p={[-0.95,0,-3.3]} def={beanAt(CAST.adikN,lt<0.8?'delighted':'alarmed',armWork(t,5))} h={2.65}/>}
    {bi===1&&<Bean p={[lerp(-2.2,-0.35,seg(lt,0.4,5.2)),0,1.15]} def={beanAt(CAST.adikN,'alarmed',armHold(t,5))}
      h={2.65} bob={walkBob(t,2)}/>}
    {bi>=2&&bi<=6&&<group>
      <Bean p={[0.15,0,1.05]} def={beanAt(CAST.adikN,bi===5?'delighted':'alarmed',
        bi===5?armWork(t,5):armHold(t,5))} h={2.65} bob={bi===5?Math.abs(Math.sin(t*6))*0.12:0}/>
      {bi===6&&<Senter p={[0.78,1.95,1.4]} rz={0.85}/>}
    </group>}
    {bi===7&&<group>
      <Bean p={[0.3,0,0.7]} def={beanAt(CAST.adikN,lt<2.8?'alarmed':'delighted',armHold(t,5))} h={2.65}/>
      {lt>=2.8&&<Cat p={[0.32,1.85,1.15]} s={0.8} shiver={0.25}/>}
    </group>}
    {bi===8&&<group>
      <Bean p={[0.55,0,0.85]} def={beanAt(CAST.adikN,'delighted',armHold(t,5))} h={2.65}/>
      <Cat p={[0.57,1.8,1.3]} s={0.8} shiver={0.1}/>
    </group>}
    {bi===9&&<group>{/* duduk bangku, kucing tidur di pangkuan */}
      <B p={[1.9,0.78,-0.7]} s={[1.7,0.18,0.65]} c="#8A5A33"/>
      {[-0.65,0.65].map(dx=><B key={dx} p={[1.9+dx,0.36,-0.7]} s={[0.18,0.72,0.55]} c="#6B4226"/>)}
      <Bean p={[1.9,0.82,-0.75]} def={beanAt(CAST.adikN,'delighted',armHold(t,5))} h={2.5}/>
      <Cat p={[1.92,2.15,-0.25]} s={0.78} sleep/>
    </group>}
    {/* ===== Ibu ===== */}
    {bi===0&&<group>
      <Bean p={[3.35,0,-3.9]} def={beanAt(CAST.ibuN,lt<0.8?'delighted':'alarmed',armHold(t,7))} h={3.65}/>
      <Belanja p={[4.05,1.9,-3.5]} s={0.85}/>
    </group>}
    {bi>=1&&bi<=5&&<group>
      <Bean p={[-3.15,0,-0.55]} def={beanAt(CAST.ibuN,bi===5?'delighted':'serious',armHold(t,7))} h={3.65}/>
      <Candle p={[-2.5,2.35,-0.15]} t={t}/>
    </group>}
    {(bi===6||bi===7)&&<group>{/* pegangi tangga */}
      <Bean p={[-0.75,0,-1.75]} def={beanAt(CAST.ibuN,'serious',armPoint(t))} h={3.65}/>
    </group>}
    {(bi===8||bi===9)&&<group>
      <Bean p={[-2.9,0,-0.35]} def={beanAt(CAST.ibuN,'delighted',armHold(t,7))} h={3.65}/>
      <Candle p={[-2.25,2.35,0.05]} t={t}/>
    </group>}
    {/* ===== NPCs: selalu kerja, stagger depth ===== */}
    <Bean p={[-3.05,0,-4.15]} def={beanAt(CAST.pembeliN,'delighted',armWork(t,9))} h={3.6}/>
    <Gelas p={[-2.5,2.2,-3.8]}/>
    <group>
      <Bean p={[rondaX,0,rondaZ]} def={beanAt(CAST.rondaN,bi===4?'alarmed':'serious',
        bi===6||bi===7?armPoint(t):armWork(t,11))} h={3.7} bob={bi===2?walkBob(t,4):0}/>
      {!(bi===6||bi===7)&&<Kentongan p={[rondaX+0.72,2.25,rondaZ+0.42]} rz={Math.sin(t*4.4)*0.3}/>}
    </group>
    {bi!==0&&<group>
      <Bean p={[4.15,0,-5.6]} def={beanAt(hijabNPC('#2E9E6B','#1E7A46'),bi>=8?'delighted':'serious',armHold(t,13))} h={3.55}/>
      {bi>=8?<Candle p={[4.78,2.3,-5.2]} t={t}/>:<Belanja p={[4.85,1.85,-5.2]} s={0.85}/>}
    </group>}
    {/* anak sepeda lewat latar / berhenti pegang lilin */}
    {bi<8
      ? <group><group position={[sepedaX,0,-8.7]} scale={0.85}><Sepeda p={[0,0,0]} t={t}/></group>
          <Bean p={[sepedaX-0.53,1.32,-8.7]} def={beanAt(CAST.anakN,'delighted',armHold(t,15))} h={2.45} shadow={false}/></group>
      : <group><Sepeda p={[-5.9,0,-6.9]} ry={0.25} t={t}/>
          <Bean p={[-4.95,0,-5.5]} def={beanAt(CAST.anakN,'delighted',armHold(t,15))} h={2.6}/>
          <Candle p={[-4.35,1.95,-5.1]} s={0.9} t={t}/></group>}
    {/* beat9: lilin berurutan sepanjang jalan */}
    {bi===8&&[-3.6,-1.8,0.2,2.2,3.9].map((x,i)=>
      lt>0.7+i*0.85&&<Candle key={i} p={[x,0,-1.55+(i%2)*0.5]} s={1.15} t={t}/>)}
    {bi===9&&[-3.6,-1.8,0.2,2.2,3.9].map((x,i)=>
      <Candle key={i} p={[x,0,-1.55+(i%2)*0.5]} s={1.15} t={t}/>)}
    {/* speech whisper bubble beat1 */}
    {bi===0&&lt>2.2&&<Chat p={[2.6,7.6,-2.6]} text="JANGAN TINGGALIN AKU!" w={3.4} bg="#26306B"/>}
    {bi===5&&lt>1.2&&<Chat p={[2.7,7.6,-2.6]} text="KEDIP = SINYAL!" w={3.0} bg="#E8730C"/>}
  </group>;
}
function Scene({t}:{t:number}){
  const bi=Math.max(0,STARTS.filter(s=>t>=s).length-1);const lt=t-STARTS[bi];
  return <>
    <color attach="background" args={['#141B3D']}/>
    <fog attach="fog" args={['#1B2450',30,78]}/>
    <hemisphereLight args={['#5A6FC0','#1A1E38',0.85]}/>
    <directionalLight position={[14,18,10]} intensity={0.85} color="#9FB4FF" castShadow
      shadow-mapSize={[1024,1024]} shadow-camera-left={-26} shadow-camera-right={26}
      shadow-camera-top={26} shadow-camera-bottom={-26} shadow-bias={-0.0004} shadow-radius={4}/>
    <directionalLight position={[-12,8,16]} intensity={0.35} color="#FFB36B"/>
    <CamRig bi={bi} lt={lt}/>
    <BeatScene bi={bi} t={t} lt={lt}/>
    <PostFX/>
  </>;
}
const CAMS:[V3,V3][]=[ // [pos, look] per beat, glide dir alternates
  [[0.6,4.6,20.7],[0.2,4.1,-2.5]],
  [[-0.7,4.2,20.3],[-0.5,3.7,-1.5]],
  [[0.8,4.4,20.9],[0.1,4.0,-2.5]],
  [[-0.5,4.9,19.7],[0.5,4.6,-2.5]],
  [[0.4,5.4,19.3],[0.7,5.0,-2.8]],
  [[-0.6,4.8,19.9],[0.4,4.5,-2.5]],
  [[0.7,5.0,19.5],[0.5,4.7,-2.6]],
  [[-0.4,4.9,19.7],[0.5,4.6,-2.6]],
  [[0.6,4.5,20.7],[0.1,4.0,-2.5]],
  [[0,4.4,20.5],[0.2,4.1,-2.5]],
];
function CamRig({bi,lt}:{bi:number;lt:number}){
  const {camera}=useThree();
  useEffect(()=>{
    const u=lt/(STARTS[bi+1]-STARTS[bi]), dir=bi%2?1:-1;
    const [pos,look]=CAMS[bi];
    camera.position.set(pos[0]+dir*lerp(0.35,-0.35,u),pos[1]+Math.sin(u*Math.PI)*0.22,pos[2]-u*0.9);
    camera.up.set(0,1,0);
    camera.lookAt(look[0],look[1],look[2]);
    (camera as THREE.PerspectiveCamera).fov=42;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  },[bi,lt,camera]);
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
  col=pow(clamp(col*1.18,0.0,1.6),vec3(0.4545));
  col=clamp(col,0.0,1.0);
  col=mix(col,col*col*(3.0-2.0*col),0.22);
  float y=dot(col,vec3(0.2126,0.7152,0.0722));
  col=vec3(y)+1.08*(col-vec3(y));
  float wS=1.0-smoothstep(0.0,0.55,y); float wH=smoothstep(0.45,1.0,y);
  col+=wS*vec3(-0.01,-0.004,0.05)+wH*vec3(0.035,0.01,-0.03);
  vec2 p=vUv*2.0-1.0; float r=length(p)*0.7071;
  col*=1.0-0.34*smoothstep(0.48,1.0,r);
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
        uFocus:{value:19},uNear:{value:0.1},uFar:{value:240}},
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
// phrase captions, 3 chunks/beat (re-time from audio when available)
const CAPS:[number,string,string][]=[
  [0.1,'SEMUA LAMPU KAMPUNG','PADAM SERENTAK'],
  [3.3,'TINGGAL SATU LAMPU','BERKEDIP KETAKUTAN'],
  [6.6,'JANGAN TINGGALIN AKU','GELAP-GELAPAN!'],
  [8.9,'AFRIEZZA + ADIK KELUAR','BAWA SENTER + TANGGA'],
  [13.5,'IBU MENGIKUTI','PEGANG LILIN'],
  [15.9,'DI ANGKRINGAN','PEDAGANG MENUANG TEH'],
  [18.6,'BAPAK RONDA KELILING','PUKUL KENTONGAN'],
  [21.4,'TIBA-TIBA BAYANGAN','BESAR MELINTAS!'],
  [23.3,'LAMPU BERKEDIP','MAKIN PANIK'],
  [25.6,'SENTER KE','ATAS TIANG...'],
  [28.4,'ADA KUCING KAMPUNG','MENGGIGIL DI SANA!'],
  [31.8,'TERJEBAK DI KABEL','LONGGAR BERPERCIK!'],
  [35.3,'BUKAN TAKUT GELAP','DIA KASIH SINYAL!'],
  [38.1,'SUPAYA KUCINGNYA','DISELAMATKAN'],
  [41.2,'SEBELUM LISTRIK','PADAM TOTAL'],
  [43.2,'IBU + BAPAK RONDA','PEGANGI TANGGA'],
  [45.9,'AFRIEZZA NAIK','PELAN-PELAN'],
  [48.2,'KUCING TURUN','KE PELUKAN ADIK'],
  [50.0,'KABEL LONGGAR','DIBETULKAN'],
  [52.0,'WARGA NYALAKAN LILIN','SATU PER SATU'],
  [54.6,'JALAN KAMPUNG','TERANG LAGI'],
  [57.1,'LISTRIK MENYALA!','LAMPU PALING BANGGA'],
  [61.8,'LAMPU RUMAHMU','BISA NGOMONG?'],
  [64.6,'DIA NGELUH','SOAL APA?'],
  [67.3,'TULIS DI','KOMENTAR YA!'],
];
function Caption({t}:{t:number}){
  const tr=t*69.056/DUR;
  if(tr>=68.9)return null;
  let idx=0; for(let i=0;i<CAPS.length;i++){if(tr>=CAPS[i][0])idx=i;else break;}
  const age=tr-CAPS[idx][0];
  const pop=age<0.18?lerp(0.82,1.06,ease(age/0.11))-(age>0.11?(age-0.11)/0.07*0.06:0):1;
  const a=CAPS[idx][1],b=CAPS[idx][2];
  return <div style={{position:'absolute',left:30,right:96,bottom:240,textAlign:'center',
    fontFamily:FONT,lineHeight:1.08,transform:`scale(${pop})`}}>
    <div style={{fontSize:61,whiteSpace:'nowrap',color:'#FFFFFF',textShadow:'6px 7px 0 rgba(8,8,28,0.98)',
      WebkitTextStroke:'3px rgba(8,8,28,0.95)'}}>{a}</div>
    <div style={{fontSize:69,whiteSpace:'nowrap',color:'#FFD21F',textShadow:'6px 7px 0 rgba(8,8,28,0.98)',
      WebkitTextStroke:'3px rgba(8,8,28,0.95)'}}>{b}</div>
  </div>;
}
function Overlay({t}:{t:number}){
  const bi=Math.max(0,STARTS.filter(s=>t>=s).length-1);
  return <AbsoluteFill style={{fontFamily:FONTUI,pointerEvents:'none'}}>
    <div style={{position:'absolute',inset:0,
      background:'linear-gradient(180deg, rgba(20,27,61,0.25) 0%, transparent 28%, transparent 62%, rgba(10,12,36,0.45) 100%)'}}/>
    <div style={{position:'absolute',top:32,left:44,right:44,display:'flex',gap:7}}>
      {Array.from({length:10},(_,i)=><div key={i} style={{flex:1,height:12,borderRadius:6,
        background:'rgba(10,12,36,0.55)',overflow:'hidden'}}>
        <div style={{height:'100%',width:`${seg(t,STARTS[i],STARTS[i+1])*100}%`,background:'#FFB35C',borderRadius:6}}/></div>)}
    </div>
    <div style={{position:'absolute',top:66,left:44,background:'#26306B',border:'4px solid #FFB35C',
      borderRadius:999,padding:'14px 34px 16px',boxShadow:'0 16px 38px rgba(0,0,0,0.5)'}}>
      <span style={{color:'#FFE9A8',fontFamily:FONT,fontSize:37,whiteSpace:'nowrap'}}>LAMPU TERAKHIR TAKUT GELAP!</span>
    </div>
    {bi===9&&t>57.5&&<div style={{position:'absolute',left:90,bottom:540,width:560,
      transform:'rotate(-2deg)',background:'linear-gradient(150deg,#26306B,#1B2450)',
      border:'5px solid #FFB35C',borderRadius:36,padding:'26px 32px',
      boxShadow:'0 24px 54px rgba(0,0,0,0.55)',textAlign:'center'}}>
      <div style={{color:'#C9D2FF',fontWeight:800,fontSize:31,letterSpacing:2}}>KALAU LAMPU RUMAHMU BISA NGOMONG…</div>
      <div style={{color:'#FFFFFF',fontFamily:FONT,fontSize:52,lineHeight:1.15,marginTop:8}}>DIA NGELUH SOAL APA?</div>
      <div style={{color:'#FFD21F',fontWeight:800,fontSize:32,marginTop:8}}>Tulis di komentar ya!</div>
    </div>}
    <Caption t={t}/>
  </AbsoluteFill>;
}
export const LampuTakutGelap:React.FC=()=>{
  const frame=useCurrentFrame();const {fps}=useVideoConfig();const t=frame/fps;
  const [ready]=useState(()=>delayRender('fonts'));
  useEffect(()=>{const done=()=>continueRender(ready);
    const loadFont=async(name:string,path:string,desc?:any)=>{const b64=await (await fetch(staticFile(path))).text();const bin=atob(b64.trim());const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const f=new FontFace(name,buf,desc);await f.load();document.fonts.add(f);};
    Promise.all([loadFont('Archivo Black','fonts/ArchivoBlack.ttf.gz.b64'),loadFont('Montserrat','fonts/Montserrat-ExtraBold.ttf.gz.b64',{weight:'800'})]).then(done).catch(done);
  },[ready]);
  return <AbsoluteFill style={{background:'#141B3D'}}>
    <ThreeCanvas width={1080} height={1920} shadows
      camera={{position:[0.6,4.6,18.6],fov:42,near:0.1,far:240}}
      gl={{antialias:true}} dpr={1}>
      <Scene t={t}/>
    </ThreeCanvas>
    <Overlay t={t}/>
  </AbsoluteFill>;
};
