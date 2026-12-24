// Peças do Festival de Inverno (24/12 a 01/01). Os números vêm de src/lib/dominio.ts.
import { useEffect, useRef, useState } from "react";
import { useDados } from "../lib/dados";
import { FESTIVAL, YETI, addDays, presenteDe, trofeuDeGelo, usaGorro, yeti } from "../lib/dominio";
import { abrirPresente, useFechado } from "../lib/presente";
import { Info } from "./Info";
import { Folha } from "./Ouro";
import { Arte, Cartao, Icone, Moeda, Sprite } from "./ui";

function Regras() {
  return (
    <Info titulo="Festival de Inverno">
      <ul className="regras-ouro">
        <li>De 24/12 a 01/01.</li>
        <li>O ranking descansa: esses dias não contam.</li>
        <li>A sequência de metas não quebra.</li>
        <li>O check-in continua valendo ouro e ataca o Yeti.</li>
        <li>Um presente por dia, de 1 a 5 de ouro.</li>
        <li>Registrar em 01/01 antes do meio-dia dá a medalha Primeiro Sol.</li>
      </ul>
    </Info>
  );
}

export function Faixa() {
  const { hoje } = useDados();
  let faltam = 0;
  for (let d = hoje; d < FESTIVAL.fim; d = addDays(d, 1)) faltam++;
  return (
    <div className="faixa">
      <span className="px">❄ Festival de Inverno</span>
      <span className="resta">{faltam === 0 ? "último dia" : `${faltam === 1 ? "falta 1 dia" : `faltam ${faltam} dias`}`}</span>
      <Regras />
    </div>
  );
}

export function CartaoYeti() {
  const { checkins } = useDados();
  const y = yeti(checkins);
  const anterior = useRef({ hp: y.hp, n: checkins.length });
  const [dano, setDano] = useState<{ v: number; n: number } | null>(null);
  useEffect(() => {
    const antes = anterior.current; // lido antes de atualizar a referência
    anterior.current = { hp: y.hp, n: checkins.length };
    const v = antes.hp - y.hp;
    // A primeira leva de dados não é um golpe, é o carregamento.
    if (antes.n > 0 && v > 0) setDano(d => ({ v, n: (d?.n ?? 0) + 1 }));
  }, [y.hp, checkins.length]);
  return (
    <Cartao className="chefe">
      <Arte nome={y.hp ? "yeti" : "yeti-vencido"} size={80} />
      <div className="chefe-corpo">
        <div className="bloco-topo">
          <b>Yeti Dorminhoco</b>
          <Info titulo="Dano no Yeti">
            <div className="ouro-lista">
              {YETI.danos.map(f => <div key={f.rotulo} className="ouro-lin"><span>{f.rotulo}</span><span className="mais">−{f.dano}</span></div>)}
              <div className="ouro-lin total"><span>Se cair até 01/01</span><span className="mais">+{YETI.premio} ouro</span></div>
            </div>
            <p className="sub">Vida: {YETI.vidaPorPessoa} por pessoa que registrou pelo menos {YETI.minRegistros} vezes entre 10 e 23/12.</p>
          </Info>
        </div>
        <div className="vida" role="progressbar" aria-label="Vida do Yeti" aria-valuemin={0} aria-valuemax={y.max} aria-valuenow={y.hp}><i style={{ width: `${(y.hp / y.max) * 100}%` }} /></div>
        <span className="sub">{y.hp ? `${y.hp} de ${y.max}` : "Derrotado!"}</span>
      </div>
      {dano && <span key={dano.n} className="dano">−{dano.v}</span>}
    </Cartao>
  );
}

/** Aparece para quem atacou, depois que o Yeti cai. */
export function TrofeuGanho() {
  const { user, perfis, checkins, compras } = useDados();
  const y = yeti(checkins);
  if (!user || !trofeuDeGelo(user.uid, y)) return null;
  return (
    <Cartao destaque className="heroi">
      <Arte nome="trofeu" size={96} />
      <b className="px pequeno">Troféu de Gelo</b>
      <span className="ficha-ouro grande"><Moeda size={20} />+{YETI.premio}</span>
      <div className="turma">{perfis.filter(p => y.atacantes.includes(p.uid)).map(p => <Sprite key={p.uid} char={p.char} pose="acordado" size={48} gorro={usaGorro(p, compras)} />)}</div>
    </Cartao>
  );
}

export function Medalha({ hora }: { hora: string }) {
  return (
    <Cartao destaque className="heroi">
      <Arte nome="medalha" size={96} />
      <b className="px pequeno">Primeiro Sol de 2027</b>
      <span className="hora">{hora}</span>
    </Cartao>
  );
}

export function Presente() {
  const { user, hoje } = useDados();
  const fechado = useFechado(user?.uid, hoje);
  const [aberto, setAberto] = useState<number | null>(null);
  if (!user) return null;
  const abrir = () => { setAberto(presenteDe(user.uid, hoje)); abrirPresente(user.uid, hoje); };
  return (
    <>
      {fechado > 0 && (
        <Cartao destaque className="presente" onClick={abrir}>
          <Arte nome="presente" size={56} />
          <b>Presente do dia</b>
          <span className="mais">Abrir</span>
        </Cartao>
      )}
      {aberto !== null && (
        <Folha titulo="Presente do dia" onFechar={() => setAberto(null)}>
          <div className="folha-presente">
            <Arte nome="presente-aberto" size={128} />
            <span className="hora">+{aberto}</span>
            <span className="sub">de ouro</span>
          </div>
          <button type="button" className="botao" onClick={() => setAberto(null)}>Guardar</button>
        </Folha>
      )}
    </>
  );
}

export function Descanso() {
  return (
    <Cartao className="descanso">
      <Icone nome="escudo" size={22} className="escudo" />
      <div><b>Descanso na taverna</b><span className="sub">parado em 23/12, volta em 02/01</span></div>
    </Cartao>
  );
}
