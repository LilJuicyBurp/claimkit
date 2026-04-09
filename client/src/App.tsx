import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { AppSidebar } from "@/components/app-sidebar";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import ClaimWorkspace from "@/pages/claim-workspace";
import Evidence from "@/pages/evidence";
import Timeline from "@/pages/timeline";
import Inventory from "@/pages/inventory";
import Communications from "@/pages/communications";
import Checklist from "@/pages/checklist";
import ExportPage from "@/pages/export-page";
import Sharing from "@/pages/sharing";

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/claims/:id" component={ClaimWorkspace} />
      <Route path="/claims/:id/evidence" component={Evidence} />
      <Route path="/claims/:id/timeline" component={Timeline} />
      <Route path="/claims/:id/inventory" component={Inventory} />
      <Route path="/claims/:id/communications" component={Communications} />
      <Route path="/claims/:id/checklist" component={Checklist} />
      <Route path="/claims/:id/export" component={ExportPage} />
      <Route path="/claims/:id/sharing" component={Sharing} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router hook={useHashLocation}>
            <SidebarProvider>
              <AppSidebar />
              <SidebarInset>
                <header className="flex h-12 items-center border-b px-4">
                  <SidebarTrigger />
                </header>
                <main className="flex-1 p-6">
                  <AppRouter />
                </main>
              </SidebarInset>
            </SidebarProvider>
          </Router>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
