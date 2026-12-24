import { useDados } from "../lib/dados";
import { fmtMin, ouroGanho, ranking, emFestival, usaGorro, type Linha, type Periodo } from "../lib/dominio";
import { irPara, type Rota } from "../lib/route";
import { Cartao, Escudo, Icone, Moeda, Sprite, Titulo } from "../components/ui";
import { ContadorOuro } from "../components/Ouro";
import { Info } from "../components/Info";
import { Descanso } from "../components/Festa";

const dias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;
const vit = (n: number) => `${n} ${n === 1 ? "vitória" : "vitórias"}`;

export function Ranking({ rota }: { rota: Rota }) {
  const { perfis, checkins, metas, compras, hoje, user } = useDados();
  const periodo: Periodo = rota.periodo ?? 7;
  const { ranqueados, fora } = ranking(perfis, checkins, hoje, periodo);
  const ir = (l: Linha) => irPara(`#/historico/${l.perfil.uid}`);

  return (
    <main className="tela">
      <header className="topo">
        <div className="titulo-info"><h1 className="px">Ranking</h1>
          <Info titulo="Como conta">
            <ul className="regras-ouro">
              <li>A ordem é pela média da hora em que cada um acordou nos últimos {periodo} dias. Quem acorda mais cedo fica por cima.</li>
              <li>Todo mundo entra a partir do primeiro check-in. A média é só dos dias em que a pessoa registrou, e a contagem de dias aparece ao lado: média de 1 dia é média de 1 dia.</li>
              <li>O ouro ao lado da hora é o total ganho desde o começo, sem descontar o que foi gasto no Mercador. Ele não muda a ordem.</li>
              <li>Vitória é ser o primeiro a acordar no dia, com pelo menos duas pessoas registradas.</li>
              <li>Com o escudo ligado, sábado e domingo não contam nem a favor nem contra.</li>
              <li>Empate: mesma média no minuto, mesmos dias e mesmas vitórias. Antes disso, quem tem mais dias e depois mais vitórias fica na frente.</li>
            </ul>
          </Info>
        </div>
        <ContadorOuro />
      </header>
      {emFestival(hoje) && <Descanso />}
      <div className="abas2" role="tablist">
        {([7, 30] as const).map(p => (
          <button key={p} role="tab" aria-selected={periodo === p} className={periodo === p ? "on" : ""} onClick={() => irPara(`#/ranking/${p}`)}>{p} dias</button>
        ))}
      </div>

      {ranqueados.length === 0 && <p className="vazio">Ninguém registrou nesse período ainda. Acorde e registre!</p>}
      {ranqueados.length > 0 && <p className="rotulo-coluna">média da hora que acorda</p>}
      <div className="lista">
        {ranqueados.map(l => (
          <Cartao key={l.perfil.uid} destaque={l.perfil.uid === user?.uid} className="linha alta" onClick={() => ir(l)}>
            <span className={`pos ${l.pos === 1 ? "ouro" : ""}`}>{l.pos === 1 ? <Icone nome="trofeu" size={16} /> : `${l.pos}º`}</span>
            <Sprite char={l.perfil.char} pose="acordado" size={48} gorro={usaGorro(l.perfil, compras)} />
            <span className="nome">
              <span>{l.perfil.nick}{l.perfil.shield && <Escudo />}</span>
              <small>{dias(l.dias)} · {vit(l.vitorias)}{l.empate && " · empate"}</small>
            </span>
            <span className="coluna-dir">
              <span className="hora peq">{fmtMin(l.media)}</span>
              <span className="ouro-col" title="Ouro ganho desde o começo"><Moeda size={13} />{ouroGanho(l.perfil.uid, checkins, metas)}</span>
            </span>
          </Cartao>
        ))}
      </div>

      {fora.length > 0 && (
        <>
          <Titulo>Sem check-in no período</Titulo>
          <div className="lista">
            {fora.map(l => (
              <Cartao key={l.perfil.uid} className="linha dorme" onClick={() => ir(l)}>
                <Sprite char={l.perfil.char} pose="idle" size={40} gorro={usaGorro(l.perfil, compras)} />
                <span className="nome"><span>{l.perfil.nick}{l.perfil.shield && <Escudo />}</span></span>
              </Cartao>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
