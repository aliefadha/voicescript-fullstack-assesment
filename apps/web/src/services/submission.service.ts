import { apiRequest } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SubmissionStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface Submission {
  id: string;
  jobId: string;
  submittedById: string;
  reviewedById: string | null;
  documentUrl: string | null;
  notes: string | null;
  status: SubmissionStatus;
  idempotencyKey: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SubmissionDetail extends Submission {
  job?: { id: string; caseName: string };
  submittedBy?: { id: string; name: string; email: string };
  reviewedBy?: { id: string; name: string; email: string } | null;
}

export interface SubmissionsResponse {
  success: boolean;
  data: SubmissionDetail[];
  message: string;
}

export interface SubmissionResponse {
  success: boolean;
  data: Submission;
  message: string;
}

export interface CreateSubmissionPayload {
  jobId: string;
  submittedById: string;
  reviewedById?: string;
  notes?: string;
  status?: SubmissionStatus;
}

export interface UpdateSubmissionPayload {
  reviewedById?: string;
  notes?: string;
  status?: SubmissionStatus;
  idempotencyKey?: string;
}

// ─── Submission API calls ──────────────────────────────────────────────────────

export const submissionApi = {
  getAll(): Promise<SubmissionsResponse> {
    return apiRequest<SubmissionsResponse>("/submissions");
  },

  getByJob(jobId: string): Promise<SubmissionsResponse> {
    return apiRequest<SubmissionsResponse>(`/submissions/job/${jobId}`);
  },

  create(payload: CreateSubmissionPayload): Promise<SubmissionResponse> {
    return apiRequest<SubmissionResponse, CreateSubmissionPayload>("/submissions", {
      method: "POST",
      body: payload,
    });
  },

  update(id: string, payload: UpdateSubmissionPayload): Promise<SubmissionResponse> {
    return apiRequest<SubmissionResponse, UpdateSubmissionPayload>(`/submissions/${id}`, {
      method: "PATCH",
      body: payload,
    });
  },

  remove(id: string): Promise<{ success: boolean; data: null; message: string }> {
    return apiRequest(`/submissions/${id}`, { method: "DELETE" });
  },

  async uploadDocument(id: string, file: File): Promise<SubmissionResponse> {
    const { authStore } = await import("@/lib/auth-store");
    const BASE_URL = import.meta.env.VITE_SERVER_URL ?? "http://localhost:3000";
    const formData = new FormData();
    formData.append("document", file);

    const token = authStore.getAccessToken();
    const res = await fetch(`${BASE_URL}/api/submissions/${id}/document`, {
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

    return res.json() as Promise<SubmissionResponse>;
  },
};
