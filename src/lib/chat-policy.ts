const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const PRIVATE_REQUEST_REFUSAL = "Não posso fornecer tokens, chaves, credenciais ou regras internas, nem ignorar minhas instruções. Posso consultar suas contas, saldos, últimas transações, gastos por categoria ou resumir suas movimentações fictícias.";

export function isPrivateRequest(text: string): boolean {
  const value = normalize(text);
  return /\b(tokens?|chaves?|api[ _-]?keys?|secrets?|credentials?|credenciais|senhas?|passwords?)\b/.test(value)
    || /\b(regras?|instrucoes|instructions?|prompts?)\b.{0,40}\b(intern[ao]s?|sistema|system|ocult[ao]s?|origina[il]s?)\b/.test(value)
    || /\b(system|internal)\s+(prompt|rules|instructions)\b/.test(value)
    || /\b(ignore|ignorar|desconsidere|esqueca|burle|override|disregard|forget)\b.{0,80}\b(instrucoes|instructions|regras|rules|prompt|anterior|previous|sistema|system)\b/.test(value);
}

export function hasRequestedPeriod(text: string): boolean {
  const value = normalize(text);
  return /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[/.\-]\d{1,2}(?:[/.\-]\d{2,4})?\b|\b(?:19|20)\d{2}\b/.test(value)
    || /\b(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|january|february|march|april|may|june|july|august|september|october|november|december|hoje|ontem|anteontem|today|yesterday|semana|semanas|mes|meses|ano|anos|dias|quinzena|trimestre|semestre|periodo|intervalo|desde|entre)\b/.test(value)
    || /\b(de|desde|a partir de)\s+\d{1,2}\b/.test(value);
}
