import { AppLayout } from "@/components/layout/AppLayout";
import { ConsentBanner } from "@/components/shared/ConsentBanner";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { touchLastSeen } from "@/db";
import { lazyRoute } from "@/lib/chunkReload";
import { pendingInvite } from "@/lib/pendingInvite";
import { CONFIRM_PATH } from "@/lib/site";
import { isPublicPath } from "@/lib/publicPaths";
import {
  useAuthStore,
  useNotificationStore,
  useProfileStore,
  useSocialStore,
} from "@/stores";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { Toaster } from "sonner";

// Entry screens outside the app shell load on demand too, so a visitor
// landing on a public page doesn't download the landing, sign-in or legal
// pages (and vice versa).
const LandingPage = lazyRoute(() =>
  import("@/pages/LandingPage").then((m) => ({ default: m.LandingPage })),
);
const AuthPage = lazyRoute(() =>
  import("@/pages/AuthPage").then((m) => ({ default: m.AuthPage })),
);
const OnboardingPage = lazyRoute(() =>
  import("@/pages/OnboardingPage").then((m) => ({ default: m.OnboardingPage })),
);
const AuthCallbackPage = lazyRoute(() =>
  import("@/pages/AuthCallbackPage").then((m) => ({
    default: m.AuthCallbackPage,
  })),
);
const ResetPasswordScreen = lazyRoute(() =>
  import("@/pages/ResetPasswordScreen").then((m) => ({
    default: m.ResetPasswordScreen,
  })),
);
const AvisoLegalPage = lazyRoute(() =>
  import("@/pages/legal/AvisoLegalPage").then((m) => ({
    default: m.AvisoLegalPage,
  })),
);
const CookiesPage = lazyRoute(() =>
  import("@/pages/legal/CookiesPage").then((m) => ({ default: m.CookiesPage })),
);
const PrivacidadPage = lazyRoute(() =>
  import("@/pages/legal/PrivacidadPage").then((m) => ({
    default: m.PrivacidadPage,
  })),
);
const TerminosPage = lazyRoute(() =>
  import("@/pages/legal/TerminosPage").then((m) => ({
    default: m.TerminosPage,
  })),
);
const AdminLayout = lazyRoute(() =>
  import("@/pages/admin/AdminLayout").then((m) => ({ default: m.AdminLayout })),
);
const AdminOverviewPage = lazyRoute(() =>
  import("@/pages/admin/AdminOverviewPage").then((m) => ({
    default: m.AdminOverviewPage,
  })),
);
const AdminUsersPage = lazyRoute(() =>
  import("@/pages/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage })),
);
const AdminAdsPage = lazyRoute(() =>
  import("@/pages/AdminAdsPage").then((m) => ({ default: m.AdminAdsPage })),
);
const AdminArticlesPage = lazyRoute(() =>
  import("@/pages/admin/AdminArticlesPage").then((m) => ({
    default: m.AdminArticlesPage,
  })),
);
const AdminSpotlightPage = lazyRoute(() =>
  import("@/pages/admin/AdminSpotlightPage").then((m) => ({
    default: m.AdminSpotlightPage,
  })),
);
const AdminTournamentsPage = lazyRoute(() =>
  import("@/pages/admin/AdminTournamentsPage").then((m) => ({
    default: m.AdminTournamentsPage,
  })),
);
const AdminListsPage = lazyRoute(() =>
  import("@/pages/admin/AdminListsPage").then((m) => ({
    default: m.AdminListsPage,
  })),
);
const AdminCatalogPage = lazyRoute(() =>
  import("@/pages/admin/AdminCatalogPage").then((m) => ({
    default: m.AdminCatalogPage,
  })),
);
const AdminEmailPage = lazyRoute(() =>
  import("@/pages/admin/AdminEmailPage").then((m) => ({ default: m.AdminEmailPage })),
);
const AdminSettingsPage = lazyRoute(() =>
  import("@/pages/admin/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  })),
);
const TournamentCalendarPage = lazyRoute(() =>
  import("@/pages/TournamentCalendarPage").then((m) => ({ default: m.TournamentCalendarPage })),
);
const OrganizePage = lazyRoute(() =>
  import("@/pages/play/OrganizePage").then((m) => ({ default: m.OrganizePage })),
);
const TournamentFormPage = lazyRoute(() =>
  import("@/pages/play/TournamentFormPage").then((m) => ({ default: m.TournamentFormPage })),
);
const PlayTournamentPage = lazyRoute(() =>
  import("@/pages/play/PlayTournamentPage").then((m) => ({ default: m.PlayTournamentPage })),
);
const ManageTournamentPage = lazyRoute(() =>
  import("@/pages/play/ManageTournamentPage").then((m) => ({ default: m.ManageTournamentPage })),
);
const PlayMatchPage = lazyRoute(() =>
  import("@/pages/play/MatchPage").then((m) => ({ default: m.MatchPage })),
);
const GamePage = lazyRoute(() =>
  import("@/pages/play/GamePage").then((m) => ({ default: m.GamePage })),
);
const FriendlyNewPage = lazyRoute(() =>
  import("@/pages/play/FriendlyNewPage").then((m) => ({ default: m.FriendlyNewPage })),
);
const FriendlyGamePage = lazyRoute(() =>
  import("@/pages/play/FriendlyGamePage").then((m) => ({ default: m.FriendlyGamePage })),
);
const FriendlyHistoryPage = lazyRoute(() =>
  import("@/pages/play/FriendlyHistoryPage").then((m) => ({ default: m.FriendlyHistoryPage })),
);
const MatricesPage = lazyRoute(() =>
  import("@/pages/MatricesPage").then((m) => ({ default: m.MatricesPage })),
);
const MatrixEditorPage = lazyRoute(() =>
  import("@/pages/MatrixEditorPage").then((m) => ({ default: m.MatrixEditorPage })),
);
const CompetitivoPage = lazyRoute(() =>
  import("@/pages/CompetitivoPage").then((m) => ({
    default: m.CompetitivoPage,
  })),
);
const TournamentDetailPage = lazyRoute(() =>
  import("@/pages/TournamentDetailPage").then((m) => ({
    default: m.TournamentDetailPage,
  })),
);
const FeaturedListDetailPage = lazyRoute(() =>
  import("@/pages/FeaturedListDetailPage").then((m) => ({
    default: m.FeaturedListDetailPage,
  })),
);
const ArmyDetailPage = lazyRoute(() =>
  import("@/pages/ArmyDetailPage").then((m) => ({ default: m.ArmyDetailPage })),
);
const ArmyListDetailPage = lazyRoute(() =>
  import("@/pages/ArmyListDetailPage").then((m) => ({
    default: m.ArmyListDetailPage,
  })),
);
const ArmyListsPage = lazyRoute(() =>
  import("@/pages/ArmyListsPage").then((m) => ({ default: m.ArmyListsPage })),
);
const NewsPage = lazyRoute(() =>
  import("@/pages/NewsPage").then((m) => ({
    default: m.NewsPage,
  })),
);
const ArticleDetailPage = lazyRoute(() =>
  import("@/pages/ArticleDetailPage").then((m) => ({
    default: m.ArticleDetailPage,
  })),
);
const ArticleEditorPage = lazyRoute(() =>
  import("@/pages/ArticleEditorPage").then((m) => ({
    default: m.ArticleEditorPage,
  })),
);
const DashboardPage = lazyRoute(() =>
  import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const DownloadsPage = lazyRoute(() =>
  import("@/pages/DownloadsPage").then((m) => ({ default: m.DownloadsPage })),
);
const GalleryPage = lazyRoute(() =>
  import("@/pages/GalleryPage").then((m) => ({ default: m.GalleryPage })),
);
const CollectionPage = lazyRoute(() =>
  import("@/pages/CollectionPage").then((m) => ({ default: m.CollectionPage })),
);
const GuideDetailPage = lazyRoute(() =>
  import("@/pages/GuideDetailPage").then((m) => ({
    default: m.GuideDetailPage,
  })),
);
const GuideEditorPage = lazyRoute(() =>
  import("@/pages/GuideEditorPage").then((m) => ({
    default: m.GuideEditorPage,
  })),
);
const AboutPage = lazyRoute(() =>
  import("@/pages/AboutPage").then((m) => ({ default: m.AboutPage })),
);
const PointsChangesPage = lazyRoute(() =>
  import("@/pages/PointsChangesPage").then((m) => ({ default: m.PointsChangesPage })),
);
const UnitPointsPage = lazyRoute(() =>
  import("@/pages/UnitPointsPage").then((m) => ({ default: m.UnitPointsPage })),
);
const TeamsPage = lazyRoute(() =>
  import("@/pages/TeamsPage").then((m) => ({ default: m.TeamsPage })),
);
const TeamPage = lazyRoute(() =>
  import("@/pages/TeamPage").then((m) => ({ default: m.TeamPage })),
);
const MatchesPage = lazyRoute(() =>
  import("@/pages/MatchesPage").then((m) => ({ default: m.MatchesPage })),
);
const MatchDetailPage = lazyRoute(() =>
  import("@/pages/MatchDetailPage").then((m) => ({ default: m.MatchDetailPage })),
);
const MatchFormPage = lazyRoute(() =>
  import("@/pages/MatchFormPage").then((m) => ({ default: m.MatchFormPage })),
);
const GuidesPage = lazyRoute(() =>
  import("@/pages/GuidesPage").then((m) => ({ default: m.GuidesPage })),
);
const HomePage = lazyRoute(() =>
  import("@/pages/HomePage").then((m) => ({ default: m.HomePage })),
);
const MiniatureDetailPage = lazyRoute(() =>
  import("@/pages/MiniatureDetailPage").then((m) => ({
    default: m.MiniatureDetailPage,
  })),
);
const MyPaintsPage = lazyRoute(() =>
  import("@/pages/MyPaintsPage").then((m) => ({ default: m.MyPaintsPage })),
);
const PointsCatalogPage = lazyRoute(() =>
  import("@/pages/PointsCatalogPage").then((m) => ({
    default: m.PointsCatalogPage,
  })),
);
const PointsCatalogFactionPage = lazyRoute(() =>
  import("@/pages/PointsCatalogPage").then((m) => ({
    default: m.PointsCatalogFactionPage,
  })),
);
const SettingsPage = lazyRoute(() =>
  import("@/pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);
const ProfilePage = lazyRoute(() =>
  import("@/pages/ProfilePage").then((m) => ({ default: m.ProfilePage })),
);
const FriendsPage = lazyRoute(() =>
  import("@/pages/FriendsPage").then((m) => ({ default: m.FriendsPage })),
);
const MessagesPage = lazyRoute(() =>
  import("@/pages/MessagesPage").then((m) => ({ default: m.MessagesPage })),
);
const CommunityListDetailPage = lazyRoute(() =>
  import("@/pages/CommunityListDetailPage").then((m) => ({
    default: m.CommunityListDetailPage,
  })),
);
const SharedPhotosPage = lazyRoute(() =>
  import("@/pages/SharedPhotosPage").then((m) => ({
    default: m.SharedPhotosPage,
  })),
);

/**
 * Pages anyone can read without an account: articles, guides, the points
 * catalog, downloads, Competitivo, Comunidad and public profiles. Signed-in
 * users get them too, alongside their private pages.
 */
const publicRoutes = (
  <>
    <Route path="noticias" element={<NewsPage />} />
    <Route path="articulos/:articleId" element={<ArticleDetailPage />} />
    <Route path="guias" element={<GuidesPage />} />
    <Route path="guias/:guideId" element={<GuideDetailPage />} />
    <Route path="catalogo-puntos" element={<PointsCatalogPage />} />
    <Route
      path="catalogo-puntos/:factionSlug"
      element={<PointsCatalogFactionPage />}
    />
    <Route path="catalogo-puntos/:factionSlug/:unitSlug" element={<UnitPointsPage />} />
    <Route path="cambios-puntos" element={<PointsChangesPage />} />
    <Route path="sobre" element={<AboutPage />} />
    <Route path="en" element={<AboutPage lang="en" />} />
    <Route path="descargas" element={<DownloadsPage />} />
    <Route path="competitivo" element={<CompetitivoPage />} />
    <Route path="competitivo/matrices" element={<MatricesPage />} />
    <Route path="competitivo/matrices/:matrixId" element={<MatrixEditorPage />} />
    <Route path="competitivo/torneos" element={<TournamentCalendarPage />} />
    <Route path="competitivo/organizar" element={<OrganizePage />} />
    <Route path="torneos/:tournamentId" element={<PlayTournamentPage />} />
    <Route path="torneos/:tournamentId/partidas/:matchId" element={<PlayMatchPage />} />
    <Route path="torneos/:tournamentId/juegos/:gameId" element={<GamePage />} />
    <Route
      path="competitivo/listas/:listId"
      element={<FeaturedListDetailPage />}
    />
    <Route
      path="competitivo/torneos/:tournamentId"
      element={<TournamentDetailPage />}
    />
    <Route path="comunidad" element={<SharedPhotosPage />} />
    <Route
      path="comunidad/listas/:listId"
      element={<CommunityListDetailPage />}
    />
    <Route path="perfil/:userId" element={<ProfilePage />} />
    <Route path="partidas" element={<MatchesPage />} />
    <Route path="partidas/:matchId" element={<MatchDetailPage />} />
  </>
);

function FullScreenFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <LoadingSpinner size="lg" />
    </div>
  );
}

/**
 * Records that the user opened the app (at most every 6 hours), which drives
 * the "te echamos de menos" reminder emails.
 */
function markActive(userId: string) {
  const key = `last-seen:${userId}`;
  try {
    const last = Number(localStorage.getItem(key) ?? 0);
    if (Date.now() - last < 6 * 3600_000) return;
    localStorage.setItem(key, String(Date.now()));
  } catch {
    // Storage blocked: the server throttles to once an hour anyway.
  }
  touchLastSeen().catch(() => {});
}

/** /games/:gameId/armies/:armyId[/miniatures/:id] → /coleccion/:armyId[/miniaturas/:id] */
function LegacyArmyRedirect() {
  const { armyId, miniatureId } = useParams();
  return (
    <Navigate
      to={`/coleccion/${armyId}${miniatureId ? `/miniaturas/${miniatureId}` : ""}`}
      replace
    />
  );
}

function RouteFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <LoadingSpinner size="lg" text="Cargando..." />
    </div>
  );
}

/**
 * Routes remount (and re-animate) per pathname, except inside sections that
 * keep a persistent layout: switching chats or admin sections swaps only
 * the inner content.
 */
function routeKey(pathname: string): string {
  if (pathname.startsWith("/mensajes")) return "/mensajes";
  if (pathname.startsWith("/admin")) return "/admin";
  return pathname;
}

function AnimatedRoutes({ guest = false }: { guest?: boolean }) {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<RouteFallback />}>
        <Routes location={location} key={routeKey(location.pathname)}>
          {guest ? (
            <Route path="/" element={<AppLayout />}>
              {publicRoutes}
            </Route>
          ) : (
            <Route path="/" element={<AppLayout />}>
              <Route index element={<HomePage />} />
              {publicRoutes}
              <Route path="articulos/nuevo" element={<ArticleEditorPage />} />
              <Route
                path="articulos/:articleId/editar"
                element={<ArticleEditorPage />}
              />
              <Route path="guias/nueva" element={<GuideEditorPage />} />
              <Route
                path="guias/:guideId/editar"
                element={<GuideEditorPage />}
              />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="coleccion" element={<CollectionPage />} />
              <Route path="coleccion/:armyId" element={<ArmyDetailPage />} />
              <Route
                path="coleccion/:armyId/miniaturas/:miniatureId"
                element={<MiniatureDetailPage />}
              />
              {/* Old game-based URLs (bookmarks) → the 40K collection. */}
              <Route path="games" element={<Navigate to="/coleccion" replace />} />
              <Route path="games/:gameId" element={<Navigate to="/coleccion" replace />} />
              <Route path="games/:gameId/armies/:armyId" element={<LegacyArmyRedirect />} />
              <Route
                path="games/:gameId/armies/:armyId/miniatures/:miniatureId"
                element={<LegacyArmyRedirect />}
              />
              <Route path="paints" element={<MyPaintsPage />} />
              <Route path="lists" element={<ArmyListsPage />} />
              <Route path="lists/:listId" element={<ArmyListDetailPage />} />
              <Route path="perfil" element={<ProfilePage />} />
              <Route path="amigos" element={<FriendsPage />} />
              <Route path="equipos" element={<TeamsPage />} />
              <Route path="equipos/:teamId" element={<TeamPage />} />
              <Route path="partidas/nueva" element={<MatchFormPage />} />
              <Route path="competitivo/organizar/nuevo" element={<TournamentFormPage />} />
              <Route path="competitivo/partida/nueva" element={<FriendlyNewPage />} />
              <Route path="competitivo/partida/:gameId" element={<FriendlyGamePage />} />
              <Route path="competitivo/partidas" element={<FriendlyHistoryPage />} />
              <Route path="torneos/:tournamentId/editar" element={<TournamentFormPage />} />
              <Route path="torneos/:tournamentId/gestionar" element={<ManageTournamentPage />} />
              <Route path="partidas/:matchId/editar" element={<MatchFormPage />} />
              <Route path="mensajes" element={<MessagesPage />} />
              <Route path="mensajes/:userId" element={<MessagesPage />} />
              <Route path="gallery" element={<GalleryPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<AdminOverviewPage />} />
                <Route path="usuarios" element={<AdminUsersPage />} />
                <Route path="articulos" element={<AdminArticlesPage />} />
                <Route path="miniatura" element={<AdminSpotlightPage />} />
                <Route path="torneos" element={<AdminTournamentsPage />} />
                <Route path="listas" element={<AdminListsPage />} />
                <Route path="publicidad" element={<AdminAdsPage />} />
                <Route path="correos" element={<AdminEmailPage />} />
                <Route path="catalogo" element={<AdminCatalogPage />} />
                <Route path="ajustes" element={<AdminSettingsPage />} />
                <Route
                  path="competitivo"
                  element={<Navigate to="/admin/torneos" replace />}
                />
              </Route>
            </Route>
          )}
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}

/** Everything that depends on auth state — loading, password recovery, landing/auth, or the main app. */
function AppGate() {
  const {
    user,
    initialized,
    init,
    recoveryMode,
    authPrompt,
    openAuth,
    closeAuth,
  } = useAuthStore();
  const { fetchProfile, clear: clearProfile, profile, fetched: profileFetched } = useProfileStore();
  const { start: startSocial, stop: stopSocial } = useSocialStore();
  const { start: startNotifications, stop: stopNotifications } =
    useNotificationStore();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  // Confirmation links from emails sent before the callback page existed
  // land on "/" — send their errors (expired / used link) there too.
  useEffect(() => {
    if (/error_code=|error_description=/.test(window.location.hash)) {
      navigate(`${CONFIRM_PATH}${window.location.hash}`, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    init();
  }, [init]);

  // Campaign links (e.g. the promo email) use ?registro=1 to open sign-up.
  useEffect(() => {
    if (initialized && !user && new URLSearchParams(search).has("registro"))
      openAuth("signup");
    // Only on arrival: later navigations shouldn't reopen the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized]);

  useEffect(() => {
    if (user) {
      fetchProfile();
      markActive(user.id);
      startSocial(user.id);
      startNotifications(user.id, navigate);
    } else {
      clearProfile();
      stopSocial();
      stopNotifications();
    }
    // Re-fetch only when the signed-in user actually changes, not on every
    // token refresh (which produces a new `user` object with the same id).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Someone who opened a game invitation from an email and then signed up
  // goes back to that game once (after the welcome wizard) to accept it.
  const readyForInvite = !!user && profileFetched && (!profile || profile.onboardedAt !== null);
  useEffect(() => {
    if (!readyForInvite) return;
    const invite = pendingInvite();
    if (!invite || pathname.startsWith(`/partidas/${invite.matchId}`)) return;
    try {
      if (sessionStorage.getItem("administratum:invite-redirected") === invite.token) return;
      sessionStorage.setItem("administratum:invite-redirected", invite.token);
    } catch {
      // Without storage we still redirect, at most once per page load.
    }
    navigate(`/partidas/${invite.matchId}?invitacion=${encodeURIComponent(invite.token)}`);
    // Only when becoming ready, not on every navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyForInvite]);

  const toaster = (
    <>
      <ConsentBanner />
      <Toaster
        position="bottom-right"
        theme="dark"
        toastOptions={{
          style: {
            background: "hsl(240 12% 7.5% / 0.85)",
            border: "1px solid hsl(240 6% 16%)",
            backdropFilter: "blur(16px)",
            color: "hsl(0 0% 98%)",
          },
        }}
      />
    </>
  );

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner size="lg" text="Cargando..." />
      </div>
    );
  }

  // User arrived from a password-recovery email link: let them set a new password.
  if (recoveryMode) {
    return (
      <>
        <ResetPasswordScreen />
        {toaster}
      </>
    );
  }

  // Guests: the landing at "/", public content everywhere it exists, and the
  // sign-in screen for private pages (after signing in they stay on that URL).
  if (!user) {
    let screen;
    if (authPrompt)
      screen = <AuthPage initialMode={authPrompt} onBack={closeAuth} />;
    else if (pathname === "/")
      screen = <LandingPage onEnter={(mode) => openAuth(mode ?? "login")} />;
    else if (isPublicPath(pathname)) screen = <AnimatedRoutes guest />;
    else screen = <AuthPage initialMode="login" onBack={() => navigate("/")} />;
    return (
      <>
        {screen}
        {toaster}
      </>
    );
  }

  // Signed in: wait for the profile before deciding whether this is a
  // brand-new account that still has to go through the welcome wizard.
  if (!profileFetched) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner size="lg" text="Cargando..." />
      </div>
    );
  }
  if (profile && profile.onboardedAt === null) {
    return (
      <>
        <OnboardingPage />
        {toaster}
      </>
    );
  }

  return (
    <>
      <AnimatedRoutes />
      {toaster}
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Suspense fallback={<FullScreenFallback />}>
          <Routes>
            {/* Reachable regardless of auth state — legal pages are never gated. */}
            <Route path="/legal/aviso-legal" element={<AvisoLegalPage />} />
            <Route path="/legal/privacidad" element={<PrivacidadPage />} />
            <Route path="/legal/cookies" element={<CookiesPage />} />
            <Route path="/legal/terminos" element={<TerminosPage />} />
            <Route path={CONFIRM_PATH} element={<AuthCallbackPage />} />
            <Route path="*" element={<AppGate />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </MotionConfig>
  );
}
