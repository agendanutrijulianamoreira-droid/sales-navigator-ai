import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Copy, Loader2, Sparkles, ShieldCheck, ExternalLink, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import { appendCta, hasCta, reviewIsCurrent, reviewSchema, sourceSchema, type Editorial, type EditorialSource } from "@/lib/postEditorial";
import { FORMATS, type FormatKey } from "./formats";

interface Props { title: string; body: string; format: FormatKey; editorial: Editorial; onChange: (body: string, format: FormatKey, editorial: Editorial) => void; view: "text" | "review" | "history"; }
export function EditorialTools({ title, body, format, editorial, onChange, view }: Props) {
  const [instruction, setInstruction] = useState("");
  const [target, setTarget] = useState<FormatKey>("reels");
  const [busy, setBusy] = useState(false);
  const [sources, setSources] = useState<EditorialSource[]>([]);
  const [loading, setLoading] = useState(false);
  const [sourceError, setSourceError] = useState(false);
  useEffect(() => {
    if (view !== "review") return;
    let active = true; setLoading(true); setSourceError(false);
    supabase.from("research_items").select("id,title,summary,source,url").eq("type", "article").order("fetched_at", { ascending: false }).limit(60).then(({ data, error }) => {
      if (!active) return;
      if (error) setSourceError(true);
      const parsed = z.array(sourceSchema).safeParse(data ?? []);
      setSources(parsed.success ? parsed.data : []); setLoading(false);
    });
    return () => { active = false; };
  }, [view]);
  const archive = (action: string): Editorial => ({ ...editorial, versions: [...editorial.versions, { body, format, action, date: new Date().toISOString() }].slice(-30), review: null });
  const request = async (mode: "rewrite" | "convert" | "review", adjustment = instruction) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("refine-post-draft", { body: { mode, instruction: adjustment, targetFormat: target, sourceIds: editorial.sourceIds, draft: { titulo: title, conteudo_corpo: body, tipo: format } } });
      if (error || data?.error) throw new Error(data?.error || "Falha na revisão");
      if (mode === "review") {
        const review = reviewSchema.parse({ ...data, reviewedText: body });
        onChange(body, format, { ...editorial, review });
      } else {
        const result = z.object({ body: z.string().min(1) }).parse(data);
        onChange(result.body, mode === "convert" ? target : format, archive(mode === "convert" ? "Conversão" : "Reescrita"));
      }
      toast.success(mode === "review" ? "Revisão assistida concluída" : "Nova versão pronta — salve o post");
    } catch { toast.error("Não foi possível concluir. Seu texto foi preservado."); } finally { setBusy(false); }
  };
  if (view === "history") return <div className="space-y-3">{editorial.versions.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma versão anterior.</p> : editorial.versions.slice().reverse().map((version, i) => <div key={`${version.date}-${i}`} className="border-b pb-4"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium">{version.action} · {new Date(version.date).toLocaleString("pt-BR")}</p><Button variant="outline" size="sm" onClick={() => onChange(version.body, version.format as FormatKey, archive("Restauração"))}><RotateCcw className="mr-2 h-4 w-4" />Restaurar</Button></div><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{version.body}</p></div>)}</div>;
  if (view === "review") return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="flex items-center gap-2 font-medium"><ShieldCheck className="h-5 w-5 text-primary" />Revisão ética e científica</h3><Button disabled={busy || !body.trim() || !title.trim()} onClick={() => request("review")}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}Conferir com IA</Button></div>
    <p className="text-sm text-muted-foreground">Revisão assistida, não certificação do CFN/CRN; a aprovação final é sua.</p>
    <Label>Fontes do Research Hub</Label>
    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : sourceError ? <p className="text-sm text-destructive">Não foi possível carregar as fontes.</p> : sources.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum artigo no acervo. Atualize as fontes no Research Hub.</p> : <div className="max-h-52 space-y-3 overflow-y-auto border-b pb-3">{sources.map(source => <div key={source.id} className="flex items-start gap-2"><Checkbox aria-label={source.title} checked={editorial.sourceIds.includes(source.id)} disabled={!editorial.sourceIds.includes(source.id) && editorial.sourceIds.length >= 8} onCheckedChange={checked => onChange(body, format, { ...editorial, review: null, sourceIds: checked ? [...editorial.sourceIds, source.id] : editorial.sourceIds.filter(id => id !== source.id) })} /><span className="min-w-0 flex-1 text-sm">{source.title}<span className="block text-xs text-muted-foreground">{source.source}</span></span><a href={source.url} target="_blank" rel="noreferrer" aria-label={`Abrir fonte: ${source.title}`} className="text-primary"><ExternalLink className="h-4 w-4" /></a></div>)}</div>}
    {editorial.review && <div className="space-y-3">
      {!reviewIsCurrent(editorial.review, body) && <p className="text-sm text-destructive">O texto mudou; faça uma nova revisão.</p>}
      <p className="text-xs text-muted-foreground">Conferido em {new Date(editorial.review.checkedAt).toLocaleString("pt-BR")}</p>
      {editorial.review.alerts.length ? editorial.review.alerts.map((alert, i) => <p key={i} className="text-sm text-destructive">{alert}</p>) : <p className="text-sm">Nenhum alerta identificado pela IA; isso não garante conformidade.</p>}
      {editorial.review.claims.map((claim, i) => <div key={i} className="border-b pb-3"><p className="text-sm font-medium">{claim.text}</p><p className="text-xs text-muted-foreground">{claim.assessment === "supported" ? "Compatível com o resumo — conferir artigo completo" : claim.assessment === "unsupported" ? "Sem suporte nas fontes selecionadas" : "Precisa de conferência profissional"}</p>{editorial.review?.sources.filter(s => claim.sourceIds.includes(s.id)).map(s => <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="mt-1 block text-sm text-primary underline">{s.title}</a>)}</div>)}
    </div>}
  </div>;
  return <div className="space-y-5">
    <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span className={body.length > 2200 ? "text-destructive" : ""}>{body.length} / 2.200 caracteres</span><span>{(body.match(/#[\p{L}\p{N}_]+/gu) ?? []).length} hashtags</span><Button variant="ghost" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(body); toast.success("Legenda copiada"); } catch { toast.error("Não foi possível copiar"); } }}><Copy className="mr-2 h-4 w-4" />Copiar</Button></div>
    {body.trim() && !hasCta(body) && <div className="flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground">Sem chamada final.</span><Button variant="outline" size="sm" onClick={() => onChange(appendCta(body), format, archive("CTA adicionado"))}>Adicionar CTA</Button></div>}
    <details className="border-b pb-4"><summary className="cursor-pointer text-sm font-medium">Acessibilidade e palavras-chave</summary><div className="mt-3 space-y-3"><Label htmlFor="alt-text">Descrição da imagem</Label><Textarea id="alt-text" value={editorial.altText} onChange={e => onChange(body, format, { ...editorial, altText: e.target.value })} /><Label htmlFor="post-keywords">Palavras-chave</Label><Input id="post-keywords" value={editorial.keywords} onChange={e => onChange(body, format, { ...editorial, keywords: e.target.value })} /></div></details>
    <div className="space-y-3 border-b pb-4"><h3 className="font-medium">Reescrever com IA</h3><div className="flex flex-wrap gap-2">{["Mais emoção", "Mais profundidade", "Mais curto"].map(label => <Button key={label} variant="outline" size="sm" disabled={busy || !body.trim() || !title.trim()} onClick={() => request("rewrite", label)}>{label}</Button>)}</div><Textarea maxLength={500} value={instruction} onChange={e => setInstruction(e.target.value)} placeholder="Ajuste desejado" /><Button disabled={busy || !body.trim() || !title.trim()} onClick={() => request("rewrite")}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}Reescrever</Button></div>
    <div className="space-y-3"><h3 className="font-medium">Converter formato</h3><div className="flex gap-2"><Select value={target} onValueChange={v => setTarget(v as FormatKey)}><SelectTrigger className="min-w-0 flex-1"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(FORMATS).map(([key, value]) => <SelectItem key={key} value={key}>{value.label}</SelectItem>)}</SelectContent></Select><Button variant="outline" disabled={busy || !body.trim() || !title.trim() || target === format} onClick={() => request("convert")}>Converter</Button></div></div>
  </div>;
}