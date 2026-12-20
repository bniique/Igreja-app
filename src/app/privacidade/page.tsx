import Link from "next/link";

import { Brasao } from "@/components/app/brand";

export const metadata = { title: "Política de Privacidade" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-sm font-extrabold text-primary uppercase">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

export default function PrivacidadePage() {
  return (
    <div className="bg-marble min-h-dvh">
      <main className="mx-auto max-w-2xl space-y-6 p-5 py-10">
        <div className="flex items-center gap-3">
          <Brasao size={56} />
          <div className="text-primary">
            <p className="font-display text-lg font-extrabold">AD BELÉM 06</p>
            <p className="text-xs tracking-[0.2em] uppercase">Jardim Monte Alegre</p>
          </div>
        </div>
        <div className="space-y-6 rounded-2xl bg-white/90 p-5 shadow-sm">
          <div>
            <h1 className="font-display text-xl font-extrabold text-primary uppercase">Política de Privacidade</h1>
            <p className="mt-1 text-xs text-muted-foreground">Atualizada em 20 de dezembro de 2026.</p>
          </div>

          <Section title="Quem somos">
            <p>
              Este é o aplicativo da Assembleia de Deus Ministério do Belém, setor 06, congregação Jardim Monte Alegre
              (AD Belém Jardim Monte Alegre). Ele serve para os membros acompanharem avisos, festividades e a
              programação da igreja, e para as equipes da igreja organizarem o culto.
            </p>
          </Section>

          <Section title="Quais dados guardamos">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Conta:</strong> nome e e-mail. Se você entrar com o Google, recebemos do Google apenas o seu
                nome e e-mail.
              </li>
              <li>
                <strong>Função na igreja:</strong> cargo, departamentos e os acessos que a administração liberou.
              </li>
              <li>
                <strong>Fale com a Secretaria:</strong> as mensagens que você envia, com o nome e o telefone
                informados.
              </li>
              <li>
                <strong>Visitantes e novos convertidos:</strong> dados cadastrados pela equipe da igreja durante o culto
                (nome, congregação, cidade, telefone, bairro e pedido de oração, quando informados).
              </li>
              <li>
                <strong>Notificações:</strong> se você ativar, o endereço técnico do seu aparelho para receber os
                avisos.
              </li>
            </ul>
          </Section>

          <Section title="Para que usamos">
            <p>
              Somente para o funcionamento do app e para o cuidado da igreja com os membros e visitantes: mostrar o
              conteúdo certo para cada função, responder mensagens, acompanhar novos convertidos e enviar avisos.
            </p>
            <p>
              <strong>Não vendemos, não alugamos e não compartilhamos seus dados</strong> com ninguém para fins
              comerciais ou de propaganda.
            </p>
          </Section>

          <Section title="Quem vê os dados">
            <p>
              Cada pessoa vê só o que a função dela precisa. Dados pessoais de visitantes e novos convertidos ficam
              restritos à equipe responsável, ao administrativo e ao pastor.
            </p>
            <p>
              Os dados ficam guardados com segurança nos serviços que fazem o app funcionar: Supabase (banco de dados)
              e Vercel (hospedagem).
            </p>
          </Section>

          <Section title="Seus direitos">
            <p>
              Conforme a Lei Geral de Proteção de Dados (LGPD), você pode pedir para ver, corrigir ou apagar seus
              dados, ou excluir sua conta. É só pedir pelo <strong>Fale com a Secretaria</strong>, dentro do app, ou
              falar com a secretaria da igreja.
            </p>
          </Section>
        </div>
        <p className="text-center text-sm">
          <Link href="/login" className="font-semibold text-primary underline">
            Voltar para o app
          </Link>
        </p>
      </main>
    </div>
  );
}
