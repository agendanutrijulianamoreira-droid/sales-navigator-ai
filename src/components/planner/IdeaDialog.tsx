import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import type { CalendarItem } from "@/hooks/useCalendarItems";
import { FORMATS, FUNNEL_STAGES, STATUSES, getFormat, normalizeFunnel, normalizeStatus, type FormatKey } from "./formats";
import { EditorialTools } from "./EditorialTools";
import { emptyEditorial, readEditorial, type Editorial } from "@/lib/postEditorial";
import { useProducts } from "@/hooks/useProducts";

export interface IdeaValues {
  editorial: Editorial;
  titulo: string;
  data: string;
  tipo: FormatKey;
  status: string;
  notas: string;
  conteudo_corpo: string;
  horario: string;
  objetivo: string;
  etapa_funil: string;
  campanha: string;
  canal: string;
  produto: string;
  fonte: string;
  metricas: { alcance: string; curtidas: string; comentarios: string; salvamentos: string };
}

const EMPTY_METRICS = { alcance: "", curtidas: "", comentarios: "", salvamentos: "" };

export function IdeaDialog({ open, onOpenChange, item, defaultDate, onSave, onCreate, onDelete }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: CalendarItem | null;
  defaultDate: string;
  onSave: (values: IdeaValues) => Promise<void>;
  onCreate: (values: IdeaValues) => Promise<void>;
  onDelete?: () => void;
}) {
  const empty: IdeaValues = {
    editorial: emptyEditorial(), titulo: "", data: defaultDate, tipo: "carrossel", status: "rascunho", notas: "", conteudo_corpo: "", horario: "",
    objetivo: "", etapa_funil: "", campanha: "", canal: "instagram", produto: "", fonte: "", metricas: EMPTY_METRICS,
  };
  const { products } = useProducts();
  const [values, setValues] = useState<IdeaValues>(empty);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (item) {
      const snapshot = (item.estrategia_snapshot ?? {}) as Record<string, unknown>;
      const metrics = (snapshot.metricas ?? {}) as Record<string, unknown>;
      setValues({
        editorial: readEditorial(snapshot.editorial),
        titulo: item.titulo ?? "",
        data: item.data,
        tipo: (item.tipo === "levantada" ? "stories" : item.tipo) as FormatKey,
        status: normalizeStatus(item.status),
        notas: item.notas ?? "",
        conteudo_corpo: item.conteudo_corpo ?? "",
        horario: (snapshot.horario as string) ?? "",
        objetivo: item.objetivo ?? (snapshot.objetivo as string) ?? "",
        etapa_funil: normalizeFunnel(item.etapa_funil ?? (snapshot.etapa_funil as string)),
        campanha: item.campanha ?? (snapshot.campanha as string) ?? "",
        canal: item.canal ?? "instagram",
        produto: item.produto ?? (snapshot.produto as string) ?? "",
        fonte: item.fonte ?? (snapshot.fonte as string) ?? "",
        metricas: {
          alcance: metrics.alcance != null ? String(metrics.alcance) : "",
          curtidas: metrics.curtidas != null ? String(metrics.curtidas) : "",
          comentarios: metrics.comentarios != null ? String(metrics.comentarios) : "",
          salvamentos: metrics.salvamentos != null ? String(metrics.salvamentos) : "",
        },
      });
    } else setValues({ ...empty, data: defaultDate, metricas: { ...EMPTY_METRICS } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item, defaultDate]);

  const format = getFormat(values.tipo);
  const Icon = format.icon;
  const snapshot = (item?.estrategia_snapshot ?? {}) as Record<string, unknown>;
  const history = Array.isArray(snapshot.historico) ? snapshot.historico as Array<Record<string, unknown>> : [];
  const run = async (callback: (values: IdeaValues) => Promise<void>) => {
    if (!values.titulo.trim()) return;
    setBusy(true);
    try { await callback(values); } finally { setBusy(false); }
  };
  const editorialChange = (body: string, type: FormatKey, editorial: Editorial) => setValues(current => ({ ...current, conteudo_corpo: body, tipo: type, editorial }));
  const checks = [
    { label: "Título claro e específico", ok: values.titulo.trim().length >= 8 },
    { label: "Legenda ou roteiro preenchido", ok: values.conteudo_corpo.trim().length >= 80 },
    { label: "Objetivo definido", ok: Boolean(values.objetivo) },
    { label: "Etapa do funil definida", ok: Boolean(values.etapa_funil && values.etapa_funil !== "sem_etapa") },
    { label: "Fonte ou referência registrada", ok: Boolean(values.fonte.trim()) },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-3xl flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl text-primary-foreground" style={{ background: `hsl(var(${format.token}))` }}>
              <Icon className="h-5 w-5" />
            </span>
            {item ? "Detalhes do post" : "Nova ideia"}
          </DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="texto" className="min-h-0 flex-1 overflow-y-auto pr-1">
          <TabsList className="grid h-auto w-full grid-cols-3 sm:grid-cols-6">
            <TabsTrigger value="texto">Texto</TabsTrigger>
            <TabsTrigger value="arte">Arte</TabsTrigger>
            <TabsTrigger value="conferir">Conferir</TabsTrigger>
            <TabsTrigger value="data">Data</TabsTrigger>
            <TabsTrigger value="metricas">Métricas</TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="texto" className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label>Nome do post</Label>
              <Input value={values.titulo} onChange={(event) => setValues({ ...values, titulo: event.target.value })} placeholder="Ex: 5 sinais de que sua alimentação precisa de ajuste" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Formato</Label>
                <Select value={values.tipo} onValueChange={(value) => setValues({ ...values, tipo: value as FormatKey })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{(Object.keys(FORMATS) as FormatKey[]).map((key) => <SelectItem key={key} value={key}>{FORMATS[key].label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={values.status} onValueChange={(value) => setValues({ ...values, status: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((status) => <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Contexto e orientações</Label>
              <Textarea rows={4} value={values.notas} onChange={(event) => setValues({ ...values, notas: event.target.value })} placeholder="Objetivo, gancho, CTA e orientações para criar o conteúdo" />
            </div>
            <div className="space-y-1.5">
              <Label>Legenda / roteiro</Label>
              <Textarea rows={8} value={values.conteudo_corpo} onChange={(event) => setValues({ ...values, conteudo_corpo: event.target.value })} placeholder="Escreva ou edite o conteúdo completo aqui..." />
            </div>
            <EditorialTools title={values.titulo} body={values.conteudo_corpo} format={values.tipo} editorial={values.editorial} onChange={editorialChange} view="text" />
          </TabsContent>

          <TabsContent value="arte" className="space-y-4 pt-3">
            {item?.cover_image_url ? <img src={item.cover_image_url} alt={values.titulo} className="max-h-80 w-full rounded-xl border object-cover" /> : (
              <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/20 p-8 text-center">
                <Icon className="h-10 w-10" style={{ color: `hsl(var(${format.token}))` }} />
                <p className="font-medium">A arte deste post ainda não foi criada</p>
                <p className="max-w-md text-sm text-muted-foreground">Use o estúdio para gerar o carrossel, post, Reels ou Stories com as cores e a identidade da sua marca.</p>
                <Button disabled={busy || !values.titulo.trim()} onClick={() => run(onCreate)}>Criar conteúdo e arte</Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="conferir" className="space-y-3 pt-3">
            <EditorialTools title={values.titulo} body={values.conteudo_corpo} format={values.tipo} editorial={values.editorial} onChange={editorialChange} view="review" />
            {checks.map((check) => (
              <div key={check.label} className="flex items-center gap-3 rounded-xl border p-3">
                {check.ok ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
                <span className="text-sm">{check.label}</span>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="data" className="space-y-4 pt-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5"><Label>Data</Label><Input type="date" value={values.data} onChange={(event) => setValues({ ...values, data: event.target.value })} /></div>
              <div className="space-y-1.5"><Label>Horário</Label><Input type="time" value={values.horario} onChange={(event) => setValues({ ...values, horario: event.target.value })} /></div>
              <div className="space-y-1.5"><Label>Canal</Label><Select value={values.canal} onValueChange={(value) => setValues({ ...values, canal: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="instagram">Instagram</SelectItem><SelectItem value="whatsapp">WhatsApp</SelectItem><SelectItem value="email">E-mail</SelectItem><SelectItem value="site">Site</SelectItem></SelectContent></Select></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Objetivo</Label><Select value={values.objetivo || "none"} onValueChange={(value) => setValues({ ...values, objetivo: value === "none" ? "" : value })}><SelectTrigger><SelectValue placeholder="Selecionar objetivo" /></SelectTrigger><SelectContent><SelectItem value="none">Sem objetivo</SelectItem><SelectItem value="engajamento">Engajamento</SelectItem><SelectItem value="crescer">Crescer</SelectItem><SelectItem value="vender">Vender</SelectItem><SelectItem value="relacionar">Relacionar</SelectItem></SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Etapa do funil</Label><Select value={values.etapa_funil || "none"} onValueChange={(value) => setValues({ ...values, etapa_funil: value === "none" ? "" : value })}><SelectTrigger><SelectValue placeholder="Selecionar etapa" /></SelectTrigger><SelectContent><SelectItem value="none">Sem etapa</SelectItem>{FUNNEL_STAGES.map((stage) => <SelectItem key={stage.value} value={stage.value}>{stage.label}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Produto/oferta</Label><Select value={values.produto || "none"} onValueChange={(value) => setValues({ ...values, produto: value === "none" ? "" : value })}><SelectTrigger><SelectValue placeholder="Selecionar produto" /></SelectTrigger><SelectContent><SelectItem value="none">Geral</SelectItem>{products.map((product) => <SelectItem key={product.id} value={product.nome}>{product.nome}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Campanha</Label><Input value={values.campanha} onChange={(event) => setValues({ ...values, campanha: event.target.value })} placeholder="Ex.: Desafio de 7 dias" /></div>
              <div className="col-span-full space-y-1.5"><Label>Fonte/referência</Label><Input value={values.fonte} onChange={(event) => setValues({ ...values, fonte: event.target.value })} placeholder="Ex.: estudo, campanha ou ideia original" /></div>
            </div>
          </TabsContent>

          <TabsContent value="metricas" className="space-y-4 pt-3">
            <p className="text-sm text-muted-foreground">Depois de publicar, registre os resultados para comparar seus conteúdos.</p>
            <div className="grid grid-cols-2 gap-3">
              {([["alcance", "Alcance"], ["curtidas", "Curtidas"], ["comentarios", "Comentários"], ["salvamentos", "Salvamentos"]] as const).map(([key, label]) => (
                <div key={key} className="space-y-1.5"><Label>{label}</Label><Input type="number" min="0" value={values.metricas[key]} onChange={(event) => setValues({ ...values, metricas: { ...values.metricas, [key]: event.target.value } })} /></div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="historico" className="space-y-3 pt-3">
            <EditorialTools title={values.titulo} body={values.conteudo_corpo} format={values.tipo} editorial={values.editorial} onChange={editorialChange} view="history" />
            {item ? <>
              <div className="rounded-xl border p-3 text-sm"><p className="font-medium">Criado em</p><p className="text-muted-foreground">{new Date(item.created_at).toLocaleString("pt-BR")}</p></div>
              <div className="rounded-xl border p-3 text-sm"><p className="font-medium">Última alteração</p><p className="text-muted-foreground">{new Date(item.updated_at).toLocaleString("pt-BR")}</p></div>
              {history.slice().reverse().map((entry, index) => <div key={index} className="rounded-xl border p-3 text-sm"><p className="font-medium">Status: {String(entry.status ?? "Atualizado")}</p><p className="text-muted-foreground">{entry.data ? new Date(String(entry.data)).toLocaleString("pt-BR") : "Alteração salva"}</p></div>)}
            </> : <p className="text-sm text-muted-foreground">O histórico começa depois que você salvar a ideia.</p>}
          </TabsContent>
        </Tabs>
        <div className="flex items-center gap-2 border-t pt-3">
          {item && onDelete && <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Excluir"><Trash2 className="h-4 w-4" /></Button>}
          <div className="flex-1" />
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant="secondary" disabled={busy || !values.titulo.trim()} onClick={() => run(onSave)}>Salvar</Button>
          <Button disabled={busy || !values.titulo.trim()} onClick={() => run(onCreate)}>Criar conteúdo</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
