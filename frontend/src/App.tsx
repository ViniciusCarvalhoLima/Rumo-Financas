import { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, NavLink } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Transacoes from "./pages/Transacoes";
import Investimento from "./pages/Investimento";
import Orcamentos from "./pages/Orcamentos";
import Acesso from "./pages/Acesso";
import { IconDashboard, IconList, IconTrend, IconWallet } from "./components/Icons";
import ThemeToggle from "./components/ThemeToggle";
import SaldoBadge from "./components/SaldoBadge";
import SaldoProvider from "./hooks/SaldoProvider";
import { limparToken, sair, usuarioAtual, type Usuario } from "./api";

function AreaFinanceira({ usuario, aoSair }: { usuario: Usuario; aoSair: () => void }) {
  return <SaldoProvider><Router>
    <div className="app">
      <nav className="navbar">
        <div className="container navbar-inner">
          <NavLink to="/" className="navbar-brand"><span className="brand-mark"><img src="/logo.png" alt="" aria-hidden="true" className="brand-logo" /></span><span className="brand-text">Rumo<small>Controle financeiro pessoal</small></span></NavLink>
          <SaldoBadge />
            <div className="navbar-links">
              <NavLink to="/" end className={({ isActive }) => `navbar-link${isActive ? " active" : ""}`}><IconDashboard size={16} />Dashboard</NavLink>
              <NavLink to="/transacoes" className={({ isActive }) => `navbar-link${isActive ? " active" : ""}`}><IconList size={16} />Transações</NavLink>
              <NavLink to="/investimento" className={({ isActive }) => `navbar-link${isActive ? " active" : ""}`}><IconTrend size={16} />Investimento</NavLink>
              <NavLink to="/orcamentos" className={({ isActive }) => `navbar-link${isActive ? " active" : ""}`}><IconWallet size={16} />Orçamentos</NavLink>
          </div>
          <ThemeToggle />
          <div className="navbar-right">
            <div className="conta-usuario">
              <span className="conta-avatar" aria-hidden="true">{usuario.nome.trim().charAt(0).toLocaleUpperCase("pt-BR")}</span>
              <span className="conta-nome">{usuario.nome.trim().split(/\s+/)[0]}</span>
              <span className="conta-divisor" aria-hidden="true" />
              <button type="button" onClick={aoSair}><span aria-hidden="true">↗</span> Sair</button>
            </div>
          </div>
        </div>
      </nav>
      <main className="main"><div className="container"><Routes><Route path="/" element={<Dashboard />} /><Route path="/transacoes" element={<Transacoes />} /><Route path="/investimento" element={<Investimento />} /><Route path="/orcamentos" element={<Orcamentos />} /></Routes></div></main>
      <footer className="footer"><div className="container footer-inner"><span>Rumo — seus dados financeiros, na sua conta.</span><span>React + Express + Vite</span></div></footer>
    </div>
  </Router></SaldoProvider>;
}

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    usuarioAtual().then(setUsuario).catch(() => limparToken()).finally(() => setCarregando(false));
  }, []);

  async function fazerLogout() {
    try { await sair(); } finally { limparToken(); setUsuario(null); }
  }

  if (carregando) return <div className="acesso-carregando"><span className="spinner" /></div>;
  if (!usuario) return <Acesso aoEntrar={setUsuario} />;
  return <AreaFinanceira usuario={usuario} aoSair={fazerLogout} />;
}
