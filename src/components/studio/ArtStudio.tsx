import { useEffect, useMemo, useState } from "react";
import type { CarouselData, CarouselSlide, SlideTemplate } from "@/hooks/useCarouselGenerator";
import { CarouselSlideEditor } from "@/components/carousel/CarouselSlideEditor";
import { useAssets } from "@/hooks/useAssets";
import { resolveAssetUrl } from "@/hooks/usePrivateAssetUrl";
import { useBrand } from "@/contexts/BrandContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ArrowLeft, ChevronDown, Download, Loader2, Plus, Trash2, ChevronLeft, ChevronRight, Copy, Save, CalendarPlus, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { FONT_PAIRS, SLIDE_TEMPLATES, defaultTemplate, resolveFonts } from "@/lib/studio/options";

type Refine = (text: string, mode: "shorter" | "punchy" | "professional", index: number, field: "headline" | "subtexto" | "destaque") => Promise<string | null>;

interface Props {
  carousel: CarouselData;
  formatLabel: string;
  isStories: boolean;
  currentIndex: number;
  setCurrentIndex: (index: number) => void;
  updateSlide: (index: number, updates: Partial<CarouselSlide>) => void;
  setSlides: (slides: CarouselSlide[]) => void;
  addSlide: (afterIndex: number) => void;
  removeSlide: (index: number) => void;
  moveSlide: (index: number, direction: number) => void;
  onBack: () => void;
  onDownload: () => void;
  isDownloading: boolean;
  onRefine: Refine;
  onSave: () => void;
  onSchedule: () => void;
  onCopyCaption: () => void;
  onCaptionChange: (value: string) => void;
}

const ROLE_LABEL = (index: number, total: number) => index === 0 ? "Capa" : index === total - 1 ? "Fechamento" : "Conteúdo";

export function ArtStudio(props: Props) {
  const { carousel, currentIndex, setCurrentIndex, updateSlide, setSlides, isStories } = props;
  const { brand } = useBrand();
  const { assets, loading: loadingPhotos } = useAssets();
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const photos = useMemo(() => assets.filter((a) => a.tipo === "foto_profissional" || a.tipo === "foto_base"), [assets]);
  const slide = carousel.slides[currentIndex];
  const total = carousel.slides.length;

  useEffect(() => {
    let active = true;
    Promise.all(photos.map(async (a) => [a.id, await resolveAssetUrl(a.url, typeof a.metadata?.storagePath === "string" ? a.metadata.storagePath : undefined)] as const))
      .then((entries) => { if (active) setPhotoUrls(Object.fromEntries(entries)); });
    return () => { active = false; };
  }, [photos]);

  if (!slide) return null;
  const template = slide.template ?? defaultTemplate(!!slide.backgroundImageUrl, currentIndex);
  const applyAll = (updates: Partial<CarouselSlide>) => setSlides(carousel.slides.map((s) => ({ ...s, ...updates })));
  const tooLong = carousel.slides.some((s) => s.headline.length > 160 || (s.subtexto?.length ?? 0) > 430);
  const size = isStories ? "w-[216px] aspect-[9/16]" : "w-[272px] aspect-[4/5]";

  return <div className="flex h-screen flex-col bg-muted/40">
    <header className="flex flex-wrap items-center gap-3 border-b bg-background px-4 py-2.5">
      <Button variant="ghost" size="sm" onClick={props.onBack}><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Button>
      <Badge variant="secondary">{props.formatLabel}</Badge>
      <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{carousel.titulo}</h1>
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <span className="mr-1">Assinar com</span>
        {([["handle", "@Perfil"], ["logo", "Logo"], ["none", "Nada"]] as const).map(([value, label]) => <Button key={value} size="sm" variant={(slide.signature ?? "handle") === value ? "secondary" : "ghost"} onClick={() => applyAll({ signature: value })}>{label}</Button>)}
      </div>
      <Button variant="outline" size="sm" onClick={props.onSave}><Save className="mr-1 h-4 w-4" />Salvar</Button>
      <Button variant="outline" size="sm" onClick={props.onSchedule}><CalendarPlus className="mr-1 h-4 w-4" />Agendar</Button>
      <Button size="sm" onClick={props.onDownload} disabled={props.isDownloading}>{props.isDownloading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Download className="mr-1 h-4 w-4" />}Baixar {total} telas</Button>
    </header>

    <div className="flex min-h-0 flex-1">
      <main className="min-w-0 flex-1 overflow-y-auto p-6">
        <div className="flex gap-5 overflow-x-auto pb-4">
          {carousel.slides.map((s, i) => <div key={i} className="shrink-0">
            <div
              id={i === currentIndex ? "active-slide-container" : undefined}
              role="button" tabIndex={0} aria-label={`Selecionar tela ${i + 1}`}
              onClick={() => setCurrentIndex(i)} onKeyDown={(e) => e.key === "Enter" && setCurrentIndex(i)}
              className={cn("overflow-hidden rounded-md bg-background shadow-md ring-offset-2 transition", size, i === currentIndex ? "ring-2 ring-primary" : "opacity-90 hover:opacity-100")}
            >
              <CarouselSlideEditor slide={s} index={i} onUpdate={updateSlide} onRefine={i === currentIndex ? props.onRefine : undefined} readOnly={i !== currentIndex} />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{i + 1}</p>
          </div>)}
          <button onClick={() => props.addSlide(total - 1)} className={cn("flex shrink-0 flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed text-sm text-muted-foreground hover:bg-background", size)}><Plus className="h-5 w-5" />Nova tela</button>
        </div>
        {tooLong && <p className="mt-2 text-sm text-destructive">Uma tela tem texto grande demais para o modelo. Encurte o texto ou troque o modelo da tela no painel.</p>}

        <Collapsible className="mt-6">
          <CollapsibleTrigger className="flex items-center gap-1 text-sm font-medium"><ChevronDown className="h-4 w-4" />Outros estilos para este post</CollapsibleTrigger>
          <CollapsibleContent className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {SLIDE_TEMPLATES.map((t) => <button key={t.id} onClick={() => setSlides(carousel.slides.map((s) => ({ ...s, template: t.id })))} className="rounded-xl border bg-background p-3 text-left hover:border-primary">
              <div className="flex gap-1">{carousel.slides.slice(0, 3).map((s, i) => <div key={i} className="pointer-events-none aspect-[4/5] w-1/3 overflow-hidden rounded-sm"><div className="h-[340px] w-[272px] origin-top-left scale-[0.27]"><CarouselSlideEditor slide={{ ...s, template: t.id }} index={i} onUpdate={() => {}} readOnly /></div></div>)}</div>
              <p className="mt-2 font-medium">{t.label}</p><p className="text-xs text-muted-foreground">Montar o post neste estilo</p>
            </button>)}
          </CollapsibleContent>
        </Collapsible>

        <div className="mt-8 max-w-2xl space-y-2">
          <div className="flex items-center justify-between"><Label>Legenda</Label><Button size="sm" variant="ghost" onClick={props.onCopyCaption}><Copy className="mr-1 h-4 w-4" />Copiar</Button></div>
          <Textarea rows={6} value={carousel.legenda} onChange={(e) => props.onCaptionChange(e.target.value)} />
        </div>
      </main>

      <aside className="w-[360px] shrink-0 overflow-y-auto border-l bg-background p-5">
        <div className="flex items-baseline justify-between"><p className="font-semibold">Tela {currentIndex + 1} de {total} <span className="font-normal text-muted-foreground">{ROLE_LABEL(currentIndex, total)}</span></p></div>

        <section className="mt-4 space-y-2">
          <Label htmlFor="studio-headline">Título</Label>
          <Textarea id="studio-headline" rows={3} value={slide.headline} onChange={(e) => updateSlide(currentIndex, { headline: e.target.value })} />
          <Label htmlFor="studio-body">Texto</Label>
          <Textarea id="studio-body" rows={3} value={slide.subtexto ?? ""} onChange={(e) => updateSlide(currentIndex, { subtexto: e.target.value })} />
          <p className="text-xs text-muted-foreground">Você também pode clicar no texto da tela e editar direto.</p>
          <div className="flex flex-wrap gap-1 pt-1">
            <Button size="sm" variant="ghost" disabled={currentIndex === 0} onClick={() => props.moveSlide(currentIndex, -1)}><ChevronLeft className="mr-1 h-4 w-4" />Para trás</Button>
            <Button size="sm" variant="ghost" disabled={currentIndex === total - 1} onClick={() => props.moveSlide(currentIndex, 1)}>Para frente<ChevronRight className="ml-1 h-4 w-4" /></Button>
            <Button size="sm" variant="ghost" onClick={() => props.addSlide(currentIndex)}><Plus className="mr-1 h-4 w-4" />Nova depois</Button>
            <Button size="sm" variant="ghost" className="text-destructive" disabled={total <= 2} onClick={() => props.removeSlide(currentIndex)}><Trash2 className="mr-1 h-4 w-4" />Remover</Button>
          </div>
        </section>

        <section className="mt-6 space-y-2">
          <h3 className="font-semibold">Foto</h3>
          <div className="grid grid-cols-4 gap-2">
            <button onClick={() => updateSlide(currentIndex, { backgroundImageUrl: undefined })} className={cn("flex aspect-square flex-col items-center justify-center rounded-md border border-dashed text-[10px] text-muted-foreground", !slide.backgroundImageUrl && "ring-2 ring-primary")}><ImageOff className="mb-1 h-4 w-4" />Sem foto</button>
            {photos.map((p) => <button key={p.id} aria-label="Usar esta foto" onClick={() => updateSlide(currentIndex, { backgroundImageUrl: p.url, template: slide.template && !["minimal"].includes(slide.template) ? slide.template : currentIndex === 0 ? "manchete" : "caixa" })} className={cn("aspect-square overflow-hidden rounded-md bg-muted", slide.backgroundImageUrl === p.url && "ring-2 ring-primary")}>{photoUrls[p.id] && <img src={photoUrls[p.id]} alt="" className="h-full w-full object-cover" />}</button>)}
          </div>
          {!loadingPhotos && photos.length === 0 && <p className="text-xs text-muted-foreground">Nenhuma foto no acervo ainda. Envie suas fotos no Estúdio de Fotos.</p>}
          {photos.length > 0 && <Button size="sm" variant="ghost" onClick={() => applyAll({ backgroundImageUrl: slide.backgroundImageUrl })}>Usar esta foto em todas</Button>}
        </section>

        <section className="mt-6 space-y-2">
          <h3 className="font-semibold">Cores desta tela</h3>
          <div className="flex gap-2">{([["neutral", "Fundo claro", brand.background], ["primary", "Cor principal", brand.primary], ["secondary", "Cor secundária", brand.secondary]] as const).map(([role, label, color]) => <button key={role} title={label} aria-label={label} onClick={() => updateSlide(currentIndex, { paletteRole: role })} className={cn("h-9 w-9 rounded-full border", (slide.paletteRole ?? "neutral") === role && "ring-2 ring-primary ring-offset-2")} style={{ background: color }} />)}</div>
        </section>

        <section className="mt-6 space-y-2">
          <h3 className="font-semibold">Posição do texto</h3>
          <div className="flex gap-2">{([["top", "Em cima"], ["center", "No centro"], ["bottom", "Bem embaixo"]] as const).map(([value, label]) => <Button key={value} size="sm" variant={(slide.textPosition ?? "center") === value ? "default" : "outline"} onClick={() => updateSlide(currentIndex, { textPosition: value })}>{label}</Button>)}</div>
        </section>

        <section className="mt-6 space-y-2">
          <h3 className="font-semibold">Letras</h3>
          <div className="grid grid-cols-2 gap-2">{FONT_PAIRS.map((f) => { const fonts = resolveFonts(f.id, brand); const active = (slide.fontPair ?? "marca") === f.id; return <button key={f.id} onClick={() => applyAll({ fontPair: f.id })} className={cn("rounded-md border p-2 text-left", active && "border-primary ring-1 ring-primary")}><span className="block text-base font-bold" style={{ fontFamily: fonts.heading }}>Aa Título</span><span className="block text-xs text-muted-foreground" style={{ fontFamily: fonts.body }}>{f.label}</span></button>; })}</div>
          <p className="text-xs text-muted-foreground">A troca de letras vale para todas as telas.</p>
        </section>

        <section className="mt-6 space-y-2">
          <h3 className="font-semibold">Trocar o modelo desta tela</h3>
          <div className="grid grid-cols-3 gap-2">{SLIDE_TEMPLATES.map((t) => <button key={t.id} title={t.hint} onClick={() => updateSlide(currentIndex, { template: t.id as SlideTemplate })} className={cn("overflow-hidden rounded-md border text-left", template === t.id && "ring-2 ring-primary")}>
            <div className="pointer-events-none aspect-[4/5] w-full overflow-hidden"><div className="h-[340px] w-[272px] origin-top-left scale-[0.36]"><CarouselSlideEditor slide={{ ...slide, template: t.id }} index={currentIndex} onUpdate={() => {}} readOnly /></div></div>
            <p className="px-1.5 py-1 text-[11px]">{t.label}</p>
          </button>)}</div>
          <Button size="sm" variant="secondary" className="w-full" onClick={() => applyAll({ template, paletteRole: slide.paletteRole, textPosition: slide.textPosition })}>Aplicar este modelo a todas</Button>
        </section>
      </aside>
    </div>
  </div>;
}
