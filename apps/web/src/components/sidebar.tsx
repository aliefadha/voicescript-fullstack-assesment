import { Link, useRouterState } from "@tanstack/react-router";
import { Button } from "@voicescript-fullstack-assesment/ui/components/button";
import { Briefcase, LayoutDashboard, LogOut, Mic2, Users, FileText, DollarSign } from "lucide-react";

import { useLogout } from "@/hooks/use-auth";
import { useUser } from "@/hooks/use-users";
import { authStore } from "@/lib/auth-store";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard size={16} />,
  },
  {
    to: "/users",
    label: "Users",
    icon: <Users size={16} />,
  },
  {
    to: "/jobs",
    label: "Jobs",
    icon: <Briefcase size={16} />,
  },
  {
    to: "/submissions",
    label: "Submissions",
    icon: <FileText size={16} />,
  },
  {
    to: "/payments",
    label: "Payments",
    icon: <DollarSign size={16} />,
  },
];

export default function Sidebar() {
  const logout = useLogout();
  const { location } = useRouterState();

  const getLoggedInUserId = (): string | null => {
    const token = authStore.getAccessToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split(".")[1])) as { id?: string; userId?: string; sub?: string };
      return payload.id || payload.userId || payload.sub || null;
    } catch {
      return null;
    }
  };

  const loggedInId = getLoggedInUserId();
  const { data: currentUser } = useUser(loggedInId || "");

  return (
    <aside className="bg-sidebar border-sidebar-border flex h-svh w-60 shrink-0 flex-col border-r">
      {/* Brand */}
      <div className="flex items-center gap-2.5 border-b border-sidebar-border px-4 py-4">
        <img
          src="/logo.jpg"
          alt="VoiceScript Logo"
          className="w-32 mx-auto object-cover"
        />
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-0.5 p-3">
        <p className="text-muted-foreground mb-1 px-2 text-[10px] font-semibold uppercase tracking-widest">
          Menu
        </p>
        {navItems.map(({ to, label, icon }) => {
          if (label === "Users" && currentUser?.role !== "ADMIN") {
            return null;
          }
          const isActive = location.pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className={[
                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              ].join(" ")}
            >
              <span className="shrink-0">{icon}</span>
              <span className="flex-1">{label}</span>
              {isActive && (
                <span className="bg-sidebar-primary size-1.5 rounded-full" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-sidebar-border p-3">
        <Button
          id="sidebar-logout"
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 w-full justify-start gap-2.5"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          <LogOut size={16} />
          <span>{logout.isPending ? "Signing out…" : "Sign out"}</span>
        </Button>
      </div>
    </aside>
  );
}
