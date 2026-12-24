// Dados de demonstração nos emuladores locais (nunca no Firebase de verdade). Passo a passo em docs/desenvolvimento.md.
//   terminal 1: npx firebase-tools emulators:start --only auth,firestore --project demo-acordei
//   terminal 2: node scripts/demo.mjs && npm run dev:demo
import fs from "node:fs";
const PROJECT = "demo-acordei";
const FS = "127.0.0.1:8080", AUTH = "127.0.0.1:9099";
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;

// Início do dia sempre aberto nas regras do emulador, para poder testar antes das 03:00.
const fonte = fs.readFileSync("firestore.rules", "utf8").replace("return h >= 3;", "return true;");
await fetch(`http://${FS}/emulator/v1/projects/${PROJECT}:securityRules`, { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: fonte }] } }) });
await fetch(`http://${FS}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });

const enc = v => Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : typeof v === "number" ? { integerValue: String(v) } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v } : v instanceof Date ? { timestampValue: v.toISOString() } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
const grava = (path, data) => fetch(`http://${FS}/v1/${ROOT}/${path}`, { method: "PATCH", headers: { authorization: "Bearer owner", "content-type": "application/json" }, body: JSON.stringify({ fields: enc(data).mapValue.fields }) });

const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const soma = (d, n) => new Date(new Date(`${d}T12:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);
const em = (d, hm) => new Date(`${d}T${String(Number(hm.slice(0, 2)) + 3).padStart(2, "0")}:${hm.slice(3)}:00Z`);

const GENTE = [
  { u: "salvador", nick: "Salva", char: "sapo", shield: false, hm: null },
  { u: "marina", nick: "Mari", char: "louva", shield: false, hm: "05:12" },
  { u: "pedro", nick: "Pedrão", char: "lagarto", shield: true, hm: "06:03" },
  { u: "joana", nick: "Jô", char: "tartaruga", shield: false, hm: "06:41" },
  { u: "caio", nick: "Caio", char: "sapo", shield: false, hm: null }
];
// Horário habitual de cada um, com uma variação por dia
const BASE = { marina: 5 * 60 + 20, pedro: 6 * 60 + 10, joana: 6 * 60 + 50, salvador: 6 * 60 + 35, caio: 7 * 60 + 30 };
const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;

for (const g of GENTE) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `${g.u}@acordei.local`, password: "123456" }) });
  const { localId } = await r.json();
  await grava(`acordei_usernames/${g.u}`, { uid: localId });
  await grava(`acordei_users/${localId}`, { username: g.u, nick: g.nick, char: g.char, shield: g.shield, grupo: "global", createdAt: new Date() });
  for (let i = 1; i <= 14; i++) {
    const d = soma(hoje, -i);
    if (g.u === "caio" && i > 2) continue; // Caio é novo: poucos dias
    if (g.u === "salvador" && i % 5 === 0) continue; // faltou alguns dias
    const wobble = ((i * 7 + g.u.length * 3) % 25) - 8;
    await grava(`acordei_checkins/${localId}_${d}`, { uid: localId, day: d, at: em(d, hm(BASE[g.u] + wobble)) });
  }
  if (g.hm) await grava(`acordei_checkins/${localId}_${hoje}`, { uid: localId, day: hoje, at: em(hoje, g.hm) });
}
// Metas de algumas pessoas (valendo desde ontem, para o dia de hoje já contar) e uma compra de exemplo
const ids = {};
for (const g of GENTE) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `${g.u}@acordei.local`, password: "123456", returnSecureToken: true }) });
  ids[g.u] = (await r.json()).localId;
}
const num = v => ({ integerValue: String(v) });
const gravaMeta = (u, min) => fetch(`http://${FS}/v1/${ROOT}/acordei_metas/${ids[u]}_${soma(hoje, -14)}`, { method: "PATCH", headers: { authorization: "Bearer owner", "content-type": "application/json" }, body: JSON.stringify({ fields: { uid: { stringValue: ids[u] }, desde: { stringValue: soma(hoje, -14) }, min: num(min) } }) });
await gravaMeta("salvador", 6 * 60 + 40); await gravaMeta("marina", 5 * 60 + 30); await gravaMeta("pedro", 6 * 60 + 15);
await fetch(`http://${FS}/v1/${ROOT}/acordei_compras/demo1`, { method: "PATCH", headers: { authorization: "Bearer owner", "content-type": "application/json" }, body: JSON.stringify({ fields: { uid: { stringValue: ids.marina }, item: { stringValue: "magicka" }, preco: num(25), at: { timestampValue: new Date(Date.now() - 3600e3).toISOString() } } }) });
// Mural: uma sugestão aberta, uma com contraproposta e uma já na loja
const sugestao = (id, quem, nome, detalhe, ofertas, extra = {}) => grava(`acordei_sugestoes/${id}`, { uid: ids[quem], nome, detalhe, ofertas: ofertas.map(([u, preco, recado = ""]) => ({ uid: ids[u], preco, recado })), at: new Date(), ...extra });
await sugestao("demo-cafe", "marina", "Café na padaria", "o perdedor da semana paga", [["marina", 30]]);
await sugestao("demo-filme", "joana", "Noite de filme", "", [["joana", 20], ["pedro", 30, "inclui pizza"]]);
await sugestao("demo-playlist", "salvador", "Dono da playlist", "uma noite inteira", [["salvador", 10], ["marina", 25, "vale mais"], ["joana", 18, "só se valer pra viagem"]]);
await sugestao("demo-pao", "pedro", "Pão de queijo na mesa", "", [["pedro", 12]], { aceitaPor: ids.salvador, aceitaNa: 1 });
console.log("demo pronta: entre com salvador / 123456 (ou marina, pedro, joana, caio)");
