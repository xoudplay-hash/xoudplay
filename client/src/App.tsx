import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Router as WouterRouter, Switch, useParams } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home, { LoginView } from "./pages/Home";

function ListingRoute() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  return <Home view="market-detail" listingId={Number.isFinite(id) ? id : undefined} />;
}

function Router() {
  const routerBase = typeof window !== "undefined" && window.location.hostname === "xoudplay-hash.github.io" ? "/xoudplay" : "";
  return <WouterRouter base={routerBase}><Switch>
    <Route path="/login" component={LoginView} />
    <Route path="/" component={() => <Home view="home" />} />
    <Route path="/market" component={() => <Home view="market" />} />
    <Route path="/market/:id" component={ListingRoute} />
    <Route path="/feed" component={() => <Home view="feed" />} />
    <Route path="/sell" component={() => <Home view="sell" />} />
    <Route path="/chat" component={() => <Home view="chat" />} />
    <Route path="/profile" component={() => <Home view="profile" />} />
    <Route path="/membership" component={() => <Home view="membership" />} />
    <Route path="/admin" component={() => <Home view="admin" />} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch></WouterRouter>;
}

export default function App() {
  return <ErrorBoundary>
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </ThemeProvider>
  </ErrorBoundary>;
}
