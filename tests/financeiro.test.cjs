const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const pastaTeste = fs.mkdtempSync(path.join(os.tmpdir(), "rumo-testes-"));
process.env.RUMO_DATA_FILE = path.join(pastaTeste, "data.json");
process.env.RUMO_USERS_FILE = path.join(pastaTeste, "usuarios.json");
process.env.RUMO_LEGACY_DATA_FILE = path.join(pastaTeste, "data-legado-inexistente.json");
process.env.RUMO_USERS_DATA_DIR = path.join(pastaTeste, "dados-usuarios");

const persistencia = require("../dist/services/persistencia.js");
const transacoes = require("../dist/services/transacoes.js");
const usuarios = require("../dist/services/usuarios.js");
const planejamento = require("../dist/services/planejamento.js");
const relatorios = require("../dist/services/relatorios.js");

before(() => usuarios.inicializarUsuarios());
after(() => fs.rmSync(pastaTeste, { recursive: true, force: true }));

test("renda, gasto e edição mantêm saldo e totais corretos", () => {
  persistencia.definirEstado({ saldo: 0, totalRenda: 0, totalGasto: 0, transacoes: [], proximoId: 1, orcamentos: [], recorrencias: [] }, process.env.RUMO_DATA_FILE);

  transacoes.cadastrarRenda(1000, "Salário");
  transacoes.cadastrarGasto(250, "Mercado");
  assert.deepEqual(transacoes.calcularSaldo(), { saldo: 750, totalRenda: 1000, totalGasto: 250 });

  transacoes.editarTransacao(2, "Gasto", 300, "Alimentação");
  assert.deepEqual(transacoes.calcularSaldo(), { saldo: 700, totalRenda: 1000, totalGasto: 300 });
  assert.equal(transacoes.listarTransacoes()[1].categoria, "alimentacao");
});

test("rejeita valores inválidos e categorias vazias", () => {
  assert.throws(() => transacoes.cadastrarRenda(0, "salário"), /Valor inválido/);
  assert.throws(() => transacoes.cadastrarGasto(10, "   "), /Categoria inválida/);
});

test("cadastro, login e senha incorreta", async () => {
  const sessao = await usuarios.cadastrarUsuario("Ana Silva", "ana@example.com", "senha-segura-123");
  assert.equal(sessao.usuario.nome, "Ana Silva");
  assert.ok(sessao.token);
  assert.equal(usuarios.usuarioDaSessao(sessao.token)?.email, "ana@example.com");
  await assert.rejects(usuarios.autenticarUsuario("ana@example.com", "errada"), /E-mail ou senha incorretos/);
  await assert.rejects(usuarios.cadastrarUsuario("Outra Ana", "ANA@example.com", "senha-segura-123"), /já possui uma conta/);
});

test("cada usuário mantém transações separadas", async () => {
  const primeira = usuarios.usuarioDaSessao((await usuarios.autenticarUsuario("ana@example.com", "senha-segura-123")).token);
  const segundaSessao = await usuarios.cadastrarUsuario("Bia", "bia@example.com", "outra-senha-456");
  assert.ok(primeira);

  usuarios.ativarDadosUsuario(primeira.id);
  transacoes.cadastrarRenda(120, "freelance");
  usuarios.ativarDadosUsuario(segundaSessao.usuario.id);
  assert.deepEqual(transacoes.calcularSaldo(), { saldo: 0, totalRenda: 0, totalGasto: 0 });
  assert.equal(transacoes.listarTransacoes().length, 0);

  usuarios.ativarDadosUsuario(primeira.id);
  assert.equal(transacoes.calcularSaldo().saldo, 120);
});

test("sessão inválida não identifica usuário", () => {
  assert.equal(usuarios.usuarioDaSessao(randomUUID()), null);
});

test("orçamento mensal cria, atualiza e exclui limite por categoria", () => {
  persistencia.definirEstado({ saldo: 0, totalRenda: 0, totalGasto: 0, transacoes: [], proximoId: 1, orcamentos: [], recorrencias: [] }, process.env.RUMO_DATA_FILE);
  planejamento.salvarOrcamento("2026-12", "Mercado", 500);
  planejamento.salvarOrcamento("2026-12", "mercado", 650);
  assert.equal(planejamento.listarOrcamentos("2026-12").length, 1);
  assert.equal(planejamento.listarOrcamentos("2026-12")[0].limite, 650);
  planejamento.excluirOrcamento("2026-12:mercado");
  assert.equal(planejamento.listarOrcamentos("2026-12").length, 0);
});

test("recorrência vencida gera uma transação uma única vez", () => {
  persistencia.definirEstado({ saldo: 0, totalRenda: 0, totalGasto: 0, transacoes: [], proximoId: 1, orcamentos: [], recorrencias: [] }, process.env.RUMO_DATA_FILE);
  const hoje = new Date();
  planejamento.criarRecorrencia("Gasto", 80, "Internet", hoje.getDate());
  assert.equal(planejamento.processarRecorrenciasHoje(hoje), 1);
  assert.equal(planejamento.processarRecorrenciasHoje(hoje), 0);
  assert.equal(transacoes.listarTransacoes().length, 1);
  assert.equal(transacoes.calcularSaldo().totalGasto, 80);
});

test("relatório mensal compara períodos e soma por competência", () => {
  persistencia.definirEstado({ saldo: 0, totalRenda: 0, totalGasto: 0, transacoes: [
    { id: 1, tipo: "Renda", categoria: "salario", valor: 1000, data: "05/11/2026" },
    { id: 2, tipo: "Gasto", categoria: "mercado", valor: 200, data: "07/11/2026" },
    { id: 3, tipo: "Renda", categoria: "extra", valor: 100, data: "02/12/2026" },
  ], proximoId: 4, orcamentos: [], recorrencias: [] }, process.env.RUMO_DATA_FILE);
  const resumo = relatorios.resumoMensal("2026-12");
  assert.equal(resumo.selecionado.totalRenda, 100);
  assert.equal(resumo.anterior.totalGasto, 200);
  assert.equal(resumo.historia.length, 6);
});
