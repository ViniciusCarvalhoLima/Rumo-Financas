# Rumo — Progresso do Projeto

## Última atualização: 2026-12-10

### ✅ Concluídas

- **CSS refatorado**: `index.css` dividido em 6 módulos modulares (`base.css`, `layout.css`, `components.css`, `pages.css`, `animations.css`, `responsive.css`) com `index.css` como ponto de entrada via `@import`
- **Tema claro/escuro**: Implementado com variáveis CSS e persistência em `localStorage`; script no `index.html` aplica tema antes da renderização para evitar "flash"
- **EventEmitter no backend**: Eventos `transacao-criada`, `transacao-removida`, `transacao-editada` disparados em `src/services/transacoes.ts`; listeners de auditoria em `src/server.ts`
- **Função editarTransacao**: Implementada em toda a cadeia (backend service → server.ts PUT endpoint → frontend api.ts → Transacoes.tsx com formulário e ícone de lápis ✏️)
- **Ícone de lápis**: `IconEditar` adicionado em `frontend/src/components/Icons.tsx`; hover deixa o ícone branco tanto no estado normal quanto ao passar mouse
- **Contorno consistente**: Botão excluir `.btn-excluir` agora tem o mesmo contorno (`1px solid var(--primary-border)`) que o botão editar, garantindo consistência visual
- **Build succeed**: `npm run build` com "38 modules transformed" e "tsc compilado sem erros"

- **Atualização automática do histórico**: Após cadastrar, editar ou excluir uma transação, a tela busca novamente a lista na API sem exigir recarga manual.`r`n`r`n- **Busca avançada e paginação**: Tela de transações agora filtra por categoria, tipo, período e faixa de valor, com paginação de 10 registros.`r`n`r`n- **Simulador com aportes e taxa configurável**: Parâmetros de aporte inicial, aporte mensal, taxa mensal (padrão 1,4%) e prazo; aporte mensal aplicado ao fim de cada mês.

### Em desenvolvimento
- Nenhuma funcionalidade em desenvolvimento ativo

### Pendências e melhorias identificadas
- **Sessões**: são mantidas em memória e exigem novo login após reiniciar o servidor
- **Terminal**: segue usando `data.json` compartilhado, sem autenticação e sem acesso aos arquivos de contas web
- **Design responsivo limitado**: Media queries apenas em 860px e 640px; tabela pode ficar apertada em dispositivos muito estreitos

### Próximas tarefas recomendadas (por prioridade)
1. **Autenticação de usuários** — se o projeto exigir múltiplos usuários com dados isolados
2. **Testes automatizados** — unit tests nos serviços (persistencia, transacoes) e nos componentes críticos
3. **Melhoria do responsive**: Media queries adicionais para telas < 375px; tabela com scroll horizontal em mobile
4. **Gráficos de evolução** — adicionar Recharts ou similar no Dashboard para visualização de rendas/gastos ao tempo
5. **Exportar dados** — funcionalidade de exportar `data.json` ou CSV para backup/importação em outro sistema

### Problemas conhecidos
- Ao rodar `npm start` após alterações no backend, o servidor precisa ser reiniciado para carregar novas rotas (ex: PUT /api/transacoes/:id). Solução: `npm run dev` com ts-node-dev ou matar o processo antigo antes de iniciar.
- O menu terminal (opção 1-8) e a interface React compartilham o mesmo `data.json`, mas mudanças feitas no terminal não são refletidas na interface React sem recarregar a página.

### Estado atual
- Build: ✅ bem-sucedido (frontend + backend)
- CSS: ✅ refatorado em 6 módulos + index.css entry point
- EventEmitter: ✅ implementado com 3 eventos (criada, removida, editada)
- Busca e paginação: ✅ filtros combináveis por categoria, tipo, período e valor; 10 registros por página`r`n- Atualização do histórico: ✅ lista recarregada automaticamente após cadastro, edição e exclusão`r`n- Edição de transações: ✅ funcional completa no frontend (botão lápis → formulário → PUT API)
- Persistência: ✅ em arquivo JSON local (data.json)
- Simulador de investimento: ✅ aporte inicial e mensal, taxa editável e projeção até 120 meses
- Tema claro/escuro: ✅ funcionando com persistência em localStorage

Próxima revisão do progresso: após conclusão da próxima tarefa prioritária.
## Atualização — autenticação e contas individuais (2026-12-23)
- **Tela de acesso**: tela responsiva de login e cadastro, com validação de campos e mensagens de erro.
- **Autenticação**: adicionadas `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` e `POST /api/auth/logout`; senhas derivadas com `scrypt`.
- **Isolamento financeiro**: cada conta web grava em `dados-usuarios/<id>.json`; rotas financeiras exigem uma sessão autenticada.
- **Migração inicial**: a primeira conta recebe uma cópia dos dados de `data.json`; contas seguintes começam vazias.
- **Sessões**: mantidas em memória no processo do servidor; reiniciar o servidor exige novo login.
- **Build**: `npm run build` concluído com sucesso para frontend e backend.

## Atualização — testes automatizados e proteção de arquivos locais
- Adicionada suíte `tests/financeiro.test.cjs` com 5 cenários de regras financeiras, autenticação e isolamento entre usuários.
- `npm test` compila o backend antes de rodar os testes com `node:test`.
- Os testes usam arquivos em diretório temporário e limpam tudo ao final; nenhum dado local real é usado.
- `.gitignore` agora ignora `usuarios.json` e `dados-usuarios/`, além do já ignorado `data.json`, builds, dependências e arquivos `.env`.
- Validação executada: `npm test` — 5 testes passaram, 0 falharam.

## Atualização — cinco funcionalidades de uso diário (2026-12-23)
- **Orçamentos mensais**: novo item Orçamentos permite definir/atualizar limite por categoria e mês, acompanhar gasto restante e avisos visuais ao chegar a 80% ou ultrapassar o limite.
- **Lançamentos recorrentes**: formulário de transação pode criar renda/gasto mensal no dia selecionado; vencimentos são lançados uma vez, com ajuste para meses curtos. Lista permite remover recorrências sem apagar lançamentos antigos.
- **Resumo mensal**: Dashboard inclui seletor de competência, totais do mês, comparação com o anterior e gráfico dos últimos seis meses.
- **Busca/edição rápida**: Ctrl/Cmd+K foca busca global por categoria, tipo, data, valor ou ID; edição segue inline no histórico.
- **Exportação e backup**: histórico filtrado pode ser baixado em CSV; backup JSON inclui todos os dados financeiros da conta, inclusive configurações.
- **Validação**: `npm test` passou com 8 testes; `npm run build:frontend` compilou com sucesso.

## Atualização — competência da transação (2026-12-23)
- Adicionado seletor de mês no formulário de criação de transação.
- O lançamento mantém o dia atual e limita para o último dia quando o mês escolhido é mais curto.
- Build frontend e 8 testes backend passaram após a mudança.
