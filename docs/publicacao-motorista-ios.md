# Atualização obrigatória no iPhone

Publique a API com a consulta `appStoreIdAtualizacaoObrigatoria` antes de distribuir o app pelo TestFlight ou pela App Store. A versão de produção consulta a API ao iniciar, ao voltar ao primeiro plano e a cada minuto de uso. Se não conseguir verificar a versão, exibe a opção de tentar novamente.

## Primeira publicação

Deixe as duas variáveis abaixo sem configurar na API. O valor zero também desativa o bloqueio.

```dotenv
MOTORISTA_IOS_APP_STORE_ID=
MOTORISTA_IOS_MIN_BUILD=0
```

## Quando uma atualização estiver disponível

1. Confirme que o novo build já pode ser instalado por todos os motoristas atendidos.
2. Em `MOTORISTA_IOS_APP_STORE_ID`, coloque o Apple ID numérico do aplicativo no App Store Connect, sem o prefixo `id`. Confira se o link `https://apps.apple.com/app/id<Apple ID>` abre a página correta.
3. Em `MOTORISTA_IOS_MIN_BUILD`, coloque o menor número de build aceito (CFBundleVersion). Mantenha os builds crescentes entre versões. A comparação é numérica por componente, então 5.10 é maior que 5.9.
4. Reinicie a API com o novo ambiente. Confira o acesso com o build mínimo e o aviso em uma instalação anterior que já inclua a verificação.

Para suspender a exigência, defina `MOTORISTA_IOS_MIN_BUILD=0` e reinicie a API. A configuração Android é independente.
