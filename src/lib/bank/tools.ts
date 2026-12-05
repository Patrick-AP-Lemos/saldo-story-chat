import { ACCOUNTS, CATEGORY_LABELS, REFERENCE_DATE, TRANSACTIONS, type Category, type Transaction } from "./data";
import { NOT_INFORMED } from "./format";

const NON_SPENDING: ReadonlySet<Category> = new Set(["TRANSFER_IN", "TRANSFER_OUT", "LOAN_PAYMENTS", "INCOME"]);

export type TxRow = {
  id: string;
  date: string;
  description: string;
  account: string;
  category: string;
  amount: number;
  direction: "Saída" | "Entrada";
  status: "Pendente" | "Confirmada";
};

export type Block =
  | { type: "accounts"; accounts: AccountRow[] }
  | { type: "balances"; available: number; debt: number; accounts: AccountRow[] }
  | { type: "transactions"; title: string; period: Period; count: number; rows: TxRow[] }
  | { type: "categories"; period: Period; analyzed: number; spending: { category: string; total: number; count: number }[]; transfers: { total_out: number; total_in: number; count: number }; income: number; pendingCount: number; pendingTotal: number };

export type Period = { start: string; end: string };

export function getDataPeriod(): Period {
  const dates = TRANSACTIONS.map((tx) => tx.date).sort();
  return { start: dates[0] ?? REFERENCE_DATE, end: dates.at(-1) ?? REFERENCE_DATE };
}

export type AccountRow = {
  id: string;
  name: string;
  kind: string;
  currency: string;
  current: number;
  available: number | null;
  limit: number | null;
  isDebt: boolean;
};

const accountName = (id: string) => ACCOUNTS.find((a) => a.account_id === id)?.name ?? NOT_INFORMED;

function accountRows(accountId?: string): AccountRow[] {
  return ACCOUNTS.filter((a) => !accountId || a.account_id === accountId).map((a) => ({
    id: a.account_id,
    name: a.name,
    kind: a.type === "credit" ? "Cartão de crédito" : a.subtype === "savings" ? "Poupança" : "Conta corrente",
    currency: a.currency,
    current: a.current,
    available: a.available,
    limit: a.limit,
    isDebt: a.type === "credit",
  }));
}

function toRow(tx: Transaction): TxRow {
  return {
    id: tx.transaction_id,
    date: tx.date,
    description: tx.merchant_name ?? tx.name,
    account: accountName(tx.account_id),
    category: tx.category ? CATEGORY_LABELS[tx.category] : NOT_INFORMED,
    amount: Math.abs(tx.amount),
    direction: tx.amount > 0 ? "Saída" : "Entrada",
    status: tx.pending ? "Pendente" : "Confirmada",
  };
}

type Filter = { start_date?: string | null; end_date?: string | null; account_id?: string | null };

function filterTx(f: Filter): { list: Transaction[]; period: Period } {
  const defaultPeriod = getDataPeriod();
  const period = { start: f.start_date ?? defaultPeriod.start, end: f.end_date ?? defaultPeriod.end };
  const list = TRANSACTIONS.filter(
    (tx) =>
      tx.date >= period.start &&
      tx.date <= period.end &&
      (!f.account_id || tx.account_id === f.account_id),
  ).sort((a, b) => b.date.localeCompare(a.date));
  return {
    list,
    period,
  };
}

export function listAccounts() {
  const accounts = accountRows();
  return { data: { reference_date: REFERENCE_DATE, accounts }, block: { type: "accounts", accounts } as Block };
}

export function getBalances(f: { account_id?: string | null }) {
  const accounts = accountRows(f.account_id ?? undefined);
  // Debt (credit card balance) is never counted as available money.
  const available = accounts.filter((a) => !a.isDebt).reduce((s, a) => s + (a.available ?? 0), 0);
  const debt = accounts.filter((a) => a.isDebt).reduce((s, a) => s + a.current, 0);
  return {
    data: { reference_date: REFERENCE_DATE, available_money_total: available, debt_total: debt, accounts },
    block: { type: "balances", available, debt, accounts } as Block,
  };
}

export function listTransactions(f: Filter & { limit?: number | null }) {
  const { list, period } = filterTx(f);
  const rows = list.slice(0, f.limit ?? list.length).map(toRow);
  return {
    data: { period, count: rows.length, transactions: rows },
    ...(rows.length > 0 ? { block: { type: "transactions", title: "Transações", period, count: rows.length, rows } as Block } : {}),
  };
}

export function recentTransactions(f: { account_id?: string | null }) {
  const { list, period } = filterTx(f);
  const rows = list.slice(0, 5).map(toRow);
  const p = { start: rows[rows.length - 1]?.date ?? period.start, end: rows[0]?.date ?? period.end };
  return {
    data: { period: p, count: rows.length, transactions: rows },
    block: { type: "transactions", title: "5 transações mais recentes", period: p, count: rows.length, rows } as Block,
  };
}

export function summarizeByCategory(f: Filter & { category?: string | null }) {
  const { list, period } = filterTx(f);
  const posted = list.filter((tx) => !tx.pending);
  const pending = list.filter((tx) => tx.pending);
  const map = new Map<string, { total: number; count: number }>();
  let income = 0;
  const transfers = { total_out: 0, total_in: 0, count: 0 };
  for (const tx of posted) {
    if (tx.category === "TRANSFER_IN" || tx.category === "TRANSFER_OUT" || tx.category === "LOAN_PAYMENTS") {
      transfers.count++;
      if (tx.amount > 0) transfers.total_out += tx.amount;
      else transfers.total_in += -tx.amount;
      continue;
    }
    if (tx.amount < 0) {
      income += -tx.amount;
      continue;
    }
    if (tx.category && NON_SPENDING.has(tx.category)) continue;
    const label = tx.category ? CATEGORY_LABELS[tx.category] : NOT_INFORMED;
    const cur = map.get(label) ?? { total: 0, count: 0 };
    map.set(label, { total: cur.total + tx.amount, count: cur.count + 1 });
  }
  let spending = [...map.entries()].map(([category, v]) => ({ category, ...v })).sort((a, b) => b.total - a.total);
  if (f.category) {
    const want = f.category.toLowerCase();
    spending = spending.filter((s) => s.category.toLowerCase() === want || want.includes(s.category.toLowerCase()));
  }
  const pendingTotal = pending.filter((tx) => tx.amount > 0).reduce((s, tx) => s + tx.amount, 0);
  const result = {
    period,
    analyzed: list.length,
    spending,
    transfers,
    income,
    pendingCount: pending.length,
    pendingTotal,
  };
  return {
    data: {
      ...result,
      note: "Gastos consideram apenas transações confirmadas com saída. Transferências, pagamentos de fatura e entradas ficam fora dos gastos. Pendentes aparecem à parte.",
      available_categories: Object.values(CATEGORY_LABELS),
    },
    ...(list.length > 0 ? { block: { type: "categories", ...result } as Block } : {}),
  };
}

export const TOOL_DEFS = [
  { type: "function" as const, name: "list_accounts", description: "Lista as contas fictícias com tipo, moeda e saldos.", strict: false, parameters: { type: "object", properties: {}, additionalProperties: false } },
  { type: "function" as const, name: "get_balances", description: "Saldo atual e disponível; separa dinheiro disponível (contas) de dívidas (cartões).", strict: false, parameters: { type: "object", properties: { account_id: { type: "string", description: "Opcional: acc_checking, acc_saving, acc_credit, acc_business" } }, additionalProperties: false } },
  { type: "function" as const, name: "list_transactions", description: "Lista transações por período (YYYY-MM-DD) e conta.", strict: false, parameters: { type: "object", properties: { start_date: { type: "string" }, end_date: { type: "string" }, account_id: { type: "string" }, limit: { type: "number" } }, additionalProperties: false } },
  { type: "function" as const, name: "recent_transactions", description: "As 5 transações mais recentes, opcionalmente de uma conta.", strict: false, parameters: { type: "object", properties: { account_id: { type: "string" } }, additionalProperties: false } },
  { type: "function" as const, name: "summarize_by_category", description: "Resumo de gastos por categoria, separando transferências, entradas e pendentes. Categoria opcional em português (ex.: Alimentação).", strict: false, parameters: { type: "object", properties: { start_date: { type: "string" }, end_date: { type: "string" }, account_id: { type: "string" }, category: { type: "string" } }, additionalProperties: false } },
];

export function runTool(name: string, rawArgs: string, options?: { useFullPeriod: boolean }): { data: unknown; block?: Block } {
  let args: Record<string, unknown> = {};
  try {
    args = JSON.parse(rawArgs || "{}") as Record<string, unknown>;
  } catch {
    return { data: { error: "Argumentos inválidos" } };
  }
  if (options?.useFullPeriod) {
    const period = getDataPeriod();
    args["start_date"] = period.start;
    args["end_date"] = period.end;
  }
  const s = (k: string) => (typeof args[k] === "string" ? (args[k] as string) : null);
  switch (name) {
    case "list_accounts": return listAccounts();
    case "get_balances": return getBalances({ account_id: s("account_id") });
    case "list_transactions": return listTransactions({ start_date: s("start_date"), end_date: s("end_date"), account_id: s("account_id"), limit: typeof args["limit"] === "number" ? (args["limit"] as number) : null });
    case "recent_transactions": return recentTransactions({ account_id: s("account_id") });
    case "summarize_by_category": return summarizeByCategory({ start_date: s("start_date"), end_date: s("end_date"), account_id: s("account_id"), category: s("category") });
    default: return { data: { error: `Ferramenta desconhecida: ${name}` } };
  }
}
