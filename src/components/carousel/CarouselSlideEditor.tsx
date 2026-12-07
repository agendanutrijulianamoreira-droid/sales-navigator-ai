import { useRef, useEffect, useState } from "react";
import type { CarouselSlide } from "@/hooks/useCarouselGenerator";
import { useBrand } from "@/contexts/BrandContext";
import { useProfile } from "@/hooks/useProfile";
import { usePrivateAssetUrl } from "@/hooks/usePrivateAssetUrl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Loader2, Wand2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { defaultTemplate, resolveFonts } from "@/lib/studio/options";

interface Props {
  slide: CarouselSlide; index: number;
  onUpdate: (index: number, updates: Partial<CarouselSlide>) => void;
  onSelectBackground?: () => void;
  onRefine?: (text: string, mode: "shorter" | "punchy" | "professional", index: number, field: "headline" | "subtexto" | "destaque") => Promise<string | null>;
  readOnly?: boolean;
}
export function CarouselSlideEditor({ slide, index, onUpdate, onRefine, readOnly }: Props) {
  const { brand } = useBrand();
  const { profile } = useProfile();
  const backgroundUrl = usePrivateAssetUrl(slide.backgroundImageUrl);
  const logoUrl = usePrivateAssetUrl(profile?.brand_logo_url ?? undefined);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subtextoRef = useRef<HTMLDivElement>(null);
  const destaqueRef = useRef<HTMLDivElement>(null);
  const [refining, setRefining] = useState(false);
  const template = slide.template ?? defaultTemplate(!!slide.backgroundImageUrl, index);
  const fonts = resolveFonts(slide.fontPair, brand);
  const photo = template !== "minimal" && template !== "cartao" ? backgroundUrl : undefined;
  useEffect(() => {
    const clean = (text: string) => text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1");
    if (headlineRef.current) headlineRef.current.innerText = clean(slide.headline);
    if (subtextoRef.current) subtextoRef.current.innerText = clean(slide.subtexto ?? "");
    if (destaqueRef.current) destaqueRef.current.innerText = clean(slide.destaque ?? "");
  }, [slide.headline, slide.subtexto, slide.destaque, index, template]);
  const blur = () => onUpdate(index, { headline: headlineRef.current?.innerText ?? "", subtexto: subtextoRef.current?.innerText ?? "", destaque: destaqueRef.current?.innerText ?? "" });
  const refine = async (mode: "shorter" | "punchy" | "professional") => {
    setRefining(true);
    try { await onRefine?.(headlineRef.current?.innerText ?? slide.headline, mode, index, "headline"); } finally { setRefining(false); }
  };
  const editable = !readOnly;
  const justify = slide.textPosition === "top" ? "justify-start" : slide.textPosition === "bottom" ? "justify-end" : "justify-center";
  const big = template === "manchete";
  const textBlock = <div className={cn("flex flex-col", slide.layout === "topicos" || template === "minimal" ? "text-left" : "text-center")}>
    <div ref={destaqueRef} contentEditable={editable} suppressContentEditableWarning onBlur={blur} aria-label="Destaque do slide" className="editor-highlight mb-2 whitespace-pre-wrap break-words text-xs font-semibold uppercase tracking-wide outline-none empty:hidden" style={{ fontFamily: fonts.body }} />
    <h2 ref={headlineRef} contentEditable={editable} suppressContentEditableWarning onBlur={blur} aria-label="Título do slide" className={cn("editor-heading whitespace-pre-wrap break-words font-bold outline-none", big ? (slide.headline.length > 90 ? "text-2xl leading-tight" : "text-[1.9rem] leading-[1.05]") : slide.headline.length > 110 ? "text-lg leading-snug" : "text-xl leading-tight")} style={{ fontFamily: fonts.heading }} />
    <div ref={subtextoRef} contentEditable={editable} suppressContentEditableWarning onBlur={blur} aria-label="Texto do slide" className="editor-body mt-3 whitespace-pre-wrap break-words text-[13px] leading-relaxed outline-none empty:hidden" style={{ fontFamily: fonts.body }} />
  </div>;
  return <div className={cn("editor-slide relative h-full w-full overflow-hidden", `editor-palette-${slide.paletteRole ?? "neutral"}`, photo && template !== "dividido" && "editor-with-photo")}>
    {template === "dividido" ? <>
      <div className="absolute inset-x-0 top-0 h-[55%] bg-muted">{backgroundUrl && <img src={backgroundUrl} alt="" className="h-full w-full object-cover" />}</div>
      <div className="tpl-split-panel absolute inset-x-0 bottom-0 flex h-[45%] flex-col justify-center px-6 pb-8 pt-4">{textBlock}</div>
    </> : <>
      {photo && <><img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" /><div className="editor-photo-shade absolute inset-0" /></>}
      <div className={cn("relative z-10 flex h-full flex-col px-6 py-10", justify)}>
        {template === "caixa" ? <div className="tpl-card-box rounded-sm p-4">{textBlock}</div>
          : template === "cartao" ? <div className="tpl-card-solid rounded-xl p-5 shadow-lg">{backgroundUrl && <img src={backgroundUrl} alt="" className="mx-auto mb-3 h-14 w-14 rounded-full object-cover" />}{textBlock}</div>
          : textBlock}
      </div>
    </>}
    {editable && onRefine && <div data-export-exclude className="absolute right-2 top-2 z-20 opacity-0 focus-within:opacity-100 hover:opacity-100"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary" size="icon" aria-label="Refinar título" disabled={refining}>{refining ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}</Button></DropdownMenuTrigger><DropdownMenuContent>{([['shorter', 'Encurtar'], ['punchy', 'Mais impacto'], ['professional', 'Profissional']] as const).map(([mode, label]) => <DropdownMenuItem key={mode} onClick={() => refine(mode)}>{label}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu></div>}
    <div className={cn("absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between gap-2 text-[10px]", template === "dividido" ? "editor-body" : "editor-body")} style={{ fontFamily: fonts.body }}>
      {slide.signature === "logo" && logoUrl ? <img src={logoUrl} alt="Logo" className="h-6 max-w-24 object-contain" /> : slide.signature !== "none" ? <span className="truncate">{profile?.instagram_handle ? `@${profile.instagram_handle.replace(/^@/, "")}` : profile?.nome}</span> : <span />}
      <span>{slide.numero}</span>
    </div>
  </div>;
}
