import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatDateBR, formatUSD } from "@/lib/bank/format";
import type { Block, TxRow } from "@/lib/bank/tools";

function Period({ start, end, count }: { start: string; end: string; count: number }) {
  return (
    <p className="text-xs text-muted-foreground">
      Período: {formatDateBR(start)} a {formatDateBR(end)} · {count} {count === 1 ? "registro analisado" : "registros analisados"}
    </p>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

function TxTable({ rows }: { rows: TxRow[] }) {
  return (
    <>
    <ul className="divide-y sm:hidden">
      {rows.map((r) => (
        <li key={r.id} className="space-y-1 py-3 text-sm">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <span className="min-w-0 break-words font-medium">{r.description}</span>
            <span className={`shrink-0 text-right whitespace-nowrap font-medium ${r.direction === "Entrada" ? "text-success" : "text-foreground"}`}>
              {r.direction === "Entrada" ? "+ " : "− "}{formatUSD(r.amount)}
              <span className="block text-[11px] font-normal text-muted-foreground">{r.direction}</span>
            </span>
          </div>
          <p className="break-words text-xs text-muted-foreground">{formatDateBR(r.date)} · {r.account} · {r.category}</p>
        </li>
      ))}
    </ul>
    <div className="hidden overflow-x-auto sm:block">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Data</th>
            <th className="py-2 pr-3 font-medium">Descrição</th>
            <th className="py-2 pr-3 font-medium">Conta</th>
            <th className="py-2 pr-3 font-medium">Categoria</th>
            <th className="py-2 text-right font-medium">Valor</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b last:border-0">
              <td className="py-2 pr-3 whitespace-nowrap">{formatDateBR(r.date)}</td>
              <td className="py-2 pr-3">{r.description}</td>
              <td className="py-2 pr-3 text-muted-foreground">{r.account}</td>
              <td className="py-2 pr-3">{r.category}</td>
              <td className={`py-2 text-right whitespace-nowrap font-medium ${r.direction === "Entrada" ? "text-success" : "text-foreground"}`}>
                {r.direction === "Entrada" ? "+ " : "− "}{formatUSD(r.amount)}
                <span className="block text-[11px] font-normal text-muted-foreground">{r.direction}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}

const chartConfig = { total: { label: "Gasto", color: "var(--chart-1)" } } satisfies ChartConfig;

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "accounts":
      return (
        <Shell title="Suas contas">
          <div className="grid gap-3 sm:grid-cols-2">
            {block.accounts.map((a) => (
              <div key={a.id} className="rounded-xl bg-muted p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-semibold">{a.name}</p>
                  <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] text-accent-foreground">{a.currency}</span>
                </div>
                <p className="text-xs text-muted-foreground">{a.kind}</p>
                <p className="mt-2 text-lg font-bold">{formatUSD(a.current)}</p>
                <p className="text-xs text-muted-foreground">{a.isDebt ? "Saldo devedor (dívida)" : "Saldo atual"}</p>
              </div>
            ))}
          </div>
        </Shell>
      );
    case "balances": {
      const money = block.accounts.filter((a) => !a.isDebt);
      const debts = block.accounts.filter((a) => a.isDebt);
      return (
        <Shell title="Saldos">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-accent p-3">
              <p className="text-xs text-accent-foreground">Dinheiro disponível</p>
              <p className="text-xl font-bold text-accent-foreground">{formatUSD(block.available)}</p>
            </div>
            <div className="rounded-xl bg-destructive/10 p-3">
              <p className="text-xs text-destructive">Dívidas em cartões</p>
              <p className="text-xl font-bold text-destructive">{formatUSD(block.debt)}</p>
            </div>
          </div>
          {money.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase">Contas</p>
              {money.map((a) => (
                <div key={a.id} className="flex flex-col gap-0.5 text-sm sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-2">
                  <span className="break-words">{a.name}</span>
                  <span className="sm:text-right">
                    Atual {formatUSD(a.current)}
                    {a.available !== null && <>{` · Disponível ${formatUSD(a.available)}`}</>}
                  </span>
                </div>
              ))}
            </div>
          )}
          {debts.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase">Cartões (dívidas e limites)</p>
              {debts.map((a) => (
                <div key={a.id} className="flex flex-col gap-0.5 text-sm sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-2">
                  <span className="break-words">{a.name}</span>
                  <span className="sm:text-right">
                    Dívida {formatUSD(a.current)}
                    {a.available !== null && <>{` · Crédito disponível ${formatUSD(a.available)}`}</>}
                    {a.limit !== null && <>{` · Limite ${formatUSD(a.limit)}`}</>}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Shell>
      );
    }
    case "transactions": {
      if (block.count === 0) return null;
      const pending = block.rows.filter((r) => r.status === "Pendente");
      const posted = block.rows.filter((r) => r.status === "Confirmada");
      return (
        <Shell title={block.title}>
          <Period start={block.period.start} end={block.period.end} count={block.count} />
          {pending.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-warning-foreground uppercase">Pendentes ({pending.length})</p>
              <TxTable rows={pending} />
            </div>
          )}
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase">Confirmadas ({posted.length})</p>
            {posted.length > 0 ? <TxTable rows={posted} /> : <p className="text-sm text-muted-foreground">Nenhuma transação confirmada no período.</p>}
          </div>
        </Shell>
      );
    }
    case "categories":
      if (block.analyzed === 0) return null;
      return (
        <Shell title="Gastos por categoria">
          <Period start={block.period.start} end={block.period.end} count={block.analyzed} />
          {block.spending.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-[200px] w-full">
              <BarChart data={block.spending} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" tickFormatter={(v: number) => formatUSD(v)} fontSize={11} />
                <YAxis type="category" dataKey="category" width={96} fontSize={11} />
                <ChartTooltip content={<ChartTooltipContent formatter={(v) => formatUSD(Number(v))} />} />
                <Bar dataKey="total" fill="var(--color-total)" radius={6} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum gasto confirmado encontrado.</p>
          )}
          <ul className="space-y-1 text-sm">
            {block.spending.map((s) => (
              <li key={s.category} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <span className="truncate">{s.category} · {s.count} {s.count === 1 ? "transação" : "transações"}</span>
                <span className="font-medium">{formatUSD(s.total)}</span>
              </li>
            ))}
          </ul>
          <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
            <p className="rounded-lg bg-muted p-2">Entradas: {formatUSD(block.income)}</p>
            <p className="rounded-lg bg-muted p-2">Transferências e faturas (fora dos gastos): {block.transfers.count} · saídas {formatUSD(block.transfers.total_out)}</p>
            <p className="rounded-lg bg-warning/20 p-2 text-warning-foreground">Pendentes à parte: {block.pendingCount} · {formatUSD(block.pendingTotal)}</p>
          </div>
        </Shell>
      );
  }
}
