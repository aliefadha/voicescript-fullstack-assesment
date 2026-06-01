const ACCESS_TOKEN_KEY = "vs_access_token";
const REFRESH_TOKEN_KEY = "vs_refresh_token";

export const authStore = {
  getAccessToken(): string | null {
    const value = localStorage.getItem(ACCESS_TOKEN_KEY);
    return value && value !== "undefined" && value !== "null" ? value : null;
  },

  getRefreshToken(): string | null {
    const value = localStorage.getItem(REFRESH_TOKEN_KEY);
    return value && value !== "undefined" && value !== "null" ? value : null;
  },

  setTokens(accessToken: string, refreshToken: string | undefined | null): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  },

  setAccessToken(accessToken: string): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  },

  clear(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },

  /** Returns true when the stored access token is missing or within `bufferSeconds` of expiry. */
  isAccessTokenExpired(bufferSeconds = 60): boolean {
    const token = this.getAccessToken();
    if (!token) return true;
    try {
      const payload = JSON.parse(atob(token.split(".")[1])) as { exp: number };
      return Date.now() / 1000 >= payload.exp - bufferSeconds;
    } catch {
      return true;
    }
  },
};
