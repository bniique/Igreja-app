# CLAUDE.md — Sistema Integrado de Gestão e Projeção da Igreja

@AGENTS.md

## 1. Visão Geral do Projeto
Aplicação web **PWA (Progressive Web App)** mobile-first para gestão operacional da igreja, comunicação com membros, fluxo de mídia e **projeção de culto em tempo real (estilo Holyrics Web)**.

- **Interface Mobile (`/app/*`):** Usada por membros, recepção, líderes de departamento, administração e equipe de mídia. Instalável via navegador (iOS/Android) sem depender de lojas de aplicativos.
- **Interface Desktop / Telão (`/projecao/*`):** Usada pela equipe de projeção em computador conectado via HDMI/SDI ao telão/transmissão, com funcionamento **offline-first** durante os cultos.
- **Escopo Negativo (NÃO implementar):** Não criar módulo de controle, inventário ou reserva de equipamentos audiovisuais.

---

## 2. Stack Tecnológica & Padrões de Código
- **Framework:** Next.js (App Router) + TypeScript (`strict: true`)
- **Estilização & UI:** Tailwind CSS + `shadcn/ui` (componentes acessíveis e responsivos)
- **Validação:** Zod em todos os formulários e Server Actions / Route Handlers
- **Backend, Auth & Banco:** Supabase (PostgreSQL, Auth, Storage e Realtime)
- **Offline & Sync de Projeção:** IndexedDB (via `idb` ou Dexie.js) para cache local de Bíblia, Harpa, letras e backgrounds + `BroadcastChannel API` & `Supabase Realtime` para sincronismo instantâneo entre operador e tela HDMI
- **Deploy:** Vercel

### Convenções de Desenvolvimento
- Sempre usar Server Components por padrão; usar `"use client"` apenas em componentes interativos, formulários e telas de projeção em tempo real.
- Toda tabela no Supabase deve possuir políticas explícitas de **Row Level Security (RLS)** baseadas no perfil do usuário.
- Mensagens de interface, validações e rótulos devem estar em **Português (PT-BR)**, exceto nos textos bíblicos e hinários em espanhol.

---

## 3. Perfis de Acesso (RBAC)
Cada usuário possui uma role principal (ou array de roles) na tabela `profiles`:

1. `member`: Visualiza mural de avisos, calendário de festividades e galeria pós-culto.
2. `reception`: Acesso direto à aba rápida de cadastro de visitantes na porta da igreja.
3. `leader`: Envia briefings de mídia, agenda horários com a mídia, envia repertório de louvores/hinos dos departamentos, solicita datas no calendário e abre pedidos administrativos.
4. `media`: Gerencia o Kanban de briefings, define janelas de agenda da mídia, gerencia o acervo interno de letras, edita/traduz hinos da Harpa, gerencia planos de fundo da projeção e publica álbuns pós-culto.
5. `projection`: Opera o painel `/projecao/controle` e a saída `/projecao/tela`.
6. `admin`: Acesso total ao sistema, aprovação de solicitações administrativas e gestão do calendário unificado.

---

## 4. Módulos e Regras de Negócio

### 4.1. Mural de Avisos, Festividades & Galeria Pós-Culto (Membros)
- Feed cronológico separando **Avisos Semanais** e **Festividades / Cultos Especiais** (cartaz oficial, data, horário, tema, preletor e cantores convidados).
- Botão **"Compartilhar no WhatsApp"** em cada aviso/festividade que formata automaticamente o texto com título, data, horário e inclui ao final as hashtags oficiais da igreja:
  `#ADBelemJardimMonteAlegre #ADBJardimMonteAlegre`
- **Galeria Pós-Culto:** Lista de cultos/festividades passados com links externos (Google Drive, álbuns de fotos e reels) publicados pela mídia.

### 4.2. Central de Briefing da Mídia & Kanban (Líderes → Mídia)
- **Formulário Travado (Zod):** Líderes só conseguem enviar pedido de arte, foto ou vídeo preenchendo obrigatoriamente:
  - Departamento / Evento
  - Data e horário do evento
  - Tema oficial e versículo base
  - Nomes confirmados (preletor, cantores, dirigentes)
  - Formatos solicitados (`Feed 4:5`, `Stories 9:16`, `Telão 16:9`, `Cobertura Fotográfica`, `Gravação de Vídeo`)
- **Trava de Antecedência (5 dias):** Solicitações para eventos com menos de 5 dias de antecedência são bloqueadas por padrão, exigindo marcar a opção *"Pedido de Urgência"* com justificativa (que entra marcada com badge de alerta sujeita à aprovação da equipe de mídia).
- **Kanban de Produção:** Colunas `Briefing` → `Em Produção` → `Aprovação` → `Entregue`. A equipe de mídia anexa a prévia no card para aprovação do líder antes da entrega final.

### 4.3. Agendamento com a Mídia (Estilo Calendly Interno)
- A equipe de mídia configura seus dias e faixas de horário disponíveis (`media_availability`).
- Líderes e departamentos agendam horários escolhendo:
  - **Tipo:** `Gravação de vídeo/chamada`, `Sessão de fotos` ou `Reunião de alinhamento`
  - **Data e horário livre** (bloqueio automático de horários já reservados)
  - **Departamento e objetivo breve**

### 4.4. Aba da Recepção → Púlpito e Projeção
Formulário otimizado para preenchimento em **menos de 15 segundos** no celular:
- **Nomes:** Campo único de texto livre (permite cadastrar uma pessoa ou uma família inteira no mesmo registro, ex.: *"Carlos, Ana e Pedro"*).
- **Vínculo religioso (seleção rápida em 2 botões):**
  - `Tem congregação`: Exibe campo de texto com autocomplete das congregações/igrejas já cadastradas no banco.
  - `Sem congregação`: Marca diretamente sem abrir campo extra.
- **Como chegou (seleção rápida em 2 botões):**
  - `Convidado por`: Exibe campo de texto para o nome do irmão/irmã que convidou.
  - `Veio sozinho(a)`: Marca diretamente sem abrir campo extra.
- **Cidade (opcional):** Campo discreto no final do formulário, preenchido apenas quando o visitante for de outra cidade.
- **Integração em Tempo Real:**
  - **Visão de Púlpito:** Lista ao vivo dos visitantes do culto atual com botão `"Marcar como apresentado"`.
  - **Projeção:** Card disponível no painel do operador com botão `"Exibir Boas-vindas"` para jogar nome(s) e congregação no telão.

### 4.5. Envio de Louvores e Hinos dos Departamentos
Antes de cada culto, os departamentos enviam a lista de cânticos/hinos que vão apresentar (`service_setlist`):
- **Tipo de Acompanhamento (obrigatório):**
  - `Orquestra da Igreja`: Marca o louvor para visualização da regência/orquestra.
  - `Playback`: Torna obrigatório o preenchimento do campo **Link do Playback** (YouTube ou Google Drive) para acesso rápido da mesa de som/mídia.
- **Acervo Interno de Letras (`songs`):**
  - Ao enviar um louvor, o líder busca primeiro no banco interno (`songs`).
  - Se o louvor já existir, a letra formatada em slides é vinculada automaticamente ao roteiro do culto.
  - Se for música nova, o líder ou a mídia cadastra a letra uma única vez e ela passa a integrar o acervo permanente da igreja, eliminando buscas na internet durante o culto.

### 4.6. Agenda Unificada & Solicitações Administrativas
- Calendário central da igreja com alerta automático de conflito quando dois departamentos tentam agendar eventos na mesma data/turno.
- Fluxo de solicitações internas entre líderes e administração (`pending`, `approved`, `rejected`, `completed`) com histórico de observações.

---

## 5. Arquitetura do Módulo de Projeção (Estilo Holyrics Web)

### 5.1. Dual-Screen & Sincronização
- `/projecao/controle`: Painel do operador dividido em 3 colunas:
  1. **Roteiro do Culto (Auto-alimentado):** Louvores enviados pelos departamentos, hinos da Harpa selecionados, fila de visitantes da recepção e avisos do dia.
  2. **Busca Rápida & Slides:** Buscador instantâneo de Bíblia, Harpa Cristã e Acervo de Letras, exibindo os blocos/estrofes clicáveis.
  3. **Preview Ao Vivo + Controles de Tela:** Miniatura do que está no telão, seletor de idioma (`PT-BR`, `ES`, `Bilíngue`), seletor de plano de fundo e botões de emergência (`Limpar Texto / Só Fundo`, `Tela Preta`).
- `/projecao/tela`: Rota limpa (sem menus, scrollbars ou cursor) para ser aberta em janela estendida no telão/OBS. Recebe atualizações via `BroadcastChannel` (latência zero na mesma máquina) com fallback via `Supabase Realtime`.

### 5.2. Bíblia Sagrada (ARC + Espanhol)
- **Tradução Oficial em Português:** Exclusivamente **Almeida Revista e Corrigida (ARC)**.
- **Tradução Pareada em Espanhol:** **Reina-Valera 1960 (RVR1960)** (mesma base textual e numeração exata de capítulos e versículos da ARC).
- **Modos de Exibição:**
  - `Só Português (ARC)`
  - `Só Espanhol (RVR1960)`
  - `Bilíngue` (texto em português em destaque na parte superior e texto em espanhol logo abaixo no mesmo slide).

### 5.3. Harpa Cristã Bilíngue (640 Hinos)
- Tabela `harpa_hymns` indexada pelo número oficial (`1` a `640`), contendo `title_pt`, `title_es`, `verses_pt` (JSONB array de estrofes/coro) e `verses_es` (JSONB array pareado).
- Suporta os mesmos 3 modos de exibição (`Só Português`, `Só Espanhol`, `Bilíngue`).
- Caso um hino específico ainda não possua tradução cadastrada em `verses_es`, o painel de controle exibe um aviso discreto ao operador e mantém a exibição normal em português sem quebrar o slide.
- Inclui interface na área de Mídia (`Editar / Traduzir Hino`) para cadastrar ou revisar a letra em espanhol de qualquer hino.

### 5.4. Planos de Fundo & Offline-First
- **Planos de Fundo (`projection_backgrounds`):** Upload de imagens (16:9) ou loops leves organizados por categoria (`louvores`, `harpa`, `biblia`, `avisos`, `visitantes`), com ajuste de opacidade de camada escura (*overlay*) para garantir contraste e legibilidade das fontes.
- **Cache Local (IndexedDB):** Ao abrir `/projecao/controle`, o app sincroniza e salva localmente a Bíblia ARC + RVR1960, os 640 hinos da Harpa, o acervo de letras (`songs`) e os backgrounds ativos, garantindo operação 100% funcional mesmo se a internet da igreja cair.

---

## 6. Estrutura Principal do Banco de Dados (Supabase)
- `profiles`: `id`, `full_name`, `roles[]`, `department`, `created_at`
- `announcements`: `id`, `title`, `description`, `event_date`, `event_time`, `preacher`, `singers`, `poster_url`, `is_festivity`, `gallery_url`, `created_by`
- `media_requests`: `id`, `department`, `event_name`, `event_date`, `theme`, `verse`, `confirmed_names`, `formats[]`, `is_urgent`, `urgency_reason`, `status` (`briefing` | `in_progress` | `approval` | `delivered`), `preview_url`, `requester_id`
- `media_availability` & `media_bookings`: janelas disponíveis da mídia e agendamentos (`video`, `photo`, `meeting`)
- `visitors`: `id`, `service_date`, `names`, `has_congregation`, `congregation_name`, `is_invited`, `invited_by`, `city`, `presented`, `created_at`
- `songs`: `id`, `title`, `artist`, `lyrics_slides` (JSONB), `created_at`
- `service_setlist`: `id`, `service_date`, `department`, `song_id` (nullable), `harpa_number` (nullable), `custom_title`, `accompaniment_type` (`orchestra` | `playback`), `playback_url`, `order_index`
- `bible_verses`: `id`, `book_abbrev`, `book_name_pt`, `book_name_es`, `chapter`, `verse`, `text_arc_pt`, `text_rvr_es`
- `harpa_hymns`: `number` (PK 1..640), `title_pt`, `title_es`, `verses_pt` (JSONB), `verses_es` (JSONB)
- `projection_backgrounds`: `id`, `title`, `category`, `image_url`, `overlay_opacity`, `is_default`
- `admin_requests`: `id`, `requester_id`, `department`, `category`, `title`, `details`, `requested_date`, `status`, `admin_notes`

---

## 7. Fluxo de Execução Recomendado para o Claude Code
1. **Fase 1 (Base & Banco):** Configurar Next.js + Tailwind + shadcn/ui + PWA (`manifest.json`) e gerar as migrations SQL no Supabase com todas as tabelas e políticas RLS.
2. **Fase 2 (Seeds Bíblia ARC & Harpa):** Criar scripts em `scripts/` para popular `bible_verses` (ARC + RVR1960) e `harpa_hymns` (640 hinos).
3. **Fase 3 (Fluxos Mobile):** Implementar Recepção rápida, Envio de Louvores (Orquestra/Playback + Acervo), Agendamento Mídia, Briefings com trava de 5 dias, Mural com compartilhamento WhatsApp e Solicitações Admin.
4. **Fase 4 (Projeção Holyrics Web):** Implementar IndexedDB sync, `/projecao/controle`, `/projecao/tela`, gestor de planos de fundo e alternância PT-BR / ES / Bilíngue.

---

## 8. Notas de Implementação (estado atual)
- **Fase 1 concluída** (+ aba admin `/app/admin/usuarios` para dar acessos; RPC `admin_list_users()`; trava "sempre 1 admin"). Fase 3 em andamento: **Recepção** (`/app/recepcao`) e **Visão de Púlpito** (`/app/pulpito`) prontas — lista ao vivo em `src/components/visitors/visitors-live.tsx` (Supabase Realtime, filtro por `service_date`; data do culto via `churchToday()` em `src/lib/dates.ts`). **Link/QR do púlpito:** tabela `pulpit_links` (token de 64 hex, vale só para o dia, cancelável); página pública `/visitantes/[token]` sem login lê/marca via RPCs `pulpit_link_visitors` e `pulpit_link_set_presented` (polling 5 s). **Cargo** (`profiles.church_title`, lista em `CHURCH_TITLES`) é só identificação, editável apenas por admin.
- **Next.js 16** (`cacheComponents: true`): leia `node_modules/next/dist/docs/` antes de usar APIs. `middleware` agora é `src/proxy.ts`. Componentes que leem `cookies()`, `params` ou `searchParams` devem ficar dentro de `<Suspense>`.
- **Auth:** `src/proxy.ts` renova a sessão e exige login (exceto `/login`, `/auth`, `/offline`). Checagem de role nas páginas com `requireProfile([...])` (`src/lib/auth/session.ts`). Mapa de módulos/roles em `src/lib/auth/roles.ts`.
- **RBAC no banco:** `public.has_role(r)` / `public.has_any_role(r[])` — admin tem todas as roles. Usuários não podem alterar as próprias `roles`/`department` (trigger).
- **Regras garantidas no banco (além do Zod):** trava de 5 dias (`media_requests`), sem sobreposição de horários (`media_bookings`, constraint `exclude`), link de playback obrigatório e restrito a YouTube/Drive, congregação/convidante obrigatórios conforme escolha, autocomplete de congregações (`congregations`, alimentada por trigger), histórico de status em `admin_request_notes`, conflitos de agenda na view `calendar_conflicts`.
- **Adições ao schema da seção 6:** `announcements.theme`; `media_requests.event_time/notes/urgency_accepted/final_url/leader_*`; `visitors.presented_at`; `bible_verses.book_order`; `projection_backgrounds.media_type/is_active`; tabelas `congregations`, `calendar_events`, `admin_request_notes`. Funções `review_media_preview()` e `media_busy_slots()`.
- **Revisão completa local (feita em 17/12):** `dockerd` + `npx supabase start` numa pasta temporária com cópia de `supabase/migrations` (excluindo studio/edge/logflare etc.), usuários de teste criados pela API admin local, build com `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321` + chave publicável local e Playwright passando por todas as rotas de cada perfil (390px e 320px). Nunca apontar para o Supabase da igreja.
- **Testes do banco:** `npm run test:db` aplica as migrations num Postgres em memória (PGlite) e roda `supabase/tests/rls.test.mjs`. Adicione um caso a cada nova política.
- **shadcn/ui:** `components.json` configurado; componentes base em `src/components/ui`. Novos componentes: `npx shadcn@latest add <nome>`.
- **Identidade visual:** azul principal `#004AAD` (artes da igreja), dourado `#E0A52E` e vermelho `#A0171E` (brasão). Brasão em `public/brand/brasao.png` (componente `Brasao`), fundo de mármore via classe `bg-marble`. Fontes: `font-display` = Archivo larga (`wdth` 125) nos títulos, em caixa alta — substituta gratuita da **Cy Grotesk** usada nas artes (paga; trocar por `next/font/local` se a igreja comprar a licença Webfont); texto corrido em Montserrat.

### Mural e Galeria (Fase 3)
- Migration `20261216000008_mural.sql` (bundle `supabase/fase3c_mural.sql`): `announcements.reels_url`, checks https e "festividade exige data", policy de leitura do bucket `posters` para a mídia (necessária para apagar/trocar cartaz).
- `/app/mural`: abas Avisos | Festividades. Mostra eventos com data ≥ hoje e avisos sem data por 14 dias. Mídia publica/edita/exclui (`/app/mural/novo`, `/app/mural/[id]/editar`).
- Cartaz: reduzido no celular (máx. 1600px JPEG) e enviado direto ao bucket público `posters` pelo client; o servidor só aceita URLs desse bucket. Excluir/trocar apaga o arquivo antigo.
- Compartilhar: `src/lib/share.ts` monta o texto (sempre termina com as hashtags). "Enviar com cartaz" usa Web Share com arquivo; sem suporte, cai para wa.me.
- `/app/galeria`: eventos passados com link de fotos (`gallery_url`) e/ou vídeo (`reels_url`); a mídia vê todos para completar os links.

### Cultos fixos e banners
- Migration `20261216000009_cultos_fixos.sql` (bundle `supabase/fase3d_cultos_fixos.sql`): `service_schedules` (dia da semana, `week_of_month` p/ "3º sábado", horário, banner padrão em `/banners/*.jpg`; admin edita) e `service_banner_changes` (mídia: `only_that_day` = só esse dia / cancelado; senão = daqui pra frente). `announcements.department`.
- Datas calculadas em `src/lib/services.ts` (`listOccurrences`), carregadas por `src/lib/services-data.ts`. Telas: aba "Cultos" no mural (7 dias) e `/app/cultos` = "Programação da Igreja": calendário mensal (até 12 meses) com bolinhas por dia (culto, festividade, aviso, sem culto); toque no dia mostra os cards (`calendar-view.tsx`).
- Logos dos departamentos em `public/departamentos/` + `src/lib/departments.ts`. Outros departamentos usam o brasão.
- Upload/compartilhamento de imagem compartilhados: `src/lib/upload-image.ts`, `src/lib/share-file.ts`, `src/lib/posters.ts` (apaga do Storage só se nada mais usa).

### Agenda (pedidos de data) e acesso Pastor
- Migration `20261216000010_agenda_pastor.sql` (bundle `supabase/fase3e_agenda_pastor.sql`): role `pastor` (vê tudo, não altera; a igreja não tem pastora: não usar essa nomenclatura; comparado como texto na migration por causa do enum novo), `profiles.departments text[]` (só admin altera), funções `can_see_everything()` e `my_departments()`.
- `calendar_events`: `visibility` ('all' | 'departments') + `visible_to text[]`, `start_time`. **Sem aprovação** (migration `..._011_agenda_sem_aprovacao.sql`, bundle `fase3f`): líder marca direto (`status` sempre `approved`); altera/exclui só o que criou (`requester_id`); admin altera/exclui tudo. Leitura: admin/pastor tudo; dono os seus; demais os públicos ou do seu departamento. (`admin_note`/`reviewed_*` ficaram sem uso.)
- Choques (mesmo dia+turno com outro evento ou culto fixo) não aparecem para o líder: só para admin/pastor em `/app/agenda` (seção "Choques de data") e no selo do card "Agenda dos Departamentos" na home (`conflictsFor` em `src/lib/agenda.ts`). A administração resolve falando com os líderes.
- Telas: `/app/agenda` (líder: meus eventos; admin/pastor: choques + todos), `/app/agenda/nova`, `/app/agenda/[id]/editar` (admin ou quem criou). Eventos aparecem no calendário `/app/cultos` (bolinha verde).
- Lista ao vivo de visitantes (`visitors-live.tsx`) chama `supabase.realtime.setAuth()` antes de entrar no canal: sem isso o Realtime entra como anônimo, recusa o filtro por `service_date` e a lista não atualiza sozinha (achado ao gravar o vídeo).
- Pastor também usa a Visão de Púlpito (pode marcar visitante como apresentado).

### Briefing da mídia
- Migration `20261216000012_briefing.sql` (bundle `supabase/fase3g_briefing.sql`): pastor lê `media_requests` e prévias; `final_url` https; `preview_url` = caminho dentro de `media-previews/<id>/`.
- `/app/briefing` (líder): formulário Zod (`schema.ts`). **Antecedência de 30 dias** (decisão do usuário, substitui os 5 dias da seção 4.2; migration `..._013_briefing_30_dias.sql`, bundle `fase3h`): com menos, o trigger marca `is_urgent` sozinho; a mídia **não recusa** urgência (`urgency_accepted` sem uso); motivo opcional. `LEAD_DAYS` em `src/lib/briefing.ts`; lista com etapas; aprova/pede ajustes via RPC `review_media_preview`; cancela enquanto "briefing".
- `/app/midia` (mídia; pastor só lê): Kanban em abas (`kanban.tsx`), card compartilhado `src/components/briefing/request-card.tsx`; prévia enviada direto ao bucket privado e exibida com link assinado (`src/lib/briefing-data.ts`). Ações em `src/app/app/midia/actions.ts`.
- `DepartmentPicker` reutilizável em `src/components/app/department-picker.tsx`.

### Login: Esqueci minha senha e Google (19/12)
- `/recuperar-senha` (público no proxy): passo 1 `resetPasswordForEmail`; passo 2 a pessoa digita o **código** (`verifyOtp` type `recovery`) + senha nova (`updateUser`) e entra. Código em vez de link porque o link abriria no Safari, fora do app instalado. Template do e-mail: `supabase/templates/recuperar-senha.html` (`{{ .Token }}`).
- **O Supabase grátis só envia e-mail para a equipe do projeto**: precisa de SMTP próprio (Gmail da igreja com senha de app). Passo a passo em `docs/configurar-login.md`. Projeto da igreja está com confirmação de e-mail desligada (`mailer_autoconfirm`), por isso o cadastro funciona sem SMTP.
- Google: `src/components/auth/google-button.tsx` (só aparece se `/auth/v1/settings` disser `external.google`; nada a configurar no app) → `signInWithOAuth` PKCE → `/auth/callback` (`exchangeCodeForSession`; erro → `/login?erro=google`). Perfil criado pelo trigger com `full_name` do Google. Testado localmente só até o redirecionamento (o Auth local não alcança o Google); **falta testar de verdade depois que o usuário configurar**, inclusive no iPhone com o app instalado.
- Tudo configurado em 20/12 (ver Pendências). Página pública `/privacidade` (LGPD; pedir exclusão pelo Fale com a Secretaria) — manter atualizada se o app passar a guardar dados novos.

### Agendar com a Mídia
- Migration `20261216000014_agendar_midia.sql` (bundle `supabase/fase3i_agendar_midia.sql`): trigger `enforce_media_booking_window` (horário dentro de janela ativa de `media_availability`, mesmo tipo, fuso SP; líder não muda horário, só cancela); pastor lê.
- Slots calculados em `src/lib/media-booking.ts` (`availableSlots`, offset fixo -03:00). Líder: **dentro de `/app/briefing`** (opção "Agendar horário" + "Meus agendamentos"; `booking-flow.tsx`/`booking-actions.ts` ficam lá). Decisão do usuário (19/12): juntar "Pedidos para a Mídia" e "Agendar com a Mídia" num módulo só, **"Pedidos e Agenda da Mídia"**; o administrativo não vê a opção de agendar. `/app/agendar-midia` só redireciona para `/app/briefing?novo=agendar` (links antigos). Mídia: `/app/midia/horarios` (janelas) e `/app/midia/agendamentos` (lista; pastor só lê).

### Solicitações Administrativas
- Migration `20261216000015_solicitacoes.sql` (bundle `supabase/fase3j_solicitacoes.sql`): pastor lê `admin_requests`/notas; dono exclui enquanto `pending`; limites de tamanho.
- `/app/solicitacoes` (líder: os seus; admin: todos e muda status; pastor só lê). Categorias em `src/lib/admin-requests.ts`; card em `src/components/solicitacoes/admin-request-card.tsx` (histórico via `admin_request_notes`; recusa exige motivo). Selo "N pendentes" na home do admin.

### Envio de Louvores e Acervo
- Migration `20261216000016_louvores.sql` (bundle `supabase/fase3k_louvores.sql`): `service_setlist.service_schedule_id` (qual culto do dia) e `notes`; líder só envia para hoje em diante; autor (líder) corrige a própria letra em `songs`; limites de tamanho.
- `/app/louvores` (líder/mídia enviam; pastor/projeção leem): escolha do culto pelos próximos 35 dias (`loadOccurrences`) ou outra data; itens agrupados por departamento; ordem por `order_index` (troca com o vizinho); compartilhar lista no WhatsApp (`buildSetlistText`). Fonte do louvor: acervo, Harpa (se o hino ainda não estiver em `harpa_hymns`, grava `custom_title` "Harpa nº X") ou música nova (cria em `songs`).
- `/app/louvores/acervo` (+ `nova`, `[id]`): letra em texto, blocos separados por linha em branco viram slides `{text}` (`parseLyrics`/`lyricsToText` em `src/lib/setlist.ts`, que também aceita o formato antigo de strings).

### Cultos fixos (admin)
- `/app/admin/cultos` (módulo "Cultos Fixos (programação)", só admin): cria/altera/pausa (`active`)/exclui `service_schedules`, com upload do banner padrão para `posters/cultos/`. Sem migration nova (RLS "admin gerencia" já existia). `removePosterIfUnused` também confere `service_schedules`.

### Acesso "Administrativo da igreja" (role `office`) e divisão de papéis
- Decisão do usuário: o admin do app só dá acessos; não é gargalo. **Mídia** cuida de agenda, choques, cultos fixos e mural. **Administrativo** cuida do relacionamento com a igreja.
- Migration `..._017_administrativo.sql` (bundle `fase3l`): `office` no enum (comparado como texto), `public.is_office()` (admin ou office); office responde `admin_requests` (categoria "Dúvida" incluída).
- Migration `..._018_administrativo_relacional.sql` (bundle `fase3m_relacional.sql`): agenda (`calendar_events` ler tudo/alterar/excluir) e `service_schedules` voltam para `has_role('media')`; tabela `mural_requests` (office pede; mídia publica/dispensa; imagem em `posters/avisos/`); tabela `new_converts` (office/recepção/pastor cadastram; só office e pastor leem; office acompanha `status` + `followup_notes`).
- Telas: `/app/avisos` (office), `/app/midia/avisos` (mídia; "Publicar no mural" abre `/app/mural/novo?pedido=<id>` pré-preenchido e `saveAnnouncement(..., fromRequestId)` marca publicado), `/app/midia/cultos` (cultos fixos, movido de `/app/admin/cultos`), `/app/convertidos` (recepção só vê o formulário). Selos na home: mídia "avisos p/ postar" e choques; office "N novos" convertidos e solicitações pendentes.

### Fale com a Secretaria
- Migration `20261216000019_fale_secretaria.sql` (bundle `supabase/fase3n_secretaria.sql`): `profiles.phone` (o próprio usuário edita; **não** está no select de `session.ts` para não quebrar antes do SQL rodar) e tabela `secretary_messages` (todos enviam com nome+telefone obrigatórios; dono, office e pastor leem; office responde/encerra; dono apaga enquanto aberta).
- `/app/secretaria` (módulo para todos): membro vê formulário + suas mensagens com resposta; office/pastor veem caixa de entrada por situação. Selo "N mensagens" para o office.

### Recap de 17/12 (reorganização pedida pelo usuário)
- Migration `20261216000020_pedidos_midia_pulpito.sql` (bundle `supabase/fase3o_pedidos_pulpito.sql`): `media_requests.kind` ('festividade' | 'evento'; evento sem tema/versículo/nomes mas com `notes`), `location`, `publish_on_mural`, `read_on_pulpit`; líder **e office** pedem. `mural_requests` aceita líder, `read_on_pulpit`, `show_on_mural`, `department`. `announcements.show_on_mural`/`show_on_pulpit` (mural filtra no app com `!== false` para não quebrar antes do SQL). RPCs `pulpit_announcements(date)` e `pulpit_link_announcements(token)`.
- **Agenda dentro da Programação**: `/app/cultos` mostra "Marcar evento", "Meus eventos marcados" (líder) e "Choques de data" (mídia/pastor) via `cultos/agenda-section.tsx`; `/app/agenda` redireciona (nova/editar continuam).
- **Galeria** = Behance (`BEHANCE_URL` em `src/lib/share.ts`; tile externo na home; `/app/galeria` redireciona).
- **Pedidos para a Mídia** (`/app/briefing`, líder+office): escolha Festividade/Evento/Aviso (`leader-briefing.tsx`, `briefing-form.tsx`, `aviso-form.tsx`); sem campo de motivo de urgência; data/hora pré-preenchidas (hoje/agora, `churchNowTime`). `/app/avisos` redireciona. Mídia publica a partir do pedido em `/app/mural/novo?briefing=<id>` ou `?pedido=<id>`.
- **Púlpito**: seção "Avisos para ler" (`components/visitors/pulpit-announcements.tsx`, "lido" salvo no aparelho) no app e no link do QR.
- **Fale com a Secretaria** com abas Mensagens | Solicitações (aba só leader/pastor/office; `SolicitacoesContent` exportado de `solicitacoes/page.tsx`, que redireciona). Formulário aparece para todos (antes o admin só via a caixa de entrada — por isso "não dava para digitar").

### Urgência só para festividade
- Migration `20261216000021_urgencia_so_festividade.sql` (bundle `supabase/fase3p_urgencia_festividade.sql`): trigger `enforce_media_request_lead_time` só marca `is_urgent` quando `kind = 'festividade'` e faltam < 30 dias; eventos já enviados deixam de ser urgentes. No formulário o aviso de urgência só aparece depois que a pessoa mexe na data (ela já vem com hoje). "Setor 06" continua nos textos do WhatsApp e no nome do app (decisão do usuário); só o topo mostra "AD BELÉM 06".

### Bíblia e Harpa (todos)
- Sem texto hospedado (ARC © SBB, RVR1960 © SBU, Harpa © CPAD). `/app/biblia`: livro → capítulo → versículo opcional → link `bible.com/bible/<id>/<USFM>.<cap>[.<vers>].<sigla>` (ARC=212, RVR1960=149, conferidos; contagem de versículos por capítulo — só números — em `src/lib/bible.ts`), que abre o app YouVersion. `/app/harpa`: número 1–640 + link do app gratuito "Harpa Cristã Com Áudios" (iOS id924734245, escolhido pelo usuário; os apps da CPAD cobram para ver os hinos) / busca na Play Store (Android) em `src/lib/harpa.ts`. Não importar letras da Harpa de sites da internet: só com autorização por escrito da CPAD. A projeção (seção 5) continua precisando dos textos licenciados.

### Projeção — Fase 4 (1ª versão)
- Sem migration nova: usa RLS já existentes (projeção lê `service_setlist`, `songs`, `visitors`, `projection_backgrounds`; RPC `pulpit_announcements`) e as policies de `realtime.messages` para o tópico `projection:%`.
- Sync em `src/lib/projection/sync.ts`: `BroadcastChannel("projecao")` + canal privado do Realtime `projection:live`; o telão pede o estado ao abrir ("hello") e guarda o último no `localStorage`. Estado = `LiveState` (`types.ts`): `mode` content/background/black, `slide`, `background`, `rev`.
- `src/components/projecao/stage.tsx`: renderiza o telão (tamanho da letra por unidades `cq*`, fundo imagem/vídeo + escurecimento). Usado em `/projecao/tela` (`tela-client.tsx`) e na prévia do controle.
- `/projecao/controle` (`controle-client.tsx`): roteiro (louvores, visitantes a cada 15 s, avisos), busca no acervo, texto livre, slides clicáveis, Tela preta/Só fundo/Logo, fundos (padrão da categoria entra sozinho ao mudar o tipo). Atalhos: setas/Espaço/PageDown, B, Esc. Montagem dos slides em `src/lib/projection/slides.ts`.
- Offline: `src/lib/projection/cache.ts` (Dexie, banco `projecao`): dia (`dia:<data>`), `acervo`, `fundos` e os arquivos dos fundos (blob).
- `/app/midia/fundos` (mídia): upload ao bucket `backgrounds` (imagem reduzida a 1920px; vídeo MP4/WebM até 30 MB), categoria, escurecimento, padrão (um por categoria), ativar/desativar, excluir (apaga o arquivo).
- Falta: Bíblia/Harpa com texto (licença), seletor PT/ES/Bilíngue (só faz sentido com esses textos).

### Notificações no celular (Web Push)
- Migration `20261216000022_notificacoes.sql` (bundle `supabase/fase3q_notificacoes.sql`): `push_subscriptions` (dono lê/apaga; grava só via RPC `push_subscribe`), `push_config` (sem policies: chave pública + hash do token de envio), RPCs `push_public_key`, `push_setup` (admin; trocar a chave apaga as inscrições), `push_token_ok`, `push_targets(token, roles, users, exclude)` (roles exatas, sem expandir admin), `push_forget`, `calendar_clash_count(event)` (só o número de choques, para o líder não ver eventos reservados).
- **Chave privada VAPID só na Vercel** (`VAPID_PRIVATE_KEY`), gerada no navegador do admin em `/app/admin/notificacoes` (link em Membros e Acessos). Token de envio = sha256("push:" + chave privada); o banco guarda sha256(token). Sem a variável, `notify()` não faz nada.
- `src/lib/push/server.ts` → `notify({ roles?, users?, exclude? }, { title, body, url })` roda em `after()` (não atrasa a resposta); 404/410 apaga o aparelho. Ações do cliente em `src/lib/push/actions.ts`; botão `src/components/pwa/push-toggle.tsx` na home; `public/sw.js` (v3) trata `push` e `notificationclick`.
- Disparos: briefing (novo → mídia; revisão do líder → mídia; mudança de etapa → quem pediu), aviso pedido → mídia, agendamento → mídia, choque de agenda → mídia, Secretaria (nova → office, sem o texto na tela bloqueada; resposta → quem mandou), solicitações (nova/comentário → office; status/comentário → quem pediu), convertido → office, festividade nova publicada no mural (com `show_on_mural`) → todos; **conta nova** (cadastro por e-mail em `login/actions.ts` ou Google novo em `auth/callback`, criado há < 2 min) → só role `admin` (`src/lib/push/new-member.ts`, pedido do usuário em 20/12). Home: só pergunta "Deseja ativar as notificações?" (Ativar / Agora não, guardado no aparelho em `notificacoes-agora-nao`); depois de ativar, bloquear ou dispensar não mostra mais nada (desligar = ajustes do celular). "Enviar teste para mim" fica só em `/app/admin/notificacoes` (admin).

### Lembretes automáticos
- Migration `20261216000023_lembretes.sql` (bundle `supabase/fase3s_lembretes.sql`, junto com a 024): RPC `push_daily_reminders(token)` (anon + token de envio; devolve chave pública + lembretes com os aparelhos) e `push_reminder_log` (sem policies; cada lembrete sai uma vez só). `push_forget` liberado para anon (com token).
- Tarefa agendada da Vercel (`vercel.json` → `/api/cron/lembretes`, todo dia 18:00 UTC = 15h em SP, pedido do usuário para o aviso de sábado à tarde; no plano Hobby pode variar dentro da hora). Rota pública no proxy (`/api/cron`); se existir `CRON_SECRET` na Vercel, é exigido. Textos em `src/lib/push/reminders.ts`.
- Lembretes: (1) **líder**: amanhã tem culto fixo com departamento (`service_schedules.department`) ou festividade do departamento (`announcements.department`) e ainda não há `service_setlist` desse departamento para amanhã → líderes com o departamento em `profiles.departments`/`department`; (2) **todos**: festividade amanhã (`show_on_mural`); (3) **mídia**: resumo de pedidos parados (`briefing` há mais de 2 dias, ou evento em até 7 dias ainda em briefing/produção).
- Migration `20261216000024_lembrete_louvores_todos.sql`: `service_schedules.setlist_departments text[]` (slugs) = departamentos que devem mandar louvores para aquele culto; o lembrete vai para os líderes de cada um que ainda não enviou. Vazio = desligado (padrão). Cultos sem departamento e com a lista vazia não geram lembrete.

### Primeiro acesso (guia de boas-vindas)
- `src/components/pwa/welcome-guide.tsx`: tela cheia na home, 3 passos (o que o app faz + acessos extras; instalar conforme iPhone/Android/computador, com `beforeinstallprompt`; notificações). Guardado no aparelho em `boas-vindas-v1`; `OpenGuideButton` ("Como usar o app", no fim da home) reabre pelo evento `abrir-guia`. Lógica de notificação compartilhada com o card da home em `src/components/pwa/use-push.ts` (`usePush`).
- **Novo acesso liberado:** quem entra como membro e depois recebe role do admin vê, ao abrir a home, uma tela só com as áreas novas (com frase de cada uma em `HINTS`). Os acessos já mostrados ficam no aparelho em `acessos-vistos-v1` (lista de `href`); sem essa chave (aparelho antigo) só grava, sem avisar. Aparelho novo vê o guia completo, já com os acessos.
- Ativar notificações no guia avisa o card da home (evento `notificacoes-mudou` em `use-push.ts`), que some na hora.
- **Passo a passo por função (20/12):** `/app/ajuda` (todos), conteúdo em `src/lib/guides.ts` (`GUIDES`, `**negrito**`; "Para todos" + guias das roles da pessoa, admin vê todos; abre o da função principal). Link na home e botão "Ver o passo a passo" no Novo acesso liberado. **Atualizar `guides.ts` sempre que uma tela/rótulo mudar.**
- Lições de layout no celular (iPhone SE, 320px): filhos de flex precisam de `min-w-0`; área rolável dentro de tela fixa precisa de `min-h-0`; conteúdo largo demais faz o celular "aumentar" a página inteira.

### Pendências combinadas com o usuário
- **Compartilhar o app (20/12):** botão "Convidar alguém para o app" na home (`src/components/pwa/invite-button.tsx`, texto em `buildInviteText` de `src/lib/share.ts`; usa `window.location.origin`, então já serve para o domínio próprio). **Domínio próprio pedido pelo usuário:** falta ele escolher o nome e registrar no Registro.br; depois: Vercel → Domains, DNS no Registro.br, Supabase (Site URL + Redirect URLs com o domínio novo, manter o vercel.app), Google Cloud (origem JS, domínio autorizado, home e privacidade no Branding).
- **Login para os mais velhos:** código do "Esqueci minha senha" e do "Entrar com Google" pronto (19/12). SMTP (Gmail da mídia, remetente "AD Belém Jardim Monte Alegre") e template **configurados e testados em 20/12** (código chegou na caixa de entrada; o projeto usa código de 8 dígitos, o app aceita 6 a 10). Google **configurado, publicado (In production) e testado pelo usuário em 20/12**: funcionou. Google exigiu home page + política de privacidade (`/privacidade`, pública) + domínios autorizados no Branding para publicar.
- **Lançamento só em 2027**, depois que o pastor aprovar o app (vídeo de apresentação antes). Até lá não há uso real: notificações/lembretes ainda não foram testados com os líderes. Perguntar depois do lançamento se os avisos chegaram.
- **Ensaios dos departamentos (UFADEB, CREIO, UMADEB…) no fim de semana:** o usuário quer lembretes de ensaio e talvez uma aba própria. **Não criar nada ainda.** Falta ele confirmar dias e horários e o que acontece nos ensaios (o que precisa existir no app). Citar sempre que ele perguntar o que está pendente.
- **Lembrete de louvores de domingo/Santa Ceia:** confirmado pelo usuário (UMADEB, CREIO, UFADEB e UNADIKIDS louvam no Culto da Família e na Santa Ceia). **ATIVADO** (usuário rodou `supabase/fase3t_ativar_louvores_domingo.sql` em 17/12; Culto da Família e Santa Ceia com os 4 departamentos). Conferir com ele se os líderes têm o departamento em Membros e Acessos.
- Aba da EBD: `/app/ebd` (todos) só com tela "Em breve"; conteúdo a definir com o usuário.
- **Integração com o Holyrics** (a igreja já usa): proposta = controle do app comanda o Holyrics pela API dele na internet (`https://api.holyrics.com.br/send/{action}`, headers `api_key` + `token`; a igreja usa a **ARC** no Holyrics; ações `SearchLyrics`/`ShowLyrics` para a Harpa da biblioteca deles, `ShowVerse` com `references` e `version`, `ShowQuickPresentation` para boas-vindas/avisos/louvores; não exigem Holyrics Plan). Chaves seriam salvas numa tela do app, nunca no chat. **Aguardando o usuário falar com sonoplastia/projeção**: formato do título da Harpa no Holyrics e se tudo vai pelo Holyrics.
- Integração com o Muse (agente da Meta): **parada por decisão do usuário** (não usar por enquanto).
- Aguardando o usuário: Harpa (autorização da CPAD), conteúdo da EBD, cultos de Doutrina/EBD (se alguém manda louvores).
- **Dados de exemplo do vídeo:** `supabase/exemplo_video.sql` (4 festividades com cartazes reais em `public/exemplos/`, ids fixos `e0000000-…-00000000000N`, datas nos próximos sábados). **APAGADOS** do Supabase da igreja em 18/12 (usuário rodou `supabase/exemplo_video_apagar.sql`). Se rodar `exemplo_video.sql` de novo, lembrar de apagar antes do lançamento. `public/exemplos/` continua no repositório (usado pelos scripts do vídeo).
- **Vídeo de apresentação: versão 1 GERADA em 17/12** (scripts em `scripts/video/`, ver README; ajustes pedidos pelo usuário entram regravando só a cena). Antes, decisão do usuário: gerado aqui pelo Claude. Plano: Supabase local + dados de exemplo (incluindo os 4 cartazes de `public/exemplos/`), Playwright com `recordVideo` em 390×844 percorrendo as cenas de `docs/roteiro-video.md`, legendas com as falas do roteiro e montagem final com `ffmpeg` (disponível no ambiente). Sem voz (usuário pode narrar depois). Tudo do app deve ficar documentado no roteiro para isso.
- **Vídeo de 1 minuto (20/12):** o usuário achou o longo "empresarial" e comprido; pediu ~1 min, completo, tom "olha que legal". Gerado com telas reais animadas (`scripts/video/minuto/`, ver README), sem música (ele coloca). Versão 2 (20/12): o usuário achou a v1 animada demais ("tem que ser pra apresentar pro pastor"); v2 no meio-termo (sem emoji, sem confete, sem quique/inclinação, frases sóbrias) **APROVADA** pelo usuário. Ele vai mostrar ao pastor e falar com sonoplastia/projeção (Holyrics) até o fim do ano.
- **Manter `docs/apresentacao.md` atualizado** a cada módulo novo (resumo por acesso + roteiro do vídeo para o pastor).
