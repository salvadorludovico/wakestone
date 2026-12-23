// Monta docs/mockups/festival-inverno.html (autocontido). Só para o mockup: não muda o app.
// Reusa o gerador de sprites (lê as funções e os personagens de scripts/gerar-sprites.mjs), os ícones de src/components/ui.tsx e o CSS de src/styles.css.
// Uso: node docs/mockups/festival-inverno.mjs [pasta node_modules com @fontsource/press-start-2p]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ler = p => fs.readFileSync(path.join(raiz, p), "utf8");
const trecho = (s, de, ate) => s.slice(s.indexOf(de), s.indexOf(ate));

const gerador = trecho(ler("scripts/gerar-sprites.mjs"), "const N = 32;", "fs.mkdirSync");
const { mk, painter, outline, svg, extras, CHARS } = new Function(gerador + "; return { mk, painter, outline, svg, extras, CHARS };")();

const ui = ler("src/components/ui.tsx");
const GRADES = new Function(trecho(ui, "const GRADES", "} as const;") + "}; return GRADES;")();
const MOEDA = new Function(trecho(ui, "const MOEDA", "/** Moeda de ouro") + "; return MOEDA;")();
const CHAMA = new Function(trecho(ui, "const CHAMA", "/** Chama da") + "; return CHAMA;")();

// ---------- Personagens novos (originais: arquétipos, sem personagem de jogo nenhum) ----------
const PELE = "#e8b48a", PELE_S = "#c98d66", ACO = "#aab4c8", ACO_E = "#6f7a94", ACO_C = "#e4e9f5", OURO = "#e8b83a", COURO = "#6b4426", OLHO = "#1b1b26";
const olhos = (p, pose, y, xs, iris = OLHO) => xs.forEach(cx => {
  if (pose === "dormindo") return p.rect(cx - 1, y + 1, 3, 1, OLHO);
  p.rect(cx - 1, y, 2, 3, iris); p.px(cx - 1, y, "#fff");
});
const boca = (p, pose, y) => { if (pose === "acordado") { p.rect(14, y, 4, 2, "#4a1a10"); p.px(15, y + 1, "#e8788a"); } else p.rect(14, y, 4, 1, "#7a3a2a"); };

const NOVOS = {
  escudeiro(p, pose) {
    const TU = "#2f7f8f", TUE = "#215c69", CAB = "#5a3320";
    p.ell(16, 33.5, 10.5, 11.5, TU, (x, y) => y >= 22);
    p.rect(11, 28, 10, 2, COURO); p.rect(15, 28, 2, 2, OURO);
    // espada às costas, à direita
    p.rect(26, 5, 2, 17, ACO_C); p.rect(27, 6, 1, 16, ACO); p.rect(24, 22, 6, 2, OURO); p.rect(26, 24, 2, 4, COURO);
    p.ell(16, 13.5, 8, 8, PELE);
    p.ell(16, 9, 9, 5, CAB, (x, y) => y <= 10); p.rect(8, 9, 2, 7, CAB); p.rect(22, 9, 2, 7, CAB); p.rect(11, 10, 4, 2, CAB); p.rect(12, 4, 3, 2, CAB);
    olhos(p, pose, 13, [13, 20]); boca(p, pose, 18);
    p.rect(13, 22, 6, 2, "#f0e1c0");
    // escudo redondo com um sol
    p.ell(7.5, 25.5, 6, 6, ACO); p.ell(7.5, 25.5, 4.4, 4.4, "#8a2f3d"); p.rect(6, 24, 3, 3, OURO); p.px(7, 22, OURO); p.px(7, 28, OURO); p.px(4, 25, OURO); p.px(10, 25, OURO);
    p.rect(21, 25, 2, 7, TUE);
  },
  feiticeira(p, pose) {
    const MANTO = "#7a3560", MANTO_E = "#57264a", CAB = "#e9e4ef";
    p.ell(16, 34, 11.5, 12.5, MANTO, (x, y) => y >= 22);
    p.rect(15, 23, 2, 9, OURO); p.rect(8, 27, 2, 5, MANTO_E); p.rect(22, 27, 2, 5, MANTO_E);
    p.rect(7, 12, 4, 12, CAB); p.rect(21, 12, 4, 12, CAB);
    p.ell(16, 15.5, 6.8, 6.8, PELE);
    p.rect(10, 11, 12, 2, CAB);
    olhos(p, pose, 14, [13, 20], "#5a3fa0"); boca(p, pose, 20);
    // chapéu pontudo com lua
    for (let y = 0; y < 9; y++) { const hw = 1 + Math.floor(y * 0.75); p.rect(17 - hw - (y < 3 ? -2 : 0), y, hw * 2, 1, MANTO); }
    p.rect(5, 9, 22, 2, MANTO_E); p.rect(10, 8, 12, 1, OURO);
    p.rect(15, 4, 2, 3, "#fff1a8"); p.px(17, 4, "#fff1a8"); p.px(17, 6, "#fff1a8");
    // cajado
    p.rect(27, 12, 1, 20, COURO); p.ell(27.5, 10, 2.6, 2.6, "#7ec0ff"); p.px(26, 9, "#fff");
  },
  cavaleiro(p, pose) {
    p.ell(16, 34, 12.5, 12.5, ACO, (x, y) => y >= 22);
    p.ell(6, 25, 4, 3.5, ACO_C); p.ell(26, 25, 4, 3.5, ACO_C);
    p.rect(12, 23, 8, 9, "#8a2f3d"); p.rect(15, 24, 2, 6, OURO); p.rect(13, 26, 6, 2, OURO);
    p.ell(16, 13.5, 9, 9.5, ACO);
    p.rect(8, 16, 16, 6, ACO); p.rect(10, 22, 12, 1, ACO_E);
    p.rect(15, 4, 2, 7, ACO_C);
    p.ell(19, 3, 6, 3, "#c4453a"); p.rect(23, 3, 4, 5, "#c4453a"); p.px(27, 8, "#c4453a");
    p.rect(9, 11, 14, 5, ACO_E); p.rect(10, 12, 12, 3, "#14141c");
    if (pose === "dormindo") { p.rect(11, 14, 3, 1, ACO); p.rect(18, 14, 3, 1, ACO); }
    else [12, 19].forEach(x => { p.rect(x, 13, 2, pose === "acordado" ? 2 : 1, "#ffd95a"); });
    [13, 15, 17, 19].forEach(x => p.rect(x - 1, 18, 1, 3, ACO_E));
  },
  arqueira(p, pose) {
    const CAPA = "#4b7a3a", CAPA_E = "#355829", CAB = "#d9a441";
    p.ell(16, 34, 10.5, 12, CAPA, (x, y) => y >= 22);
    // arco e aljava
    p.rect(3, 8, 2, 3, COURO); p.rect(2, 11, 2, 16, COURO); p.rect(3, 27, 2, 3, COURO); p.rect(5, 8, 1, 22, "#f0e1c0");
    [23, 25, 27].forEach((x, i) => { p.rect(x, 17 + i, 1, 8, COURO); p.rect(x - 1, 15 + i, 3, 2, "#c4453a"); });
    p.ell(16, 13, 9.5, 10, CAPA_E);
    p.ell(16, 14.5, 7, 7.5, PELE);
    p.rect(9, 8, 14, 3, CAB); p.rect(9, 11, 3, 11, CAB); p.rect(20, 11, 3, 4, CAB);
    // orelhas pontudas
    p.rect(5, 13, 5, 1, PELE); p.rect(6, 14, 4, 2, PELE); p.px(4, 12, PELE); p.rect(22, 13, 5, 1, PELE); p.rect(22, 14, 4, 2, PELE); p.px(27, 12, PELE);
    olhos(p, pose, 14, [14, 20], "#2f9f55"); boca(p, pose, 19);
    p.ell(16, 7, 8, 4, CAPA, (x, y) => y <= 8);
    p.rect(12, 23, 8, 1, COURO); p.rect(15, 24, 2, 2, OURO);
    p.rect(9, 24, 2, 2, COURO); p.rect(11, 26, 2, 2, COURO); p.rect(13, 28, 2, 2, COURO);
  },
  domador(p, pose) {
    const COL = "#c9663a", CAB = "#a8561f", PET = "#ee8a3a", BR = "#fbf3e4";
    p.ell(13, 34, 8.5, 11, "#3f5a8a", (x, y) => y >= 23);
    p.rect(9, 23, 9, 2, COL); p.rect(15, 25, 2, 4, COL);
    p.ell(13, 16, 7.5, 7.5, PELE);
    p.ell(13, 12, 8.5, 4.5, CAB, (x, y) => y <= 13); [[6, 8], [9, 6], [13, 7], [17, 8], [5, 12], [19, 12]].forEach(([x, y]) => p.rect(x, y, 3, 3, CAB));
    olhos(p, pose, 15, [10, 17]); p.rect(12, 20, 3, 1, "#7a3a2a"); if (pose === "acordado") p.rect(12, 21, 3, 1, "#e8788a");
    p.px(8, 19, "#e8788a"); p.px(18, 19, "#e8788a");
    // filhote de raposa
    p.ell(25, 28, 5, 4.5, PET); p.ell(29, 27, 2.5, 4, PET); p.rect(29, 23, 2, 2, BR);
    p.ell(24, 21.5, 4.6, 4, PET); [[20, 16], [26, 16]].forEach(([x, y]) => { p.rect(x, y + 1, 3, 2, PET); p.px(x + 1, y, PET); p.px(x + 1, y + 2, "#4a2a20"); });
    p.rect(22, 23, 5, 2, BR); p.px(24, 23, OLHO);
    if (pose === "dormindo") { p.rect(21, 21, 2, 1, OLHO); p.rect(26, 21, 2, 1, OLHO); } else { p.px(22, 21, OLHO); p.px(26, 21, OLHO); }
    p.ell(25, 28.5, 2, 3, BR);
  },
  esqueleto(p, pose) {
    const OSSO = "#ece4cd", OSSO_S = "#b9ae90", PANO = "#4a3a6a", BURACO = "#14101c";
    p.ell(16, 34, 10, 11.5, PANO, (x, y) => y >= 23);
    p.rect(15, 22, 2, 9, OSSO); [24, 27, 30].forEach(y => p.rect(12, y, 8, 1, OSSO));
    p.rect(27, 6, 1, 26, COURO); p.rect(26, 2, 3, 4, ACO_C); p.px(27, 1, ACO_C);
    p.ell(16, 12.5, 9, 8.5, OSSO);
    p.rect(11, 18, 10, 4, OSSO); [13, 15, 17, 19].forEach(x => p.rect(x - 1, 20, 1, 2, OSSO_S));
    // elmo velho
    p.ell(16, 7, 10, 5, ACO_E, (x, y) => y <= 7); p.rect(6, 7, 20, 2, ACO); p.rect(15, 0, 2, 3, ACO);
    [12, 20].forEach(cx => { p.ell(cx, 13, 2.8, 2.8, BURACO); if (pose !== "dormindo") p.rect(cx - 1, 12, 2, 2, pose === "acordado" ? "#ffd95a" : "#8fe07a"); });
    p.rect(15, 16, 2, 2, BURACO);
    if (pose === "acordado") p.rect(12, 20, 8, 2, BURACO);
    p.rect(9, 23, 4, 2, PANO); p.rect(19, 23, 4, 2, PANO);
  }
};

// ---------- Chefe, gorro, presente, medalha, troféu ----------
const ARTE = {
  yeti(p, pose) {
    const PELO = "#dfeaf7", SOMBRA = "#a9bddb", CARA = "#6f88b8", CHIFRE = "#7a5a3a", vencido = pose === "vencido";
    p.ell(16, 27, 14, 11, PELO); p.ell(4, 24, 4, 7, PELO); p.ell(28, 24, 4, 7, PELO);
    p.ell(16, 13, 10.5, 9.5, PELO);
    [[5, 3], [6, 5], [7, 7]].forEach(([x, y]) => { p.rect(x, y, 3, 3, CHIFRE); p.rect(32 - x - 3, y, 3, 3, CHIFRE); });
    p.ell(16, 15, 7, 6, CARA);
    [13, 19].forEach(cx => {
      if (vencido) p.glyph(cx - 2, 11, ["x.x", ".x.", "x.x"], "#14141c");
      else { p.rect(cx - 1, 13, 3, 1, "#14141c"); p.rect(cx - 1, 12, 3, 1, "#3d5080"); } // pálpebra pesada: chefe sonolento
    });
    p.rect(12, 17, 8, 3, "#2a1a30"); [12, 19].forEach(x => p.rect(x, 17, 1, 2, "#fff"));
    p.rect(9, 30, 4, 2, SOMBRA); p.rect(19, 30, 4, 2, SOMBRA); [[9, 24], [21, 23], [15, 27]].forEach(([x, y]) => p.rect(x, y, 3, 1, SOMBRA));
  },
  presente(p, pose) {
    const C = "#b5342c", CE = "#8a241f", F = "#ffc94d";
    p.rect(6, 15, 20, 15, C); p.rect(14, 15, 4, 15, F); p.rect(6, 28, 20, 2, CE);
    const t = pose === "aberto" ? 5 : 11;
    p.rect(4, t, 24, 4, C); p.rect(14, t, 4, 4, F);
    p.ell(12, t - 1.5, 3.5, 2.5, F); p.ell(20, t - 1.5, 3.5, 2.5, F);
    if (pose === "aberto") { p.rect(7, 12, 18, 3, "#3a1208"); [[9, 11], [15, 10], [21, 12]].forEach(([x, y]) => { p.rect(x, y, 3, 3, "#ffe699"); p.px(x + 1, y + 1, "#d99a1f"); }); }
  },
  medalha(p) {
    p.rect(9, 0, 5, 12, "#2f6fb0"); p.rect(18, 0, 5, 12, "#b5342c"); p.ell(16, 20, 10.5, 10.5, "#d99a1f"); p.ell(16, 20, 8.5, 8.5, "#ffc94d");
    p.ell(16, 22, 5, 5, "#fff1a8", (x, y) => y <= 22); p.rect(10, 23, 12, 1, "#8a5a10"); p.rect(15, 13, 2, 3, "#fff1a8"); [[10, 17], [21, 17]].forEach(([x, y]) => p.rect(x, y, 2, 2, "#fff1a8"));
  },
  trofeu(p) {
    p.rect(8, 4, 16, 9, "#cfe6ff"); p.ell(16, 13, 8, 6, "#cfe6ff", (x, y) => y >= 13); p.rect(10, 5, 3, 8, "#fff");
    p.rect(3, 6, 5, 2, "#7ec0ff"); p.rect(3, 8, 2, 5, "#7ec0ff"); p.rect(3, 12, 6, 2, "#7ec0ff"); p.rect(24, 6, 5, 2, "#7ec0ff"); p.rect(27, 8, 2, 5, "#7ec0ff"); p.rect(23, 12, 6, 2, "#7ec0ff");
    p.rect(14, 19, 4, 6, "#7ec0ff"); p.rect(9, 25, 14, 4, "#6b4426");
  }
};
/** Gorro por cima do personagem; `b` é a linha da aba, que muda conforme a cabeça. */
function gorro(p, b) {
  p.ell(16, b, 8, 6.5, "#b5342c", (x, y) => y < b);
  p.rect(7, b - 1, 18, 3, "#f0e1c0"); p.rect(7, b + 1, 18, 1, "#cdbb98");
  p.ell(22, b - 5.5, 2.6, 2.6, "#fff");
}
const ABA = { louva: 7, sapo: 7, lagarto: 7, tartaruga: 8, gnomo: 7, orc: 8, anao: 8, goblin: 8, escudeiro: 8, feiticeira: 10, cavaleiro: 7, arqueira: 8, domador: 10, esqueleto: 7 };

const TODOS = { ...CHARS, ...NOVOS };
function desenha(draw, pose, extra) {
  const g = mk(); const p = painter(g);
  draw(p, pose);
  if (extra) extra(p);
  const flat = outline(g); extras(painter(flat), pose);
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg(flat).trim());
}
const img = (id, pose = "idle", size = 56, comGorro = false) => `<img class="sprite" alt="" width="${size}" height="${size}" src="${desenha(TODOS[id], pose, comGorro ? p => gorro(p, ABA[id]) : null)}">`;
const arte = (id, pose, size) => `<img class="sprite" alt="" width="${size}" height="${size}" src="${desenha(ARTE[id], pose)}">`;

// ---------- Peças de tela ----------
const grade = (linhas, cores, w, h) => `<svg class="icone" width="${w}" height="${h}" viewBox="0 0 ${linhas[0].length} ${linhas.length}" shape-rendering="crispEdges">${linhas.map((l, y) => [...l].map((c, x) => (cores[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${cores[c]}"/>` : "")).join("")).join("")}</svg>`;
const icone = (nome, size = 20) => grade([...GRADES[nome]], { x: "currentColor" }, size, size);
const moeda = (s = 16) => grade(MOEDA, { o: "#3a2408", g: "#ffc94d", l: "#ffe699", d: "#d99a1f", s: "#8a5a10" }, s, s);
const chama = grade(CHAMA, { o: "#ff8a3d", y: "#ffe08a" }, 14, 16);
const info = folha => `<button class="info" data-folha="${folha}" aria-label="Como funciona">${icone("info", 18)}</button>`;
const topo = (titulo, sub, ouro = 42) => `<header class="topo"><div><h1 class="px">${titulo}</h1>${sub ? `<span class="data">${sub}</span>` : ""}</div><span class="fichas-ouro"><span class="ficha-ouro">${moeda()}${ouro}</span><span class="ficha-ouro chama">${chama}6</span></span></header>`;
const abas = on => `<nav class="abas">${[["Hoje", "sol"], ["Ranking", "trofeu"], ["Histórico", "calendario"], ["Mercador", "bolsa"], ["Perfil", "pessoa"]].map(([n, i]) => `<button class="${n === on ? "on" : ""}">${icone(i)}${n}</button>`).join("")}</nav>`;
const faixa = dias => `<div class="faixa"><span class="px pequeno">❄ Festival de Inverno</span><span class="resta">${dias}</span>${info("f-festa")}</div>`;
const chefe = (hp, max, dano) => `<div class="cartao chefe">${arte("yeti", hp ? "idle" : "vencido", 80)}<div class="chefe-corpo"><div class="bloco-topo"><b>Yeti Dorminhoco</b>${info("f-chefe")}</div>
  <div class="vida"><i style="width:${(hp / max) * 100}%"></i>${dano ? `<u style="left:${(hp / max) * 100}%;width:${(dano / max) * 100}%"></u>` : ""}</div><span class="sub">${hp ? `${hp} de ${max}` : "Derrotado!"}</span></div>${dano ? `<span class="dano px">−${dano}</span>` : ""}</div>`;
const linha = (pos, id, nick, hora, extra = "", sprite = null) => `<div class="cartao linha">${pos ? `<span class="pos">${pos}</span>` : ""}${sprite ?? img(id, hora ? "acordado" : "dormindo", 44)}<span class="nome">${nick}<small>${extra}</small></span><span class="hora peq">${hora ?? "zzz"}</span></div>`;
const tela = (rotulo, aba, corpo, folha = "") => `<section><h3>${rotulo}</h3><div class="fone"><div class="tela">${corpo}</div>${folha}${abas(aba)}</div></section>`;

const telas = [
  tela("1 · Hoje, antes do check-in", "Hoje", `${topo("Wakestone", "domingo, 27/12")}${faixa("faltam 5 dias")}${chefe(300, 480, 0)}
    <div class="cartao heroi">${img("anao", "dormindo", 112, true)}<button class="botao grande">Acordei!</button></div>`),
  tela("2 · Depois do check-in: dano e presente", "Hoje", `${topo("Wakestone", "domingo, 27/12", 45)}${faixa("faltam 5 dias")}${chefe(270, 480, 30)}
    <div class="cartao heroi">${img("anao", "acordado", 96, true)}<span class="hora">06:42</span></div>
    <button class="cartao destaque presente" data-folha="f-presente">${arte("presente", "idle", 64)}<b>Presente do dia</b><span class="mais">Abrir</span></button>
    <div class="lista">${linha(null, "sapo", "Bia", "07:58", "−25 no Yeti")}${linha(null, "orc", "JP", null)}</div>`),
  tela("3 · Presente aberto", "Hoje", `${topo("Wakestone", "domingo, 27/12", 49)}${faixa("faltam 5 dias")}${chefe(270, 480, 0)}`,
    `<div class="folha-fundo aberta"><div class="folha centro-folha"><div class="folha-grip"></div>${arte("presente", "aberto", 128)}<span class="hora">+4</span><span class="sub">de ouro</span><button class="botao">Guardar</button></div></div>`),
  tela("4 · Chefe derrotado", "Hoje", `${topo("Wakestone", "quinta, 31/12", 61)}${faixa("falta 1 dia")}${chefe(0, 480, 0)}
    <div class="cartao destaque heroi">${arte("trofeu", "idle", 96)}<b class="px pequeno">Troféu de Gelo</b><span class="ficha-ouro grande">${moeda(20)}+15</span><div class="turma">${["anao", "sapo", "orc", "gnomo"].map(i => img(i, "acordado", 56, i === "anao")).join("")}</div></div>`),
  tela("5 · Mercador: item da festa", "Mercador", `${topo("Mercador", "", 45)}
    <div class="barraca"><div class="toldo"></div><div class="balcao">${img("goblin", "acordado", 112, true)}</div></div>
    <div class="cartao destaque item"><div class="item-topo">${img("anao", "acordado", 80, true)}<div><b>Gorro de Inverno</b><p class="sub">só até 01/01</p></div></div><div class="item-base"><span class="ficha-ouro">${moeda()}20</span><button class="botao pequeno">Comprar</button></div></div>
    <div class="cartao item"><div class="item-topo"><span class="item-selo">${icone("chapeu", 30)}</span><div><b>Noite de Magicka</b></div></div><div class="item-base"><span class="ficha-ouro">${moeda()}25</span><button class="botao pequeno">Comprar</button></div></div>`),
  tela("6 · Ranking em descanso", "Ranking", `<header class="topo"><div class="titulo-info"><h1 class="px">Ranking</h1>${info("f-festa")}</div></header>
    <div class="cartao descanso">${icone("escudo", 22)}<div><b>Descanso na taverna</b><span class="sub">parado em 23/12, volta em 02/01</span></div></div>
    <div class="abas2"><button class="on">7 dias</button><button>30 dias</button></div>
    <div class="lista">${linha(1, "sapo", "Bia", "06:51", "6 dias · 3 vitórias")}${linha(2, "anao", "Salva", "07:10", "5 dias · 2 vitórias", img("anao", "idle", 44, true))}${linha(3, "gnomo", "Léo", "08:02", "4 dias · 0 vitórias")}${linha(4, "orc", "JP", "09:15", "3 dias · 0 vitórias")}</div>`),
  tela("7 · Primeiro Sol de 2027", "Hoje", `${topo("Wakestone", "sexta, 01/01", 68)}${faixa("último dia")}
    <div class="cartao destaque heroi">${arte("medalha", "idle", 112)}<b class="px pequeno">Primeiro Sol de 2027</b><span class="hora">09:24</span></div>
    <div class="lista">${linha(null, "anao", "Salva", "09:24", "com a medalha", img("anao", "acordado", 44, true))}${linha(null, "sapo", "Bia", "11:40", "com a medalha")}</div>`),
  tela("8 · Perfil: o que fica da festa", "Perfil", `${topo("Perfil", "", 68)}
    <div class="cartao heroi">${img("anao", "idle", 112, true)}<b>Salva</b></div>
    <h2 class="titulo-secao">Conquistas</h2><div class="conquistas"><div class="cartao">${arte("medalha", "idle", 56)}<small>Primeiro Sol 2027</small></div><div class="cartao">${arte("trofeu", "idle", 56)}<small>Yeti 2026</small></div></div>
    <div class="cartao chave on">Usar o gorro<i></i></div>`),
  tela("9 · Regras atrás do ⓘ", "Hoje", `${topo("Wakestone", "domingo, 27/12")}${faixa("faltam 5 dias")}${chefe(300, 480, 0)}`,
    `<div class="folha-fundo aberta"><div class="folha"><div class="folha-grip"></div><b class="px pequeno">Dano no Yeti</b><div class="ouro-lista">${[["até 07:00", 30], ["até 09:00", 25], ["até 12:00", 20], ["depois", 15]].map(([h, d]) => `<div class="ouro-lin"><span>${h}</span><span class="mais">−${d}</span></div>`).join("")}<div class="ouro-lin total"><span>Se cair até 01/01</span><span class="mais">+15 ouro</span></div></div></div></div>`)
];

const PROPOSTOS = [
  ["escudeiro", "Humano Escudeiro", "Levanta o escudo contra a soneca."],
  ["feiticeira", "Humana Feiticeira", "Conjura o café antes de abrir os olhos."],
  ["cavaleiro", "Humano Cavaleiro", "Dorme de armadura para ganhar tempo."],
  ["arqueira", "Elfa Arqueira", "Acerta o despertador a cem passos."],
  ["domador", "Pequenino Domador", "A raposa acorda primeiro e avisa."],
  ["esqueleto", "Esqueleto Sentinela", "Não prega o olho há trezentos anos."]
];
const personagens = `<section class="larga"><h3>10 · Personagens novos (parado, dormindo, acordado, com gorro)</h3><div class="novos">${PROPOSTOS.map(([id, nome, frase]) => `<div class="opcao"><b>${nome}</b><div class="poses">${img(id, "idle", 96)}${img(id, "dormindo", 64)}${img(id, "acordado", 64)}${img(id, "idle", 64, true)}</div><small>${frase}</small></div>`).join("")}</div>
  <h3>Os de hoje, com o gorro</h3><div class="poses">${Object.keys(CHARS).map(id => img(id, "idle", 72, true)).join("")}</div></section>`;

const folhas = `
<div class="folha-fundo" id="f-festa"><div class="folha"><div class="folha-grip"></div><b class="px pequeno">24/12 a 01/01</b><ul class="regras-ouro"><li>O ranking descansa: esses dias não contam.</li><li>A sequência de metas não quebra.</li><li>Check-in continua valendo ouro e dano no Yeti.</li><li>Um presente por dia, de 1 a 5 de ouro.</li></ul></div></div>
<div class="folha-fundo" id="f-chefe"><div class="folha"><div class="folha-grip"></div><b class="px pequeno">Dano no Yeti</b><ul class="regras-ouro"><li>Até 07:00: 30. Até 09:00: 25. Até 12:00: 20. Depois: 15.</li><li>Vida: 120 por pessoa ativa.</li><li>Derrotado até 01/01: +15 de ouro e o troféu para quem atacou.</li></ul></div></div>
<div class="folha-fundo" id="f-presente"><div class="folha centro-folha"><div class="folha-grip"></div>${arte("presente", "aberto", 128)}<span class="hora">+4</span><span class="sub">de ouro</span></div></div>`;

const fontes = path.resolve(process.argv[2] ?? path.join(raiz, "node_modules"), "@fontsource/press-start-2p/files");
const face = ["latin", "latin-ext"].map(s => `@font-face{font-family:"Press Start 2P";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(fontes, `press-start-2p-${s}-400-normal.woff2`)).toString("base64")}) format("woff2");unicode-range:${s === "latin" ? "U+0000-00FF,U+2212" : "U+0100-024F"}}`).join("");

const extra = `
body{padding:16px;}
main{display:flex;flex-wrap:wrap;gap:24px;justify-content:center;align-items:flex-start;}
section{width:390px;max-width:100%;}
section.larga{width:100%;max-width:804px;}
section h3{font-size:14px;color:var(--tx2);margin:8px 0;}
.fone{position:relative;height:760px;overflow:hidden;border:3px solid var(--line);border-radius:22px;background:var(--bg);outline:2px solid #3a2f4f;}
.fone .tela{padding:18px 16px 84px;gap:12px;}
.fone .abas{position:absolute;} .fone .folha-fundo{position:absolute;}
.folha-fundo:not(.aberta){display:none;}
.centro-folha{align-items:center;} .centro-folha .botao{margin-top:4px;}
.faixa{display:flex;align-items:center;gap:8px;padding:8px 10px;border:3px solid var(--line);border-radius:6px;background:linear-gradient(#27456e,#1d2c4d);color:#e8f2ff;box-shadow:0 4px 0 var(--line);}
.faixa .px{font-size:10px;flex:1;} .faixa .resta{font-size:12px;} .faixa .info{color:#cfe6ff;}
.chefe{display:flex;gap:10px;align-items:center;position:relative;} .chefe-corpo{flex:1;display:flex;flex-direction:column;gap:6px;}
.vida{position:relative;height:18px;background:var(--bg);border:3px solid var(--line);border-radius:4px;}
.vida i{display:block;height:100%;background:linear-gradient(#ff7b6b,#c4453a);} .vida u{position:absolute;top:0;bottom:0;background:#fff1a8;}
.dano{position:absolute;right:40px;top:-12px;font-size:18px;color:#fff1a8;text-shadow:3px 3px 0 var(--line);}
.presente{display:flex;align-items:center;gap:12px;} .presente b{flex:1;}
.descanso{display:flex;gap:12px;align-items:center;color:var(--azul);} .descanso div{display:flex;flex-direction:column;color:var(--tx);}
.turma{display:flex;gap:4px;} .item-topo{align-items:center;}
.conquistas{display:grid;grid-template-columns:1fr 1fr;gap:10px;} .conquistas .cartao{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;}
.novos{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;}
.poses{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:6px;}
`;

const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wakestone · Festival de Inverno (mockup)</title><style>${face}${ler("src/styles.css")}${extra}</style></head><body><main>${telas.join("")}${personagens}</main>${folhas}
<script>
document.addEventListener("click", e => {
  const b = e.target.closest("[data-folha]");
  if (b) return document.getElementById(b.dataset.folha).classList.add("aberta");
  const f = e.target.closest("body > .folha-fundo");
  if (f && !e.target.closest(".folha")) f.classList.remove("aberta");
});
document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll("body > .folha-fundo").forEach(f => f.classList.remove("aberta")); });
</script></body></html>`;

fs.writeFileSync(path.join(raiz, "docs/mockups/festival-inverno.html"), html);
console.log("docs/mockups/festival-inverno.html", Math.round(html.length / 1024), "KB");
