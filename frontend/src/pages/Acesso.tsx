import { useState, type FormEvent } from "react";
import { entrar, registrar, salvarToken, type Usuario } from "../api";

type Props = { aoEntrar: (usuario: Usuario) => void };

export default function Acesso({ aoEntrar }: Props) {
  const [modoCadastro, setModoCadastro] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const sessao = modoCadastro
        ? await registrar(nome, email, senha)
        : await entrar(email, senha);
      salvarToken(sessao.token);
      aoEntrar(sessao.usuario);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível continuar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="acesso-shell">
      <section className="acesso-apresentacao" aria-label="Sobre o Rumo">
        <a href="/" className="acesso-logo">
          <span className="brand-mark"><img src="/logo.png" alt="" className="brand-logo" /></span>
          <span>Rumo</span>
        </a>
        <div className="acesso-mensagem">
          <span className="acesso-eyebrow">SEU DINHEIRO, NO RUMO CERTO</span>
          <h1>Clareza para cuidar melhor do que é seu.</h1>
          <p>Acompanhe suas contas, organize seus planos e veja sua vida financeira avançar.</p>
          <div className="acesso-destaque"><span className="acesso-destaque-icone">↗</span><span>Uma visão simples para decisões melhores.</span></div>
        </div>
      </section>

      <section className="acesso-formulario">
        <div className="acesso-formulario-inner">
          <div className="acesso-topo-mobile"><span className="brand-mark"><img src="/logo.png" alt="" className="brand-logo" /></span> Rumo</div>
          <span className="acesso-etiqueta">ÁREA PESSOAL</span>
          <h2>{modoCadastro ? "Crie sua conta" : "Bem-vindo de volta"}</h2>
          <p className="acesso-subtitulo">{modoCadastro ? "Comece a organizar sua vida financeira." : "Entre para continuar de onde você parou."}</p>

          <form onSubmit={enviar} className="acesso-form">
            {modoCadastro && <label className="form-group"><span className="form-label">Nome</span><input className="form-input acesso-input" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como podemos chamar você?" required minLength={2} /></label>}
            <label className="form-group"><span className="form-label">E-mail</span><input className="form-input acesso-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" required /></label>
            <label className="form-group"><span className="form-label">Senha</span><input className="form-input acesso-input" type="password" autoComplete={modoCadastro ? "new-password" : "current-password"} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder={modoCadastro ? "Pelo menos 8 caracteres" : "Sua senha"} required minLength={modoCadastro ? 8 : undefined} /></label>
            {erro && <p className="acesso-erro" role="alert">{erro}</p>}
            <button className="btn btn-primary btn-block acesso-submit" type="submit" disabled={enviando}>{enviando ? "Aguarde..." : modoCadastro ? "Criar minha conta" : "Entrar na minha conta"}<span aria-hidden="true">→</span></button>
          </form>

          <p className="acesso-alternativa">{modoCadastro ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}<button type="button" onClick={() => { setModoCadastro(!modoCadastro); setErro(""); }}>{modoCadastro ? "Fazer login" : "Cadastre-se"}</button></p>
        </div>
      </section>
    </main>
  );
}
