import { describe, expect, it } from "vitest";
import { formatUSD } from "@/lib/bank/format";
import { getBalances, recentTransactions, summarizeByCategory } from "@/lib/bank/tools";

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
});
