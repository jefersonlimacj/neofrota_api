# Publicação Android

A versão visível é definida em expo.version no NeoFrotaApp. O versionCode é incrementado remotamente pelo perfil production do EAS. Guarde o número mostrado no resultado do build. O valor precisa superar todos os códigos já enviados à Play Console.

Use a mesma chave de upload Android que já pertence ao aplicativo com.neolabs.neofrotamotorista. O comando de build não publica na loja.

O aplicativo Android consulta politicaAppMotorista ao iniciar, ao voltar para primeiro plano e periodicamente enquanto aberto. O aparelho envia seu build nas requisições de login e sessão. A API verifica o limite antes de aceitar login, validar a sessão ou concluir viagens. O controle exige uma versão que já contenha essa implementação.

## Versão mínima

Na configuração do serviço da API, defina MOTORISTA_ANDROID_MIN_VERSION_CODE. O padrão 0 deixa o bloqueio desativado. Configure o número do build efetivamente disponibilizado a todos os motoristas na Play Store, e recrie o serviço da API para carregar o ambiente.

Por exemplo, se o AAB aprovado e disponível tiver versionCode 5, use MOTORISTA_ANDROID_MIN_VERSION_CODE=5. Os builds menores serão bloqueados e receberão o botão de atualização. Nunca use um número que ainda não esteja disponível na loja para o público atendido. O nome 1.1.0 não substitui o versionCode numérico.

Para suspender o bloqueio de versão, retorne o valor a 0 e recarregue o serviço da API. Isso não restaura a compatibilidade de assinatura removida do app antigo.

Esta implementação controla a distribuição Android. Web usa os arquivos publicados na VPS. A política da App Store precisa ser configurada separadamente quando for preparada a publicação iOS.

## Ordem de publicação

Publique a API com as operações sessaoMotorista, politicaAppMotorista e concluirVoucherMotorista e disponibilize a versão web correspondente. Prepare o AAB, teste em uma faixa de testes e disponibilize a atualização na Play Store. Só depois eleve o limite mínimo para esse build. A nova autenticação encerra o uso das versões antigas, independentemente do limite mínimo de builds.
