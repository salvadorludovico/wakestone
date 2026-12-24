import { useState } from "react";
import { desfazerAcordei, registrarAcordei, useDados } from "../lib/dados";
import { DESFAZER_MS, JANELA, estadoJanela, fmtMin, isDiaBlindavel, minutosDoDia, conta, emFestival, usaGorro, primeiroSol, FESTIVAL, danoDe } from "../lib/dominio";
import { irPara } from "../lib/route";
import { Cartao, Escudo, Icone, Sprite, Titulo } from "../components/ui";
import { ContadorOuro } from "../components/Ouro";
import { ConviteAvisos } from "../components/Avisos";
import { CartaoYeti, Faixa, Medalha, Presente, TrofeuGanho } from "../components/Festa";

const fmtData = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long" });

export function Hoje() {
  const { user, perfil, perfis, checkins, compras, agora, hoje } = useDados();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  if (!user || !perfil) return null;

  const deHoje = checkins.filter(c => c.day === hoje).sort((a, b) => a.at.getTime() - b.at.getTime());
  const meu = deHoje.find(c => c.uid === user.uid);
  const por = new Map(perfis.map(p => [p.uid, p]));
  const acordaram = deHoje.map(c => ({ c, p: por.get(c.uid) })).filter((x): x is { c: typeof x.c; p: NonNullable<typeof x.p> } => !!x.p);
  const dormindo = perfis.filter(p => !deHoje.some(c => c.uid === p.uid)).sort((a, b) => a.nick.localeCompare(b.nick, "pt-BR"));
  const janela = estadoJanela(agora);
  const podeDesfazer = !!meu && agora.getTime() - meu.at.getTime() < DESFAZER_MS;

  async function acordei() {
    if (!navigator.onLine) return setErro("Sem conexão. O Wakestone só vale com internet, porque a hora vem do servidor.");
    setOcupado(true); setErro("");
    try { await Promise.race([registrarAcordei(user!.uid, hoje), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 10000))]); }
    catch (e) {
      setErro((e as Error).message === "timeout"
        ? "O servidor não respondeu. Confira a internet; se o registro entrar, ele aparece aqui."
        : "Não foi possível registrar. Confira se a hora do aparelho está certa e tente de novo.");
    } finally { setOcupado(false); }
  }
  async function desfazer() {
    setOcupado(true); setErro("");
    try { await desfazerAcordei(user!.uid, hoje); } catch { setErro("Não deu para desfazer: o prazo de 5 minutos acabou."); }
    finally { setOcupado(false); }
  }

  const festa = emFestival(hoje);
  const bloqueado = !festa && perfil.shield && isDiaBlindavel(hoje);

  return (
    <main className="tela">
      <header className="topo">
        <div>
          <h1 className="px">Wakestone</h1>
          <p className="data">{fmtData.format(agora)}</p>
        </div>
        <ContadorOuro />
      </header>

      {festa && (
        <>
          <Faixa />
          <CartaoYeti />
          {hoje === FESTIVAL.fim && primeiroSol(user.uid, checkins) && meu && <Medalha hora={fmtMin(minutosDoDia(meu.at))} />}
        </>
      )}

      <Cartao className="heroi" destaque>
        {meu ? (
          <>
            <Sprite char={perfil.char} pose="acordado" size={112} gorro={usaGorro(perfil, compras)} />
            <p className="px pequeno">Bom dia, {perfil.nick}!</p>
            <p className="hora">{fmtMin(minutosDoDia(meu.at))}</p>
            {bloqueado && <p className="sub">Hoje não conta no seu ranking (escudo).</p>}
            {podeDesfazer && <button type="button" className="desfazer" disabled={ocupado} onClick={desfazer} aria-label="Desfazer o Acordei!" title="Desfazer"><Icone nome="desfazer" size={22} /></button>}
          </>
        ) : (
          <>
            <Sprite char={perfil.char} pose="dormindo" size={112} gorro={usaGorro(perfil, compras)} />
            {janela === "aberta" && (
              <>
                <button className="botao grande" disabled={ocupado} onClick={acordei}>{ocupado ? "..." : "Acordei!"}</button>
                {bloqueado && <p className="sub">Hoje não conta no seu ranking (escudo).</p>}
              </>
            )}
            {janela === "antes" && <p className="sub">Abre às <b>{fmtMin(JANELA.inicio)}</b>. Volte a dormir.</p>}
          </>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
      </Cartao>

      {meu && <ConviteAvisos />}

      {festa && meu && <Presente />}
      {festa && <TrofeuGanho />}

      <Titulo>Já acordaram ({acordaram.length})</Titulo>
      {acordaram.length === 0 && <p className="vazio">Ninguém acordou ainda. Seja o primeiro!</p>}
      <div className="lista">
        {acordaram.map(({ c, p }, i) => (
          <Cartao key={c.uid} destaque={c.uid === user.uid} className="linha" onClick={() => irPara(`#/historico/${p.uid}`)}>
            <span className={`pos ${i === 0 ? "ouro" : ""}`}>{i === 0 ? <Icone nome="coroa" size={16} /> : `${i + 1}º`}</span>
            <Sprite char={p.char} pose="acordado" size={48} gorro={usaGorro(p, compras)} />
            <span className="nome"><span>{p.nick}{p.shield && <Escudo />}</span>{festa ? <small>−{danoDe(c.at)} no Yeti{hoje === FESTIVAL.fim && primeiroSol(p.uid, checkins) && " · medalha"}</small> : !conta(p, hoje) && <small>não conta hoje</small>}</span>
            <span className="hora peq">{fmtMin(minutosDoDia(c.at))}</span>
          </Cartao>
        ))}
      </div>

      {dormindo.length > 0 && <Titulo>Ainda dormindo ({dormindo.length})</Titulo>}
      <div className="lista">
        {dormindo.map(p => (
          <Cartao key={p.uid} className="linha dorme" onClick={() => irPara(`#/historico/${p.uid}`)}>
            <Sprite char={p.char} pose="dormindo" size={48} gorro={usaGorro(p, compras)} />
            <span className="nome"><span>{p.nick}{p.shield && <Escudo />}</span>{!festa && !conta(p, hoje) && <small>descansando hoje (escudo)</small>}</span>
            <span className="zzz px">zzz</span>
          </Cartao>
        ))}
      </div>
    </main>
  );
}
