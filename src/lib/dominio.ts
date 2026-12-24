// Regras puras do Wakestone: dia e hora de Brasília, início do dia, escudo de fim de semana, ranking, ouro e metas.
// Sem Firebase aqui: tudo é função de dados, para testar sem rede (npm test). As regras do Firestore repetem a janela e o fuso.

export const TZ = "America/Sao_Paulo";

/** O "Acordei!" vale do começo do dia, às 03:00 em Brasília, até a meia-noite. Quem acorda tarde só fica mais abaixo no ranking. */
export const JANELA = {
  inicio: Number(import.meta.env?.VITE_HORA_MIN ?? 3) * 60
};
/** Tempo para desfazer o check-in de um toque sem querer. */
export const DESFAZER_MS = 5 * 60 * 1000;

export type Periodo = 7 | 30;

export interface Perfil {
  uid: string;
  username: string;
  nick: string;
  char: string;
  shield: boolean;
  /** Falso tira o gorro comprado; ausente, usa. */
  gorro?: boolean;
  /** Tipos de aviso desligados no Perfil; ausente = ligado. */
  avisos?: Partial<Record<TipoAviso, boolean>>;
}
export interface Checkin {
  uid: string;
  day: string; // AAAA-MM-DD em Brasília
  at: Date; // hora do servidor
}

const fmtDia = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const fmtHora = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });

export const dayKey = (d: Date): string => fmtDia.format(d);

/** Minutos desde a meia-noite de Brasília, com os segundos como fração. */
export function minutosDoDia(d: Date): number {
  const p = Object.fromEntries(fmtHora.formatToParts(d).map(x => [x.type, x.value]));
  return Number(p.hour) * 60 + Number(p.minute) + Number(p.second) / 60;
}

export function fmtMin(m: number): string {
  const t = Math.round(m);
  return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

const utcNoon = (key: string) => new Date(`${key}T12:00:00Z`);
export const addDays = (key: string, n: number): string => new Date(utcNoon(key).getTime() + n * 86400000).toISOString().slice(0, 10);
/** 0 = domingo … 6 = sábado */
export const weekday = (key: string): number => utcNoon(key).getUTCDay();
/** Sábado e domingo: os dias que o escudo protege. */
export const isDiaBlindavel = (key: string): boolean => [6, 0].includes(weekday(key));

export type EstadoJanela = "antes" | "aberta";
export function estadoJanela(d: Date): EstadoJanela {
  return minutosDoDia(d) < JANELA.inicio ? "antes" : "aberta";
}

// ---------- Festival de Inverno ----------
/** Datas em Brasília. `congelado` é o dia em que o ranking para; `ativoDe` até `congelado` define quem conta para a vida do Yeti. A janela de venda do gorro também está em firestore.rules. */
export const FESTIVAL = { inicio: "2026-12-24", fim: "2027-01-01", congelado: "2026-12-23", volta: "2027-01-02", ativoDe: "2026-12-10" };
export const emFestival = (day: string): boolean => day >= FESTIVAL.inicio && day <= FESTIVAL.fim;
/** O dia em que o ranking olha: durante a festa, a foto de 23/12. */
export const diaDoRanking = (hoje: string): string => (emFestival(hoje) ? FESTIVAL.congelado : hoje);

export const YETI = { vidaPorPessoa: 80, minRegistros: 2, premio: 15, danos: [{ ate: 7 * 60, dano: 30, rotulo: "até 07:00" }, { ate: 9 * 60, dano: 25, rotulo: "até 09:00" }, { ate: 12 * 60, dano: 20, rotulo: "até 12:00" }, { ate: Infinity, dano: 15, rotulo: "depois" }] };
export const danoDe = (at: Date): number => YETI.danos.find(f => Math.floor(minutosDoDia(at)) <= f.ate)!.dano;

export interface Yeti {
  max: number;
  hp: number;
  /** Dia em que caiu, se caiu. */
  caiuEm: string | null;
  /** Quem atacou (registrou em algum dia da festa). */
  atacantes: string[];
}
/** O Yeti é refeito dos check-ins: nada é guardado. Vida = 80 por pessoa ativa: pelo menos 2 check-ins entre 10 e 23/12 (decisão do dono; um registro avulso não conta). */
export function yeti(checkins: Checkin[]): Yeti {
  const registros = new Map<string, number>();
  for (const c of checkins) if (c.day >= FESTIVAL.ativoDe && c.day <= FESTIVAL.congelado) registros.set(c.uid, (registros.get(c.uid) ?? 0) + 1);
  const ativos = [...registros.values()].filter(n => n >= YETI.minRegistros).length;
  const max = Math.max(1, ativos) * YETI.vidaPorPessoa;
  const golpes = checkins.filter(c => emFestival(c.day)).sort((a, b) => a.at.getTime() - b.at.getTime());
  let hp = max, caiuEm: string | null = null;
  for (const c of golpes) {
    hp = Math.max(0, hp - danoDe(c.at));
    if (hp === 0 && !caiuEm) caiuEm = c.day;
  }
  return { max, hp, caiuEm, atacantes: [...new Set(golpes.map(c => c.uid))] };
}

/** Presente do dia: 1 a 5 de ouro, sempre o mesmo para a mesma pessoa e dia (conta sobre uid+dia, nada guardado). */
export function presenteDe(uid: string, day: string): number {
  if (!emFestival(day)) return 0;
  let h = 2166136261;
  for (const ch of `${uid}|${day}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return (h % 5) + 1;
}

/** Primeiro Sol de 2027: check-in em 01/01 antes do meio-dia. */
export const primeiroSol = (uid: string, checkins: Checkin[]): boolean => checkins.some(c => c.uid === uid && c.day === FESTIVAL.fim && minutosDoDia(c.at) < 12 * 60);
export const trofeuDeGelo = (uid: string, y: Yeti): boolean => !!y.caiuEm && y.atacantes.includes(uid);

/** O check-in de `p` no dia `day` entra nas contas dele? Não entra se o escudo está ligado e o dia é sábado ou domingo. */
export const conta = (p: Pick<Perfil, "shield">, day: string): boolean => !(p.shield && isDiaBlindavel(day));

export interface Linha {
  perfil: Perfil;
  dias: number;
  media: number; // minutos, NaN sem dias
  vitorias: number;
  pos?: number;
  empate?: boolean;
}

/** Os `n` dias que acabam em `hoje` (hoje incluído), do mais antigo ao mais novo. */
export const diasDoPeriodo = (hoje: string, n: number): string[] => Array.from({ length: n }, (_, i) => addDays(hoje, i - (n - 1)));

/** Quem venceu cada dia: o check-in contado mais cedo, desde que haja pelo menos dois contados naquele dia. */
export function vencedoresPorDia(perfis: Perfil[], checkins: Checkin[], dias: string[]): Map<string, string> {
  const por = new Map(perfis.map(p => [p.uid, p]));
  const set = new Set(dias);
  const melhor = new Map<string, { uid: string; t: number }>();
  const contados = new Map<string, number>();
  for (const c of checkins) {
    const p = por.get(c.uid);
    if (!p || !set.has(c.day) || emFestival(c.day) || !conta(p, c.day)) continue;
    contados.set(c.day, (contados.get(c.day) ?? 0) + 1);
    const t = c.at.getTime();
    const atual = melhor.get(c.day);
    if (!atual || t < atual.t) melhor.set(c.day, { uid: c.uid, t });
  }
  const out = new Map<string, string>();
  for (const [day, m] of melhor) if ((contados.get(day) ?? 0) >= 2) out.set(day, m.uid);
  return out;
}

/** Soma uma linha por pessoa para o período. Dias sem check-in não pesam: a média é só dos dias contados. */
export function linhas(perfis: Perfil[], checkins: Checkin[], hoje: string, periodo: number): Linha[] {
  const dias = diasDoPeriodo(hoje, periodo);
  const set = new Set(dias);
  const venc = vencedoresPorDia(perfis, checkins, dias);
  const vit = new Map<string, number>();
  for (const uid of venc.values()) vit.set(uid, (vit.get(uid) ?? 0) + 1);
  return perfis.map(perfil => {
    const meus = checkins.filter(c => c.uid === perfil.uid && set.has(c.day) && !emFestival(c.day) && conta(perfil, c.day));
    const media = meus.length ? meus.reduce((s, c) => s + minutosDoDia(c.at), 0) / meus.length : NaN;
    return { perfil, dias: meus.length, media, vitorias: vit.get(perfil.uid) ?? 0 };
  });
}

/** Ranking de um período: entra quem tem pelo menos um dia contado (sem mínimo), em ordem de média (a hora mostrada na tela). Quem não tem nenhum fica à parte. A contagem de dias vai junto de cada linha. */
export function ranking(perfis: Perfil[], checkins: Checkin[], hoje: string, periodo: Periodo): { ranqueados: Linha[]; fora: Linha[] } {
  const todas = linhas(perfis, checkins, diaDoRanking(hoje), periodo);
  const arred = (l: Linha) => Math.round(l.media);
  const ranqueados = todas
    .filter(l => l.dias >= 1)
    .sort((a, b) => arred(a) - arred(b) || b.dias - a.dias || b.vitorias - a.vitorias || a.perfil.nick.localeCompare(b.perfil.nick, "pt-BR"));
  const igual = (a: Linha, b: Linha) => arred(a) === arred(b) && a.dias === b.dias && a.vitorias === b.vitorias;
  ranqueados.forEach((l, i) => {
    l.pos = i > 0 && igual(ranqueados[i - 1], l) ? ranqueados[i - 1].pos : i + 1;
  });
  ranqueados.forEach((l, i) => {
    l.empate = (i > 0 && igual(ranqueados[i - 1], l)) || (i < ranqueados.length - 1 && igual(l, ranqueados[i + 1]));
  });
  const fora = todas.filter(l => l.dias === 0).sort((a, b) => b.dias - a.dias || a.perfil.nick.localeCompare(b.perfil.nick, "pt-BR"));
  return { ranqueados, fora };
}

export const NOMES_DIA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export const rotuloDia = (key: string): string => `${NOMES_DIA[weekday(key)]} ${key.slice(8, 10)}/${key.slice(5, 7)}`;

/** Usuário: 3 a 20 caracteres, a-z 0-9 _ . (minúsculo). O e-mail do Firebase Auth é <usuario>@acordei.local. */
export const USUARIO_RE = /^[a-z0-9_.]{3,20}$/;
export const normalizaUsuario = (s: string): string => s.trim().toLowerCase();
export const emailDe = (usuario: string): string => `${usuario}@acordei.local`;

// ---------- Ouro, metas e compras ----------
// O ouro nunca é guardado: é refeito do zero a partir dos check-ins, das metas e das compras. Por isso vale desde o primeiro dia e ninguém infla o saldo.
// O escudo só protege o ranking: sábado e domingo blindados rendem ouro normalmente.

export interface Meta {
  uid: string;
  /** Primeiro dia em que a meta vale. Mudar a meta vale a partir do dia seguinte, então é sempre "amanhã" no momento de salvar. */
  desde: string;
  /** Hora da meta, em minutos desde a meia-noite. */
  min: number;
}
export interface Compra {
  id: string;
  uid: string;
  item: string;
  preco: number;
  at: Date;
}
export interface Item {
  id: string;
  nome: string;
  preco: number;
  texto: string;
  /** Só vende entre esses dias (Brasília), e uma vez por pessoa. */
  sazonal?: { de: string; ate: string };
}
/** Catálogo do Mercador. O id e o preço também estão em firestore.rules. Mudou aqui, mude lá. */
export const CATALOGO: Item[] = [
  { id: "magicka", nome: "Noite de Magicka", preco: 25, texto: "Junte a turma na casa de alguém para uma noite de Magicka, todo mundo junto." },
  { id: "gorro", nome: "Gorro de Inverno", preco: 10, texto: "só até 01/01", sazonal: { de: FESTIVAL.inicio, ate: FESTIVAL.fim } }
];
export const aVenda = (i: Item, hoje: string): boolean => !i.sazonal || (hoje >= i.sazonal.de && hoje <= i.sazonal.ate);
export const temGorro = (uid: string, compras: Compra[]): boolean => compras.some(c => c.uid === uid && c.item === "gorro");
/** O gorro comprado vai na cabeça, a não ser que a pessoa o tire no Perfil. */
export const usaGorro = (p: Pick<Perfil, "uid" | "gorro">, compras: Compra[]): boolean => p.gorro !== false && temGorro(p.uid, compras);

// ---------- Mural: itens sugeridos ----------
// Qualquer pessoa sugere um item e um preço. Quem não fez a última oferta aceita ou contrapropõe; aceito, o item vai para a prateleira.
/** Limites de uma sugestão. Também estão em firestore.rules. Mudou aqui, mude lá. */
export const SUGESTAO = { precoMin: 1, precoMax: 200, nomeMin: 2, nome: 30, detalhe: 60, recado: 40, ofertas: 50 };

export interface Oferta {
  uid: string;
  preco: number;
  recado: string;
}
export interface Sugestao {
  id: string;
  /** Quem sugeriu. */
  uid: string;
  nome: string;
  detalhe: string;
  /** Da primeira (de quem sugeriu) à que está valendo. */
  ofertas: Oferta[];
  aceitaPor?: string;
  at: Date;
}
export const ofertaAtual = (s: Sugestao): Oferta => s.ofertas[s.ofertas.length - 1];
/** Aceitar ou contrapropor: qualquer um, menos quem fez a oferta que está valendo. */
export const podeResponder = (s: Sugestao, uid: string): boolean => !s.aceitaPor && ofertaAtual(s).uid !== uid;
export const podeRetirar = (s: Sugestao, uid: string): boolean => !s.aceitaPor && s.uid === uid;

/** Um item da prateleira: do catálogo ou vindo do mural. */
export interface Produto extends Item {
  /** Só nos itens do mural. */
  sugestao?: { autor: string; recado: string };
}
const produtoDe = (s: Sugestao): Produto => ({ id: s.id, nome: s.nome, texto: s.detalhe, preco: ofertaAtual(s).preco, sugestao: { autor: s.uid, recado: ofertaAtual(s).recado } });
/** O que está à venda hoje: o sazonal primeiro, o catálogo, e o que veio do mural (do mais antigo ao mais novo). */
export const prateleira = (sugestoes: Sugestao[], hoje: string): Produto[] => [
  ...CATALOGO.filter(i => aVenda(i, hoje)).sort((a, b) => Number(!!b.sazonal) - Number(!!a.sazonal)),
  ...sugestoes.filter(s => s.aceitaPor).sort((a, b) => a.at.getTime() - b.at.getTime()).map(produtoDe)
];
export const itemDe = (id: string, sugestoes: Sugestao[] = []): Produto | undefined => {
  const s = sugestoes.find(x => x.id === id && x.aceitaPor);
  return CATALOGO.find(i => i.id === id) ?? (s && produtoDe(s));
};

/** Limites do seletor de meta (as regras aceitam de 03:00 a 23:59). */
export const META = { min: 4 * 60, max: 12 * 60, passo: 15, padrao: 6 * 60 };

/** Bônus por cumprir a meta, de acordo com o quanto ela é ousada: até 07:00 +3, até 09:00 +2, até 11:00 +1, depois disso 0. */
export const FAIXAS_META = [
  { ate: 7 * 60, bonus: 3, rotulo: "05:00 às 07:00" },
  { ate: 9 * 60, bonus: 2, rotulo: "07:01 às 09:00" },
  { ate: 11 * 60, bonus: 1, rotulo: "09:01 às 11:00" },
  { ate: Infinity, bonus: 0, rotulo: "11:01 em diante" }
];
export const bonusMeta = (min: number): number => FAIXAS_META.find(f => min <= f.ate)!.bonus;

/** Valor guardado quando a pessoa tira a meta (vale a partir do dia seguinte, como qualquer mudança). */
export const SEM_META = 0;

/** Lê uma hora digitada: "0630", "630", "6:30", "6h30", "6" ou "06". Devolve os minutos do dia, ou null se não for uma hora válida dentro dos limites da meta. */
export function parseHora(texto: string): number | null {
  const m = /^(\d{1,2})(?:\s*[:h.]?\s*(\d{2}))?$/.exec(texto.trim());
  if (!m) return null;
  const h = Number(m[1]), min = m[2] === undefined ? 0 : Number(m[2]);
  if (min > 59) return null;
  const total = h * 60 + min;
  return total >= META.min && total <= META.max ? total : null;
}

/** A meta que valia em `day` para `uid`: a mais recente com `desde` até esse dia. Sem meta (ou meta tirada), null. */
export function metaDoDia(metas: Meta[], uid: string, day: string): number | null {
  let achada: Meta | undefined;
  for (const m of metas) if (m.uid === uid && m.desde <= day && (!achada || m.desde > achada.desde)) achada = m;
  return achada && achada.min !== SEM_META ? achada.min : null;
}

export interface OuroDia {
  day: string;
  /** Sempre 1: o próprio check-in. */
  checkin: number;
  /** Pessoas que registraram depois de você no mesmo dia (quem não registrou não conta). */
  depois: number;
  meta: number | null;
  bateu: boolean;
  bonus: number;
  presente: number;
  /** Prêmio do Yeti, num único dia por pessoa. */
  chefe: number;
  total: number;
}

/** O ouro ganho por `uid`, dia a dia (do mais recente ao mais antigo): 1 por registrar, 1 por cada pessoa que registrou depois, e o bônus da meta cumprida. */
export function ouroDosDias(uid: string, checkins: Checkin[], metas: Meta[]): OuroDia[] {
  const porDia = new Map<string, Checkin[]>();
  for (const c of checkins) {
    const l = porDia.get(c.day);
    if (l) l.push(c); else porDia.set(c.day, [c]);
  }
  const out: OuroDia[] = [];
  const y = yeti(checkins);
  // O prêmio do Yeti entra no primeiro check-in da festa a partir do dia em que ele caiu (ou no último, se a pessoa não voltou).
  const meusDaFesta = checkins.filter(c => c.uid === uid && emFestival(c.day)).map(c => c.day).sort();
  const diaDoPremio = trofeuDeGelo(uid, y) ? meusDaFesta.find(d => d >= y.caiuEm!) ?? meusDaFesta[meusDaFesta.length - 1] : undefined;
  for (const c of checkins) {
    if (c.uid !== uid) continue;
    const t = c.at.getTime();
    const depois = (porDia.get(c.day) ?? []).filter(o => o.uid !== uid && o.at.getTime() > t).length;
    const meta = metaDoDia(metas, uid, c.day);
    const bateu = meta !== null && Math.floor(minutosDoDia(c.at)) <= meta;
    const bonus = bateu ? bonusMeta(meta) : 0;
    const presente = presenteDe(uid, c.day);
    const chefe = c.day === diaDoPremio ? YETI.premio : 0;
    out.push({ day: c.day, checkin: 1, depois, meta, bateu, bonus, presente, chefe, total: 1 + depois + bonus + presente + chefe });
  }
  return out.sort((a, b) => (a.day < b.day ? 1 : -1));
}

export const ouroGanho = (uid: string, checkins: Checkin[], metas: Meta[]): number => ouroDosDias(uid, checkins, metas).reduce((s, d) => s + d.total, 0);
export const ouroGasto = (uid: string, compras: Compra[]): number => compras.filter(c => c.uid === uid).reduce((s, c) => s + c.preco, 0);
/** O saldo é o que foi ganho menos o que foi gasto no Mercador. */
export const saldoOuro = (uid: string, checkins: Checkin[], metas: Meta[], compras: Compra[]): number => ouroGanho(uid, checkins, metas) - ouroGasto(uid, compras);

/** Dias seguidos com a meta cumprida, até hoje. Sábado e domingo blindados são pulados: não quebram nem somam. Hoje sem check-in ainda não quebra a sequência (o dia não acabou). */
export function sequenciaMeta(perfil: Pick<Perfil, "uid" | "shield">, checkins: Checkin[], metas: Meta[], hoje: string): number {
  const meus = new Map(checkins.filter(c => c.uid === perfil.uid).map(c => [c.day, c]));
  let seq = 0;
  // Sem nenhum check-in, não há onde a sequência começar; o limite evita laço infinito.
  const primeiro = [...meus.keys()].sort()[0];
  if (!primeiro) return 0;
  for (let d = hoje; d >= primeiro; d = addDays(d, -1)) {
    if (!conta(perfil, d)) continue;
    const c = meus.get(d);
    // Na festa a sequência não quebra: meta cumprida soma, o resto é pulado.
    if (!c) { if (d === hoje || emFestival(d)) continue; break; }
    const meta = metaDoDia(metas, perfil.uid, d);
    if (meta !== null && Math.floor(minutosDoDia(c.at)) <= meta) seq++; else if (!emFestival(d)) break;
  }
  return seq;
}

// ---------- Avisos (notificações push) ----------
// Só as contas: quem envia é o servidor (api/). Os tipos também estão em firestore.rules.

export const TIPOS_AVISO = [
  { id: "acordou", rotulo: "Quem acordou" },
  { id: "meta", rotulo: "Lembrete da meta" },
  { id: "festa", rotulo: "Festa e Mercador" },
  { id: "recado", rotulo: "Recados" }
] as const;
export type TipoAviso = (typeof TIPOS_AVISO)[number]["id"];
export const querAviso = (p: Pick<Perfil, "avisos">, tipo: TipoAviso): boolean => p.avisos?.[tipo] !== false;

/** Tamanho máximo do recado que o dono manda para todos. */
export const RECADO_MAX = 180;

/** O lembrete sai na hora da meta; a folga cobre o atraso do agendador. */
export const LEMBRETE_FOLGA_MIN = 90;
/** O aviso do Primeiro Sol sai em 01/01 de manhã, das 07:00 às 11:00. */
export const AVISO_PRIMEIRO_SOL = { de: 7 * 60, ate: 11 * 60 };

/** A meta de `p` acabou de chegar, ainda não houve check-in hoje e o dia não está blindado? Devolve a meta, ou null. */
export function metaALembrar(p: Pick<Perfil, "uid" | "shield">, metas: Meta[], checkins: Checkin[], agora: Date): number | null {
  const hoje = dayKey(agora);
  const meta = metaDoDia(metas, p.uid, hoje);
  if (meta === null || !conta(p, hoje)) return null;
  const min = Math.floor(minutosDoDia(agora));
  if (min < meta || min >= meta + LEMBRETE_FOLGA_MIN) return null;
  return checkins.some(c => c.uid === p.uid && c.day === hoje) ? null : meta;
}

/** Texto de "alguém acordou". `checkins` são os do Yeti (desde FESTIVAL.ativoDe), com o próprio `c` junto. */
export function textoAcordou(nick: string, c: Checkin, checkins: Checkin[]): string {
  const base = `${nick} acordou às ${fmtMin(Math.floor(minutosDoDia(c.at)))}`;
  if (!emFestival(c.day)) return base;
  if (primeiroSol(c.uid, [c])) return `${base} e ganhou o Primeiro Sol de 2027`;
  // Só fala do Yeti se ele ainda estava de pé antes deste golpe.
  const antes = yeti(checkins.filter(o => !(o.uid === c.uid && o.day === c.day) && o.at <= c.at));
  return antes.hp > 0 ? `${base} e tirou ${danoDe(c.at)} do Yeti` : base;
}

/** O dono (quem manda recados): uids separados por vírgula em VITE_DONO_UIDS. */
export const ehDono = (uid: string, lista: string | undefined): boolean => !!lista && lista.split(",").map(x => x.trim()).includes(uid);

/** jmt17.google.com é o do Chrome Beta, Canary e do Chromium; o Chrome estável usa o fcm.googleapis.com. Só os serviços de push dos navegadores: o servidor não faz pedido para endereço qualquer. A mesma conta está em firestore.rules. */
export const ENDPOINT_RE = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|jmt17\.google\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)\/.+$/;
export const endpointValido = (e: unknown): e is string => typeof e === "string" && e.length <= 1000 && ENDPOINT_RE.test(e);
