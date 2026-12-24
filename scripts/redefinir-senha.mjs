// Redefine a senha de um amigo (o app não tem "esqueci a senha"). Só o dono do projeto Firebase consegue rodar.
// Uso: node scripts/redefinir-senha.mjs <usuario>
// A nova senha é pedida no terminal, escondida e com confirmação: nunca vai como argumento (ficaria no histórico do shell) nem é impressa.
// Credencial: o login do gcloud da conta dona do projeto Firebase (`gcloud auth login`). Se o gcloud tem várias contas,
// diga qual com GCLOUD_ACCOUNT=<e-mail>. Projeto: FIREBASE_PROJECT_ID (padrão: o do .firebaserc).
// Fala direto com a API de administração do Firebase Auth, sem dependências.
import fs from "node:fs";
import readline from "node:readline";
import { Writable } from "node:stream";
import { execFileSync } from "node:child_process";

const [usuarioBruto, ...sobra] = process.argv.slice(2);
if (!usuarioBruto || sobra.length) { console.error("Uso: node scripts/redefinir-senha.mjs <usuario> (a senha é pedida em seguida)"); process.exit(1); }
if (!process.stdin.isTTY) { console.error("Rode direto no terminal: a senha é digitada, não vem por pipe."); process.exit(1); }
const usuario = usuarioBruto.trim().toLowerCase();

const projectId = process.env.FIREBASE_PROJECT_ID || JSON.parse(fs.readFileSync(".firebaserc", "utf8")).projects.default;
const conta = process.env.GCLOUD_ACCOUNT ? [`--account=${process.env.GCLOUD_ACCOUNT}`] : [];
const token = execFileSync("gcloud", ["auth", "print-access-token", ...conta]).toString().trim();

async function api(caminho, corpo) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${projectId}/${caminho}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "x-goog-user-project": projectId, "content-type": "application/json" },
    body: JSON.stringify(corpo)
  });
  const j = await r.json();
  if (!r.ok) { console.error(`Erro ${r.status}: ${j.error?.message ?? JSON.stringify(j)}`); process.exit(1); }
  return j;
}

const achou = await api("accounts:lookup", { email: [`${usuario}@acordei.local`] });
const localId = achou.users?.[0]?.localId;
if (!localId) { console.error(`Não existe o usuário "${usuario}".`); process.exit(1); }
// Duas perguntas sem eco: o readline escreve numa saída que descarta tudo, e sem histórico a seta não traz a senha de volta.
async function pedirSenha() {
  const rl = readline.createInterface({ input: process.stdin, output: new Writable({ write: (_c, _e, fim) => fim() }), terminal: true, historySize: 0 });
  const cancelar = () => { process.stdout.write("\nCancelado, a senha não mudou.\n"); process.exit(130); };
  rl.on("SIGINT", cancelar);
  rl.on("close", cancelar);
  const perguntar = texto => new Promise(resposta => {
    process.stdout.write(texto);
    rl.question("", r => { process.stdout.write("\n"); resposta(r); });
  });
  const senha = await perguntar(`Nova senha de "${usuario}": `);
  // 6 é o mínimo do Firebase Auth; 72 é o máximo do campo de senha do app.
  if (senha.length < 6 || senha.length > 72) { console.error("A senha precisa ter de 6 a 72 caracteres. Nada mudou."); process.exit(1); }
  if (await perguntar("Repita a senha: ") !== senha) { console.error("As senhas não são iguais. Nada mudou."); process.exit(1); }
  rl.off("close", cancelar);
  rl.close();
  return senha;
}

await api("accounts:update", { localId, password: await pedirSenha() });
console.log(`Senha de "${usuario}" redefinida no projeto ${projectId}.`);
