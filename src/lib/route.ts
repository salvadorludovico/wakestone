import { useEffect, useState } from "react";

export type Aba = "hoje" | "ranking" | "mercador" | "historico" | "perfil" | "ouro" | "recado";
export interface Rota {
  aba: Aba;
  uid?: string;
  periodo?: 7 | 30;
}

/** O estado fica no endereço (#/ranking/30, #/historico/<uid>): sobrevive a recarregar e ao botão voltar. */
export function lerRota(hash: string): Rota {
  const [, aba, extra] = hash.replace(/^#/, "").split("/");
  if (aba === "ranking") return { aba, periodo: extra === "30" ? 30 : 7 };
  if (aba === "historico") return { aba, uid: extra || undefined };
  if (aba === "perfil" || aba === "mercador" || aba === "ouro" || aba === "recado") return { aba };
  return { aba: "hoje" };
}
export const irPara = (hash: string) => { location.hash = hash; };

export function useRota(): Rota {
  const [r, setR] = useState(() => lerRota(location.hash));
  useEffect(() => {
    const f = () => setR(lerRota(location.hash));
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return r;
}
