import { DadosProvider, useDados } from "./lib/dados";
import { irPara, useRota, type Aba } from "./lib/route";
import { Icone, type NomeIcone } from "./components/ui";
import { Neve } from "./components/Neve";
import { emFestival } from "./lib/dominio";
import { Entrar } from "./screens/Entrar";
import { Onboarding } from "./screens/Onboarding";
import { Hoje } from "./screens/Hoje";
import { Ranking } from "./screens/Ranking";
import { Historico } from "./screens/Historico";
import { Perfil } from "./screens/Perfil";
import { Mercador } from "./screens/Mercador";
import { OuroHistorico } from "./screens/OuroHistorico";
import { Recado } from "./screens/Recado";

const ABAS: { aba: Aba; rotulo: string; icone: NomeIcone; hash: string }[] = [
  { aba: "hoje", rotulo: "Hoje", icone: "sol", hash: "#/hoje" },
  { aba: "ranking", rotulo: "Ranking", icone: "trofeu", hash: "#/ranking/7" },
  { aba: "mercador", rotulo: "Mercador", icone: "bolsa", hash: "#/mercador" },
  { aba: "historico", rotulo: "Histórico", icone: "calendario", hash: "#/historico" },
  { aba: "perfil", rotulo: "Perfil", icone: "pessoa", hash: "#/perfil" }
];

function Conteudo() {
  const { user, perfil, hoje } = useDados();
  const rota = useRota();
  if (user === undefined || (user && perfil === undefined)) return <main className="tela centro"><p className="px">Acordando...</p></main>;
  if (!user) return <Entrar />;
  if (!perfil) return <Onboarding />;
  return (
    <>
      {emFestival(hoje) && <Neve />}
      {rota.aba === "hoje" && <Hoje />}
      {rota.aba === "ranking" && <Ranking rota={rota} />}
      {rota.aba === "mercador" && <Mercador />}
      {rota.aba === "ouro" && <OuroHistorico />}
      {rota.aba === "historico" && <Historico rota={rota} />}
      {rota.aba === "perfil" && <Perfil />}
      {rota.aba === "recado" && <Recado />}
      <nav className="abas" aria-label="Seções">
        {ABAS.map(a => (
          <button key={a.aba} className={rota.aba === a.aba ? "on" : ""} aria-current={rota.aba === a.aba ? "page" : undefined} onClick={() => irPara(a.hash)}>
            <Icone nome={a.icone} size={22} />
            <span>{a.rotulo}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

export default function App() {
  return <DadosProvider><Conteudo /></DadosProvider>;
}
