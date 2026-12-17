# Life OS — Product Requirements Document

**Versão 0.4** · 17 de dezembro de 2026 · Especificação do MVP

## 1. Contexto e objetivo

O Life OS é um planner de uso pessoal. O primeiro release deve permitir planejar tarefas do dia, da semana e do mês no computador e no celular, com uma única conta privada e dados hospedados. O fluxo central vai da captura de uma tarefa ao agendamento, à execução e à revisão do que ficou pendente.

O produto será online no primeiro release. O mesmo conjunto de tarefas deve estar disponível nos dois dispositivos. A experiência de marcar tarefas na agenda toma o Google Agenda como referência funcional para datas e horários. A integração com uma agenda externa fica para avaliação futura.

O primeiro release se concentra no planner de tarefas, organizado em Dashboard, Calendário e Tarefas. A evolução para outras áreas será incremental, guiada pelo uso do MVP.

## 2. Usuário e jornadas

- **Planejar.** Abrir Calendário, selecionar um dia e agendar uma tarefa de dia inteiro ou com horário.
- **Executar.** Abrir Dashboard, conferir a Agenda e as pendências do dia e marcar tarefas concluídas.
- **Revisar.** Abrir Tarefas para localizar itens sem data, próximos prazos, atrasadas e concluídas. Reagendar preserva o prazo, salvo edição explícita.

## 3. Escopo do primeiro release

| ID | Requisito | Resultado esperado |
|---|---|---|
| R1 | Acesso privado | Entrar com uma conta autorizada. Após salvar uma alteração, vê-la no outro dispositivo ao abrir ou atualizar a tela. |
| R2 | Captura e edição | Criar, editar, concluir, reabrir e excluir tarefas. Para captura rápida, exigir apenas o título. |
| R3 | Planejamento | Atribuir um dia inteiro ou um bloco com início e fim. Definir prazo separadamente. |
| R4 | Dashboard | Mostrar o resumo diário, a faixa semanal e os cards Agenda e Tarefas. No computador os cards ficam lado a lado. No celular, Agenda aparece acima de Tarefas. |
| R5 | Calendário | Usar uma aba para navegar entre meses, distinguir planejamento de prazo e selecionar um dia para consultar ou editar suas tarefas. No computador, os detalhes aparecem ao lado da grade. No celular, abaixo. |
| R6 | Tarefas | Exibir a lista geral, com filtros Todas, Hoje e Próximas e grupos Atrasadas, Pendentes e Concluídas. Exibir detalhes da tarefa selecionada. |
| R7 | Experiência móvel | Acessar Dashboard, Calendário, Tarefas e criação rápida sem depender de mouse, arraste ou hover. |
| R8 | Feedback | Sinalizar gravação, sucesso e erro. Preservar os campos preenchidos quando uma gravação falhar e permitir tentar novamente. |

## 4. Regras de produto

### 4.1 Configuração da tarefa

Inspirada no fluxo de criação de um item de agenda, a tarefa abre um formulário com título, descrição opcional, data de planejamento, opção de dia inteiro ou intervalo com hora e prazo opcional. A tarefa admite exatamente dois estados, **não concluída** e **concluída**. Toda tarefa nasce não concluída. Concluir registra a data e a hora da conclusão. Reabrir volta a tarefa para não concluída e limpa a data de conclusão vigente. Ambas as ações preservam o planejamento e o prazo. Atrasada e Vence hoje são indicações calculadas a partir do prazo e do estado atual.

| Conceito | Regra | Exemplo |
|---|---|---|
| Planejamento | Indica quando você pretende executar. Pode ser dia inteiro ou bloco com início e fim. | Trabalhar na apresentação terça, das 14h às 15h. |
| Prazo | Última data civil para entregar no MVP. Pode existir sem agendamento. | Entregar a apresentação sexta. |
| Conclusão | Indica quando você terminou. Preserva as datas da tarefa para consulta. | Marcar como concluída quarta às 16h. |

- Uma tarefa com dia inteiro aparece na seção do dia sem reservar horário. Um bloco exige fim posterior ao início. No MVP, o bloco começa e termina no mesmo dia.
- Mover a tarefa altera o planejamento. Mudar o prazo é uma ação explícita.
- Sobreposições são permitidas. A agenda mostra os itens com seus horários para que você decida como reorganizá-los.
- Usar o fuso America/Sao_Paulo para exibição e para a virada de dia no MVP. Adotar semana de segunda a domingo.
- Datas de prazo e de dia inteiro são datas civis. Início, fim e conclusão são instantes.

### 4.2 Dashboard e progresso

- A faixa semanal inicia no dia atual e permite escolher outro dia da semana exibida. O dia selecionado determina a data do resumo e o conteúdo dos cards.
- **Agenda** mostra tarefas planejadas para o dia selecionado. Tarefas de dia inteiro aparecem antes dos blocos com horário, ordenados por início.
- **Tarefas** mostra pendências com planejamento ou prazo no dia selecionado. No dia atual, também inclui tarefas atrasadas. Tarefas concluídas que pertencem ao recorte do dia continuam consultáveis com indicação de conclusão.
- Agenda e Tarefas podem mostrar o mesmo item. As duas linhas representam a mesma tarefa. Concluir ou reabrir em um card atualiza o outro.
- Para o progresso, **tarefas do dia** são as tarefas distintas planejadas para o dia selecionado, incluindo dia inteiro e blocos com horário. Uma tarefa que aparece nos dois cards conta uma vez. Itens que aparecem apenas por prazo ou atraso ficam fora do cálculo.
- **Progresso (%) = tarefas planejadas para o dia e concluídas ÷ total de tarefas planejadas para o dia × 100.** Cada tarefa tem peso igual, independentemente da duração. Mostrar o percentual arredondado ao inteiro e a contagem, como `50% · 1 de 2 concluídas`. Quando o total for zero, mostrar **Nenhuma tarefa planejada** no lugar do percentual.
- Concluir ou reabrir mantém o total e atualiza a quantidade concluída. Criar, excluir ou reagendar uma tarefa pode alterar o total. A contagem reflete o planejamento e o estado atuais.

### 4.3 Calendário

A grade mensal indica os dias com tarefas planejadas ou prazos. Selecionar um dia mostra seus itens, com rótulos distintos para planejamento e prazo. Uma tarefa planejada na terça com prazo na sexta pode aparecer nos dois dias. Ambas as entradas abrem a mesma tarefa. Para reagendar, editar o planejamento no formulário.

### 4.4 Tarefas

| Filtro | Itens exibidos |
|---|---|
| Todas | Todas as tarefas, incluindo as sem data e as concluídas. |
| Hoje | Tarefas com planejamento ou prazo na data atual. |
| Próximas | Tarefas não concluídas com planejamento ou prazo após a data atual. |

Dentro do recorte escolhido, colocar tarefas concluídas em **Concluídas**, tarefas não concluídas com prazo vencido em **Atrasadas** e as demais em **Pendentes**. Cada tarefa aparece uma vez na lista. Uma tarefa com planejamento passado e sem prazo continua pendente e pode ser reagendada.

## 5. Critérios de aceite

| Cenário | Critério verificável |
|---|---|
| Captura rápida | Criar só com título no celular. A tarefa aparece em Tarefas → Todas, como pendente e sem data. |
| Planejamento em dois dispositivos | Agendar no Calendário desktop para terça às 14h. Depois de salvar e atualizar no celular, encontrar a tarefa no Dashboard de terça no mesmo horário. |
| Prazo independente | Mover o planejamento de terça para quarta mantendo o prazo na sexta. As duas datas aparecem no Calendário com rótulos distintos. |
| Progresso diário | Com dois itens planejados no dia, concluir um mostra 50% e 1 de 2 concluídas, mesmo que o item apareça em ambos os cards. Reabrir restaura 0%. Um prazo no dia sem planejamento deixa o total igual. Um dia sem planejamento mostra o estado vazio. |
| Tarefa de dia inteiro | Aparece no Dashboard e no Calendário, sem ocupar um bloco com horário. |
| Filtros | Uma tarefa sem data aparece em Todas. Uma tarefa com prazo hoje aparece em Hoje. Uma tarefa pendente com planejamento futuro aparece em Próximas. |
| Atraso calculado | Uma tarefa não concluída com prazo de ontem recebe o indicador Atrasada. O indicador desaparece ao concluir e reaparece ao reabrir. |
| Falha de conexão | Uma tentativa de salvar que falha mantém os dados preenchidos, informa o problema e permite repetir a ação sem criar duas tarefas. |
| Privacidade | Só a conta autorizada consegue abrir ou modificar os dados do planner. |

## 6. Qualidade e operação

- **Acesso e privacidade.** HTTPS, cadastro público fechado e autorização no servidor para leitura e gravação. Definir quem hospeda os dados e quais informações entram em logs.
- **Responsividade e acessibilidade.** Testar os fluxos principais no computador e no celular de uso real. Usar navegação por teclado no desktop, foco visível e rótulos de status que complementam a cor.
- **Recuperação e portabilidade.** Antes de usar com dados reais, configurar backup e testar uma restauração. Frequência, retenção e forma de exportação serão definidas na arquitetura.
- **Validação do MVP.** Usar o planner ao longo de uma semana e fazer uma revisão mensal com tarefas reais. Registrar tarefas que precisaram voltar para outra ferramenta, problemas de navegação e falhas de gravação. Aceitar o release quando os cenários da seção 5 passarem e o planejamento puder ser feito nos dois dispositivos.

## 7. Evolução após o MVP

Priorizar novas entregas a partir do uso. Se houver recriação frequente das mesmas tarefas, avaliar recorrência. Se tarefas forem esquecidas mesmo com o planejamento salvo, avaliar lembretes. Hábitos, notas e assistente são possibilidades para ciclos posteriores.

1. **Produtividade avançada.** Recorrência com edição de uma ocorrência ou de toda a série, projetos, metas, compromissos e melhorias na agenda a partir do uso.
2. **Treinos e leitura.** Fichas de musculação, registro de séries e corrida manual, planejamento versus execução, catálogo e progresso de leitura. Validar separadamente a necessidade de salvar a sessão de musculação durante uma queda de conexão.
3. **Capy.** As contas, os lançamentos e os orçamentos ficam na Capy. Um atalho pode ser adicionado quando houver um destino utilizável. Avaliar resumo financeiro somente leitura conforme os mecanismos de exportação da Capy e a decisão sobre hospedar dados agregados.
4. **Integrações e automação.** Validar acesso pessoal ao Garmin antes de estimar importação. Considerar resumo semanal calculado pelo sistema e IA para redigir a síntese após os dados estarem disponíveis.

A ordem depois do MVP é indicativa. Instalação como PWA, suporte offline, notificações, sincronização com calendários externos, Kanban e gráficos ficam para avaliação conforme o uso.

## 8. Preparação para implementação

- **Design System.** Documentar a paleta Capy, a sidebar e a barra inferior translúcidas, os componentes de tarefa, o resumo diário, o calendário e os estados vazio, carregando, erro e foco.
- **Arquitetura.** Confirmar hospedagem, autenticação, persistência, modelo de datas, tratamento de falhas e recuperação. A proposta inicial é uma aplicação web única em Next.js e TypeScript com PostgreSQL.
- **Primeiro marco.** Criar uma tarefa em Tarefas, agendá-la pelo Calendário no computador, encontrá-la e concluí-la no Dashboard do celular e verificar a conclusão e o percentual no computador após atualizar a tela.
