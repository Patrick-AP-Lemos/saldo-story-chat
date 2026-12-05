export const NOT_INFORMED = "Não informado";

const nf = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formats a USD value as "US$ 110,00". Never converts currency. */
export function formatUSD(value: number | null | undefined): string {
  if (value === null || value === undefined) return NOT_INFORMED;
  const sign = value < 0 ? "-" : "";
  return `${sign}US$ ${nf.format(Math.abs(value))}`;
}

export function formatDateBR(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}/${y ?? ""}`;
}
