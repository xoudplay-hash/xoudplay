import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Router as WouterRouter, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Marketplace from "./pages/Marketplace";
import Feed from "./pages/Feed";
import AuthPage from "./pages/AuthPage";
import AuthActionsPage from "./pages/AuthActionsPage";
import SellerDashboard from "./pages/SellerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ProductPage from "./pages/ProductPage";
import PlaceholderPage from "./pages/PlaceholderPage";
import Settings from "./pages/Settings";
import ProfilePage from "./pages/ProfilePage";
import FramesPage from "./pages/FramesPage";
import ProfilePreviewPage from "./pages/ProfilePreviewPage";
import CoinsWalletPage from "./pages/CoinsWalletPage";
import DashboardPage from "./pages/DashboardPage";
import NotificationsPage from "./pages/NotificationsPage";
import ReelsPage from "./pages/ReelsPage";
import MessagesPage from "./pages/MessagesPage";
import NotFound from "./pages/NotFound";
import CartPage from "./pages/CartPage";
import RankingPage from "./pages/RankingPage";

function Router() {
  const routerBase = typeof window !== "undefined" && window.location.hostname === "xoudplay-hash.github.io" ? "/xoudplay" : "";
  return <WouterRouter base={routerBase}><Switch>
    <Route path="/" component={Home} />
    <Route path="/marketplace" component={Marketplace} />
    <Route path="/product/:id" component={ProductPage} />
    <Route path="/cart" component={CartPage} />
    <Route path="/feed" component={Feed} />
    <Route path="/reels" component={ReelsPage} />
    <Route path="/login"><AuthPage /></Route>
    <Route path="/register"><AuthPage /></Route>
    <Route path="/verify-email"><AuthActionsPage /></Route>
    <Route path="/parental-consent"><AuthActionsPage /></Route>
    <Route path="/forgot-password"><AuthActionsPage /></Route>
    <Route path="/reset-password"><AuthActionsPage /></Route>
    <Route path="/dashboard" component={DashboardPage} />
    <Route path="/settings" component={Settings} />
    <Route path="/configuracoes/perfil" component={Settings} />
    <Route path="/profile/frames" component={FramesPage} />
    <Route path="/perfil/molduras" component={FramesPage} />
    <Route path="/preview/perfil">{import.meta.env.DEV ? <ProfilePreviewPage /> : <NotFound />}</Route>
    <Route path="/profile/:username" component={ProfilePage} />
    <Route path="/@:username" component={ProfilePage} />
    <Route path="/wallet/kobbi-coins" component={CoinsWalletPage} />
    <Route path="/favorites"><PlaceholderPage eyebrow="Seus salvos" title="Guarde suas próximas descobertas." description="Entre na sua conta para salvar produtos, posts, reels e vendedores favoritos." icon="favorites" /></Route>
    <Route path="/notifications" component={NotificationsPage} />
    <Route path="/messages" component={MessagesPage} />
    <Route path="/ranking" component={RankingPage} />
    <Route path="/seller/dashboard" component={SellerDashboard} />
    <Route path="/seller/verification" component={SellerDashboard} />
    <Route path="/seller/:username"><PlaceholderPage eyebrow="Perfil de vendedor" title="Perfil público em construção." description="Produtos, reputação e avaliações aparecerão aqui quando o vendedor estiver verificado." icon="seller" /></Route>
    <Route path="/admin" component={AdminDashboard} />
    <Route path="/terms"><PlaceholderPage eyebrow="Transparência" title="Termos de Uso" description="A documentação jurídica será publicada antes da operação comercial da plataforma." icon="legal" /></Route>
    <Route path="/privacy"><PlaceholderPage eyebrow="Privacidade" title="Política de Privacidade" description="A XOUD PLAY será preparada para boas práticas de proteção de dados e LGPD." icon="privacy" /></Route>
    <Route component={NotFound} />
  </Switch></WouterRouter>;
}

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="dark" switchable><TooltipProvider><Toaster /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
