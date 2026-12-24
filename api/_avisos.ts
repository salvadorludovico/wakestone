// Envio dos avisos por Web Push (VAPID). O que sai e para quem: src/lib/dominio.ts.
import webpush from "web-push";
import { AVISO_PRIMEIRO_SOL, FESTIVAL, dayKey, metaALembrar, minutosDoDia, fmtMin, querAviso, endpointValido, type Checkin, type Meta, type Perfil, type TipoAviso } from "../src/lib/dominio.js";
import { apagar, consultar, listar, marcar, type Doc } from "./_firebase.js";

export interface Aviso {
  tipo: TipoAviso;
  corpo: string;
  titulo?: string;
  /** Endereço aberto ao tocar. */
  url?: string;
  /** Segundos que o serviço de push guarda o aviso para um aparelho desligado. */
  ttl: number;
}

export type Pessoa = Perfil;
export const comoCheckin = (d: Doc): Checkin => ({ uid: d.uid, day: d.day, at: d.at });
export const pessoas = async (): Promise<Pessoa[]> => (await listar("acordei_users")).map(d => ({ ...(d as unknown as Perfil), uid: d.id }));
export const inscricoes = () => listar("acordei_push");

/** AVISOS_SOMENTE (uids separados por vírgula) restringe os destinatários; usado para testar no ar sem incomodar a turma. */
const permitido = (uid: string) => {
  const so = process.env.AVISOS_SOMENTE?.split(",").filter(Boolean);
  return !so?.length || so.includes(uid);
};
export const destinatarios = (todos: Pessoa[], tipo: TipoAviso, menos?: string) => todos.filter(p => p.uid !== menos && querAviso(p, tipo) && permitido(p.uid));

/** Manda para todos os aparelhos dessas pessoas e apaga as inscrições que o serviço de push diz que morreram. Devolve quantos aparelhos receberam. */
export async function enviar(para: Pessoa[], aviso: Aviso, subs: Doc[]): Promise<number> {
  const uids = new Set(para.map(p => p.uid));
  webpush.setVapidDetails("https://wakestone.vercel.app", process.env.VITE_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  const corpo = JSON.stringify({ titulo: aviso.titulo ?? "Wakestone", corpo: aviso.corpo, url: aviso.url ?? "/#/hoje" });
  // Um aviso por aparelho, mesmo que o endereço esteja repetido.
  const alvos = [...new Map(subs.filter(s => uids.has(s.uid) && endpointValido(s.endpoint)).map(s => [s.endpoint, s])).values()];
  const ok = await Promise.all(alvos.map(async s => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, corpo, { TTL: aviso.ttl, urgency: "high", timeout: 8000 });
      return true;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await apagar("acordei_push", s.id);
      else console.error("push falhou", status ?? (e as Error).message);
      return false;
    }
  }));
  return ok.filter(Boolean).length;
}

/** Lembretes de meta e o aviso do Primeiro Sol. Pode rodar quantas vezes quiser: cada aviso é marcado antes de sair. */
export async function varrer(agora = new Date()): Promise<{ lembretes: number; primeiroSol: number }> {
  const hoje = dayKey(agora);
  const min = minutosDoDia(agora);
  const feito = { lembretes: 0, primeiroSol: 0 };
  const diaDoSol = hoje === FESTIVAL.fim && min >= AVISO_PRIMEIRO_SOL.de && min < AVISO_PRIMEIRO_SOL.ate;
  const metas = (await listar("acordei_metas")) as unknown as Meta[];
  if (!metas.length && !diaDoSol) return feito;
  const [todos, subs] = await Promise.all([pessoas(), inscricoes()]);
  if (!subs.length) return feito;
  const comAparelho = new Set(subs.map(s => s.uid));
  const checkins = (await consultar("acordei_checkins", "day", "EQUAL", hoje)).map(comoCheckin);

  for (const p of destinatarios(todos, "meta")) {
    if (!comAparelho.has(p.uid)) continue;
    const meta = metaALembrar(p, metas, checkins, agora);
    if (meta === null || !(await marcar(`meta_${p.uid}_${hoje}`))) continue;
    feito.lembretes += await enviar([p], { tipo: "meta", corpo: `Sua meta é ${fmtMin(meta)}. Já acordou?`, ttl: 3600 }, subs);
  }
  if (diaDoSol && (await marcar("primeiro_sol_2027"))) {
    const dormindo = destinatarios(todos, "festa").filter(p => !checkins.some(c => c.uid === p.uid));
    feito.primeiroSol = await enviar(dormindo, { tipo: "festa", titulo: "Primeiro Sol de 2027", corpo: "Acorde antes do meio-dia e leve a medalha.", ttl: 4 * 3600 }, subs);
  }
  return feito;
}
