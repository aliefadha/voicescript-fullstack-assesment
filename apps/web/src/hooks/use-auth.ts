import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import { authStore } from "@/lib/auth-store";
import { authApi, type LoginPayload } from "@/services/auth.service";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const authKeys = {
  all: ["auth"] as const,
  session: () => [...authKeys.all, "session"] as const,
};

// ─── useLogin ─────────────────────────────────────────────────────────────────

export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (data) => {
      const { accessToken, refreshToken } = data.data;
      authStore.setTokens(accessToken, refreshToken);
      queryClient.invalidateQueries({ queryKey: authKeys.session() });
      toast.success("Logged in successfully");
      router.navigate({ to: "/" });
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Login failed");
    },
  });
}

// ─── useLogout ────────────────────────────────────────────────────────────────

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => {
      const refreshToken = authStore.getRefreshToken();
      if (!refreshToken) {
        // Nothing to revoke on the server — just clear locally
        return Promise.resolve({ message: "Logged out" });
      }
      return authApi.logout({ refreshToken });
    },
    onSuccess: () => {
      authStore.clear();
      queryClient.clear();
      toast.success("Logged out successfully");
      router.navigate({ to: "/" });
    },
    onError: () => {
      // Server-side revocation failed (e.g. token already expired).
      // Local state is cleared — the user is effectively logged out.
      authStore.clear();
      queryClient.clear();
      toast.success("Logged out successfully");
      router.navigate({ to: "/" });
    },
  });
}

// ─── useRefresh ───────────────────────────────────────────────────────────────

export function useRefresh() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      const refreshToken = authStore.getRefreshToken();
      if (!refreshToken) throw new Error("No refresh token available");
      return authApi.refresh({ refreshToken });
    },
    onSuccess: (data) => {
      authStore.setAccessToken(data.accessToken);
      queryClient.invalidateQueries({ queryKey: authKeys.session() });
    },
    onError: () => {
      authStore.clear();
      queryClient.clear();
    },
  });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Returns true when there is a stored access token (optimistic auth check). */
export function useIsAuthenticated(): boolean {
  return Boolean(authStore.getAccessToken());
}

// ─── useSessionGuard ──────────────────────────────────────────────────────────

/**
 * Mount this inside any authenticated layout.
 * - On startup: if the access token is expired (or missing) but a refresh token
 *   exists, attempts a silent refresh before the page renders.
 * - On tab focus: re-validates the session so users returning after a long idle
 *   don't hit broken API calls.
 * - On failure: clears local auth state and redirects straight to /login.
 */
export function useSessionGuard() {
  const router = useRouter();

  useEffect(() => {
    const tryRefresh = async () => {
      if (!authStore.isAccessTokenExpired()) return; // token still valid, nothing to do

      const refreshToken = authStore.getRefreshToken();
      if (!refreshToken) {
        // No refresh token either — force logout
        authStore.clear();
        router.navigate({ to: "/login" });
        return;
      }

      try {
        const result = await authApi.refresh({ refreshToken });
        authStore.setAccessToken(result.accessToken);
      } catch {
        authStore.clear();
        router.navigate({ to: "/login" });
      }
    };

    tryRefresh();
    window.addEventListener("focus", tryRefresh);
    return () => window.removeEventListener("focus", tryRefresh);
  }, [router]);
}
