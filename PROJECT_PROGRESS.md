# Rumo — Progresso do Projeto

## Última atualização: 2026-12-20

### ✅ Concluídas

- **CSS refatorado**: `index.css` dividido em 6 módulos modulares (`base.css`, `layout.css`, `components.css`, `pages.css`, `animations.css`, `responsive.css`) com `index.css` como ponto de entrada via `@import`
- **Tema claro/escuro**: Implementado com variáveis CSS e persistência em `localStorage`; script no `index.html` aplica tema antes da renderização para evitar "flash"
- **EventEmitter no backend**: Eventos `transacao-criada`, `transacao-removida`, `transacao-editada` disparados em `src/services/transacoes.ts`; listeners de auditoria em `src/server.ts`
- **Função editarTransacao**: Implementada em toda a cadeia (backend service → server.ts PUT endpoint → frontend api.ts → Transacoes.tsx com formulário e ícone de lápis ✏️)
- **Ícone de lápis**: `IconEditar` adicionado em `frontend/src/components/Icons.tsx`; hover deixa o ícone branco tanto no estado normal quanto ao passar mouse
- **Contorno consistente**: Botão excluir `.btn-excluir` agora tem o mesmo contorno (`1px solid var(--primary-border)`) que o botão editar, garantindo consistência visual
- **Build succeed**: `npm run build` com "38 modules transformed" e "tsc compilado sem erros"

### Em desenvolvimento
- Nenhuma funcionalidade em desenvolvimento ativo

### Pendências e melhorias identificadas
- **Estado isolado**: Somente um usuário de cada vez; estado em `data.json` — não há sincronização multi-usuário
- **Refetch manual**: Após cadastro/exclusão no frontend, é necessário listar transações novamente (exceto edição que recarrega automaticamente)
- **Sem autenticação**: Qualquer um pode operar as transações via terminal ou navegador
- **Design responsivo limitado**: Media queries apenas em 860px e 640px; tabela pode ficar apertada em dispositivos muito estreitos
- **Sem API de paginação/filtros avançados**: Apenas filtro por categoria livre no endpoint `/api/pesquisar`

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
- Edição de transações: ✅ funcional completa no frontend (botão lápis → formulário → PUT API)
- Persistência: ✅ em arquivo JSON local (data.json)
- Tema claro/escuro: ✅ funcionando com persistência em localStorage

Próxima revisão do progresso: após conclusão da próxima tarefa prioritária.