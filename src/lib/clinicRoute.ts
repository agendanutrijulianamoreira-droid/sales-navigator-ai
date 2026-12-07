export type ClinicRouteStep = {
  key: string;
  section: string;
  question: string;
};

/** Questions of the clinic route, answered in the Central da Marca. */
export const CLINIC_ROUTE_STEPS: ClinicRouteStep[] = [
  { key: "nome", section: "Identidade", question: "Qual é o seu nome profissional?" },
  { key: "titulo_profissional", section: "Identidade", question: "Como você se apresenta (ex.: Nutricionista Saúde da Mulher)?" },
  { key: "registro_profissional", section: "Identidade", question: "Qual é o seu registro profissional (CRN)?" },
  { key: "instagram_handle", section: "Identidade", question: "Qual é o @ do seu Instagram?" },
  { key: "experiencias_marcantes", section: "Sua história", question: "Que história sua conecta você ao seu nicho?" },
  { key: "nicho", section: "Posicionamento", question: "Qual é o seu nicho?" },
  { key: "sub_nicho", section: "Posicionamento", question: "Qual é o seu sub-nicho?" },
  { key: "persona_ideal", section: "Público", question: "Quem é a paciente ideal do seu consultório?" },
  { key: "dor_principal", section: "Público", question: "Qual é a maior dor dessa paciente?" },
  { key: "desejo_principal", section: "Público", question: "O que ela mais deseja?" },
  { key: "objecoes", section: "Público", question: "Quais objeções ela tem antes de marcar consulta?" },
  { key: "inimigo_comum", section: "Público", question: "Qual é o inimigo comum que você combate?" },
  { key: "nome_metodo", section: "Método", question: "Qual é o nome do seu método de atendimento?" },
  { key: "mecanismo_unico", section: "Método", question: "O que torna o seu atendimento único?" },
  { key: "promessa_principal", section: "Método", question: "Qual é a sua promessa principal?" },
  { key: "problema_90_dias", section: "Método", question: "Que problema você resolve em 90 dias?" },
  { key: "tom_voz", section: "Tom de voz", question: "Como você fala com as pacientes?" },
  { key: "termos_proibidos", section: "Tom de voz", question: "Que palavras a IA nunca deve usar?" },
  { key: "brand_primary_color", section: "Marca visual", question: "Quais são as cores da sua marca?" },
  { key: "brand_logo_url", section: "Marca visual", question: "Envie a sua logo." },
];

export function getClinicRouteProgress(profile: Record<string, unknown> | null | undefined) {
  const missing = CLINIC_ROUTE_STEPS.filter((step) => {
    const value = profile?.[step.key];
    return typeof value !== "string" || value.trim() === "";
  });
  const total = CLINIC_ROUTE_STEPS.length;
  const completed = total - missing.length;
  return {
    total,
    completed,
    percent: Math.round((completed / total) * 100),
    done: missing.length === 0,
    next: missing[0] ?? null,
    missing,
  };
}
