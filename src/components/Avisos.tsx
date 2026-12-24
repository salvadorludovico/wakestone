import { useState } from "react";
import { salvarAviso, useDados } from "../lib/dados";
import { useAvisos } from "../lib/push";
import { TIPOS_AVISO, querAviso } from "../lib/dominio";
import { Cartao } from "./ui";

const PASSOS_IPHONE = <p className="sub">No iPhone: <b>Compartilhar</b>, <b>Adicionar à Tela de Início</b>, e abra por lá.</p>;

function Chave({ rotulo, ligada, onClick }: { rotulo: string; ligada: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} className={`chave ${ligada ? "on" : ""}`} onClick={onClick}>
      <span>{rotulo}</span><i />
    </button>
  );
}

/** Bloco do Perfil: liga os avisos no aparelho e escolhe os tipos (a escolha vale para a conta). */
export function Avisos() {
  const { user, perfil } = useDados();
  const { estado, erro, trocar, disponivel } = useAvisos(user?.uid);
  const [falhou, setFalhou] = useState("");
  if (!user || !perfil || !disponivel || estado === "carregando") return null;
  const muda = (tipo: (typeof TIPOS_AVISO)[number]["id"]) => {
    setFalhou("");
    salvarAviso(user.uid, tipo, !querAviso(perfil, tipo)).catch(() => setFalhou("Não foi possível salvar agora. Tente de novo."));
  };
  return (
    <Cartao className="bloco">
      <b>Avisos</b>
      {estado === "instalar-iphone" && PASSOS_IPHONE}
      {estado === "sem-suporte" && <p className="sub">Este navegador não recebe avisos.</p>}
      {estado === "bloqueado" && <p className="sub">Bloqueados. Libere nos ajustes do navegador.</p>}
      {(estado === "ligado" || estado === "desligado") && <Chave rotulo="Neste aparelho" ligada={estado === "ligado"} onClick={trocar} />}
      {estado === "ligado" && TIPOS_AVISO.map(t => <Chave key={t.id} rotulo={t.rotulo} ligada={querAviso(perfil, t.id)} onClick={() => muda(t.id)} />)}
      {(erro || falhou) && <p className="erro" role="alert">{erro || falhou}</p>}
    </Cartao>
  );
}

const VISTO = "wakestone:convite-avisos";

/** Convite único, depois do primeiro "Acordei!" num aparelho sem avisos. */
export function ConviteAvisos() {
  const { user } = useDados();
  const { estado, erro, trocar, disponivel } = useAvisos(user?.uid);
  const [fechado, setFechado] = useState(() => !!localStorage.getItem(VISTO));
  if (!disponivel || fechado || (estado !== "desligado" && estado !== "instalar-iphone")) return null;
  const fechar = () => { localStorage.setItem(VISTO, "1"); setFechado(true); };
  return (
    <Cartao className="bloco">
      <b>Avisar quando a turma acordar?</b>
      {estado === "instalar-iphone" && PASSOS_IPHONE}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="acoes-meta">
        {estado === "desligado" && <button type="button" className="botao pequeno" onClick={() => trocar().then(() => localStorage.setItem(VISTO, "1"))}>Ligar avisos</button>}
        <button type="button" className="link" onClick={fechar}>{estado === "desligado" ? "Agora não" : "Entendi"}</button>
      </div>
    </Cartao>
  );
}
