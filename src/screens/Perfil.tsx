import { useEffect, useState } from "react";
import { sair, salvarMeta, salvarPerfil, useDados } from "../lib/dados";
import { FAIXAS_META, META, SEM_META, addDays, bonusMeta, fmtMin, metaDoDia, temGorro, usaGorro, primeiroSol, trofeuDeGelo, yeti } from "../lib/dominio";
import { ContadorOuro } from "../components/Ouro";
import { Escolha } from "../components/Escolha";
import { Info } from "../components/Info";
import { RelogioMeta } from "../components/RelogioMeta";
import { Arte, Cartao, Icone, Sprite } from "../components/ui";
import { Avisos } from "../components/Avisos";
import { irPara } from "../lib/route";
import { ehDono } from "../lib/dominio";

export function Perfil() {
  const { user, perfil, metas, compras, checkins, hoje } = useDados();
  const [edicao, setEdicao] = useState<{ v: number | null } | null>(null);
  const [relogio, setRelogio] = useState(false);
  const [nick, setNick] = useState(perfil?.nick ?? "");
  const [erro, setErro] = useState("");
  useEffect(() => { if (perfil) setNick(perfil.nick); }, [perfil?.nick]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user || !perfil) return null;

  const salva = async (campos: Parameters<typeof salvarPerfil>[1]) => {
    setErro("");
    try { await salvarPerfil(user.uid, campos); } catch { setErro("Não foi possível salvar agora. Tente de novo."); }
  };
  const nickOk = nick.trim().length >= 2;
  const medalha = primeiroSol(user.uid, checkins);
  const trofeu = trofeuDeGelo(user.uid, yeti(checkins));
  const gorro = usaGorro(perfil, compras);

  // A meta de hoje e a que vale a partir de amanhã; a escolha na tela pode ser "sem meta" (null).
  const vigente = metaDoDia(metas, user.uid, hoje);
  const guardada = metaDoDia(metas, user.uid, addDays(hoje, 1));
  const escolha = edicao ? edicao.v : guardada;
  const muda = (d: number) => setEdicao({ v: Math.min(META.max, Math.max(META.min, (escolha ?? META.padrao) + d)) });
  const salvaMeta = async () => {
    setErro("");
    try { await salvarMeta(user.uid, hoje, escolha ?? SEM_META); setEdicao(null); } catch { setErro("Não foi possível salvar a meta agora. Tente de novo."); }
  };

  return (
    <main className="tela">
      <header className="topo"><div><h1 className="px">Perfil</h1><p className="data">Usuário: {perfil.username}</p></div><ContadorOuro /></header>

      <Cartao className="heroi">
        <Sprite char={perfil.char} pose="idle" size={112} gorro={gorro} />
        <b>{perfil.nick}</b>
      </Cartao>

      {(medalha || trofeu) && (
        <>
          <h2 className="titulo-secao">Conquistas</h2>
          <div className="conquistas">
            {medalha && <Cartao><Arte nome="medalha" size={56} /><small>Primeiro Sol 2027</small></Cartao>}
            {trofeu && <Cartao><Arte nome="trofeu" size={56} /><small>Yeti 2026</small></Cartao>}
          </div>
        </>
      )}
      {temGorro(user.uid, compras) && (
        <button role="switch" aria-checked={gorro} className={`chave ${gorro ? "on" : ""}`} onClick={() => salva({ gorro: !gorro })}>
          <span>Usar o gorro</span><i />
        </button>
      )}

      <Cartao className="bloco">
        <label className="campo">Apelido
          <input value={nick} onChange={e => setNick(e.target.value)} maxLength={20} autoComplete="off" />
        </label>
        <button className="botao pequeno" disabled={!nickOk || nick.trim() === perfil.nick} onClick={() => salva({ nick: nick.trim() })}>Salvar apelido</button>
      </Cartao>

      <h2 className="titulo-secao">Personagem</h2>
      <Escolha valor={perfil.char} onChange={id => salva({ char: id })} />

      <Cartao className="bloco meta-bloco">
        <div className="bloco-topo"><b>Meta de acordar</b>
          <Info titulo="Meta de acordar">
            <ul className="regras-ouro">
              <li>Registrando até a hora da meta, você ganha ouro de bônus. Quanto mais cedo a meta, maior o bônus.</li>
              <li>Sem meta, sem bônus.</li>
              <li>Mudar ou tirar a meta vale a partir de amanhã, e os dias passados ficam com a meta que você tinha.</li>
            </ul>
          </Info>
        </div>
        <div className="seletor-hora">
          <button type="button" className="passo" aria-label="Meta 15 minutos mais cedo" disabled={escolha !== null && escolha <= META.min} onClick={() => muda(-META.passo)}>−</button>
          <button type="button" className="hora hora-botao" aria-label={escolha === null ? "Sem meta. Escolher a hora" : `Meta ${fmtMin(escolha)}. Abrir o relógio`} onClick={() => setRelogio(true)}>{escolha === null ? "--:--" : fmtMin(escolha)}</button>
          <button type="button" className="passo" aria-label="Meta 15 minutos mais tarde" disabled={escolha !== null && escolha >= META.max} onClick={() => muda(META.passo)}>+</button>
        </div>
        <div className="faixas-meta">
          {FAIXAS_META.map(f => (
            <div key={f.rotulo} className={`faixa-meta ${escolha !== null && bonusMeta(escolha) === f.bonus ? "on" : ""}`}><span>{f.rotulo}</span><b>+{f.bonus}</b></div>
          ))}
        </div>
        <div className="acoes-meta">
          <button className="botao pequeno" disabled={escolha === guardada} onClick={salvaMeta}>Salvar meta</button>
          {escolha !== null && <button type="button" className="link" onClick={() => setEdicao({ v: null })}>Sem meta</button>}
        </div>
        <p className="sub">Hoje: {vigente === null ? "sem meta" : <b>{fmtMin(vigente)}</b>}{guardada !== vigente && <> · Amanhã: {guardada === null ? "sem meta" : <b>{fmtMin(guardada)}</b>}</>}</p>
      </Cartao>
      {relogio && <RelogioMeta valor={escolha ?? META.padrao} onFechar={() => setRelogio(false)} onConfirmar={v => { setEdicao({ v }); setRelogio(false); }} />}

      <Cartao className="bloco escudo-bloco">
        <div className="linha-escudo">
          <Icone nome="escudo" size={28} className="escudo" />
          <b>Blindar sábado e domingo</b>
          <Info titulo="Escudo">
            <ul className="regras-ouro">
              <li>Com o escudo ligado, o que você registra de sábado e domingo não conta no ranking, nem a favor nem contra, e faltar nesses dias não pesa.</li>
              <li>O ouro desses dias continua valendo.</li>
            </ul>
          </Info>
        </div>
        <button role="switch" aria-checked={perfil.shield} className={`chave ${perfil.shield ? "on" : ""}`} onClick={() => salva({ shield: !perfil.shield })}>
          <span>{perfil.shield ? "Escudo ligado" : "Escudo desligado"}</span><i />
        </button>
      </Cartao>

      <Avisos />

      {erro && <p className="erro" role="alert">{erro}</p>}
      {ehDono(user.uid, import.meta.env.VITE_DONO_UIDS) && <button className="botao sec" onClick={() => irPara("#/recado")}>Mandar recado</button>}
      <button className="botao sec" onClick={() => sair()}>Sair</button>
    </main>
  );
}
