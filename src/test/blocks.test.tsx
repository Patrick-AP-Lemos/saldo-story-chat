import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BlockView } from "@/components/chat/Blocks";
import { getBalances } from "@/lib/bank/tools";

afterEach(cleanup);

function balancesBlock() {
  const block = getBalances({}).block;
  if (block?.type !== "balances") throw new Error("Saldos ausentes");
  return block;
}

describe("card Saldos", () => {
  it("mostra o nome de cada cartão antes dos valores", () => {
    const { container } = render(<BlockView block={balancesBlock()} />);
    const text = container.textContent ?? "";
    expect(text).toContain("Plaid Credit Card");
    expect(text).toContain("Plaid Business Credit Card");
  });

  it("omite crédito disponível e limite inexistentes em vez de escrever Não informado", () => {
    const { container } = render(<BlockView block={balancesBlock()} />);
    const text = container.textContent ?? "";
    expect(text).not.toContain("Não informado");
    // acc_credit não tem crédito disponível nem limite; acc_business tem crédito, mas não tem limite
    expect(text.match(/Crédito disponível/g)).toHaveLength(1);
    expect(text).not.toContain("Limite");
  });
});
