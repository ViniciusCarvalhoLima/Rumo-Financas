import { obterEstado } from "./persistencia";

function competenciaDaData(data: string): string | null {
  const partes = data.split("/");
  if (partes.length !== 3) return null;
  return `${partes[2]!}-${partes[1]!.padStart(2, "0")}`;
}

function competenciaAnterior(mes: string): string {
  const [anoTexto, numeroTexto] = mes.split("-");
  const ano = Number(anoTexto);
  const numero = Number(numeroTexto);
  const data = new Date(ano, numero - 2, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

function totaisDoMes(mes: string) {
  const transacoes = obterEstado().transacoes.filter((item) => competenciaDaData(item.data) === mes);
  const totalRenda = transacoes.filter((item) => item.tipo === "Renda").reduce((soma, item) => soma + item.valor, 0);
  const totalGasto = transacoes.filter((item) => item.tipo === "Gasto").reduce((soma, item) => soma + item.valor, 0);
  return { mes, totalRenda, totalGasto, saldo: totalRenda - totalGasto };
}

export function resumoMensal(mes: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error("Informe um mês válido no formato AAAA-MM.");
  const selecionado = totaisDoMes(mes);
  const anterior = totaisDoMes(competenciaAnterior(mes));
  const historia = [];
  let cursor = mes;
  for (let i = 0; i < 6; i += 1) {
    historia.unshift(totaisDoMes(cursor));
    cursor = competenciaAnterior(cursor);
  }
  return { selecionado, anterior, historia };
}
