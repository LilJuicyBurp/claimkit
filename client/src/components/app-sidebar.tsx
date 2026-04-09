import { Link, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { Shield, LayoutDashboard, FileImage, Clock, Package, MessageSquare, CheckSquare, Download, Share2, Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const claimNavItems = [
  { label: "Evidence", icon: FileImage, path: "evidence" },
  { label: "Timeline", icon: Clock, path: "timeline" },
  { label: "Inventory", icon: Package, path: "inventory" },
  { label: "Communications", icon: MessageSquare, path: "communications" },
  { label: "Checklist", icon: CheckSquare, path: "checklist" },
  { label: "Export", icon: Download, path: "export" },
  { label: "Sharing", icon: Share2, path: "sharing" },
];

export function AppSidebar() {
  const { theme, toggleTheme } = useTheme();
  const [location] = useHashLocation();

  // Extract claim ID from path like /claims/1/evidence
  const claimMatch = location.match(/^\/claims\/(\d+)/);
  const claimId = claimMatch ? claimMatch[1] : null;

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Shield className="h-4 w-4" />
          </div>
          <span className="text-lg font-semibold">ClaimKit</span>
        </Link>
      </SidebarHeader>

      <Separator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === "/" || location === ""} data-testid="nav-dashboard">
                  <Link href="/">
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {claimId && (
          <SidebarGroup>
            <SidebarGroupLabel>Claim</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === `/claims/${claimId}`} data-testid="nav-claim-overview">
                    <Link href={`/claims/${claimId}`}>
                      <LayoutDashboard className="h-4 w-4" />
                      <span>Overview</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {claimNavItems.map((item) => (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === `/claims/${claimId}/${item.path}`}
                      data-testid={`nav-${item.path}`}
                    >
                      <Link href={`/claims/${claimId}/${item.path}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          className="w-full justify-start gap-2"
          data-testid="theme-toggle"
        >
          {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          <span>{theme === "light" ? "Dark mode" : "Light mode"}</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
