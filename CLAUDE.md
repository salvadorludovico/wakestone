# Wakestone: notas para agentes

- O app se chama Wakestone (antes, Acordei). "Acordei!" é a ação do check-in, não o nome. Coleções, e-mail `@acordei.local` e projetos Firebase ficam com o nome antigo (ver `docs/decisoes.md`).
- Português do Brasil em toda a interface e nos textos. Sem travessão longo; use vírgula. Na tela, o botão principal é "Acordei!" e o escudo é "Blindar sábado e domingo".
- Decisões de produto (início do dia, ranking, escudo, ouro, meta, Mercador) em `docs/decisoes.md`. Regras puras em `src/lib/dominio.ts`; mudou lá, mude `firestore.rules` (início do dia às 03:00, 5 minutos de desfazer, lista de personagens, catálogo e preço do Mercador, meta só para amanhã) e os testes.
- Ouro: nunca guardado, sempre refeito de check-ins, metas e compras (`saldoOuro`). Não crie campo de saldo. Item novo do Mercador entra em `CATALOGO` e em `firestore.rules` (id e preço).
- Mural do Mercador (`src/components/Mural.tsx`): limites em `SUGESTAO` (`src/lib/dominio.ts`), repetidos em `firestore.rules`. Item aceito é o documento da sugestão: a compra guarda o id dele em `item`.
- Festival de Inverno: datas e números em `FESTIVAL` e `YETI` (`src/lib/dominio.ts`); a janela de venda do gorro está repetida em `firestore.rules`. Para repetir em outro ano, mude as duas.
- Nomes de personagem: arquétipos de fantasia (raça mais ofício), nunca nomes ou personagens de jogos. Os ids guardados não mudam.
- Estado e Firebase: `src/lib/dados.tsx` (assinaturas e gravações), `src/lib/firebase.ts`. Coleções com prefixo `acordei_`, porque o projeto Firebase é dividido com o LastSet (ver `docs/firebase.md`). Coleções: `acordei_users`, `acordei_usernames`, `acordei_checkins`, `acordei_metas`, `acordei_compras`, `acordei_push`, `acordei_avisos`, `acordei_sugestoes`. Mudou coleção ou campo? Atualize `firestore.rules`, rode `npm run rules:test` (emulador, precisa de Java) e **copie a mudança para o `firestore.rules` do LastSet** com `scripts/mesclar-regras.mjs --gravar` (PR lá; o bloco do Wakestone, ainda marcado como "Acordei", vive naquele arquivo, ver `docs/firebase.md`).
- Avisos push: textos e quem recebe em `src/lib/dominio.ts`, envio em `api/` (funções da Vercel, que importam `dominio.js` e entram como o robô `wakestone.robo`), lembretes chamados por `.github/workflows/lembretes.yml`. Ver `docs/decisoes.md` e `docs/firebase.md`.
- Conta é usuário + senha: o Firebase Auth recebe `<usuario>@acordei.local`. Não há recuperação de senha, só `scripts/redefinir-senha.mjs`, rodado pelo dono.
- Personagens: sprites SVG em `public/personagens`, gerados por `npm run sprites` (`scripts/gerar-sprites.mjs`); nomes em `src/lib/personagens.ts`. Ícones das abas são grades de pixels em `src/components/ui.tsx`.
- Visual: roxo suave, cartões com borda grossa e sombra dura, "Press Start 2P" só em títulos e horas. Sem gráficos decorativos. Tokens em `src/styles.css` (`:root`).
- Antes de concluir: `npm test`, `npm run rules:test` e `npm run build`.
