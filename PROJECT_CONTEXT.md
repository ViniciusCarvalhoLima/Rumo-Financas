# Rumo — Controle Financeiro

## Visão geral
O Rumo é um aplicativo fullstack de controle financeiro pessoal. Permite cadastrar rendas e gastos, visualizar saldos e totais, pesquisar transações por categoria e simular investimento com taxa Selic fixa. O dado é persistido localmente em um arquivo JSON. O sistema roda tanto via terminal (menu interativo) quanto via navegador (interface React).

## Tecnologias
- **Linguagem**: TypeScript (tudo — backend, frontend e serviços)
- **Frontend**: React 19 + Vite 8, CSS modularizado com variáveis theme
- **Backend**: Express + TypeScript, rotações REST API
- **Persistência**: Arquivo JSON local (data.json) lido/gravado via fs do Node
- **Build**: `npm run build` (frontend + backend)
- **Estados**: Tema claro/escuro com preferência de sistema e persistência em localStorage

## Arquitetura
```
backend (src/server.ts)
  └─ Express com rotas REST: GET/POST/PUT/DELETE /api/transacoes, GET /api/saldo
  └─ Serviço de persistencia em memória + arquivo JSON
  └─ EventEmitter para eventos: transacao-criada, transacao-removida, transacao-editada

frontend (frontend/src/)
  └─ React pages: Dashboard, Transacoes, Investimento
  └─ Components: formulários, cards, badges, buttons, tabelas, ícones SVG
  └─ CSS modular: base.css (variáveis + reset), layout.css, components.css,
       pages.css, animations.css, responsive.css, index.css (entrada com @import)
  └─ API client (frontend/src/api.ts) consumindo as rotas do backend

comunicação: frontend → backend via Fetch API (JSON) sobre HTTP
```

## Funcionalidades existentes
- Cadastrar renda (POST /api/transacoes)
- Cadastrar gasto (POST /api/transacoes)
- Listar transações (GET /api/transacoes)
- Deletar transação (DELETE /api/transacoes/:id)
- Calcular saldo (GET /api/saldo)
- Pesquisar e filtrar transações na interface por categoria, tipo, período e faixa de valor, com paginação de 10 registros (filtragem no frontend)
- Pesquisar por categoria via API (GET /api/pesquisar?categoria=...)
- Simular investimento com aporte inicial, aporte mensal, taxa mensal configurável (padrão 1,4%) e prazo de 1 a 120 meses (POST /api/investimento/simular)
- Tema claro/escuro com persistência em localStorage
- Histórico atualizado automaticamente após cadastro, edição e exclusão
- Barra de navegação com fundo opaco nos temas claro e escuro
- CSS modular dividido em 6 arquivos + index.css como entry point
- Eventos de transação no backend (auditoria no console)
- Interface de edição de transações (frontend: botão lápis → formulário preenchido → PUT API)

## Banco de dados e persistência
- Arquivo `data.json` na raiz do projeto
- Estado carregado em memória no startup do servidor (`carregarEstado()`)
- Estado gravado todo cambio via `salvarEstado()` (writeFileSync)
- Cada transação tem: id, tipo (Renda/Gasto), categoria, valor, data (formato pt-BR)
- Próximo ID é incremental a partir de 1

## Regras de negócio
- Valor deve ser número finito maior que zero (validado em cadastro e edição)
- Categoria não pode estar vazia (trim.length > 0)
- Saldo = totalRenda - totalGasto (atualizado automaticamente em cada operação)
- Ao editar: subtrai o valor antigo do saldo/totais, soma o novo valor
- Simulação de investimento: taxa mensal configurável, padrão de 1,4%; aportes mensais entram no fim de cada mês e começam a render no mês seguinte; máximo de 120 meses
- Renderização mensal fixa (não varia com variação do Selic real)

## Decisões técnicas
- CSS modular dividido em arquivos por categoria (base, layout, components, pages, animations, responsive) facilita manutenção e leitura
- Variáveis CSS (`--primary`, `--success`, `--danger`, `--text`, `--bg`, `--card`, etc.) para tema claro/escuro
- EventEmitter no backend para desacoplar efeitos colaterais (auditoria de log) sem modificar lógica de negócio
- Arquitetura cliente-servidor REST simplifica testes e permite futuras expansões
- Persistência em arquivo JSON (em vez de banco de dados externalizado) mantém o projeto simples e autônomo
- Interface terminal + interface web (React) atende diferentes casos de uso

## Limitações conhecidas
- Somente um usuário de cada vez (estado compartilhado em memória/no arquivo)

- Sem autenticação de usuários — qualquer um pode cadastrar/excluir transações
- Simulação de investimento usa taxa Selic fixa (1,4% ao mês), não dinâmica
- Design responsivo básico (media queries em responsive.css para 860px e 640px)
- Paginação e filtros avançados são aplicados no frontend após carregar todas as transações; a API ainda não oferece paginação no servidor
- O menu terminal (readline) e a interface React compartilham o mesmo estado (data.json), mas não há sincronização em tempo real entre eles

## Padrões de desenvolvimento
- TypeScript em todo o projeto (interfaces definidas para Transacao, EstadoApp, Saldo, etc.)
- Convenções de nomenclatura: camelCase para funções/variáveis, PascalCase para componentes
- CSS com variáveis theme e transições `var(--transition)` (180ms cubic-bezier)
- Componentes React com hooks: useState, useEffect, useMemo
- Build: `tsc -b` (backend) + `vite build` (frontend)
- EventEmitter no backend para logs de auditoria (criado/removido/editado)
- Separação clara: services (backend logic), pages (React components), api (client fetch)
- Componentes SVG inline no CSS para ícones (base class com stroke/fill control)
- Formatação de moeda brasileira (vírgula como decimal, ponto como milhar inexistente — usar `toFixed(2)`)

---
Arquivo atualizado em: 2026-12-10
Estado: projeto ativo com filtros avançados, paginação e atualização automática do histórico