export interface PerfilBasico {
  user_id: string;
  full_name: string;
}

export interface OpcaoProfissional {
  id: string;
  name: string;
}

export function montarOpcoesProfissionais(
  equipe: readonly PerfilBasico[],
  responsavelIds: ReadonlyArray<string | null | undefined>,
  profiles: readonly PerfilBasico[],
): { professors: OpcaoProfissional[]; profileMap: Record<string, string> } {
  const profileMap: Record<string, string> = {};
  for (const p of profiles) {
    profileMap[p.user_id] = p.full_name;
  }
  for (const e of equipe) {
    if (!profileMap[e.user_id]) profileMap[e.user_id] = e.full_name;
  }

  const porId = new Map<string, string>();
  for (const e of equipe) {
    porId.set(e.user_id, e.full_name);
  }
  for (const rid of responsavelIds) {
    if (!rid || porId.has(rid)) continue;
    const nome = profileMap[rid];
    if (nome) porId.set(rid, nome);
  }

  const professors = Array.from(porId.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return { professors, profileMap };
}