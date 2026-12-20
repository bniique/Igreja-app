import type { AppRole } from "@/types/database";

/**
 * Passo a passo de cada função, mostrado em /app/ajuda.
 * Cada pessoa vê "Para todos" + os guias das suas roles (admin vê todos).
 * **texto** vira negrito. Manter atualizado quando uma tela mudar.
 */
export type Guide = {
  id: string;
  title: string;
  /** [] = todos */
  roles: AppRole[];
  intro: string;
  sections: { title: string; steps: string[] }[];
};

export const GUIDES: Guide[] = [
  {
    id: "todos",
    title: "Para todos",
    roles: [],
    intro: "O que todo membro encontra no app.",
    sections: [
      {
        title: "Mural e Festividades",
        steps: [
          "Na tela inicial, toque em **Mural e Festividades**.",
          "Veja os **Cultos** da semana, os **Avisos** e as **Festividades** com o cartaz.",
          "Toque em **Compartilhar** para mandar o cartaz e o convite pelo WhatsApp.",
        ],
      },
      {
        title: "Programação da Igreja",
        steps: [
          "Toque em **Programação da Igreja**: aparece o calendário do mês.",
          "As bolinhas coloridas mostram o que tem em cada dia (culto, evento, festividade, aviso).",
          "Toque no dia para ver tudo o que vai acontecer.",
        ],
      },
      {
        title: "Bíblia e Harpa",
        steps: [
          "**Bíblia:** escolha o livro, o capítulo e, se quiser, o versículo. Toque em **Ler em português (ARC)**: abre no app gratuito da Bíblia.",
          "**Harpa:** digite o número do hino e toque em **Versão iPhone** ou **Versão Android**. O número já vai copiado: é só colar na busca do app da Harpa.",
        ],
      },
      {
        title: "Fale com a Secretaria",
        steps: [
          "Toque em **Fale com a Secretaria** e depois em **Nova mensagem**.",
          "Escolha o assunto (batismo, carta, apresentação de criança…), escreva e envie com seu nome e telefone.",
          "A resposta aparece ali mesmo, em **Minhas mensagens**, e chega um aviso no celular.",
        ],
      },
      {
        title: "Avisos no celular e convites",
        steps: [
          "Na tela inicial, toque em **Ativar** quando o app perguntar sobre as notificações. No iPhone, instale o app na tela de início antes.",
          "Para chamar alguém, toque em **Convidar alguém para o app**, no fim da tela inicial: vai uma mensagem pronta com o link.",
          "Esqueceu a senha? Na tela de entrar, toque em **Esqueci minha senha**: chega um código no seu e-mail.",
        ],
      },
    ],
  },
  {
    id: "recepcao",
    title: "Recepção",
    roles: ["reception"],
    intro: "Cadastro dos visitantes na porta e dos novos convertidos.",
    sections: [
      {
        title: "Cadastrar um visitante (menos de 15 segundos)",
        steps: [
          "Toque em **Recepção de Visitantes**.",
          "Em **Nome(s) do visitante**, escreva a pessoa ou a família toda (ex.: “Carlos, Ana e Pedro”). Se vieram crianças, toque em **+ Veio com filhos**.",
          "**Congregação:** toque em **Tem congregação** (e escreva qual; o app sugere as já cadastradas) ou em **Sem congregação**.",
          "**Como chegou:** **Convidado por** (escreva quem convidou) ou **Veio sozinho(a)**.",
          "Se for de outra cidade, toque em **É de outra cidade?** e escreva qual.",
          "Toque em **Cadastrar visitante**. Na mesma hora o nome aparece no púlpito e na projeção.",
        ],
      },
      {
        title: "Mandar a lista para quem está no púlpito sem conta",
        steps: [
          "Toque em **Compartilhar com o púlpito**: aparece um QR Code e um link.",
          "Quem está no púlpito aponta a câmera para o QR Code e vê a lista ao vivo, sem precisar entrar no app.",
          "O link só vale naquele dia, e você pode cancelar quando quiser.",
        ],
      },
      {
        title: "Novos convertidos (fim do culto)",
        steps: [
          "Toque em **Novos Convertidos** e em **Cadastrar novo convertido**.",
          "Preencha nome, WhatsApp, bairro, se quer receber visita e o pedido de oração (opcional).",
          "Só a secretaria e o pastor veem a lista, porque são dados pessoais.",
        ],
      },
    ],
  },
  {
    id: "pulpito",
    title: "Púlpito",
    roles: ["leader", "reception", "pastor"],
    intro: "O que ler e quem apresentar durante o culto.",
    sections: [
      {
        title: "Visão de Púlpito",
        steps: [
          "Toque em **Visão de Púlpito**.",
          "Em **Avisos para ler**, estão os avisos que a mídia mandou para o culto. Depois de ler, toque em **Marcar como lido**.",
          "Em **Visitantes de hoje**, os nomes aparecem **ao vivo**, já no jeito de ler (nome, congregação e quem convidou).",
          "Depois de apresentar, toque em **Marcar como apresentado**: os que faltam ficam em cima.",
        ],
      },
    ],
  },
  {
    id: "lider",
    title: "Líder de departamento",
    roles: ["leader"],
    intro: "Louvores, pedidos para a mídia, eventos do departamento e solicitações.",
    sections: [
      {
        title: "Enviar os louvores do culto",
        steps: [
          "Toque em **Envio de Louvores** e escolha o culto.",
          "Toque em **Enviar louvor** e escolha: do **acervo** da igreja, da **Harpa** (pelo número) ou uma **música nova**.",
          "Música nova: cole a letra. Cada parte separada por uma linha em branco vira um slide no telão, e a letra fica guardada para as próximas vezes.",
          "Escolha o acompanhamento: **Orquestra da Igreja** ou **Playback** (com o link do YouTube ou do Drive).",
          "Use **Mandar a lista no WhatsApp** para avisar a orquestra e o som.",
          "Se faltar enviar, o app te lembra na véspera, à tarde.",
        ],
      },
      {
        title: "Pedidos e Agenda da Mídia",
        steps: [
          "Toque em **Pedidos e Agenda da Mídia** e escolha o que precisa:",
          "**Festividade:** arte e divulgação, com tema, versículo e convidados. Peça com **1 mês de antecedência**: com menos, entra como urgência.",
          "**Evento:** arte, fotos ou vídeo de um evento. **Aviso:** recado rápido no mural e/ou no púlpito.",
          "**Agendar horário:** gravação, sessão de fotos ou reunião com a mídia, escolhendo um horário livre.",
          "Acompanhe cada pedido pelas etapas. Quando chegar a **prévia**, toque para **aprovar** ou pedir ajustes.",
        ],
      },
      {
        title: "Eventos do departamento na programação",
        steps: [
          "Em **Programação da Igreja**, toque em **Marcar evento do departamento**.",
          "Escolha quem pode ver: toda a igreja ou só alguns departamentos.",
          "Em **Meus eventos marcados**, você altera ou exclui. Se der choque de data, a mídia fala com você.",
        ],
      },
      {
        title: "Solicitações para a secretaria",
        steps: [
          "Em **Fale com a Secretaria**, abra a aba **Solicitações**.",
          "Peça compra de material, manutenção, uso de sala, documento… A secretaria aprova, recusa (com o motivo) ou conclui, e você recebe o aviso.",
        ],
      },
    ],
  },
  {
    id: "midia",
    title: "Mídia",
    roles: ["media"],
    intro: "Pedidos dos departamentos, mural, agenda e telão.",
    sections: [
      {
        title: "Quadro de pedidos",
        steps: [
          "Toque em **Painel da Mídia**: os pedidos ficam nas etapas **Briefing → Em Produção → Aprovação → Entregue** (urgentes primeiro).",
          "Toque em **Iniciar produção**. Quando a arte estiver pronta, use **Enviar prévia para o líder**.",
          "Depois que o líder aprovar, toque em **Entregar** e coloque o link do material final.",
          "No card, **Publicar no mural** já abre o formulário preenchido.",
        ],
      },
      {
        title: "Mural e púlpito",
        steps: [
          "Em **Avisos p/ postar**, ficam os avisos pedidos pelos líderes e pela secretaria.",
          "Ao publicar, escolha onde aparece: **no mural**, **no púlpito** (lido no culto) ou nos dois.",
          "Festividade nova no mural avisa a igreja toda no celular.",
        ],
      },
      {
        title: "Agenda e programação",
        steps: [
          "Em **Horários livres**, cadastre quando a mídia pode atender (gravação, fotos, reunião). Os líderes agendam sozinhos; veja em **Agendamentos**.",
          "Na **Programação**, fique de olho em **Choques de data** e fale com os líderes.",
          "Em **Cultos fixos**, troque o banner (só um dia ou daqui para frente) ou marque **Não haverá culto**.",
          "Em **Fundos do telão**, envie imagens ou vídeos curtos e escolha o padrão de cada tipo.",
        ],
      },
    ],
  },
  {
    id: "projecao",
    title: "Projeção",
    roles: ["projection"],
    intro: "Telão no computador da projeção.",
    sections: [
      {
        title: "Antes do culto",
        steps: [
          "No computador, entre no app e toque em **Projeção**: abre o **Controle da Projeção**.",
          "Toque em **Abrir telão** e arraste a janela para o projetor ou a TV. Dois cliques deixam em tela cheia.",
          "Com o controle aberto, tudo fica salvo no computador: se a internet cair, continua funcionando.",
        ],
      },
      {
        title: "Durante o culto",
        steps: [
          "Em **Roteiro do culto** aparecem os louvores que os departamentos enviaram, os visitantes da recepção e os avisos.",
          "Toque no louvor e depois no slide. As **setas** ou o **Espaço** passam para o próximo.",
          "Visitantes: toque em **Exibir boas-vindas** e no slide.",
          "Use a busca no **acervo de letras** ou o **texto livre** (ex.: versículo do pregador).",
          "Atalhos: **Tela preta (B)**, **Só fundo (Esc)** e **Logo da igreja**.",
        ],
      },
    ],
  },
  {
    id: "office",
    title: "Secretaria (Administrativo)",
    roles: ["office"],
    intro: "Mensagens, solicitações dos líderes e novos convertidos.",
    sections: [
      {
        title: "Fale com a Secretaria",
        steps: [
          "Em **Mensagens recebidas**, abra a mensagem e use **Responder** (a pessoa vê no app e recebe um aviso) ou **Chamar no WhatsApp**.",
          "Quando resolver, toque em **Encerrar**.",
          "Na aba **Solicitações**, aprove, recuse (dizendo o motivo) ou conclua os pedidos dos líderes.",
        ],
      },
      {
        title: "Novos convertidos",
        steps: [
          "Em **Novos Convertidos**, veja quem aceitou Jesus ou se reconciliou.",
          "Mude a situação: **Novo → Em acompanhamento → Integrado à igreja** (ou Sem contato), com anotações.",
          "Use **Chamar no WhatsApp** para fazer o contato.",
        ],
      },
      {
        title: "Pedidos para a mídia",
        steps: ["Em **Pedidos e Agenda da Mídia**, peça festividade, evento ou aviso, como os líderes."],
      },
    ],
  },
  {
    id: "pastor",
    title: "Pastor",
    roles: ["pastor"],
    intro: "Vê tudo o que acontece no app, sem precisar alterar nada.",
    sections: [
      {
        title: "O que o senhor acompanha",
        steps: [
          "**Visão de Púlpito:** avisos para ler e visitantes ao vivo (pode marcar como apresentado).",
          "**Envio de Louvores:** o que cada departamento vai cantar.",
          "**Painel da Mídia:** os pedidos e em que etapa estão.",
          "**Programação:** todos os eventos, inclusive os reservados, e os choques de data.",
          "**Fale com a Secretaria:** as mensagens e solicitações.",
          "**Novos Convertidos:** a lista e o acompanhamento (também pode cadastrar).",
        ],
      },
    ],
  },
  {
    id: "admin",
    title: "Admin do app",
    roles: ["admin"],
    intro: "Dar os acessos às pessoas.",
    sections: [
      {
        title: "Membros e Acessos",
        steps: [
          "Quando alguém novo cria conta, chega um aviso no seu celular. Toque nele para abrir **Membros e Acessos**.",
          "Escolha a pessoa e marque os **Acessos especiais** (Recepção, Líder, Mídia, Projeção, Pastor, Administrativo).",
          "Marque o **Cargo** e de quais departamentos a pessoa **Faz parte**: é assim que os lembretes de louvor chegam ao líder certo.",
          "Na próxima vez que a pessoa abrir o app, aparece para ela **Novo acesso liberado!**.",
        ],
      },
    ],
  },
];

export function guidesFor(roles: readonly AppRole[]) {
  const isAdmin = roles.includes("admin");
  return GUIDES.filter((g) => g.roles.length === 0 || isAdmin || g.roles.some((r) => roles.includes(r)));
}
