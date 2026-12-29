import {Presentation,PresentationFile} from '@oai/artifact-tool';
import fs from 'node:fs';import sharp from 'sharp';import {PDFDocument,PDFName,PDFString} from 'pdf-lib';
const w='C:/Trabalhos/NeoFrota/NeoFrotaAPI/Comercial/',r='C:/Trabalhos/NeoFrota/',d='C:/Users/Jeferson/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations/',bin='C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/',fontPolicy={basis:'design',families:['Arial']};
const p=Presentation.create({slideSize:{width:1280,height:720}}),blue='#163353',orange='#FFA51C',white='#FFFFFF',gray='#42566B';
let s;
function slide(bg=white){s=p.slides.add();s.background.fill=bg}
function t(str,x,y,width,height,size,bold=false,color=blue){
let a=s.shapes.add({geometry:'textbox',position:{left:x,top:y,width,height},fill:'#00000000',line:{fill:'#00000000',width:0}});
a.text=str;a.text.style={typeface:'Arial',fontSize:size,bold,color,verticalAlignment:'middle',autoFit:'none',insets:{left:0,right:0,top:0,bottom:0}}}
function pic(path,x,y,width,height){s.images.add({blob:fs.readFileSync(r+path),contentType:'image/png',fit:'contain',alt:path,position:{left:x,top:y,width,height}})}
function shot(n,x,y,width,height){s.images.add({blob:fs.readFileSync(w+'.build/'+n+'.png'),contentType:'image/png',fit:'contain',alt:'NeoFrota • '+n,position:{left:x,top:y,width,height}})}


const green='#00664E',pale='#F2F6F8';
function page(title,sec){slide();shot('csneo',52,648,121,52);shot('cscoop',1001,642,225,55);t('CSN    /    Transporte de funcionários                                      '+String(p.slides.items.length).padStart(2,'0'),235,647,709,52,17,true,gray);if(title){t(sec,54,16,1150,38,19,true,green);t(title,52,59,1170,72,43,true)}}
function txt(a,x,y,width,height,sz=26){t(a,x,y,width,height,sz,false,gray)}
function line(h,body,y,x=55,width=540){t(h,x,y,width,43,28,true,green);txt(body,x,y+46,width,93,24)}
function note(a,y=567){txt(a,55,y,1170,56,21)}

page();
t('COOPERCAM   /   NEOFROTA',55,44,1090,47,22,true,green);
t('Transporte de funcionários da CSN',50,111,1185,94,61,true);
txt('Guia do portal para gestores e operadores',54,218,1164,68,35);
pic('Carros/mercedes-benz/sprinter/outro.png',53,275,610,350);
pic('Carros/Fiat/Toro/outro.png',661,298,550,316);
pic('Carros/Fiat/Pulse/outro.png',425,353,470,270);
page('Como acessar o NeoFrota pela internet','PRIMEIRO ACESSO');
t('acesso.neofrota.com',55,142,690,82,48,true,green);
txt('Abra o endereço no navegador. Digite o login (e-mail) e a senha que a Coopercam forneceu e clique em Login.',56,241,625,141,28);
shot('csSign',724,134,474,302);
t('Como escolher sua própria senha',55,432,1150,59,32,true);
txt('Depois do primeiro acesso, abra Configurações e vá até Meu Perfil. Digite a senha de sua escolha no campo de senha e clique em Salvar.',55,500,1140,101,27);
page('O portal conecta a CSN, a Coopercam e o motorista','ACESSO PELO NAVEGADOR');
txt('Na página inicial, o gestor acompanha as próximas corridas. O portal reúne os dados da programação da Coopercam e os registros do aplicativo do motorista.',55,136,1170,90,26);
shot('csDash',120,243,1040,380);
page('Uma viagem, três pontos de consulta','COMO AS INFORMAÇÕES CIRCULAM');
line('1. A Coopercam programa a viagem','A operadora reúne empresa, unidade, motorista, passageiros, trajeto e horário em um voucher digital.',148,54,554);
line('2. O motorista usa o aplicativo','Ele consulta o embarque e registra a presença dos passageiros e a conclusão da viagem.',308,54,554);
line('3. A CSN confere o serviço','O gestor localiza o mesmo voucher pelo ID e consulta os dados da viagem no portal.',466,54,554);
shot('csTrip',748,123,298,495);
page('Quando as equipes veem as atualizações?','ACOMPANHAMENTO DA OPERAÇÃO');
txt('Quando o motorista envia a conclusão pelo app e o sistema confirma o registro, as equipes podem consultar a viagem sem esperar a entrega de um voucher em papel.',55,131,1160,105,27);
line('Na operação da Coopercam','A tela de operação consulta os dados ao abrir e a cada cinco minutos. O operador também pode atualizar a lista manualmente.',274,56,535);
line('Nos relatórios da CSN','Para conferir uma alteração, reabra o relatório e aplique os filtros. Uma tela que ficou aberta pode mostrar a consulta anterior.',274,655,552);
t('O arquivo do Excel retrata o momento da exportação.',55,486,1168,52,31,true);
txt('Se uma viagem mudar depois do download, consulte o portal e exporte a planilha novamente.',55,547,1150,69,24);
page('Como cadastrar um funcionário da CSN','CADASTRO DE PASSAGEIROS');
txt('No menu Funcionários, pesquise o nome ou a matrícula. Se a pessoa já estiver na lista, confira o cadastro antes de criar outro.',55,136,1150,94);
shot('csStaff',54,251,1168,278);
note('Para incluir um passageiro, clique em Cadastrar. Confira o centro de custo antes de salvar.',544);
page('Quais dados a equipe precisa informar?','CADASTRO DE PASSAGEIROS');
shot('csForm',52,181,638,345);
line('Identificação','Nome e vínculo com a CSN identificam o funcionário. A matrícula ajuda a distinguir pessoas com nomes iguais.',139,723,506);
line('Centro de custo','Indica qual área da CSN recebe a parcela da viagem no fechamento mensal.',307,723,506);
line('Contato e embarque','Inclua o telefone e os dados do ponto de encontro conforme a operação. Use e-mail e foto apenas se houver necessidade.',451,723,501);
page('Como guardar e atualizar os dados de embarque','DADOS DOS FUNCIONÁRIOS');
txt('Ao clicar em Salvar, o sistema grava os dados no cadastro do passageiro, no banco de dados do NeoFrota. O vínculo com a empresa e o centro de custo acompanha o registro.',55,137,1160,109);
line('Telefone','Informe um número com DDD para que o motorista possa combinar o embarque ou avisar sobre uma mudança.',275,55,543);
line('Endereço e ponto de encontro','Registre rua, número, bairro, cidade, horário e uma referência. Se o embarque for na portaria, use o endereço da portaria.',275,660,548);
t('Se o ponto mudar, atualize o cadastro antes da próxima viagem.',55,478,1175,62,32,true);
note('Evite distribuir listas de telefones e endereços por mensagens.',548);

page('Como cuidar dos dados dos funcionários','PRIVACIDADE   /   LGPD');
line('Onde ficam os dados','O NeoFrota guarda nome, telefone e endereço no cadastro do passageiro em seu banco de dados. O registro fica vinculado à empresa e ao centro de custo.',138,55,557);
line('Quem consulta as informações','Gestores da CSN consultam cadastros e relatórios. Operadores da Coopercam usam os dados para organizar as viagens.',138,669,542);
line('Como proteger o acesso','O portal exige login e senha. Cada usuário deve manter a senha em sigilo e compartilhar planilhas apenas com quem precisa delas para o trabalho.',345,55,557);
line('O que o motorista vê','Ao tocar em Ver na lista da viagem, o motorista consulta nome, telefone, endereço e horário. Use esses dados para combinar o embarque.',345,669,540);
t('Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018), arts. 6º e 46.',55,562,1170,57,21,true,green);
page('O que o motorista vê ao tocar em “Ver”','APLICATIVO DO MOTORISTA');
shot('csviag',48,137,249,488);shot('cspass',320,137,249,488);
line('Na lista de passageiros','O motorista confere o trajeto, a unidade, o horário e o centro de custo. Ao lado do nome do passageiro, toca em Ver.',158,623,576);
line('No cartão individual','O app mostra telefone, endereço e ponto de embarque. O botão de contato abre o WhatsApp para falar com o passageiro.',335,623,575);
txt('As capturas mostram a sequência no celular. Os dados pessoais foram ocultados.',623,514,570,93,21);
page('Como o cartão ajuda no embarque','APLICATIVO DO MOTORISTA');
shot('csExemplo',87,141,399,475);
line('Antes de sair','No exemplo, o embarque de Ana está marcado para as 6h. A referência é a Estação Central.',154,555,640);
line('Se houver dúvida','O motorista pode verificar o endereço e usar o telefone do cartão para combinar o ponto exato.',309,555,640);
line('Ao concluir','O motorista confere as presenças, registra observações e coleta a assinatura na tela do celular.',462,555,640);
page('Como consultar as viagens da CSN','RELATÓRIOS NO PORTAL');
txt('Em Relatórios, defina as datas De e Até. Para revisar as viagens realizadas, escolha Concluído em Status Voucher e clique em Filtrar.',55,136,1165,80);
shot('csFiltro',54,227,1170,325);
note('Para uma busca específica, digite um ou mais IDs separados por vírgula e clique em Buscar.');
page('Como conferir uma viagem antes de validar','RELATÓRIOS NO PORTAL');
txt('Use os filtros de motorista, solicitante, tipo de corrida ou natureza para localizar o serviço. Na linha do voucher, confira data, horário, origem, destino e status.',55,133,1160,99);
shot('csRows',52,252,1174,151);
line('Conferência individual','Abra os detalhes pelo ícone de visualização. Confira passageiros e valores. Se estiverem corretos, use Validar Voucher.',438,54,549);
line('Se houver divergência','Anote o ID e informe a Coopercam antes de validar. Após o ajuste, consulte novamente a viagem pelo mesmo número.',438,657,552);
page('Como baixar as planilhas no Excel','EXPORTAÇÃO PELO PORTAL DA CSN');
txt('Com o período filtrado, clique em Exportar. Escolha o relatório e repita o processo para obter o segundo arquivo com os mesmos filtros.',55,133,1150,85);
line('Relatório Geral','Baixe a planilha com uma linha por voucher para conferir o status, as datas e o valor cobrado.',244,55,760);
line('Relatório Centro de Custo','Baixe o detalhamento por passageiro para conferir a presença e a divisão das despesas entre as áreas.',378,55,760);
txt('Para obter os comprovantes em PDF, escolha Imprimir Vouchers.',55,538,750,75,24);
shot('csExport',884,218,280,392);
page('Quais colunas entram no fechamento?','EXCEL  /  EXEMPLO COM DADOS FICTÍCIOS');
t('Relatório Geral',55,145,646,48,30,true,green);
txt('Some Total Cobrança (AG) uma vez por voucher. Neste exemplo, três viagens de R$ 180 totalizam R$ 540.',55,198,620,119);
shot('csgeraltot',730,133,443,198);
t('Relatório Centro de Custo',55,346,970,44,30,true,green);
shot('csccshot',54,398,1160,176);
note('Some Custo do Passageiro (O) por Centro de Custo (R). A coluna M repete o total da viagem.',576);
page('Como conferir o rateio no Excel','FECHAMENTO MENSAL  /  EXEMPLO COM DADOS FICTÍCIOS');
line('1. Selecione a base','No relatório por centro de custo, selecione os dados com os cabeçalhos. Em Inserir, escolha Tabela Dinâmica.',143,55,569);
line('2. Organize os campos','Coloque Centro de Custo em Linhas e Custo do Passageiro em Valores. Selecione Soma.',309,55,559);
line('3. Compare os totais','Produção e Comercial somam R$ 540. O valor coincide com a cobrança das três viagens.',459,55,556);
shot('cspivotshot',661,187,549,360);
page('O que combinar antes da primeira viagem','PRÓXIMOS PASSOS DA CSN E DA COOPERCAM');
line('Acessos ao portal','A Coopercam fornece o login e a senha inicial. A CSN indica quem pode cadastrar, consultar e validar viagens.',152,54,542);
line('Dados dos passageiros','A CSN confirma os centros de custo e os pontos de embarque. As equipes definem quem fará as correções e por quanto tempo manter os dados.',152,651,560);
line('Primeira viagem','A Coopercam programa uma rota de teste. O motorista confere o cartão do passageiro e conclui o voucher pelo celular.',362,54,543);
line('Primeiro fechamento','A CSN consulta o voucher no portal, exporta as duas planilhas e confere se o rateio corresponde à cobrança.',362,651,556);
note('As telas e os valores desta apresentação são ilustrativos. A CSN e a Coopercam definem o fluxo de aprovação.');
const pdf=await PDFDocument.create();
for(let [i,sl] of p.slides.items.entries()){let b=Buffer.from(await (await p.export({slide:sl,format:'png',scale:1.35})).arrayBuffer());await sharp(b).resize(420).png().toFile(w+'.build/guia-'+i+'.png');let img=await pdf.embedPng(b);pdf.addPage([960,540]).drawImage(img,{x:0,y:0,width:960,height:540})}
function link(i,Rect,url){const a=pdf.context.register(pdf.context.obj({Type:'Annot',Subtype:'Link',Rect,Border:[0,0,0],A:{S:'URI',URI:PDFString.of(url)}}));pdf.getPages()[i].node.set(PDFName.of('Annots'),pdf.context.obj([a]))}
link(1,[39,369,502,435],'https://acesso.neofrota.com');
link(8,[38,79,703,117],'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm');
fs.writeFileSync(w+'Entrega/CSN-Coopercam-NeoFrota-Guia.pdf',await pdf.save());
const candidatePath=w+'.build/csnguia.pptx';await(await PresentationFile.exportPptx(p)).save(candidatePath);
const {finalizePresentation}=await import('file:///'+d+'container_tools/artifact_tool_utils.mjs');
await finalizePresentation({workspaceDir:w,candidatePath,finalPath:w+'Entrega/CSN-Coopercam-NeoFrota-Guia.pptx',pythonExecutable:bin+'python/python.exe',integrityValidatorPath:d+'container_tools/inspect_presentation_package_integrity.py',layoutValidatorPath:d+'container_tools/inspect_presentation_layout_geometry.py',layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit'],requiredNativeTableOwnerSlides:[],fontPolicy,verifyArtifactToolImport:true,receiptPath:w+'.build/checkcsnguia.json'});
