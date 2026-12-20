# App AD Belém Jardim Monte Alegre — Resumo para apresentação

> Arquivo atualizado a cada módulo novo. Serve de base para o vídeo de apresentação ao pastor.
> Endereço do app: **https://igreja-app-seven-pi.vercel.app**

## O que é
Um aplicativo da igreja que funciona no celular (instala pelo navegador, sem loja de apps) e no computador da projeção.
Cada pessoa entra com o próprio e-mail e vê **só o que faz sentido para a função dela**.

## Tipos de acesso
| Acesso | O que a pessoa faz |
|---|---|
| **Membro** (todos) | Vê mural, programação (calendário) e banners dos cultos. Abre a galeria no Behance. Compartilha no WhatsApp. **Fala com a Secretaria** (com nome e telefone). Abre a **Bíblia** (português ARC e espanhol RVR 1960) e a **Harpa Cristã**. |
| **Recepção** | Cadastra visitantes na porta em menos de 15 segundos (vão ao vivo para o púlpito). Gera QR Code para o púlpito. Cadastra novos convertidos no fim do culto. |
| **Líder de departamento** | Marca eventos na programação (públicos ou reservados ao departamento). Em **Pedidos e Agenda da Mídia**, pede festividade, evento ou aviso e agenda horários com a mídia. Faz solicitações administrativas. Envia os louvores do culto. Visão de Púlpito. |
| **Mídia** | Quadro de produção dos pedidos, horários livres e agendamentos. Publica no mural e manda avisos para o púlpito. Cuida da agenda: alerta de choque de datas, altera/exclui eventos, mantém os cultos fixos e troca banners. |
| **Projeção** | Opera o telão no computador: louvores do culto, boas-vindas aos visitantes, avisos, texto livre, logo, tela preta. |
| **Pastor (vê tudo)** | Vê tudo, inclusive eventos reservados, visitantes, avisos do púlpito, o quadro da mídia, mensagens e solicitações. Não altera nada. |
| **Administrativo da igreja** | Secretaria: responde o "Fale com a Secretaria" e as solicitações dos líderes, faz pedidos para a mídia, cadastra e acompanha os novos convertidos. |
| **Admin do app** | Dá os acessos às pessoas (Membros e Acessos). Cada pedido vai direto para quem cuida dele: administrativo, mídia… o admin não precisa autorizar nada. |

## Módulos prontos

### 1. Entrada e acessos
- Cadastro e login com e-mail e senha, ou com **um toque em "Entrar com Google"** (sem criar senha).
- **Esqueci minha senha:** a pessoa recebe um **código de números** no e-mail, digita no app e cria uma senha nova.
- Todo mundo entra como **membro**; o admin do app dá os acessos especiais em **Membros e Acessos**.
- Lá também se marca o **cargo** (Pastor, Presbítero, Diácono…) e de **quais departamentos** a pessoa faz parte (UFADEB, UMADEB, UNADIKIDS, CREIO, Coral Ebenézer).
- Sempre existe pelo menos um administrador (o app não deixa remover o último).

### 2. Recepção de visitantes → Púlpito ao vivo
- Formulário rápido: nomes (pessoa ou família), filhos (opcional), tem congregação? (com sugestões das já cadastradas), convidado por quem?, cidade (se for de fora).
- O cadastro **aparece na hora** na Visão de Púlpito.
- Botão **Compartilhar com o púlpito**: gera **QR Code / link** que vale só naquele dia — quem está no púlpito abre sem precisar de conta. Dá para cancelar o link.

### 3. Visão de Púlpito
- **Avisos para ler**: os avisos que a mídia mandou para o púlpito (com data nos próximos 14 dias, ou recentes), com botão **"Marcar como lido"**.
- Lista **ao vivo** dos visitantes do culto, já no formato de leitura ("Fulano, com os filhos X e Y, da congregação Z, convidado por…").
- Botão **Marcar como apresentado** (os pendentes ficam em cima). Funciona também pelo link do QR Code.

### 4. Mural (Cultos · Avisos · Festividades)
- **Cultos**: banners dos cultos dos próximos 7 dias.
- **Avisos** e **Festividades** com cartaz, data, horário, tema, preletor, cantores e logo do departamento.
- Ao publicar, a mídia escolhe **onde aparece**: no mural, **no púlpito** (lido no culto), ou nos dois.
- **Compartilhar**: envia o cartaz + texto pronto para o WhatsApp, sempre com `#ADBelemJardimMonteAlegre #ADBJardimMonteAlegre`.
- Avisos somem sozinhos depois da data.

### 5. Programação da Igreja (calendário + agenda dos departamentos)
- Calendário do mês com **bolinhas coloridas**: culto (azul), evento (verde), festividade (dourado), aviso (cinza), sem culto (vermelho). Toca no dia e vê tudo.
- **Cultos fixos** já cadastrados: EBD (dom 9h), Culto da Família (dom 18h), Culto de Doutrina (ter 19h30), Círculo de Oração – UFADEB (sáb 8h), Santa Ceia (3º sáb, 19h). O banner certo aparece sozinho em cada data.
- **Líderes** têm o botão **"Marcar evento do departamento"** (sem aprovação), escolhem quem pode ver (toda a igreja ou só alguns departamentos) e veem **"Meus eventos marcados"** para alterar ou excluir.
- **Mídia e pastor** veem **"⚠️ Choques de data"** (mesmo dia e turno) — a mídia resolve com os líderes. Selo de choques na tela inicial.
- A mídia troca o banner **só daquele dia** ou **daquele dia em diante**, marca **"Não haverá culto"** e mantém os cultos fixos (Painel da Mídia → Cultos fixos).

### 6. Galeria Pós-Culto
- Abre direto o **Behance da mídia**: https://www.behance.net/mdiamontealegre

### 7. Pedidos e Agenda da Mídia (líderes e administrativo)
- Um lugar só, com 4 opções (Festividade, Evento, Aviso e **Agendar horário**, esta só para líderes):
  - **Festividade**: nome, departamento, data e horário, local, **tema, versículo base e nomes confirmados** (preletor, cantores, dirigentes), o que precisa (Feed 4:5, Stories 9:16, Telão 16:9, Cobertura Fotográfica, Gravação de Vídeo) e observações.
  - **Evento**: nome, departamento, data e horário, local, **como vai ser** e o que precisa.
  - **Aviso**: recado rápido (título, texto, data opcional, foto opcional), sem antecedência.
- Em todos: **divulgar no mural** e/ou **ler no púlpito**.
- Data e horário já vêm preenchidos (é só ajustar). **Festividade: pedir com 1 mês de antecedência**. Depois que a pessoa escolhe a data, se faltar menos de 30 dias aparece o aviso *"vai entrar como urgência e o prazo de entrega final pode sofrer alteração"* — sem precisar justificar. **Evento e aviso não têm esse prazo.**
- A mídia trabalha num **quadro de produção**: Briefing → Em Produção → Aprovação → Entregue (urgentes primeiro). Envia a **prévia** pelo app; o líder **aprova ou pede ajustes**; na entrega vem o **link do material final**.
- No card do pedido, a mídia toca em **"Publicar no mural"** e o formulário já vem preenchido. Avisos chegam em **"Avisos p/ postar"** (selo na tela inicial).

### 8. Agendar horário com a Mídia (dentro de Pedidos e Agenda da Mídia)
- A mídia cadastra seus **horários livres** e para que servem: **gravação de vídeo/chamada**, **sessão de fotos** ou **reunião de alinhamento**.
- O líder toca em **Agendar horário**, escolhe o tipo → vê só os **horários livres das próximas 4 semanas** → escolhe → informa departamento e objetivo. Horário ocupado some da lista. Os agendamentos ficam em **"Meus agendamentos"**, na mesma tela dos pedidos.

### 9. Envio de Louvores e Acervo de Letras
- O líder escolhe o **culto** e envia os louvores do departamento: do **acervo**, da **Harpa** (pelo número) ou **música nova** (fica guardada no acervo).
- **Acompanhamento obrigatório:** *Orquestra da Igreja* ou *Playback* (com link do YouTube/Drive).
- Observação (ex.: "Tom G"), ordem ajustável e **"Mandar a lista no WhatsApp"** para a orquestra/som.
- **Acervo de letras:** cada parte separada por linha em branco vira um slide no telão.

### 10. Fale com a Secretaria (todos)
- **Mensagens:** qualquer pessoa manda dúvida ou pedido (carta, cadastro, batismo, apresentação de criança, casamento, visita…). **Nome e telefone obrigatórios** (o telefone fica salvo).
- O administrativo responde **pelo app** ou toca em **"Chamar no WhatsApp"**; depois encerra.
- **Solicitações** (aba só para líderes, pastor e administrativo): compra/material, manutenção, uso de sala, financeiro, documento… O administrativo **aprova, recusa (com motivo) ou conclui**, com histórico.
- Selo na tela inicial do administrativo com mensagens e solicitações pendentes.

### 11. Novos Convertidos
- No fim do culto, a recepção, o pastor ou o administrativo cadastra quem **aceitou Jesus** ou se **reconciliou**: nome, WhatsApp, bairro, se quer visita e pedido de oração.
- **Só o administrativo e o pastor veem a lista** (dados pessoais).
- O administrativo acompanha: **Novo → Em acompanhamento → Integrado à igreja** (ou Sem contato), com anotações e **"Chamar no WhatsApp"**.

### 12. Bíblia e Harpa (todos)
- **Bíblia:** escolhe o livro, o capítulo e, se quiser, o versículo, e toca em **"Ler em português (ARC)"** ou **"Leer en español (RVR 1960)"**. Abre no app gratuito da Bíblia (YouVersion); sem o app, abre no navegador. Serve para quem está no culto sem Bíblia.
- **Harpa Cristã:** digita o número do hino (1 a 640), o número é copiado e abre o app da Harpa (é só colar na busca) (iPhone: app gratuito "Harpa Cristã Com Áudios"; Android: busca na Play Store).
- O app da igreja não guarda os textos: a Bíblia ARC e a Harpa têm direitos autorais (SBB e CPAD), por isso usamos os apps deles.

### 13. Projeção no telão (computador)
- Duas telas: o **controle** (operador) e o **telão** (abre numa janela no projetor/TV ou no OBS; duplo clique = tela cheia).
- **Roteiro do culto chega sozinho:** os louvores que os departamentos enviaram (com a letra em slides), os **visitantes** que a recepção cadastrou (botão **"Exibir boas-vindas"**, com nome e igreja) e os avisos marcados para o púlpito.
- Busca no **acervo de letras**, **texto livre** (ex.: versículo do pregador), **logo da igreja**, **Tela preta** e **Só fundo**. Atalhos de teclado: setas/Espaço passam o slide.
- **Fundos do telão:** a mídia cadastra imagens ou vídeos curtos por categoria, ajusta o escurecimento e escolhe o padrão de cada uma.
- **Se a internet cair**, o controle continua com o que já tinha carregado (fica salvo no computador).
- A Harpa aparece só com o número do hino (letras dependem de autorização da CPAD).

### 14. Notificações no celular
- Na tela inicial o app pergunta uma vez: **"Deseja ativar as notificações?"** → **Ativar** ou **Agora não** (no iPhone, depois de instalar o app na Tela de Início). Depois disso não aparece mais nada; para desligar, é pelos ajustes do celular. Chegam mesmo com o app fechado; tocar abre a tela certa.
- **Mídia:** novo pedido (festividade/evento, marcando urgência), novo aviso para postar, novo agendamento, **choque de datas** na agenda, líder aprovou ou pediu ajustes na arte.
- **Líder:** pedido entrou em produção, **arte pronta para aprovar**, pedido entregue; solicitação aprovada/recusada/concluída e respostas.
- **Administrativo:** nova mensagem no Fale com a Secretaria, nova solicitação, novo convertido.
- **Admin do app:** alguém novo criou conta (por e-mail ou pelo Google), para já dar os acessos em Membros e Acessos.
- **Todos:** nova festividade publicada no mural.
- **Membro:** a Secretaria respondeu.
- Quem faz a ação não recebe o próprio aviso. O admin do app configura uma vez (chave guardada só na Vercel).

### 15. Lembretes automáticos
- Todo dia à tarde (por volta das 15h) o app manda sozinho:
  - **Líder:** "Faltam os louvores de amanhã" quando o departamento tem culto ou festividade no dia seguinte e ainda não enviou a lista. No **sábado à tarde**, os líderes da UMADEB, CREIO, UFADEB e UNADIKIDS são lembrados do louvor do **Culto da Família** (e na véspera da **Santa Ceia**).
  - **Todos:** "Amanhã tem festividade da UMADEB!" (um dia antes de cada festividade do mural).
  - **Mídia:** "N pedidos esperando a mídia" quando tem arte parada ou evento chegando sem prévia.
- Cada lembrete chega uma vez só.

### 16. EBD (todos)
- Aba da Escola Bíblica Dominical já aparece para todos, com a tela **"Em breve"** (conteúdo a definir com a igreja).

### 17. Primeiro acesso (todos)
- Na primeira vez que a pessoa entra, aparece um guia de boas-vindas em 3 passos:
  1. **O que o app faz** (mural, programação, Bíblia/Harpa, secretaria) e os acessos extras da pessoa (ex.: Recepção, Mídia).
  2. **Instalar na tela de início**: o passo a passo muda sozinho para iPhone (Safari → Compartilhar → Adicionar à Tela de Início) ou Android (menu ⋮ ou botão "Instalar o app").
  3. **Ativar as notificações**.
- Quando a administração libera um acesso novo (ex.: coloca a pessoa como líder ou recepção), na próxima vez que ela abrir o app aparece **"Novo acesso liberado!"** com só as áreas novas e uma frase do que cada uma faz.
- Aparece uma vez só em cada celular. Para ver de novo: link **"Como usar o app"** no fim da tela inicial.
- **Passo a passo das suas funções** (fim da tela inicial, e no "Novo acesso liberado!"): guia de cada função (recepção, púlpito, líder, mídia, projeção, secretaria, pastor, admin). Cada pessoa vê só o das funções dela.
- **Convidar alguém para o app** (fim da tela inicial): manda pelo WhatsApp uma mensagem pronta com o link e o passo a passo.

## Em construção
- Bíblia e Harpa com letra no telão (dependem de licença dos textos)
- Conteúdo da aba da EBD

## Roteiro sugerido para o vídeo (≈ 5 min)
> Versão nova, focada em "o que o app consegue fazer": `docs/roteiro-video.md`.

1. **Abertura (20s)** — "Um app da nossa igreja, no celular de cada membro." Mostrar o ícone instalado na tela do celular.
2. **Membro (60s)** — Mural → aba Cultos → compartilhar banner no WhatsApp → Programação (calendário) → tocar num dia → Galeria (Behance) → Fale com a Secretaria → abrir João 3:16 na Bíblia e um hino da Harpa.
3. **Recepção + Púlpito (60s)** — cadastrar uma família → no celular do púlpito ela aparece ao vivo, junto dos avisos para ler → "Marcar como apresentado" → QR Code.
4. **Líder (60s)** — marcar um evento reservado na Programação → pedir uma festividade para a mídia (aviso de urgência; o celular da mídia apita) → enviar 2 louvores → mandar a lista no WhatsApp.
5. **Mídia (60s)** — o pedido aparece no quadro → envia prévia → líder aprova → "Publicar no mural" já preenchido, marcando "também no púlpito" → vê um choque de datas.
6. **Administrativo e Pastor (45s)** — responde uma mensagem da secretaria → aprova uma solicitação → cadastra um novo convertido e chama no WhatsApp → acesso Pastor vê tudo.
7. **Projeção (45s)** — no computador: abrir o controle e o telão → passar um louvor enviado pelos Jovens → "Exibir boas-vindas" com a família cadastrada na porta → tela preta.
8. **Fechamento (20s)** — o que vem a seguir (Bíblia e Harpa no telão, aba da EBD).
