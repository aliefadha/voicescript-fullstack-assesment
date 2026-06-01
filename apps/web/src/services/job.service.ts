import { apiRequest } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

export type JobStatus = "NEW" | "ASSIGNED" | "TRANSCRIBED" | "REVIEWED" | "COMPLETED";

export interface Job {
  id: string;
  caseName: string;
  location: string;
  isRemote: boolean;
  duration: number;
  status: JobStatus;
  audioUrl: string | null;
  reporterPayment: number;
  editorPayment: number;
  idempotencyKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobDetail extends Job {
  reporter: { id: string; name: string; email: string } | null;
  editor: { id: string; name: string; email: string } | null;
}

export interface JobsResponse {
  success: boolean;
  data: Job[];
  message: string;
}

export interface JobResponse {
  success: boolean;
  data: JobDetail;
  message: string;
}

export interface CreateJobPayload {
  caseName: string;
  duration: number;
  location: string;
  isRemote?: boolean;
  status?: JobStatus;
  reporterId?: string;
  editorId?: string;
  reporterPayment: number;
  editorPayment: number;
}

export interface UpdateJobPayload {
  caseName?: string;
  duration?: number;
  location?: string;
  isRemote?: boolean;
  status?: JobStatus;
  reporterId?: string | null;
  editorId?: string | null;
  reporterPayment?: number;
  editorPayment?: number;
  idempotencyKey?: string;
}

// ─── Job API calls ────────────────────────────────────────────────────────────

export const jobApi = {
  getAll(): Promise<JobsResponse> {
    return apiRequest<JobsResponse>("/jobs");
  },

  getById(id: string): Promise<JobResponse> {
    return apiRequest<JobResponse>(`/jobs/${id}`);
  },

  create(payload: CreateJobPayload): Promise<JobResponse> {
    return apiRequest<JobResponse, CreateJobPayload>("/jobs", {
      method: "POST",
      body: payload,
    });
  },

  update(id: string, payload: UpdateJobPayload): Promise<JobResponse> {
    return apiRequest<JobResponse, UpdateJobPayload>(`/jobs/${id}`, {
      method: "PATCH",
      body: payload,
    });
  },

  remove(id: string): Promise<{ success: boolean; data: null; message: string }> {
    return apiRequest(`/jobs/${id}`, { method: "DELETE" });
  },

  async uploadAudio(id: string, file: File): Promise<JobResponse> {
    const { authStore } = await import("@/lib/auth-store");
    const BASE_URL = import.meta.env.VITE_SERVER_URL ?? "http://localhost:3000";
    const formData = new FormData();
    formData.append("audio", file);

    const token = authStore.getAccessToken();
    const res = await fetch(`${BASE_URL}/api/jobs/${id}/audio`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    if (!res.ok) {
      let message = res.statusText;
      try {
        const err = (await res.json()) as { message?: string };
        message = err.message ?? message;
      } catch { /* ignore */ }
      throw new Error(message);
    }

    return res.json() as Promise<JobResponse>;
  },
};
