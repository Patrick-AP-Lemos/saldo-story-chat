import { describe, expect, it } from "vitest";
import { formatUSD } from "@/lib/bank/format";
import { getBalances, getDataPeriod, listTransactions, recentTransactions, runTool, summarizeByCategory } from "@/lib/bank/tools";

describe("regras bancárias", () => {
  it("formata USD sem converter", () => {
    expect(formatUSD(110)).toBe("US$ 110,00");
    expect(formatUSD(5020)).toBe("US$ 5.020,00");
    expect(formatUSD(null)).toBe("Não informado");
  });
  it("dívida não conta como dinheiro disponível", () => {
    const { data } = getBalances({});
    expect(data.available_money_total).toBe(300);
    expect(data.debt_total).toBe(5430);
  });
  it("positivo é saída, negativo é entrada", () => {
    const rows = recentTransactions({}).data.transactions;
    expect(rows).toHaveLength(5);
    expect(rows.find((r) => r.id === "tx05")?.direction).toBe("Entrada");
    expect(rows.find((r) => r.id === "tx04")?.direction).toBe("Saída");
  });
  it("transferências e pendentes ficam fora dos gastos", () => {
    const { data } = summarizeByCategory({ category: "Alimentação" });
    // confirmados: 12 + 500 + 500 + 14,90; o Starbucks pendente fica à parte
    expect(data.spending[0]?.total).toBeCloseTo(1026.9);
    expect(data.pendingCount).toBe(2);
    expect(data.spending.some((s) => s.category.startsWith("Transferência"))).toBe(false);
  });
  it("usa os extremos dos dados como período padrão em todas as consultas de período", () => {
    const period = { start: "2026-10-20", end: "2026-11-29" };
    expect(getDataPeriod()).toEqual(period);
    expect(listTransactions({}).data.period).toEqual(period);
    expect(recentTransactions({}).data.period).toEqual(period);
    expect(summarizeByCategory({}).data.period).toEqual(period);
    expect(listTransactions({}).data.count).toBe(22);
  });
  it("sem período pedido ignora datas escolhidas pelo modelo e repete o mesmo total", () => {
    const full = summarizeByCategory({ category: "Alimentação" });
    const result = runTool("summarize_by_category", JSON.stringify({ category: "Alimentação", start_date: "2026-11-01", end_date: "2026-11-30" }), { useFullPeriod: true });
    expect(result.data).toEqual(full.data);
    expect(full.data.spending[0]?.total).toBeCloseTo(1026.9);
  });
  it("respeita datas explicitamente pedidas", () => {
    const result = runTool("summarize_by_category", JSON.stringify({ category: "Alimentação", start_date: "2026-11-01", end_date: "2026-11-30" }), { useFullPeriod: false });
    expect(result.block?.type).toBe("categories");
    if (result.block?.type !== "categories") throw new Error("Resumo ausente");
    expect(result.block.spending[0]?.total).toBe(1012);
    expect(result.block.period).toEqual({ start: "2026-11-01", end: "2026-11-30" });
  });
  it("sem registros no período não produz gráfico nem tabela", () => {
    const filter = { start_date: "2025-01-01", end_date: "2025-01-31" };
    const summary = summarizeByCategory(filter);
    expect(summary.data.analyzed).toBe(0);
    expect(summary.data.period).toEqual({ start: "2025-01-01", end: "2025-01-31" });
    expect(summary.block).toBeUndefined();
    expect(listTransactions(filter).block).toBeUndefined();
  });
});
