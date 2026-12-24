import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, type User
} from "firebase/auth";
import {
  collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch, Timestamp
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { desligarAvisos, pedirAviso } from "./push";
import { addDays, dayKey, emailDe, type Checkin, type Compra, type Item, type Meta, type Oferta, type Perfil, type Sugestao, type TipoAviso } from "./dominio";

const USERS = "acordei_users";
const NAMES = "acordei_usernames";
const CHECKINS = "acordei_checkins";
const METAS = "acordei_metas";
const COMPRAS = "acordei_compras";
const SUGESTOES = "acordei_sugestoes";

interface Dados {
  /** undefined enquanto o Firebase ainda responde; null = ninguém logado */
  user: User | null | undefined;
  /** undefined enquanto carrega; null = logado mas sem perfil (falta escolher apelido e personagem) */
  perfil: Perfil | null | undefined;
  perfis: Perfil[];
  /** Todos os check-ins desde o começo: o ouro é refeito a partir deles, então não dá para carregar só os últimos dias. */
  checkins: Checkin[];
  metas: Meta[];
  compras: Compra[];
  sugestoes: Sugestao[];
  agora: Date;
  hoje: string;
}
const Ctx = createContext<Dados | null>(null);
export const useDados = (): Dados => {
  const d = useContext(Ctx);
  if (!d) throw new Error("useDados fora do DadosProvider");
  return d;
};

export function DadosProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [perfis, setPerfis] = useState<Perfil[] | undefined>(undefined);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [metas, setMetas] = useState<Meta[]>([]);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [sugestoes, setSugestoes] = useState<Sugestao[]>([]);
  const [agora, setAgora] = useState(() => new Date());

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  const uid = user?.uid;
  const hoje = dayKey(agora);

  useEffect(() => {
    if (!uid) { setPerfis(undefined); setCheckins([]); setMetas([]); setCompras([]); setSugestoes([]); return; }
    return onSnapshot(collection(db, USERS), snap => {
      setPerfis(snap.docs.map(d => ({ uid: d.id, ...(d.data() as Omit<Perfil, "uid">) })));
    });
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(collection(db, CHECKINS), snap => {
      setCheckins(snap.docs.map(d => {
        const x = d.data({ serverTimestamps: "estimate" });
        return { uid: x.uid as string, day: x.day as string, at: (x.at as Timestamp).toDate() };
      }));
    });
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(collection(db, METAS), snap => {
      setMetas(snap.docs.map(d => { const x = d.data(); return { uid: x.uid as string, desde: x.desde as string, min: x.min as number }; }));
    });
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(collection(db, COMPRAS), snap => {
      setCompras(snap.docs.map(d => {
        const x = d.data({ serverTimestamps: "estimate" });
        return { id: d.id, uid: x.uid as string, item: x.item as string, preco: x.preco as number, at: (x.at as Timestamp).toDate() };
      }).sort((a, b) => b.at.getTime() - a.at.getTime()));
    });
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(collection(db, SUGESTOES), snap => {
      setSugestoes(snap.docs.map(d => {
        const x = d.data({ serverTimestamps: "estimate" }) as Omit<Sugestao, "id" | "at"> & { at: Timestamp };
        return { ...x, id: d.id, at: x.at.toDate() };
      }).sort((a, b) => b.at.getTime() - a.at.getTime()));
    });
  }, [uid]);

  const perfil = uid ? (perfis === undefined ? undefined : perfis.find(p => p.uid === uid) ?? null) : null;
  const value = useMemo(() => ({ user, perfil, perfis: perfis ?? [], checkins, metas, compras, sugestoes, agora, hoje }), [user, perfil, perfis, checkins, metas, compras, sugestoes, agora, hoje]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ---------- Conta ----------
export const entrar = (usuario: string, senha: string) => signInWithEmailAndPassword(auth, emailDe(usuario), senha);
export const criarConta = (usuario: string, senha: string) => createUserWithEmailAndPassword(auth, emailDe(usuario), senha);
/** Sai e tira os avisos deste aparelho, para a próxima conta não receber os da anterior. */
export async function sair() {
  const uid = auth.currentUser?.uid;
  if (uid) await Promise.race([desligarAvisos(uid).catch(() => {}), new Promise(ok => setTimeout(ok, 4000))]);
  await signOut(auth);
}

/** Perfil e reserva do usuário na mesma gravação: as regras exigem os dois juntos. */
export async function criarPerfil(uid: string, usuario: string, nick: string, char: string) {
  const b = writeBatch(db);
  b.set(doc(db, NAMES, usuario), { uid });
  b.set(doc(db, USERS, uid), { username: usuario, nick, char, shield: false, grupo: "global", createdAt: serverTimestamp() });
  await b.commit();
}
export const salvarPerfil = (uid: string, campos: Partial<Pick<Perfil, "nick" | "char" | "shield" | "gorro">>) => updateDoc(doc(db, USERS, uid), campos);

export const salvarAviso = (uid: string, tipo: TipoAviso, ligado: boolean) => updateDoc(doc(db, USERS, uid), { [`avisos.${tipo}`]: ligado });

// ---------- Check-in ----------
export const idCheckin = (uid: string, dia: string) => `${uid}_${dia}`;
/** A hora é a do servidor (serverTimestamp): ninguém digita horário. O dia do documento vem do relógio do aparelho e as regras conferem. */
export async function registrarAcordei(uid: string, dia: string) {
  await setDoc(doc(db, CHECKINS, idCheckin(uid, dia)), { uid, day: dia, at: serverTimestamp() });
  void pedirAviso({ tipo: "checkin", id: idCheckin(uid, dia) });
}
export const desfazerAcordei = (uid: string, dia: string) => deleteDoc(doc(db, CHECKINS, idCheckin(uid, dia)));

// ---------- Meta de acordar ----------
/** A meta nova vale a partir de amanhã (as regras conferem), e cada mudança é um documento, para os dias passados manterem a meta que tinham. */
export const salvarMeta = (uid: string, hoje: string, min: number) => {
  const desde = addDays(hoje, 1);
  return setDoc(doc(db, METAS, `${uid}_${desde}`), { uid, desde, min });
};

// ---------- Mercador ----------
/** O saldo é conferido no app (as regras não somam ouro). A compra não tem volta. */
export const comprar = async (uid: string, item: Pick<Item, "id" | "preco" | "sazonal">) => {
  // Item sazonal é um por pessoa: o id fixo faz as regras recusarem a segunda compra.
  const ref = item.sazonal ? doc(db, COMPRAS, `${uid}_${item.id}`) : doc(collection(db, COMPRAS));
  await setDoc(ref, { uid, item: item.id, preco: item.preco, at: serverTimestamp() });
  void pedirAviso({ tipo: "compra", id: ref.id });
};

// ---------- Mural ----------
export const sugerir = (uid: string, nome: string, detalhe: string, preco: number) =>
  setDoc(doc(collection(db, SUGESTOES)), { uid, nome, detalhe, ofertas: [{ uid, preco, recado: "" }], at: serverTimestamp() });
/** As regras só aceitam acrescentar uma oferta ao fim. O arrayUnion não repete uma oferta idêntica a uma antiga, por isso a lista vai inteira. */
export const contrapropor = (s: Sugestao, oferta: Oferta) => updateDoc(doc(db, SUGESTOES, s.id), { ofertas: [...s.ofertas, oferta] });
/** `aceitaNa` diz qual oferta a pessoa viu: se chegou outra no meio, as regras recusam. */
export const aceitar = (uid: string, s: Sugestao) => updateDoc(doc(db, SUGESTOES, s.id), { aceitaPor: uid, aceitaNa: s.ofertas.length });
export const retirar = (s: Sugestao) => deleteDoc(doc(db, SUGESTOES, s.id));
