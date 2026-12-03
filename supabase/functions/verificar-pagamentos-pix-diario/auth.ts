export interface AutorizarRotinaDeps {
  cronAuth: (req: Request) => Response | null;
  serviceRoleKey?: string;
  exigirAdmin: (req: Request) => Promise<{ error: Response } | { userId: string }>;
}

export async function autorizarRotinaPix(
  req: Request,
  deps: AutorizarRotinaDeps,
): Promise<Response | null> {
  if (deps.cronAuth(req) === null) return null;
  const bearer = req.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
  if (deps.serviceRoleKey && bearer === deps.serviceRoleKey) return null;
  const auth = await deps.exigirAdmin(req);
  if ("error" in auth) return auth.error;
  return null;
}