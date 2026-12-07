import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sparkles, Loader2 } from "lucide-react";
import { FORMATS, type FormatKey } from "./formats";

export interface GenerateOptions {
  period: "weekly" | "monthly";
  perWeek: number;
  objective: string;
  formats: FormatKey[];
}

const CADENCES = [
  { value: 3, label: "Baixa (3x/sem)" },
  { value: 5, label: "Média (5x/sem)" },
  { value: 7, label: "Alta (7x/sem)" },
];
const OBJECTIVES = [
  { value: "engajamento", label: "Engajamento" },
  { value: "vender", label: "Vender" },
  { value: "crescer", label: "Crescer" },
  { value: "todos", label: "Equilibrado" },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button type="button" onClick={onClick} variant={active ? "default" : "outline"} className="h-auto min-h-9 whitespace-normal rounded-full px-3 py-2 text-xs sm:text-sm">
      {children}
    </Button>
  );
}

export function GenerateCalendarDialog({ open, onOpenChange, onGenerate, loading, progress, initialPeriod = "weekly" }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (options: GenerateOptions) => void;
  loading: boolean;
  progress?: string;
  initialPeriod?: "weekly" | "monthly";
}) {
  const allKeys = Object.keys(FORMATS) as FormatKey[];
  const [period, setPeriod] = useState<"weekly" | "monthly">(initialPeriod);
  const [perWeek, setPerWeek] = useState(5);
  const [objective, setObjective] = useState("todos");
  const [formats, setFormats] = useState<FormatKey[]>(allKeys);

  useEffect(() => {
    if (open) setPeriod(initialPeriod);
  }, [open, initialPeriod]);

  const toggleFormat = (key: FormatKey) =>
    setFormats((previous) => previous.includes(key) ? previous.filter((item) => item !== key) : [...previous, key]);
  const allSelected = formats.length === allKeys.length;
  const progressValue = progress?.match(/(\d+) de (\d+)/);
  const current = progressValue ? Number(progressValue[1]) : 0;
  const total = progressValue ? Number(progressValue[2]) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl"><Sparkles className="h-5 w-5 text-primary" />Gerar calendário</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          <section className="space-y-2">
            <p className="text-sm font-semibold">Período</p>
            <div className="flex gap-2">
              <Chip active={period === "weekly"} onClick={() => setPeriod("weekly")}>Semanal</Chip>
              <Chip active={period === "monthly"} onClick={() => setPeriod("monthly")}>Mensal</Chip>
            </div>
          </section>
          <section className="space-y-2">
            <p className="text-sm font-semibold">Cadência</p>
            <div className="grid grid-cols-3 gap-2">
              {CADENCES.map((cadence) => <Chip key={cadence.value} active={perWeek === cadence.value} onClick={() => setPerWeek(cadence.value)}>{cadence.label}</Chip>)}
            </div>
          </section>
          <section className="space-y-2">
            <p className="text-sm font-semibold">Objetivo</p>
            <div className="flex flex-wrap gap-2">
              {OBJECTIVES.map((item) => <Chip key={item.value} active={objective === item.value} onClick={() => setObjective(item.value)}>{item.label}</Chip>)}
            </div>
          </section>
          <section className="space-y-2">
            <p className="text-sm font-semibold">Formatos</p>
            <div className="flex flex-wrap gap-2">
              {allKeys.map((key) => <Chip key={key} active={formats.includes(key)} onClick={() => toggleFormat(key)}>{FORMATS[key].label}</Chip>)}
              <Chip active={allSelected} onClick={() => setFormats(allSelected ? [] : allKeys)}>Todos</Chip>
            </div>
          </section>
          {loading && (
            <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
              <p className="text-sm font-medium">{progress || "Preparando sua agenda..."}</p>
              {total > 0 && <Progress value={(current / total) * 100} className="h-2" />}
              <p className="text-xs text-muted-foreground">Cada semana concluída é salva automaticamente.</p>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>{loading ? "Acompanhar na agenda" : "Cancelar"}</Button>
            <Button disabled={!objective || !formats.length || loading} onClick={() => onGenerate({ period, perWeek, objective, formats })}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              {period === "monthly" ? "Gerar mês inteiro" : "Gerar semana"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
