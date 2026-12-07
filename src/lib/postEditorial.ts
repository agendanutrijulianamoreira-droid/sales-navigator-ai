import { z } from "zod";

export const sourceSchema = z.object({ id: z.string(), title: z.string(), summary: z.string(), source: z.string(), url: z.string() });
export const reviewSchema = z.object({ alerts: z.array(z.string()), claims: z.array(z.object({ text: z.string(), sourceIds: z.array(z.string()), assessment: z.enum(["supported", "needs_review", "unsupported"]) })), sources: z.array(sourceSchema), checkedAt: z.string(), reviewedText: z.string() });
export const editorialSchema = z.object({
  altText: z.string().default(""), keywords: z.string().default(""),
  sourceIds: z.array(z.string()).default([]), review: reviewSchema.nullable().default(null),
  versions: z.array(z.object({ body: z.string(), format: z.string(), date: z.string(), action: z.string() })).default([]),
});
export type Editorial = z.infer<typeof editorialSchema>;
export type EditorialSource = z.infer<typeof sourceSchema>;
export const emptyEditorial = (): Editorial => ({ altText: "", keywords: "", sourceIds: [], review: null, versions: [] });
export function readEditorial(value: unknown): Editorial { const parsed = editorialSchema.safeParse(value); return parsed.success ? parsed.data : emptyEditorial(); }
export function appendCta(text: string) { return `${text.trim()}\n\nSalve este post para consultar depois e compartilhe com quem precisa.`; }
export function hasCta(text: string) { return /\b(salve|compartilhe|comente|agende|envie|acesse|clique|mande)\b/i.test(text.replace(/#[\p{L}\p{N}_]+/gu, "").trim().split(/\n/).filter(Boolean).slice(-2).join(" ")); }
export function reviewIsCurrent(review: Editorial["review"], body: string) { return Boolean(review && review.reviewedText === body); }