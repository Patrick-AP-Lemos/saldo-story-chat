import { REFERENCE_DATE } from "@/lib/bank/data";
import { formatDateBR } from "@/lib/bank/format";

export function Monogram({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-[11px] font-extrabold tracking-wider text-primary-foreground ${className}`}
    >
      DBK
    </div>
  );
}

export function DemoBadge() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="rounded-full bg-warning/25 px-2.5 py-1 font-semibold text-warning-foreground">
        Demonstração · Dados fictícios
      </span>
      <span className="text-muted-foreground">Data de referência: {formatDateBR(REFERENCE_DATE)}</span>
    </div>
  );
}
