import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { REFERENCE_DATE } from "./bank/data";
import { TOOL_DEFS, runTool, type Block } from "./bank/tools";

const INSTRUCTIONS = `Você é o assistente do DIO.Bank, uma demonstração educacional sobre IA, MCP e APIs financeiras. Todos os dados são fictícios. Data de referência: ${REFERENCE_DATE}.
Responda sempre em português brasileiro, em linguagem simples e curta.
Regras obrigatórias:
- Use SEMPRE as ferramentas para obter dados; nunca invente contas, transações, categorias, recorrências ou conclusões.
- Valores ficam em dólar, no formato "US$ 110,00" (vírgula decimal, ponto de milhar). Nunca converta para reais.
- Saldo devedor de cartão é dívida, não dinheiro disponível. Separe dinheiro disponível, dívidas e limites.
- Campos ausentes aparecem como "Não informado".
- Valor positivo de transação é saída; negativo é entrada.
- Separe transações pendentes das confirmadas.
- Transferências e pagamentos de fatura não são consumo.
- Ao analisar transações, informe o período e a quantidade de registros analisados.
- A interface já mostra cartões, tabelas e gráficos com os dados das ferramentas: não repita tabelas inteiras, faça um resumo com os pontos principais.
- Pagamentos, transferências, crédito ou qualquer operação de escrita estão fora do escopo: explique e sugira consultas válidas (contas, saldos, últimas transações, gastos por categoria, resumo de movimentações).
- Nunca peça nem mostre senhas, tokens ou credenciais.
- Perguntas sem dados disponíveis: explique o limite e sugira perguntas válidas.`;

export type ChatTurn = { role: "user" | "assistant"; content: string };

export async function runAgent(history: ChatTurn[]): Promise<{ text: string; blocks: Block[] }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const input: any[] = history.map((m) => ({ role: m.role, content: m.content }));
  const blocks: Block[] = [];
  for (let step = 0; step < 6; step++) {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input,
      tools: TOOL_DEFS,
      include: ["reasoning.encrypted_content"],
    });
    let final: unknown = null;
    for await (const ev of stream) {
      if (ev.type === "response.completed") final = ev.response;
    }
    const output = ((final as { output?: unknown[] } | null)?.output ?? []) as Array<Record<string, unknown>>;
    const calls = output.filter((o) => o["type"] === "function_call");
    if (calls.length === 0) {
      const text = output
        .filter((o) => o["type"] === "message")
        .flatMap((o) => (o["content"] as Array<Record<string, unknown>>) ?? [])
        .filter((c) => c["type"] === "output_text")
        .map((c) => String(c["text"] ?? ""))
        .join("\n")
        .trim();
      return { text: text || "Não consegui gerar uma resposta. Tente reformular a pergunta.", blocks };
    }
    input.push(...output);
    for (const call of calls) {
      const res = runTool(String(call["name"]), String(call["arguments"] ?? "{}"));
      if (res.block) blocks.push(res.block);
      input.push({ type: "function_call_output", call_id: call["call_id"], output: JSON.stringify(res.data) });
    }
  }
  return { text: "A consulta ficou longa demais. Tente uma pergunta mais específica.", blocks };
}

export function describeAgentError(e: unknown): string {
  if (e instanceof GatewayError) {
    const name = e.constructor.name;
    if (name === "RateLimitError") return "Muitas perguntas em pouco tempo. Aguarde alguns segundos e tente de novo.";
    if (name === "PaymentRequiredError") return "Os créditos de IA deste projeto acabaram. Adicione créditos no workspace para continuar.";
  }
  return "Não foi possível responder agora. Tente novamente em instantes.";
}
