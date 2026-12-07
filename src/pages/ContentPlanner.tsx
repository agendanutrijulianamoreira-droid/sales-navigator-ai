import { useMemo, useState, type DragEvent, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCalendarItems, type CalendarItem } from "@/hooks/useCalendarItems";
import { useProfile } from "@/hooks/useProfile";
import { useProducts } from "@/hooks/useProducts";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Sparkles, Loader2, LayoutDashboard, ListChecks, List, Workflow, Filter, Check, X } from "lucide-react";
import { FeedPreview } from "@/components/planner/FeedPreview";
import { QuickNotes } from "@/components/planner/QuickNotes";
import { PlannerCard } from "@/components/planner/PlannerCard";
import { GenerateCalendarDialog, type GenerateOptions } from "@/components/planner/GenerateCalendarDialog";
import { IdeaDialog, type IdeaValues } from "@/components/planner/IdeaDialog";
import { FORMATS, FUNNEL_STAGES, STATUSES, funnelLabel, normalizeFunnel, normalizeStatus, toISO, type FormatKey } from "@/components/planner/formats";
import type { Json } from "@/integrations/supabase/types";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
type PlannerView = "board" | "status" | "calendar" | "list" | "funnel";

function startOfWeek(date: Date) {
  const result = new Date(date);
  result.setHours(12, 0, 0, 0);
  result.setDate(result.getDate() - (result.getDay() + 6) % 7);
  return result;
}

function daysFrom(start: Date, length: number) {
  return Array.from({ length }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function DropZone({ children, onDrop, className = "", emptyText }: { children?: ReactNode; onDrop: (id: string) => void; className?: string; emptyText?: string }) {
  const [over, setOver] = useState(false);
  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setOver(false);
    const id = event.dataTransfer.getData("text/calendar-item");
    if (id) onDrop(id);
  };
  return (
    <div
      onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`${className} transition-colors ${over ? "border-primary bg-primary/5" : ""}`}
    >
      {children}
      {emptyText && <div className="rounded-xl border border-dashed p-5 text-center text-xs italic text-muted-foreground">{emptyText}</div>}
    </div>
  );
}

export default function ContentPlanner() {
  const navigate = useNavigate();
  const location = useLocation();
  const initial = location.state as { openGenerator?: boolean; targetMonth?: number; targetYear?: number } | null;
  const [currentDate, setCurrentDate] = useState(() => initial?.targetMonth ? new Date(initial.targetYear ?? new Date().getFullYear(), initial.targetMonth - 1, 1) : new Date());
  const [view, setView] = useState<PlannerView>("board");
  const [openGenerator, setOpenGenerator] = useState(Boolean(initial?.openGenerator));
  const [generatorPeriod, setGeneratorPeriod] = useState<"weekly" | "monthly">("monthly");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [generation, setGeneration] = useState({ batch: 0, batches: 0, saved: 0 });
  const [ideaOpen, setIdeaOpen] = useState(false);
  const [selected, setSelected] = useState<CalendarItem | null>(null);
  const [defaultDate, setDefaultDate] = useState(toISO(new Date()));
  const [formatFilter, setFormatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showBalance, setShowBalance] = useState(false);
  const [profileBanner, setProfileBanner] = useState(true);
  const { items, isLoading, addItem, addBatchItems, updateItem, deleteItem } = useCalendarItems();
  const { profile } = useProfile();
  const { products } = useProducts();

  const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1, 12);
  const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 12);
  const monthGridStart = startOfWeek(monthStart);
  const weekCount = Math.ceil(((monthStart.getDay() + 6) % 7 + monthEnd.getDate()) / 7);
  const weekStarts = daysFrom(monthGridStart, weekCount).filter((_, index) => index < weekCount);
  const calendarDates = daysFrom(monthGridStart, weekCount * 7);
  const monthLabel = currentDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  const monthItems = useMemo(() => items.filter((item) => {
    const date = new Date(`${item.data}T12:00:00`);
    return date.getFullYear() === currentDate.getFullYear() && date.getMonth() === currentDate.getMonth();
  }), [items, currentDate]);

  const filteredItems = useMemo(() => monthItems.filter((item) => {
    const type = item.tipo === "levantada" ? "stories" : item.tipo;
    return (formatFilter === "all" || type === formatFilter) && (statusFilter === "all" || normalizeStatus(item.status) === statusFilter);
  }), [monthItems, formatFilter, statusFilter]);

  const activeItems = filteredItems.filter((item) => normalizeStatus(item.status) !== "arquivado");
  const publishedCount = monthItems.filter((item) => normalizeStatus(item.status) === "publicado").length;
  const personalCount = activeItems.filter((item) => item.objetivo === "relacionar" || /pessoal|bastidores|rotina/i.test(`${item.notas ?? ""} ${item.titulo ?? ""}`)).length;
  const personalPercent = activeItems.length ? Math.round((personalCount / activeItems.length) * 100) : 0;
  const technicalPercent = activeItems.length ? 100 - personalPercent : 0;

  const profileCompletion = useMemo(() => {
    if (!profile) return 0;
    const fields = [profile.nome, profile.nicho, profile.sub_nicho, profile.persona_ideal, profile.dor_principal, profile.desejo_principal, profile.tom_voz, profile.nome_metodo, profile.promessa_principal, profile.instagram_handle];
    return Math.round((fields.filter((value) => Boolean(value?.trim())).length / fields.length) * 100);
  }, [profile]);

  const openIdea = (date: string, item?: CalendarItem) => {
    setDefaultDate(date);
    setSelected(item ?? null);
    setIdeaOpen(true);
  };

  const saveIdea = async (values: IdeaValues) => {
    const oldSnapshot = (selected?.estrategia_snapshot && typeof selected.estrategia_snapshot === "object" && !Array.isArray(selected.estrategia_snapshot)) ? selected.estrategia_snapshot as Record<string, unknown> : {};
    const oldHistory = Array.isArray(oldSnapshot.historico) ? oldSnapshot.historico : [];
    const metrics = Object.fromEntries(Object.entries(values.metricas).map(([key, value]) => [key, value === "" ? null : Number(value)]));
    const payload = {
      data: values.data,
      tipo: values.tipo,
      titulo: values.titulo.trim(),
      status: values.status,
      notas: values.notas,
      conteudo_corpo: values.conteudo_corpo,
      canal: values.canal,
      objetivo: values.objetivo || null,
      etapa_funil: values.etapa_funil === "sem_etapa" ? null : values.etapa_funil || null,
      campanha: values.campanha || null,
      produto: values.produto || null,
      fonte: values.fonte || null,
      estrategia_snapshot: {
        ...oldSnapshot,
        editorial: values.editorial,
        horario: values.horario,
        objetivo: values.objetivo,
        etapa_funil: values.etapa_funil,
        campanha: values.campanha,
        produto: values.produto,
        fonte: values.fonte,
        metricas: metrics,
        historico: [...oldHistory, { status: values.status, data: new Date().toISOString() }].slice(-30),
      } as Json,
    };
    const success = selected ? await updateItem(selected.id, payload) : await addItem(payload);
    if (!success) throw new Error("Não foi possível salvar a ideia");
    setIdeaOpen(false);
    toast.success("Post salvo");
  };

  const createFromIdea = async (values: IdeaValues) => {
    await saveIdea(values);
    navigate("/carousel-creator", {
      state: {
        topic: `${values.titulo}. ${values.notas}`,
        preselectedFormat: ({ carrossel: "carousel", reels: "reels_script", post_unico: "single_post", stories: "stories" } as Record<string, string>)[values.tipo],
        ideaDescription: values.conteudo_corpo,
      },
    });
  };

  const deleteSelected = async () => {
    if (!selected || !window.confirm("Excluir este post do calendário?")) return;
    if (await deleteItem(selected.id)) setIdeaOpen(false);
  };

  const generate = async (options: GenerateOptions) => {
    if (loading) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (monthEnd < today) {
      toast.error("Escolha o mês atual ou um mês futuro para gerar conteúdo.");
      return;
    }
    setLoading(true);
    setProgress("Preparando sua agenda...");
    let totalSaved = 0;
    try {
      const start = options.period === "weekly" ? startOfWeek(currentDate) : new Date(monthStart);
      if (start < today) start.setTime(today.getTime());
      start.setHours(12, 0, 0, 0);
      const daysCount = options.period === "weekly"
        ? Math.min(7, 7 - (start.getDay() + 6) % 7)
        : Math.min(31, new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate() - start.getDate() + 1);
      const postCount = Math.min(options.perWeek, daysCount);
      const batches = options.period === "weekly" ? 1 : Math.ceil(daysCount / 7);
      setGeneration({ batch: 0, batches, saved: 0 });
      for (let batch = 0; batch < batches; batch++) {
        const batchStart = new Date(start);
        batchStart.setDate(batchStart.getDate() + 7 * batch);
        const batchDays = Math.min(7, daysCount - batch * 7);
        if (batchDays <= 0) continue;
        setGeneration({ batch: batch + 1, batches, saved: totalSaved });
        setProgress(`Criando semana ${batch + 1} de ${batches}...`);
        const { data, error } = await supabase.functions.invoke("generate-month-plan", { body: {
          profile,
          products,
          startDate: toISO(batchStart),
          daysCount: batchDays,
          postCount: Math.min(postCount, batchDays),
          period: options.period,
          objective: options.objective,
          formats: options.formats,
        } });
        if (error) {
          const response = "context" in error ? error.context as Response : null;
          const body = response && typeof response.json === "function" ? await response.json().catch(() => null) : null;
          throw new Error(body?.error || error.message);
        }
        if (!Array.isArray(data) || !data.length) throw new Error(data?.error || "Nenhuma ideia foi gerada.");
        setProgress(`Salvando semana ${batch + 1} de ${batches}...`);
        const saved = await addBatchItems(data);
        if (!saved) throw new Error("Não foi possível salvar as ideias. Tente novamente.");
        totalSaved += saved.length;
        setGeneration({ batch: batch + 1, batches, saved: totalSaved });
      }
      setOpenGenerator(false);
      toast.success(`${totalSaved} posts adicionados à sua agenda`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível gerar o calendário";
      toast.error(totalSaved > 0 ? `${message} Os ${totalSaved} posts já gerados foram preservados.` : message);
    } finally {
      setLoading(false);
      setProgress("");
    }
  };

  const approve = async (item: CalendarItem) => {
    if (await updateItem(item.id, { status: "aprovado" })) toast.success("Post aprovado");
  };
  const itemById = (id: string) => items.find((item) => item.id === id);
  const moveToDate = async (id: string, date: string) => {
    const item = itemById(id);
    if (item && item.data !== date) await updateItem(id, { data: date });
  };
  const moveToStatus = async (id: string, status: string) => {
    const item = itemById(id);
    if (item && normalizeStatus(item.status) !== status) await updateItem(id, { status });
  };
  const moveToFunnel = async (id: string, stage: string) => {
    const item = itemById(id);
    if (!item || normalizeFunnel(item.etapa_funil) === stage) return;
    const snapshot = (item.estrategia_snapshot ?? {}) as Record<string, unknown>;
    await updateItem(id, { etapa_funil: stage === "sem_etapa" ? null : stage, estrategia_snapshot: { ...snapshot, etapa_funil: stage === "sem_etapa" ? "" : stage } as Json });
  };
  const moveToWeek = async (id: string, targetWeek: Date) => {
    const item = itemById(id);
    if (!item) return;
    const sourceDate = new Date(`${item.data}T12:00:00`);
    const weekday = (sourceDate.getDay() + 6) % 7;
    let target = daysFrom(targetWeek, 7)[weekday];
    if (target.getMonth() !== currentDate.getMonth()) {
      target = daysFrom(targetWeek, 7).find((date) => date.getMonth() === currentDate.getMonth()) ?? target;
    }
    await moveToDate(id, toISO(target));
  };

  const openGeneratorFor = (period: "weekly" | "monthly") => {
    setGeneratorPeriod(period);
    setOpenGenerator(true);
  };
  const clearFilters = () => { setFormatFilter("all"); setStatusFilter("all"); };
  const moveMonth = (offset: number) => setCurrentDate((previous) => new Date(previous.getFullYear(), previous.getMonth() + offset, 1, 12));
  const views: Array<{ value: PlannerView; label: string; icon: typeof CalendarDays }> = [
    { value: "board", label: "Quadro", icon: LayoutDashboard },
    { value: "status", label: "Status", icon: ListChecks },
    { value: "calendar", label: "Calendário", icon: CalendarDays },
    { value: "list", label: "Lista", icon: List },
    { value: "funnel", label: "Funil", icon: Workflow },
  ];

  return (
    <AppLayout title="Minha Agenda" description="Seu mês organizado, da ideia à publicação">
      <div className="space-y-5">
        {profile && profileCompletion < 100 && profileBanner && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card/70 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Seu perfil está em {profileCompletion}%</p>
              <p className="text-sm text-muted-foreground">Complete seus dados para os próximos posts ficarem menos genéricos.</p>
              <Progress value={profileCompletion} className="mt-3 h-1.5" />
            </div>
            <Button size="sm" onClick={() => navigate("/settings")}>Completar perfil</Button>
            <Button size="icon" variant="ghost" aria-label="Dispensar" onClick={() => setProfileBanner(false)}><X className="h-4 w-4" /></Button>
          </div>
        )}

        {!isLoading && monthItems.length === 0 && !loading && (
          <section className="rounded-3xl border bg-card/70 p-7 shadow-sm sm:p-10">
            <Badge className="mb-4" variant="secondary"><Sparkles className="mr-1 h-3 w-3" />Um mês novo chegou</Badge>
            <h2 className="text-2xl font-bold capitalize">Sua agenda de {monthLabel} começa aqui</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Gere o mês inteiro de uma vez, no seu tom e com distribuição semanal. Cada semana fica salva assim que fica pronta.</p>
            <Button className="mt-6" size="lg" onClick={() => openGeneratorFor("monthly")}><Sparkles className="mr-2 h-4 w-4" />Gerar {currentDate.toLocaleDateString("pt-BR", { month: "long" })} inteiro</Button>
          </section>
        )}

        {loading && (
          <section className="rounded-2xl border bg-card/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="font-semibold">Gerando sua agenda</p><p className="text-sm text-muted-foreground">{progress} {generation.saved} posts salvos.</p></div>
              <Button variant="outline" size="sm" onClick={() => setOpenGenerator(true)}>Ver detalhes</Button>
            </div>
            <Progress value={generation.batches ? (generation.batch / generation.batches) * 100 : 0} className="mt-3 h-2" />
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: generation.batches }, (_, index) => (
                <div key={index} className="rounded-lg border p-2 text-xs"><span className="font-medium">Semana {index + 1}</span><span className="float-right text-muted-foreground">{index < generation.batch ? "Salva" : index === generation.batch ? "Gerando..." : "Na fila"}</span></div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-2xl border bg-card/70 p-4">
          <button type="button" className="flex w-full items-center justify-between text-left" onClick={() => setShowBalance(!showBalance)}>
            <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">Equilíbrio do mês</span><Badge variant="secondary">Conteúdo {technicalPercent}/{personalPercent}</Badge><Badge variant="outline">Funil</Badge></div>
            <span className="text-xs text-muted-foreground">{showBalance ? "Recolher" : "Ver distribuição"}</span>
          </button>
          {showBalance && (
            <div className="mt-4 space-y-4">
              <div><div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Conteúdo técnico</span><span>{technicalPercent}% técnico · {personalPercent}% conexão</span></div><Progress value={technicalPercent} className="h-2" /></div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {FUNNEL_STAGES.map((stage) => <div key={stage.value} className="rounded-lg bg-muted/40 p-2 text-center"><p className="text-lg font-semibold">{activeItems.filter((item) => normalizeFunnel(item.etapa_funil) === stage.value).length}</p><p className="text-xs text-muted-foreground">{stage.label}</p></div>)}
              </div>
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl border bg-card/70 p-1">
            {views.map(({ value, label, icon: Icon }) => <Button key={value} variant={view === value ? "default" : "ghost"} size="sm" className="gap-2" onClick={() => setView(value)}><Icon className="h-4 w-4" />{label}</Button>)}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => openIdea(toISO(currentDate))}><Plus className="mr-1 h-4 w-4" />Novo post</Button>
            <Button size="sm" onClick={() => openGeneratorFor("monthly")}><Sparkles className="mr-1 h-4 w-4" />Gerar calendário</Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>Este mês</Button>
            <Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={() => moveMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <h2 className="min-w-44 text-center text-xl font-semibold capitalize">{monthLabel}</h2>
            <Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={() => moveMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={formatFilter} onValueChange={setFormatFilter}><SelectTrigger className="w-36"><SelectValue placeholder="Formato" /></SelectTrigger><SelectContent><SelectItem value="all">Todos os formatos</SelectItem>{(Object.keys(FORMATS) as FormatKey[]).map((key) => <SelectItem key={key} value={key}>{FORMATS[key].label}</SelectItem>)}</SelectContent></Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger><SelectContent><SelectItem value="all">Todos os status</SelectItem>{STATUSES.map((status) => <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>)}</SelectContent></Select>
            {(formatFilter !== "all" || statusFilter !== "all") && <Button variant="ghost" size="sm" onClick={clearFilters}>Limpar</Button>}
          </div>
        </div>

        <div><div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Progresso de publicação</span><span>{publishedCount} de {monthItems.length} publicados</span></div><Progress value={monthItems.length ? (publishedCount / monthItems.length) * 100 : 0} className="h-1.5" /></div>

        {isLoading ? <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div> : <>
          {view === "board" && (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {weekStarts.map((weekStart, weekIndex) => {
                const weekDays = daysFrom(weekStart, 7);
                const weekItems = activeItems.filter((item) => weekDays.some((date) => toISO(date) === item.data));
                return (
                  <section key={toISO(weekStart)} className="min-w-[270px] flex-1 rounded-2xl border bg-muted/20 p-3">
                    <div className="mb-3 flex items-center justify-between"><div><h3 className="font-semibold">Semana {weekIndex + 1}</h3><p className="text-xs text-muted-foreground">{weekDays[0].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} – {weekDays[6].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</p></div><Badge variant="secondary">{weekItems.length}</Badge></div>
                    <DropZone onDrop={(id) => moveToWeek(id, weekStart)} className="min-h-56 space-y-3 rounded-xl border border-transparent p-1" emptyText={!weekItems.length ? "Arraste um post para esta semana" : undefined}>
                      {weekItems.map((item) => <PlannerCard key={item.id} item={item} onOpen={() => openIdea(item.data, item)} onApprove={() => approve(item)} />)}
                    </DropZone>
                  </section>
                );
              })}
            </div>
          )}

          {view === "status" && (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {STATUSES.map((status) => {
                const statusItems = filteredItems.filter((item) => normalizeStatus(item.status) === status.value);
                return (
                  <section key={status.value} className="min-w-[250px] flex-1 rounded-2xl border bg-muted/20 p-3">
                    <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">{status.label}</h3><Badge variant="secondary">{statusItems.length}</Badge></div>
                    <DropZone onDrop={(id) => moveToStatus(id, status.value)} className="min-h-56 space-y-3 rounded-xl border border-transparent p-1" emptyText={!statusItems.length ? "Arraste um post para cá" : undefined}>
                      {statusItems.map((item) => <PlannerCard key={item.id} item={item} onOpen={() => openIdea(item.data, item)} onApprove={() => approve(item)} />)}
                    </DropZone>
                  </section>
                );
              })}
            </div>
          )}

          {view === "calendar" && (
            <div className="overflow-x-auto"><div className="min-w-[850px]">
              <div className="grid grid-cols-7 gap-2 pb-2">{WEEKDAYS.map((day) => <div key={day} className="text-center text-xs font-semibold uppercase text-muted-foreground">{day}</div>)}</div>
              <div className="grid grid-cols-7 gap-2">
                {calendarDates.map((date) => {
                  const key = toISO(date);
                  const dayItems = activeItems.filter((item) => item.data === key);
                  const outside = date.getMonth() !== currentDate.getMonth();
                  return (
                    <DropZone key={key} onDrop={(id) => moveToDate(id, key)} className={`min-h-40 rounded-xl border bg-card/60 p-2 ${outside ? "opacity-40" : ""}`}>
                      <div className="mb-2 flex items-center justify-between"><Button variant={key === toISO(new Date()) ? "default" : "ghost"} size="icon" className="h-7 w-7" onClick={() => openIdea(key)}>{date.getDate()}</Button>{dayItems.length > 0 && <span className="text-xs text-muted-foreground">{dayItems.length}</span>}</div>
                      <div className="space-y-2">{dayItems.slice(0, 2).map((item) => <PlannerCard key={item.id} item={item} compact onOpen={() => openIdea(key, item)} />)}{dayItems.length > 2 && <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setView("list")}>+{dayItems.length - 2} posts</Button>}</div>
                    </DropZone>
                  );
                })}
              </div>
            </div></div>
          )}

          {view === "list" && (
            <div className="space-y-4">
              {Object.entries(activeItems.reduce<Record<string, CalendarItem[]>>((groups, item) => { (groups[item.data] ??= []).push(item); return groups; }, {})).sort(([a], [b]) => a.localeCompare(b)).map(([date, dateItems]) => (
                <section key={date}>
                  <div className="mb-2 flex items-center gap-2"><h3 className="font-semibold capitalize">{new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" })}</h3><Badge variant="secondary">{dateItems.length}</Badge></div>
                  <div className="space-y-2">{dateItems.map((item) => (
                    <div key={item.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
                      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openIdea(item.data, item)}><p className="font-semibold">{item.titulo}</p><p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{item.notas || item.conteudo_corpo || "Sem descrição"}</p><div className="mt-2 flex gap-2"><Badge variant="outline">{FORMATS[(item.tipo === "levantada" ? "stories" : item.tipo) as FormatKey]?.label ?? "Post"}</Badge><Badge variant="secondary">{funnelLabel(item.etapa_funil)}</Badge></div></button>
                      <Select value={normalizeStatus(item.status)} onValueChange={(value) => updateItem(item.id, { status: value })}><SelectTrigger className="w-full sm:w-36"><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map((status) => <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>)}</SelectContent></Select>
                      {!['aprovado', 'agendado', 'publicado'].includes(normalizeStatus(item.status)) && <Button variant="outline" size="sm" onClick={() => approve(item)}><Check className="mr-1 h-4 w-4" />Aprovar</Button>}
                    </div>
                  ))}</div>
                </section>
              ))}
              {!activeItems.length && <div className="rounded-2xl border border-dashed p-12 text-center text-muted-foreground">Nenhum post encontrado com estes filtros.</div>}
            </div>
          )}

          {view === "funnel" && (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {[...FUNNEL_STAGES.map((stage) => ({ value: stage.value as string, label: stage.label as string, description: stage.description as string })), { value: "sem_etapa", label: "Sem etapa", description: "Defina a função do post" }].map((stage) => {
                const stageItems = activeItems.filter((item) => normalizeFunnel(item.etapa_funil) === stage.value);
                return (
                  <section key={stage.value} className="min-w-[240px] flex-1 rounded-2xl border bg-muted/20 p-3">
                    <div className="mb-3"><div className="flex items-center justify-between"><h3 className="font-semibold">{stage.label}</h3><Badge variant="secondary">{stageItems.length}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{stage.description}</p></div>
                    <DropZone onDrop={(id) => moveToFunnel(id, stage.value)} className="min-h-56 space-y-3 rounded-xl border border-transparent p-1" emptyText={!stageItems.length ? "Arraste um post para cá" : undefined}>
                      {stageItems.map((item) => <PlannerCard key={item.id} item={item} onOpen={() => openIdea(item.data, item)} onApprove={() => approve(item)} />)}
                    </DropZone>
                  </section>
                );
              })}
            </div>
          )}
        </>}

        <div className="grid items-start gap-8 border-t pt-6 lg:grid-cols-[minmax(0,3fr)_minmax(260px,2fr)]">
          <FeedPreview items={monthItems} onOpen={(item) => openIdea(item.data, item)} />
          <QuickNotes />
        </div>
      </div>
      <GenerateCalendarDialog open={openGenerator} onOpenChange={setOpenGenerator} onGenerate={generate} loading={loading} progress={progress} initialPeriod={generatorPeriod} />
      <IdeaDialog open={ideaOpen} onOpenChange={setIdeaOpen} item={selected} defaultDate={defaultDate} onSave={saveIdea} onCreate={createFromIdea} onDelete={deleteSelected} />
    </AppLayout>
  );
}
