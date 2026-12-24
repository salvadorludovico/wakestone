# Wakestone

Aplicativo web (PWA) para disputar com os amigos quem acorda mais cedo. Cada pessoa entra com usuário e senha, escolhe um personagem pixel art e toca no botão **Acordei!** quando levanta. A hora vem do servidor, ninguém digita horário.

- Telas: Hoje (quem já acordou e quem ainda dorme), Ranking (7 e 30 dias, com o ouro de cada um), Mercador (gasta o ouro), Histórico (por pessoa) e Perfil (apelido, personagem, meta de acordar, escudo de fim de semana). Tocar no ouro abre o detalhe e o histórico de ouro.
- Avisos no celular (quem acordou, hora da meta, festa e recados), ligados no Perfil; no iPhone, com o app na Tela de Início.
- Regras de ranking, ouro, meta, Mercador e escudo: [docs/decisoes.md](docs/decisoes.md).
- Firebase, publicação e senha esquecida: [docs/firebase.md](docs/firebase.md).
- Rodar e testar: [docs/desenvolvimento.md](docs/desenvolvimento.md).

Feito com React 18, Vite, TypeScript, Firebase Auth e Firestore, na Vercel.

No ar em <https://wakestone.vercel.app> (o endereço antigo, <https://acordei.vercel.app>, continua funcionando).

## Telas

| Hoje | Ranking | Perfil e personagens |
| --- | --- | --- |
| ![Hoje](docs/telas/hoje.png) | ![Ranking](docs/telas/ranking.png) | ![Perfil](docs/telas/perfil.png) |

Capturas feitas com dados de demonstração nos emuladores locais (`docs/desenvolvimento.md`).
