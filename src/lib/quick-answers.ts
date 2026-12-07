import { formatDateBR, formatUSD } from "./bank/format";
import { getBalances, listAccounts, recentTransactions, summarizeByCategory, type Block } from "./bank/tools";

const period = (p: { start: string; end: string }) => `${formatDateBR(p.start)} a ${formatDateBR(p.end)}`;
const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;

/** Deterministic answers for the 5 greeting suggestions: local data only, no AI call. */
export function quickAnswer(text: string): { text: string; blocks: Block[] } | null {
  switch (text.trim()) {
    case "Mostrar minhas contas": {
      const r = listAccounts();
      const accs = r.data.accounts;
      return { text: `Você tem ${accs.length} contas fictícias, todas em dólar (USD): ${accs.filter((a) => !a.isDebt).length} contas de depósito e ${accs.filter((a) => a.isDebt).length} cartões de crédito.`, blocks: [r.block] };
    }
    case "Consultar saldos": {
      const r = getBalances({});
      return { text: `Dinheiro disponível nas contas: **${formatUSD(r.data.available_money_total)}**. Dívidas nos cartões: **${formatUSD(r.data.debt_total)}** — saldo devedor não é dinheiro disponível.`, blocks: [r.block] };
    }
    case "Ver últimas transações": {
      const r = recentTransactions({});
      const pend = r.data.transactions.filter((t) => t.status === "Pendente").length;
      return { text: `Estas são as ${r.data.count} transações mais recentes do período ${period(r.data.period)}. ${n(pend, "delas está pendente", "delas estão pendentes")}; as demais estão confirmadas.`, blocks: r.block ? [r.block] : [] };
    }
    case "Quanto gastei com alimentação?": {
      const r = summarizeByCategory({ category: "Alimentação" });
      const food = r.data.spending[0];
      const p = period(r.data.period);
      if (!food) return { text: `Não há gastos confirmados de Alimentação no período ${p} (${n(r.data.analyzed, "registro analisado", "registros analisados")}).`, blocks: [] };
      return { text: `No período ${p}, com ${n(r.data.analyzed, "registro analisado", "registros analisados")}, os gastos confirmados com Alimentação somam **${formatUSD(food.total)}** em ${n(food.count, "transação", "transações")}. Pendentes ficam à parte: ${n(r.data.pendingCount, "transação", "transações")}, ${formatUSD(r.data.pendingTotal)}.`, blocks: r.block ? [r.block] : [] };
    }
    case "Resumir minhas movimentações": {
      const r = summarizeByCategory({});
      const total = r.data.spending.reduce((s, c) => s + c.total, 0);
      return { text: `No período ${period(r.data.period)}, com ${n(r.data.analyzed, "registro analisado", "registros analisados")}: gasto confirmado total de **${formatUSD(total)}**, entradas de ${formatUSD(r.data.income)}. Transferências e pagamentos de fatura ficam fora do consumo (${n(r.data.transfers.count, "movimentação", "movimentações")}: ${formatUSD(r.data.transfers.total_out)} de saída e ${formatUSD(r.data.transfers.total_in)} de entrada). Pendentes à parte: ${n(r.data.pendingCount, "transação", "transações")}, ${formatUSD(r.data.pendingTotal)}.`, blocks: r.block ? [r.block] : [] };
    }
    default:
      return null;
  }
}
