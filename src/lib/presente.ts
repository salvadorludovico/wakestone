// "Abri o presente de hoje" é só de tela (o ouro é refeito dos check-ins de qualquer jeito), então fica no aparelho.
import { useSyncExternalStore } from "react";
import { presenteDe } from "./dominio";

const chave = (uid: string, dia: string) => `wk-presente-${uid}-${dia}`;
const ouvintes = new Set<() => void>();
const assina = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
const abertos = new Set<string>();
function aberto(k: string): boolean {
  if (abertos.has(k)) return true;
  try { return localStorage.getItem(k) === "1"; } catch { return false; }
}
export function abrirPresente(uid: string, dia: string) {
  const k = chave(uid, dia);
  abertos.add(k);
  try { localStorage.setItem(k, "1"); } catch { /* sem armazenamento: vale só nesta visita */ }
  ouvintes.forEach(f => f());
}
/** Ouro do presente de hoje que ainda não foi aberto (0 fora da festa ou já aberto). */
export function useFechado(uid: string | undefined, dia: string): number {
  return useSyncExternalStore(assina, () => (!uid || aberto(chave(uid, dia)) ? 0 : presenteDe(uid, dia)));
}
