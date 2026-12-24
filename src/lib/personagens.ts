export type Pose = "idle" | "dormindo" | "acordado";
export interface Personagem {
  id: string;
  nome: string;
  frase: string;
}
// Os ids são os mesmos de public/personagens/<id>-<pose>.svg e da lista em firestore.rules. Os nomes são arquétipos de fantasia (raça e ofício), sem personagens de jogo nenhum.
export const PERSONAGENS: Personagem[] = [
  { id: "louva", nome: "Louva-a-Deus Monge", frase: "Medita de olhos abertos e já está de pé antes do sol." },
  { id: "sapo", nome: "Sapo Bardo", frase: "Canta a alvorada tão bem que o galo pede aula." },
  { id: "lagarto", nome: "Lagarto Xamã", frase: "Invoca o sol da manhã e ainda reclama que ele veio tarde." },
  { id: "tartaruga", nome: "Tartaruga Anciã", frase: "Viu mil auroras e jura que nunca perdeu a hora." },
  { id: "gnomo", nome: "Gnomo Engenhoqueiro", frase: "Inventou três despertadores, mas acorda antes de todos." },
  { id: "orc", nome: "Orc Guerreiro", frase: "Vence batalhas ao amanhecer; o maior inimigo é o travesseiro." },
  { id: "anao", nome: "Anão Ferreiro", frase: "Forja a manhã na bigorna e ri das camas macias." },
  { id: "goblin", nome: "Goblin Mercador", frase: "Vende minutos de sono extra, mas nunca usa os próprios." },
  { id: "escudeiro", nome: "Humano Escudeiro", frase: "Levanta o escudo contra a soneca." },
  { id: "feiticeira", nome: "Humana Feiticeira", frase: "Conjura o café antes de abrir os olhos." },
  { id: "cavaleiro", nome: "Humano Cavaleiro", frase: "Dorme de armadura para ganhar tempo." },
  { id: "arqueira", nome: "Elfa Arqueira", frase: "Acerta o despertador a cem passos." },
  { id: "domador", nome: "Pequenino Domador", frase: "A raposa acorda primeiro e avisa." },
  { id: "esqueleto", nome: "Esqueleto Sentinela", frase: "Não prega o olho há trezentos anos." }
];
export const personagem = (id: string): Personagem => PERSONAGENS.find(p => p.id === id) ?? PERSONAGENS[0];
export const spriteUrl = (id: string, pose: Pose, gorro = false): string => `/personagens/${personagem(id).id}-${pose}${gorro ? "-gorro" : ""}.svg`;
