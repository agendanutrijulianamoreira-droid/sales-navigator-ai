import { useRef, useEffect, useState } from "react";
import type { CarouselSlide } from "@/hooks/useCarouselGenerator";
import { useBrand } from "@/contexts/BrandContext";
import { useProfile } from "@/hooks/useProfile";
import { usePrivateAssetUrl } from "@/hooks/usePrivateAssetUrl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Loader2, Wand2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface Props {
  slide: CarouselSlide; index: number;
  onUpdate: (index: number, updates: Partial<CarouselSlide>) => void;
  onSelectBackground?: () => void;
  onRefine?: (text: string, mode: "shorter" | "punchy" | "professional", index: number, field: "headline" | "subtexto" | "destaque") => Promise<string | null>;
}
export function CarouselSlideEditor({ slide, index, onUpdate, onRefine }: Props) {
  const { brand } = useBrand();
  const { profile } = useProfile();
  const backgroundUrl = usePrivateAssetUrl(slide.backgroundImageUrl);
  const logoUrl = usePrivateAssetUrl(profile?.brand_logo_url ?? undefined);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subtextoRef = useRef<HTMLDivElement>(null);
  const destaqueRef = useRef<HTMLDivElement>(null);
  const [refining, setRefining] = useState(false);
  useEffect(() => {
    const clean = (text: string) => text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1");
    if (headlineRef.current) headlineRef.current.innerText = clean(slide.headline);
    if (subtextoRef.current) subtextoRef.current.innerText = clean(slide.subtexto ?? "");
    if (destaqueRef.current) destaqueRef.current.innerText = clean(slide.destaque ?? "");
  }, [slide.headline, slide.subtexto, slide.destaque, index]);
  const blur = () => onUpdate(index, { headline: headlineRef.current?.innerText ?? "", subtexto: subtextoRef.current?.innerText ?? "", destaque: destaqueRef.current?.innerText ?? "" });
  const refine = async (mode: "shorter" | "punchy" | "professional") => {
    setRefining(true);
    try { await onRefine?.(headlineRef.current?.innerText ?? slide.headline, mode, index, "headline"); } finally { setRefining(false); }
  };
  return <div className={cn("editor-slide relative h-full w-full overflow-hidden", `editor-palette-${slide.paletteRole ?? "neutral"}`, slide.backgroundImageUrl && "editor-with-photo")}>
    {backgroundUrl && <><img src={backgroundUrl} alt="" className="absolute inset-0 h-full w-full object-cover" /><div className="editor-photo-shade absolute inset-0" /></>}
    <div className={cn("relative z-10 flex h-full flex-col px-7 py-10", slide.textPosition === "top" ? "justify-start" : slide.textPosition === "bottom" ? "justify-end" : "justify-center", slide.layout === "topicos" ? "text-left" : "text-center")}>
      <div ref={destaqueRef} contentEditable suppressContentEditableWarning onBlur={blur} aria-label="Destaque do slide" className="editor-highlight mb-3 whitespace-pre-wrap break-words text-sm font-semibold outline-none" style={{ fontFamily: brand.fontBody }} />
      <h2 ref={headlineRef} contentEditable suppressContentEditableWarning onBlur={blur} aria-label="Título do slide" className={cn("editor-heading whitespace-pre-wrap break-words font-bold outline-none", slide.layout === "topicos" && "border-b pb-4", slide.headline.length > 110 ? "text-xl leading-snug" : "text-2xl leading-tight")} style={{ fontFamily: brand.fontHeading }} />
      <div ref={subtextoRef} contentEditable suppressContentEditableWarning onBlur={blur} aria-label="Texto do slide" className="editor-body mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed outline-none" style={{ fontFamily: brand.fontBody }} />
    </div>
    <div data-export-exclude className="absolute right-2 top-2 z-20 opacity-0 focus-within:opacity-100 hover:opacity-100"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary" size="icon" aria-label="Refinar título" disabled={refining}>{refining ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}</Button></DropdownMenuTrigger><DropdownMenuContent>{([['shorter', 'Encurtar'], ['punchy', 'Mais impacto'], ['professional', 'Profissional']] as const).map(([mode, label]) => <DropdownMenuItem key={mode} onClick={() => refine(mode)}>{label}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu></div>
    <div className="editor-body absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between gap-2 text-[10px]">
      {slide.signature === "logo" && logoUrl ? <img src={logoUrl} alt="Logo" className="h-6 max-w-24 object-contain" /> : slide.signature !== "none" ? <span className="truncate">{profile?.instagram_handle ? `@${profile.instagram_handle.replace(/^@/, "")}` : profile?.nome}</span> : <span />}
      <span>{slide.numero}</span>
    </div>
  </div>;
}
