import express from "express";
import cors from "cors";
import * as path from "path";

import {
  cadastrarRenda,
  cadastrarGasto,
  editarTransacao,
  listarTransacoes,
  pesquisarCategoria,
  deletarTransacao,
  calcularSaldo,
  formatarCategoria,
} from "./services/transacoes";
import { simularInvestimento } from "./services/investimento";
import { carregarEstado, obterEstado } from "./services/persistencia";
import { criarRecorrencia, excluirOrcamento, excluirRecorrencia, listarOrcamentos, listarRecorrencias, processarRecorrenciasHoje, salvarOrcamento } from "./services/planejamento";
import { resumoMensal } from "./services/relatorios";
import { ativarDadosUsuario, autenticarUsuario, cadastrarUsuario, encerrarSessao, inicializarUsuarios, usuarioDaSessao } from "./services/usuarios";
import { EVENT_CRIADA, EVENT_REMOVIDA, EVENT_EDITADA, transacaoEvento } from "./services/events";

// Listener de auditoria: loga toda transação criada ou removida
transacaoEvento.on(EVENT_CRIADA, (t) => {
  console.log(`[AUDITORIA] Transação criada: id=${t.id} tipo=${t.tipo} categoria=${t.categoria} valor=${t.valor}`);
});

transacaoEvento.on(EVENT_REMOVIDA, (t) => {
  console.log(`[AUDITORIA] Transação removida: id=${t.id} tipo=${t.tipo} categoria=${t.categoria} valor=${t.valor}`);
});

transacaoEvento.on(EVENT_EDITADA, (t) => {
  console.log(`[AUDITORIA] Transação editada: id=${t.id} tipo=${t.tipo} categoria=${t.categoria} valor=${t.valor}`);
});

const app = express();
const PORTA = Number(process.env.PORTA) || 3000;
const mesAtual = () => {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
};

app.use(cors());
app.use(express.json());

// Inicializa dados ao iniciar o servidor
carregarEstado();
inicializarUsuarios();

app.post("/api/auth/register", async (req, res) => {
  try {
    const { nome, email, senha } = req.body;
    if (typeof nome !== "string" || typeof email !== "string" || typeof senha !== "string") {
      return res.status(400).json({ erro: "Preencha nome, e-mail e senha." });
    }
    res.status(201).json(await cadastrarUsuario(nome, email, senha));
  } catch (erro) {
    res.status(400).json({ erro: (erro as Error).message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, senha } = req.body;
    if (typeof email !== "string" || typeof senha !== "string") {
      return res.status(400).json({ erro: "Informe e-mail e senha." });
    }
    res.json(await autenticarUsuario(email, senha));
  } catch (erro) {
    res.status(401).json({ erro: (erro as Error).message });
  }
});

app.get("/api/auth/me", (req, res) => {
  const cabecalho = req.header("authorization");
  const token = cabecalho?.startsWith("Bearer ") ? cabecalho.slice(7) : undefined;
  const usuario = usuarioDaSessao(token);
  if (!usuario) return res.status(401).json({ erro: "Sessão expirada." });
  res.json(usuario);
});

app.use("/api", (req, res, next) => {
  if (req.path.startsWith("/auth/")) return next();
  const cabecalho = req.header("authorization");
  const token = cabecalho?.startsWith("Bearer ") ? cabecalho.slice(7) : undefined;
  const usuario = usuarioDaSessao(token);
  if (!usuario) return res.status(401).json({ erro: "Faça login para continuar." });
  ativarDadosUsuario(usuario.id);
  processarRecorrenciasHoje();
  res.locals.tokenSessao = token;
  next();
});

app.get("/api/relatorios/mensal", (req, res) => {
  try {
    const mes = typeof req.query.mes === "string" ? req.query.mes : mesAtual();
    res.json(resumoMensal(mes));
  } catch (erro) { res.status(400).json({ erro: (erro as Error).message }); }
});

app.get("/api/orcamentos", (req, res) => {
  try {
    const mes = typeof req.query.mes === "string" ? req.query.mes : mesAtual();
    res.json(listarOrcamentos(mes));
  } catch (erro) { res.status(400).json({ erro: (erro as Error).message }); }
});

app.post("/api/orcamentos", (req, res) => {
  try {
    const { mes, categoria, limite } = req.body;
    res.status(201).json(salvarOrcamento(mes, categoria, Number(limite)));
  } catch (erro) { res.status(400).json({ erro: (erro as Error).message }); }
});

app.delete("/api/orcamentos/:id", (req, res) => {
  try { excluirOrcamento(req.params.id); res.status(204).end(); }
  catch (erro) { res.status(404).json({ erro: (erro as Error).message }); }
});

app.get("/api/recorrencias", (_req, res) => res.json(listarRecorrencias()));

app.post("/api/recorrencias", (req, res) => {
  try {
    const { tipo, valor, categoria, dia } = req.body;
    if (tipo !== "Renda" && tipo !== "Gasto") return res.status(400).json({ erro: "Tipo deve ser 'Renda' ou 'Gasto'." });
    const recorrencia = criarRecorrencia(tipo, Number(valor), categoria, Number(dia));
    processarRecorrenciasHoje();
    res.status(201).json(recorrencia);
  } catch (erro) { res.status(400).json({ erro: (erro as Error).message }); }
});

app.delete("/api/recorrencias/:id", (req, res) => {
  try { excluirRecorrencia(Number(req.params.id)); res.status(204).end(); }
  catch (erro) { res.status(404).json({ erro: (erro as Error).message }); }
});

app.get("/api/backup", (_req, res) => {
  res.setHeader("Content-Disposition", `attachment; filename=rumo-backup-${new Date().toISOString().slice(0, 10)}.json`);
  res.json({ versao: 1, exportadoEm: new Date().toISOString(), dados: obterEstado() });
});

app.post("/api/auth/logout", (req, res) => {
  const cabecalho = req.header("authorization");
  encerrarSessao(cabecalho?.startsWith("Bearer ") ? cabecalho.slice(7) : undefined);
  res.status(204).end();
});

// GET /api/transacoes — listar todas
app.get("/api/transacoes", (_req, res) => {
  try {
    const transacoes = listarTransacoes();
    res.json(transacoes);
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao listar transações." });
  }
});

// POST /api/transacoes — cadastrar renda ou gasto
// Body: { tipo: "Renda" | "Gasto", valor: number, categoria: string }
app.post("/api/transacoes", (req, res) => {
  try {
    const { tipo, valor, categoria, data } = req.body;

    if (!tipo || !["Renda", "Gasto"].includes(tipo)) {
      return res.status(400).json({ erro: "Tipo deve ser 'Renda' ou 'Gasto'." });
    }

    const valorNumerico = Number(valor);
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      return res.status(400).json({ erro: "Valor inválido." });
    }

    if (!categoria || typeof categoria !== "string" || categoria.trim().length === 0) {
      return res.status(400).json({ erro: "Categoria inválida." });
    }

    if (data !== undefined && (typeof data !== "string" || !/^\d{2}\/\d{2}\/\d{4}$/.test(data))) {
      return res.status(400).json({ erro: "Data invÃ¡lida." });
    }

    if (tipo === "Renda") {
      cadastrarRenda(valorNumerico, categoria, data);
    } else {
      cadastrarGasto(valorNumerico, categoria, data);
    }

    res.status(201).json({ mensagem: `${tipo} cadastrada com sucesso.` });
  } catch (erro) {
    res.status(400).json({ erro: (erro as Error).message });
  }
});

// DELETE /api/transacoes/:id — excluir por ID
app.delete("/api/transacoes/:id", (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ erro: "ID inválido." });
    }
    deletarTransacao(id);
    res.json({ mensagem: "Transação removida com sucesso." });
  } catch (erro) {
    res.status(400).json({ erro: (erro as Error).message });
  }
});

// PUT /api/transacoes/:id — editar transação existente
// Body: { tipo?: "Renda" | "Gasto", valor?: number, categoria?: string }
app.put("/api/transacoes/:id", (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ erro: "ID inválido." });
    }

    const { tipo, valor, categoria } = req.body;

    // Pelo menos um campo deve ser informado
    if (tipo === undefined && valor === undefined && categoria === undefined) {
      return res.status(400).json({ erro: "Informe ao menos um campo para atualizar." });
    }

    if (tipo !== undefined && !["Renda", "Gasto"].includes(tipo)) {
      return res.status(400).json({ erro: "Tipo deve ser 'Renda' ou 'Gasto'." });
    }

    if (valor !== undefined) {
      const valorNumerico = Number(valor);
      if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
        return res.status(400).json({ erro: "Valor inválido." });
      }
    }

    if (categoria !== undefined && (typeof categoria !== "string" || categoria.trim().length === 0)) {
      return res.status(400).json({ erro: "Categoria inválida." });
    }

    editarTransacao(id, tipo, valor, categoria);
    res.json({ mensagem: "Transação atualizada com sucesso." });
  } catch (erro) {
    res.status(400).json({ erro: (erro as Error).message });
  }
});

// GET /api/saldo — resumo financeiro
app.get("/api/saldo", (_req, res) => {
  try {
    const saldo = calcularSaldo();
    res.json(saldo);
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao calcular saldo." });
  }
});

// POST /api/investimento/simular — simular investimento
// Body: { valor: number, meses: number }
app.post("/api/investimento/simular", (req, res) => {
  try {
    const { valor, meses, aporteMensal, taxaMensal } = req.body;
    const valorNumerico = Number(valor);
    const mesesNumerico = Number(meses);

    const aporteMensalNumerico = aporteMensal === undefined ? 0 : Number(aporteMensal);
    const taxaMensalNumerica = taxaMensal === undefined ? 1.4 : Number(taxaMensal);
    const resultado = simularInvestimento(valorNumerico, mesesNumerico, aporteMensalNumerico, taxaMensalNumerica);
    res.json(resultado);
  } catch (erro) {
    res.status(400).json({ erro: (erro as Error).message });
  }
});

// GET /api/pesquisar?categoria=xxx — pesquisar por categoria
app.get("/api/pesquisar", (req, res) => {
  try {
    const categoria = req.query.categoria as string;
    if (!categoria) {
      return res.status(400).json({ erro: "Informe o parâmetro categoria." });
    }
    const encontrados = pesquisarCategoria(categoria);
    res.json(encontrados);
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao pesquisar categoria." });
  }
});

// Servir arquivos estáticos do React (build do Vite)
const caminhoPublic = path.join(__dirname, "..", "dist", "public");
app.use(express.static(caminhoPublic));

// Fallback SPA: qualquer rota não-API retorna o index.html do React
app.use((_req, res) => {
  res.sendFile(path.join(caminhoPublic, "index.html"));
});

app.listen(PORTA, () => {
  console.log(`Servidor rodando em http://localhost:${PORTA}`);
});

export default app;
