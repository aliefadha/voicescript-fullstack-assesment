import { createFileRoute, redirect } from "@tanstack/react-router";

import { authStore } from "@/lib/auth-store";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    if (authStore.getAccessToken()) {
      throw redirect({ to: "/dashboard" });
    }
    throw redirect({ to: "/login" });
  },
});
