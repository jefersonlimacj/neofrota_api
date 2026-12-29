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
slide();pic('Logo-NeoFrota.png',54,0,232,232);
t('Gestão de transporte\ncorporativo',70,238,570,148,53,true);
t('Do planejamento das viagens à conferência dos custos, sua equipe acompanha cada etapa no NeoFrota.',72,422,523,160,29,false,gray);
pic('Carros/mercedes-benz/sprinter/branco.png',662,185,598,390);

function shot(n,x,y,width,height){s.images.add({blob:fs.readFileSync(w+'.build/'+n+'.png'),contentType:'image/png',fit:'contain',alt:'NeoFrota • '+n,position:{left:x,top:y,width,height}})}
function desk(n,title,caption){slide('#F0F4F8');t(title,50,12,1190,73,42,true);shot(n,158,90,964,576);t(caption,50,672,1200,40,22,false,gray)}
function phone(title,a,b,n,m){slide(blue);t(title,55,65,515,170,46,true,white);t(a,55,261,482,155,29,false,white);t(b,55,440,480,174,29,false,white);shot(n,568,37,307,646);shot(m,908,37,307,646)}

slide('#EFF4F8');
t('A operação no NeoFrota Web',60,29,1180,68,46,true);
t('A transportadora organiza os roteiros fixos e por turno. Para uma viagem extra, a equipe cria um novo voucher, o registro digital da viagem.',62,103,1160,91,28,false,gray);
shot('Rotas',130,200,1020,482);
t('Exemplo de operação com dados de demonstração.',62,686,970,27,17,false,gray);
slide(blue);
t('A viagem das 6h no aplicativo do motorista',60,34,1190,81,48,true,white);
t('Lucas consulta a programação do dia e escolhe a saída do Centro para a Fábrica. São quatro passageiros previstos.',63,132,1144,94,30,false,white);
shot('Agenda',70,273,526,412);shot('Rota',723,251,430,433);
slide();
t('Como o motorista conclui a viagem?',65,101,664,146,49,true);
t('Depois de conferir quem embarcou, Lucas pode registrar o tempo de parada e incluir uma observação.',68,279,608,150,30,false,gray);
t('O passageiro ou o motorista assina na tela. Ao tocar em Confirmar, Lucas finaliza o voucher.',68,462,610,151,30,false,gray);
shot('Assinar',785,39,367,642);
desk('Emp','As próximas viagens no portal da empresa','A empresa vê quem vai dirigir, o horário e o percurso de cada viagem. A saída das 6h é o voucher 1201.');
slide(blue);
t('Quanto custa a viagem das 6h?',61,16,1180,76,47,true,white);
t('Ao abrir o voucher 1201, a empresa confere o veículo, a lista de passageiros e o valor de R$ 180,00.',63,95,1170,62,25,false,white);
shot('Voucher',179,168,922,533);
slide('#EFF4F8');
t('Faturamento da transportadora',58,20,1180,77,46,true);
t('O gestor acompanha os valores em aberto e concluídos por tipo de viagem e compara o faturamento diário ao longo do mês.',61,100,1150,90,28,false,gray);
shot('Grafico',178,195,924,509);

slide(blue);
t('O extrato do motorista agregado',55,64,510,164,46,true,white);
t('O motorista compara os meses no gráfico e escolhe um período para conferir o saldo.',58,246,472,158,29,false,white);
t('Em dezembro, ele pode ver quanto faturou por viagens fixas e por turnos, conferir os descontos e baixar o extrato.',58,425,473,205,29,false,white);
for(let [j,name] of ['51 (1)','52'].entries()){s.images.add({blob:fs.readFileSync(r+'Telas App/WhatsApp Image 2026-12-22 at 11.27.'+name+'.jpeg'),contentType:'image/jpeg',fit:'contain',alt:j?'Detalhes do faturamento':'Relatório de faturamento',position:{left:570+j*337,top:32,width:302,height:656}})}
slide();
pic('Logo-NeoFrota.png',52,0,202,202);
t('Vamos simular uma viagem da sua equipe?',68,209,1170,108,53,true);
t('Escolha uma rota ou um turno da sua operação. Na demonstração, vamos percorrer cada etapa no NeoFrota, do cadastro da viagem à consulta do comprovante.',72,340,1095,156,32,false,gray);
t('Agende uma demonstração',72,534,1050,58,36,true);
t('WhatsApp  (71) 99211-1240       falecom@neofrota.com',72,605,1120,60,31,true,'#AF5500');
const pdf=await PDFDocument.create();
for(let [i,sl] of p.slides.items.entries()){let b=Buffer.from(await (await p.export({slide:sl,format:'png',scale:1.35})).arrayBuffer());await sharp(b).resize(420).png().toFile(w+'.build/v'+i+'.png');let img=await pdf.embedPng(b);pdf.addPage([960,540]).drawImage(img,{x:0,y:0,width:960,height:540})}
fs.writeFileSync(w+'Entrega/NeoFrota-Apresentacao.pdf',await pdf.save());
const candidatePath=w+'.build/comercial9.pptx';await(await PresentationFile.exportPptx(p)).save(candidatePath);
const {finalizePresentation}=await import('file:///'+d+'container_tools/artifact_tool_utils.mjs');
await finalizePresentation({workspaceDir:w,candidatePath,finalPath:w+'Entrega/NeoFrota-Apresentacao.pptx',pythonExecutable:bin+'python/python.exe',integrityValidatorPath:d+'container_tools/inspect_presentation_package_integrity.py',layoutValidatorPath:d+'container_tools/inspect_presentation_layout_geometry.py',layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit'],requiredNativeTableOwnerSlides:[],fontPolicy,verifyArtifactToolImport:true,receiptPath:w+'.build/check9.json'});
