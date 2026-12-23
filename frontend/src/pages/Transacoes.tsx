import { useEffect, useMemo, useRef, useState } from "react";
import {
  cadastrarTransacao,
  deletarTransacao,
  editarTransacao,
  listarTransacoes,
  criarRecorrencia,
  deletarRecorrencia,
  listarRecorrencias,
  obterBackup,
} from "../api";
import type { Recorrencia, Transacao } from "../api";
import { formatarMoeda, formatarData } from "../components/format";
import { useSaldo } from "../hooks/useSaldo";
import {
  IconAlert,
  IconCalendar,
  IconCheck,
  IconEditar,
  IconEmpty,
  IconList,
  IconPlus,
  IconTrash,
} from "../components/Icons";

type Mensagem = { texto: string; tipo: "sucesso" | "erro" };

export default function Transacoes() {
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [tipo, setTipo] = useState<"Renda" | "Gasto">("Renda");
  const [valor, setValor] = useState("");
  const [categoria, setCategoria] = useState("");
  const [mesTransacao, setMesTransacao] = useState(() => {
    const agora = new Date();
    return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
  });
  const [repetir, setRepetir] = useState(false);
  const [diaRecorrencia, setDiaRecorrencia] = useState(String(new Date().getDate()));
  const [recorrencias, setRecorrencias] = useState<Recorrencia[]>([]);
  const campoBusca = useRef<HTMLInputElement>(null);
  const [filtro, setFiltro] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"Todos" | "Renda" | "Gasto">("Todos");
  const [dataInicial, setDataInicial] = useState("");
  const [dataFinal, setDataFinal] = useState("");
  const [valorMinimo, setValorMinimo] = useState("");
  const [valorMaximo, setValorMaximo] = useState("");
  const [pagina, setPagina] = useState(1);
  const itensPorPagina = 10;
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [editTipo, setEditTipo] = useState<"Renda" | "Gasto">("Renda");
  const [editValor, setEditValor] = useState("");
  const [editCategoria, setEditCategoria] = useState("");
  const { recarregar } = useSaldo();

  async function atualizarTransacoes() {
    setTransacoes(await listarTransacoes());
  }

  async function atualizarRecorrencias() { setRecorrencias(await listarRecorrencias()); }

  useEffect(() => {
    Promise.all([atualizarTransacoes(), atualizarRecorrencias()]);
  }, []);

  useEffect(() => {
    const atalhos = (evento: KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") { evento.preventDefault(); campoBusca.current?.focus(); }
      if (evento.key === "Escape" && document.activeElement === campoBusca.current) { setFiltro(""); campoBusca.current?.blur(); }
    };
    window.addEventListener("keydown", atalhos);
    return () => window.removeEventListener("keydown", atalhos);
  }, []);

  const filtradas = useMemo(() => {
    const termo = filtro.trim().toLowerCase();
    return transacoes.filter(
      (t) =>
        (!termo || [t.categoria, t.tipo, t.data, String(t.valor), String(t.id)].some((campo) => campo.toLowerCase().includes(termo))) &&
        (filtroTipo === "Todos" || t.tipo === filtroTipo) &&
        (!dataInicial || t.data.split("/").reverse().join("-") >= dataInicial) &&
        (!dataFinal || t.data.split("/").reverse().join("-") <= dataFinal) &&
        (!valorMinimo || t.valor >= Number(valorMinimo)) &&
        (!valorMaximo || t.valor <= Number(valorMaximo))
    );
  }, [transacoes, filtro, filtroTipo, dataInicial, dataFinal, valorMinimo, valorMaximo]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / itensPorPagina));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const paginadas = filtradas.slice((paginaAtual - 1) * itensPorPagina, paginaAtual * itensPorPagina);

  useEffect(() => {
    setPagina(1);
  }, [filtro, filtroTipo, dataInicial, dataFinal, valorMinimo, valorMaximo]);

  const totais = useMemo(() => {
    const rendas = filtradas
      .filter((t) => t.tipo === "Renda")
      .reduce((acc, t) => acc + t.valor, 0);
    const gastos = filtradas
      .filter((t) => t.tipo === "Gasto")
      .reduce((acc, t) => acc + t.valor, 0);
    return { rendas, gastos, saldo: rendas - gastos };
  }, [filtradas]);

  async function cadastrar(e: React.FormEvent) {
    e.preventDefault();
    if (!valor || Number.isNaN(Number(valor))) {
      setMensagem({ texto: "Informe um valor válido.", tipo: "erro" });
      return;
    }
    if (!categoria.trim()) {
      setMensagem({ texto: "Informe a categoria.", tipo: "erro" });
      return;
    }

    setEnviando(true);
    try {
      if (repetir) await criarRecorrencia(tipo, Number(valor), categoria.trim(), Number(diaRecorrencia));
      else {
        const [ano, mes] = mesTransacao.split("-").map(Number);
        const dia = Math.min(new Date().getDate(), new Date(ano, mes, 0).getDate());
        const data = `${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${ano}`;
        await cadastrarTransacao(tipo, Number(valor), categoria.trim(), data);
      }
      setMensagem({
        texto: repetir ? "Lançamento recorrente configurado." : `${tipo} cadastrada com sucesso!`,
        tipo: "sucesso",
      });
      setValor("");
      setCategoria("");
      setRepetir(false);
      await atualizarTransacoes();
      await atualizarRecorrencias();
      await recarregar();
    } catch (erro) {
      setMensagem({
        texto: erro instanceof Error ? erro.message : "Erro ao cadastrar",
        tipo: "erro",
      });
    } finally {
      setEnviando(false);
    }
  }

  async function excluirRecorrente(id: number) {
    if (!confirm("Remover este lançamento recorrente? Os lançamentos já criados serão mantidos.")) return;
    try { await deletarRecorrencia(id); await atualizarRecorrencias(); setMensagem({ texto: "Recorrência removida.", tipo: "sucesso" }); }
    catch (e) { setMensagem({ texto: e instanceof Error ? e.message : "Não foi possível remover a recorrência.", tipo: "erro" }); }
  }

  function baixarArquivo(nome: string, conteudo: string, tipoArquivo: string) {
    const url = URL.createObjectURL(new Blob([conteudo], { type: tipoArquivo }));
    const link = document.createElement("a"); link.href = url; link.download = nome; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportarJson() {
    try { const backup = await obterBackup(); baixarArquivo(`rumo-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(backup, null, 2), "application/json"); }
    catch (e) { setMensagem({ texto: e instanceof Error ? e.message : "Falha ao exportar backup.", tipo: "erro" }); }
  }

  function exportarCsv() {
    const escapar = (valorCsv: string | number) => `"${String(valorCsv).replaceAll('"', '""')}"`;
    const linhas = [["ID", "Tipo", "Categoria", "Valor", "Data"], ...filtradas.map((t) => [t.id, t.tipo, t.categoria, t.valor.toFixed(2), t.data])];
    baixarArquivo(`rumo-transacoes-${new Date().toISOString().slice(0, 10)}.csv`, `\uFEFF${linhas.map((linha) => linha.map(escapar).join(";")).join("\r\n")}`, "text/csv;charset=utf-8");
  }

  async function excluir(id: number) {
    if (!confirm("Deseja excluir esta transação?")) return;
    try {
      await deletarTransacao(id);
      await atualizarTransacoes();
      await recarregar();
      setMensagem({ texto: "Transação excluída.", tipo: "sucesso" });
    } catch (erro) {
      setMensagem({
        texto: erro instanceof Error ? erro.message : "Erro ao excluir",
        tipo: "erro",
      });
    }
  }

  async function iniciarEdicao(t: Transacao) {
    setEditandoId(t.id);
    setEditTipo(t.tipo);
    setEditValor(String(t.valor));
    setEditCategoria(t.categoria);
  }

  async function cancelarEdicao() {
    setEditandoId(null);
    setEditTipo("Renda");
    setEditValor("");
    setEditCategoria("");
    setMensagem(null);
  }

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault();

    if (!editValor || Number.isNaN(Number(editValor))) {
      setMensagem({ texto: "Informe um valor válido.", tipo: "erro" });
      return;
    }
    if (!editCategoria.trim()) {
      setMensagem({ texto: "Informe a categoria.", tipo: "erro" });
      return;
    }
    if (editandoId === null) return;

    setEnviando(true);
    try {
      await editarTransacao(
        editandoId,
        editTipo,
        Number(editValor),
        editCategoria.trim()
      );
      setMensagem({
        texto: "Transação atualizada com sucesso!",
        tipo: "sucesso",
      });
      setTransacoes(await listarTransacoes());
      await recarregar();
      cancelarEdicao();
    } catch (erro) {
      setMensagem({
        texto: erro instanceof Error ? erro.message : "Erro ao editar",
        tipo: "erro",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">
          <IconList size={26} />
          Transações
        </h1>
        <p className="page-subtitle">
          Registre rendas e gastos, consulte o histórico e acompanhe os totais.
        </p>
      </header>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Nova transação</h2>
            <p>Preencha os dados abaixo para adicionar um novo lançamento.</p>
          </div>
        </div>

        {mensagem && (
          <div
            className={`mensagem mensagem-${mensagem.tipo}`}
            role="status"
            aria-live="polite"
          >
            {mensagem.tipo === "sucesso" ? (
              <IconCheck size={17} />
            ) : (
              <IconAlert size={17} />
            )}
            <span>{mensagem.texto}</span>
          </div>
        )}

        <form onSubmit={cadastrar}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="campo-tipo">
                Tipo
              </label>
              <select
                id="campo-tipo"
                className="form-input"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as "Renda" | "Gasto")}
              >
                <option value="Renda">Renda</option>
                <option value="Gasto">Gasto</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="campo-valor">
                Valor
              </label>
              <input
                id="campo-valor"
                className="form-input"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={valor}
                onChange={(e) => setValor(e.target.value.replace(",", "."))}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="campo-categoria">
                Categoria
              </label>
              <input
                id="campo-categoria"
                className="form-input"
                type="text"
                placeholder="Ex.: Salário, Mercado"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              />
            </div>
            {!repetir && <div className="form-group">
              <label className="form-label" htmlFor="campo-mes-transacao">Mês da transação</label>
              <input id="campo-mes-transacao" className="form-input" type="month" value={mesTransacao} onChange={(e) => setMesTransacao(e.target.value)} required />
            </div>}
          </div>

          <div className="recorrencia-opcoes">
            <label className="recorrencia-toggle"><input type="checkbox" checked={repetir} onChange={(e) => setRepetir(e.target.checked)} /><span>Repetir mensalmente</span></label>
            {repetir && <label className="filtro-campo">Todo dia<input className="form-input" type="number" min="1" max="31" value={diaRecorrencia} onChange={(e) => setDiaRecorrencia(e.target.value)} /></label>}
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={enviando}>
              {enviando ? <span className="spinner" /> : <IconPlus size={16} />}
              {enviando ? "Salvando..." : "Adicionar transação"}
            </button>
          </div>
        </form>
        {recorrencias.length > 0 && <div className="recorrencias-ativas">
          <h3>Lançamentos recorrentes</h3>
          {recorrencias.map((item) => <div className="recorrencia-linha" key={item.id}><span className={`recorrencia-ponto ${item.tipo === "Renda" ? "renda" : "gasto"}`} /><div><strong>{item.categoria}</strong><small>{item.tipo} · todo dia {item.dia}</small></div><strong>{formatarMoeda(item.valor)}</strong><button type="button" className="btn-excluir" aria-label={`Remover recorrência ${item.categoria}`} onClick={() => excluirRecorrente(item.id)}><IconTrash size={15} /></button></div>)}
        </div>}
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Histórico</h2>
            <p>
              {filtradas.length}{" "}
              {filtradas.length === 1 ? "registro" : "registros"}
              {filtro.trim() && " (filtrado)"}
            </p>
          </div>
          <div className="history-controls">
          <div className="history-actions"><button type="button" className="btn btn-ghost" onClick={exportarCsv}>Baixar CSV</button><button type="button" className="btn btn-ghost" onClick={exportarJson}>Backup JSON</button></div>
          <div className="filtros-transacoes">
            <label className="filtro-campo">Buscar<input
              className="form-input"
              type="search"
              ref={campoBusca}
              placeholder="Categoria, valor, data ou ID · Ctrl+K"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              aria-label="Buscar por categoria"
            /></label>
            <label className="filtro-campo">Tipo<select className="form-input" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value as typeof filtroTipo)} aria-label="Filtrar por tipo">
              <option value="Todos">Todos os tipos</option>
              <option value="Renda">Rendas</option>
              <option value="Gasto">Gastos</option>
            </select></label>
            <label className="filtro-campo">De<input className="form-input" type="date" value={dataInicial} onChange={(e) => setDataInicial(e.target.value)} /></label>
            <label className="filtro-campo">Até<input className="form-input" type="date" value={dataFinal} onChange={(e) => setDataFinal(e.target.value)} /></label>
            <label className="filtro-campo">Valor mínimo<input className="form-input" type="number" inputMode="decimal" min="0" step="0.01" value={valorMinimo} onChange={(e) => setValorMinimo(e.target.value)} placeholder="0,00" /></label>
            <label className="filtro-campo">Valor máximo<input className="form-input" type="number" inputMode="decimal" min="0" step="0.01" value={valorMaximo} onChange={(e) => setValorMaximo(e.target.value)} placeholder="0,00" /></label>
          </div>
          </div>
        </div>

        {editandoId !== null && (
          <div className="card" style={{ marginTop: "1rem" }}>
            <div className="card-header">
              <div>
                <h2 className="card-title">Editar transação #{editandoId}</h2>
                <p>Altere os dados abaixo e salve as alterações.</p>
              </div>
            </div>

            {mensagem && (
              <div
                className={`mensagem mensagem-${mensagem.tipo}`}
                role="status"
                aria-live="polite"
              >
                {mensagem.tipo === "sucesso" ? (
                  <IconCheck size={17} />
                ) : (
                  <IconAlert size={17} />
                )}
                <span>{mensagem.texto}</span>
              </div>
            )}

            <form onSubmit={salvarEdicao}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Tipo</label>
                  <select
                    className="form-input"
                    value={editTipo}
                    onChange={(e) =>
                      setEditTipo(e.target.value as "Renda" | "Gasto")
                    }
                  >
                    <option value="Renda">Renda</option>
                    <option value="Gasto">Gasto</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Valor</label>
                  <input
                    className="form-input"
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={editValor}
                    onChange={(e) => setEditValor(e.target.value.replace(",", "."))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Categoria</label>
                  <input
                    className="form-input"
                    type="text"
                    placeholder="Ex.: Salário, Mercado"
                    value={editCategoria}
                    onChange={(e) => setEditCategoria(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-actions" style={{ display: "flex", gap: "0.75rem" }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={enviando}
                >
                  {enviando ? (
                    <span className="spinner" />
                  ) : (
                    <IconCheck size={16} />
                  )}
                  {enviando ? "Salvando..." : "Salvar alterações"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={cancelarEdicao}
                  disabled={enviando}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {filtradas.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <IconEmpty size={26} />
            </div>
            <h3>
              {filtro.trim() ? "Nenhum resultado encontrado" : "Nenhuma transação"}
            </h3>
            <p>
              {filtro.trim()
                ? "Tente buscar por outro termo ou limpe o filtro."
                : "Cadastre sua primeira transação usando o formulário acima."}
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th className="col-id">ID</th>
                  <th>Tipo</th>
                  <th>Categoria</th>
                  <th>Valor</th>
                  <th>Data</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {paginadas.map((t) => (
                  <tr key={t.id}>
                    <td className="cell-id col-id">#{t.id}</td>
                    <td>
                      <span
                        className={`badge badge-${t.tipo === "Renda" ? "renda" : "gasto"}`}
                      >
                        <i className="badge-dot" />
                        {t.tipo}
                      </span>
                    </td>
                    <td className="cell-categoria">{t.categoria}</td>
                    <td
                      className={`cell-valor ${t.tipo === "Renda" ? "valor-renda" : "valor-gasto"}`}
                    >
                      {t.tipo === "Renda" ? "+ " : "− "}
                      {formatarMoeda(t.valor)}
                    </td>
                    <td className="cell-data">
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                        }}
                      >
                        <IconCalendar size={14} />
                        {formatarData(t.data)}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button
                          onClick={() => iniciarEdicao(t)}
                          className="btn-editar"
                          aria-label={`Editar transação ${t.id}`}
                          title="Editar"
                        >
                          <IconEditar size={14} />
                        </button>
                        <button
                          onClick={() => excluir(t.id)}
                          className="btn-excluir"
                          aria-label={`Excluir transação ${t.id}`}
                        >
                          <IconTrash size={14} />
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="table-footer">
                  <td colSpan={3}>Totais ({filtradas.length})</td>
                  <td
                    className="cell-valor"
                    style={{ color: "var(--primary-text)" }}
                  >
                    {formatarMoeda(totais.saldo)}
                  </td>
                  <td colSpan={2} className="cell-data" style={{ fontWeight: 500 }}>
                    <span className="valor-renda">+{formatarMoeda(totais.rendas)}</span>{" "}
                    ·{" "}
                    <span className="valor-gasto">−{formatarMoeda(totais.gastos)}</span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {filtradas.length > itensPorPagina && (
          <nav className="paginacao" aria-label="Paginação do histórico">
            <button className="btn btn-ghost" onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={paginaAtual === 1}>Anterior</button>
            <span>Página {paginaAtual} de {totalPaginas}</span>
            <button className="btn btn-ghost" onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))} disabled={paginaAtual === totalPaginas}>Próxima</button>
          </nav>
        )}
      </section>
    </>
  );
}
