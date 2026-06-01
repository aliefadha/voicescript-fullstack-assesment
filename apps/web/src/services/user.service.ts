import { apiRequest } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PaymentHistoryItem {
  id: string;
  jobId: string;
  userId: string;
  amount: number;
  type: string;
  createdAt: string;
  job: {
    id: string;
    caseName: string;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role?: "ADMIN" | "EDITOR" | "REPORTER";
  payments?: PaymentHistoryItem[];
  balance?: number;
  location?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UsersResponse {
  success: boolean;
  data: User[];
  message: string;
}

export interface UserResponse {
  success: boolean;
  data: User;
  message: string;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  location: string;
  role: "ADMIN" | "EDITOR" | "REPORTER";
}

export type UpdateUserPayload = Partial<CreateUserPayload>;

// ─── User API calls ───────────────────────────────────────────────────────────

export const userApi = {
  getAll(role?: string, location?: string): Promise<UsersResponse> {
    let url = "/users";
    const params = new URLSearchParams();
    if (role) params.append("role", role);
    if (location) params.append("location", location);
    const queryString = params.toString();
    if (queryString) url += `?${queryString}`;
    return apiRequest<UsersResponse>(url);
  },

  getById(id: string): Promise<UserResponse> {
    return apiRequest<UserResponse>(`/users/${id}`);
  },

  create(payload: CreateUserPayload): Promise<UserResponse> {
    return apiRequest<UserResponse, CreateUserPayload>("/users", {
      method: "POST",
      body: payload,
    });
  },

  update(id: string, payload: UpdateUserPayload): Promise<UserResponse> {
    return apiRequest<UserResponse, UpdateUserPayload>(`/users/${id}`, {
      method: "PATCH",
      body: payload,
    });
  },
};
