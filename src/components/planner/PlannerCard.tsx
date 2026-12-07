import type { DragEvent } from "react";
import { Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CalendarItem } from "@/hooks/useCalendarItems";
import { getFormat, normalizeStatus, statusLabel } from "./formats";

export function PlannerCard({ item, onOpen, onApprove, compact = false }: {
  item: CalendarItem;
  onOpen: () => void;
  onApprove?: () => void;
  compact?: boolean;
}) {
  const format = getFormat(item.tipo);
  const Icon = format.icon;
  const snapshot = (item.estrategia_snapshot ?? {}) as Record<string, unknown>;
  const time = typeof snapshot.horario === "string" ? snapshot.horario : "";
  const date = new Date(`${item.data}T12:00:00`);
  const status = normalizeStatus(item.status);

  const startDrag = (event: DragEvent<HTMLElement>) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/calendar-item", item.id);
  };

  return (
    <article
      draggable
      onDragStart={startDrag}
      data-testid={`planner-card-${item.id}`}
      className="group rounded-xl border bg-card p-3 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
    >
      <button type="button" onClick={onOpen} className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="gap-1 px-2 py-0 text-[10px]">
            <Icon className="h-3 w-3" style={{ color: `hsl(var(${format.token}))` }} />
            {format.label}
          </Badge>
          <Badge variant={status === "aprovado" || status === "publicado" ? "default" : "secondary"} className="px-2 py-0 text-[10px]">
            {statusLabel(item.status)}
          </Badge>
        </div>
        <p className={`${compact ? "line-clamp-2 text-xs" : "line-clamp-3 text-sm"} font-semibold leading-snug`}>
          {item.titulo || "Sem título"}
        </p>
        {!compact && (item.notas || item.conteudo_corpo) && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {item.notas || item.conteudo_corpo}
          </p>
        )}
        <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span>{date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</span>
          {time && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{time}</span>}
        </div>
      </button>
      {onApprove && !["aprovado", "agendado", "publicado"].includes(status) && (
        <Button variant="ghost" size="sm" className="mt-2 h-7 w-full gap-1 text-xs" onClick={onApprove}>
          <Check className="h-3.5 w-3.5" />Aprovar post
        </Button>
      )}
    </article>
  );
}
