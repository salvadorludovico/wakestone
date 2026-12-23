import { useState, type FormEvent } from "react";
import { criarConta, entrar } from "../lib/dados";
import { USUARIO_RE, normalizaUsuario } from "../lib/dominio";
import { Sprite } from "../components/ui";

function erroDe(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  if (code === "auth/email-already-in-use") return "Esse usuário já existe. Escolha outro, ou entre se for você.";
  if (code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password") return "Usuário ou senha incorretos.";
  if (code === "auth/weak-password") return "A senha precisa ter pelo menos 6 caracteres.";
  if (code === "auth/too-many-requests") return "Muitas tentativas. Espere um pouco e tente de novo.";
  if (code === "auth/network-request-failed") return "Sem conexão. Confira a internet e tente de novo.";
  return "Não deu certo. Tente de novo.";
}

export function Entrar() {
  const [novo, setNovo] = useState(false);
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const u = normalizaUsuario(usuario);
    if (!USUARIO_RE.test(u)) return setErro("O usuário precisa ter de 3 a 20 caracteres: letras minúsculas, números, ponto ou sublinhado.");
    if (novo && senha.length < 6) return setErro("A senha precisa ter pelo menos 6 caracteres.");
    if (novo && senha !== conf) return setErro("As senhas não são iguais.");
    setErro(""); setOcupado(true);
    try { await (novo ? criarConta(u, senha) : entrar(u, senha)); }
    catch (err) { setErro(erroDe(err)); }
    finally { setOcupado(false); }
  }

  return (
    <main className="tela entrada">
      <div className="logo">
        <div className="elenco">{["louva", "sapo", "lagarto", "tartaruga"].map(c => <Sprite key={c} char={c} pose="idle" size={64} />)}</div>
        <h1 className="px">Wakestone</h1>
        <p>Quem acorda mais cedo?</p>
      </div>
      <div className="cartao">
        <div className="abas2" role="tablist">
          <button role="tab" aria-selected={!novo} className={!novo ? "on" : ""} onClick={() => { setNovo(false); setErro(""); }}>Entrar</button>
          <button role="tab" aria-selected={novo} className={novo ? "on" : ""} onClick={() => { setNovo(true); setErro(""); }}>Criar conta</button>
        </div>
        <form onSubmit={enviar} className="form">
          <label>Usuário
            <input value={usuario} onChange={e => setUsuario(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" maxLength={20} placeholder="ex.: salvador" />
          </label>
          <label>Senha
            <input type="password" value={senha} onChange={e => setSenha(e.target.value)} autoComplete={novo ? "new-password" : "current-password"} maxLength={72} />
          </label>
          {novo && (
            <label>Confirmar senha
              <input type="password" value={conf} onChange={e => setConf(e.target.value)} autoComplete="new-password" maxLength={72} />
            </label>
          )}
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="botao" disabled={ocupado || !usuario || !senha}>{ocupado ? "Aguarde..." : novo ? "Criar conta" : "Entrar"}</button>
          {novo && <p className="nota">Não há recuperação de senha. Se esquecer, peça ao dono do app para redefinir.</p>}
        </form>
      </div>
    </main>
  );
}
