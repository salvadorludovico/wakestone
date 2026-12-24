// Chamada pelo app depois de gravar: avisa a turma. Exige o token do Firebase de quem chama e confere no banco que o check-in ou a compra existe.
import { FESTIVAL, RECADO_MAX, dayKey, emFestival, itemDe, textoAcordou, yeti, ehDono } from "../src/lib/dominio.js";
import { consultar, ler, marcar, quemE } from "./_firebase.js";
import { comoCheckin, destinatarios, enviar, inscricoes, pessoas, varrer } from "./_avisos.js";

const resposta = (status: number, corpo: unknown = {}) => Response.json(corpo, { status });

export async function POST(req: Request): Promise<Response> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  const uid = token ? await quemE(token) : null;
  if (!uid) return resposta(401);
  const pedido = await req.json().catch(() => null) as { tipo?: string; id?: unknown; texto?: unknown } | null;
  const id = typeof pedido?.id === "string" && /^[A-Za-z0-9_.-]{1,80}$/.test(pedido.id) ? pedido.id : null;
  if (!pedido || !id) return resposta(400);

  if (pedido.tipo === "checkin") {
    const d = await ler("acordei_checkins", id);
    const agora = new Date();
    if (!d || d.uid !== uid || d.day !== dayKey(agora)) return resposta(404);
    const c = comoCheckin(d);
    const [todos, subs] = await Promise.all([pessoas(), inscricoes()]);
    const eu = todos.find(p => p.uid === uid);
    if (!eu) return resposta(404);
    const doYeti = emFestival(c.day) ? (await consultar("acordei_checkins", "day", "GREATER_THAN_OR_EQUAL", FESTIVAL.ativoDe)).map(comoCheckin) : [];
    let enviados = 0;
    if (await marcar(`checkin_${id}`)) enviados = await enviar(destinatarios(todos, "acordou", uid), { tipo: "acordou", corpo: textoAcordou(eu.nick, c, doYeti), ttl: 6 * 3600 }, subs);
    if (emFestival(c.day) && yeti(doYeti).caiuEm && (await marcar("yeti_2026")))
      enviados += await enviar(destinatarios(todos, "festa"), { tipo: "festa", titulo: "O Yeti caiu!", corpo: `${eu.nick} deu o último golpe. Troféu de Gelo para quem atacou.`, ttl: 24 * 3600 }, subs);
    // De quebra, confere os lembretes: cobre um atraso do agendador na hora em que a turma está acordando.
    await varrer().catch(e => console.error("varrer", (e as Error).message));
    return resposta(200, { enviados });
  }

  if (pedido.tipo === "compra") {
    const d = await ler("acordei_compras", id);
    if (!d || d.uid !== uid || Date.now() - (d.at as Date).getTime() > 15 * 60 * 1000) return resposta(404);
    if (!(await marcar(`compra_${id}`))) return resposta(200, { enviados: 0 });
    const [todos, subs] = await Promise.all([pessoas(), inscricoes()]);
    const nick = todos.find(p => p.uid === uid)?.nick ?? "Alguém";
    // Item que veio do mural não está no catálogo: o nome é o da sugestão.
    const item = itemDe(d.item)?.nome ?? (await ler("acordei_sugestoes", d.item))?.nome ?? d.item;
    const enviados = await enviar(destinatarios(todos, "festa", uid), { tipo: "festa", corpo: `${nick} comprou ${item}`, url: "/#/mercador", ttl: 24 * 3600 }, subs);
    return resposta(200, { enviados });
  }

  if (pedido.tipo === "recado") {
    if (!ehDono(uid, process.env.VITE_DONO_UIDS)) return resposta(403);
    const texto = typeof pedido.texto === "string" ? pedido.texto.trim() : "";
    if (!texto || texto.length > RECADO_MAX) return resposta(400);
    if (!(await marcar(`recado_${id}`))) return resposta(409);
    const [todos, subs] = await Promise.all([pessoas(), inscricoes()]);
    const nick = todos.find(p => p.uid === uid)?.nick ?? "Wakestone";
    const enviados = await enviar(destinatarios(todos, "recado"), { tipo: "recado", titulo: `Recado de ${nick}`, corpo: texto, ttl: 24 * 3600 }, subs);
    return resposta(200, { enviados });
  }
  return resposta(400);
}
