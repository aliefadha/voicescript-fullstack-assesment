import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  submissionApi,
  type Submission,
  type SubmissionDetail,
  type CreateSubmissionPayload,
  type UpdateSubmissionPayload,
  type SubmissionResponse,
} from "@/services/submission.service";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const submissionKeys = {
  all: ["submissions"] as const,
  lists: () => [...submissionKeys.all, "list"] as const,
  byJob: (jobId: string) => [...submissionKeys.all, "job", jobId] as const,
};

// ─── useSubmissions ───────────────────────────────────────────────────────────

export function useSubmissions() {
  return useQuery({
    queryKey: submissionKeys.lists(),
    queryFn: () => submissionApi.getAll().then((res) => res.data),
  });
}

// ─── useJobSubmissions ────────────────────────────────────────────────────────

export function useJobSubmissions(jobId: string) {
  return useQuery({
    queryKey: submissionKeys.byJob(jobId),
    queryFn: () => submissionApi.getByJob(jobId).then((res) => res.data),
    enabled: Boolean(jobId),
  });
}

// ─── useCreateSubmission ──────────────────────────────────────────────────────

export function useCreateSubmission(options?: {
  onAfterSuccess?: (submission: SubmissionResponse) => Promise<void> | void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateSubmissionPayload) => submissionApi.create(payload),
    onSuccess: async (data) => {
      if (options?.onAfterSuccess) {
        await options.onAfterSuccess(data);
      }
      queryClient.invalidateQueries({ queryKey: submissionKeys.lists() });
      if (data.data?.jobId) {
        queryClient.invalidateQueries({ queryKey: submissionKeys.byJob(data.data.jobId) });
      }
      toast.success("Submission registered successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to create submission");
    },
  });
}

// ─── useUpdateSubmission ──────────────────────────────────────────────────────

export function useUpdateSubmission(jobId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateSubmissionPayload }) =>
      submissionApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: submissionKeys.lists() });
      if (jobId) {
        queryClient.invalidateQueries({ queryKey: submissionKeys.byJob(jobId) });
      }
      toast.success("Submission updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to update submission");
    },
  });
}

// ─── useDeleteSubmission ──────────────────────────────────────────────────────

export function useDeleteSubmission(jobId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => submissionApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: submissionKeys.lists() });
      if (jobId) {
        queryClient.invalidateQueries({ queryKey: submissionKeys.byJob(jobId) });
      }
      toast.success("Submission deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to delete submission");
    },
  });
}

// ─── useUploadSubmissionDocument ──────────────────────────────────────────────

export function useUploadSubmissionDocument(jobId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      submissionApi.uploadDocument(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: submissionKeys.lists() });
      if (jobId) {
        queryClient.invalidateQueries({ queryKey: submissionKeys.byJob(jobId) });
      }
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to upload document");
    },
  });
}

export type { Submission, SubmissionDetail, CreateSubmissionPayload, UpdateSubmissionPayload };
