import { useUserRoles } from "@/hooks/useUserRoles";
import { CalendarioPortalLista } from "@/components/portal-admin/CalendarioPortalAdmin";

export default function AdminPortalConfig() {
  const { data: roles, isLoading } = useUserRoles();
  if (isLoading) return null;
  if (!roles?.isAdmin) return <p className="p-6 text-sm text-muted-foreground">Acesso restrito a administradores.</p>;
  return (
    <div className="space-y-4 p-4 md:p-6">
      <div>
        <p className="text-xs text-muted-foreground">Configurações › Portal</p>
        <h1 className="font-heading text-2xl font-bold">Links de calendário do portal</h1>
        <p className="text-sm text-muted-foreground">Links que os alunos usam no Google Agenda ou iPhone. Revogar desliga o link até o aluno gerar outro.</p>
      </div>
      <CalendarioPortalLista />
    </div>
  );
}
