import { validarValor } from "./persistencia";

export interface SimulacaoResultado {
  valorInvestido: number;
  aporteMensal: number;
  totalAportado: number;
  meses: number;
  taxaSelic: number;
  rendimentoMensal: { mes: number; valor: number }[];
}

export function simularInvestimento(
  valor: number,
  meses: number,
  aporteMensal = 0,
  taxaMensalPercentual = 1.4
): SimulacaoResultado {
  if (!validarValor(valor)) {
    throw new Error("Valor inválido! Informe um número maior que zero.");
  }
  if (!Number.isFinite(aporteMensal) || aporteMensal < 0) {
    throw new Error("Aporte mensal inválido. Informe um valor igual ou maior que zero.");
  }
  if (!Number.isFinite(taxaMensalPercentual) || taxaMensalPercentual < 0) {
    throw new Error("Taxa mensal inválida. Informe uma taxa igual ou maior que zero.");
  }

  if (!Number.isInteger(meses) || meses < 1 || meses > 120) {
    throw new Error(
      "Quantidade de meses inválida! Informe um número inteiro entre 1 e 120."
    );
  }

  const taxaSelic = taxaMensalPercentual / 100;
  let rendimento = valor;
  const mensal: { mes: number; valor: number }[] = [];

  for (let mes = 1; mes <= meses; mes++) {
    // O saldo inicial rende durante o mês; o novo aporte entra no fim do mês.
    rendimento = rendimento * (1 + taxaSelic) + aporteMensal;
    mensal.push({ mes, valor: rendimento });
  }

  return {
    valorInvestido: valor,
    aporteMensal,
    totalAportado: valor + aporteMensal * meses,
    meses,
    taxaSelic,
    rendimentoMensal: mensal,
  };
}
