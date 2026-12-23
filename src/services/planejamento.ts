import { formatarCategoria, cadastrarGasto, cadastrarRenda } from "./transacoes";
import { obterEstado, salvarEstado, validarValor, type Orcamento, type Recorrencia } from "./persistencia";

function competenciaValida(mes: string): boolean { return /^\d{4}-(0[1-9]|1[0-2])$/.test(mes); }

export function salvarOrcamento(mes: string, categoria: string, limite: number): Orcamento {
  if (!competenciaValida(mes)) throw new Error("Informe um mês válido.");
  if (!categoria.trim()) throw new Error("Informe uma categoria.");
  if (!validarValor(limite)) throw new Error("O limite precisa ser maior que zero.");
  const estado = obterEstado();
  const categoriaNormalizada = formatarCategoria(categoria.trim());
  const id = `${mes}:${categoriaNormalizada}`;
  const existente = estado.orcamentos.find((item) => item.id === id);
  if (existente) existente.limite = limite;
  else estado.orcamentos.push({ id, mes, categoria: categoriaNormalizada, limite, });
  salvarEstado();
  return estado.orcamentos.find((item) => item.id === id)!;
}

export function listarOrcamentos(mes: string): Orcamento[] {
  if (!competenciaValida(mes)) throw new Error("Informe um mês válido.");
  return obterEstado().orcamentos.filter((item) => item.mes === mes);
}

export function excluirOrcamento(id: string): void {
  const estado = obterEstado();
  const antes = estado.orcamentos.length;
  estado.orcamentos = estado.orcamentos.filter((item) => item.id !== id);
  if (estado.orcamentos.length === antes) throw new Error("Orçamento não encontrado.");
  salvarEstado();
}

export function criarRecorrencia(tipo: "Renda" | "Gasto", valor: number, categoria: string, dia: number): Recorrencia {
  if (!validarValor(valor)) throw new Error("O valor precisa ser maior que zero.");
  if (!categoria.trim()) throw new Error("Informe uma categoria.");
  if (!Number.isInteger(dia) || dia < 1 || dia > 31) throw new Error("O dia precisa estar entre 1 e 31.");
  const agora = new Date();
  const estado = obterEstado();
  const competenciaAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
  const competenciaInicial = dia < agora.getDate() ? proximaCompetencia(competenciaAtual) : competenciaAtual;
  const recorrencia: Recorrencia = {
    id: estado.proximoId++, tipo, valor, categoria: formatarCategoria(categoria.trim()), dia,
    ativa: true, competenciaInicial,
    ultimaCompetencia: null,
  };
  estado.recorrencias.push(recorrencia);
  salvarEstado();
  return recorrencia;
}

export function listarRecorrencias(): Recorrencia[] { return obterEstado().recorrencias; }

export function excluirRecorrencia(id: number): void {
  const estado = obterEstado();
  const antes = estado.recorrencias.length;
  estado.recorrencias = estado.recorrencias.filter((item) => item.id !== id);
  if (estado.recorrencias.length === antes) throw new Error("Recorrência não encontrada.");
  salvarEstado();
}

function proximaCompetencia(mes: string): string {
  const [anoTexto, numeroTexto] = mes.split("-");
  const ano = Number(anoTexto);
  const numero = Number(numeroTexto);
  const data = new Date(ano, numero, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

export function processarRecorrenciasHoje(hoje = new Date()): number {
  const estado = obterEstado();
  const competenciaAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
  const hojeIso = `${competenciaAtual}-${String(hoje.getDate()).padStart(2, "0")}`;
  let criadas = 0;

  for (const recorrencia of estado.recorrencias) {
    if (!recorrencia.ativa) continue;
    let competencia = recorrencia.ultimaCompetencia
      ? proximaCompetencia(recorrencia.ultimaCompetencia)
      : recorrencia.competenciaInicial;

    while (competencia <= competenciaAtual) {
      const [anoTexto, mesTexto] = competencia.split("-");
      const ano = Number(anoTexto);
      const mes = Number(mesTexto);
      const ultimoDia = new Date(ano, mes, 0).getDate();
      const dia = Math.min(recorrencia.dia, ultimoDia);
      const dataIso = `${competencia}-${String(dia).padStart(2, "0")}`;
      if (dataIso > hojeIso) break;
      const dataBr = `${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${ano}`;
      recorrencia.ultimaCompetencia = competencia;
      if (recorrencia.tipo === "Renda") cadastrarRenda(recorrencia.valor, recorrencia.categoria, dataBr);
      else cadastrarGasto(recorrencia.valor, recorrencia.categoria, dataBr);
      criadas += 1;
      competencia = proximaCompetencia(competencia);
    }
  }
  if (criadas > 0) salvarEstado();
  return criadas;
}
