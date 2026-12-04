import { LayoutDashboard, Users, UserX, UserRound, ClipboardList, CalendarDays, Settings, LogOut, Briefcase, Dumbbell, ClipboardCheck, Library, KanbanSquare, Sparkles, ScanLine, Clock, Users2, FileCheck2, FileText, UserPlus, Target, Bell, FileSignature, DollarSign, Activity, BarChart3, CheckSquare, CreditCard, Percent, MessageCircle, BookOpen, Star, Store, Flag, FolderOpen, Shapes, ShoppingBag, ShieldAlert, TrendingUp, Receipt, HandCoins, PartyPopper, Camera, MessageSquarePlus } from "lucide-react";
import { useNotificacaoRealtime, useUnreadCount } from "@/hooks/useNotificacoes";
import { useWhatsAppUnread } from "@/hooks/useWhatsAppUnread";
import { useWhatsAppNotifications } from "@/hooks/useWhatsAppNotifications";
import { usePontoStatus } from "@/hooks/usePontoStatus";
import { useTarefasBadge } from "@/hooks/useTarefasBadge";
import { useAuditoriaResumo } from "@/hooks/useAuditoria";
import { NavLink } from "@/components/NavLink";
import fortemIcon from "@/assets/fortem-icon.png";
import fortemWordmark from "@/assets/fortem-wordmark.png";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Send, Image as ImageIcon, CalendarRange } from "lucide-react";
import { useUserRoles } from "@/hooks/useUserRoles";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { MfaAparelhosButton } from "@/components/auth/MfaAparelhos";

/* ─── Principal ─── */
const principalItems = [
  { title: "Dashboard", url: "/equipe", icon: LayoutDashboard },
  { title: "Notificar", url: "/notificar", icon: Bell, badge: "unread" as const },
  { title: "Comissionamentos", url: "/comissionamentos", icon: DollarSign },
];

/* ─── Agendas ─── */
const agendasItems = [
  { title: "Agenda de Serviços", url: "/agenda", icon: CalendarDays },
  { title: "Calendário da Equipe", url: "/calendario-equipe", icon: CalendarRange },
  { title: "Agenda de Treinos", url: "/agenda-treinos", icon: Dumbbell },
  { title: "Presenças", url: "/presencas", icon: CheckSquare },
];

const knowledgeBaseItems = [
  { title: "Base de Conhecimento", url: "/knowledge-base", icon: BookOpen },
  { title: "Clube FORTEM", url: "/clube-fortem", icon: Star },
  { title: "Parceiros", url: "/admin-parceiros", icon: Store },
];

const principalCoordItems = [
  { title: "Equipe Ponto", url: "/ponto/equipe", icon: Users2 },
  { title: "Relatório Ponto", url: "/ponto/relatorio", icon: FileText },
  { title: "Fechamento Ponto", url: "/ponto/fechamento", icon: FileCheck2 },
];

/* ─── Técnico ─── */
const tecnicoItems = [
  { title: "Banco de Treinos", url: "/banco-treinos", icon: Library },
  { title: "Banco de Exercícios", url: "/exercicios", icon: Dumbbell },
  { title: "Relatórios", url: "/avaliacoes", icon: ClipboardCheck },
  { title: "Avaliações", url: "/avaliacoes-premium", icon: Activity },
  { title: "Config. Mapa Corporal", url: "/bodymap-config", icon: Shapes },
  { title: "Carteira de Alunos", url: "/carteira", icon: Briefcase },
  { title: "Arquivos Metodológicos", url: "/arquivos-metodologicos", icon: FolderOpen },
  { title: "Meus Treinos", url: "/meus-treinos", icon: Dumbbell },
];

/* ─── Cadastros ─── */
const cadastrosLeadsAdmin = [
  { title: "Leads", url: "/leads", icon: UserPlus },
];
const cadastrosMidItems = [
  { title: "Prospects", url: "/prospects", icon: Target },
  { title: "Alunos Ativos", url: "/alunos", icon: Users },
  { title: "Alunos Inativos", url: "/alunos-inativos", icon: UserX },
  { title: "Clientes Avulsos", url: "/clientes-avulsos", icon: UserRound },
  { title: "Alunos Perdidos", url: "/alunos-perdidos", icon: UserX },
  { title: "Carteira Consultor", url: "/carteira-consultor", icon: Briefcase },
];

const cadastrosAdminItems = [
  { title: "Anexos Jurídicos", url: "/anexos", icon: FileSignature },
];

/* ─── Comercial ─── */
const comercialItems = [
  { title: "Inscrições Corrida", url: "/corrida/inscricoes", icon: Flag },
  { title: "Festa 10 anos", url: "/festa-10-anos/confirmacoes", icon: PartyPopper },
];

const comercialAdminItems = [
  { title: "Pipeline", url: "/pipeline", icon: KanbanSquare },
  { title: "Disparo de Mensagens", url: "/comercial/disparos", icon: Send },
  { title: "Promoções 10 anos", url: "/comercial/promocoes-10-anos", icon: Sparkles },
  { title: "Fotos do site", url: "/equipe/site/fotos", icon: ImageIcon },
];

/* ─── Loja ─── */
const lojaItems = [
  { title: "Loja", url: "/loja", icon: ShoppingBag },
];

/* ─── Financeiro ─── */
const financeiroItems = [
  { title: "Contratos", url: "/financeiro/contratos", icon: FileSignature },
  { title: "Propostas de contratos", url: "/financeiro/propostas-contratos", icon: FileCheck2 },
  { title: "Previsibilidade", url: "/financeiro/previsibilidade", icon: TrendingUp },
  { title: "Receitas", url: "/financeiro/receitas", icon: HandCoins },
  { title: "Conciliação Bancária", url: "/financeiro/conciliacao-bancaria", icon: CheckSquare },
  { title: "LTV de Alunos", url: "/financeiro/ltv", icon: TrendingUp },
  { title: "Despesas", url: "/financeiro/despesas", icon: Receipt },
  { title: "Templates de Contratos", url: "/financeiro/templates-contratos", icon: FileText },
  { title: "Cartões de Crédito", url: "/financeiro/cartoes", icon: CreditCard },
  { title: "Adquirente", url: "/financeiro/adquirente", icon: Percent },
];

/* ─── Relatórios ─── */
const relatoriosItems = [
  { title: "Relatórios", url: "/relatorios", icon: BarChart3 },
];

/* ─── Sistema ─── */
const sistemaCoordAdminItems = [
  { title: "Administração", url: "/admin", icon: Settings },
  { title: "Notificações por Email", url: "/admin/notificacoes-email", icon: Bell },
  { title: "Sugestões", url: "/sugestoes", icon: MessageSquarePlus },
];
const sistemaAdminItems: { title: string; url: string; icon: typeof Bell }[] = [
  { title: "Push da equipe", url: "/admin/push-equipe", icon: Bell },
  { title: "Configurações › Portal", url: "/admin/portal", icon: Settings },
];

const sistemaCoordAdminExtraItems = [
  { title: "WhatsApp", url: "/whatsapp", icon: MessageCircle },
];

const sistemaCoordItems = [
  { title: "Admin Ponto", url: "/admin/ponto", icon: Clock },
];

const sistemaParceiroItems = [
  { title: "Painel Parceiro", url: "/parceiros/scanner", icon: ScanLine },
];

function SidebarItem({ item, isActive }: { item: { title: string; url: string; icon: any; badge?: "unread" }; isActive: (p: string) => boolean }) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { data: unread = 0 } = useUnreadCount();
  const showBadge = item.badge === "unread" && unread > 0;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive(item.url)}>
        <NavLink to={item.url} end={item.url === "/equipe"} activeClassName="bg-sidebar-accent text-sidebar-primary">
          <item.icon className="mr-2 h-4 w-4" />
          {!collapsed && <span className="flex-1">{item.title}</span>}
          {showBadge && (
            <span className={`${collapsed ? "ml-0 absolute right-1 top-1" : "ml-auto"} inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold`}>
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function TarefasSidebarItem({ isActive }: { isActive: (p: string) => boolean }) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { data } = useTarefasBadge();
  const atrasadas = data?.atrasadas ?? 0;
  const programadas = data?.programadas ?? 0;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive("/tarefas")}>
        <NavLink to="/tarefas" end={false} activeClassName="bg-sidebar-accent text-sidebar-primary">
          <ClipboardList className="mr-2 h-4 w-4" />
          {!collapsed && <span className="flex-1">Tarefas</span>}
          {(atrasadas > 0 || programadas > 0) && (
            <span className={`${collapsed ? "absolute right-1 top-1" : "ml-auto"} flex items-center gap-1`}>
              {atrasadas > 0 && (
                <span
                  title="Tarefas atrasadas"
                  className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold"
                >
                  {atrasadas > 99 ? "99+" : atrasadas}
                </span>
              )}
              {!collapsed && programadas > 0 && (
                <span
                  title="Tarefas programadas"
                  className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-success text-success-foreground text-[10px] font-bold"
                >
                  {programadas > 99 ? "99+" : programadas}
                </span>
              )}
            </span>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
function WhatsAppSidebarItem({ isActive, enabled }: { isActive: (p: string) => boolean; enabled: boolean }) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const unread = useWhatsAppUnread(enabled);
  const item = { title: "WhatsApp", url: "/whatsapp", icon: MessageCircle };
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive(item.url)}>
        <NavLink to={item.url} end={false} activeClassName="bg-sidebar-accent text-sidebar-primary">
          <item.icon className="mr-2 h-4 w-4" />
          {!collapsed && <span className="flex-1">{item.title}</span>}
          {unread > 0 && (
            <span className={`${collapsed ? "absolute right-1 top-1" : "ml-auto"} inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-green-500 text-white text-[10px] font-bold`}>
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}



function AuditoriaSidebarItem({ isActive, enabled }: { isActive: (p: string) => boolean; enabled: boolean }) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { data: resumo } = useAuditoriaResumo(enabled);
  const total = resumo?.abertos ?? 0;
  const critico = (resumo?.criticos ?? 0) > 0;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive("/auditoria")}>
        <NavLink to="/auditoria" end={false} activeClassName="bg-sidebar-accent text-sidebar-primary">
          <ShieldAlert className="mr-2 h-4 w-4" />
          {!collapsed && <span className="flex-1">Auditoria</span>}
          {total > 0 && (
            <span className={`${collapsed ? "absolute right-1 top-1" : "ml-auto"} inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold ${critico ? "bg-destructive text-destructive-foreground" : "bg-secondary text-foreground"}`}>
              {total > 99 ? "99+" : total}
            </span>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function PontoSidebarItem({ item, isActive }: { item: { title: string; url: string; icon: any }; isActive: (p: string) => boolean }) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { data: pontoStatus } = usePontoStatus();

  const dotClass =
    pontoStatus === "em_jornada"
      ? "bg-emerald-500"
      : pontoStatus === "em_intervalo"
      ? "bg-amber-400"
      : null;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive(item.url)}>
        <NavLink to={item.url} end={false} activeClassName="bg-sidebar-accent text-sidebar-primary">
          <item.icon className="mr-2 h-4 w-4" />
          {!collapsed && <span className="flex-1">{item.title}</span>}
          {dotClass && (
            <span
              className={`${collapsed ? "absolute right-1 top-1" : "ml-auto"} w-2 h-2 rounded-full ${dotClass} shrink-0`}
              title={pontoStatus === "em_jornada" ? "Em jornada" : "Em intervalo"}
            />
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}



export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { signOut, user } = useAuth();
  const isActive = (path: string) => location.pathname === path || (path !== "/" && location.pathname.startsWith(path));
  useNotificacaoRealtime();

  const { data: roles } = useUserRoles();
  const isCoordAdmin = roles?.isCoordAdmin;
  const isAdmin = roles?.isAdmin;
  const isParceiro = roles?.isParceiro;
  const isNutriFisioOnly = !!roles?.isNutriFisioOnly;
  const agendasVisiveis = isNutriFisioOnly
    ? agendasItems.filter((i) => i.url !== "/agenda-treinos")
    : agendasItems;
  const tecnicoVisiveis = isNutriFisioOnly
    ? tecnicoItems.filter((i) => i.url !== "/bodymap-config" && i.url !== "/carteira")
    : tecnicoItems;
  useWhatsAppNotifications(!!isCoordAdmin);


  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <div className="p-4 flex items-center gap-3">
          <img src={fortemIcon} alt="Fortem" className="w-8 h-8 shrink-0 object-contain" />
          {!collapsed && (
            <img src={fortemWordmark} alt="Fortem" className="h-5 object-contain dark:invert" />
          )}
        </div>

        {/* Principal */}
        <SidebarGroup>
          <SidebarGroupLabel>Principal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {!isNutriFisioOnly && (
                <PontoSidebarItem
                  item={{ title: "Ponto", url: "/ponto", icon: Clock }}
                  isActive={isActive}
                />
              )}

              <TarefasSidebarItem isActive={isActive} />

              {principalItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
              {isCoordAdmin && principalCoordItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Agendas */}
        <SidebarGroup>
          <SidebarGroupLabel>Agendas</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {agendasVisiveis.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
              {isCoordAdmin && knowledgeBaseItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>


        {/* Técnico */}
        <SidebarGroup>
          <SidebarGroupLabel>Técnico</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {tecnicoVisiveis.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
              {(isCoordAdmin || roles?.isModeradorFotos) && (
                <SidebarItem item={{ title: "Fotos de Eventos", url: "/fotos-eventos", icon: Camera }} isActive={isActive} />
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Cadastros */}
        <SidebarGroup>
          <SidebarGroupLabel>Cadastros</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {isAdmin && cadastrosLeadsAdmin.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
              {cadastrosMidItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
              {isAdmin && cadastrosAdminItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Comercial */}
        {isCoordAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Comercial</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {comercialItems.map((item) => (
                  <SidebarItem key={item.title} item={item} isActive={isActive} />
                ))}
                {isAdmin && comercialAdminItems.map((item) => (
                  <SidebarItem key={item.title} item={item} isActive={isActive} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Financeiro */}
        {isCoordAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Financeiro</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {financeiroItems.map((item) => (
                  <SidebarItem key={item.title} item={item} isActive={isActive} />
                ))}
                {isAdmin && (
                  <SidebarItem item={{ title: "Pagamentos Pix", url: "/financeiro/pagamentos-pix", icon: Send }} isActive={isActive} />
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Loja */}
        {isCoordAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Loja</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {lojaItems.map((item) => (
                  <SidebarItem key={item.title} item={item} isActive={isActive} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}



        {/* Relatórios */}
        {isCoordAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Análise</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {relatoriosItems.map((item) => (
                  <SidebarItem key={item.title} item={item} isActive={isActive} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Sistema */}
        <SidebarGroup>
          <SidebarGroupLabel>Sistema</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {isCoordAdmin && sistemaCoordAdminItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
              {isCoordAdmin && (
                <WhatsAppSidebarItem isActive={isActive} enabled={!!isCoordAdmin} />
              )}
              {isCoordAdmin && (
                <AuditoriaSidebarItem isActive={isActive} enabled={!!isCoordAdmin} />
              )}
              {isAdmin && sistemaAdminItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
              {isCoordAdmin && sistemaCoordItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
              {(isParceiro || isAdmin) && sistemaParceiroItems.map((item) => (
                <SidebarItem key={item.title} item={item} isActive={isActive} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-border">
        {!collapsed && user && (
          <p className="text-xs text-muted-foreground truncate mb-2 px-1">
            {user.email}
          </p>
        )}
        <MfaAparelhosButton collapsed={collapsed} />
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "sm"}
          className="w-full justify-start text-muted-foreground hover:text-destructive"
          onClick={signOut}
        >
          <LogOut className="h-4 w-4 mr-2 shrink-0" />
          {!collapsed && <span>Sair</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}

