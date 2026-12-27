import puppeteer from './vendor/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import fs from 'fs'; import path from 'path';
import { execSync } from 'child_process';
const [,,outdir,spec]=process.argv;
fs.mkdirSync(outdir,{recursive:true});
let frames=[]; for(const part of spec.split(',')){ if(part.includes('-')){const[a,b]=part.split('-').map(Number);for(let f=a;f<=b;f++)frames.push(f);}else frames.push(+part); }
let exe=process.env.CHROME;
if(!exe){ for(const c of ['google-chrome','google-chrome-stable','chromium','chromium-browser']){ try{ exe=execSync(`which ${c}`).toString().trim(); break; }catch{} } }
console.log('chrome',exe,'frames',frames.length);
const b=await puppeteer.launch({executablePath:exe,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage(); await pg.setViewport({width:1080,height:1920});
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('file://'+path.resolve('warung/bundle.html'));
await pg.waitForFunction(()=>window.ready||window.err,{timeout:120000});
if(await pg.evaluate(()=>window.err)){console.log('page error');process.exit(1);}
const t0=Date.now();
for(const f of frames){
 const d=await pg.evaluate(([f])=>{window.renderFrame(f);return document.getElementById('c').toDataURL('image/jpeg',0.92);},[f]);
 fs.writeFileSync(path.join(outdir,`f${String(f).padStart(4,'0')}.jpg`),Buffer.from(d.split(',')[1],'base64'));
}
console.log(`done ${frames.length} frames ${((Date.now()-t0)/1000).toFixed(1)}s`);
await b.close();
