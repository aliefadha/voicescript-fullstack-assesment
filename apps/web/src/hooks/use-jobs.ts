import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import {
  jobApi,
  type Job,
  type JobDetail,
  type JobResponse,
  type CreateJobPayload,
  type UpdateJobPayload,
} from "@/services/job.service";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const jobKeys = {
  all: ["jobs"] as const,
  lists: () => [...jobKeys.all, "list"] as const,
  detail: (id: string) => [...jobKeys.all, "detail", id] as const,
};

// ─── useJobs ──────────────────────────────────────────────────────────────────

export function useJobs() {
  return useQuery({
    queryKey: jobKeys.lists(),
    queryFn: () => jobApi.getAll().then((res) => res.data),
  });
}

// ─── useJob ───────────────────────────────────────────────────────────────────

export function useJob(id: string) {
  return useQuery({
    queryKey: jobKeys.detail(id),
    queryFn: () => jobApi.getById(id).then((res) => res.data),
    enabled: Boolean(id),
  });
}

// ─── useCreateJob ─────────────────────────────────────────────────────────────

export function useCreateJob(options?: { onAfterSuccess?: (job: JobResponse) => Promise<void> | void }) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: CreateJobPayload) => jobApi.create(payload),
    onSuccess: async (data) => {
      if (options?.onAfterSuccess) {
        await options.onAfterSuccess(data);
      }
      queryClient.invalidateQueries({ queryKey: jobKeys.lists() });
      toast.success("Job created successfully");
      router.navigate({ to: "/jobs" });
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to create job");
    },
  });
}

// ─── useUpdateJob ─────────────────────────────────────────────────────────────

export function useUpdateJob(jobId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: UpdateJobPayload) => jobApi.update(jobId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: jobKeys.lists() });
      queryClient.invalidateQueries({ queryKey: jobKeys.detail(jobId) });
      toast.success("Job updated successfully");
      router.navigate({ to: "/jobs/$jobId", params: {jobId}});
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to update job");
    },
  });
}

// ─── useDeleteJob ─────────────────────────────────────────────────────────────

export function useDeleteJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => jobApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: jobKeys.lists() });
      toast.success("Job deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to delete job");
    },
  });
}

// ─── useUploadJobAudio ────────────────────────────────────────────────────────

export function useUploadJobAudio(jobId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => jobApi.uploadAudio(jobId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: jobKeys.detail(jobId) });
      toast.success("Audio uploaded successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to upload audio");
    },
  });
}

export type { Job, JobDetail, CreateJobPayload, UpdateJobPayload };
