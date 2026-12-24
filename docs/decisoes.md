# Decisões de produto

Tomadas sem consulta ao dono, que pediu para não ser perguntado. Para mudar uma, ajuste o código em `src/lib/dominio.ts`, as regras em `firestore.rules` e esta página.

## Nome

O app se chama **Wakestone** (escolha do dono; antes, Acordei). O nome novo vale para tudo o que a pessoa vê; o botão "Acordei!" continua, porque é a ação e não a marca.

Ficaram com o nome antigo, de propósito: as coleções `acordei_*`, o e-mail interno `<usuario>@acordei.local`, os projetos Firebase (`acordei-app`, `demo-acordei` no emulador) e o marcador do bloco de regras no `firestore.rules` do LastSet (por isso o `firestore.rules` não mudou). Trocar exigiria mover dados reais e quebraria o login de quem já tem conta. O endereço `acordei.vercel.app` continua no ar, porque os amigos já têm esse link.

## Conta

- Usuário e senha, sem e-mail. O usuário tem de 3 a 20 caracteres (`a-z`, `0-9`, `_`, `.`, sempre minúsculo) e é único: o Firebase Auth usa `<usuario>@acordei.local` e o Firestore guarda uma reserva em `acordei_usernames/<usuario>`, criada junto com o perfil e que as regras nunca deixam alterar.
- Senha com no mínimo 6 caracteres (limite do Firebase Auth). Não há recuperação: se alguém esquecer, o dono redefine com `scripts/redefinir-senha.mjs` (ver `docs/firebase.md`).
- Na primeira entrada a pessoa escolhe apelido (2 a 20 caracteres) e personagem. Os dois mudam no Perfil.
- Um grupo global só. O perfil já guarda `grupo: "global"` (as regras exigem esse valor) para que grupos entrem depois sem migrar dados.

## Check-in

- Um por pessoa por dia, em `acordei_checkins/<uid>_<AAAA-MM-DD>`. A hora é `serverTimestamp`, conferida pelas regras (`at == request.time`); o dia do documento também é conferido contra a hora do servidor.
- Dia e horas em America/Sao_Paulo. As regras usam UTC-3 fixo, porque o Brasil não tem horário de verão desde 2019.
- Início do dia: 03:00 em Brasília. Antes disso o app diz que ainda é madrugada e as regras recusam. Não há mais limite à tarde (antes era 13:00): dá para registrar até a meia-noite, e quem acorda tarde só fica mais abaixo no ranking.
- Desfazer: só o dono e só nos 5 minutos seguintes (toque sem querer). A hora nunca é editável.
- Sem internet o botão não funciona (a hora precisa vir do servidor), e o app não guarda check-in na fila para não entrar depois com outra hora.

## Ranking (7 e 30 dias)

- O período são os últimos 7 ou 30 dias, contando hoje.
- Média da hora de acordar **só dos dias com check-in contado**. Faltar num dia útil não piora a média, mas também não conta como dia: a contagem de dias ao lado mostra quanto a média representa.
- Sem mínimo de dias: o ranking mostra todo mundo a partir do primeiro check-in contado (decisão do dono). Por isso a contagem de dias aparece ao lado de cada pessoa ("1 dia · 0 vitórias"): uma média de 1 dia é visivelmente uma média de 1 dia. Quem não tem nenhum dia contado no período fica numa lista à parte, "Sem check-in no período".
- Ordem: média arredondada ao minuto (o que aparece na tela), depois mais dias contados, depois mais vitórias, depois apelido. Empate é mesma média no minuto, mesmos dias e mesmas vitórias: as pessoas dividem a posição e a linha diz "empate".
- Vitória ("primeiro do dia"): o check-in contado mais cedo do dia, desde que haja pelo menos dois contados naquele dia (sozinho não vence).

## Escudo de fim de semana ("Blindar sábado e domingo")

- Chave por pessoa, no Perfil. Ligado, **sábado e domingo** não contam para ela: o check-in desses dias não entra na média, nos dias contados nem nas vitórias, e faltar neles não pesa. Um ícone de escudo aparece ao lado do nome em todas as telas.
- O escudo vale de forma retroativa: ligar ou desligar muda o ranking do período inteiro, não só dos dias futuros. É a regra mais simples de explicar.
- O check-in de um dia blindado continua sendo registrado e aparece na tela Hoje e no Histórico ("não conta"), só não entra nas contas.
- O dia da semana é o de Brasília.

## Personagens

Catorze, em três poses cada (parado, dormindo, acordado). Os nomes são arquétipos de fantasia, raça mais ofício, sem personagem de jogo nenhum (decisão do dono: os primeiros nomes pareceram bobos, e os nomes próprios inventados do mockup, enfeitados demais): Louva-a-Deus Monge, Sapo Bardo, Lagarto Xamã, Tartaruga Anciã, Gnomo Engenhoqueiro, Orc Guerreiro, Anão Ferreiro e Goblin Mercador. Cada um tem uma frase de uma linha, épica com uma piscadela sobre acordar. Os ids guardados (`louva`, `sapo`, `lagarto`, `tartaruga`, `gnomo`, `orc`, `anao`, `goblin`) não mudaram, então quem já tinha escolhido continua com o mesmo personagem; os nomes ficam em `src/lib/personagens.ts`.

Os quatro primeiros vêm das imagens do dono. Os outros quatro são originais, nos arquétipos que ele indicou (gnomo inventor de cabelo e barba vermelhos, orc grande de presas com barba trançada e colar, anão velho de barba laranja rindo, goblin magro de orelhas compridas). Os sprites são feitos à mão em código (`scripts/gerar-sprites.mjs`): o Gemini de imagem estava sem cota na chave disponível (plano gratuito, limite 0). As imagens de referência não estão no repositório. A lista de ids também está em `firestore.rules`. Os seis do Festival de Inverno (`escudeiro`, `feiticeira`, `cavaleiro`, `arqueira`, `domador`, `esqueleto`) são originais, nos arquétipos de Zelda, Habitica, Endless Online e Tibia, sem personagem de nenhum deles; cada pose tem também a versão com gorro (`<id>-<pose>-gorro.svg`).

## Ouro

- O ouro **nunca é guardado**: é refeito do zero com os check-ins, as metas e as compras (`ouroDosDias`, `saldoOuro` em `src/lib/dominio.ts`, com testes). Por isso vale desde o primeiro dia (retroativo) e ninguém consegue inflar o próprio saldo. O app carrega todos os check-ins desde o começo, não só os últimos 35 dias, porque o saldo depende deles; com um grupo de amigos o volume é pequeno.
- Por dia: **+1** por registrar, **+1** por cada pessoa que registrou **depois** de você no mesmo dia (quem não registrou não conta; empate no mesmo instante não é "depois") e o **bônus da meta**. Exemplo do dono: Paulo primeiro, o dono em segundo, JP ainda não: Paulo 2, dono 1. Se o JP acordar depois, Paulo e o dono ganham mais 1.
- O **escudo só protege o ranking**: sábado e domingo blindados rendem ouro normalmente.
- Saldo = ganho menos compras. No ranking a coluna de ouro mostra o **total ganho**, sem descontar compras (gastar no Mercador não derruba ninguém), e não muda a ordem, que continua pela média da hora.
- Na tela: ficha com moeda (um sol no centro) e, ao lado, a chama da sequência de metas, no topo de Hoje, Ranking, Perfil e Mercador. Tocar abre uma folha com o ouro de hoje, as regras ("como ganhar ouro") e o botão "Ver histórico" (`#/ouro`: por dia, o check-in, as pessoas depois, a meta e o que foi gasto). Não há cartão de ouro dentro da tela Hoje, de propósito: ela fica limpa.

## Meta de acordar

- Cada pessoa escolhe uma hora no Perfil (de 04:00 a 12:00, de 15 em 15 minutos). Cumprir é registrar **até a hora da meta**, no minuto (06:00:59 ainda cumpre a de 06:00).
- Bônus pela ousadia da meta: de 05:00 a 07:00, **+3**; de 07:01 a 09:00, **+2**; de 09:01 a 11:00, **+1**; de 11:01 em diante, **+0**. Meta que não foi cumprida não rende nada (`FAIXAS_META`).
- Mudar a meta vale **a partir de amanhã**, para ninguém ajustar depois de acordar. Cada mudança é um documento em `acordei_metas/<uid>_<primeiro dia>`, então o histórico fica e os dias passados mantêm a meta que tinham (`metaDoDia`). As regras só aceitam `desde` igual a amanhã (hora do servidor) e permitem regravar a meta de amanhã até a virada.
- **Sequência de metas** (a chama): dias seguidos com a meta cumprida, até hoje. Sábado e domingo blindados são pulados: não quebram nem somam. Hoje sem registro ainda não quebra a sequência. Não existe segunda moeda.

## Mercador

- Aba própria, com uma barraca de feira (toldo listrado, balcão e o Goblin Mercador). Catálogo em `CATALOGO` (`src/lib/dominio.ts`); hoje só a **Noite de Magicka**, por **25 de ouro** (Magicka é o jogo cooperativo da turma; comprar é combinar uma noite de jogo).
- Comprar pede confirmação e **não tem volta**. A compra vira um documento em `acordei_compras` (`uid`, `item`, `preco`, `at` do servidor). As regras só deixam criar a própria compra, de item do catálogo e pelo preço dele, e não deixam editar nem apagar.
- As compras recentes (as 10 últimas) aparecem para todos na tela do Mercador ("Fulano comprou Noite de Magicka"), para a turma saber que há uma noite de jogo.
- **Mural (sugestões):** qualquer pessoa pendura um item (nome, detalhe opcional e preço de 1 a 200 de ouro) pelo "+". Quem não fez a última oferta aceita ou contrapropõe (preço novo, recado curto, ou os dois), quantas idas e vindas quiser, até 50 ofertas. Aceito, o item sobe para a prateleira com o preço e o recado, mostra de quem foi a ideia e é comprado como a Magicka (sem limite, à vista de todos). Depois de aceito não muda nem sai; antes disso, só quem sugeriu retira. Coleção `acordei_sugestoes`; o aceite guarda qual oferta a pessoa viu (`aceitaNa`), para não aceitar sem querer uma que chegou no meio.
- **Lacuna conhecida:** o saldo é conferido **só no app**. As regras do Firestore não conseguem somar o ouro (ele vem dos check-ins e das metas de várias pessoas), então alguém com o app adulterado poderia criar uma compra sem saldo. É um app de amigos e o preço e o item estão travados nas regras; o efeito seria um saldo negativo visível a todos. Se isso virar problema, o caminho é uma função no servidor que confere e grava a compra.

## Visual

Fantasia de jogo de cartas, em tom próprio: fundo roxo-marinho muito escuro, madeira escura na barra de abas, cartões em pergaminho escuro (marrom quente) com moldura grossa e brilho de pedra, dourado quente com brilho suave nos títulos, horas e botão, azul mágico no escudo e verde de feitiço reservado a detalhes. Fonte pixel só em títulos e horas, sem gráficos decorativos, mobile primeiro, instalável (PWA). Texto claro sobre fundos escuros por escolha: uma tela clara ofusca às 6 da manhã.

Contraste conferido (WCAG, mínimo AA de 4,5): texto/cartão 11,2; texto secundário/cartão 7,1 (6,0 no cartão destacado); dourado/cartão destacado 7,3; texto do botão/dourado 8,7 a 12,7; erro/cartão 6,7; azul/cartão 6,9.

## Festival de Inverno (24/12/2026 a 01/01/2027)

Aprovado pelo dono a partir de `docs/mockups/festival-inverno.md`, com o gorro a 10 de ouro. Datas, números e contas em `src/lib/dominio.ts` (`FESTIVAL`, `YETI`, `presenteDe`).

- **Descanso na taverna:** os dias da festa não entram no ranking, que fica parado na foto de 23/12 e volta em 02/01. A sequência de metas não quebra; meta cumprida ainda soma e rende bônus.
- **Yeti Dorminhoco:** dano 30 até 07:00, 25 até 09:00, 20 até 12:00, 15 depois. Vida de 80 por pessoa ativa, com pelo menos 2 check-ins entre 10 e 23/12 (o dono baixou de 120 em 24/12: joga praticamente só com o Paulo; um registro avulso não conta). Se cair até 01/01, quem atacou ganha +15 de ouro (num único dia) e o Troféu de Gelo.
- **Presente:** um por dia de check-in, de 1 a 5 de ouro, calculado de pessoa e dia. Abrir é só de tela (fica no aparelho); o saldo do topo só o soma depois de aberto.
- **Primeiro Sol de 2027:** medalha para quem registrar em 01/01 antes do meio-dia.
- **Gorro de Inverno:** 10 de ouro, à venda só na festa, uma vez por pessoa (compra com id `<uid>_gorro`), fica para sempre; o Perfil liga e desliga (campo `gorro`).
- **Neve:** 26 flocos atrás do conteúdo (`src/components/Neve.tsx`), só na festa, parados com a aba escondida e desligados com "reduzir movimento".
- Nada do festival é guardado além da compra do gorro e do campo `gorro`: tudo sai dos check-ins. Depois de 02/01 o código fica inerte.

## Avisos (notificações push)

Pedido do dono em 24/12/2026. Web Push com chaves VAPID, enviado por funções da Vercel (`api/`); nada de Cloud Functions, que pedem faturamento. Textos e contas em `src/lib/dominio.ts` (seção Avisos), envio em `api/_avisos.ts`.

| Aviso | Quando | Para quem | Chave no Perfil |
| --- | --- | --- | --- |
| "Paulo acordou às 06:42 e tirou 30 do Yeti" | logo depois do check-in (o Yeti só aparece na festa e enquanto está de pé; em 01/01 antes do meio-dia vira "ganhou o Primeiro Sol de 2027") | os outros | Quem acordou |
| "Sua meta é 06:00. Já acordou?" | na hora da meta, sem check-in no dia; nunca em sábado ou domingo blindados | só a pessoa | Lembrete da meta |
| "O Yeti caiu!" | no golpe que derruba | todos | Festa e Mercador |
| "Primeiro Sol de 2027" | 01/01, a partir das 07:00 | quem ainda não acordou | Festa e Mercador |
| "Badô comprou Noite de Magicka" | logo depois da compra | os outros | Festa e Mercador |
| "Recado de Badô" | quando o dono manda, em Perfil, "Mandar recado" | todos, o dono incluído | Recados |

- A chave "Neste aparelho" é por aparelho; os quatro tipos valem para a conta (campo `avisos` do perfil, ausente = ligado). Sair da conta desliga os avisos do aparelho.
- Cada aviso sai uma vez só (`acordei_avisos`). Desfazer o "Acordei!" não recolhe o aviso já enviado, e registrar de novo não manda outro.
- O app pede o aviso depois de gravar; o servidor confere o token de quem chama e que o check-in ou a compra existe. Se a chamada falhar, o registro vale e o aviso se perde.
- O convite para ligar aparece uma vez, depois de um "Acordei!". No iPhone só existe com o app na Tela de Início (iOS 16.4 ou mais novo), e a tela diz isso.
- **Agendador:** GitHub Actions (`.github/workflows/lembretes.yml`), porque o cron do plano grátis da Vercel roda uma vez por dia. O GitHub atrasa; o lembrete ainda sai até 90 minutos depois da meta, e cada check-in de alguém também confere os lembretes.

## Pendente: mudar o Wakestone para um projeto Firebase próprio

Hoje o Wakestone divide o `lastset-gym-app` e carrega o bloco de regras dentro do `firestore.rules` do LastSet (ver `docs/firebase.md`), o que obriga a copiar cada mudança de regra para lá. O projeto próprio `acordei-app` já existe, com os passos de migração em `docs/firebase.md`. O dono quer rever isso mais adiante; ideia ainda não decidida, nada a fazer agora.

## Meta: tirar e digitar

- Tirar a meta grava um documento com `min: 0` (`SEM_META`), que vale a partir de amanhã como qualquer mudança; sem meta não há bônus (`metaDoDia` devolve null). As regras aceitam `0` ou de 03:00 a 23:59.
- A hora da meta se escolhe por +/− (15 min), digitando (`parseHora`: `0630`, `6:30`, `6h30`, `6`) ou arrastando o ponteiro de um relógio de madeira (`RelogioMeta`: hora primeiro, depois minutos de 5 em 5).

## Menos texto na tela

Regras ficam atrás de um ⓘ (`Info`, folha que sobe de baixo) em vez de parágrafos fixos: Ranking ("Como conta"), meta e escudo no Perfil, "Como ganhar ouro" recolhido na folha do ouro. O Histórico mostra só os dias com registro e junta os vazios seguidos numa linha ("5 dias sem registro"). Por quê: cada texto fixo compete com o que importa; ver `~/.claude/aprendizados/principios-ui.md`.
