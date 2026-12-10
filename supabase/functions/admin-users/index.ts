import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { ehEquipe, ultimoTotpDoToken, validarRemocaoPropria, validarResetMfa } from "./mfa-regras.ts";
import { COLUNAS_VINCULO, excluirUsuarioSeguro } from "./excluir-regras.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const ROLES = ["admin", "coordenador", "professor", "nutricionista", "fisioterapeuta"] as const;

const CreateSchema = z.object({
  action: z.literal("create"),
  email: z.string().email(),
  password: z.string().min(6).max(72),
  full_name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(40).optional().nullable(),
  specialty: z.string().trim().max(120).optional().nullable(),
  cpf: z.string().trim().max(14).optional().nullable(),
  pis_pasep: z.string().trim().max(14).optional().nullable(),
  role: z.enum(ROLES).optional().nullable(),
});

const UpdateSchema = z.object({
  action: z.literal("update"),
  user_id: z.string().uuid(),
  email: z.string().email().optional().nullable(),
  password: z.string().min(6).max(72).optional().nullable(),
  full_name: z.string().trim().min(1).max(120).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  specialty: z.string().trim().max(120).optional().nullable(),
  cpf: z.string().trim().max(14).optional().nullable(),
  pis_pasep: z.string().trim().max(14).optional().nullable(),
});

const DeleteSchema = z.object({
  action: z.literal("delete"),
  user_id: z.string().uuid(),
});

const ListEmailsSchema = z.object({ action: z.literal("list-emails") });
const DeactivateSchema = z.object({ action: z.literal("deactivate"), user_id: z.string().uuid() });
const ReactivateSchema = z.object({ action: z.literal("reactivate"), user_id: z.string().uuid() });
const SendResetSchema = z.object({
  action: z.literal("send-reset"),
  user_id: z.string().uuid(),
  redirect_to: z.string().url().max(300),
});

const ALLOWED_HOSTS = [/^(www\.)?soufortem\.com\.br$/, /^[a-z0-9-]+\.lovable\.app$/, /^[a-z0-9-]+\.lovableproject\.com$/, /^localhost$/];
function redirectValido(u: string) {
  try {
    const url = new URL(u);
    return url.pathname === "/redefinir-senha" && ALLOWED_HOSTS.some((r) => r.test(url.hostname));
  } catch { return false; }
}

async function ultimoAdminAtivo(admin: ReturnType<typeof createClient>, targetId: string) {
  const { data: admins } = await admin.from("user_roles").select("user_id").eq("role", "admin");
  const ids = [...new Set((admins ?? []).map((a: any) => a.user_id as string))].filter((id) => id !== targetId);
  if (ids.length === 0) return true;
  const { data: inativos } = await admin.from("profiles").select("user_id").in("user_id", ids).eq("ativo", false);
  const inat = new Set((inativos ?? []).map((p: any) => p.user_id));
  return ids.every((id) => inat.has(id));
}

const ListMfaSchema = z.object({ action: z.literal("list-mfa") });
const ResetMfaSchema = z.object({ action: z.literal("reset-mfa"), user_id: z.string().uuid() });
const RemoveOwnMfaSchema = z.object({ action: z.literal("remove-own-mfa"), factor_id: z.string().uuid() });
const LinkAlunoSchema = z.object({
  action: z.literal("link-aluno"),
  user_id: z.string().uuid(),
  aluno_id: z.string().uuid(),
});

const BodySchema = z.discriminatedUnion("action", [
  ListMfaSchema,
  ResetMfaSchema,
  RemoveOwnMfaSchema,
  LinkAlunoSchema,
  CreateSchema,
  UpdateSchema,
  DeleteSchema,
  ListEmailsSchema,
  DeactivateSchema,
  ReactivateSchema,
  SendResetSchema,
]);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await userClient.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims) return json({ error: "Unauthorized" }, 401);
    const callerId = claimsData.claims.sub as string;

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: isAdminData, error: isAdminErr } = await admin.rpc("is_admin", { _user_id: callerId });
    if (isAdminErr) return json({ error: isAdminErr.message }, 500);

    const raw = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
    const body = parsed.data;

    // list-mfa: admin ou coordenador (só leitura do status 2FA da equipe).
    if (body.action === "list-mfa") {
      let podeVer = !!isAdminData;
      if (!podeVer) {
        const { data: coord } = await admin.rpc("has_role", { _user_id: callerId, _role: "coordenador" });
        podeVer = !!coord;
      }
      if (!podeVer) return json({ error: "Forbidden" }, 403);
      const { data: roles, error: rErr } = await admin.from("user_roles").select("user_id, role");
      if (rErr) return json({ error: rErr.message }, 500);
      const porUsuario = new Map<string, string[]>();
      for (const r of (roles ?? []) as { user_id: string; role: string }[]) {
        porUsuario.set(r.user_id, [...(porUsuario.get(r.user_id) ?? []), r.role]);
      }
      const equipe = [...porUsuario.entries()].filter(([, rs]) => ehEquipe(rs)).map(([id]) => id);
      const status: { user_id: string; verificados: number }[] = [];
      for (const id of equipe) {
        const { data, error } = await admin.auth.admin.mfa.listFactors({ userId: id });
        if (error) return json({ error: error.message }, 500);
        status.push({ user_id: id, verificados: (data?.factors ?? []).filter((f) => f.status === "verified").length });
      }
      return json({ status });
    }

    // remove-own-mfa: qualquer pessoa da equipe exclui um dos PRÓPRIOS aparelhos (nunca o último).
    if (body.action === "remove-own-mfa") {
      const claims = claimsData.claims as Record<string, unknown>;
      const { data: cRoles, error: cErr } = await admin.from("user_roles").select("role").eq("user_id", callerId);
      if (cErr) return json({ error: cErr.message }, 500);
      const { data: lf, error: lErr } = await admin.auth.admin.mfa.listFactors({ userId: callerId });
      if (lErr) return json({ error: lErr.message }, 500);
      const fatores = (lf?.factors ?? []).map((f) => ({
        id: f.id, status: f.status, last_challenged_at: (f as { last_challenged_at?: string | null }).last_challenged_at ?? null,
      }));
      const motivo = validarRemocaoPropria({
        aal: typeof claims.aal === "string" ? claims.aal : null,
        callerRoles: ((cRoles ?? []) as { role: string }[]).map((r) => r.role),
        fatores,
        factorId: body.factor_id,
        ultimoTotpMs: ultimoTotpDoToken(claims.amr),
        agoraMs: Date.now(),
      });
      if (motivo) return json({ error: motivo }, 403);
      const { error: dErr } = await admin.auth.admin.mfa.deleteFactor({ id: body.factor_id, userId: callerId });
      if (dErr) return json({ error: dErr.message }, 500);
      const restantes = fatores.filter((f) => f.status === "verified").length - 1;
      const { error: aErr } = await admin.from("audit_log").insert({
        tabela: "auth.mfa_factors",
        registro_id: callerId,
        operacao: "MFA_APARELHO_REMOVIDO",
        user_id: callerId,
        dados_antes: { fator: body.factor_id, verificados: restantes + 1 },
        dados_depois: { removido_por: callerId, verificados: restantes, em: new Date().toISOString() },
      });
      if (aErr) return json({ error: `Aparelho excluído, mas falhou o registro: ${aErr.message}` }, 500);
      return json({ ok: true, restantes });
    }

    if (!isAdminData) return json({ error: "Forbidden: admin only" }, 403);

    if (body.action === "reset-mfa") {
      const { data: tRoles, error: tErr } = await admin.from("user_roles").select("role").eq("user_id", body.user_id);
      if (tErr) return json({ error: tErr.message }, 500);
      const motivo = validarResetMfa({
        callerId,
        callerIsAdmin: !!isAdminData,
        targetId: body.user_id,
        targetRoles: ((tRoles ?? []) as { role: string }[]).map((r) => r.role),
      });
      if (motivo) return json({ error: motivo }, 403);
      const { data: lf, error: lErr } = await admin.auth.admin.mfa.listFactors({ userId: body.user_id });
      if (lErr) return json({ error: lErr.message }, 500);
      const fatores = lf?.factors ?? [];
      for (const f of fatores) {
        const { error } = await admin.auth.admin.mfa.deleteFactor({ id: f.id, userId: body.user_id });
        if (error) return json({ error: error.message }, 500);
      }
      const { error: aErr } = await admin.from("audit_log").insert({
        tabela: "auth.mfa_factors",
        registro_id: body.user_id,
        operacao: "MFA_RESET",
        user_id: callerId,
        dados_antes: { fatores: fatores.length },
        dados_depois: { redefinido_por: callerId, alvo: body.user_id, em: new Date().toISOString() },
      });
      if (aErr) return json({ error: `2FA redefinido, mas falhou o registro: ${aErr.message}` }, 500);
      return json({ ok: true, removidos: fatores.length });
    }

    if (body.action === "list-emails") {
      const emails: { user_id: string; email: string | null; last_sign_in_at: string | null; banned_until: string | null }[] = [];
      let page = 1;
      const perPage = 1000;
      while (true) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
        if (error) return json({ error: error.message }, 500);
        for (const u of data.users) emails.push({
          user_id: u.id,
          email: u.email ?? null,
          last_sign_in_at: u.last_sign_in_at ?? null,
          banned_until: (u as any).banned_until ?? null,
        });
        if (data.users.length < perPage) break;
        page++;
      }
      return json({ emails });
    }

    if (body.action === "deactivate") {
      if (body.user_id === callerId) return json({ error: "Não é permitido desativar o próprio usuário" }, 400);
      const { data: isTargetAdmin } = await admin.from("user_roles").select("id").eq("user_id", body.user_id).eq("role", "admin").limit(1);
      if ((isTargetAdmin?.length ?? 0) > 0 && await ultimoAdminAtivo(admin, body.user_id)) {
        return json({ error: "Não é possível desativar o último administrador ativo" }, 400);
      }
      const { error: bErr } = await admin.auth.admin.updateUserById(body.user_id, { ban_duration: "876000h" } as any);
      if (bErr) return json({ error: bErr.message }, 400);
      const { error: pErr } = await admin.from("profiles")
        .update({ ativo: false, desativado_em: new Date().toISOString(), desativado_por: callerId })
        .eq("user_id", body.user_id);
      if (pErr) {
        await admin.auth.admin.updateUserById(body.user_id, { ban_duration: "none" } as any);
        return json({ error: pErr.message }, 500);
      }
      await admin.from("system_logs").insert({
        modulo: "admin-users", acao: "deactivate", user_id: callerId,
        mensagem: "Usuário desativado", payload: { alvo: body.user_id },
      } as any);
      return json({ ok: true });
    }

    if (body.action === "reactivate") {
      const { error: bErr } = await admin.auth.admin.updateUserById(body.user_id, { ban_duration: "none" } as any);
      if (bErr) return json({ error: bErr.message }, 400);
      const { error: pErr } = await admin.from("profiles")
        .update({ ativo: true, desativado_em: null, desativado_por: null })
        .eq("user_id", body.user_id);
      if (pErr) return json({ error: pErr.message }, 500);
      await admin.from("system_logs").insert({
        modulo: "admin-users", acao: "reactivate", user_id: callerId,
        mensagem: "Usuário reativado", payload: { alvo: body.user_id },
      } as any);
      return json({ ok: true });
    }

    if (body.action === "send-reset") {
      if (!redirectValido(body.redirect_to)) return json({ error: "Endereço de retorno inválido" }, 400);
      const { data: u, error: gErr } = await admin.auth.admin.getUserById(body.user_id);
      if (gErr || !u?.user?.email) return json({ error: "Usuário sem e-mail" }, 400);
      const pub = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      const { error: rErr } = await pub.auth.resetPasswordForEmail(u.user.email, { redirectTo: body.redirect_to });
      if (rErr) return json({ error: rErr.message }, 400);
      return json({ ok: true });
    }

    if (body.action === "create") {
      const { data: created, error: cErr } = await admin.auth.admin.createUser({
        email: body.email,
        password: body.password,
        email_confirm: true,
        user_metadata: { full_name: body.full_name },
      });
      if (cErr || !created.user) return json({ error: cErr?.message || "create failed" }, 400);
      const uid = created.user.id;

      const { error: pErr } = await admin.from("profiles").upsert(
        {
          user_id: uid,
          full_name: body.full_name,
          phone: body.phone ?? null,
          specialty: body.specialty ?? null,
          pis_pasep: body.pis_pasep ? body.pis_pasep.replace(/\D/g, "") : null,
        },
        { onConflict: "user_id" },
      );
      if (pErr) return json({ error: pErr.message }, 500);

      // CPF goes through the encrypted RPC (never written as plaintext).
      const cpfDigits = body.cpf ? body.cpf.replace(/\D/g, "") : "";
      if (cpfDigits) {
        if (cpfDigits.length !== 11) return json({ error: "CPF deve conter 11 dígitos" }, 400);
        const { error: cpfErr } = await admin.rpc("fn_update_profile_cpf", {
          p_user_id: uid,
          p_novo_cpf: cpfDigits,
        });
        if (cpfErr) return json({ error: cpfErr.message }, 500);
      }

      if (body.role) {
        const { error: rErr } = await admin.from("user_roles").insert({ user_id: uid, role: body.role });
        if (rErr) return json({ error: rErr.message }, 500);
      }
      return json({ ok: true, user_id: uid });
    }

    if (body.action === "update") {
      const authPatch: Record<string, unknown> = {};
      if (body.email) authPatch.email = body.email;
      if (body.password) authPatch.password = body.password;
      if (Object.keys(authPatch).length > 0) {
        const { error: uErr } = await admin.auth.admin.updateUserById(body.user_id, authPatch);
        if (uErr) return json({ error: uErr.message }, 400);
      }

      // Validate CPF/PIS digit length (if provided non-null)
      const cpfDigits = body.cpf == null ? null : body.cpf.replace(/\D/g, "");
      const pisDigits = body.pis_pasep == null ? null : body.pis_pasep.replace(/\D/g, "");
      if (cpfDigits && cpfDigits.length !== 11) {
        return json({ error: "CPF deve conter 11 dígitos" }, 400);
      }
      if (pisDigits && pisDigits.length !== 11) {
        return json({ error: "PIS/PASEP deve conter 11 dígitos" }, 400);
      }

      // Read current profile to preserve required fields on upsert
      const { data: current } = await admin
        .from("profiles")
        .select("user_id, full_name, phone, specialty, pis_pasep, cpf_ultimos3")
        .eq("user_id", body.user_id)
        .maybeSingle();

      const upsertRow: Record<string, unknown> = {
        user_id: body.user_id,
        full_name: body.full_name ?? current?.full_name ?? "Sem nome",
        phone: body.phone !== undefined ? body.phone : (current?.phone ?? null),
        specialty: body.specialty !== undefined ? body.specialty : (current?.specialty ?? null),
        pis_pasep: body.pis_pasep !== undefined ? (pisDigits || null) : (current?.pis_pasep ?? null),
      };

      console.log("admin-users update", {
        user_id: body.user_id,
        had_profile: !!current,
        patch: { ...upsertRow, pis_pasep: upsertRow.pis_pasep ? "***" : null, cpf_touched: cpfDigits != null },
      });

      const { data: saved, error: pErr } = await admin
        .from("profiles")
        .upsert(upsertRow, { onConflict: "user_id" })
        .select("user_id, full_name, phone, specialty, pis_pasep, cpf_ultimos3")
        .maybeSingle();
      if (pErr) {
        console.error("admin-users upsert error", pErr);
        return json({ error: pErr.message }, 500);
      }

      // CPF only touched when explicitly provided (non-null/non-empty).
      if (cpfDigits) {
        const { error: cpfErr } = await admin.rpc("fn_update_profile_cpf", {
          p_user_id: body.user_id,
          p_novo_cpf: cpfDigits,
        });
        if (cpfErr) {
          console.error("admin-users fn_update_profile_cpf error", cpfErr);
          return json({ error: cpfErr.message }, 500);
        }
      }

      return json({ ok: true, profile: saved });
    }

    if (body.action === "delete") {
      const alvo = body.user_id;
      const r = await excluirUsuarioSeguro(callerId, alvo, {
        contarVinculos: async () => {
          const out = [];
          for (const [tabela, coluna] of COLUNAS_VINCULO) {
            const { count, error } = await admin.from(tabela).select("*", { count: "exact", head: true }).eq(coluna, alvo);
            if (error) throw new Error(`Falha ao checar ${tabela}.${coluna}: ${error.message}`);
            out.push({ tabela, coluna, total: count ?? 0 });
          }
          return out;
        },
        deleteUser: async () => {
          const { error } = await admin.auth.admin.deleteUser(alvo);
          if (!error) return null;
          console.error("deleteUser failed", error);
          return error.message || "Falha ao excluir usuário.";
        },
        limparRestos: async () => {
          await admin.from("user_roles").delete().eq("user_id", alvo);
          await admin.from("profiles").delete().eq("user_id", alvo);
        },
        auditar: async () => {
          await admin.from("audit_log").insert({
            tabela: "auth.users", registro_id: alvo, operacao: "USER_DELETE", user_id: callerId,
            dados_depois: { excluido_por: callerId, alvo, em: new Date().toISOString() },
          });
        },
      });
      if (!r.ok) return json({ error: r.erro, vinculos: r.vinculos ?? [] }, r.status);
      return json({ ok: true });
    }

    if (body.action === "link-aluno") {
      const { data: tRoles, error: rErr } = await admin.from("user_roles").select("role").eq("user_id", body.user_id);
      if (rErr) return json({ error: rErr.message }, 500);
      const rolesAlvo = (tRoles ?? []).map((r: { role: string }) => r.role);
      if (ehEquipe(rolesAlvo)) {
        return json({ error: "Não é possível vincular conta com papel da equipe como aluno" }, 400);
      }

      const { data: aluno, error: aErr } = await admin
        .from("alunos")
        .select("id, nome, user_id, is_equipe")
        .eq("id", body.aluno_id)
        .maybeSingle();
      if (aErr) return json({ error: aErr.message }, 500);
      if (!aluno) return json({ error: "Ficha de aluno não encontrada" }, 404);
      if (aluno.is_equipe) return json({ error: "Ficha marcada como equipe não pode ser vinculada" }, 400);
      if (aluno.user_id) return json({ error: "Esta ficha já possui um usuário vinculado" }, 409);

      const { error: uErr } = await admin
        .from("alunos")
        .update({ user_id: body.user_id, updated_at: new Date().toISOString() })
        .eq("id", body.aluno_id)
        .is("user_id", null);
      if (uErr) return json({ error: uErr.message }, 500);

      const { error: roleErr } = await admin
        .from("user_roles")
        .upsert({ user_id: body.user_id, role: "aluno" }, { onConflict: "user_id,role" });
      if (roleErr) return json({ error: roleErr.message }, 500);

      await admin.from("audit_log").insert({
        tabela: "alunos",
        registro_id: body.aluno_id,
        operacao: "ADMIN_LINK_ALUNO",
        user_id: callerId,
        dados_depois: { user_id: body.user_id, aluno_id: body.aluno_id, aluno_nome: aluno.nome, vinculado_por: callerId },
      });

      return json({ ok: true, aluno_id: body.aluno_id, aluno_nome: aluno.nome });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    const msg = (e as Error)?.message || JSON.stringify(e);
    console.error("admin-users error", e);
    return json({ error: msg }, 500);
  }
});
