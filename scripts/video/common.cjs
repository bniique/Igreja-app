// localStorage de quem já passou pelo guia e já ativou as notificações
const DONE = { 'boas-vindas-v1': '1', 'notificacoes-agora-nao': '1' };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
module.exports = { DONE, esc };
