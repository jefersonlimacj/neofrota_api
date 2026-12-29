import fs from 'node:fs';import {Workbook,SpreadsheetFile,FileBlob} from '@oai/artifact-tool';import sharp from 'sharp';const wb=Workbook.create();
try{
let a=wb.worksheets.add('Fechamento'),g=wb.worksheets.add('Geral'),cc=wb.worksheets.add('Rateio');
for(let [i,s] of [g,cc].entries()){
let source=(await SpreadsheetFile.importXlsx(await FileBlob.load('cs'+i+'.xlsx'))).worksheets.getItemAt(0);
let addr=i?'A1:T13':'A1:AX4';s.getRange(addr).values=source.getRange(addr).values;
let ff=source.getRange(addr).formulas;ff.forEach((row,k)=>row.forEach((v,j)=>{if(v)s.getCell(k,j).formulas=[[v]]}));
console.log(s.name,s.getRange(i?'O2':'AD2').values,s.getRange(i?'O2':'AD2').formulas);
}
console.log(g.getRange('AG1:AG4').values,cc.getRange('M1:R2').values);let pv=a.pivotTables.add('ResumoMensal',cc.getRange('A1:T13'),a.getRange('A1'));
pv.rowHierarchies.add(pv.hierarchies.getItem('Centro de Custo'));
let data=pv.dataHierarchies.add(pv.hierarchies.getItem('Custo do Passageiro'));data.summarizeBy='Sum';data.name='Soma do custo (R$)';
console.log(a.getRange('A1:B5').values);

const cash='"R$" 0',navy='#163353',cream='#FFEAC4';
for(let [i,s] of [g,cc].entries()){
let last=i?'T':'AX',h=i?13:4,rg=s.getRange('A1:'+last+h);
rg.format.columnWidth=23;rg.format.rowHeight=28;rg.format.font={name:'Arial',size:13,color:navy};rg.format.verticalAlignment='center';rg.format.horizontalAlignment='center';
let hdr=s.getRange('A1:'+last+'1');hdr.format.fill=navy;hdr.format.font={name:'Arial',size:13,bold:true,color:'#FFFFFF'};hdr.format.rowHeight=36;
for(let col of i?['A','O','R']:['A','C','AG']){let v=s.getRange(col+'2:'+col+h);v.format.fill=cream;v.format.font={bold:true,color:navy,size:13};s.getRange(col+'1').format.fill='#A84800'}
s.getRange('A1').format.columnWidth=i?20:11;
for(let k of i?['M','O']:['Y','Z','AA','AC','AD','AE','AF','AG','AH'])s.getRange(k+'2:'+k+h).setNumberFormat(cash);
for(let col of i?['M','O','Q','R']:['J','K','W','X','Z','AA','AB'])s.getRange(col+'1').format.columnWidth=32;
s.freezePanes.freezeRows(1);
}
a.getRange('A1:B9').format.columnWidth=34;a.getRange('A1:B9').format.rowHeight=34;a.getRange('A1:B9').format.font={name:'Arial',size:15,color:navy};a.getRange('A1:B9').format.verticalAlignment='center';
a.getRange('A6:A8').values=[['Cobrança do mês'],['Rateio do mês'],['Diferença']];a.getRange('B6:B8').formulas=[['=SUM(Geral!AG2:AG4)'],['=B4'],['=B6-B7']];
a.getRange('B2:B8').setNumberFormat(cash);
for(let range of ['A1:B1','A4:B4','A8:B8']){let v=a.getRange(range);v.format.fill=range=='A1:B1'?navy:cream;v.format.font={size:15,bold:true,color:range=='A1:B1'?'#FFFFFF':navy}}
for(let [sheetName,range,n] of [['Geral','A1:F4','geralids'],['Geral','AF1:AG4','geraltot'],['Rateio','M1:R5','ccshot'],['Fechamento','A1:B8','pivotshot']]){
let shot=await wb.render({sheetName,range,scale:1.65,format:'png',headers:true});let buf=new Uint8Array(await shot.arrayBuffer());fs.writeFileSync('cs'+n+'.png',buf);await sharp(buf).resize(530).toFile('cs'+n+'small.png')}
console.log(a.getRange('A1:B8').values);
for(let [s,keys,last] of [[a,['B'],8],[g,['Y','Z','AA','AC','AD','AE','AF','AG','AH'],4],[cc,['M','O'],13]])for(let key of keys)s.getRange(key+'2:'+key+last).setNumberFormat('"R$" #,##0.00');await (await SpreadsheetFile.exportXlsx(wb)).save('csmodelo.xlsx');
}catch(e){console.log(e.message,e.stack.slice(0,370))}