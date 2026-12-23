const API_BASE = "/api";
const TOKEN_KEY = "rumo-token";

export interface Usuario { id: string; nome: string; email: string }
export interface Sessao { token: string; usuario: Usuario }

export function salvarToken(token: string) { localStorage.setItem(TOKEN_KEY, token); }
export function limparToken() { localStorage.removeItem(TOKEN_KEY); }

export async function entrar(email: string, senha: string): Promise<Sessao> {
  return request<Sessao>("/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, senha }) });
}

export async function registrar(nome: string, email: string, senha: string): Promise<Sessao> {
  return request<Sessao>("/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nome, email, senha }) });
}

export async function usuarioAtual(): Promise<Usuario> { return request<Usuario>("/auth/me"); }
export async function sair(): Promise<void> { await request<void>("/auth/logout", { method: "POST" }); }

export interface Transacao {
  id: number;
  tipo: "Renda" | "Gasto";
  categoria: string;
  valor: number;
  data: string;
}
export interface Orcamento { id: string; mes: string; categoria: string; limite: number }
export interface Recorrencia { id: number; tipo: "Renda" | "Gasto"; valor: number; categoria: string; dia: number; ativa: boolean; competenciaInicial: string; ultimaCompetencia: string | null }
export interface ResumoMensal { selecionado: { mes: string; totalRenda: number; totalGasto: number; saldo: number }; anterior: { mes: string; totalRenda: number; totalGasto: number; saldo: number }; historia: { mes: string; totalRenda: number; totalGasto: number; saldo: number }[] }

export interface Saldo {
  saldo: number;
  totalRenda: number;
  totalGasto: number;
}

export interface SimulacaoResultado {
  valorInvestido: number;
  aporteMensal: number;
  totalAportado: number;
  meses: number;
  taxaSelic: number;
  rendimentoMensal: { mes: number; valor: number }[];
}

async function request<T>(input: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const resposta = await fetch(`${API_BASE}${input}`, { ...init, headers });
  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => ({}));
    throw new Error(erro.erro || `Erro ${resposta.status}`);
  }
  if (resposta.status === 204) return undefined as T;
  return resposta.json();
}

export async function listarTransacoes(): Promise<Transacao[]> {
  return request<Transacao[]>("/transacoes");
}

export async function cadastrarTransacao(
  tipo: "Renda" | "Gasto",
  valor: number,
  categoria: string,
  data?: string
): Promise<void> {
  await request("/transacoes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tipo, valor, categoria, data }),
  });
}

export async function deletarTransacao(id: number): Promise<void> {
  await request(`/transacoes/${id}`, { method: "DELETE" });
}

export async function editarTransacao(
  id: number,
  tipo?: "Renda" | "Gasto",
  valor?: number,
  categoria?: string
): Promise<void> {
  const body: Record<string, unknown> = {};
  if (tipo !== undefined) body.tipo = tipo;
  if (valor !== undefined) body.valor = valor;
  if (categoria !== undefined) body.categoria = categoria;

  await request(`/transacoes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function calcularSaldo(): Promise<Saldo> {
  return request<Saldo>("/saldo");
}

export async function pesquisarCategoria(
  categoria: string
): Promise<Transacao[]> {
  return request<Transacao[]>(`/pesquisar?categoria=${encodeURIComponent(categoria)}`);
}

export async function listarOrcamentos(mes: string): Promise<Orcamento[]> { return request(`/orcamentos?mes=${mes}`); }
export async function salvarOrcamento(mes: string, categoria: string, limite: number): Promise<Orcamento> {
  return request("/orcamentos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mes, categoria, limite }) });
}
export async function deletarOrcamento(id: string): Promise<void> { await request(`/orcamentos/${encodeURIComponent(id)}`, { method: "DELETE" }); }
export async function listarRecorrencias(): Promise<Recorrencia[]> { return request("/recorrencias"); }
export async function criarRecorrencia(tipo: "Renda" | "Gasto", valor: number, categoria: string, dia: number): Promise<Recorrencia> {
  return request("/recorrencias", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo, valor, categoria, dia }) });
}
export async function deletarRecorrencia(id: number): Promise<void> { await request(`/recorrencias/${id}`, { method: "DELETE" }); }
export async function obterResumoMensal(mes: string): Promise<ResumoMensal> { return request(`/relatorios/mensal?mes=${mes}`); }
export async function obterBackup(): Promise<{ versao: number; exportadoEm: string; dados: unknown }> { return request("/backup"); }

export async function simularInvestimento(
  valor: number,
  meses: number,
  aporteMensal = 0,
  taxaMensal = 1.4
): Promise<SimulacaoResultado> {
  return request<SimulacaoResultado>("/investimento/simular", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ valor, meses, aporteMensal, taxaMensal }),
  });
}
