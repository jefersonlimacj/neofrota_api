import sharp from 'sharp';import fs from 'node:fs';
const l='C:/Users/Jeferson/AppData/Local/Temp/codex-clipboard-52466ef4-45e3-445f-8816-61d71f314049.png',card='C:/Users/Jeferson/AppData/Local/Temp/codex-clipboard-4ced1889-834b-4a42-89dd-03de9ce3f27b.png';
await sharp(l).extract({left:43,top:133,width:676,height:163}).png().toFile('cscoop.png');
await sharp('C:/Trabalhos/NeoFrota/Logo-NeoFrota.png').trim().png().toFile('csneo.png');
for(let [from,to,left,top,width,height] of [['Cadastro','Form',352,243,1096,590],['Login','Sign',1160,462,560,351],['Portal','Dash',70,70,1724,637],['Web','Admin',86,75,1710,797],['Emp','Rows',90,325,1705,217],['Lista','Staff',93,199,1692,401],['Viagem','Trip',0,75,496,822]])await sharp('cs'+from+'.png').extract({left,top,width,height}).toFile('cs'+to+'.png');
for(let n of ['Form','Sign','Dash','Admin','Rows','Staff','Trip','coop','neo','Export'])await sharp('cs'+n+'.png').resize(n=='Trip'?200:420).toFile('cs'+n+'small.png');
