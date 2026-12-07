import type { SlideTemplate } from "@/hooks/useCarouselGenerator";

export const SLIDE_TEMPLATES: { id: SlideTemplate; label: string; hint: string }[] = [
  { id: "manchete", label: "Manchete", hint: "Foto inteira e título grande" },
  { id: "caixa", label: "Caixa", hint: "Texto em moldura sobre a foto" },
  { id: "dividido", label: "Dividido", hint: "Foto em cima, texto embaixo" },
  { id: "cartao", label: "Cartão", hint: "Cartão claro sobre a cor" },
  { id: "minimal", label: "Minimal", hint: "Só texto, sem foto" },
];

export const FONT_PAIRS: { id: string; label: string; heading?: string; body?: string }[] = [
  { id: "marca", label: "Fontes da marca" },
  { id: "classica", label: "Clássica", heading: "Playfair Display", body: "Lora" },
  { id: "editorial", label: "Editorial", heading: "DM Serif Display", body: "Inter" },
  { id: "moderna", label: "Moderna", heading: "Montserrat", body: "Inter" },
  { id: "amigavel", label: "Amigável", heading: "Poppins", body: "Poppins" },
  { id: "elegante", label: "Elegante", heading: "Libre Baskerville", body: "Lora" },
];

export const resolveFonts = (pairId: string | undefined, brand: { fontHeading: string; fontBody: string }) => {
  const pair = FONT_PAIRS.find((item) => item.id === pairId);
  return { heading: pair?.heading ?? brand.fontHeading, body: pair?.body ?? brand.fontBody };
};

/** Default template per slide: photo slides open as headline, others as card. */
export const defaultTemplate = (hasPhoto: boolean, index: number): SlideTemplate =>
  hasPhoto ? (index === 0 ? "manchete" : "caixa") : index === 0 ? "cartao" : "minimal";
