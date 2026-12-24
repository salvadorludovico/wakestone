import type { ReactNode } from "react";
import { spriteUrl, type Pose } from "../lib/personagens";

const GRADES = {
  sol: [".....x.....", ".x...x...x.", "..x.....x..", "...xxxxx...", "x..xxxxx..x", "x.xxxxxxx.x", "x..xxxxx..x", "...xxxxx...", "..x.....x..", ".x...x...x.", ".....x....."],
  trofeu: [".xxxxxxxxx.", "xxxxxxxxxxx", "x.xxxxxxx.x", "x.xxxxxxx.x", ".xxxxxxxxx.", "..xxxxxxx..", "...xxxxx...", "....xxx....", "....xxx....", "...xxxxx...", "..xxxxxxx.."],
  calendario: ["..x.....x..", "xxxxxxxxxxx", "x.........x", "xxxxxxxxxxx", "x.x.x.x.x.x", "x.........x", "x.x.x.x.x.x", "x.........x", "x.x.x.x.x.x", "x.........x", "xxxxxxxxxxx"],
  pessoa: ["...xxxxx...", "..xxxxxxx..", "..xxxxxxx..", "..xxxxxxx..", "...xxxxx...", ".....x.....", ".xxxxxxxxx.", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx"],
  escudo: ["xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", ".xxxxxxxxx.", ".xxxxxxxxx.", "..xxxxxxx..", "...xxxxx...", "....xxx....", ".....x....."],
  desfazer: ["..x........", ".xx........", "xxxxxxxxx..", ".xx.....xx.", "..x......xx", ".........xx", ".........xx", "........xx.", "..xxxxxxx..", "...........", "..........."],
  chapeu: [".....x.....", "....xxx....", "....xxx....", "...xxxxx...", "...xxxxx...", "..xxxxxxx..", "..xxxxxxx..", ".xxxxxxxxx.", "...........", "xxxxxxxxxxx", "xxxxxxxxxxx"],
  bolsa: ["....xxx....", "...x...x...", "...x...x...", "..xxxxxxx..", ".xxxxxxxxx.", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", ".xxxxxxxxx.", "..xxxxxxx.."],
  info: ["..xxxxxxx..", ".x.......x.", "x....x....x", "x.........x", "x....x....x", "x....x....x", "x....x....x", "x....x....x", ".x.......x.", "..xxxxxxx..", "..........."],
  relogio: ["..xxxxxxx..", ".x.......x.", "x....x....x", "x....x....x", "x....x....x", "x....xxx..x", "x.........x", "x.........x", ".x.......x.", "..xxxxxxx..", "..........."],
  mais: ["...........", "....xxx....", "....xxx....", "....xxx....", ".xxxxxxxxx.", ".xxxxxxxxx.", ".xxxxxxxxx.", "....xxx....", "....xxx....", "....xxx....", "..........."],
  pergaminho: [".xxxxxxxxx.", "x.........x", ".xxxxxxxxx.", "..x.....x..", "..x.xxx.x..", "..x.....x..", "..x.xxx.x..", "..x.....x..", ".xxxxxxxxx.", "x.........x", ".xxxxxxxxx."],
  coroa: ["x....x....x", "xx..xxx..xx", "xxx.xxx.xxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "...........", "...........", "...........", "..........."]
} as const;
export type NomeIcone = keyof typeof GRADES;

export function Icone({ nome, size = 20, className = "", title }: { nome: NomeIcone; size?: number; className?: string; title?: string }) {
  const g = GRADES[nome];
  return (
    <svg className={`icone ${className}`} width={size} height={size} viewBox="0 0 11 11" shapeRendering="crispEdges" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      {g.flatMap((linha, y) => [...linha].map((c, x) => (c === "x" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null)))}
    </svg>
  );
}

export function Sprite({ char, pose = "idle", size = 56, className = "", gorro = false }: { char: string; pose?: Pose; size?: number; className?: string; gorro?: boolean }) {
  return <img className={`sprite ${className}`} src={spriteUrl(char, pose, gorro)} width={size} height={size} alt="" draggable={false} />;
}

export function Arte({ nome, size }: { nome: "yeti" | "yeti-vencido" | "presente" | "presente-aberto" | "medalha" | "trofeu"; size: number }) {
  return <img className="sprite" src={`/festa/${nome}.svg`} width={size} height={size} alt="" draggable={false} />;
}

export function Escudo({ className = "" }: { className?: string }) {
  return <Icone nome="escudo" size={14} className={`escudo ${className}`} title="Fim de semana blindado" />;
}

export function Cartao({ children, className = "", onClick, destaque }: { children: ReactNode; className?: string; onClick?: () => void; destaque?: boolean }) {
  const cls = `cartao ${destaque ? "destaque" : ""} ${onClick ? "clicavel" : ""} ${className}`;
  return onClick ? <button type="button" className={cls} onClick={onClick}>{children}</button> : <div className={cls}>{children}</div>;
}

export function Titulo({ children }: { children: ReactNode }) {
  return <h2 className="titulo-secao">{children}</h2>;
}

/** Desenho em pixels com cores próprias (a moeda e a chama não usam currentColor). */
function Pixels({ grade, cores, width, height, className = "", title }: { grade: string[]; cores: Record<string, string>; width: number; height: number; className?: string; title?: string }) {
  return (
    <svg className={`icone ${className}`} width={width} height={height} viewBox={`0 0 ${grade[0].length} ${grade.length}`} shapeRendering="crispEdges" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {grade.flatMap((linha, y) => [...linha].map((c, x) => (cores[c] ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={cores[c]} /> : null)))}
    </svg>
  );
}

const MOEDA = ["....oooo....", "..oolllloo..", ".olllllgggo.", ".ollgssgggo.", "ollgsggsggdo", "ollsgssgsddo", "ollsgssgsddo", "olggsggsgddo", ".ogggssgddo.", ".ogggdddddo.", "..ooddddoo..", "....oooo...."];
/** Moeda de ouro com um sol no centro. */
export function Moeda({ size = 20, className = "" }: { size?: number; className?: string }) {
  return <Pixels grade={MOEDA} cores={{ o: "#3a2408", g: "#ffc94d", l: "#ffe699", d: "#d99a1f", s: "#8a5a10" }} width={size} height={size} className={`moeda ${className}`} />;
}

const CHAMA = ["...o...", "..oo...", "..ooo.o", ".oooooo", "ooyyyoo", "ooyyyoo", ".oyyyo.", "..ooo.."];
/** Chama da sequência de metas cumpridas. */
export function Chama({ size = 16, className = "" }: { size?: number; className?: string }) {
  return <Pixels grade={CHAMA} cores={{ o: "#ff8a3d", y: "#ffe08a" }} width={Math.round((size * 7) / 8)} height={size} className={`chama ${className}`} />;
}
