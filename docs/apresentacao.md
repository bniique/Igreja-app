# App AD Belém Jardim Monte Alegre — Resumo para apresentação

> Arquivo atualizado a cada módulo novo. Serve de base para o vídeo de apresentação ao pastor.
> Endereço do app: **https://igreja-app-seven-pi.vercel.app**

## O que é
Um aplicativo da igreja que funciona no celular (instala pelo navegador, sem loja de apps) e no computador da projeção.
Cada pessoa entra com o próprio e-mail e vê **só o que faz sentido para a função dela**.

## Tipos de acesso
| Acesso | O que a pessoa faz |
|---|---|
| **Membro** (todos) | Vê mural, cultos e banners, calendário, galeria pós-culto. Compartilha no WhatsApp. **Fala com a Secretaria** (com nome e telefone). |
| **Recepção** | Cadastra visitantes na porta em menos de 15 segundos. Gera QR Code para o púlpito. Cadastra novos convertidos no fim do culto. |
| **Líder de departamento** | Marca eventos na agenda (públicos ou reservados ao departamento). Pede artes/fotos/vídeos à mídia (briefing) e agenda horários com a mídia. Faz pedidos à administração (solicitações). Envia os louvores do culto. Visão de Púlpito. |
| **Mídia** | Quadro de produção dos pedidos (briefing), horários livres e agendamentos. Cuida da agenda: recebe o alerta de choque de datas, altera/exclui eventos e mantém os cultos fixos. Posta os avisos pedidos pelo administrativo. Publica avisos e festividades com cartaz, troca banners dos cultos, adiciona fotos/vídeos na galeria. |
| **Projeção** | Opera o telão (em construção). |
| **Pastor (vê tudo)** | Vê tudo, inclusive eventos reservados, visitantes, o quadro da mídia e as solicitações. Não altera nada. |
| **Administrativo da igreja** | Secretaria: cuida do relacionamento com a igreja. Responde as mensagens do "Fale com a Secretaria" (qualquer membro) e as solicitações dos líderes, manda avisos para a mídia postar no mural, cadastra e acompanha os novos convertidos. |
| **Admin do app** | Dá os acessos às pessoas (Membros e Acessos). Cada pedido vai direto para quem cuida dele: administrativo, mídia… o admin não precisa autorizar nada. |

## Módulos prontos

### 1. Entrada e acessos
- Cadastro e login com e-mail e senha.
- Todo mundo entra como **membro**; o admin do app dá os acessos especiais em **Membros e Acessos**.
- Lá também se marca o **cargo** (Pastor, Presbítero, Diácono…) e de **quais departamentos** a pessoa faz parte (UFADEB, UMADEB, UNADIKIDS, CREIO, Coral Ebenézer).
- Sempre existe pelo menos um administrador (o app não deixa remover o último).

### 2. Recepção de visitantes
- Formulário rápido: nomes (pessoa ou família), filhos (opcional), tem congregação? (com sugestões das já cadastradas), convidado por quem?, cidade (se for de fora).
- Botão **Compartilhar com o púlpito**: gera **QR Code / link** que vale só naquele dia — quem está no púlpito abre sem precisar de conta. Dá para cancelar o link.

### 3. Visão de Púlpito
- Lista **ao vivo** dos visitantes do culto, já no formato de leitura ("Fulano, com os filhos X e Y, da congregação Z, convidado por…").
- Botão **Marcar como apresentado** (os pendentes ficam em cima).

### 4. Mural (Cultos · Avisos · Festividades)
- **Cultos**: banners dos cultos dos próximos 7 dias.
- **Avisos** e **Festividades** com cartaz, data, horário, tema, preletor, cantores e logo do departamento.
- **Compartilhar**: envia o cartaz + texto pronto para o WhatsApp, sempre com `#ADBelemJardimMonteAlegre #ADBJardimMonteAlegre`.
- A mídia publica pelo celular; a foto do cartaz é reduzida automaticamente para economizar internet.
- Avisos somem sozinhos depois da data.

### 5. Cultos fixos e banners
- Programação cadastrada: **EBD** (domingo 9h), **Culto da Família** (domingo 18h), **Culto de Doutrina** (terça 19h30), **Círculo de Oração – UFADEB** (sábado 8h), **Santa Ceia** (3º sábado do mês, 19h).
- O banner certo aparece sozinho em cada data, o ano todo.
- A mídia pode **trocar o banner só daquele dia** (ex.: culto especial) ou **daquele dia em diante**, e marcar **"Não haverá culto"**.

### 6. Programação da Igreja (calendário)
- Calendário do mês com **bolinhas coloridas**: culto (azul), evento (verde), festividade (dourado), aviso (cinza), sem culto (vermelho).
- Toca no dia e vê tudo que tem, com botão de compartilhar.

### 7. Agenda dos Departamentos
- O líder **marca o evento direto** (sem esperar aprovação), escolhendo **quem pode ver**: toda a igreja ou só alguns departamentos (eventos reservados).
- O líder altera ou exclui **só os eventos que ele criou**.
- A mídia recebe um alerta **⚠️ choque de datas** quando dois eventos (ou um evento e um culto fixo) caem no mesmo dia e turno — e resolve conversando com os líderes. O líder não vê o alerta.

### 8. Galeria Pós-Culto
- Eventos que já passaram, com botões **Ver fotos** (Drive/Google Fotos) e **Ver vídeo** (Instagram/YouTube) e compartilhamento.

### 9. Briefing para a Mídia
- O líder pede arte, foto ou vídeo num **formulário completo e obrigatório**: departamento, evento, data e horário, tema, versículo base, nomes confirmados e formatos (Feed 4:5, Stories 9:16, Telão 16:9, Cobertura Fotográfica, Gravação de Vídeo).
- **Pedir com 1 mês de antecedência**: com menos de 30 dias o pedido entra **automaticamente como URGENTE** (a mídia não recusa; vê o selo e prioriza).
- A mídia trabalha num **quadro de produção**: Briefing → Em Produção → Aprovação → Entregue (urgentes aparecem primeiro, com bolinha laranja).
- A mídia envia a **prévia** (imagem, vídeo ou PDF) pelo app; o líder vê, **aprova ou pede ajustes** por escrito.
- Na entrega, o líder recebe o **link do material final** (Drive).
- O líder acompanha cada pedido por uma barrinha de etapas.

### 10. Agendar com a Mídia
- A mídia cadastra seus **horários livres** (ex.: sábado das 14h às 18h, de 1 em 1 hora) e para que servem: **gravação de vídeo/chamada**, **sessão de fotos** ou **reunião de alinhamento**.
- O líder escolhe o tipo → vê só os **horários livres das próximas 4 semanas** → escolhe → informa departamento e objetivo. Pronto.
- **Horário ocupado some da lista** e dois líderes nunca conseguem marcar o mesmo horário (o banco bloqueia).
- O líder pode cancelar; a mídia vê todos os agendamentos com nome de quem marcou.

### 11. Solicitações Administrativas
- O líder pede à administração o que precisa: **dúvida, compra/material, manutenção, uso de sala, financeiro, documento** ou outro — com departamento, título, detalhes e "para quando".
- O administrativo da igreja **aprova, recusa (com motivo), conclui** ou só comenta. Tudo fica num **histórico** com data e nome.
- O líder acompanha o andamento, conversa pelo próprio pedido e pode cancelar enquanto está pendente. O pastor vê tudo.
- Na tela inicial, o administrativo vê o selo **"N pendentes"**.

### 12. Envio de Louvores e Acervo de Letras
- O líder escolhe o **culto** (ex.: "Culto da Família · dom 20/12") e envia os louvores do departamento, um por um.
- Cada louvor vem **do acervo** (busca pelo nome/cantor), da **Harpa Cristã** (pelo número) ou é uma **música nova** — que fica guardada no acervo para sempre.
- **Acompanhamento obrigatório:** *Orquestra da Igreja* ou *Playback* (com link do YouTube/Drive obrigatório — botão "Abrir playback" para o som).
- Observação livre (ex.: "Tom G · depois da oração"), ordem ajustável e botão **"Mandar a lista no WhatsApp"** para a orquestra/som.
- **Acervo de letras:** cada parte separada por linha em branco vira um slide no telão. Busca até por trecho da letra. A mídia corrige/exclui; quem cadastrou também corrige.
- Mídia, pastor e projeção veem tudo.

### 13. Cultos Fixos (mídia)
- A mídia (Painel da Mídia → Cultos fixos) cadastra, altera, **pausa** ou exclui os cultos que se repetem: dia da semana, "toda semana" ou "3º sábado do mês", horário, departamento responsável e **banner padrão**.
- Tudo o que muda aqui aparece na hora no calendário, no mural e no envio de louvores. A mídia continua trocando banners de um dia ou "daqui pra frente".

### 14. Avisos para o Mural (administrativo → mídia)
- O administrativo escreve o aviso (título, texto, data/horário e uma foto opcional) e manda para a mídia.
- No Painel da Mídia aparece **"Avisos p/ postar"** (e um selo na tela inicial). A mídia toca em **"Publicar no mural"**: o formulário já vem preenchido; é só revisar, trocar a arte se quiser e publicar.
- Se não for publicar (ex.: repetido), a mídia explica o motivo e o administrativo vê.

### 15. Novos Convertidos
- No fim do culto, a recepção, o pastor ou o administrativo cadastra quem **aceitou Jesus** ou se **reconciliou**: nome, WhatsApp, bairro, se quer visita e pedido de oração.
- **Só o administrativo e o pastor veem a lista** (dados pessoais). A recepção só cadastra.
- O administrativo acompanha cada pessoa: **Novo → Em acompanhamento → Integrado à igreja** (ou Sem contato), com anotações e botão **"Chamar no WhatsApp"** com mensagem pronta. Selo "N novos" na tela inicial.

### 16. Fale com a Secretaria (todos)
- Qualquer pessoa do app manda uma mensagem para a secretaria: **nome e telefone obrigatórios** (o telefone fica salvo para a próxima vez).
- Assuntos prontos: dúvida, carta/declaração, cadastro de membro, batismo, apresentação de criança, casamento, visita/aconselhamento, outro.
- O administrativo responde **pelo app** (a pessoa vê a resposta) ou toca em **"Chamar no WhatsApp"**; depois encerra. Selo "N mensagens" na tela inicial do administrativo. O pastor acompanha.

## Em construção
- Projeção no telão (Bíblia ARC + espanhol, Harpa bilíngue, boas-vindas aos visitantes)
- Aba da EBD
- Notificações no celular

## Roteiro sugerido para o vídeo (≈ 5 min)
1. **Abertura (20s)** — "Um app da nossa igreja, no celular de cada membro." Mostrar o ícone instalado na tela do celular.
2. **Membro (60s)** — Mural → aba Cultos → compartilhar banner no WhatsApp → calendário → tocar num dia → Galeria.
3. **Recepção + Púlpito (60s)** — cadastrar uma família → mostrar QR Code → no outro celular, a lista aparecendo ao vivo → "Marcar como apresentado".
4. **Mídia (45s)** — publicar uma festividade com cartaz → trocar o banner da Santa Ceia "só esse dia".
5. **Líder (60s)** — marcar um evento reservado do departamento → mostrar que outro membro não vê → enviar 2 louvores (um da Harpa com orquestra, um com playback) → mandar a lista no WhatsApp.
6. **Briefing (45s)** — líder pede uma arte → no celular da mídia o pedido aparece no quadro → mídia envia prévia → líder aprova.
7. **Administrativo, Mídia e Pastor (60s)** — Membros e Acessos (dar o acesso Administrativo) → administrativo pede um aviso → mídia publica com 1 toque → cadastrar um novo convertido e chamar no WhatsApp → um membro manda mensagem no "Fale com a Secretaria" e recebe a resposta → mídia vê o alerta de choque de datas → acesso Pastor vê tudo.
8. **Fechamento (20s)** — o que vem a seguir (projeção no telão com Bíblia e Harpa, aba da EBD, notificações).
