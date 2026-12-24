// Avisos neste aparelho: permissão, inscrição no serviço de push e o pedido ao servidor para avisar a turma.
import { useCallback, useEffect, useState } from "react";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

const PUSH = "acordei_push";
const CHAVE = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

export type EstadoAvisos = "carregando" | "ligado" | "desligado" | "bloqueado" | "instalar-iphone" | "sem-suporte";

const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const instalado = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const suporta = () => !!CHAVE && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** O service worker pode não existir (desenvolvimento): não esperar para sempre. */
const registro = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("sem service worker")), 8000))]);
const inscricao = async () => (await registro()).pushManager.getSubscription();

async function idDe(uid: string, endpoint: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return `${uid}_${[...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("")}`;
}

async function guardar(uid: string, s: PushSubscription) {
  const { endpoint, keys } = s.toJSON();
  await setDoc(doc(db, PUSH, await idDe(uid, endpoint!)), { uid, endpoint, p256dh: keys!.p256dh, auth: keys!.auth, at: serverTimestamp() });
}

/** Tem de ser chamado direto de um toque: o navegador só pede permissão assim. */
export async function ligarAvisos(uid: string): Promise<EstadoAvisos> {
  const p = await Notification.requestPermission();
  if (p !== "granted") return p === "denied" ? "bloqueado" : "desligado";
  const s = await (await registro()).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: CHAVE });
  await guardar(uid, s);
  return "ligado";
}

export async function desligarAvisos(uid: string): Promise<void> {
  if (!suporta()) return;
  const s = await inscricao();
  if (!s) return;
  const id = await idDe(uid, s.endpoint);
  await s.unsubscribe();
  await deleteDoc(doc(db, PUSH, id)).catch(() => {});
}

async function estadoAtual(uid: string): Promise<EstadoAvisos> {
  if (iphone() && !instalado()) return "instalar-iphone";
  if (!suporta()) return "sem-suporte";
  if (Notification.permission === "denied") return "bloqueado";
  const s = Notification.permission === "granted" ? await inscricao() : null;
  if (!s) return "desligado";
  // Regrava a cada abertura: o navegador pode trocar a inscrição, e o servidor apaga as que morrem.
  await guardar(uid, s).catch(() => {});
  return "ligado";
}

export function useAvisos(uid: string | undefined) {
  const [estado, setEstado] = useState<EstadoAvisos>("carregando");
  const [erro, setErro] = useState("");
  useEffect(() => { if (uid) estadoAtual(uid).then(setEstado, () => setEstado("sem-suporte")); }, [uid]);
  const trocar = useCallback(async () => {
    if (!uid) return;
    setErro("");
    try {
      if (estado === "ligado") { await desligarAvisos(uid); setEstado("desligado"); }
      else setEstado(await ligarAvisos(uid));
    } catch { setErro("Não deu certo agora. Tente de novo."); }
  }, [uid, estado]);
  return { estado, erro, trocar, disponivel: !!CHAVE };
}

/** Pede ao servidor para avisar a turma. Aviso é extra: se falhar, o que foi gravado continua valendo. */
export async function pedirAviso(corpo: { tipo: "checkin" | "compra" | "recado"; id: string; texto?: string }): Promise<Response | null> {
  if (import.meta.env.VITE_EMULATOR || !auth.currentUser) return null;
  try {
    return await fetch("/api/avisar", { method: "POST", keepalive: true, headers: { "content-type": "application/json", authorization: `Bearer ${await auth.currentUser.getIdToken()}` }, body: JSON.stringify(corpo) });
  } catch { return null; }
}
