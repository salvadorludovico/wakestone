import { useState } from "react";
import { aceitar, contrapropor, retirar, sugerir, useDados } from "../lib/dados";
import { ofertaAtual, podeResponder, podeRetirar, SUGESTAO, usaGorro, type Sugestao } from "../lib/dominio";
import { Cartao, Icone, Moeda, Sprite, Titulo } from "./ui";
import { Folha } from "./Ouro";
import { Info } from "./Info";

type Aberta = { tipo: "novo" } | { tipo: "contra" | "aceitar" | "retirar"; id: string } | null;

/** O mural do Mercador: sugestões de item esperando alguém aceitar. As aceitas sobem para a prateleira. */
export function Mural() {
  const { user, sugestoes } = useDados();
  const [aberta, setAberta] = useState<Aberta>(null);
  if (!user) return null;
  const abertas = sugestoes.filter(s => !s.aceitaPor);
  // Se a sugestão sumiu ou foi aceita enquanto a folha estava aberta, a folha fecha.
  const alvo = aberta && aberta.tipo !== "novo" ? abertas.find(s => s.id === aberta.id) : undefined;
  const fechar = () => setAberta(null);

  return (
    <>
      <div className="bloco-topo">
        <div className="cab-mural">
          <Titulo>Mural</Titulo>
          <Info titulo="Como funciona">
            <ul className="regras-ouro">
              <li>Qualquer pessoa sugere um item e o preço.</li>
              <li>Quem não fez a última oferta pode <b>aceitar</b> ou <b>contrapor</b>.</li>
              <li>Aceito, vai para a prateleira. Compra quem quiser, quantas vezes quiser.</li>
              <li>Só quem sugeriu pode retirar.</li>
            </ul>
          </Info>
        </div>
        <button type="button" className="passo mais-item" aria-label="Sugerir item" onClick={() => setAberta({ tipo: "novo" })}><Icone nome="mais" size={18} /></button>
      </div>

      {abertas.length === 0 && (
        <div className="prateleira-vazia">
          <Icone nome="pergaminho" size={56} />
          <p>Que item falta na loja?</p>
          <button type="button" className="botao sec pequeno" onClick={() => setAberta({ tipo: "novo" })}>Sugerir item</button>
        </div>
      )}
      <div className="lista">
        {abertas.map(s => <Pedido key={s.id} s={s} abrir={tipo => setAberta({ tipo, id: s.id })} />)}
      </div>

      {aberta?.tipo === "novo" && <NovoPedido onFechar={fechar} />}
      {aberta?.tipo === "contra" && alvo && <Contraproposta s={alvo} onFechar={fechar} />}
      {aberta?.tipo === "aceitar" && alvo && <Aceitar s={alvo} onFechar={fechar} />}
      {aberta?.tipo === "retirar" && alvo && <Retirar s={alvo} onFechar={fechar} />}
    </>
  );
}

function useGente() {
  const { user, perfis, compras } = useDados();
  return (uid: string) => {
    const p = perfis.find(x => x.uid === uid);
    return { nome: uid === user?.uid ? "você" : p?.nick ?? "alguém", sprite: <Sprite char={p?.char ?? "sapo"} pose="acordado" size={28} gorro={!!p && usaGorro(p, compras)} /> };
  };
}

function Preco({ valor }: { valor: number }) {
  return <span className="ficha-ouro"><Moeda size={16} />{valor}</span>;
}

function Pedido({ s, abrir }: { s: Sugestao; abrir: (tipo: "contra" | "aceitar" | "retirar") => void }) {
  const { user } = useDados();
  const gente = useGente();
  const [historico, setHistorico] = useState(false);
  if (!user) return null;
  const atual = ofertaAtual(s);
  const autor = gente(s.uid);
  const responde = podeResponder(s, user.uid);
  const trilha = s.ofertas.map(o => o.preco);
  return (
    <Cartao className="pedido">
      <div className="pedido-topo">
        <div><b>{s.nome}</b>{s.detalhe && <p className="sub">{s.detalhe}</p>}</div>
        <Preco valor={atual.preco} />
      </div>
      {atual.recado && <p className="recado">“{atual.recado}”</p>}
      <div className="pedido-meta">
        <span className="autor">{autor.sprite}{autor.nome}</span>
        {s.ofertas.length > 1 && (
          <button type="button" className="trilha" aria-expanded={historico} aria-label="Histórico de ofertas" onClick={() => setHistorico(!historico)}>
            {trilha.length > 3 ? "… → " : ""}{trilha.slice(-3).join(" → ")} {historico ? "⌃" : "⌄"}
          </button>
        )}
      </div>
      {historico && (
        <div className="ouro-lista">
          {s.ofertas.map((o, i) => {
            const q = gente(o.uid);
            return <div key={i} className="ouro-lin"><span className="autor">{q.sprite}<span>{q.nome}{o.recado && <small>“{o.recado}”</small>}</span></span><span className="mais">{o.preco}</span></div>;
          })}
        </div>
      )}
      <div className="pedido-acoes">
        {responde ? (
          <>
            <button type="button" className="botao pequeno" onClick={() => abrir("aceitar")}>Aceitar por {atual.preco}</button>
            <button type="button" className="botao sec pequeno" onClick={() => abrir("contra")}>Contrapor</button>
          </>
        ) : <span className="espera">{s.ofertas.length > 1 ? "Sua oferta, aguardando" : "Aguardando alguém"}</span>}
        {podeRetirar(s, user.uid) && <button type="button" className="link" onClick={() => abrir("retirar")}>Retirar</button>}
      </div>
    </Cartao>
  );
}

/** Grava e fecha a folha; se falhar, a folha fica com o aviso. */
function useGravar(onFechar: () => void) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const gravar = async (f: () => Promise<unknown>) => {
    setOcupado(true); setErro("");
    try { await f(); onFechar(); }
    catch { setErro("Não foi possível agora. Tente de novo."); setOcupado(false); }
  };
  return { ocupado, erro, gravar };
}

const precoValido = (v: number) => Number.isInteger(v) && v >= SUGESTAO.precoMin && v <= SUGESTAO.precoMax;

/** Preço em ouro: digitado ou em passos de 1. O texto pode ficar vazio enquanto se digita. */
function CampoPreco({ valor, onMudar }: { valor: string; onMudar: (v: string) => void }) {
  const passo = (d: number) => onMudar(String(Math.min(SUGESTAO.precoMax, Math.max(SUGESTAO.precoMin, (Number(valor) || 0) + d))));
  return (
    <div className="campo">
      <span>Preço em ouro, de {SUGESTAO.precoMin} a {SUGESTAO.precoMax}</span>
      <div className="preco-campo">
        <button type="button" className="passo" aria-label="Menos 1" onClick={() => passo(-1)}>−</button>
        <Moeda size={28} />
        <input aria-label="Preço em ouro" inputMode="numeric" value={valor} onChange={e => onMudar(e.target.value.replace(/\D/g, "").slice(0, 3))} />
        <button type="button" className="passo" aria-label="Mais 1" onClick={() => passo(1)}>+</button>
      </div>
    </div>
  );
}

function NovoPedido({ onFechar }: { onFechar: () => void }) {
  const { user } = useDados();
  const [nome, setNome] = useState("");
  const [detalhe, setDetalhe] = useState("");
  const [preco, setPreco] = useState("20");
  const { ocupado, erro, gravar } = useGravar(onFechar);
  const pronto = nome.trim().length >= SUGESTAO.nomeMin && precoValido(Number(preco));
  return (
    <Folha titulo="Novo pedido" onFechar={onFechar}>
      <h3 className="px pequeno">Novo pedido</h3>
      <form className="bloco" onSubmit={e => { e.preventDefault(); if (pronto && !ocupado) gravar(() => sugerir(user!.uid, nome.trim(), detalhe.trim(), Number(preco))); }}>
        <label>O que é<input value={nome} maxLength={SUGESTAO.nome} onChange={e => setNome(e.target.value)} /></label>
        <label>Detalhe (opcional)<input value={detalhe} maxLength={SUGESTAO.detalhe} onChange={e => setDetalhe(e.target.value)} /></label>
        <CampoPreco valor={preco} onMudar={setPreco} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button type="submit" className="botao" disabled={!pronto || ocupado}>Pendurar no mural</button>
        <button type="button" className="botao sec" disabled={ocupado} onClick={onFechar}>Cancelar</button>
      </form>
    </Folha>
  );
}

function Contraproposta({ s, onFechar }: { s: Sugestao; onFechar: () => void }) {
  const { user } = useDados();
  const atual = ofertaAtual(s);
  const [preco, setPreco] = useState(String(atual.preco));
  const [recado, setRecado] = useState("");
  const { ocupado, erro, gravar } = useGravar(onFechar);
  const novo = Number(preco);
  // Precisa mudar o preço ou dizer alguma coisa, e alguém pode ter respondido enquanto a folha estava aberta.
  const pronto = precoValido(novo) && (novo !== atual.preco || recado.trim() !== "") && podeResponder(s, user!.uid) && s.ofertas.length < SUGESTAO.ofertas;
  return (
    <Folha titulo="Contraproposta" onFechar={onFechar}>
      <h3 className="px pequeno">Contraproposta</h3>
      <p><b>{s.nome}</b> <span className="sub">está em {atual.preco}</span></p>
      <form className="bloco" onSubmit={e => { e.preventDefault(); if (pronto && !ocupado) gravar(() => contrapropor(s, { uid: user!.uid, preco: novo, recado: recado.trim() })); }}>
        <CampoPreco valor={preco} onMudar={setPreco} />
        <label>Recado (opcional)<input value={recado} maxLength={SUGESTAO.recado} onChange={e => setRecado(e.target.value)} /></label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button type="submit" className="botao" disabled={!pronto || ocupado}>{precoValido(novo) ? `Propor ${novo}` : "Propor"}</button>
        <button type="button" className="botao sec" disabled={ocupado} onClick={onFechar}>Cancelar</button>
      </form>
    </Folha>
  );
}

function Aceitar({ s, onFechar }: { s: Sugestao; onFechar: () => void }) {
  const { user } = useDados();
  const atual = ofertaAtual(s);
  const { ocupado, erro, gravar } = useGravar(onFechar);
  return (
    <Folha titulo="Pôr na loja" onFechar={onFechar}>
      <h3 className="px pequeno">Pôr na loja</h3>
      <p><b>{s.nome}</b> por <b>{atual.preco} de ouro</b>{atual.recado && <>, com “{atual.recado}”</>}.</p>
      <p className="sub">Depois de aceito, o item não muda.</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button type="button" className="botao" disabled={ocupado || !podeResponder(s, user!.uid)} onClick={() => gravar(() => aceitar(user!.uid, s))}>Aceitar</button>
      <button type="button" className="botao sec" disabled={ocupado} onClick={onFechar}>Cancelar</button>
    </Folha>
  );
}

function Retirar({ s, onFechar }: { s: Sugestao; onFechar: () => void }) {
  const { ocupado, erro, gravar } = useGravar(onFechar);
  return (
    <Folha titulo="Retirar pedido" onFechar={onFechar}>
      <h3 className="px pequeno">Retirar pedido</h3>
      <p>Tirar <b>{s.nome}</b> do mural?</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button type="button" className="botao" disabled={ocupado} onClick={() => gravar(() => retirar(s))}>Retirar</button>
      <button type="button" className="botao sec" disabled={ocupado} onClick={onFechar}>Cancelar</button>
    </Folha>
  );
}
