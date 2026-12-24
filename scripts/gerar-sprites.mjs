// Gera os sprites pixel art (SVG, grade 32x32, fundo transparente) dos personagens, em public/personagens.
// Feitos à mão em código a partir das imagens de referência: o Gemini de imagem estava sem cota (plano gratuito).
// Uso: node scripts/gerar-sprites.mjs
import fs from "node:fs";

const N = 32;
const OUT = "#2a2140";
const mk = () => Array.from({ length: N }, () => Array(N).fill(null));
const inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

function painter(g) {
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (inb(x, y)) g[y][x] = c; };
  const rect = (x, y, w, h, c) => { x = Math.floor(x); y = Math.floor(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const ell = (cx, cy, rx, ry, c, clip) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1 && (!clip || clip(x, y))) px(x, y, c);
    }
  };
  const glyph = (x, y, rows, c) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === "x") px(x + i, y + j, c); }));
  return { px, rect, ell, glyph };
}

const Z = ["xxx", "..x", ".x.", "x..", "xxx"];
const Z2 = ["xx", ".x", "xx"];
const SPARK = [".x.", "xxx", ".x."];

function extras(p, pose) {
  if (pose === "dormindo") { p.glyph(26, 4, Z, "#e9e2ff"); p.glyph(29, 0, Z2, "#e9e2ff"); }
  if (pose === "acordado") { p.glyph(2, 5, SPARK, "#ffd95a"); p.glyph(28, 9, SPARK, "#ffd95a"); p.glyph(3, 17, [".x.", "xxx", ".x."], "#fff1a8"); }
}

const CHARS = {
  louva(p, pose) {
    const G = "#78c46a", GD = "#4f9a4d", SH = "#383848", SH2 = "#4a4a5c";
    p.ell(16, 33, 11.5, 11, SH, (x, y) => y >= 22 && y < N);
    p.rect(12, 24, 8, 2, SH2);
    p.rect(14, 19, 4, 4, GD);
    for (let y = 6; y <= 19; y++) { const hw = Math.round(8.5 - (y - 6) * 0.5); p.rect(16 - hw, y, hw * 2, 1, G); }
    p.rect(9, 8, 1, 3, GD); p.rect(22, 8, 1, 3, GD);
    for (let k = 0; k < 6; k++) { p.px(12 - k, 5 - k, G); p.px(19 + k, 5 - k, G); }
    p.rect(6, 0, 2, 1, G); p.rect(24, 0, 2, 1, G);
    const eye = (cx) => {
      if (pose === "dormindo") { p.rect(cx - 3, 10, 6, 1, "#1b1b26"); p.rect(cx - 2, 11, 4, 1, GD); return; }
      p.ell(cx, 10, 3.4, 2.8, "#14141c");
      p.px(cx - 1, 9, "#fff"); if (pose === "acordado") p.px(cx + 1, 11, "#9fd8ff");
    };
    eye(11.5); eye(20.5);
    if (pose === "acordado") { p.rect(15, 15, 2, 2, "#2a1020"); p.px(15, 16, "#e8788a"); } else p.rect(15, 15, 2, 1, "#2a3a2a");
    p.px(14, 14, GD); p.px(17, 14, GD);
  },
  sapo(p, pose) {
    const G = "#7bb86a", GD = "#4f8f4f", BELLY = "#bfe3a0", TUX = "#26263a";
    p.ell(16, 33.5, 12, 11.5, TUX, (x, y) => y >= 23 && y < N);
    p.glyph(13, 23, ["xxxxxx", ".xxxx.", ".xxxx.", "..xx..", "..xx..", "..xx.."].concat(["...x..", "...x.."]), "#f4f4f8");
    p.rect(13, 22, 3, 3, "#d65a6e"); p.rect(16, 22, 3, 3, "#d65a6e"); p.rect(15, 22, 2, 3, "#a8374c");
    p.rect(12, 22, 1, 3, "#d65a6e"); p.rect(19, 22, 1, 3, "#d65a6e");
    p.ell(16, 14.5, 10.5, 7.5, G);
    p.ell(16, 18, 6.5, 3, BELLY, (x, y) => y >= 17);
    p.ell(10.5, 7.5, 3.6, 3.4, G); p.ell(21.5, 7.5, 3.6, 3.4, G);
    const eye = (cx) => {
      if (pose === "dormindo") { p.rect(cx - 2, 8, 5, 1, "#1b1b26"); return; }
      p.ell(cx, 7.5, 2.4, 2.4, "#fff"); p.rect(cx - 1, 7, 2, 2, "#14141c"); p.px(cx - 1, 6, "#fff");
    };
    eye(10.5); eye(21.5);
    p.px(14, 13, GD); p.px(18, 13, GD);
    if (pose === "acordado") { p.rect(10, 16, 12, 3, "#3a1a26"); p.rect(14, 18, 4, 1, "#e8788a"); }
    else { p.rect(9, 17, 14, 1, "#2f4a35"); p.px(8, 16, "#2f4a35"); p.px(23, 16, "#2f4a35"); }
  },
  lagarto(p, pose) {
    const T = "#55aaa6", TD = "#3b807f", NAVY = "#2f3b63", SK = "#14141c";
    p.ell(16, 33.5, 11.5, 11.5, NAVY, (x, y) => y >= 22 && y < N);
    p.glyph(13, 22, ["xxxxxx", ".xxxx.", "..xx..", "..xx.."], "#f0f0f6");
    p.rect(15, 24, 2, 7, "#c9663a"); p.rect(15, 22, 2, 2, "#a64d29");
    p.rect(14, 19, 4, 4, TD);
    p.ell(16, 12.5, 8, 8, T);
    p.rect(10, 18, 12, 1, T);
    [[11, 4], [16, 3], [21, 4]].forEach(([x, y]) => { p.rect(x - 1, y, 3, 2, TD); p.px(x, y - 1, TD); });
    p.px(11, 6, TD); p.px(21, 6, TD);
    p.rect(8, 9, 7, 4, SK); p.rect(17, 9, 7, 4, SK); p.rect(15, 9, 2, 1, SK); p.rect(7, 9, 1, 1, SK); p.rect(24, 9, 1, 1, SK);
    if (pose === "dormindo") { p.rect(9, 11, 5, 1, "#3d3d52"); p.rect(18, 11, 5, 1, "#3d3d52"); }
    else { p.px(9, 10, "#7a8bb0"); p.px(10, 10, "#7a8bb0"); p.px(18, 10, "#7a8bb0"); p.px(19, 10, "#7a8bb0"); if (pose === "acordado") { p.px(11, 9, "#fff"); p.px(21, 9, "#fff"); } }
    p.px(14, 15, TD); p.px(17, 15, TD);
    if (pose === "acordado") { p.rect(12, 17, 8, 2, "#3a1a26"); p.px(13, 17, "#fff"); p.px(18, 17, "#fff"); }
    else { p.rect(12, 17, 8, 1, "#2a4a4a"); p.px(11, 16, "#2a4a4a"); p.px(20, 16, "#2a4a4a"); }
  },
  tartaruga(p, pose) {
    const O = "#9cab63", OD = "#738246", SHELL = "#4f7f4a", SHL = "#6fa066", CL = "#30303f", BR = "#6b4a2f";
    p.ell(16, 28, 14.5, 10, SHELL, (x, y) => y >= 19);
    [[5, 24], [10, 21], [22, 21], [27, 24]].forEach(([x, y]) => { p.rect(x, y, 3, 2, SHL); });
    p.ell(16, 33.5, 10.5, 11.5, CL, (x, y) => y >= 23 && y < N);
    p.rect(13, 22, 6, 3, OD);
    p.ell(16, 12.5, 7.5, 7.5, O);
    p.rect(9, 7, 14, 1, O); p.rect(9, 8, 1, 1, OD); p.rect(22, 8, 1, 1, OD);
    const eye = (cx) => {
      if (pose === "dormindo") { p.rect(cx - 1, 11, 3, 1, "#1b1b26"); return; }
      p.rect(cx - 1, 10, 3, 3, "#14141c"); p.px(cx - 1, 10, "#fff");
    };
    eye(12.5); eye(19.5);
    p.rect(11, 9, 4, 1, BR); p.rect(18, 9, 4, 1, BR);
    p.ell(16, 17, 6.5, 5, BR, (x, y) => y >= 15);
    p.rect(11, 15, 10, 1, BR); p.rect(12, 21, 8, 1, BR);
    p.rect(13, 14, 6, 1, OD);
    if (pose === "acordado") { p.rect(14, 17, 4, 2, "#2a1010"); p.px(15, 18, "#e8788a"); }
    else p.rect(14, 18, 4, 1, "#3a2615");
  },
  gnomo(p, pose) {
    const SK = "#eaa77c", SKD = "#cf8660", H = "#e8502a", HD = "#b83a1c", TU = "#8d9bb0", BELT = "#5a3d2b";
    p.ell(16, 34, 10.5, 11.5, TU, (x, y) => y >= 24 && y < N);
    p.rect(11, 25, 2, 7, BELT); p.rect(19, 25, 2, 7, BELT);
    p.ell(7.5, 15.5, 2.4, 3.4, SK); p.ell(24.5, 15.5, 2.4, 3.4, SK); p.px(7, 15, SKD); p.px(24, 15, SKD);
    p.rect(14, 21, 4, 3, SKD);
    p.ell(16, 14.5, 7.5, 7.5, SK);
    p.ell(16, 8, 8.5, 4.5, H, (x, y) => y <= 10);
    [[8, 3, 3, 5], [13, 0, 3, 5], [18, 1, 3, 5], [22, 3, 3, 5]].forEach(([x, y, w, h]) => p.rect(x, y, w, h, H));
    p.rect(10, 6, 2, 2, HD); p.rect(20, 5, 2, 2, HD); p.px(15, 3, HD);
    p.rect(8, 9, 16, 2, BELT); p.rect(13, 6, 6, 5, "#9aa3b0"); p.rect(14, 7, 4, 3, "#34d36a"); p.px(14, 7, "#d2ffe0"); p.px(15, 7, "#d2ffe0");
    p.rect(7, 11, 2, 7, H); p.rect(23, 11, 2, 7, H);
    p.rect(15, 15, 3, 3, SKD);
    const eye = (cx) => {
      if (pose === "dormindo") { p.rect(cx - 1, 14, 3, 1, "#3a2216"); return; }
      p.rect(cx - 1, 13, 3, 3, "#fff"); p.rect(cx, 14, 2, 2, "#2f9f55"); p.px(cx, 14, "#14141c");
    };
    eye(12); eye(20);
    p.ell(16, 20.5, 6, 4, H, (x, y) => y >= 18); p.rect(14, 24, 4, 3, H); p.rect(15, 27, 2, 1, HD);
    p.rect(12, 18, 8, 1, H);
    if (pose === "acordado") { p.rect(14, 19, 4, 2, "#4a1a10"); p.px(15, 20, "#e8788a"); } else p.rect(14, 19, 4, 1, "#4a1a10");
  },
  orc(p, pose) {
    const G = "#6fae4a", GD = "#4a7f33", HAIR = "#1b1620", TUSK = "#f4ecd0", CORD = "#4a3322";
    p.rect(5, 8, 22, 17, HAIR);
    p.ell(16, 35, 15.5, 12.5, G, (x, y) => y >= 22 && y < N);
    p.rect(10, 26, 12, 1, GD); p.rect(11, 27, 10, 1, GD);
    p.ell(6.5, 13, 2, 2.4, G); p.ell(25.5, 13, 2, 2.4, G); p.px(5, 11, GD); p.px(26, 11, GD);
    p.ell(16, 13.5, 9.5, 8.5, G);
    p.ell(16, 7, 9.5, 3.5, HAIR, (x, y) => y <= 8);
    p.rect(5, 9, 3, 12, HAIR); p.rect(24, 9, 3, 12, HAIR);
    const eye = (cx) => {
      if (pose === "dormindo") { p.rect(cx - 1, 12, 3, 1, "#14141c"); return; }
      p.rect(cx - 1, 11, 3, 2, "#f4e08a"); p.px(cx, 12, "#14141c");
    };
    eye(12); eye(20);
    p.rect(10, 10, 5, 1, GD); p.rect(17, 10, 5, 1, GD); if (pose !== "dormindo") { p.px(14, 11, GD); p.px(17, 11, GD); }
    p.rect(14, 13, 4, 3, GD);
    p.ell(16, 20.5, 5.5, 4.2, HAIR, (x, y) => y >= 18);
    p.rect(11, 18, 10, 1, HAIR);
    p.rect(15, 24, 2, 5, HAIR); p.rect(15, 26, 2, 1, "#c4453a"); p.rect(15, 28, 2, 1, "#c4453a");
    if (pose === "acordado") { p.rect(12, 18, 8, 2, "#2a0e10"); p.px(13, 18, "#fff"); p.px(18, 18, "#fff"); p.px(15, 19, "#e8788a"); } else p.rect(13, 18, 6, 1, "#2a0e10");
    p.rect(10, 15, 2, 4, TUSK); p.rect(20, 15, 2, 4, TUSK); p.px(10, 14, TUSK); p.px(21, 14, TUSK);
    p.rect(8, 23, 16, 1, CORD); p.rect(9, 24, 14, 1, CORD); p.rect(11, 25, 10, 1, CORD);
    p.rect(8, 23, 1, 2, "#c4453a"); p.rect(23, 23, 1, 2, "#c4453a");
    p.glyph(14, 26, ["xxx", ".x.", ".x."], TUSK);
    p.px(11, 26, TUSK); p.px(21, 26, TUSK);
  },
  anao(p, pose) {
    const SK = "#e0956b", NOSE = "#d9645a", BD = "#e8892b", BDD = "#b8601a", TU = "#3f5a8a", GOLD = "#e8b83a";
    p.ell(16, 34.5, 13, 12, TU, (x, y) => y >= 23 && y < N);
    p.rect(4, 30, 24, 2, "#4a3322"); p.rect(14, 30, 4, 2, GOLD);
    p.ell(6.5, 13, 2.5, 3, BD); p.ell(25.5, 13, 2.5, 3, BD);
    p.ell(16, 13, 7.5, 7, SK);
    p.ell(16, 21.5, 10, 8, BD, (x, y) => y >= 16);
    p.rect(8, 17, 6, 2, BD); p.rect(18, 17, 6, 2, BD); p.rect(6, 19, 2, 6, BD); p.rect(24, 19, 2, 6, BD);
    p.rect(11, 27, 10, 2, BDD); p.rect(8, 24, 2, 3, BDD); p.rect(22, 24, 2, 3, BDD);
    p.ell(16, 15.5, 3, 2.6, NOSE); p.px(15, 14, "#f2a08f");
    p.rect(9, 9, 6, 2, BD); p.rect(17, 9, 6, 2, BD); p.rect(8, 10, 2, 1, BDD); p.rect(22, 10, 2, 1, BDD);
    const eye = (cx) => {
      if (pose === "acordado" || pose === "idle") { p.rect(cx - 1, 12, 3, 1, "#2a1a10"); p.px(cx - 2, 13, "#2a1a10"); p.px(cx + 2, 13, "#2a1a10"); return; }
      p.rect(cx - 1, 12, 3, 1, "#2a1a10");
    };
    eye(12); eye(20);
    if (pose === "dormindo") p.rect(14, 20, 4, 1, "#4a1a10");
    else { p.rect(12, 19, 8, 4, "#4a1a10"); p.rect(14, 22, 4, 1, "#e8788a"); p.rect(13, 19, 6, 1, "#fff"); }
  },
  goblin(p, pose) {
    const G = "#8fc43f", GD = "#5f8f24", RAG = "#6b5236", Y = "#ffe14a";
    p.ell(16, 35, 9.5, 12, RAG, (x, y) => y >= 24 && y < N);
    p.rect(19, 27, 4, 4, "#8b6e48"); p.rect(14, 20, 4, 5, G);
    [[5, 4], [3, 6], [1, 8], [3, 10], [5, 12]].forEach(([x, w]) => p.rect(x, 10 + (x === 5 && w === 12 ? 0 : 0), 0, 0, G));
    p.rect(5, 10, 4, 1, G); p.rect(3, 11, 6, 1, G); p.rect(1, 12, 8, 1, G); p.rect(3, 13, 6, 1, G); p.rect(5, 14, 4, 1, G);
    p.rect(23, 10, 4, 1, G); p.rect(23, 11, 6, 1, G); p.rect(23, 12, 8, 1, G); p.rect(23, 13, 6, 1, G); p.rect(23, 14, 4, 1, G);
    p.px(6, 12, GD); p.px(25, 12, GD);
    p.ell(16, 13, 7, 7.5, G);
    p.px(15, 5, GD); p.px(16, 4, GD); p.px(17, 5, GD);
    p.rect(10, 9, 5, 1, GD); p.rect(18, 9, 5, 1, GD);
    const eye = (cx, dx) => {
      if (pose === "dormindo") { p.rect(cx - 1, 11, 4, 1, "#14141c"); return; }
      p.rect(cx - 1, 10, 4, 3, Y); p.px(cx + dx, 11, "#14141c"); p.px(cx + dx, 12, "#14141c");
    };
    eye(11, 2); eye(19, 2);
    p.rect(15, 13, 3, 5, GD); p.rect(16, 18, 3, 2, GD); p.px(19, 19, GD); p.rect(16, 13, 1, 4, G);
    if (pose === "acordado") { p.rect(11, 20, 10, 3, "#2a1410"); p.rect(14, 22, 4, 1, "#e8788a"); }
    else p.rect(11, 20, 10, 2, "#2a1410");
    if (pose !== "dormindo") [12, 14, 16, 18].forEach(x => p.px(x, 20, "#fff"));
  }
};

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

Object.assign(CHARS, NOVOS);

function outline(g) {
  const o = g.map(r => r.slice());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y][x]) {
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inb(x + dx, y + dy) && g[y + dy][x + dx] && g[y + dy][x + dx] !== "#e9e2ff" && g[y + dy][x + dx] !== "#ffd95a" && g[y + dy][x + dx] !== "#fff1a8")) o[y][x] = OUT;
  }
  return o;
}

function svg(g) {
  const rects = [];
  for (let y = 0; y < N; y++) {
    let x = 0;
    while (x < N) {
      const c = g[y][x];
      if (!c) { x++; continue; }
      let w = 1; while (x + w < N && g[y][x + w] === c) w++;
      rects.push(`<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`);
      x += w;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges">${rects.join("")}</svg>\n`;
}

const POSES = ["idle", "dormindo", "acordado"];
function grava(arquivo, draw, pose, extra) {
  const g = mk(); const p = painter(g);
  draw(p, pose);
  if (extra) extra(p);
  const flat = outline(g); const pf = painter(flat);
  extras(pf, pose);
  fs.writeFileSync(arquivo, svg(flat));
}
fs.mkdirSync("public/personagens", { recursive: true });
fs.mkdirSync("public/festa", { recursive: true });
for (const [id, draw] of Object.entries(CHARS)) for (const pose of POSES) {
  grava(`public/personagens/${id}-${pose}.svg`, draw, pose);
  grava(`public/personagens/${id}-${pose}-gorro.svg`, draw, pose, p => gorro(p, ABA[id]));
}
// Arte da festa: chefe, presente, medalha e troféu.
for (const [nome, id, pose] of [["yeti", "yeti", "idle"], ["yeti-vencido", "yeti", "vencido"], ["presente", "presente", "idle"], ["presente-aberto", "presente", "aberto"], ["medalha", "medalha", "idle"], ["trofeu", "trofeu", "idle"]]) grava(`public/festa/${nome}.svg`, ARTE[id], pose);
console.log("sprites gerados");
