# Life OS — Design System

**Versão 0.1** · 17 de dezembro de 2026  
Referências: [Protótipo Life OS no Figma](https://www.figma.com/design/pzPicXyaeysVJeyXmF1aGJ/Life-OS) e [Life-OS-PRD-v0.4.md](https://chatgpt.com/library?file_id=libfile_b48fecb453e4819183d6809e00e51ad3&account_id=personal).

## 1. Fundamentos

Adotar a identidade Capy aplicada ao protótipo. Usar creme no plano de fundo, superfícies claras atrás de conteúdo denso e marrom-escuro para texto principal e ações primárias. Reservar vidro para a navegação. Usar cores de estado junto de rótulo ou ícone.

| Token | Valor inicial | Uso |
|---|---|---|
| `color.canvas` | `#F8E9D3` | Fundo da aplicação. |
| `color.surface` | `#FFFFFF` | Card principal e superfícies de formulário. |
| `color.surface.warm` | `#FFFDF8` | Cards de agenda e listas. |
| `color.surface.muted` | `#FBF2E4` | Campos e células discretas. |
| `color.ink` | `#352315` | Títulos, texto, ícones e fundo de ação primária. |
| `color.ink.secondary` | `#654631` | Metadados, ajuda e datas. |
| `color.on-primary` | `#FFFFFF` | Texto e ícones sobre marrom-escuro. |
| `color.selected` | `#F1DAC0` | Aba ativa móvel, filtros secundários e superfície destacada. |
| `color.divider` | `#E7CBAD` | Bordas e divisores discretos. |
| `color.accent.terracotta` | `#B97C51` | Ilustração ou brilho difuso. |
| `color.accent.caramel` | `#C7925B` | Detalhe decorativo ou brilho difuso. |
| `color.done` | `#777B4F` | Indicador de conclusão com marca de seleção. |
| `color.overdue.surface` | `#F4D3BE` | Etiqueta Atrasada com texto marrom. |

### Tipografia

Família **Inter**, com fallback de sistema sem serifa. A escala resulta dos tamanhos recorrentes do protótipo, agrupando variações próximas. Os entrelinhamentos são padrões iniciais de implementação.

| Papel | Desktop | Celular | Peso |
|---|---|---|---|
| Título de página | 32/40 px | 28/36 px | 700 |
| Saudação do Dashboard | 38/46 px | 23/30 px | 700 |
| Percentual diário | 38/46 px | 26/34 px | 700 |
| Título de card | 18/24 px | 18/24 px | 700 |
| Corpo, campos e navegação | 14/20 px | 14/20 px | 400 ou 600 em ações |
| Título da tarefa | 13/18 px | 13/18 px | 600 ou 700 |
| Metadados e etiquetas | 11–12/16 px | 11–12/16 px | 400 ou 600 em etiquetas |

### Espaçamento e forma

Usar a escala **4, 8, 12, 16, 20, 24 e 32 px**. Valores de 10 e 14 px observados no protótipo podem existir em componentes compactos, como a faixa semanal. Usar 16 px como margem lateral móvel inicial e 16 px de intervalo nominal entre cards desktop. Dentro de cards, adotar 16 px como recuo padrão e 8–12 px entre elementos próximos. Em listas densas, separar linhas com divisor e espaço vertical.

| Forma | Dimensão |
|---|---|
| Campo, checkbox quadrado ou botão compacto | Raio de 6–10 px conforme o componente. |
| Card | Raio de 14–18 px conforme a hierarquia. |
| Navegação glass móvel | Raio de 25 px. Referência de 366 × 78 px em um frame de 390 px. |
| Sidebar glass desktop | Raio de 24–30 px. Referências de 66 px recolhida e 184 px expandida. |
| Chip, filtro e destaque ativo | Raio de cápsula. |
| Área de toque | Meta de 44 × 44 px para ações no celular, mesmo quando o ícone ou checkbox visível for menor. |

## 2. Layout e navegação

- **Referências de frame.** Desktop de 1160 px e celular de 390 px, conforme o Figma. Interpretar as larguras como pontos de observação. O app deve fluir entre elas. Testar a partir de 320 px.
- **Regra responsiva inicial.** Abaixo de 900 px, usar navegação inferior e empilhar os painéis. A partir de 900 px, usar sidebar e abrir o painel de detalhes ao lado se a grade ou lista mantiver largura suficiente. O ponto de quebra é uma proposta para validar na implementação.
- **Desktop.** Sidebar flutuante. Recolhida mostra ícones de Dashboard, Calendário e Tarefas com nomes acessíveis. Expandida mostra ícone e rótulo. A seta alterna a apresentação, mantém a tela atual e expõe estado expandido ao leitor de tela.
- **Celular.** Barra inferior flutuante com três áreas iguais clicáveis. Mostrar ícone acima do texto e destaque bege na aba atual. Reservar espaço abaixo do conteúdo para a barra e para a área segura do dispositivo. O formulário tem ações próprias de salvar e cancelar.
- **Vidro.** Branco a 70% e desfoque de fundo como referência móvel. Sidebar usa superfície translúcida com iluminação difusa em tons quentes. Adotar fundo creme sólido como fallback quando o desfoque estiver indisponível ou reduzir a legibilidade. Usar os mesmos ícones para uma mesma área nos dois formatos.

## 3. Componentes e estados

| Componente | Regra reutilizável |
|---|---|
| **Card de resumo diário** | Saudação, data, capivara e percentual. No desktop, agrupar saudação e data à esquerda, capivara ao centro e percentual à direita. No celular, permitir quebra de linha na saudação e reduzir a ilustração antes de reduzir o texto. Mostrar percentual e contagem ou a mensagem “Nenhuma tarefa planejada”. |
| **Faixa semanal** | Sete dias com dia da semana e data. Seleção com fundo marrom e texto branco. Usar estado acessível de seleção e manter foco ao mudar o dia. |
| **Agenda** | Linhas cronológicas com controle de conclusão, horário e título. Exibir tarefas de dia inteiro antes dos blocos. |
| **Linha em Tarefas** | Checkbox circular, título, metadado e etiqueta quando aplicável. Separar o clique de abrir detalhes do clique de concluir. Concluída tem marca e título riscado. Atraso tem etiqueta textual. Se o mesmo item aparecer na Agenda, refletir o mesmo estado. |
| **Filtros e lista geral** | Chips Todas, Hoje e Próximas, com filtro ativo em marrom. Grupos Atrasadas, Pendentes e Concluídas conforme o PRD. Mostrar painel da tarefa à direita no desktop e abaixo no celular. |
| **Calendário mensal** | Grade de sete colunas, seleção do dia visível e indicadores distintos de planejamento e prazo. Em tela estreita, resumir o conteúdo das células e mostrar metadados completos na lista do dia. |
| **Formulário** | Título obrigatório, descrição opcional, planejamento com opção de dia inteiro ou intervalo com horário, e prazo separado. Preservar entrada após erro. No mobile, empilhar campos que ficarem estreitos. |
| **Botões e feedback** | Ação primária marrom, secundária clara, rótulos descritivos. Informar sucesso e oferecer Desfazer na conclusão quando o fluxo comportar. Erro aparece perto do campo ou da operação e permite tentar novamente. |

### Vazio, carregamento e acessibilidade

- **Vazio.** Explicar o recorte, por exemplo “Nenhuma tarefa planejada”, “Sem prazos para este dia” ou “Nenhum resultado neste filtro”.
- **Carregamento.** Reservar as dimensões do conteúdo para evitar saltos. Em gravações, indicar progresso e impedir envios duplicados.
- **Erro.** Oferecer nova tentativa quando aplicável. Manter os dados digitados e distinguir falha de rede, conflito de edição e erro de validação.
- **Foco e semântica.** Usar foco visível, controles nativos quando disponíveis, navegação por teclado e nomes acessíveis para ícones. Seleção e conclusão combinam forma, texto e cor. Verificar contraste das combinações reais, incluindo texto pequeno, foco e superfícies translúcidas.
- **Conteúdo.** Usar pt-BR, horas em formato de 24 horas e datas legíveis no contexto. Tratar a capivara como decorativa, com alternativa vazia quando a imagem não transmitir conteúdo funcional.

## 4. Implementação e conferência

Manter tokens em CSS e mapear as variantes dos componentes a esses tokens. Usar o mesmo componente de linha e controle de conclusão nos contextos de Agenda, Tarefas e Calendário quando a interação for equivalente. Conferir os fluxos no mesmo conjunto de dados no desktop e no celular, incluindo texto longo, recorte vazio, falha ao salvar e navegação por teclado.

A escala de espaçamento, os entrelinhamentos, o ponto de quebra e os estados técnicos são normalizações iniciais. Validar no navegador ao implementar. A referência funcional para dados e estados é o PRD, e a referência visual é o Figma.
