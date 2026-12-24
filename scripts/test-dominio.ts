// Teste das regras puras (npm test). Sem dependências: node --experimental-strip-types.
import assert from "node:assert/strict";
import { dayKey, minutosDoDia, fmtMin, addDays, weekday, isDiaBlindavel, estadoJanela, ranking, bonusMeta, metaDoDia, parseHora, SEM_META, ouroDosDias, ouroGanho, saldoOuro, sequenciaMeta, type Meta, type Compra, vencedoresPorDia, linhas, emFestival, diaDoRanking, yeti, danoDe, presenteDe, primeiroSol, trofeuDeGelo, temGorro, usaGorro, aVenda, itemDe, normalizaUsuario, USUARIO_RE, type Perfil, type Checkin, metaALembrar, textoAcordou, querAviso, ehDono, endpointValido, ofertaAtual, podeResponder, podeRetirar, prateleira, type Sugestao } from "../src/lib/dominio.ts";

let n = 0;
const t = (nome: string, f: () => void) => { f(); n++; console.log("ok", nome); };

// 2026-12-18 é sexta. 09:30 UTC = 06:30 em Brasília.
const em = (dia: string, hm: string) => new Date(new Date(`${dia}T${hm}:00Z`).getTime() + 3 * 3600e3);

t("dia e hora em Brasília", () => {
  assert.equal(dayKey(new Date("2026-12-18T02:59:00Z")), "2026-12-17"); // 23:59 do dia 17
  assert.equal(dayKey(new Date("2026-12-18T03:00:00Z")), "2026-12-18");
  assert.equal(fmtMin(minutosDoDia(new Date("2026-12-18T09:30:00Z"))), "06:30");
});
t("dias da semana", () => {
  assert.equal(weekday("2026-12-18"), 5);
  assert.deepEqual(["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"].map(isDiaBlindavel), [false, false, true, true, false]);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
t("início do dia", () => {
  assert.equal(estadoJanela(em("2026-12-18", "02:59")), "antes");
  assert.equal(estadoJanela(em("2026-12-18", "03:00")), "aberta");
  assert.equal(estadoJanela(em("2026-12-18", "12:59")), "aberta");
  assert.equal(estadoJanela(em("2026-12-18", "13:00")), "aberta"); // sem limite à tarde
  assert.equal(estadoJanela(em("2026-12-18", "23:59")), "aberta");
});

const P = (uid: string, shield = false): Perfil => ({ uid, username: uid, nick: uid, char: "sapo", shield });
const C = (uid: string, day: string, hm: string): Checkin => ({ uid, day, at: em(day, hm) });
const HOJE = "2026-12-21"; // segunda; últimos 7 dias: 15 (ter) a 21 (seg)

t("média só dos dias com check-in, sem mínimo de dias, e vitórias", () => {
  const perfis = [P("ana"), P("bia"), P("caio")];
  const cs = [
    C("ana", "2026-12-21", "06:00"), C("ana", "2026-12-17", "06:30"), C("ana", "2026-12-16", "07:00"),
    C("bia", "2026-12-21", "05:00"), C("bia", "2026-12-17", "08:00"), C("bia", "2026-12-16", "08:00"),
    C("caio", "2026-12-21", "04:00"), C("caio", "2026-12-17", "04:00")
  ];
  const { ranqueados, fora } = ranking(perfis, cs, HOJE, 7);
  assert.deepEqual(ranqueados.map(l => l.perfil.uid), ["caio", "ana", "bia"]); // caio 04:00 (2 dias), ana 06:30, bia 07:00
  assert.equal(fmtMin(ranqueados[1].media), "06:30");
  assert.equal(fmtMin(ranqueados[2].media), "07:00");
  assert.deepEqual(ranqueados.map(l => l.dias), [2, 3, 3]); // a contagem de dias vem junto
  assert.deepEqual(fora, []);
  const v = Object.fromEntries(ranqueados.map(l => [l.perfil.uid, l.vitorias]));
  assert.deepEqual(v, { caio: 2, ana: 1, bia: 0 });
});
t("vitória exige dois contados no dia", () => {
  const perfis = [P("ana"), P("bia")];
  const dias = ["2026-12-21", "2026-12-20"];
  const cs = [C("ana", "2026-12-21", "06:00"), C("bia", "2026-12-21", "05:00"), C("ana", "2026-12-20", "04:00")];
  const venc = vencedoresPorDia(perfis, cs, dias);
  assert.equal(venc.get("2026-12-21"), "bia");
  assert.equal(venc.has("2026-12-20"), false); // sozinha no dia: sem vitória
});
t("escudo: sábado e domingo não contam, nem a favor nem contra", () => {
  const perfis = [P("ana", true), P("bia")];
  const cs = [
    C("ana", "2026-12-21", "06:00"), C("ana", "2026-12-18", "10:00"), C("ana", "2026-12-19", "11:00"), C("ana", "2026-12-20", "12:00"),
    C("bia", "2026-12-18", "05:00"), C("bia", "2026-12-21", "07:00")
  ];
  const l = linhas(perfis, cs, HOJE, 7);
  assert.equal(l[0].dias, 2); // sexta e segunda; sábado e domingo ficam de fora
  assert.equal(fmtMin(l[0].media), "08:00"); // 10h da sexta e 06h da segunda; os 11h e 12h do fim de semana não pioram a média
  assert.equal(l[1].dias, 2);
  const venc = vencedoresPorDia(perfis, cs, ["2026-12-18", "2026-12-19", "2026-12-21"]);
  assert.equal(venc.get("2026-12-18"), "bia"); // sexta conta para os dois
  assert.equal(venc.get("2026-12-19"), undefined); // sábado ninguém contava
  assert.equal(venc.get("2026-12-21"), "ana");
});
t("empate: mesma média, dias e vitórias", () => {
  const perfis = [P("ana"), P("bia"), P("caio")];
  const ds = ["2026-12-21", "2026-12-17", "2026-12-16", "2026-12-15"];
  const cs: Checkin[] = [];
  ds.forEach((d, i) => { cs.push(C("ana", d, i % 2 ? "07:00" : "06:00"), C("bia", d, i % 2 ? "06:00" : "07:00"), C("caio", d, "08:00")); });
  const { ranqueados } = ranking(perfis, cs, HOJE, 7);
  assert.deepEqual(ranqueados.map(l => [l.perfil.uid, l.pos, l.empate]), [["ana", 1, true], ["bia", 1, true], ["caio", 3, false]]);
});
t("quem não registrou no período fica fora, e quem tem 1 dia entra", () => {
  const { ranqueados, fora } = ranking([P("ana"), P("bia")], [C("ana", "2026-12-21", "06:00")], HOJE, 7);
  assert.deepEqual(ranqueados.map(l => [l.perfil.uid, l.dias]), [["ana", 1]]);
  assert.deepEqual(fora.map(l => l.perfil.uid), ["bia"]);
});
t("checkins fora do período não entram", () => {
  const l = linhas([P("ana")], [C("ana", "2026-12-10", "06:00"), C("ana", "2026-12-21", "06:00")], HOJE, 7);
  assert.equal(l[0].dias, 1);
});
t("usuário", () => {
  assert.equal(normalizaUsuario("  Ana.Silva "), "ana.silva");
  assert.ok(USUARIO_RE.test("ana_1"));
  assert.ok(!USUARIO_RE.test("an"));
  assert.ok(!USUARIO_RE.test("ana@x"));
  assert.ok(!USUARIO_RE.test("Ana"));
});

const M = (uid: string, desde: string, hm: string): Meta => ({ uid, desde, min: Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3)) });
t("faixas da meta", () => {
  assert.deepEqual(["04:00", "05:00", "07:00", "07:01", "09:00", "09:01", "11:00", "11:01", "12:00"].map(h => bonusMeta(M("x", "", h).min)), [3, 3, 3, 2, 2, 1, 1, 0, 0]);
});
t("ouro: exemplo do dono (Paulo primeiro, dono em segundo, JP ainda não)", () => {
  const cs = [C("paulo", "2026-12-21", "05:00"), C("dono", "2026-12-21", "06:00")];
  assert.equal(ouroGanho("paulo", cs, []), 2);
  assert.equal(ouroGanho("dono", cs, []), 1);
  assert.equal(ouroGanho("jp", cs, []), 0);
  const d = ouroDosDias("paulo", [...cs, C("jp", "2026-12-21", "09:00")], []);
  assert.deepEqual([d[0].checkin, d[0].depois, d[0].bonus, d[0].total], [1, 2, 0, 3]); // JP acordou depois: Paulo ganha mais 1
});
t("ouro: só conta quem registrou, e a hora exata (empate não é depois)", () => {
  const cs = [C("a", "2026-12-21", "05:00"), C("b", "2026-12-21", "05:00"), C("c", "2026-12-21", "05:01"), C("a", "2026-12-20", "07:00")];
  assert.equal(ouroDosDias("a", cs, []).find(x => x.day === "2026-12-21")!.depois, 1);
  assert.equal(ouroDosDias("c", cs, []).find(x => x.day === "2026-12-21")!.depois, 0);
});
t("ouro: meta cumprida rende bônus pela faixa, no minuto exato", () => {
  const metas = [M("a", "2026-12-01", "06:00")];
  assert.equal(ouroDosDias("a", [C("a", "2026-12-21", "06:00")], metas)[0].bonus, 3);
  const tarde = { uid: "a", day: "2026-12-21", at: new Date(em("2026-12-21", "06:00").getTime() + 59000) }; // 06:00:59 ainda é o minuto 06:00
  assert.equal(ouroDosDias("a", [tarde], metas)[0].bonus, 3);
  assert.equal(ouroDosDias("a", [C("a", "2026-12-21", "06:01")], metas)[0].bonus, 0);
  assert.equal(ouroDosDias("a", [C("a", "2026-12-21", "06:01")], [M("a", "2026-12-01", "08:30")])[0].bonus, 2);
  assert.equal(ouroDosDias("a", [C("a", "2026-12-21", "06:00")], [M("a", "2026-12-01", "12:00")])[0].bonus, 0); // meta frouxa não rende
});
t("meta: hora digitada", () => {
  for (const [txt, min] of [["0630", 390], ["630", 390], ["6:30", 390], ["6h30", 390], ["06:30", 390], ["6", 360], ["06", 360], [" 4:00 ", 240], ["12:00", 720], ["9.15", 555]] as const) assert.equal(parseHora(txt), min, txt);
  for (const txt of ["", "abc", "3:59", "03:00", "12:01", "13:00", "6:60", "6:3", "063", "25"]) assert.equal(parseHora(txt), null, txt);
});
t("meta: tirar a meta vale a partir de `desde` e não rende bônus", () => {
  const metas = [M("a", "2026-12-01", "06:00"), { uid: "a", desde: "2026-12-20", min: SEM_META }];
  assert.equal(metaDoDia(metas, "a", "2026-12-19"), 6 * 60);
  assert.equal(metaDoDia(metas, "a", "2026-12-20"), null);
  assert.deepEqual(ouroDosDias("a", [C("a", "2026-12-21", "05:00")], metas).map(x => [x.meta, x.bateu, x.bonus]), [[null, false, 0]]);
  assert.equal(sequenciaMeta({ uid: "a", shield: false } as Perfil, [C("a", "2026-12-21", "05:00")], metas, "2026-12-21"), 0);
});
t("meta: mudança vale a partir de `desde` e o histórico preserva os dias passados", () => {
  const metas = [M("a", "2026-12-10", "06:00"), M("a", "2026-12-20", "09:30"), M("b", "2026-12-01", "05:00")];
  assert.equal(metaDoDia(metas, "a", "2026-12-09"), null);
  assert.equal(metaDoDia(metas, "a", "2026-12-19"), 6 * 60);
  assert.equal(metaDoDia(metas, "a", "2026-12-20"), 9 * 60 + 30);
  const cs = [C("a", "2026-12-19", "07:00"), C("a", "2026-12-21", "07:00")];
  const d = ouroDosDias("a", cs, metas);
  assert.deepEqual(d.map(x => [x.day, x.bateu, x.bonus]), [["2026-12-21", true, 1], ["2026-12-19", false, 0]]); // no dia 19 a meta ainda era 06:00
});
t("ouro: dia blindado também rende", () => {
  const cs = [C("a", "2026-12-20", "06:00"), C("b", "2026-12-20", "07:00")]; // domingo
  assert.equal(ouroGanho("a", cs, []), 2);
});
t("saldo: ganho menos compras", () => {
  const cs = [C("a", "2026-12-21", "06:00"), C("b", "2026-12-21", "07:00")];
  const compras: Compra[] = [{ id: "1", uid: "a", item: "magicka", preco: 25, at: new Date() }, { id: "2", uid: "b", item: "magicka", preco: 25, at: new Date() }];
  assert.equal(saldoOuro("a", cs, [], []), 2);
  assert.equal(saldoOuro("a", cs, [], compras), -23);
  assert.equal(saldoOuro("b", cs, [], compras.slice(0, 1)), 1);
});
t("sequência da meta: pula o fim de semana blindado, quebra em falta e meta perdida", () => {
  const metas = [M("a", "2026-12-01", "06:00")];
  // 2026-12-21 segunda; 19 e 20 sábado e domingo; 18 sexta
  const bom = (d: string) => C("a", d, "05:30");
  const s = (shield: boolean, cs: Checkin[], hoje = "2026-12-21") => sequenciaMeta(P("a", shield), cs, metas, hoje);
  assert.equal(s(true, [bom("2026-12-18"), bom("2026-12-21")]), 2); // sábado e domingo blindados, sem check-in: não quebram
  assert.equal(s(true, [bom("2026-12-18"), C("a", "2026-12-20", "10:00"), bom("2026-12-21")]), 2); // domingo blindado, mesmo perdido: pulado
  assert.equal(s(false, [bom("2026-12-18"), bom("2026-12-21")]), 1); // sem escudo, o fim de semana vazio quebra
  assert.equal(s(false, [bom("2026-12-18"), bom("2026-12-19"), bom("2026-12-20"), bom("2026-12-21")]), 4);
  assert.equal(s(false, [bom("2026-12-18"), bom("2026-12-20"), bom("2026-12-21")]), 2); // sábado falhou
  assert.equal(s(false, [bom("2026-12-20")], "2026-12-21"), 1); // hoje ainda sem check-in não quebra
  assert.equal(s(false, [C("a", "2026-12-21", "06:30")]), 0); // meta perdida hoje
  assert.equal(s(false, []), 0);
});
t("festival: datas, ranking parado em 23/12 e dias da festa fora das contas", () => {
  assert.deepEqual(["2026-12-23", "2026-12-24", "2027-01-01", "2027-01-02"].map(emFestival), [false, true, true, false]);
  assert.equal(diaDoRanking("2026-12-23"), "2026-12-23");
  assert.equal(diaDoRanking("2026-12-30"), "2026-12-23");
  assert.equal(diaDoRanking("2027-01-02"), "2027-01-02");
  const cs = [C("ana", "2026-12-23", "06:00"), C("ana", "2026-12-28", "04:00"), C("ana", "2027-01-02", "08:00")];
  const durante = ranking([P("ana")], cs, "2026-12-31", 7).ranqueados[0];
  assert.equal(fmtMin(durante.media), "06:00");
  const depois = ranking([P("ana")], cs, "2027-01-02", 30).ranqueados[0];
  assert.equal(depois.dias, 2);
});
t("festival: sequência de metas não quebra, meta cumprida soma", () => {
  const metas: Meta[] = [{ uid: "ana", desde: "2026-12-01", min: 7 * 60 }];
  const cs = [C("ana", "2026-12-22", "06:00"), C("ana", "2026-12-23", "06:00"), C("ana", "2026-12-25", "06:00"), C("ana", "2026-12-26", "11:00"), C("ana", "2027-01-02", "06:00")];
  assert.equal(sequenciaMeta(P("ana"), cs, metas, "2026-12-27"), 3);
  assert.equal(sequenciaMeta(P("ana"), cs, metas, "2027-01-02"), 4);
});
t("Yeti: dano pela hora, vida por pessoa ativa, prêmio de 15 num dia só", () => {
  assert.deepEqual(["07:00", "07:01", "09:00", "09:01", "12:00", "12:01"].map(h => danoDe(em("2026-12-24", h))), [30, 25, 25, 20, 20, 15]);
  const base = [C("ana", "2026-12-10", "06:00"), C("ana", "2026-12-11", "06:00"), C("bia", "2026-12-22", "06:00"), C("bia", "2026-12-23", "06:00"), C("avulso", "2026-12-19", "06:00"), C("velho", "2026-12-08", "06:00"), C("velho", "2026-12-09", "06:00")];
  assert.equal(yeti(base).max, 160);
  const golpes = Array.from({ length: 4 }, (_, i) => [C("ana", `2026-12-${24 + i}`, "06:00"), C("bia", `2026-12-${24 + i}`, "06:00")]).flat();
  const y = yeti([...base, ...golpes]);
  assert.deepEqual([y.hp, y.caiuEm], [0, "2026-12-26"]);
  assert.equal(trofeuDeGelo("ana", y), true);
  assert.equal(trofeuDeGelo("velho", y), false);
  const ouro = ouroDosDias("ana", [...base, ...golpes], []);
  assert.deepEqual(ouro.filter(d => d.chefe).map(d => [d.day, d.chefe]), [["2026-12-26", 15]]);
  assert.equal(yeti(base).hp, 160);
});
t("presente: 1 a 5 só na festa, sempre o mesmo, e conta no ouro", () => {
  const vistos = new Set<number>();
  for (let i = 0; i < 200; i++) vistos.add(presenteDe(`u${i}`, "2026-12-25"));
  assert.deepEqual([...vistos].sort(), [1, 2, 3, 4, 5]);
  assert.equal(presenteDe("ana", "2026-12-25"), presenteDe("ana", "2026-12-25"));
  assert.equal(presenteDe("ana", "2026-12-23"), 0);
  const d = ouroDosDias("ana", [C("ana", "2026-12-25", "06:00")], [])[0];
  assert.equal(d.total, 1 + d.presente + d.chefe);
});
t("Primeiro Sol: só 01/01 antes do meio-dia", () => {
  assert.equal(primeiroSol("ana", [C("ana", "2027-01-01", "11:59")]), true);
  assert.equal(primeiroSol("ana", [C("ana", "2027-01-01", "12:00")]), false);
  assert.equal(primeiroSol("ana", [C("ana", "2026-12-31", "06:00")]), false);
});
t("gorro: 10 de ouro, só na festa, fica para sempre e dá para tirar", () => {
  const g = itemDe("gorro")!;
  assert.equal(g.preco, 10);
  assert.deepEqual(["2026-12-23", "2026-12-24", "2027-01-01", "2027-01-02"].map(d => aVenda(g, d)), [false, true, true, false]);
  const compras: Compra[] = [{ id: "ana_gorro", uid: "ana", item: "gorro", preco: 10, at: new Date() }];
  assert.equal(temGorro("ana", compras), true);
  assert.equal(usaGorro(P("ana"), compras), true);
  assert.equal(usaGorro({ ...P("ana"), gorro: false }, compras), false);
  assert.equal(usaGorro(P("bia"), compras), false);
});

t("lembrete: na hora da meta, sem check-in, fora dos dias blindados", () => {
  const metas: Meta[] = [{ uid: "ana", desde: "2026-12-01", min: 360 }];
  const l = (dia: string, hm: string, cs: Checkin[] = [], shield = false) => metaALembrar({ uid: "ana", shield }, metas, cs, em(dia, hm));
  assert.equal(l("2026-12-18", "05:59"), null);
  assert.equal(l("2026-12-18", "06:00"), 360);
  assert.equal(l("2026-12-18", "07:29"), 360);
  assert.equal(l("2026-12-18", "07:30"), null);
  assert.equal(l("2026-12-18", "06:05", [C("ana", "2026-12-18", "05:50")]), null);
  assert.equal(l("2026-12-18", "06:05", [C("bia", "2026-12-18", "05:50")]), 360);
  assert.equal(l("2026-12-19", "06:05", [], true), null); // sábado blindado
  assert.equal(l("2026-12-19", "06:05"), 360);
  assert.equal(metaALembrar({ uid: "bia", shield: false }, metas, [], em("2026-12-18", "06:00")), null);
});
t("texto de quem acordou: Yeti só na festa e enquanto de pé", () => {
  const fora = C("ana", "2026-12-18", "06:42");
  assert.equal(textoAcordou("Paulo", fora, [fora]), "Paulo acordou às 06:42");
  const festa = C("ana", "2026-12-25", "06:42");
  assert.equal(textoAcordou("Paulo", festa, [festa]), "Paulo acordou às 06:42 e tirou 30 do Yeti");
  // Sem ninguém ativo o Yeti tem 80 de vida: três golpes de 30 o derrubam, o quarto não tira nada.
  const golpes = ["24", "25", "26", "27"].map(d => C("bia", `2026-12-${d}`, "05:00"));
  assert.equal(textoAcordou("Bia", golpes[2], golpes), "Bia acordou às 05:00 e tirou 30 do Yeti");
  assert.equal(textoAcordou("Bia", golpes[3], golpes), "Bia acordou às 05:00");
  const sol = C("ana", "2027-01-01", "08:10");
  assert.equal(textoAcordou("Paulo", sol, [sol]), "Paulo acordou às 08:10 e ganhou o Primeiro Sol de 2027");
});
t("avisos: preferências, dono e endereços aceitos", () => {
  assert.equal(querAviso({}, "meta"), true);
  assert.equal(querAviso({ avisos: { meta: false } }, "meta"), false);
  assert.equal(ehDono("a", "b,a"), true);
  assert.equal(ehDono("a", undefined), false);
  assert.equal(ehDono("", ""), false);
  assert.equal(endpointValido("https://fcm.googleapis.com/fcm/send/x"), true);
  assert.equal(endpointValido("https://web.push.apple.com/x"), true);
  assert.equal(endpointValido("https://updates.push.services.mozilla.com/wpush/v2/x"), true);
  assert.equal(endpointValido("https://jmt17.google.com/fcm/send/x"), true);
  assert.equal(endpointValido("https://mail.google.com/x"), false);
  assert.equal(endpointValido("https://evil.com/fcm.googleapis.com/x"), false);
  assert.equal(endpointValido("http://fcm.googleapis.com/x"), false);
});
t("mural: quem responde, quem retira e o que vai para a prateleira", () => {
  const s: Sugestao = { id: "s1", uid: "ana", nome: "Café", detalhe: "", ofertas: [{ uid: "ana", preco: 30, recado: "" }, { uid: "bia", preco: 15, recado: "vale 15" }], at: new Date() };
  assert.equal(ofertaAtual(s).preco, 15);
  assert.deepEqual(["ana", "bia", "caio"].map(u => podeResponder(s, u)), [true, false, true]);
  assert.deepEqual(["ana", "bia"].map(u => podeRetirar(s, u)), [true, false]);
  assert.equal(itemDe("s1", [s]), undefined);
  assert.equal(prateleira([s], "2026-12-20").some(p => p.id === "s1"), false);
  const aceita = { ...s, aceitaPor: "ana" };
  assert.deepEqual([podeResponder(aceita, "caio"), podeRetirar(aceita, "ana")], [false, false]);
  assert.deepEqual(prateleira([aceita], "2026-12-20").map(p => p.id), ["magicka", "s1"]);
  assert.deepEqual(prateleira([aceita], "2026-12-25").map(p => p.id), ["gorro", "magicka", "s1"]);
  assert.deepEqual(itemDe("s1", [aceita]), { id: "s1", nome: "Café", texto: "", preco: 15, sugestao: { autor: "ana", recado: "vale 15" } });
  assert.equal(itemDe("magicka", [{ ...aceita, id: "magicka" }])!.preco, 25);
});

console.log(`${n} grupos de teste passaram`);
