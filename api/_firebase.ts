// Acesso ao Firebase pelas APIs REST, sem conta de serviço: o servidor entra como o usuário "robô" (wakestone.robo), que as regras
// deixam ler as inscrições de aviso e marcar o que já foi enviado. Assim o servidor não enxerga nada do LastSet, que divide o projeto.
const chave = () => process.env.VITE_FIREBASE_API_KEY!;
const raiz = () => `https://firestore.googleapis.com/v1/projects/${process.env.VITE_FIREBASE_PROJECT_ID}/databases/(default)/documents`;
export const ROBO = "wakestone.robo@acordei.local";

async function identidade(metodo: string, corpo: unknown) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${metodo}?key=${chave()}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) });
  return { ok: r.ok, status: r.status, json: (await r.json()) as any };
}

/** Confere o token de quem chamou (o Firebase valida assinatura e validade). Null se não for uma conta do app. */
export async function quemE(idToken: string): Promise<string | null> {
  const r = await identidade("lookup", { idToken });
  const u = r.json.users?.[0];
  return r.ok && u?.email?.endsWith("@acordei.local") && u.email !== ROBO ? (u.localId as string) : null;
}

let sessao: { token: string; vence: number } | undefined;
async function tokenDoRobo(): Promise<string> {
  if (sessao && Date.now() < sessao.vence) return sessao.token;
  const r = await identidade("signInWithPassword", { email: ROBO, password: process.env.WAKESTONE_ROBO_SENHA, returnSecureToken: true });
  if (!r.ok) throw new Error(`robô não entrou (${r.status})`);
  sessao = { token: r.json.idToken, vence: Date.now() + 50 * 60 * 1000 };
  return sessao.token;
}

async function chamar(url: string, init: RequestInit = {}) {
  return fetch(url, { ...init, headers: { authorization: `Bearer ${await tokenDoRobo()}`, "content-type": "application/json" } });
}

export type Doc = Record<string, any> & { id: string };
function valor(v: any): any {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return new Date(v.timestampValue);
  if ("mapValue" in v) return campos(v.mapValue.fields ?? {});
  return null;
}
const campos = (f: Record<string, any>) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, valor(v)]));
const doc = (d: any): Doc => ({ ...campos(d.fields ?? {}), id: d.name.split("/").pop() });

export async function ler(colecao: string, id: string): Promise<Doc | null> {
  const r = await chamar(`${raiz()}/${colecao}/${encodeURIComponent(id)}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`ler ${colecao}: ${r.status}`);
  return doc(await r.json());
}

export async function listar(colecao: string): Promise<Doc[]> {
  const todos: Doc[] = [];
  let pagina = "";
  do {
    const r = await chamar(`${raiz()}/${colecao}?pageSize=300${pagina && `&pageToken=${pagina}`}`);
    if (!r.ok) throw new Error(`listar ${colecao}: ${r.status}`);
    const j = (await r.json()) as any;
    todos.push(...(j.documents ?? []).map(doc));
    pagina = j.nextPageToken ?? "";
  } while (pagina);
  return todos;
}

export async function consultar(colecao: string, campo: string, op: "EQUAL" | "GREATER_THAN_OR_EQUAL", v: string): Promise<Doc[]> {
  const r = await chamar(`${raiz()}:runQuery`, { method: "POST", body: JSON.stringify({ structuredQuery: { from: [{ collectionId: colecao }], where: { fieldFilter: { field: { fieldPath: campo }, op, value: { stringValue: v } } } } }) });
  if (!r.ok) throw new Error(`consultar ${colecao}: ${r.status}`);
  return ((await r.json()) as any[]).filter(x => x.document).map(x => doc(x.document));
}

/** Marca um aviso como enviado. Falso se outra chamada já marcou: é o que impede aviso repetido. */
export async function marcar(id: string): Promise<boolean> {
  const r = await chamar(`${raiz()}/acordei_avisos?documentId=${encodeURIComponent(id)}`, { method: "POST", body: JSON.stringify({ fields: { at: { timestampValue: new Date().toISOString() } } }) });
  if (r.status === 409) return false;
  if (!r.ok) throw new Error(`marcar: ${r.status}`);
  return true;
}

export async function apagar(colecao: string, id: string): Promise<void> {
  await chamar(`${raiz()}/${colecao}/${encodeURIComponent(id)}`, { method: "DELETE" });
}
