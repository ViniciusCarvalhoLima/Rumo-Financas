import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import { promisify } from "util";
import { definirEstado, type EstadoApp } from "./persistencia";

type UsuarioSalvo = { id: string; nome: string; email: string; senhaHash: string; senhaSalt: string };
type BancoUsuarios = { usuarios: UsuarioSalvo[] };
export type UsuarioPublico = { id: string; nome: string; email: string };

const ARQUIVO_USUARIOS = process.env.RUMO_USERS_FILE ?? path.join(__dirname, "..", "..", "usuarios.json");
const ARQUIVO_DADOS_LEGADOS = process.env.RUMO_LEGACY_DATA_FILE ?? path.join(__dirname, "..", "..", "data.json");
const DIRETORIO_DADOS = process.env.RUMO_USERS_DATA_DIR ?? path.join(__dirname, "..", "..", "dados-usuarios");
const sessoes = new Map<string, string>();
const derivarSenha = promisify(crypto.scrypt);
let banco: BancoUsuarios = { usuarios: [] };

function carregarUsuarios(): void {
  try {
    if (fs.existsSync(ARQUIVO_USUARIOS)) {
      banco = JSON.parse(fs.readFileSync(ARQUIVO_USUARIOS, "utf-8")) as BancoUsuarios;
    }
  } catch (erro) {
    console.error("Erro ao carregar usuários:", erro);
    banco = { usuarios: [] };
  }
}

function salvarUsuarios(): void {
  fs.writeFileSync(ARQUIVO_USUARIOS, JSON.stringify(banco, null, 2), "utf-8");
}

function publico(usuario: UsuarioSalvo): UsuarioPublico {
  return { id: usuario.id, nome: usuario.nome, email: usuario.email };
}

function criarSessao(usuario: UsuarioSalvo): { token: string; usuario: UsuarioPublico } {
  const token = crypto.randomBytes(32).toString("hex");
  sessoes.set(token, usuario.id);
  return { token, usuario: publico(usuario) };
}

export function inicializarUsuarios(): void {
  carregarUsuarios();
  fs.mkdirSync(DIRETORIO_DADOS, { recursive: true });
}

export async function cadastrarUsuario(nome: string, email: string, senha: string) {
  const nomeLimpo = nome.trim();
  const emailLimpo = email.trim().toLowerCase();
  if (nomeLimpo.length < 2) throw new Error("Informe um nome com pelo menos 2 caracteres.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) throw new Error("Informe um e-mail válido.");
  if (senha.length < 8) throw new Error("A senha deve ter pelo menos 8 caracteres.");
  if (banco.usuarios.some((usuario) => usuario.email === emailLimpo)) throw new Error("Este e-mail já possui uma conta.");

  const salt = crypto.randomBytes(16).toString("hex");
  const senhaHash = (await derivarSenha(senha, salt, 64) as Buffer).toString("hex");
  const usuario: UsuarioSalvo = { id: crypto.randomUUID(), nome: nomeLimpo, email: emailLimpo, senhaHash, senhaSalt: salt };
  if (banco.usuarios.length === 0 && fs.existsSync(ARQUIVO_DADOS_LEGADOS)) {
    fs.copyFileSync(ARQUIVO_DADOS_LEGADOS, path.join(DIRETORIO_DADOS, `${usuario.id}.json`));
  }
  banco.usuarios.push(usuario);
  salvarUsuarios();
  return criarSessao(usuario);
}

export async function autenticarUsuario(email: string, senha: string) {
  const usuario = banco.usuarios.find((item) => item.email === email.trim().toLowerCase());
  if (!usuario) throw new Error("E-mail ou senha incorretos.");
  const candidato = (await derivarSenha(senha, usuario.senhaSalt, 64) as Buffer).toString("hex");
  const esperado = Buffer.from(usuario.senhaHash, "hex");
  const recebido = Buffer.from(candidato, "hex");
  if (esperado.length !== recebido.length || !crypto.timingSafeEqual(esperado, recebido)) {
    throw new Error("E-mail ou senha incorretos.");
  }
  return criarSessao(usuario);
}

export function usuarioDaSessao(token: string | undefined): UsuarioPublico | null {
  if (!token) return null;
  const id = sessoes.get(token);
  const usuario = banco.usuarios.find((item) => item.id === id);
  return usuario ? publico(usuario) : null;
}

export function encerrarSessao(token: string | undefined): void {
  if (token) sessoes.delete(token);
}

export function ativarDadosUsuario(id: string): void {
  const arquivo = path.join(DIRETORIO_DADOS, `${id}.json`);
  let estado: EstadoApp = { saldo: 0, totalRenda: 0, totalGasto: 0, transacoes: [], proximoId: 1, orcamentos: [], recorrencias: [] };
  try {
    if (fs.existsSync(arquivo)) {
      const dados = JSON.parse(fs.readFileSync(arquivo, "utf-8")) as Partial<EstadoApp>;
      estado = { ...estado, ...dados, orcamentos: dados.orcamentos ?? [], recorrencias: dados.recorrencias ?? [] };
    }
  } catch (erro) {
    console.error("Erro ao carregar dados do usuário:", erro);
  }
  definirEstado(estado, arquivo);
}
