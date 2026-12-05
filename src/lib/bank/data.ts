// Fixed, fictitious dataset in the style of the Plaid sandbox. Amounts in USD.
// Plaid convention: positive transaction amount = money out, negative = money in.

export const REFERENCE_DATE = "2026-11-30";

export type AccountType = "depository" | "credit";

export type Account = {
  account_id: string;
  name: string;
  official_name: string | null;
  type: AccountType;
  subtype: string;
  mask: string;
  currency: "USD";
  current: number;
  available: number | null;
  limit: number | null;
};

export const ACCOUNTS: Account[] = [
  { account_id: "acc_checking", name: "Plaid Checking", official_name: "Plaid Gold Standard 0% Interest Checking", type: "depository", subtype: "checking", mask: "0000", currency: "USD", current: 110, available: 100, limit: null },
  { account_id: "acc_saving", name: "Plaid Saving", official_name: "Plaid Silver Standard 0.1% Interest Saving", type: "depository", subtype: "savings", mask: "1111", currency: "USD", current: 210, available: 200, limit: null },
  { account_id: "acc_credit", name: "Plaid Credit Card", official_name: "Plaid Diamond 12.5% APR Interest Credit Card", type: "credit", subtype: "credit card", mask: "3333", currency: "USD", current: 410, available: null, limit: null },
  { account_id: "acc_business", name: "Plaid Business Credit Card", official_name: null, type: "credit", subtype: "credit card", mask: "9999", currency: "USD", current: 5020, available: 4980, limit: null },
];

export type Category =
  | "FOOD_AND_DRINK"
  | "TRANSPORTATION"
  | "TRAVEL"
  | "GENERAL_MERCHANDISE"
  | "ENTERTAINMENT"
  | "INCOME"
  | "TRANSFER_IN"
  | "TRANSFER_OUT"
  | "LOAN_PAYMENTS";

export const CATEGORY_LABELS: Record<Category, string> = {
  FOOD_AND_DRINK: "Alimentação",
  TRANSPORTATION: "Transporte",
  TRAVEL: "Viagem",
  GENERAL_MERCHANDISE: "Compras",
  ENTERTAINMENT: "Lazer",
  INCOME: "Renda",
  TRANSFER_IN: "Transferência recebida",
  TRANSFER_OUT: "Transferência enviada",
  LOAN_PAYMENTS: "Pagamento de fatura",
};

export type Transaction = {
  transaction_id: string;
  account_id: string;
  date: string;
  name: string;
  merchant_name: string | null;
  amount: number;
  currency: "USD";
  category: Category | null;
  pending: boolean;
};

const t = (
  id: string, account_id: string, date: string, name: string, merchant_name: string | null,
  amount: number, category: Category | null, pending = false,
): Transaction => ({ transaction_id: id, account_id, date, name, merchant_name, amount, currency: "USD", category, pending });

export const TRANSACTIONS: Transaction[] = [
  t("tx01", "acc_checking", "2026-11-29", "Starbucks", "Starbucks", 4.33, "FOOD_AND_DRINK", true),
  t("tx02", "acc_credit", "2026-11-28", "Uber 072515 SF**POOL**", "Uber", 6.33, "TRANSPORTATION", true),
  t("tx03", "acc_credit", "2026-11-27", "McDonald's", "McDonald's", 12, "FOOD_AND_DRINK"),
  t("tx04", "acc_checking", "2026-11-26", "Transferência para Plaid Saving", null, 25, "TRANSFER_OUT"),
  t("tx05", "acc_saving", "2026-11-26", "Transferência de Plaid Checking", null, -25, "TRANSFER_IN"),
  t("tx06", "acc_business", "2026-11-25", "United Airlines", "United Airlines", 500, "TRAVEL"),
  t("tx07", "acc_checking", "2026-11-24", "Pagamento cartão Plaid Credit Card", null, 89.4, "LOAN_PAYMENTS"),
  t("tx08", "acc_credit", "2026-11-24", "Pagamento recebido - obrigado", null, -89.4, "LOAN_PAYMENTS"),
  t("tx09", "acc_credit", "2026-11-22", "SparkFun", "SparkFun", 89.4, "GENERAL_MERCHANDISE"),
  t("tx10", "acc_checking", "2026-11-20", "Depósito INTRST PYMNT", null, -4.22, "INCOME"),
  t("tx11", "acc_business", "2026-11-18", "Touchstone Climbing", "Touchstone", 78.5, "ENTERTAINMENT"),
  t("tx12", "acc_credit", "2026-11-17", "Tectra Inc", "Tectra", 500, "FOOD_AND_DRINK"),
  t("tx13", "acc_checking", "2026-11-15", "Folha de pagamento ACME", null, -2500, "INCOME"),
  t("tx14", "acc_business", "2026-11-12", "KFC", "KFC", 500, "FOOD_AND_DRINK"),
  t("tx15", "acc_credit", "2026-11-10", "Madison Bicycle Shop", "Madison Bicycle Shop", 500, "GENERAL_MERCHANDISE"),
  t("tx16", "acc_checking", "2026-11-08", "CREDIT CARD 3333 PAYMENT", null, 25, "LOAN_PAYMENTS"),
  t("tx17", "acc_checking", "2026-11-05", "Compra sem descrição", null, 12.75, null),
  t("tx18", "acc_business", "2026-11-03", "Lyft", "Lyft", 18.2, "TRANSPORTATION"),
  t("tx19", "acc_checking", "2026-10-30", "Transferência ACH recebida", null, -5850, "TRANSFER_IN"),
  t("tx20", "acc_credit", "2026-10-28", "Sweetgreen", "Sweetgreen", 14.9, "FOOD_AND_DRINK"),
  t("tx21", "acc_checking", "2026-10-25", "Transferência ACH enviada", null, 1000, "TRANSFER_OUT"),
  t("tx22", "acc_business", "2026-10-20", "Uber", "Uber", 5.4, "TRANSPORTATION"),
];
