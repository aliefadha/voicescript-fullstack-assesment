import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import Sidebar from "@/components/sidebar";
import { authStore } from "@/lib/auth-store";
import { useSessionGuard } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (!authStore.getAccessToken()) {
      throw redirect({ to: "/login" });
    }
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  useSessionGuard();

  return (
    <div className="flex h-svh overflow-hidden bg-background">
      <Sidebar />
      <main className="min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
