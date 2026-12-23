import {
  EstadoApp,
  Transacao,
  obterEstado,
  salvarEstado,
  validarValor,
} from "./persistencia";
import {
  EVENT_CRIADA,
  EVENT_REMOVIDA,
  EVENT_EDITADA,
  transacaoEvento,
  type TransacaoEvent,
} from "./events";

export function formatarCategoria(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function obterDataAtual(): string {
  return new Date().toLocaleDateString("pt-BR");
}

export function validarCategoria(categoria: string): boolean {
  return categoria.trim().length > 0;
}

export function gerarId(estado: EstadoApp): number {
  const id = estado.proximoId;
  estado.proximoId += 1;
  return id;
}

export function cadastrarRenda(valor: number, categoria: string, data = obterDataAtual()): void {
  if (!validarValor(valor)) {
    throw new Error("Valor inválido! Informe um número maior que zero.");
  }
  if (!validarCategoria(categoria)) {
    throw new Error("Categoria inválida! Informe uma categoria.");
  }

  const estado = obterEstado();
  categoria = formatarCategoria(categoria);
  estado.saldo += valor;
  estado.totalRenda += valor;
  const id = gerarId(estado);
  const transacao: TransacaoEvent = {
    id,
    tipo: "Renda",
    categoria,
    valor,
    data,
  };
  estado.transacoes.push(transacao);
  salvarEstado();
  transacaoEvento.emit(EVENT_CRIADA, transacao);
}

export function cadastrarGasto(valor: number, categoria: string, data = obterDataAtual()): void {
  if (!validarValor(valor)) {
    throw new Error("Valor inválido! Informe um número maior que zero.");
  }
  if (!validarCategoria(categoria)) {
    throw new Error("Categoria inválida! Informe uma categoria.");
  }

  const estado = obterEstado();
  categoria = formatarCategoria(categoria);
  estado.saldo -= valor;
  estado.totalGasto += valor;
  const id = gerarId(estado);
  const transacao: TransacaoEvent = {
    id,
    tipo: "Gasto",
    categoria,
    valor,
    data,
  };
  estado.transacoes.push(transacao);
  salvarEstado();
  transacaoEvento.emit(EVENT_CRIADA, transacao);
}

export function listarTransacoes(): Transacao[] {
  return obterEstado().transacoes;
}

export function pesquisarCategoria(categoria: string): Transacao[] {
  const estado = obterEstado();
  categoria = formatarCategoria(categoria);
  return estado.transacoes.filter((t) => t.categoria.includes(categoria));
}

export function deletarTransacao(id: number): void {
  const estado = obterEstado();
  const transacao = estado.transacoes.find((t) => t.id === id);
  if (!transacao) {
    throw new Error("Transação não encontrada!");
  }

  const indice = estado.transacoes.indexOf(transacao);
  if (transacao.tipo === "Renda") {
    estado.saldo -= transacao.valor;
    estado.totalRenda -= transacao.valor;
  } else {
    estado.saldo += transacao.valor;
    estado.totalGasto -= transacao.valor;
  }

  const transacaoRemovida: TransacaoEvent = {
    id: transacao.id,
    tipo: transacao.tipo,
    categoria: transacao.categoria,
    valor: transacao.valor,
    data: transacao.data,
  };
  estado.transacoes.splice(indice, 1);
  salvarEstado();
  transacaoEvento.emit(EVENT_REMOVIDA, transacaoRemovida);
}


export function editarTransacao(
  id: number,
  tipo?: "Renda" | "Gasto",
  valor?: number,
  categoria?: string
): void {
  const estado = obterEstado();
  const transacao = estado.transacoes.find((t) => t.id === id);
  if (!transacao) {
    throw new Error("Transação não encontrada!");
  }

  const novoTipo = tipo ?? transacao.tipo;
  const novoValor = valor ?? transacao.valor;
  const novaCategoria = categoria ?? transacao.categoria;

  if (!validarValor(novoValor)) {
    throw new Error("Valor inválido! Informe um número maior que zero.");
  }
  if (!validarCategoria(novaCategoria)) {
    throw new Error("Categoria inválida! Informe uma categoria.");
  }

  // Reverte os valores antigos do saldo e totais
  if (transacao.tipo === "Renda") {
    estado.saldo -= transacao.valor;
    estado.totalRenda -= transacao.valor;
  } else {
    estado.saldo += transacao.valor;
    estado.totalGasto -= transacao.valor;
  }

  // Aplica os novos valores ao saldo e totais
  if (novoTipo === "Renda") {
    estado.saldo += novoValor;
    estado.totalRenda += novoValor;
  } else {
    estado.saldo -= novoValor;
    estado.totalGasto += novoValor;
  }

  transacao.tipo = novoTipo;
  transacao.valor = novoValor;
  transacao.categoria = formatarCategoria(novaCategoria);

  const transacaoEditada: TransacaoEvent = {
    id: transacao.id,
    tipo: transacao.tipo,
    categoria: transacao.categoria,
    valor: transacao.valor,
    data: transacao.data,
  };

  salvarEstado();
  transacaoEvento.emit(EVENT_EDITADA, transacaoEditada);
}
export function calcularSaldo(): {
  saldo: number;
  totalRenda: number;
  totalGasto: number;
} {
  const estado = obterEstado();
  return {
    saldo: estado.saldo,
    totalRenda: estado.totalRenda,
    totalGasto: estado.totalGasto,
  };
}
