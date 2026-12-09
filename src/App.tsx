import { Suspense } from "react";
import { ThemeProvider } from "next-themes";
import { lazyWithReload } from "@/lib/lazyWithReload";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RastreamentoPublico } from "./site/RastreamentoPublico";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useSearchParams } from "react-router-dom";
import { resolverDestinoMeuPerfil } from "@/lib/portalReorganizacao";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppInstalavelSync } from "@/components/AppInstalavelSync";
import { AppEquipeGuard } from "@/components/AppEquipeGuard";
import { Skeleton } from "@/components/ui/skeleton";
import { SitePublicoShell } from "./site/SitePublicoShell";
// Sistema (equipe/portal): tudo sob demanda, fora do pacote inicial da home pública.
const SistemaShell = lazyWithReload(() => import("@/components/SistemaShell"));
const ProtectedRoute = lazyWithReload(() => import("@/components/ProtectedRoute").then((m) => ({ default: m.ProtectedRoute })));
const RequireStudent = lazyWithReload(() => import("@/components/portal/RequireStudent").then((m) => ({ default: m.RequireStudent })));
const PortalInicio = lazyWithReload(() => import("@/components/portal/RequireStudent").then((m) => ({ default: m.PortalInicio })));
const PortalLayout = lazyWithReload(() => import("@/components/portal/PortalLayout").then((m) => ({ default: m.PortalLayout })));
const StudentPortalProvider = lazyWithReload(() => import("@/contexts/StudentPortalContext").then((m) => ({ default: m.StudentPortalProvider })));
const AgendaGuard = lazyWithReload(() => import("@/components/portal/AgendaGuard").then((m) => ({ default: m.AgendaGuard })));
const AppLayout = lazyWithReload(() => import("@/components/AppLayout").then((m) => ({ default: m.AppLayout })));
const Login = lazyWithReload(() => import("./pages/Login"));
const Dashboard = lazyWithReload(() => import("./pages/Dashboard"));
const RecoverPassword = lazyWithReload(() => import("./pages/RecoverPassword"));
const ResetPassword = lazyWithReload(() => import("./pages/ResetPassword"));

// Lazy-loaded routes — keeps initial bundle small and speeds up first paint.
const StudentList = lazyWithReload(() => import("./pages/StudentList"));
const ClientesAvulsos = lazyWithReload(() => import("./pages/ClientesAvulsos"));
const AlunosPerdidos = lazyWithReload(() => import("./pages/AlunosPerdidos"));

const StudentProfile = lazyWithReload(() => import("./pages/StudentProfile"));
const TaskCenter = lazyWithReload(() => import("./pages/TaskCenter"));
const Admin = lazyWithReload(() => import("./pages/Admin"));
const Auditoria = lazyWithReload(() => import("./pages/Auditoria"));
const Loja = lazyWithReload(() => import("./pages/Loja"));
const AdminNotificacoesEmail = lazyWithReload(() => import("./pages/AdminNotificacoesEmail"));
const AdminPushEquipe = lazyWithReload(() => import("./pages/AdminPushEquipe"));
const AdminPortalConfig = lazyWithReload(() => import("./pages/AdminPortalConfig"));
const SugestoesMelhorias = lazyWithReload(() => import("./pages/SugestoesMelhorias"));

const Agenda = lazyWithReload(() => import("./pages/Agenda"));
const CalendarioEquipe = lazyWithReload(() => import("./pages/CalendarioEquipe"));
const AgendaTreinos = lazyWithReload(() => import("./pages/AgendaTreinos"));
const KnowledgeBase = lazyWithReload(() => import("./pages/KnowledgeBase"));
const Presencas = lazyWithReload(() => import("./pages/Presencas"));
const CarteiraAlunos = lazyWithReload(() => import("./pages/CarteiraAlunos"));
const CarteiraConsultor = lazyWithReload(() => import("./pages/CarteiraConsultor"));
const ExerciseBank = lazyWithReload(() => import("./pages/ExerciseBank"));
const Avaliacoes = lazyWithReload(() => import("./pages/Avaliacoes"));
const AvaliacoesPremium = lazyWithReload(() => import("./pages/AvaliacoesPremium"));
const BodyMapShapesConfig = lazyWithReload(() => import("./pages/BodyMapShapesConfig"));
const BancoTreinos = lazyWithReload(() => import("./pages/BancoTreinos"));
const ArquivosMetodologicos = lazyWithReload(() => import("./pages/ArquivosMetodologicos"));
const MeusTreinos = lazyWithReload(() => import("./pages/MeusTreinos"));
const PublicWorkout = lazyWithReload(() => import("./pages/PublicWorkout"));
const Pipeline = lazyWithReload(() => import("./pages/Pipeline"));
const Notificar = lazyWithReload(() => import("./pages/Notificar"));
const Leads = lazyWithReload(() => import("./components/leads/LeadsRoute"));
const Prospects = lazyWithReload(() => import("./pages/Prospects"));
const InscricoesCorrida = lazyWithReload(() => import("./pages/corrida/InscricoesCorrida"));
const PagamentoLink = lazyWithReload(() => import("./pages/PagamentoLink"));
const Clube = lazyWithReload(() => import("./pages/Clube"));
const ClubeFortem = lazyWithReload(() => import("./pages/ClubeFortem"));
const AdminParceiros = lazyWithReload(() => import("./pages/AdminParceiros"));
const PartnerScannerPage = lazyWithReload(() => import("./pages/PartnerScannerPage"));
const Ponto = lazyWithReload(() => import("./pages/Ponto"));
const PontoEquipe = lazyWithReload(() => import("./pages/PontoEquipe"));
const PontoFechamento = lazyWithReload(() => import("./pages/PontoFechamento"));
const RelatorioPonto = lazyWithReload(() => import("./pages/RelatorioPonto"));
const AdminPonto = lazyWithReload(() => import("./pages/AdminPonto"));
const DiagnosticoBancoHoras = lazyWithReload(() => import("./pages/DiagnosticoBancoHoras"));
const AnexosJuridicos = lazyWithReload(() => import("./pages/AnexosJuridicos"));
const Comissionamentos = lazyWithReload(() => import("./pages/Comissionamentos"));
const LegalAnnexFlow = lazyWithReload(() => import("./pages/LegalAnnexFlow"));
const NotFound = lazyWithReload(() => import("./pages/NotFound"));
const RelatoriosLayout = lazyWithReload(() => import("./components/relatorios/RelatoriosLayout").then(m => ({ default: m.RelatoriosLayout })));
const RelatoriosHome = lazyWithReload(() => import("./pages/relatorios/Index"));
const RelatoriosVendas = lazyWithReload(() => import("./pages/relatorios/Vendas"));
const RelatoriosFinanceiro = lazyWithReload(() => import("./pages/relatorios/Financeiro"));
const CartoesCredito = lazyWithReload(() => import("./pages/financeiro/CartoesCredito"));
const Contratos = lazyWithReload(() => import("./pages/financeiro/Contratos"));
const PropostasContratos = lazyWithReload(() => import("./pages/financeiro/PropostasContratos"));
const TemplatesContratos = lazyWithReload(() => import("./pages/financeiro/TemplatesContratos"));
const Adquirente = lazyWithReload(() => import("./pages/financeiro/Adquirente"));
const Previsibilidade = lazyWithReload(() => import("./pages/financeiro/Previsibilidade"));
const PagamentosPix = lazyWithReload(() => import("./pages/financeiro/PagamentosPix"));
const Despesas = lazyWithReload(() => import("./pages/financeiro/Despesas"));
const Receitas = lazyWithReload(() => import("./pages/financeiro/Receitas"));
const ConciliacaoBancaria = lazyWithReload(() => import("./pages/financeiro/ConciliacaoBancaria"));
const LtvAlunos = lazyWithReload(() => import("./pages/financeiro/LtvAlunos"));
const RelatoriosPlanos = lazyWithReload(() => import("./pages/relatorios/Planos"));
const RelatoriosCancelamentos = lazyWithReload(() => import("./pages/relatorios/Cancelamentos"));
const RelatoriosVencimentos = lazyWithReload(() => import("./pages/relatorios/Vencimentos"));
const RelatoriosServicos = lazyWithReload(() => import("./pages/relatorios/Servicos"));
const RelatoriosEmBreve = lazyWithReload(() => import("./pages/relatorios/EmBreve"));
const RelatoriosTecnicos = lazyWithReload(() => import("./pages/relatorios/Tecnicos"));
const RelatoriosCRM = lazyWithReload(() => import("./pages/relatorios/CRM"));
const RelatoriosEquipe = lazyWithReload(() => import("./pages/relatorios/Equipe"));
const WhatsApp = lazyWithReload(() => import("./pages/WhatsApp"));
const Disparos = lazyWithReload(() => import("./pages/Disparos"));
const Promo10Admin = lazyWithReload(() => import("./pages/Promo10Admin"));
const SiteFotosAdmin = lazyWithReload(() => import("./pages/SiteFotosAdmin"));
const Corrida = lazyWithReload(() => import("./pages/Corrida"));
const PlanosRota = lazyWithReload(() => import("./pages/PlanosRota"));
const Privacidade = lazyWithReload(() => import("./pages/Privacidade"));
const TermoAptidaoUsoImagem = lazyWithReload(() => import("./pages/TermoAptidaoUsoImagem"));
const OAuthConsent = lazyWithReload(() => import("./pages/OAuthConsent"));
const LojaRota = lazyWithReload(() => import("./site/pages/LojaRota"));
const Festa10Anos = lazyWithReload(() => import("./pages/Festa10Anos"));
const FotosEventoPublico = lazyWithReload(() => import("./site/fotosEvento/FotosEventoPublico"));
const PrivacidadeFotos = lazyWithReload(() => import("./site/fotosEvento/PrivacidadeFotos"));
const Promo10Promocoes = lazyWithReload(() => import("./pages/Promo10Promocoes"));
const SiteHome = lazyWithReload(() => import("./site/pages/SitePaginas").then((m) => ({ default: m.SiteHome })));
const SiteTreinamento = lazyWithReload(() => import("./site/pages/SitePaginas").then((m) => ({ default: m.SiteTreinamento })));
const SiteNutricao = lazyWithReload(() => import("./site/pages/SitePaginas").then((m) => ({ default: m.SiteNutricao })));
const SiteReabilitacao = lazyWithReload(() => import("./site/pages/SitePaginas").then((m) => ({ default: m.SiteReabilitacao })));
const SiteAvaliacao = lazyWithReload(() => import("./site/pages/SitePaginas").then((m) => ({ default: m.SiteAvaliacao })));
const SiteExperimental = lazyWithReload(() => import("./site/pages/SitePaginas").then((m) => ({ default: m.SiteExperimental })));
const FotosEventos = lazyWithReload(() => import("./pages/FotosEventos"));
const FestaConfirmacoes = lazyWithReload(() => import("./pages/FestaConfirmacoes"));

// Portal do Aluno
const PortalLogin = lazyWithReload(() => import("./pages/portal/PortalLogin"));
const PortalSignUp = lazyWithReload(() => import("./pages/portal/PortalSignUp"));
const PortalRecoverPassword = lazyWithReload(() => import("./pages/portal/PortalRecoverPassword"));
const PortalResetPassword = lazyWithReload(() => import("./pages/portal/PortalResetPassword"));
const PortalProfile = lazyWithReload(() => import("./pages/portal/PortalProfile"));
const PortalMeusDados = lazyWithReload(() => import("./pages/portal/PortalMeusDados"));
const FacialResponsavel = lazyWithReload(() => import("./pages/FacialResponsavel"));
const DiagnosticoApp = lazyWithReload(() => import("./pages/DiagnosticoApp"));
const PortalFacial = lazyWithReload(() => import("./pages/portal/PortalFacial"));
const PortalPagamentos = lazyWithReload(() => import("./pages/portal/PortalPagamentos"));
const CadastrarCartaoPublico = lazyWithReload(() => import("./pages/CadastrarCartao"));
const AceitarContratoToken = lazyWithReload(() => import("./pages/AceitarContratoToken"));
const PortalHome = lazyWithReload(() => import("./pages/portal/PortalHome"));
const PortalSemestral = lazyWithReload(() => import("./pages/portal/PortalSemestral"));
const PortalWorkouts = lazyWithReload(() => import("./pages/portal/PortalWorkouts"));
const PortalAssessments = lazyWithReload(() => import("./pages/portal/PortalAssessments"));
const PortalComunidade = lazyWithReload(() => import("./pages/portal/PortalComunidade"));
const PortalParceiros = lazyWithReload(() => import("./pages/portal/PortalParceiros"));
const PortalAgenda = lazyWithReload(() => import("./pages/portal/PortalAgenda"));
const PortalPlano = lazyWithReload(() => import("./pages/portal/PortalPlano"));
const PortalNotificacoes = lazyWithReload(() => import("./pages/portal/PortalNotificacoes"));
const PortalCarteirinha = lazyWithReload(() => import("./pages/portal/PortalCarteirinha"));
const PortalAssistente = lazyWithReload(() => import("./pages/portal/PortalAssistente"));
const PortalContratos = lazyWithReload(() => import("./pages/portal/PortalContratos"));
const PortalLoja = lazyWithReload(() => import("./pages/portal/PortalLoja"));
const PortalLojaProduto = lazyWithReload(() => import("./pages/portal/PortalLojaProduto"));
const PortalLojaCarrinho = lazyWithReload(() => import("./pages/portal/PortalLojaCarrinho"));
const PortalConfiguracoes = lazyWithReload(() => import("./pages/portal/PortalConfiguracoes"));
const PortalSugestoes = lazyWithReload(() => import("./pages/portal/PortalSugestoes"));

// Portal do Parceiro
const PartnerLogin = lazyWithReload(() => import("./pages/parceiro/PartnerLogin"));
const PartnerPortal = lazyWithReload(() => import("./pages/parceiro/PartnerPortal"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      // Retry só faz sentido para erros de rede; quebra-de-regra (4xx) não deve repetir.
      retry: (failureCount, error: unknown) => {
        if (failureCount >= 2) return false;
        const msg = error instanceof Error ? error.message : String(error);
        return /fetch|network|timeout|aborted/i.test(msg);
      },
      retryDelay: (attempt) => Math.min(400 * 2 ** attempt, 2000),
    },
    mutations: {
      retry: false,
    },
  },
});

/** Endereços antigos /site e /site/* (fase de construção) → raiz. */
const SiteRedirect = () => {
  const { pathname, search, hash } = useLocation();
  const destino = pathname.replace(/^\/site\/?/, "/") || "/";
  return <Navigate to={`${destino}${search}${hash}`} replace />;
};

function RedirecionarMeuPerfil() {
  const [params] = useSearchParams();
  return <Navigate to={resolverDestinoMeuPerfil(params.get("aba"))} replace />;
}

const RouteFallback = () => (
  <div className="space-y-4 p-2">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-64 w-full" />
  </div>
);

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <RastreamentoPublico />
        <AppInstalavelSync />
        <AppEquipeGuard />
          <Routes>
            {/* Site institucional: sem AuthProvider/Cart/portal (pacote inicial leve). */}
            <Route element={<SitePublicoShell />}>
              <Route path="/" element={<Suspense fallback={null}><SiteHome /></Suspense>} />
              <Route path="/treinamento" element={<Suspense fallback={null}><SiteTreinamento /></Suspense>} />
              <Route path="/nutricao" element={<Suspense fallback={null}><SiteNutricao /></Suspense>} />
              <Route path="/reabilitacao" element={<Suspense fallback={null}><SiteReabilitacao /></Suspense>} />
              <Route path="/avaliacao" element={<Suspense fallback={null}><SiteAvaliacao /></Suspense>} />
              <Route path="/experimental" element={<Suspense fallback={null}><SiteExperimental /></Suspense>} />
              <Route path="/site/*" element={<SiteRedirect />} />
            </Route>
            {/* Demais rotas: providers do sistema carregados sob demanda. */}
            <Route element={<Suspense fallback={<RouteFallback />}><SistemaShell /></Suspense>}>
            <Route path="/diagnostico-app" element={<Suspense fallback={<RouteFallback />}><DiagnosticoApp /></Suspense>} />
            <Route path="/facial/responsavel/:token" element={<Suspense fallback={<RouteFallback />}><FacialResponsavel /></Suspense>} />
            <Route path="/login" element={<Suspense fallback={<RouteFallback />}><Login /></Suspense>} />
            <Route path="/recuperar-senha" element={<Suspense fallback={<RouteFallback />}><RecoverPassword /></Suspense>} />
            <Route path="/redefinir-senha" element={<Suspense fallback={<RouteFallback />}><ResetPassword /></Suspense>} />
            <Route path="/corrida" element={<Suspense fallback={<RouteFallback />}><Corrida /></Suspense>} />
            <Route path="/pagamento/:token" element={<Suspense fallback={<RouteFallback />}><PagamentoLink /></Suspense>} />
            {/* links antigos da Corrida continuam funcionando */}
            <Route path="/corrida/pagamento/:token" element={<Suspense fallback={<RouteFallback />}><PagamentoLink /></Suspense>} />


            <Route path="/planos" element={<Suspense fallback={<RouteFallback />}><PlanosRota /></Suspense>} />
            <Route path="/privacidade" element={<Suspense fallback={<RouteFallback />}><Privacidade /></Suspense>} />
            <Route path="/termos/aptidao-fisica-uso-imagem" element={<Suspense fallback={<RouteFallback />}><TermoAptidaoUsoImagem /></Suspense>} />
            <Route path="/store" element={<Suspense fallback={<RouteFallback />}><LojaRota pagina="index" /></Suspense>} />
            <Route path="/store/carrinho" element={<Suspense fallback={<RouteFallback />}><LojaRota pagina="carrinho" /></Suspense>} />
            <Route path="/store/:produtoId" element={<Suspense fallback={<RouteFallback />}><LojaRota pagina="produto" /></Suspense>} />
             <Route path="/10anos" element={<Suspense fallback={<RouteFallback />}><Festa10Anos /></Suspense>} />
             <Route path="/10anos/fotos" element={<Suspense fallback={<RouteFallback />}><FotosEventoPublico /></Suspense>} />
             <Route path="/10anos/fotos/privacidade" element={<Suspense fallback={<RouteFallback />}><PrivacidadeFotos /></Suspense>} />
             <Route path="/10anos/promocoes" element={<Suspense fallback={<RouteFallback />}><Promo10Promocoes /></Suspense>} />

            <Route path="/.lovable/oauth/consent" element={<Suspense fallback={<RouteFallback />}><OAuthConsent /></Suspense>} />

            {/* Portal do Aluno — auth e rotas próprias */}
            <Route path="/portal/login" element={<Suspense fallback={<RouteFallback />}><PortalLogin /></Suspense>} />
            <Route path="/portal/cadastro" element={<Suspense fallback={<RouteFallback />}><PortalSignUp /></Suspense>} />
            <Route path="/portal/recuperar-senha" element={<Suspense fallback={<RouteFallback />}><PortalRecoverPassword /></Suspense>} />
            <Route path="/portal/redefinir-senha" element={<Suspense fallback={<RouteFallback />}><PortalResetPassword /></Suspense>} />

            {/* Portal do Parceiro — fora do ProtectedRoute e do AppLayout */}
            <Route path="/parceiro/login" element={<Suspense fallback={<RouteFallback />}><PartnerLogin /></Suspense>} />
            <Route path="/parceiro" element={<Suspense fallback={<RouteFallback />}><PartnerPortal /></Suspense>} />
            <Route
              element={
                <RequireStudent>
                  <StudentPortalProvider>
                    <PortalLayout />
                  </StudentPortalProvider>
                </RequireStudent>
              }
            >
              <Route path="/portal" element={<PortalInicio />} />
              <Route path="/portal/home" element={<Suspense fallback={<RouteFallback />}><PortalHome /></Suspense>} />
              <Route path="/portal/semestral" element={<Suspense fallback={<RouteFallback />}><PortalSemestral /></Suspense>} />
              <Route path="/portal/perfil" element={<Suspense fallback={<RouteFallback />}><PortalProfile /></Suspense>} />
              <Route path="/portal/treinos" element={<Suspense fallback={<RouteFallback />}><PortalWorkouts /></Suspense>} />
              <Route path="/portal/avaliacoes" element={<Suspense fallback={<RouteFallback />}><PortalAssessments /></Suspense>} />
              <Route path="/portal/comunidade" element={<Suspense fallback={<RouteFallback />}><PortalComunidade /></Suspense>} />
              <Route path="/portal/parceiros" element={<Suspense fallback={<RouteFallback />}><PortalParceiros /></Suspense>} />
              <Route path="/portal/clube" element={<Navigate to="/portal/comunidade?aba=clube" replace />} />
              <Route path="/portal/beneficios" element={<Navigate to="/portal/comunidade?aba=clube" replace />} />
              <Route path="/portal/meu-perfil" element={<RedirecionarMeuPerfil />} />
              <Route path="/portal/progresso" element={<Navigate to="/portal/avaliacoes?aba=frequencia" replace />} />
              <Route path="/portal/conquistas" element={<Navigate to="/portal/avaliacoes?aba=conquistas" replace />} />
              <Route path="/portal/agenda" element={<Suspense fallback={<RouteFallback />}><AgendaGuard><PortalAgenda /></AgendaGuard></Suspense>} />
              <Route path="/portal/plano" element={<Suspense fallback={<RouteFallback />}><PortalPlano /></Suspense>} />
              <Route path="/portal/notificacoes" element={<Suspense fallback={<RouteFallback />}><PortalNotificacoes /></Suspense>} />
              <Route path="/portal/carteirinha" element={<Suspense fallback={<RouteFallback />}><PortalCarteirinha /></Suspense>} />
              <Route path="/portal/assistente" element={<Suspense fallback={<RouteFallback />}><PortalAssistente /></Suspense>} />
              <Route path="/portal/contratos" element={<Suspense fallback={<RouteFallback />}><PortalContratos /></Suspense>} />
              <Route path="/portal/meus-dados" element={<Suspense fallback={<RouteFallback />}><PortalMeusDados /></Suspense>} />
              <Route path="/portal/reconhecimento-facial" element={<Suspense fallback={<RouteFallback />}><PortalFacial /></Suspense>} />
              <Route path="/portal/pagamentos" element={<Suspense fallback={<RouteFallback />}><PortalPagamentos /></Suspense>} />
              <Route path="/portal/loja" element={<Suspense fallback={<RouteFallback />}><PortalLoja /></Suspense>} />
              <Route path="/portal/loja/carrinho" element={<Suspense fallback={<RouteFallback />}><PortalLojaCarrinho /></Suspense>} />
              <Route path="/portal/loja/:produtoId" element={<Suspense fallback={<RouteFallback />}><PortalLojaProduto /></Suspense>} />
              <Route path="/portal/sugestoes" element={<Suspense fallback={<RouteFallback />}><PortalSugestoes /></Suspense>} />
              <Route path="/portal/configuracoes" element={<Suspense fallback={<RouteFallback />}><PortalConfiguracoes /></Suspense>} />
            </Route>

            {/* Public, read-only workout view — opened by the QR code printed on the PDF. */}
            <Route
              path="/treino/:id"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <PublicWorkout />
                </Suspense>
              }
            />
            {/* Public legal annex signing flow */}
            <Route
              path="/assinar"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <LegalAnnexFlow documentType="anexo" />
                </Suspense>
              }
            />
            <Route
              path="/assinar-experimental"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <LegalAnnexFlow documentType="experimental" />
                </Suspense>
              }
            />
            <Route
              path="/cartao/:token"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <CadastrarCartaoPublico />
                </Suspense>
              }
            />
            <Route
              path="/contrato/:token"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <AceitarContratoToken />
                </Suspense>
              }
            />
            <Route
              path="/cadastrar-cartao"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <CadastrarCartaoPublico />
                </Suspense>
              }
            />
            {/* Painel autônomo do parceiro — protegido por auth, mas sem AppLayout (UX kiosk). */}
            <Route
              path="/parceiros/scanner"
              element={
                <ProtectedRoute>
                  <Suspense fallback={<RouteFallback />}>
                    <PartnerScannerPage />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              element={
                <ProtectedRoute requireStaff>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/equipe" element={<Suspense fallback={<RouteFallback />}><Dashboard /></Suspense>} />
              <Route path="/sugestoes" element={<Suspense fallback={<RouteFallback />}><SugestoesMelhorias /></Suspense>} />
              <Route
                path="/alunos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <StudentList mode="ativos" />
                  </Suspense>
                }
              />
              <Route
                path="/alunos-inativos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <StudentList mode="inativos" />
                  </Suspense>
                }
              />
              <Route
                path="/clientes-avulsos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <ClientesAvulsos />
                  </Suspense>
                }
              />
              <Route
                path="/alunos-perdidos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AlunosPerdidos />
                  </Suspense>
                }
              />

              <Route
                path="/alunos/:id"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <StudentProfile />
                  </Suspense>
                }
              />
              <Route
                path="/exercicios"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <ExerciseBank />
                  </Suspense>
                }
              />
              <Route
                path="/avaliacoes"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Avaliacoes />
                  </Suspense>
                }
              />
              <Route
                path="/avaliacoes-premium"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AvaliacoesPremium />
                  </Suspense>
                }
              />
              <Route
                path="/avaliacoes-premium/:alunoId"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AvaliacoesPremium />
                  </Suspense>
                }
              />
              <Route
                path="/bodymap-config"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <BodyMapShapesConfig />
                  </Suspense>
                }
              />
              <Route
                path="/banco-treinos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <BancoTreinos />
                  </Suspense>
                }
              />
              <Route
                path="/arquivos-metodologicos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <ArquivosMetodologicos />
                  </Suspense>
                }
              />
              <Route
                path="/meus-treinos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <MeusTreinos />
                  </Suspense>
                }
              />

              <Route
                path="/carteira"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <CarteiraAlunos />
                  </Suspense>
                }
              />
              <Route
                path="/carteira-consultor"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <CarteiraConsultor />
                  </Suspense>
                }
              />
              <Route
                path="/tarefas"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <TaskCenter />
                  </Suspense>
                }
              />
              <Route
                path="/notificar"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Notificar />
                  </Suspense>
                }
              />
              <Route
                path="/leads"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Leads />
                  </Suspense>
                }
              />
              <Route
                path="/anexos"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<RouteFallback />}>
                      <AnexosJuridicos />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route path="/leads/propostas" element={<Navigate to="/financeiro/propostas-contratos" replace />} />
              <Route path="/leads/propostas-site" element={<Navigate to="/financeiro/propostas-contratos" replace />} />
              <Route
                path="/prospects"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Prospects />
                  </Suspense>
                }
              />
              <Route
                path="/corrida/inscricoes"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <InscricoesCorrida />
                  </Suspense>
                }
              />
              <Route
                path="/pipeline"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Pipeline />
                  </Suspense>
                }
              />
              <Route
                path="/agenda"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Agenda />
                  </Suspense>
                }
              />
              <Route
                path="/calendario-equipe"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <CalendarioEquipe />
                  </Suspense>
                }
              />
              <Route
                path="/agenda-treinos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AgendaTreinos />
                  </Suspense>
                }
              />
              <Route
                path="/knowledge-base"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <KnowledgeBase />
                  </Suspense>
                }
              />
              <Route
                path="/clube-fortem"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <ClubeFortem />
                  </Suspense>
                }
              />
              <Route
                path="/admin-parceiros"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AdminParceiros />
                  </Suspense>
                }
              />
              <Route
                path="/presencas"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Presencas />
                  </Suspense>
                }
              />
              <Route
                path="/clube"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Clube />
                  </Suspense>
                }
              />
              <Route
                path="/ponto"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Ponto />
                  </Suspense>
                }
              />
              <Route
                path="/ponto/equipe"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <PontoEquipe />
                  </Suspense>
                }
              />
              <Route
                path="/ponto/fechamento"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <PontoFechamento />
                  </Suspense>
                }
              />
              <Route
                path="/ponto/relatorio"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <RelatorioPonto />
                  </Suspense>
                }
              />
              <Route
                path="/admin/ponto"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AdminPonto />
                  </Suspense>
                }
              />
              <Route
                path="/admin/diagnostico-banco-horas"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <DiagnosticoBancoHoras />
                  </Suspense>
                }
              />
              <Route
                path="/auditoria"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Auditoria />
                  </Suspense>
                }
              />
              <Route
                path="/admin"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Admin />
                  </Suspense>
                }
              />
              <Route
                path="/loja"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Loja />
                  </Suspense>
                }
              />

              <Route
                path="/admin/push-equipe"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AdminPushEquipe />
                  </Suspense>
                }
              />
              <Route
                path="/admin/portal"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AdminPortalConfig />
                  </Suspense>
                }
              />
              <Route
                path="/admin/notificacoes-email"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <AdminNotificacoesEmail />
                  </Suspense>
                }
              />
              <Route
                path="/comercial/disparos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Disparos />
                  </Suspense>
                }
              />
              <Route
                path="/comercial/promocoes-10-anos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Promo10Admin />
                  </Suspense>
                }
              />
              <Route
                path="/equipe/site/fotos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <SiteFotosAdmin />
                  </Suspense>
                }
              />

              <Route
                path="/whatsapp"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <WhatsApp />
                  </Suspense>
                }
              />
               <Route path="/fotos-eventos" element={<Suspense fallback={<RouteFallback />}><FotosEventos /></Suspense>} />
               <Route
                 path="/festa-10-anos/confirmacoes"
                 element={
                   <Suspense fallback={<RouteFallback />}>
                     <FestaConfirmacoes />
                   </Suspense>
                 }
               />
              <Route
                path="/configuracoes/whatsapp"
                element={<Navigate to="/whatsapp" replace />}
              />

              <Route
                path="/comissionamentos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Comissionamentos />
                  </Suspense>
                }
              />
              <Route
                path="/financeiro/cartoes"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <CartoesCredito />
                  </Suspense>
                }
              />
              <Route
                path="/financeiro/contratos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Contratos />
                  </Suspense>
                }
              />
              <Route
                path="/financeiro/templates-contratos"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <TemplatesContratos />
                  </Suspense>
                }
              />
              <Route path="/financeiro/propostas-contratos" element={<Suspense fallback={<RouteFallback />}><PropostasContratos /></Suspense>} />

              <Route
                path="/financeiro/adquirente"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Adquirente />
                  </Suspense>
                }
              />

              <Route
                path="/financeiro/previsibilidade"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Previsibilidade />
                  </Suspense>
                }
              />

              <Route
                path="/financeiro/pagamentos-pix"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <PagamentosPix />
                  </Suspense>
                }
              />
              <Route
                path="/financeiro/despesas"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Despesas />
                  </Suspense>
                }
              />

              <Route
                path="/financeiro/receitas"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <Receitas />
                  </Suspense>
                }
              />
              <Route
                path="/financeiro/conciliacao-bancaria"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <ConciliacaoBancaria />
                  </Suspense>
                }
              />
              <Route
                path="/financeiro/ltv"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <LtvAlunos />
                  </Suspense>
                }
              />


              <Route
                path="/relatorios"
                element={
                  <Suspense fallback={<RouteFallback />}>
                    <RelatoriosLayout />
                  </Suspense>
                }
              >
                <Route index element={<Suspense fallback={<RouteFallback />}><RelatoriosHome /></Suspense>} />
                <Route path="vendas" element={<Suspense fallback={<RouteFallback />}><RelatoriosVendas /></Suspense>} />
                <Route path="financeiro" element={<Suspense fallback={<RouteFallback />}><RelatoriosFinanceiro /></Suspense>} />
                <Route path="planos" element={<Suspense fallback={<RouteFallback />}><RelatoriosPlanos /></Suspense>} />
                <Route path="cancelamentos" element={<Suspense fallback={<RouteFallback />}><RelatoriosCancelamentos /></Suspense>} />
                <Route path="vencimentos" element={<Suspense fallback={<RouteFallback />}><RelatoriosVencimentos /></Suspense>} />
                <Route path="servicos" element={<Suspense fallback={<RouteFallback />}><RelatoriosServicos /></Suspense>} />
                <Route path="crm" element={<Suspense fallback={<RouteFallback />}><RelatoriosCRM /></Suspense>} />
                <Route path="tecnicos" element={<Suspense fallback={<RouteFallback />}><RelatoriosTecnicos /></Suspense>} />
                <Route path="equipe" element={<Suspense fallback={<RouteFallback />}><RelatoriosEquipe /></Suspense>} />
              </Route>
            </Route>
            <Route
              path="*"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <NotFound />
                </Suspense>
              }
            />
            </Route>
          </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
);

export default App;
