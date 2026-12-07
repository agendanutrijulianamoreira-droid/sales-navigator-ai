import type { ContentFormat } from "@/hooks/useCarouselGenerator";
import type { ResearchSourceContext } from "@/types/research";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowRight, BookOpenCheck, Images, Image, Clapperboard, Loader2, PanelsTopLeft, X } from "lucide-react";

const FORMATS = [
  { value: "carousel", label: "Carrossel", icon: Images },
  { value: "single_post", label: "Post único", icon: Image },
  { value: "stories", label: "Stories", icon: PanelsTopLeft },
  { value: "reels_script", label: "Roteiro de Reels", icon: Clapperboard },
] as const;

interface ContentStartProps {
  topic: string;
  onTopicChange: (topic: string) => void;
  format: ContentFormat;
  onFormatChange: (format: ContentFormat) => void;
  isGenerating: boolean;
  onGenerate: () => Promise<void>;
  source: ResearchSourceContext | null;
  onRemoveSource: () => void;
}

export function ContentStart({ topic, onTopicChange, format, onFormatChange, isGenerating, onGenerate, source, onRemoveSource }: ContentStartProps) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 border-b pb-5">
        <p className="mb-2 text-sm font-medium text-primary">Estúdio de conteúdo</p>
        <h1 className="text-3xl font-semibold">Criar conteúdo</h1>
      </header>
      <form className="space-y-7" onSubmit={(event) => { event.preventDefault(); if (!isGenerating && topic.trim()) void onGenerate(); }}>
        <div className="space-y-3">
          <Label htmlFor="content-topic">Tema do post</Label>
          <Textarea id="content-topic" value={topic} onChange={(event) => onTopicChange(event.target.value)} disabled={isGenerating} placeholder="Ex.: Alimentação prática para uma rotina corrida" rows={4} className="resize-none text-base" required />
        </div>
        {source && (
          <div className="flex items-start gap-3 border-y py-3">
            <BookOpenCheck className="mt-1 h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{source.source}</p>
              <p className="text-sm font-medium">{source.title}</p>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label="Remover fonte" disabled={isGenerating} onClick={onRemoveSource}><X className="h-4 w-4" /></Button>
          </div>
        )}
        <fieldset className="space-y-3" disabled={isGenerating}>
          <legend className="text-sm font-medium">Formato</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FORMATS.map(({ value, label, icon: Icon }) => (
              <Button key={value} type="button" variant={format === value ? "default" : "outline"} aria-pressed={format === value} onClick={() => onFormatChange(value)} className="h-auto min-h-20 flex-col gap-2 whitespace-normal px-2 py-3">
                <Icon className="h-5 w-5" />
                <span className="text-sm">{label}</span>
              </Button>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end border-t pt-5">
          <Button type="submit" size="lg" disabled={isGenerating || !topic.trim()} className="w-full gap-2 sm:w-auto">
            {isGenerating ? <><Loader2 className="h-4 w-4 animate-spin" /><span role="status">Montando conteúdo…</span></> : <>{format === "reels_script" ? "Criar roteiro" : "Criar conteúdo e arte"}<ArrowRight className="h-4 w-4" /></>}
          </Button>
        </div>
      </form>
    </main>
  );
}