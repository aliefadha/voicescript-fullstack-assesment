import { apiRequest } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
  };
}

export interface RefreshPayload {
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface LogoutPayload {
  refreshToken: string;
}

export interface LogoutResponse {
  message: string;
}

// ─── Auth API calls ───────────────────────────────────────────────────────────

export const authApi = {
  login(payload: LoginPayload): Promise<LoginResponse> {
    return apiRequest<LoginResponse, LoginPayload>("/auth/login", {
      method: "POST",
      body: payload,
      auth: false,
    });
  },

  refresh(payload: RefreshPayload): Promise<RefreshResponse> {
    return apiRequest<RefreshResponse, RefreshPayload>("/auth/refresh", {
      method: "POST",
      body: payload,
      auth: false,
      skipRefresh: true,
    });
  },

  logout(payload: LogoutPayload): Promise<LogoutResponse> {
    return apiRequest<LogoutResponse, LogoutPayload>("/auth/logout", {
      method: "POST",
      body: payload,
    });
  },
};
