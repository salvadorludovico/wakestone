import { useEffect, useState } from "react";
import { useDados } from "../lib/dados";
import { pedirAviso } from "../lib/push";
import { RECADO_MAX, ehDono } from "../lib/dominio";
import { irPara } from "../lib/route";
import { Folha } from "../components/Ouro";

/** Só o dono: recado de texto livre para todo mundo que ligou os avisos. O servidor confere quem é. */
export function Recado() {
  const { user } = useDados();
  const [texto, setTexto] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const dono = !!user && ehDono(user.uid, import.meta.env.VITE_DONO_UIDS);
  useEffect(() => { if (user && !dono) irPara("#/hoje"); }, [user, dono]);
  if (!dono) return null;

  async function enviar() {
    setOcupado(true); setErro(""); setAviso("");
    const r = await pedirAviso({ tipo: "recado", id: crypto.randomUUID(), texto: texto.trim() });
    setOcupado(false); setConfirmando(false);
    if (!r?.ok) return setErro("Não foi enviado. Tente de novo.");
    const { enviados } = await r.json() as { enviados: number };
    setAviso(enviados === 1 ? "Enviado para 1 aparelho." : `Enviado para ${enviados} aparelhos.`);
    setTexto("");
  }

  return (
    <main className="tela">
      <button type="button" className="link voltar" onClick={() => irPara("#/perfil")}>‹ Perfil</button>
      <h1 className="px">Recado</h1>
      <label className="campo">Para todos
        <textarea value={texto} onChange={e => setTexto(e.target.value)} maxLength={RECADO_MAX} rows={4} />
        <span className="contagem">{texto.length}/{RECADO_MAX}</span>
      </label>
      <button type="button" className="botao" disabled={!texto.trim() || ocupado} onClick={() => setConfirmando(true)}>Enviar</button>
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      {confirmando && (
        <Folha titulo="Enviar recado" onFechar={() => !ocupado && setConfirmando(false)}>
          <h3 className="px pequeno">Enviar para todos?</h3>
          <p>{texto.trim()}</p>
          <button type="button" className="botao" disabled={ocupado} onClick={enviar}>{ocupado ? "Enviando..." : "Enviar"}</button>
          <button type="button" className="botao sec" disabled={ocupado} onClick={() => setConfirmando(false)}>Cancelar</button>
        </Folha>
      )}
    </main>
  );
}
