# Life OS — Arquitetura

**Versão 0.1** · 17 de dezembro de 2026  
Base de produto: [Life-OS-PRD-v0.4.md](https://chatgpt.com/library?file_id=libfile_b48fecb453e4819183d6809e00e51ad3&account_id=personal). Interface: Design-System.md.

## 1. Decisão para o MVP

Usar Next.js App Router e TypeScript para a aplicação web, Vercel Hobby para hospedagem pessoal e Supabase Free para PostgreSQL e autenticação. A escolha concentra desenvolvimento e deploy em uma aplicação e mantém o modelo relacional e as migrações em PostgreSQL. O MVP é online, tem uma conta privada e atualiza os dados entre dispositivos ao abrir ou atualizar a tela.

| Alternativa | Quando faz sentido | Implicação para o Life OS |
|---|---|---|
| Next.js + Vercel + Supabase | Querer deploy gerenciado e manter páginas, validações e operações privadas no mesmo projeto | Caminho escolhido. Sessão, leitura e escrita podem passar pelo servidor da aplicação. |
| React + Vite + Cloudflare Pages + Supabase | Querer uma interface estática e um frontend com menos abstrações | A interface pode consultar o Supabase sob RLS. Para preservar a validação de escrita no servidor prevista no PRD, colocar operações críticas em funções do banco ou em uma camada de API. |
| React + Firebase Auth + Cloud Firestore | Preferir o ecossistema Firebase e o modelo de documentos | Pode começar no Spark. Exige modelar tarefas, consultas e autorização em Firestore e suas regras, com outra estratégia de migração e exportação. |
| Next.js e PostgreSQL em infraestrutura própria | Querer controlar a hospedagem e assumir sua operação | Exige manter HTTPS, atualizações, segredos, backup e monitoramento. O custo depende do ambiente escolhido. |

## 2. Custo e limites

Custo inicial **estimado em R$ 0/mês** para uso pessoal, nos limites dos planos gratuitos e usando o endereço padrão da Vercel. O Hobby é destinado a uso pessoal e não comercial. O Supabase Free inclui 500 MB de banco e informa pausa após uma semana de inatividade. O Free exige backup próprio. Domínio personalizado, SMTP externo ou planos pagos podem gerar custo se forem adotados. Validar preços e condições antes de publicar para terceiros ou migrar de plano. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Supabase Pricing](https://supabase.com/pricing) · [Supabase Backups](https://supabase.com/docs/guides/platform/backups)

## 3. Aplicação, autenticação e dados

```mermaid
flowchart LR
  U["Desktop ou celular"] --> W["Next.js na Vercel"]
  W --> A["Supabase Auth"]
  W --> P["PostgreSQL com RLS"]
```

- Rotas iniciais: `/login`, `/dashboard`, `/calendario` e `/tarefas`. Compartilhar formulário de criação e edição e componentes de navegação.
- Login por **e-mail e senha**. Provisionar a única conta administrativamente, manter cadastro público fechado e nunca registrar ou armazenar a senha em código, tabelas do planner ou logs.
- Usar sessão por cookies com a integração SSR do Supabase. Verificar a identidade no servidor em cada leitura ou mutação privada e compará-la ao UUID autorizado da conta. A proteção da rota complementa a autorização de cada operação.
- Habilitar RLS em tarefas e permitir leitura, criação, atualização e exclusão apenas quando o usuário autenticado for a conta autorizada e corresponder a `owner_id`. Na escrita, obter o dono da sessão. Chave administrativa restrita ao provisionamento ou manutenção, fora do cliente e do fluxo comum do app.
- Usar mensagens genéricas para credenciais incorretas. Encerrar sessão no logout e encaminhar para login se a sessão for inválida. Para o MVP de uma conta, adotar recuperação administrativa controlada pela conta gestora do Supabase. Se for publicado um fluxo de recuperação por e-mail, testar a entrega e configurar SMTP adequado antes de disponibilizá-lo. O SMTP padrão tem restrições de destinatários e uso. [Supabase Auth por senha](https://supabase.com/docs/guides/auth/passwords) · [SSR](https://supabase.com/docs/guides/auth/server-side) · [SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

## 4. Modelo de tarefa

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | Chave primária. Reutilizar o ID em tentativas de salvar a mesma criação. |
| `owner_id` | UUID | Referência a Auth. Obtido no servidor a partir da identidade autorizada. |
| `title`, `description` | text | Título obrigatório após remover espaços nas pontas. Descrição opcional. |
| `planned_date` | date, opcional | Dia civil em America/Sao_Paulo. Sem horários, representa dia inteiro. |
| `starts_at`, `ends_at` | timestamptz, opcionais | Ambos presentes ou ambos ausentes. Com horário, os dois instantes pertencem ao dia civil `planned_date`, com fim posterior ao início. |
| `due_date` | date, opcional | Último dia civil para entregar. Independente do planejamento. |
| `completed_at` | timestamptz, opcional | Campo nulo significa não concluída. Concluir grava o instante. Reabrir limpa o campo. |
| `created_at`, `updated_at` | timestamptz | Geridos no banco. Usar a versão observada na edição para detectar alterações concorrentes. |

Aplicar restrições de consistência no banco e validar o formulário no servidor. Agenda aceita sobreposições. Converter horários com America/Sao_Paulo no limite da aplicação, preservar datas civis como datas e calcular o dia atual no mesmo fuso. Consultar por proprietário e período, com índices por dono e data planejada ou prazo.

## 5. Fluxo de leitura e gravação

- **Escrita.** Usar operações explícitas de criar, editar, concluir, reabrir e excluir. Validar identidade e dados, gravar e retornar o registro persistido. Proteger edição e exclusão contra versão obsoleta e informar conflito com recarga dos dados atuais. Em caso de duplicidade na criação, devolver a tarefa já gravada da mesma tentativa após verificar propriedade e identidade da solicitação.
- **Concluir e reabrir.** Usar ações de estado explícito. Repetir uma conclusão já aplicada preserva a data original. Repetir uma reabertura já aplicada mantém o campo nulo. Editar planejamento preserva prazo, salvo envio explícito de mudança de prazo.
- **Leitura.** Buscar dados privados sob a sessão atual sem cache público. Ao salvar, recarregar os dados afetados. No outro dispositivo, consultar novamente ao abrir ou atualizar. Se falhar, preservar os valores digitados e oferecer nova tentativa.
- **Dashboard.** Consultar por dia selecionado. Agenda usa planejamento de atividades com horário de início. Tarefas usa planejamento e prazo de atividades sem horário de início e inclui atrasadas no dia atual. Calcular progresso com as tarefas distintas planejadas no dia, usando o estado atual. Cada uma tem peso igual. Total zero mostra “Nenhuma atividade planejada”.
- **Calendário e filtros.** Planejamento e prazo podem gerar entradas em dias diferentes com o mesmo UUID. Na tela Tarefas, todos os filtros consideram apenas atividades sem horário. Hoje usa planejamento ou prazo no dia atual. Próximas inclui tarefas não concluídas com planejamento ou prazo futuro. Todas inclui sem data e concluídas. Agrupar concluídas primeiro na lógica de classificação, depois atrasadas quando o prazo é anterior ao dia atual, e restantes como pendentes.

## 6. Deploy, backup e validação

- Versionar migrações e configuração sem segredos. Separar o ambiente local de teste dos dados reais. Configurar variáveis na Vercel por ambiente. Usar registros de erro sem título, descrição, senha ou tokens de sessão.
- Antes de usar dados reais, fazer um primeiro dump e restaurar em ambiente isolado. Como ponto de partida, exportar semanalmente e antes de migrações, manter quatro cópias semanais cifradas fora do provedor e verificar o vínculo de propriedade após restaurar a conta e as tarefas. Registrar data, versão da migração e resultado da última restauração.
- Primeiro marco: criar com título, agendar no Calendário desktop, abrir no Dashboard móvel, concluir e conferir a mesma tarefa e o percentual no desktop. Exercitar reabertura, erro de gravação e retry sem duplicação.
- Antes de liberar para uso: testar sessão ausente, acesso de outra conta, concorrência entre dispositivos, fuso na virada do dia, prazo separado do planejamento, filtros e progresso vazio. Confirmar a exibição em um celular e um computador reais.

Referências adicionais: [Supabase RLS](https://supabase.com/features/row-level-security) · [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) · [Firebase Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans).
