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
slide(blue);
t('Quem embarcou na van das 6h?',74,80,1150,91,64,true,white);
t('Imagine que a empresa queira conferir uma viagem do último turno. Onde sua equipe encontra a lista de presença e a assinatura?',78,219,1080,155,35,false,white);
t('O voucher digital reúne os dados da viagem.',78,423,1110,68,41,true,orange);
t('A equipe programa o trajeto, o motorista registra os passageiros presentes e a empresa consulta o comprovante no portal.',78,510,1070,130,31,false,white);
slide();
t('Como a equipe organiza as viagens',72,66,1160,96,54,true);
t('Rotas e turnos',74,223,550,55,36,true);
t('Para a van das 6h, a equipe define o trajeto, o horário e os passageiros previstos para o turno.',74,288,530,138,29,false,gray);
t('Viagens extras',74,454,535,54,36,true);
t('Se alguém precisar sair em outro horário, a equipe pode criar um voucher para essa viagem.',74,518,530,138,29,false,gray);
pic('Carros/toyota/corolla/azul.png',628,228,635,365);
slide('#F1F5F9');
t('O motorista registra a viagem pelo celular',70,65,1160,96,52,true);
function row(i,title,body,y){t(i,72,y,103,76,56,true,'#B65A00');t(title,207,y,1000,62,35,true);t(body,208,y+65,1005,64,27,false,gray)}
row('01','Antes da saída','O motorista consulta a viagem e a lista de passageiros no aplicativo.',191);
row('02','No embarque','Ele marca quem entrou no veículo. A lista passa a mostrar quem de fato viajou.',353);
row('03','Ao concluir a viagem','O passageiro ou o motorista assina na tela do celular para finalizar o voucher.',515);
slide();
t('O que a empresa pode conferir?',72,60,1150,105,56,true);
t('No portal, a empresa consulta as próximas viagens e acessa os vouchers para conferir os serviços realizados.',74,205,545,182,30,false,gray);
t('No fechamento do mês, a equipe pode separar os gastos por centro de custo, exportar os dados para uma planilha e baixar os vouchers em PDF.',74,408,545,230,30,false,gray);
pic('Carros/chevrolet/spin/prata.png',630,219,628,365);
slide(blue);
t('Como funciona o fechamento do mês?',70,67,1160,105,55,true,white);
t('A transportadora',75,229,527,68,39,true,orange);
t('A equipe financeira consulta os lançamentos e os pagamentos de cada motorista agregado para conferir os valores do período.',76,318,490,236,31,false,white);
t('O motorista',668,229,525,68,39,true,orange);
t('No aplicativo, o motorista acompanha o resumo mensal e consulta os lançamentos do extrato para entender como a equipe chegou ao valor final.',669,318,510,236,31,false,white);
slide();
pic('Logo-NeoFrota.png',52,0,202,202);
t('Vamos simular uma viagem da sua equipe?',68,209,1170,108,53,true);
t('Escolha uma rota ou um turno da sua operação. Na demonstração, vamos percorrer cada etapa no NeoFrota, do cadastro da viagem à consulta do comprovante.',72,340,1095,156,32,false,gray);
t('Agende uma demonstração',72,534,1050,58,36,true);
t('WhatsApp  (71) 99211-1240       falecom@neofrota.com',72,605,1120,60,31,true,'#AF5500');
const pdf=await PDFDocument.create();
for(let [i,sl] of p.slides.items.entries()){let b=Buffer.from(await (await p.export({slide:sl,format:'png',scale:1.35})).arrayBuffer());await sharp(b).resize(420).png().toFile(w+'.build/'+i+'.png');let img=await pdf.embedPng(b);pdf.addPage([960,540]).drawImage(img,{x:0,y:0,width:960,height:540})}
fs.writeFileSync(w+'Entrega/NeoFrota.pdf',await pdf.save());
const candidatePath=w+'.build/candidate.pptx';await(await PresentationFile.exportPptx(p)).save(candidatePath);
const {finalizePresentation}=await import('file:///'+d+'container_tools/artifact_tool_utils.mjs');
await finalizePresentation({workspaceDir:w,candidatePath,finalPath:w+'Entrega/NeoFrota-Comercial.pptx',pythonExecutable:bin+'python/python.exe',integrityValidatorPath:d+'container_tools/inspect_presentation_package_integrity.py',layoutValidatorPath:d+'container_tools/inspect_presentation_layout_geometry.py',layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit'],requiredNativeTableOwnerSlides:[],fontPolicy,verifyArtifactToolImport:true,receiptPath:w+'.build/check2.json'});
