import { useState } from "react";
import { comprar, useDados } from "../lib/dados";
import { fmtMin, itemDe, minutosDoDia, prateleira, saldoOuro, dayKey, rotuloDia, temGorro, usaGorro, emFestival, type Produto } from "../lib/dominio";
import { Cartao, Icone, Moeda, Sprite, Titulo } from "../components/ui";
import { ContadorOuro, Folha } from "../components/Ouro";
import { Mural } from "../components/Mural";

export function Mercador() {
  const { user, perfil, perfis, checkins, metas, compras, sugestoes, hoje } = useDados();
  const [escolhido, setEscolhido] = useState<Produto | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  if (!user || !perfil) return null;

  const saldo = saldoOuro(user.uid, checkins, metas, compras);
  const por = new Map(perfis.map(p => [p.uid, p]));

  async function confirmar() {
    if (!escolhido) return;
    // O saldo é conferido aqui (as regras do Firestore não somam ouro): ver docs/decisoes.md.
    if (saldo < escolhido.preco) return setErro("Ouro insuficiente.");
    setOcupado(true); setErro("");
    try { await comprar(user!.uid, escolhido); setAviso(escolhido.id === "gorro" ? "Gorro na cabeça!" : `Comprou ${escolhido.nome}! Avise a turma.`); setEscolhido(null); }
    catch { setErro("Não foi possível comprar agora. Tente de novo."); }
    finally { setOcupado(false); }
  }

  return (
    <main className="tela">
      <header className="topo">
        <h1 className="px">Mercador</h1>
        <ContadorOuro />
      </header>

      <div className="barraca" aria-hidden="true">
        <div className="toldo" />
        <div className="balcao"><Sprite char="goblin" pose="acordado" size={96} gorro={emFestival(hoje)} /></div>
      </div>

      <Titulo>Na prateleira</Titulo>
      {prateleira(sugestoes, hoje).map(item => {
        const tem = item.id === "gorro" && temGorro(user.uid, compras);
        const falta = item.preco - saldo;
        const autor = item.sugestao && por.get(item.sugestao.autor);
        return (
          <Cartao key={item.id} className="item" destaque={!!item.sazonal}>
            <div className="item-topo">
              {item.id === "gorro" ? <Sprite char={perfil.char} pose="acordado" size={72} gorro /> : <span className="item-selo"><Icone nome={item.sugestao ? "pergaminho" : "chapeu"} size={28} /></span>}
              <div className="item-texto">
                <b>{item.nome}</b>
                {item.texto && <p className="sub">{item.texto}</p>}
                {item.sugestao?.recado && <p className="recado">“{item.sugestao.recado}”</p>}
                {item.sugestao && <span className="autor"><Sprite char={autor?.char ?? "sapo"} pose="acordado" size={28} gorro={!!autor && usaGorro(autor, compras)} />{item.sugestao.autor === user.uid ? "ideia sua" : `ideia de ${autor?.nick ?? "alguém"}`}</span>}
              </div>
            </div>
            <div className="item-base">
              <span className="ficha-ouro grande"><Moeda size={26} />{item.preco}</span>
              <button type="button" className="botao pequeno" disabled={tem || falta > 0} onClick={() => { setErro(""); setAviso(""); setEscolhido(item); }}>{tem ? "É seu" : "Comprar"}</button>
            </div>
          </Cartao>
        );
      })}
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}

      <Mural />

      <Titulo>Compras recentes</Titulo>
      {compras.length === 0 && (
        <div className="prateleira-vazia">
          <div className="palco"><Sprite char="goblin" pose="dormindo" size={72} /><span className="zzz px">zzz</span></div>
          <div className="tabua" />
          <p>Prateleira vazia. Seja o primeiro!</p>
        </div>
      )}
      <div className="lista">
        {compras.slice(0, 10).map(c => {
          const p = por.get(c.uid);
          const dia = dayKey(c.at);
          return (
            <Cartao key={c.id} className="linha">
              <Sprite char={p?.char ?? "sapo"} pose="acordado" size={40} gorro={!!p && usaGorro(p, compras)} />
              <span className="nome"><span>{p?.nick ?? "Alguém"} comprou {itemDe(c.item, sugestoes)?.nome ?? c.item}</span><small>{dia === hoje ? "hoje" : rotuloDia(dia)}, {fmtMin(minutosDoDia(c.at))}</small></span>
            </Cartao>
          );
        })}
      </div>

      {escolhido && (
        <Folha titulo="Confirmar compra" onFechar={() => !ocupado && setEscolhido(null)}>
          <h3 className="px pequeno">Confirmar compra</h3>
          <p>Gastar <b>{escolhido.preco} de ouro</b> em <b>{escolhido.nome}</b>? Depois de comprar, não dá para desfazer.</p>
          <p className="sub">Seu saldo vai de {saldo} para {saldo - escolhido.preco}.</p>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button type="button" className="botao" disabled={ocupado || saldo < escolhido.preco} onClick={confirmar}>{ocupado ? "Comprando..." : "Comprar"}</button>
          <button type="button" className="botao sec" disabled={ocupado} onClick={() => setEscolhido(null)}>Cancelar</button>
        </Folha>
      )}
    </main>
  );
}
