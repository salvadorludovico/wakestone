# Festival de Inverno (24/12 a 01/01): proposta para escolher

Mockup: `festival-inverno.html` (captura em `festival-inverno.png`). Gerado por `node docs/mockups/festival-inverno.mjs`. Pesquisa: `../pesquisa/eventos-rpg.md`. Nada do app foi alterado.

## Regras propostas

- **Descanso na taverna:** os dias da festa não entram no ranking, que fica parado na foto de 23/12 (sem isso, o ranking de 7 dias ficaria vazio no fim da festa) e volta em 02/01. A sequência de metas não quebra; meta cumprida ainda soma e dá bônus.
- **Yeti Dorminhoco:** dano de 30 até 07:00, 25 até 09:00, 20 até 12:00, 15 depois. Vida de 120 por pessoa ativa (quem registrou entre 10 e 23/12), ou seja, cerca de 6 manhãs de cada um, em 9. Derrotado: +15 de ouro e o troféu para quem atacou.
- **Presente:** um por dia de check-in, de 1 a 5 de ouro. O valor sai de uma conta sobre pessoa e dia, então não precisa guardar nada.
- **Primeiro Sol de 2027:** medalha para quem registrar em 01/01 antes do meio-dia.
- **Gorro de Inverno:** 20 de ouro, à venda só na festa, fica para sempre, liga e desliga no Perfil.

## O que custa para construir (julgamento, não medido)

- Dano, presente, medalha, troféu e descanso são refeitos dos check-ins: sem coleção nova, e valem retroativamente desde 24/12 mesmo se publicados depois.
- O gorro precisa de item novo em `CATALOGO` e em `firestore.rules`, com PR no LastSet. O liga e desliga precisa de um campo no perfil; sem ele, o gorro fica sempre ligado.
- Ordem sugerida: 1) descanso, chefe e presente (até 24/12); 2) gorro; 3) medalha (até 31/12). Personagens novos são independentes (sprites, nomes e a lista de ids nas regras).

## Escolhas para o dono

1. Ranking na festa: parado em 23/12 (proposto) ou continua contando.
2. Nomes: "Festival de Inverno" e "Yeti Dorminhoco", ou outros.
3. Números: dano, vida, +15 do chefe, presente de 1 a 5, gorro a 20.
4. Gorro já na festa (exige mudar regras) ou deixar de fora.
5. Quais personagens entram: Humano Escudeiro, Humana Feiticeira, Humano Cavaleiro, Elfa Arqueira, Pequenino Domador, Esqueleto Sentinela.
6. Depois da festa: duelo da semana, temporada do mês, raide de fim de semana ou fragmentos (detalhes na pesquisa).
