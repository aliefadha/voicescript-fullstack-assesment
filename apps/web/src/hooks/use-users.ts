import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import { userApi, type User, type CreateUserPayload, type UpdateUserPayload } from "@/services/user.service";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const userKeys = {
  all: ["users"] as const,
  lists: (role?: string, location?: string) => [...userKeys.all, "list", role ?? "all", location ?? "all"] as const,
  detail: (id: string) => [...userKeys.all, "detail", id] as const,
};

// ─── useUsers ─────────────────────────────────────────────────────────────────

export function useUsers(role?: string, location?: string) {
  return useQuery({
    queryKey: userKeys.lists(role, location),
    queryFn: () => userApi.getAll(role, location).then((res) => res.data),
  });
}

// ─── useUser ──────────────────────────────────────────────────────────────────

export function useUser(id: string) {
  return useQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => userApi.getById(id).then((res) => res.data),
    enabled: Boolean(id),
  });
}

// ─── useCreateUser ────────────────────────────────────────────────────────────

export function useCreateUser() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: CreateUserPayload) => userApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      toast.success("User created successfully");
      router.navigate({ to: "/users" });
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to create user");
    },
  });
}

// ─── useUpdateUser ────────────────────────────────────────────────────────────

export function useUpdateUser(userId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: UpdateUserPayload) => userApi.update(userId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({ queryKey: userKeys.detail(userId) });
      toast.success("User updated successfully");
      router.navigate({ to: "/users/$userId", params: {userId} });
    },
    onError: (error: Error) => {
      toast.error(error.message ?? "Failed to update user");
    },
  });
}

export type { User, CreateUserPayload, UpdateUserPayload };
