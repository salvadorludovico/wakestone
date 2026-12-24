import { useDados } from "../lib/dados";
import { fmtMin, itemDe, ouroDosDias, ouroGanho, ouroGasto, rotuloDia, saldoOuro } from "../lib/dominio";
import { irPara } from "../lib/route";
import { Cartao, Moeda } from "../components/ui";

const pessoas = (n: number) => (n === 1 ? "1 pessoa acordou depois de você" : `${n} pessoas acordaram depois de você`);

/** O histórico de ouro de quem está logado: por dia, o que rendeu o registro, as pessoas depois, a meta e o que foi gasto. */
export function OuroHistorico() {
  const { user, checkins, metas, compras, sugestoes, hoje } = useDados();
  if (!user) return null;
  const dias = ouroDosDias(user.uid, checkins, metas);
  const minhas = compras.filter(c => c.uid === user.uid);
  // O dia de uma compra é o de Brasília, o mesmo dos check-ins.
  const diaDe = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
  const porDia = new Map(dias.map(d => [d.day, d]));
  const comprasDoDia = new Map<string, typeof minhas>();
  for (const c of minhas) { const k = diaDe(c.at); comprasDoDia.set(k, [...(comprasDoDia.get(k) ?? []), c]); }
  const lista = [...new Set([...porDia.keys(), ...comprasDoDia.keys()])].sort().reverse();

  return (
    <main className="tela">
      <header className="topo">
        <div>
          <button type="button" className="link voltar" onClick={() => irPara("#/hoje")}>‹ Voltar</button>
          <h1 className="px">Ouro</h1>
        </div>
      </header>
      <Cartao destaque className="resumo-ouro">
        <span className="ficha-ouro grande"><Moeda size={30} />{saldoOuro(user.uid, checkins, metas, compras)}</span>
        <p className="sub">Ganho: <b>{ouroGanho(user.uid, checkins, metas)}</b> · Gasto: <b>{ouroGasto(user.uid, compras)}</b></p>
      </Cartao>

      {lista.length === 0 && <p className="vazio">Nenhum ouro ainda. Registre o Acordei! para começar.</p>}
      <div className="lista">
        {lista.map(d => {
          const o = porDia.get(d);
          const gastos = comprasDoDia.get(d) ?? [];
          const saldoDia = (o?.total ?? 0) - gastos.reduce((s, c) => s + c.preco, 0);
          return (
            <Cartao key={d} className="dia-ouro">
              <div className="dia-ouro-topo"><b>{d === hoje ? "hoje" : rotuloDia(d)}</b><span className={`mais ${saldoDia < 0 ? "neg" : ""}`}>{saldoDia >= 0 ? "+" : "−"}{Math.abs(saldoDia)}</span></div>
              <div className="ouro-lista">
                {o && (
                  <>
                    <div className="ouro-lin"><span>Acordei!</span><span className="mais">+{o.checkin}</span></div>
                    <div className="ouro-lin"><span>{pessoas(o.depois)}</span><span className="mais">+{o.depois}</span></div>
                    {o.presente > 0 && <div className="ouro-lin"><span>Presente do dia</span><span className="mais">+{o.presente}</span></div>}
                    {o.chefe > 0 && <div className="ouro-lin"><span>Yeti derrotado</span><span className="mais">+{o.chefe}</span></div>}
                    <div className="ouro-lin"><span>{o.meta === null ? "Sem meta" : `Meta das ${fmtMin(o.meta)} ${o.bateu ? "cumprida" : "não cumprida"}`}</span><span className={`mais ${o.bonus ? "" : "zero"}`}>+{o.bonus}</span></div>
                  </>
                )}
                {gastos.map(c => (
                  <div key={c.id} className="ouro-lin"><span>Comprou {itemDe(c.item, sugestoes)?.nome ?? c.item}</span><span className="mais neg">−{c.preco}</span></div>
                ))}
              </div>
            </Cartao>
          );
        })}
      </div>
    </main>
  );
}
