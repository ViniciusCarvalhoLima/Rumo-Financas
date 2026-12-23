import * as fs from "fs";
import * as path from "path";

export interface Transacao {
  id: number;
  tipo: "Renda" | "Gasto";
  categoria: string;
  valor: number;
  data: string;
}

export interface EstadoApp {
  saldo: number;
  totalRenda: number;
  totalGasto: number;
  transacoes: Transacao[];
  proximoId: number;
  orcamentos: Orcamento[];
  recorrencias: Recorrencia[];
}

export interface Orcamento { id: string; mes: string; categoria: string; limite: number }
export interface Recorrencia {
  id: number;
  tipo: "Renda" | "Gasto";
  categoria: string;
  valor: number;
  dia: number;
  ativa: boolean;
  competenciaInicial: string;
  ultimaCompetencia: string | null;
}

export const ARQUIVO_DADOS = process.env.RUMO_DATA_FILE ?? path.join(__dirname, "..", "..", "data.json");

const estadoInicial: EstadoApp = {
  saldo: 0,
  totalRenda: 0,
  totalGasto: 0,
  transacoes: [],
  proximoId: 1,
  orcamentos: [],
  recorrencias: [],
};

let estado: EstadoApp = { ...estadoInicial };
let arquivoEstadoAtivo = ARQUIVO_DADOS;

export function carregarEstado(): EstadoApp {
  try {
    if (fs.existsSync(ARQUIVO_DADOS)) {
      const conteudo = fs.readFileSync(ARQUIVO_DADOS, "utf-8");
      const dados = JSON.parse(conteudo) as Partial<EstadoApp>;
      estado = {
        saldo: dados.saldo ?? 0,
        totalRenda: dados.totalRenda ?? 0,
        totalGasto: dados.totalGasto ?? 0,
        transacoes: dados.transacoes ?? [],
        proximoId: dados.proximoId ?? 1,
        orcamentos: dados.orcamentos ?? [],
        recorrencias: dados.recorrencias ?? [],
      };
      console.log("Dados carregados com sucesso.");
    }
  } catch (erro) {
    console.error("Erro ao carregar dados:", erro);
    estado = { ...estadoInicial };
  }
  return estado;
}

export function salvarEstado(): void {
  try {
    fs.writeFileSync(arquivoEstadoAtivo, JSON.stringify(estado, null, 2), "utf-8");
  } catch (erro) {
    console.error("Erro ao salvar dados:", erro);
  }
}

export function obterEstado(): EstadoApp {
  return estado;
}

export function definirEstado(novoEstado: EstadoApp, arquivo = ARQUIVO_DADOS): void {
  estado = novoEstado;
  arquivoEstadoAtivo = arquivo;
}

export function validarValor(valor: number): boolean {
  return Number.isFinite(valor) && valor > 0;
}
