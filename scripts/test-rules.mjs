// Teste das regras do Firestore (firestore.rules) no emulador, falando com a API REST dele. Rode com `npm run rules:test` (precisa de Java). Com REGRAS=<arquivo> testa outro arquivo (ex.: o firestore.rules do LastSet já com o bloco do Acordei).
// Nunca toca no Firebase de verdade: sem o emulador, o script nem começa.
// O relógio do emulador é o real, então o início do dia (a partir das 03:00) é trocado no texto das regras: `true` (sempre aberto) ou `false` (sempre fechado).
import fs from "node:fs";

const HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!HOST) { console.error("Rode pelo emulador: npm run rules:test"); process.exit(1); }
const PROJECT = process.env.GCLOUD_PROJECT || "demo-acordei";
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const BASE = `http://${HOST}/v1/${ROOT}`;

const JANELA = "return h >= 3;";
const FESTA = /return request\.time >= timestamp\.date\(2026, 12, 24\)[^;]*;/;
const fonte = fs.readFileSync(process.env.REGRAS ?? "firestore.rules", "utf8");
if (!FESTA.test(fonte)) { console.error("A janela da festa mudou em firestore.rules; ajuste FESTA no teste."); process.exit(1); }
if (!fonte.includes(JANELA)) { console.error("A condição da janela mudou em firestore.rules; ajuste JANELA no teste."); process.exit(1); }
async function regras(janela, festa = false) {
  const r = await fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}:securityRules`, {
    method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: fonte.replace(JANELA, `return ${janela};`).replace(FESTA, `return ${festa};`) }] } })
  });
  if (!r.ok) throw new Error(`Não carregou as regras: ${await r.text()}`);
}

const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
/** Token sem assinatura, que o emulador aceita. "owner" passa por cima das regras. O e-mail segue o do app: <usuario>@acordei.local. */
const token = (uid, email) => uid === "owner" ? "owner" : `${b64({ alg: "none", typ: "JWT" })}.${b64({
  iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, sub: uid, user_id: uid, email: email ?? `${uid}@acordei.local`,
  iat: 1, exp: 9999999999, auth_time: 1, firebase: { sign_in_provider: "password", identities: {} }
})}.`;
const headers = (uid, email) => ({ "content-type": "application/json", ...(uid ? { authorization: `Bearer ${token(uid, email)}` } : {}) });

const enc = v => v === null ? { nullValue: null }
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } }
  : typeof v === "string" ? { stringValue: v }
  : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : v instanceof Date ? { timestampValue: v.toISOString() }
  : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
const fields = o => enc(o).mapValue.fields;

const set = (path, data, agora = []) => ({ update: { name: `${ROOT}/${path}`, fields: fields(data) }, ...(agora.length ? { updateTransforms: agora.map(f => ({ fieldPath: f, setToServerValue: "REQUEST_TIME" })) } : {}) });
const patch = (path, data, mask) => ({ update: { name: `${ROOT}/${path}`, fields: fields(data) }, updateMask: { fieldPaths: mask } });
const del = path => ({ delete: `${ROOT}/${path}` });

async function status(res) {
  if (res.ok) return "ok";
  if (res.status === 403) return "denied";
  throw new Error(`Resposta inesperada ${res.status}: ${await res.text()}`);
}
const commit = (uid, ...writes) => fetch(`${BASE}:commit`, { method: "POST", headers: headers(uid), body: JSON.stringify({ writes }) }).then(status);
const commitE = (uid, email, ...writes) => fetch(`${BASE}:commit`, { method: "POST", headers: headers(uid, email), body: JSON.stringify({ writes }) }).then(status);
const read = (uid, path, email) => fetch(`${BASE}/${path}`, { headers: headers(uid, email) }).then(r => r.status === 404 ? "ok" : status(r));
const reset = () => fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });

let pass = 0; const fails = [];
async function expect(want, label, p) { const got = await p; if (got === want) pass++; else fails.push(`${label}: esperava ${want}, veio ${got}`); }
const ok = (l, p) => expect("ok", l, p);
const no = (l, p) => expect("denied", l, p);

// Dia de Brasília (UTC-3) agora, como as regras calculam.
const local = new Date(Date.now() - 3 * 3600e3);
const dia = local.toISOString().slice(0, 10);
const ontem = new Date(local.getTime() - 86400e3).toISOString().slice(0, 10);
const perfil = (u, extra = {}) => ({ username: u, nick: u.toUpperCase(), char: "sapo", shield: false, grupo: "global", ...extra });
/** O que o app faz na primeira entrada: reserva do usuário e perfil na mesma gravação. */
const cadastro = (uid, extra) => commit(uid, set(`acordei_usernames/${uid}`, { uid }), set(`acordei_users/${uid}`, perfil(uid, extra), ["createdAt"]));
const acordei = (uid, d = dia, extra = {}) => commit(uid, set(`acordei_checkins/${uid}_${d}`, { uid, day: d, ...extra }, ["at"]));

await regras(true);

// ---------- Perfil e usuário ----------
await ok("cadastro: reserva + perfil", cadastro("ana"));
await no("cadastro: nome já reservado (e perfil de outra pessoa)", commit("ana2", set("acordei_usernames/ana", { uid: "ana2" }), set("acordei_users/ana2", perfil("ana2"), ["createdAt"])));
await no("cadastro: perfil sem a reserva", commit("bia", set("acordei_users/bia", perfil("bia"), ["createdAt"])));
await no("cadastro: reserva de nome que não é o do e-mail", commit("bia", set("acordei_usernames/outro", { uid: "bia" }), set("acordei_users/bia", perfil("bia"), ["createdAt"])));
await no("cadastro: perfil com username diferente do e-mail", commit("bia", set("acordei_usernames/bia", { uid: "bia" }), set("acordei_users/bia", perfil("bia", { username: "ana" }), ["createdAt"])));
await no("cadastro: personagem inexistente", commit("bia", set("acordei_usernames/bia", { uid: "bia" }), set("acordei_users/bia", perfil("bia", { char: "dragao" }), ["createdAt"])));
await no("cadastro: apelido de 1 letra", commit("bia", set("acordei_usernames/bia", { uid: "bia" }), set("acordei_users/bia", perfil("bia", { nick: "B" }), ["createdAt"])));
await no("cadastro: apelido de 21 letras", commit("bia", set("acordei_usernames/bia", { uid: "bia" }), set("acordei_users/bia", perfil("bia", { nick: "x".repeat(21) }), ["createdAt"])));
await no("cadastro: grupo diferente de global", commit("bia", set("acordei_usernames/bia", { uid: "bia" }), set("acordei_users/bia", perfil("bia", { grupo: "outro" }), ["createdAt"])));
await no("cadastro: campo extra", commit("bia", set("acordei_usernames/bia", { uid: "bia" }), set("acordei_users/bia", perfil("bia", { admin: true }), ["createdAt"])));
await no("cadastro: createdAt de mentira", commit("bia", set("acordei_usernames/bia", { uid: "bia" }), set("acordei_users/bia", { ...perfil("bia"), createdAt: new Date("2020-01-01") })));
await no("cadastro: e-mail de fora do app", commitE("gma", "gma@gmail.com", set("acordei_usernames/gma", { uid: "gma" }), set("acordei_users/gma", perfil("gma"), ["createdAt"])));
await ok("cadastro: a Bia (cadastro limpo)", cadastro("bia"));
await ok("perfil: trocar apelido", commit("ana", patch("acordei_users/ana", { nick: "Aninha" }, ["nick"])));
await ok("perfil: trocar personagem", commit("ana", patch("acordei_users/ana", { char: "lagarto" }, ["char"])));
await ok("perfil: personagem novo (goblin)", commit("ana", patch("acordei_users/ana", { char: "goblin" }, ["char"])));
await ok("perfil: ligar o escudo", commit("ana", patch("acordei_users/ana", { shield: true }, ["shield"])));
await no("perfil: escudo não booleano", commit("ana", patch("acordei_users/ana", { shield: "sim" }, ["shield"])));
await no("perfil: trocar username", commit("ana", patch("acordei_users/ana", { username: "bia" }, ["username"])));
await no("perfil: mexer no perfil de outra pessoa", commit("bia", patch("acordei_users/ana", { nick: "Hack" }, ["nick"])));
await no("perfil: apagar o próprio", commit("ana", del("acordei_users/ana")));
await no("reserva: alterar", commit("ana", set("acordei_usernames/ana", { uid: "bia" })));
await no("reserva: apagar", commit("ana", del("acordei_usernames/ana")));
await ok("perfis: leitura logada", read("bia", "acordei_users/ana"));
await no("perfis: leitura sem login", read(null, "acordei_users/ana"));
await no("perfis: leitura com e-mail de fora do app", read("gma", "acordei_users/ana", "gma@gmail.com"));

// ---------- Check-in ----------
await ok("check-in de hoje", acordei("ana"));
await ok("check-in da Bia", acordei("bia"));
await no("check-in repetido no dia", acordei("ana"));
await no("check-in de ontem", acordei("bia", ontem));
await no("check-in no nome de outra pessoa", commit("bia", set(`acordei_checkins/ana_${dia}x`, { uid: "ana", day: dia }, ["at"])));
await no("check-in com uid de outra pessoa", commit("bia", set(`acordei_checkins/bia_${dia}`, { uid: "ana", day: dia }, ["at"])));
await no("check-in sem perfil", acordei("caio"));
await reset(); await cadastro("ana"); await cadastro("bia");
await no("check-in com hora digitada", commit("ana", set(`acordei_checkins/ana_${dia}`, { uid: "ana", day: dia, at: new Date(Date.now() - 3600e3) })));
await no("check-in com campo extra", acordei("ana", dia, { min: 1 }));
await no("check-in com id fora do padrão", commit("ana", set(`acordei_checkins/qualquer`, { uid: "ana", day: dia }, ["at"])));
await ok("check-in válido depois dos negados", acordei("ana"));
await no("editar o check-in", commit("ana", patch(`acordei_checkins/ana_${dia}`, { day: ontem }, ["day"])));
await no("apagar o check-in de outra pessoa", commit("bia", del(`acordei_checkins/ana_${dia}`)));
await ok("desfazer o próprio check-in logo depois", commit("ana", del(`acordei_checkins/ana_${dia}`)));
await ok("registrar de novo depois de desfazer", acordei("ana"));
await ok("leitura dos check-ins", read("bia", `acordei_checkins/ana_${dia}`));
await no("leitura dos check-ins sem login", read(null, `acordei_checkins/ana_${dia}`));
// Check-in antigo (criado pelo dono do projeto, que passa por cima das regras): passou dos 5 minutos, não desfaz mais.
await commit("owner", set(`acordei_checkins/bia_${ontem}`, { uid: "bia", day: ontem, at: new Date(Date.now() - 10 * 60e3) }));
await no("desfazer depois de 5 minutos", commit("bia", del(`acordei_checkins/bia_${ontem}`)));
await commit("owner", set(`acordei_checkins/bia_2020-01-01`, { uid: "bia", day: "2020-01-01", at: new Date(Date.now() - 10 * 60e3) }));
await ok("desfazer dentro de 5 minutos (check-in recém-criado pelo dono)", commit("owner", set(`acordei_checkins/bia_x`, { uid: "bia", day: dia, at: new Date(Date.now() - 60e3) })));
await ok("desfazer recente", commit("bia", del(`acordei_checkins/bia_x`)));

// ---------- Metas ----------
const amanha = new Date(local.getTime() + 86400e3).toISOString().slice(0, 10);
const depoisDeAmanha = new Date(local.getTime() + 2 * 86400e3).toISOString().slice(0, 10);
const meta = (uid, d = amanha, min = 360, extra = {}) => commit(uid, set(`acordei_metas/${uid}_${d}`, { uid, desde: d, min, ...extra }));
await ok("meta: para amanhã", meta("ana"));
await ok("meta: trocar a de amanhã antes da virada", meta("ana", amanha, 420));
await ok("meta: 03:00 (limite de baixo)", meta("ana", amanha, 180));
await ok("meta: 23:59 (limite de cima)", meta("ana", amanha, 1439));
await no("meta: para hoje (ficaria valendo sobre quem já acordou)", meta("ana", dia));
await no("meta: para ontem", meta("ana", ontem));
await no("meta: para depois de amanhã", meta("ana", depoisDeAmanha));
await ok("meta: tirar a meta (0)", meta("ana", amanha, 0));
await no("meta: valor negativo", meta("ana", amanha, -1));
await no("meta: antes das 03:00", meta("ana", amanha, 179));
await no("meta: depois das 23:59", meta("ana", amanha, 1440));
await no("meta: hora quebrada", meta("ana", amanha, 360.5));
await no("meta: hora como texto", meta("ana", amanha, "06:00"));
await no("meta: campo extra", meta("ana", amanha, 360, { bonus: 9 }));
await no("meta: id de outra pessoa", commit("bia", set(`acordei_metas/ana_${amanha}`, { uid: "bia", desde: amanha, min: 360 })));
await no("meta: uid de outra pessoa", commit("bia", set(`acordei_metas/bia_${amanha}`, { uid: "ana", desde: amanha, min: 360 })));
await no("meta: id fora do padrão", commit("ana", set("acordei_metas/qualquer", { uid: "ana", desde: amanha, min: 360 })));
await no("meta: sem perfil", meta("caio"));
await no("meta: apagar", commit("ana", del(`acordei_metas/ana_${amanha}`)));
await ok("metas: leitura logada", read("bia", `acordei_metas/ana_${amanha}`));
await no("metas: leitura sem login", read(null, `acordei_metas/ana_${amanha}`));

// ---------- Mercador ----------
const compra = (uid, extra = {}, id = "c1", agora = ["at"]) => commit(uid, set(`acordei_compras/${id}`, { uid, item: "magicka", preco: 25, ...extra }, agora));
await ok("compra: Noite de Magicka pelo preço do catálogo", compra("ana"));
await ok("compra: a mesma pessoa pode comprar de novo", compra("ana", {}, "c2"));
await no("compra: preço menor que o do catálogo", compra("bia", { preco: 1 }, "c3"));
await no("compra: preço maior que o do catálogo", compra("bia", { preco: 30 }, "c3"));
await no("compra: item fora do catálogo", compra("bia", { item: "espada" }, "c3"));
await no("compra: em nome de outra pessoa", commit("bia", set("acordei_compras/c3", { uid: "ana", item: "magicka", preco: 25 }, ["at"])));
await no("compra: hora digitada", commit("bia", set("acordei_compras/c3", { uid: "bia", item: "magicka", preco: 25, at: new Date(Date.now() - 3600e3) })));
await no("compra: campo extra", compra("bia", { desconto: 25 }, "c3"));
await no("compra: sem perfil", compra("caio", {}, "c3"));
await no("compra: editar", commit("ana", patch("acordei_compras/c1", { preco: 0 }, ["preco"])));
await no("compra: desfazer", commit("ana", del("acordei_compras/c1")));
await ok("compras: leitura logada", read("bia", "acordei_compras/c1"));
await no("compras: leitura sem login", read(null, "acordei_compras/c1"));

// ---------- Mural: sugestões ----------
const oferta = (uid, preco = 30, recado = "") => ({ uid, preco, recado });
const sugestao = (uid, id, extra = {}, agora = ["at"]) => commit(uid, set(`acordei_sugestoes/${id}`, { uid, nome: "Café na padaria", detalhe: "", ofertas: [oferta(uid)], ...extra }, agora));
const contra = (uid, id, ofertas) => commit(uid, patch(`acordei_sugestoes/${id}`, { ofertas }, ["ofertas"]));
const aceite = (uid, id, na, por = uid, extra = {}) => commit(uid, patch(`acordei_sugestoes/${id}`, { aceitaPor: por, aceitaNa: na, ...extra }, ["aceitaPor", "aceitaNa", ...Object.keys(extra)]));
const doMural = (uid, item, preco, id) => compra(uid, { item, preco }, id);
await ok("mural: sugerir", sugestao("ana", "s1"));
await no("mural: em nome de outra pessoa", sugestao("bia", "s2", { uid: "ana" }));
await no("mural: sem perfil", sugestao("caio", "s2"));
await no("mural: preço 0", sugestao("ana", "s2", { ofertas: [oferta("ana", 0)] }));
await no("mural: preço 201", sugestao("ana", "s2", { ofertas: [oferta("ana", 201)] }));
await no("mural: preço quebrado", sugestao("ana", "s2", { ofertas: [oferta("ana", 1.5)] }));
await no("mural: nome de 1 letra", sugestao("ana", "s2", { nome: "x" }));
await no("mural: nome de 31 letras", sugestao("ana", "s2", { nome: "x".repeat(31) }));
await no("mural: detalhe de 61 letras", sugestao("ana", "s2", { detalhe: "x".repeat(61) }));
await no("mural: já nasce aceita", sugestao("ana", "s2", { aceitaPor: "bia" }));
await no("mural: oferta em nome de outra pessoa", sugestao("ana", "s2", { ofertas: [oferta("bia")] }));
await no("mural: hora digitada", sugestao("ana", "s2", { at: new Date() }, []));
await no("mural: comprar antes do aceite", doMural("bia", "s1", 30, "m1"));
await no("mural: aceitar a própria", aceite("ana", "s1", 1));
await no("mural: contrapor a própria", contra("ana", "s1", [oferta("ana"), oferta("ana", 10)]));
await no("mural: contrapor apagando o histórico", contra("bia", "s1", [oferta("bia", 15)]));
await no("mural: contrapor mudando o histórico", contra("bia", "s1", [oferta("ana", 1), oferta("bia", 15)]));
await no("mural: contraproposta em nome de outra pessoa", contra("bia", "s1", [oferta("ana"), oferta("ana", 15)]));
await no("mural: recado de 41 letras", contra("bia", "s1", [oferta("ana"), oferta("bia", 15, "x".repeat(41))]));
await ok("mural: contraproposta com recado", contra("bia", "s1", [oferta("ana"), oferta("bia", 15, "vale 15")]));
await no("mural: quem contrapôs não aceita", aceite("bia", "s1", 2));
await no("mural: aceitar oferta que já mudou", aceite("ana", "s1", 1));
await no("mural: aceitar em nome de outra pessoa", aceite("ana", "s1", 2, "bia"));
await no("mural: aceitar mudando o nome", aceite("ana", "s1", 2, "ana", { nome: "Outra" }));
await ok("mural: quem sugeriu contrapõe de volta", contra("ana", "s1", [oferta("ana"), oferta("bia", 15, "vale 15"), oferta("ana", 20)]));
await ok("mural: a outra pessoa aceita", aceite("bia", "s1", 3));
await no("mural: aceitar de novo", aceite("bia", "s1", 3));
await no("mural: contrapor depois do aceite", contra("bia", "s1", [oferta("ana"), oferta("bia", 15, "vale 15"), oferta("ana", 20), oferta("bia", 1)]));
await no("mural: retirar depois do aceite", commit("ana", del("acordei_sugestoes/s1")));
await no("mural: comprar por preço antigo", doMural("bia", "s1", 30, "m1"));
await ok("mural: comprar pelo preço aceito", doMural("bia", "s1", 20, "m1"));
await ok("mural: quem sugeriu também compra, quantas vezes quiser", doMural("ana", "s1", 20, "m2"));
await ok("mural: comprar de novo", doMural("ana", "s1", 20, "m3"));
await sugestao("ana", "s3");
await no("mural: retirar a de outra pessoa", commit("bia", del("acordei_sugestoes/s3")));
await ok("mural: retirar a própria", commit("ana", del("acordei_sugestoes/s3")));
await sugestao("ana", "magicka", { ofertas: [oferta("ana", 1)] });
await aceite("bia", "magicka", 1);
await no("mural: sugestão com id do catálogo não muda o preço", doMural("bia", "magicka", 1, "m4"));
await ok("mural: leitura logada", read("bia", "acordei_sugestoes/s1"));
await no("mural: leitura sem login", read(null, "acordei_sugestoes/s1"));

// ---------- Festival: gorro, personagens novos, toggle ----------
for (const char of ["escudeiro", "feiticeira", "cavaleiro", "arqueira", "domador", "esqueleto"]) await ok(`perfil: ${char}`, commit("ana", patch("acordei_users/ana", { char }, ["char"])));
await ok("perfil: tirar o gorro", commit("ana", patch("acordei_users/ana", { gorro: false }, ["gorro"])));
await ok("perfil: pôr o gorro", commit("ana", patch("acordei_users/ana", { gorro: true }, ["gorro"])));
await no("perfil: gorro não booleano", commit("ana", patch("acordei_users/ana", { gorro: "sim" }, ["gorro"])));
const gorro = (uid, extra = {}, id = `${uid}_gorro`) => compra(uid, { item: "gorro", preco: 10, ...extra }, id);
await regras(true, false);
await no("gorro: fora da festa", gorro("ana"));
await regras(true, true);
await no("gorro: preço errado", gorro("ana", { preco: 25 }));
await no("gorro: id livre (compraria duas vezes)", gorro("ana", {}, "g9"));
await no("gorro: id de outra pessoa", gorro("bia", {}, "ana_gorro"));
await ok("gorro: comprar na festa", gorro("ana"));
await no("gorro: comprar de novo", gorro("ana"));
await ok("compra: Magicka continua na festa", compra("ana", {}, "c9"));
await regras(true);

// ---------- Avisos ----------
const ROBO = "slr3ZMFFCNVg8ywSzOzzY7gOtuw1", EMAIL_ROBO = "wakestone.robo@acordei.local";
const hash = "a".repeat(64);
const inscricao = (uid, extra = {}, id = `${uid}_${hash}`, agora = ["at"]) => commit(uid, set(`acordei_push/${id}`, { uid, endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh: "chave", auth: "segredo", ...extra }, agora));
await ok("push: inscrever o próprio aparelho", inscricao("ana"));
await ok("push: regravar o mesmo aparelho", inscricao("ana", { auth: "outro" }));
await ok("push: endereço da Apple", inscricao("ana", { endpoint: "https://web.push.apple.com/QG" }, `ana_${"b".repeat(64)}`));
await ok("push: endereço do Chromium e do Chrome Beta", inscricao("ana", { endpoint: "https://jmt17.google.com/fcm/send/abc" }));
await no("push: outro endereço do google.com", inscricao("ana", { endpoint: "https://mail.google.com/x" }));
await no("push: endereço de fora dos serviços de push", inscricao("ana", { endpoint: "https://exemplo.com/x" }));
await no("push: domínio parecido", inscricao("ana", { endpoint: "https://evilfcm.googleapis.com.br/x" }));
await no("push: sem https", inscricao("ana", { endpoint: "http://fcm.googleapis.com/x" }));
await no("push: id de outra pessoa", inscricao("bia", {}, `ana_${hash}`));
await no("push: uid de outra pessoa", commit("bia", set(`acordei_push/bia_${hash}`, { uid: "ana", endpoint: "https://fcm.googleapis.com/a", p256dh: "c", auth: "s" }, ["at"])));
await no("push: id livre", inscricao("ana", {}, "qualquer"));
await no("push: campo extra", inscricao("ana", { x: 1 }));
await ok("push: ler a própria", read("ana", `acordei_push/ana_${hash}`));
await no("push: ler a de outra pessoa", read("bia", `acordei_push/ana_${hash}`));
await no("push: listar todas", read("bia", "acordei_push"));
await ok("push: o servidor lista", read(ROBO, "acordei_push", EMAIL_ROBO));
await no("push: apagar a de outra pessoa", commit("bia", del(`acordei_push/ana_${hash}`)));
await ok("push: apagar a própria", commit("ana", del(`acordei_push/ana_${hash}`)));
await ok("push: o servidor apaga a morta", commitE(ROBO, EMAIL_ROBO, del(`acordei_push/ana_${"b".repeat(64)}`)));
await ok("marca: o servidor cria", commitE(ROBO, EMAIL_ROBO, set("acordei_avisos/m1", { at: new Date() })));
await no("marca: o servidor não edita", commitE(ROBO, EMAIL_ROBO, patch("acordei_avisos/m1", { at: new Date() }, ["at"])));
await no("marca: pessoa não cria", commit("ana", set("acordei_avisos/m2", { at: new Date() })));
await no("marca: pessoa não lê", read("ana", "acordei_avisos/m1"));
await ok("perfil: desligar um aviso", commit("ana", patch("acordei_users/ana", { avisos: { meta: false } }, ["avisos.meta"])));
await ok("perfil: ligar e desligar vários", commit("ana", patch("acordei_users/ana", { avisos: { acordou: true, festa: false } }, ["avisos.acordou", "avisos.festa"])));
await no("perfil: aviso não booleano", commit("ana", patch("acordei_users/ana", { avisos: { meta: "não" } }, ["avisos.meta"])));
await no("perfil: tipo de aviso desconhecido", commit("ana", patch("acordei_users/ana", { avisos: { spam: true } }, ["avisos.spam"])));

// ---------- Início do dia ----------
await regras(false);
await reset(); await commit("owner", set("acordei_users/ana", { ...perfil("ana"), createdAt: new Date() }));
await no("check-in antes das 03:00", acordei("ana"));
await regras(true);
await ok("check-in com a janela aberta", acordei("ana"));

if (fails.length) { console.error(`${fails.length} falha(s):\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log(`${pass} verificações das regras passaram`);
