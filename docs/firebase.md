# Firebase, publicação e senhas

## Qual projeto

O app usa hoje o projeto Firebase **`lastset-gym-app`** (o do LastSet), com coleções separadas `acordei_users`, `acordei_usernames`, `acordei_checkins`, `acordei_metas`, `acordei_compras`, `acordei_push` e `acordei_avisos`. Motivo: o login por usuário e senha precisa do Firebase Auth inicializado, e num projeto novo isso exige um clique no console (Authentication, Começar) que a linha de comando não faz sem faturamento ligado.

Já existe um projeto próprio, **`acordei-app`** (web app e Firestore criados, regras do Wakestone publicadas). Para migrar quando o dono quiser:

1. Console do Firebase, projeto `acordei-app`, Authentication, "Começar", Sign-in method, ativar **E-mail/senha**.
2. Authentication, Settings, Authorized domains: adicionar o domínio de produção.
3. Na Vercel, trocar as variáveis `VITE_FIREBASE_*` pelas do `acordei-app` (`npx firebase-tools apps:sdkconfig WEB --project acordei-app`) e publicar de novo.

As contas e os check-ins já criados no `lastset-gym-app` não migram sozinhos (contas novas no outro projeto).

## Regras do Firestore (atenção: o banco é dividido)

O Firestore tem um conjunto de regras por banco. No `lastset-gym-app`, as regras publicadas são as do LastSet **mais** o bloco do Wakestone, e o bloco **vive dentro do `firestore.rules` do LastSet** (repositório `salvadorludovico/lastset`), depois da linha `===== Acordei` (o marcador guarda o nome antigo, o script o procura assim). O LastSet publica esse arquivo sozinho (GitHub Actions) a cada mudança no `main`, então o bloco precisa estar lá, senão a publicação o apaga.

**Mudou `firestore.rules` aqui? Copie para o LastSet também**, com o script, e abra um PR lá (a publicação sai quando ele entra no `main`):

```sh
cd ../lastset && git switch -c regras-acordei origin/main && cd -
node scripts/mesclar-regras.mjs ../lastset/firestore.rules --gravar   # troca o bloco do Wakestone pelo atual
REGRAS=../lastset/firestore.rules npm run rules:test                  # as regras daqui contra o arquivo mesclado
```

Sem o bloco, o app só deixa de funcionar (as regras fecham por padrão, nada abre). O arquivo deste repositório continua sendo a fonte: nunca edite o bloco no LastSet.

No `acordei-app` basta `npx firebase-tools deploy --only firestore:rules --project acordei-app` neste repositório.

## Avisos (servidor)

As funções em `api/` falam com o Firebase pelas APIs REST **sem conta de serviço**: entram como o usuário `wakestone.robo`, sem perfil no app, e as regras deixam só ele (pelo uid, `acordeiRobo`) ler as inscrições de push e marcar o que foi enviado. Uma conta de serviço enxergaria o banco inteiro, inclusive o do LastSet.

Variáveis de produção na Vercel: `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `WAKESTONE_ROBO_SENHA`, `CRON_SECRET` (o mesmo valor no segredo `CRON_SECRET` do GitHub) e `VITE_DONO_UIDS` (quem vê e manda recados). `AVISOS_SOMENTE` (uids) restringe os destinatários, para testar no ar sem incomodar a turma; fora do teste, não existe.

- Trocar as chaves VAPID derruba todas as inscrições: cada pessoa tem de desligar e ligar de novo.
- Senha do robô perdida: `node scripts/redefinir-senha.mjs wakestone.robo` (pede a nova no terminal) e pôr a mesma em `WAKESTONE_ROBO_SENHA`.
- Migrando de projeto Firebase: criar o robô no projeto novo e trocar o uid em `firestore.rules`.

## Senha esquecida

O app não tem recuperação de senha (a conta não tem e-mail). O dono redefine:

```sh
GCLOUD_ACCOUNT=<conta dona do projeto> node scripts/redefinir-senha.mjs <usuario>
```

O script pede a nova senha no terminal (escondida, com confirmação, de 6 a 72 caracteres); ela não vai como argumento nem aparece na tela. Usa o login do `gcloud` da conta dona do projeto.

## Publicação

Vercel, projeto `acordei`, repositório `salvadorludovico/wakestone`. O projeto **não** está ligado ao GitHub: push no `main` não publica; publique com `vercel --prod`, de um checkout limpo e atualizado. Endereços de produção: `wakestone.vercel.app` (o atual) e `acordei.vercel.app` (o antigo, mantido como segundo domínio, sem redirecionar: quem já entrou ou instalou por ele continua logado). Variáveis de build `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` e `VITE_FIREBASE_APP_ID` (públicas por natureza). O domínio de produção precisa estar nos domínios autorizados do Firebase Auth do projeto em uso.
