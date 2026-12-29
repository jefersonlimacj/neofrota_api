import {chromium} from 'playwright';import fs from 'node:fs';import sharp from 'sharp';
const base='C:/Trabalhos/NeoFrota/NeoFrota',b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});

let page=await b.newPage({viewport:{width:452,height:892},deviceScaleFactor:2});
for(let [id,path,fields] of [['pass','C:/Users/Jeferson/AppData/Local/Temp/codex-clipboard-4ced1889-834b-4a42-89dd-03de9ce3f27b.png',[[268,527,295,45],[266,596,272,48],[100,746,320,42],[100,843,120,37],[286,843,230,40],[102,946,265,36]]],['viag','C:/Trabalhos/NeoFrota/Telas App/WhatsApp Image 2026-12-22 at 11.27.51 (2).jpeg',[[487,79,80,83],[34,248,473,166],[34,683,260,39],[34,780,260,39],[34,877,260,39]]]]){
let scale=390/(id=='pass'?736:589),sy=830/(id=='pass'?1600:1280);
let html='<style>body{margin:12px}'+fs.readFileSync('devices.css','utf8')+'</style><div class="device device-iphone-14-pro"><div class="device-frame"><img class="device-screen" src="data:image/'+(id=='pass'?'png':'jpeg')+';base64,'+fs.readFileSync(path).toString('base64')+'"></div><div class="device-stripe"></div><div class="device-btns"></div><div class="device-power"></div>';
for(let [x,y,width,height] of fields)html+='<span style="position:absolute;z-index:10;background:#d3dbe1;left:'+(20+x*scale)+'px;top:'+(20+y*sy)+'px;width:'+width*scale+'px;height:'+height*sy+'px"></span>';
await page.setContent(html+'</div>');await page.screenshot({path:'cs'+id+'.png',omitBackground:true});await sharp('cs'+id+'.png').resize(310).toFile('cs'+id+'small.png')}
await sharp('csVer.png').extract({left:44,top:276,width:410,height:490}).toFile('csExemplo.png');await sharp('csExemplo.png').resize(300).toFile('csExemplosmall.png');await b.close()