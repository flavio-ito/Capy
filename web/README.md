# Life OS

O Life OS usa Next.js e Supabase. O Dashboard, o Calendário e os filtros consultam a mesma conta privada. As datas do planner seguem `America/Sao_Paulo`. O Dashboard abre com hoje selecionado na semana de segunda a domingo.

## Rodar em desenvolvimento

Use Node.js 22 ou superior, npm e um runtime de contêiner compatível com Docker para executar o Supabase local. Execute os comandos abaixo a partir da raiz do repositório. [Supabase local](https://supabase.com/docs/guides/local-development).

```sh
cd web
npm ci
npx supabase start
npx supabase db push --local
```

1. Abra o Studio local em `http://127.0.0.1:54323`. Em **Authentication → Users**, crie uma conta de teste com e-mail e senha e confirme o e-mail administrativamente. O cadastro público está desabilitado na configuração local.
2. No SQL Editor do mesmo Studio, registre o UUID gerado para essa conta. A migração define uma única conta autorizada.

   ```sql
   insert into private.life_os_owner (user_id)
   values ('UUID_DA_CONTA_DE_TESTE');
   ```

3. Crie `.env.local` em `web/` a partir de [.env.example](.env.example). Use a URL e a chave publicável informadas por `npx supabase status` para o ambiente local.

   | Variável | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | URL da API do projeto. Localmente, `http://127.0.0.1:54321`. |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave publicável do mesmo projeto. |
   | `LIFE_OS_OWNER_ID` | UUID da conta autorizada, igual ao registrado em `private.life_os_owner`. Variável de servidor. |

4. Rode `npm run dev` e abra `http://localhost:3000`. Entre com a conta de teste. Mantenha `.env.local` fora do Git. Chaves administrativas ficam no ambiente de administração do Supabase.

## Verificar o app

Execute os três comandos em `web/`.

```sh
npm run lint
npm run typecheck
npm run build
```

- Em Tarefas, crie só com o título e confira **Todas → Pendentes → Sem data**. No Calendário desktop, selecione um dia da semana atual, abra **Agendar tarefa existente** e salve um bloco de 14h a 15h. Em uma sessão móvel separada, consulte o dia no Dashboard e conclua a tarefa. No desktop, atualize o Dashboard do mesmo dia e confira o estado e o progresso.
- Crie um item de dia inteiro e outro com apenas prazo. Com dois planejados no dia, conclua um e confira **50% · 1 de 2 concluídas**. Reabra e confira 0%. Mova o planejamento para outro dia e verifique o prazo original no Calendário.
- Exercite os três filtros e a exclusão. Abra a mesma tarefa em duas sessões, salve em uma e tente editar ou excluir pela outra. Retome a versão atual pelo aviso de conflito. Simule uma resposta de gravação perdida e repita o envio no mesmo formulário. Confira se existe uma única tarefa.
- Verifique os estados vazio e de erro, uma sessão ausente e uma conta diferente. Percorra a sidebar e o formulário com Tab, Shift+Tab, Enter, Espaço e Esc. Confira a barra inferior e o painel de edição em 320 px e 390 px, e a sidebar e os painéis lado a lado em 1160 px.

## Preparar a hospedagem

1. Prepare um projeto Supabase separado para homologação. Revise e aplique as migrações de `web/supabase/migrations/` nesse projeto, confira o RLS e desabilite o cadastro público nas configurações de Auth. Crie a conta administrativamente e registre seu UUID como no ambiente local.
2. Na configuração de um projeto Vercel, use **Root Directory** `web` e preset **Next.js**, com Node.js 22 ou superior. Use `npm ci` para instalar e `npm run build` para compilar. Configure as três variáveis por ambiente e associe o Preview ao Supabase de homologação. [Configuração do build](https://vercel.com/docs/builds/configure-a-build) · [Variáveis por ambiente](https://vercel.com/docs/environment-variables).
3. Antes de liberar dados reais, confirme HTTPS, o bloqueio à segunda conta e o fluxo completo nos dispositivos de uso. Provisione a conta de produção e aplique migrações e publique somente em uma janela autorizada. Registre nos logs da aplicação apenas o status e o código da falha de gravação.

## Backup e restauração

Em 17/12/2026, a exportação e a restauração passaram em PostgreSQL isolado (PGlite), com conferência das tarefas restauradas e do UUID autorizado. O procedimento operacional do Supabase hospedado segue pendente.

Antes do primeiro uso com dados reais, exporte o banco e restaure em um projeto isolado seguindo o procedimento do Supabase. Confira a tabela de tarefas, a conta em Auth, o vínculo em `private.life_os_owner` e o acesso após login. A arquitetura prevê exportação semanal e antes de migrações, com quatro cópias semanais cifradas fora do provedor. Registre a data, a versão da migração e o resultado de cada restauração. [Backup e restauração com a CLI do Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).

## Resultado da validação do MVP

Em 17/12/2026, `lint`, `typecheck` e `build` passaram. O fluxo de dois dispositivos foi exercitado em duas sessões independentes do Chromium com dados de teste. A migração e as políticas de RLS rodaram em PostgreSQL isolado, com Auth e Data API simuladas. Foram conferidos os fluxos principais em 390 e 1160 px, a captura em 320 px e a sidebar no ponto de quebra de 900 px.

Para fechar o aceite de release, faltam a comparação com os frames do Figma, que estavam inacessíveis à conta conectada, a homologação de Auth e Data API em um Supabase real de teste e a conferência nos dispositivos físicos de uso. A semana de uso e a revisão mensal do PRD ficam para depois da homologação e do ensaio operacional de restauração.

## Desempenho de navegação

O menu principal antecipa as três rotas. Os estados `loading.tsx` mantêm a navegação disponível enquanto as telas carregam. A conclusão de tarefas atualiza o checkbox e o título imediatamente; falhas revertem o estado e exibem a opção de tentar novamente.

Para medir as chamadas ao Supabase, defina `PLANNER_PERF=1` no servidor. Os logs `[planner:perf]` separam autenticação (`auth`) e banco (`database`) e medem até a chegada dos headers da resposta. Não incluem URLs, tokens ou conteúdo das tarefas. Remova a variável ao terminar o diagnóstico.

Compare em modo de produção: execute `npm run build` e depois `npm start` dentro de `web`. O prefetch automático funciona em produção. No painel Network do navegador, compare a primeira visita e a navegação após o prefetch, incluindo filtros, abertura de editores e conclusão de tarefas. Teste uma falha de gravação para verificar a reversão otimista. Compare os tempos dos logs com o tempo total da requisição; a medição de headers não inclui o consumo do corpo nem a renderização. A região da hospedagem e do Supabase deve ser verificada no ambiente de implantação.