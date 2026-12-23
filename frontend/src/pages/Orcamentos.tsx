import { useEffect, useMemo, useState } from "react";
import { deletarOrcamento, listarOrcamentos, listarTransacoes, salvarOrcamento } from "../api";
import type { Orcamento, Transacao } from "../api";
import { formatarMoeda } from "../components/format";
import { IconEmpty, IconPlus, IconTrash } from "../components/Icons";

function mesAtual() { const agora = new Date(); return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`; }
function normalizar(texto: string) { return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
export default function Orcamentos() {
  const [mes, setMes] = useState(mesAtual());
  const [categoria, setCategoria] = useState("");
  const [limite, setLimite] = useState("");
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    const [lista, movimentos] = await Promise.all([listarOrcamentos(mes), listarTransacoes()]);
    setOrcamentos(lista);
    setTransacoes(movimentos);
  }
  useEffect(() => { carregar().catch((e) => setErro(e.message)); }, [mes]);

  const gastosMes = useMemo(() => transacoes.filter((t) => t.tipo === "Gasto" && t.data.split("/").reverse().join("-").slice(0, 7) === mes), [transacoes, mes]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setSalvando(true);
    try {
      await salvarOrcamento(mes, categoria, Number(limite));
      setCategoria(""); setLimite(""); await carregar();
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar o orçamento."); }
    finally { setSalvando(false); }
  }

  async function excluir(id: string) {
    try { await deletarOrcamento(id); await carregar(); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível excluir o orçamento."); }
  }

  const categoriaSugestoes = [...new Set(gastosMes.map((t) => t.categoria))];
  return <>
    <header className="page-header"><h1 className="page-title">Orçamentos</h1><p className="page-subtitle">Defina um limite para cada categoria e acompanhe os gastos do mês.</p></header>
    <section className="card">
      <div className="card-header"><div><h2 className="card-title">Planejamento do mês</h2><p>Os limites ficam salvos separadamente para cada mês.</p></div><label className="filtro-campo">Mês<input className="form-input" type="month" value={mes} onChange={(e) => setMes(e.target.value)} /></label></div>
      {erro && <p className="mensagem mensagem-erro" role="alert">{erro}</p>}
      <form className="budget-form" onSubmit={salvar}>
        <label className="form-group"><span className="form-label">Categoria</span><input className="form-input" list="categorias-orcamento" value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Ex.: mercado" required /><datalist id="categorias-orcamento">{categoriaSugestoes.map((item) => <option key={item} value={item} />)}</datalist></label>
        <label className="form-group"><span className="form-label">Limite mensal</span><input className="form-input" type="number" min="0.01" step="0.01" value={limite} onChange={(e) => setLimite(e.target.value)} placeholder="0,00" required /></label>
        <button className="btn btn-primary" disabled={salvando}>{salvando ? "Salvando..." : <><IconPlus size={16} /> Definir limite</>}</button>
      </form>
      <div className="budget-list">
        {orcamentos.length === 0 ? <div className="empty-state"><div className="empty-state-icon"><IconEmpty size={24} /></div><h3>Nenhum limite neste mês</h3><p>Crie um orçamento para acompanhar seus gastos por categoria.</p></div> : orcamentos.map((orcamento) => {
          const gasto = gastosMes.filter((t) => normalizar(t.categoria) === orcamento.categoria).reduce((soma, t) => soma + t.valor, 0);
          const percentual = gasto / orcamento.limite * 100;
          const largura = Math.min(100, percentual);
          return <article className="budget-item" key={orcamento.id}>
            <div className="budget-item-top"><div><h3>{orcamento.categoria}</h3><p>{formatarMoeda(gasto)} gastos de {formatarMoeda(orcamento.limite)}</p></div><button type="button" className="btn-excluir" aria-label={`Excluir orçamento de ${orcamento.categoria}`} onClick={() => excluir(orcamento.id)}><IconTrash size={15} /></button></div>
            <div className={`budget-track${percentual >= 100 ? " excedido" : percentual >= 80 ? " alerta" : ""}`}><span style={{ width: `${largura}%` }} /></div>
            <div className="budget-item-bottom"><span>{percentual >= 100 ? `Limite ultrapassado em ${formatarMoeda(gasto - orcamento.limite)}` : `Restam ${formatarMoeda(orcamento.limite - gasto)}`}</span><strong>{percentual.toFixed(0)}%</strong></div>
          </article>;
        })}
      </div>
    </section>
  </>;
}
