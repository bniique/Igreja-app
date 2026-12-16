import type { AuthError } from "@supabase/supabase-js";

/** Traduz erros do Supabase Auth para mensagens claras em PT-BR. */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  user_already_exists: "Já existe uma conta com este e-mail. Use “Já tenho conta. Entrar”.",
  email_exists: "Já existe uma conta com este e-mail. Use “Já tenho conta. Entrar”.",
  weak_password: "Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.",
  email_address_invalid: "Este e-mail não foi aceito. Confira se está digitado corretamente.",
  email_address_not_authorized:
    "O envio de e-mail de confirmação ainda não está liberado para este endereço. Avise a administração (é preciso configurar o envio de e-mails no Supabase).",
  over_email_send_rate_limit:
    "Muitos e-mails de confirmação enviados em pouco tempo. Aguarde alguns minutos e tente de novo.",
  over_request_rate_limit: "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.",
  signup_disabled: "O cadastro de novas contas está desativado no momento.",
  email_provider_disabled: "O login por e-mail está desativado no Supabase.",
  unexpected_failure: "Erro interno ao salvar a conta. Avise a administração.",
};

export function authErrorMessage(error: AuthError, fallback: string) {
  const known = error.code ? MESSAGES[error.code] : undefined;
  if (known) return known;
  return `${fallback} (código: ${error.code ?? error.status ?? "desconhecido"})`;
}
