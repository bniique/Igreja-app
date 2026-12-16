/**
 * Configuração PÚBLICA do Supabase da igreja.
 * A URL e a chave publicável (sb_publishable_...) são feitas para irem ao navegador;
 * a segurança dos dados vem das políticas de RLS do banco, não do sigilo destes valores.
 * Por isso ficam no código, evitando erros de digitação nas variáveis da Vercel.
 * Para apontar para outro projeto (ex.: testes), defina as variáveis de ambiente.
 */
const DEFAULT_URL = "https://vgokpkywernczbfxdjel.supabase.co";
const DEFAULT_KEY = "sb_publishable_R8Vv9sIIXio-F32otNDACw_VDFalznb";

const KEY_PATTERN = /^(sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]+)$/;

function validUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.hostname === "localhost" ? url.origin : null;
  } catch {
    return null;
  }
}

export function getSupabaseEnv() {
  const envUrl = validUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const envKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const keyOk = Boolean(envKey && KEY_PATTERN.test(envKey));

  // Só usa as variáveis de ambiente se AMBAS forem válidas e apontarem para outro projeto.
  if (envUrl && keyOk && envUrl !== DEFAULT_URL) {
    return { url: envUrl, key: envKey! };
  }
  return { url: DEFAULT_URL, key: DEFAULT_KEY };
}
