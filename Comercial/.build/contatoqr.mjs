import {Presentation,PresentationFile} from '@oai/artifact-tool';
import fs from 'node:fs';import sharp from 'sharp';import {PDFDocument} from 'pdf-lib';
const w='C:/Trabalhos/NeoFrota/NeoFrotaAPI/Comercial/',r='C:/Trabalhos/NeoFrota/',d='C:/Users/Jeferson/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations/',bin='C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/',fontPolicy={basis:'design',families:['Arial']};
const p=Presentation.create({slideSize:{width:1280,height:720}}),blue='#163353',orange='#FFA51C',white='#FFFFFF',gray='#42566B';
let s;
function slide(bg=white){s=p.slides.add();s.background.fill=bg}
function t(str,x,y,width,height,size,bold=false,color=blue){
let a=s.shapes.add({geometry:'textbox',position:{left:x,top:y,width,height},fill:'#00000000',line:{fill:'#00000000',width:0}});
a.text=str;a.text.style={typeface:'Arial',fontSize:size,bold,color,verticalAlignment:'middle',autoFit:'none',insets:{left:0,right:0,top:0,bottom:0}}}
function pic(path,x,y,width,height){s.images.add({blob:fs.readFileSync(r+path),contentType:'image/png',fit:'contain',alt:path,position:{left:x,top:y,width,height}})}
slide();pic('Logo-NeoFrota.png',34,0,185,185);
t('Gestão de transporte corporativo',248,48,1010,86,52,true);
t('Do voucher extra ao fechamento mensal, confira a cobrança e o rateio por centro de custo.',250,144,965,88,30,false,gray);
pic('Carros/mercedes-benz/sprinter/outro.png',15,227,590,339);
pic('Carros/Fiat/Toro/outro.png',749,253,520,299);
pic('Carros/chevrolet/spin/outro.png',417,311,485,279);
pic('Carros/toyota/corolla/outro.png',37,408,500,287);
pic('Carros/Fiat/Pulse/outro.png',698,397,506,291);
function shot(n,x,y,width,height){s.images.add({blob:fs.readFileSync(w+'.build/'+n+'.png'),contentType:'image/png',fit:'contain',alt:'NeoFrota • '+n,position:{left:x,top:y,width,height}})}

const pale='#F0F4F8';
function title(txt){t(txt,54,21,1180,72,44,true)}
function para(txt,y,h=86){t(txt,56,y,1168,h,27,false,gray)}
function pair(title,a,b,i){slide(blue);t(title,54,64,500,160,45,true,white);t(a,56,247,470,168,28,false,white);t(b,56,438,470,177,28,false,white);shot('phone'+i,555,25,338,669);shot('phone'+(i+1),910,25,338,669)}
function tab(values,widths,y,h){let a=s.tables.add({rows:values.length,columns:widths.length,top:y,left:56,width:1168,height:h,columnWidths:widths,values});a.borders.assign({fill:'#FFFFFF',width:2,style:'solid'});for(let i=0;i<values.length;i++)for(let j=0;j<widths.length;j++){let c=a.getCell(i,j);c.fill=i?i%2?'#E8EFF6':'#F3F6FA':blue;c.text.style={typeface:'Arial',fontSize:23,bold:i===0||j===0,color:i?blue:white,alignment:'center',verticalAlignment:'middle'}}}
slide(pale);title('Como conferir o faturamento do mês');
para('No NeoFrota Web, abra Relatórios. Neste exemplo com dados fictícios, o painel mostra o faturamento bruto, os repasses e a quantidade de viagens por categoria.',96);
shot('FiltroWeb',57,180,1166,562-52);
slide();title('Quais viagens entram no fechamento?');
para('Em Relatórios, preencha De e Até com o primeiro e o último dia do mês. Selecione o cliente e a unidade. Para conferir apenas as viagens concluídas, escolha Concluído em Status Voucher e clique em Filtrar.',99,124);
shot('Recorte',54,243,1172,295);
para('Para investigar uma diferença, refine a busca por motorista, solicitante, rota ou natureza. Em Validados, escolha Não para ver as viagens que ainda precisam de conferência.',552,136);
slide(pale);title('Como exportar as planilhas e os comprovantes');
t('Depois de filtrar, clique em Exportar e escolha o arquivo para cada tarefa.',56,112,720,95,30,false,gray);
t('Relatório Geral',56,235,715,48,31,true);
t('Confira a cobrança e o repasse de cada viagem no Excel.',56,286,690,80,26,false,gray);
t('Relatório Centro de Custo',56,375,720,48,31,true);
t('Veja como o custo se divide entre os passageiros e as áreas da empresa.',56,424,700,86,26,false,gray);
t('Imprimir Vouchers',56,528,714,48,31,true);
t('Gere o PDF para conferir os comprovantes.',56,585,730,78,26,false,gray);
shot('Export',790,147,430,430);
slide();title('Uma linha por viagem no Relatório Geral');
para('Na aba Dados, use o ID para identificar cada voucher. Some a coluna Total Cobrança para obter o valor a faturar. Confira Total Repasse separadamente.',106,116);
tab([['ID','Hora programada','Natureza','Total Cobrança','Total Repasse'],['1201','06:00','Turno','R$ 180,00','R$ 145,00'],['1202','09:00','Extra','R$ 180,00','R$ 145,00'],['1203','12:00','Fixo','R$ 180,00','R$ 145,00']],[135,270,210,277,276],251,224);
t('R$ 540,00 em cobranças e R$ 435,00 em repasses',56,510,1168,75,38,true);
para('Exemplo com três viagens concluídas. Se houver diferença, confira os valores de deslocamento, pedágio e tempo de parada de cada voucher.',586,114);
slide();title('Como dividir uma corrida entre passageiros');
para('No Relatório Centro de Custo, o voucher 1201 aparece em quatro linhas. Cada passageiro presente recebe 25% do custo da viagem de R$ 180,00.',98,110);
tab([['Passageiro','Centro de Custo','Rateio (%)','Custo do Passageiro'],['Ana Costa','Produção','25','R$ 45,00'],['Bruno Silva','Produção','25','R$ 45,00'],['Carla Lima','Comercial','25','R$ 45,00'],['Felipe Dias','Comercial','25','R$ 45,00']],[267,295,197,409],230,270);
t('Some a coluna Custo do Passageiro.',56,522,1168,58,34,true);
para('O Custo Total da Corrida se repete em cada linha. Somar essa coluna contaria a mesma corrida quatro vezes. O rateio inclui presentes e agendados e exclui ausentes.',584,120);
slide(pale);title('O que conferir na planilha do Relatório Geral');
para('Na aba Dados, confira o ID e o Status de cada voucher. Compare a data programada com a data de conclusão, especialmente na virada do mês.',94,100);
shot('geralids',54,205,1172,202);
t('Quanto faturar?',56,437,442,62,34,true);
t('Some Total Cobrança (AD). Confira Total Repasse (AE) à parte. Neste exemplo, a empresa paga R$ 540 e o repasse soma R$ 435.',56,502,498,180,26,false,gray);
shot('geraltot',574,450,661,201);
slide();title('O que conferir no relatório por centro de custo');
para('Na aba Dados, filtre o ID do Voucher pela coluna A. Veja as quatro linhas da viagem 1201 e confira a presença de cada passageiro na coluna Q.',110,114);
shot('ccshot',52,250,1176,186);
t('O valor individual está na coluna O',55,467,1156,62,36,true);
para('Some Custo do Passageiro (O) por Centro de Custo (R). Neste voucher, duas pessoas de Produção e duas de Comercial geram R$ 90 para cada área. O valor da coluna M se repete nas quatro linhas.',545,143);
slide(blue);
t('O fechamento na tabela dinâmica',54,36,1170,82,48,true,white);
t('No relatório por centro de custo, selecione a base inteira. Na guia Inserir, clique em Tabela Dinâmica.',57,151,535,147,28,false,white);
t('Arraste Centro de Custo para Linhas e Custo do Passageiro para Valores. Selecione Soma.',57,318,532,133,28,false,white);
t('Diferença de R$ 0,00',57,495,544,64,39,true,orange);
t('Os R$ 270 de cada área somam os mesmos R$ 540 do Relatório Geral.',57,579,543,95,27,false,white);
shot('pivotshot',623,169,610,402);
slide(pale);title('Como localizar uma diferença pelo voucher');
para('Se um valor divergir, procure o ID nas duas planilhas. Em Relatórios, digite um ou mais IDs separados por vírgula e clique em Buscar.',97,105);
shot('MenuEmp',55,222,1170,339);
para('No portal da empresa, a equipe também pode consultar e exportar os vouchers. Para voltar ao mês inteiro, limpe os IDs e aplique novamente os filtros do período.',570,124);

slide();title('Como lançar um voucher extra');
para('1. Em Operação, clique em Novo Voucher. Escolha cliente, unidade e solicitante. No exemplo, Mariana pediu uma van para levar a equipe do Centro à fábrica.',96,112);
shot('Dados',56,221,1168,356);
para('2. Selecione a rota e o tipo de carro. Escolha Entrada, Saída ou Entrada e Saída. Para cada trecho, informe o motorista, a data e a hora.',585,115);
slide(pale);title('Passageiros e centros de custo da viagem');
para('3. Clique em Pesquisar. Localize os passageiros por nome, bairro ou cidade e use o botão + para incluir cada pessoa. Feche a busca para revisar a lista.',100,110);
shot('Lista',54,234,1172,329);
para('4. Confira nomes, endereços, centros de custo e horários de embarque. Com a lista correta, clique em Lançar Voucher.',576,110);
slide(blue);
t('Quanto cobrar e quanto repassar?',54,48,1190,80,48,true,white);
t('5. Revise o horário, a unidade e o motorista. Confira os valores de cobrança e repasse, incluindo eventuais deslocamentos e pedágios.',56,162,522,270,29,false,white);
t('6. Clique em Confirmar para concluir o lançamento e voltar à tela de operação.',56,454,519,169,30,true,orange);
shot('Confirmacao',598,194,644,387);
pair('A programação no celular do motorista','Na tela inicial, o motorista consulta os horários de entrada e saída, a quantidade de passageiros e o veículo.','Ao abrir uma viagem, ele vê o trajeto e os passageiros previstos, com o centro de custo de cada um.',0);
slide();t('O registro da viagem',62,113,680,112,47,true);
t('O motorista confere quem embarcou, registra o tempo de parada e descreve o que aconteceu no percurso.',63,252,613,171,30,false,gray);
t('Neste exemplo, ele informa uma hora de parada e uma mudança de rota. Depois da assinatura na tela, basta tocar em Confirmar.',63,440,634,207,29,false,gray);
shot('phone2',770,20,359,680);
pair('O fechamento para o motorista agregado','No relatório anual, o motorista compara os valores de cada mês. Ao selecionar dezembro, ele vê o saldo detalhado.','O aplicativo separa viagens fixas, turnos, extras, créditos e descontos. O motorista pode baixar o extrato pelo celular.',3);
slide();
title('Quanto sua operadora economiza com o NeoFrota?');
t('Cada talão contém 100 vouchers de três vias. O NeoFrota custa R$ 1.100 por mês, sem custos adicionais.',56,101,1168,64,23,false,gray);
const reais=v=>'R$ '+v.toLocaleString('pt-BR');
const linhas=[['Vouchers/mês','Por talão','Papel/mês','NeoFrota/mês','Economia mensal','Economia anual','Economia (%)']];
for(const n of [50,60,70])for(const preco of [2990,6490]){let papel=n*preco/100,ganho=papel-1100;linhas.push([(n*100).toLocaleString('pt-BR'),'R$ '+(preco/100).toFixed(2).replace('.',','),reais(papel),reais(1100),reais(ganho),reais(ganho*12),(ganho*100/papel).toFixed(1).replace('.',',')+'%'])}

tab(linhas,[162,132,143,165,201,198,167],182,329);
for(let i=0;i<7;i++)for(let j=0;j<7;j++){let c=s.tables.items[0].getCell(i,j);let alt=Math.ceil(i/2)%2;c.fill=i?(j>=5?(alt?'#FFEAC4':'#FFF3E0'):(alt?'#E8EFF6':'#F7F9FC')):blue;c.text.style={typeface:'Arial',fontSize:i?22:20,bold:!i||!j||j>=5,color:i?blue:white,alignment:'center',verticalAlignment:'middle'}}
t('Com 6.000 vouchers por mês, a economia anual varia de R$ 8.328 a R$ 33.528.',56,534,1168,65,29,true);
t('O percentual compara a economia com o gasto em papel. A projeção anual considera o mesmo consumo e o mesmo preço por talão durante 12 meses.',56,610,1168,82,22,false,gray);
slide();

import QRCode from './qrlibs/node_modules/qrcode/lib/index.js';
import {PDFName, PDFString} from 'pdf-lib';
const wa='https://wa.me/5571992111240?text=Ol%C3%A1!%20Quero%20agendar%20uma%20demonstra%C3%A7%C3%A3o%20do%20NeoFrota.';
await QRCode.toFile('whatsapp.png',wa,{errorCorrectionLevel:'Q',margin:4,scale:16});
pic('Logo-NeoFrota.png',49,0,214,214);
t('Agende uma demonstração do NeoFrota',63,215,725,146,53,true);
t('Veja como lançar um voucher extra e conferir o faturamento do mês nas planilhas.',66,371,698,115,30,false,gray);
t('WhatsApp   (71) 99211-1240',66,534,706,58,34,true,'#AF5500');
t('falecom@neofrota.com',66,604,697,53,30,true);
s.images.add({blob:fs.readFileSync('whatsapp.png'),contentType:'image/png',fit:'contain',alt:'WhatsApp do NeoFrota para agendar uma demonstração',position:{left:808,top:118,width:404,height:404}});
t('Aponte a câmera do celular para o QR Code e fale conosco pelo WhatsApp.',829,533,390,115,25,true);
const pdf=await PDFDocument.create();
for(let [i,sl] of p.slides.items.entries()){let b=Buffer.from(await (await p.export({slide:sl,format:'png',scale:1.35})).arrayBuffer());await sharp(b).resize(420).png().toFile(w+'.build/wa-'+i+'.png');let img=await pdf.embedPng(b);pdf.addPage([960,540]).drawImage(img,{x:0,y:0,width:960,height:540})}
const last=pdf.getPages().at(-1);let annots=[[600,144,915,454],[45,90,485,145]].map(Rect=>pdf.context.register(pdf.context.obj({Type:'Annot',Subtype:'Link',Rect,Border:[0,0,0],A:{S:'URI',URI:PDFString.of(wa)}})));last.node.set(PDFName.of('Annots'),pdf.context.obj(annots));
fs.writeFileSync(w+'Entrega/NeoFrota-Comercial-WhatsApp.pdf',await pdf.save());
const candidatePath=w+'.build/contatoqr.pptx';await(await PresentationFile.exportPptx(p)).save(candidatePath);
const {finalizePresentation}=await import('file:///'+d+'container_tools/artifact_tool_utils.mjs');
await finalizePresentation({workspaceDir:w,candidatePath,finalPath:w+'Entrega/NeoFrota-Comercial-WhatsApp.pptx',pythonExecutable:bin+'python/python.exe',integrityValidatorPath:d+'container_tools/inspect_presentation_package_integrity.py',layoutValidatorPath:d+'container_tools/inspect_presentation_layout_geometry.py',layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit','--require-native-table-slide','5','--require-native-table-slide','6','--require-native-table-slide','17'],requiredNativeTableOwnerSlides:[5,6,17],fontPolicy,verifyArtifactToolImport:true,receiptPath:w+'.build/checkcontatoqr.json'});
