import { useDados } from "../lib/dados";
import { conta, diasDoPeriodo, fmtMin, linhas, minutosDoDia, rotuloDia, vencedoresPorDia, emFestival, usaGorro } from "../lib/dominio";
import { irPara, type Rota } from "../lib/route";
import { Cartao, Escudo, Icone, Sprite } from "../components/ui";

export function Historico({ rota }: { rota: Rota }) {
  const { perfis, checkins, compras, hoje, user } = useDados();
  const uid = rota.uid ?? user?.uid;
  const perfil = perfis.find(p => p.uid === uid);
  if (!perfil) return <main className="tela"><p className="vazio">Pessoa não encontrada.</p></main>;

  const lista = [...perfis].sort((a, b) => (a.uid === user?.uid ? -1 : b.uid === user?.uid ? 1 : a.nick.localeCompare(b.nick, "pt-BR")));
  const dias = diasDoPeriodo(hoje, 30).reverse();
  const meus = new Map(checkins.filter(c => c.uid === perfil.uid).map(c => [c.day, c]));
  const venc = vencedoresPorDia(perfis, checkins, dias);
  // Só os dias com registro (e hoje, mesmo sem); os dias vazios seguidos viram uma linha só.
  const grupos: { de: string; dia?: string; vazios?: number }[] = [];
  for (const d of dias) {
    if (meus.has(d) || d === hoje) { grupos.push({ de: d, dia: d }); continue; }
    const ult = grupos[grupos.length - 1];
    if (ult?.vazios) ult.vazios++; else grupos.push({ de: d, vazios: 1 });
  }
  const resumo = linhas([perfil], checkins, hoje, 30)[0];

  return (
    <main className="tela">
      <header className="topo"><h1 className="px">Histórico</h1></header>
      <div className="fichas" role="tablist" aria-label="Pessoa">
        {lista.map(p => (
          <button key={p.uid} role="tab" aria-selected={p.uid === perfil.uid} className={`ficha ${p.uid === perfil.uid ? "on" : ""}`} onClick={() => irPara(`#/historico/${p.uid}`)}>
            <Sprite char={p.char} pose="idle" size={36} gorro={usaGorro(p, compras)} />
            <span>{p.uid === user?.uid ? "Você" : p.nick}</span>
          </button>
        ))}
      </div>

      <Cartao destaque className="resumo">
        <Sprite char={perfil.char} pose="acordado" size={64} gorro={usaGorro(perfil, compras)} />
        <div>
          <b>{perfil.nick}{perfil.shield && <Escudo />}</b>
          <p className="sub">Últimos 30 dias: {resumo.dias} {resumo.dias === 1 ? "dia contado" : "dias contados"}{resumo.dias > 0 && `, média ${fmtMin(resumo.media)}`}, {resumo.vitorias} {resumo.vitorias === 1 ? "vitória" : "vitórias"}.</p>
        </div>
      </Cartao>

      <div className="lista">
        {grupos.map(g => {
          if (g.vazios) return <p key={g.de} className="dias-vazios">{g.vazios} {g.vazios === 1 ? "dia" : "dias"} sem registro</p>;
          const d = g.dia!;
          const c = meus.get(d);
          const blind = !conta(perfil, d);
          const ganhou = venc.get(d) === perfil.uid;
          return (
            <div key={d} className={`dia ${c ? "tem" : ""} ${d === hoje ? "hoje" : ""}`}>
              <span className="rot">{d === hoje ? "hoje" : rotuloDia(d)}</span>
              <span className="meio">
                {ganhou && <Icone nome="coroa" size={14} className="ouro" title="Primeiro do dia" />}
                {c && (emFestival(d) ? <small className="nao-conta">não conta (festa)</small> : blind && <small className="nao-conta">não conta (escudo)</small>)}
              </span>
              <span className="hora peq">{c ? fmtMin(minutosDoDia(c.at)) : "ainda não"}</span>
            </div>
          );
        })}
      </div>
    </main>
  );
}
