import { Images, Clapperboard, Image as ImageIcon, CircleDot, type LucideIcon } from "lucide-react";

export type FormatKey = "carrossel" | "reels" | "post_unico" | "stories";

export const FORMATS: Record<FormatKey, { label: string; icon: LucideIcon; token: string }> = {
  carrossel: { label: "Carrossel", icon: Images, token: "--fmt-carrossel" },
  reels: { label: "Reels", icon: Clapperboard, token: "--fmt-reels" },
  post_unico: { label: "Post", icon: ImageIcon, token: "--fmt-post" },
  stories: { label: "Stories", icon: CircleDot, token: "--fmt-stories" },
};

export const getFormat = (tipo: string) =>
  FORMATS[(tipo === "levantada" ? "stories" : tipo) as FormatKey] ?? FORMATS.post_unico;

export const STATUSES = [
  { value: "rascunho", label: "Gerado" },
  { value: "em_aprovacao", label: "Em revisão" },
  { value: "aprovado", label: "Aprovado" },
  { value: "agendado", label: "Agendado" },
  { value: "publicado", label: "Publicado" },
  { value: "arquivado", label: "Não foi ao ar" },
] as const;

export const normalizeStatus = (status: string | null) => {
  if (status === "em_revisao") return "em_aprovacao";
  if (["planejado", "criado", "producao", "pronto"].includes(status ?? "")) return "rascunho";
  return STATUSES.some((item) => item.value === status) ? status! : "rascunho";
};

export const statusLabel = (status: string | null) =>
  STATUSES.find((item) => item.value === normalizeStatus(status))?.label ?? "Gerado";

export const FUNNEL_STAGES = [
  { value: "atrair", label: "Atrair", description: "Alcance e descoberta" },
  { value: "aquecer", label: "Aquecer", description: "Relação e identificação" },
  { value: "provar", label: "Provar", description: "Autoridade e evidências" },
  { value: "converter", label: "Converter", description: "Oferta e próximos passos" },
  { value: "fidelizar", label: "Fidelizar", description: "Clientes e comunidade" },
] as const;

export const normalizeFunnel = (stage: string | null | undefined) => {
  const value = stage?.trim().toLowerCase() ?? "";
  if (value === "nutrir") return "aquecer";
  if (value === "reter") return "fidelizar";
  return FUNNEL_STAGES.some((item) => item.value === value) ? value : "sem_etapa";
};

export const funnelLabel = (stage: string | null | undefined) =>
  FUNNEL_STAGES.find((item) => item.value === normalizeFunnel(stage))?.label ?? "Sem etapa";

export const toISO = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
