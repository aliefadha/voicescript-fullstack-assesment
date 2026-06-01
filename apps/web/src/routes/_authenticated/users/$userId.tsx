import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@voicescript-fullstack-assesment/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@voicescript-fullstack-assesment/ui/components/card";
import { Input } from "@voicescript-fullstack-assesment/ui/components/input";
import { Label } from "@voicescript-fullstack-assesment/ui/components/label";
import { Skeleton } from "@voicescript-fullstack-assesment/ui/components/skeleton";
import { ChevronLeft, Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useUser, useUpdateUser } from "@/hooks/use-users";
import { authStore } from "@/lib/auth-store";
import { Navigate } from "@tanstack/react-router";
import { useIndonesiaCities } from "@/hooks/use-cities";

export const Route = createFileRoute("/_authenticated/users/$userId")({
  component: UserDetailPage,
});

const editUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z
    .string()
    .optional()
    .refine((v) => !v || v.length >= 8, {
      message: "Password must be at least 8 characters",
    }),
  location: z.string().min(1, "Location is required"),
  role: z.enum(["ADMIN", "EDITOR", "REPORTER"], {
    message: "Select a valid role",
  }),
});

type EditUserFormValues = z.infer<typeof editUserSchema>;

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Admin" },
  { value: "EDITOR", label: "Editor" },
  { value: "REPORTER", label: "Reporter" },
] as const;


function UserDetailPage() {
  const { userId } = Route.useParams();
  const { data: user, isLoading, isError } = useUser(userId);
  const updateUser = useUpdateUser(userId);
  const [showPassword, setShowPassword] = useState(false);
  const { data: cities, isLoading: isCitiesLoading } = useIndonesiaCities();

  const getLoggedInUserId = (): string | null => {
    const token = authStore.getAccessToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split(".")[1])) as { id?: string; userId?: string; sub?: string };
      return payload.id || payload.userId || payload.sub || null;
    } catch {
      return null;
    }
  };

  const loggedInId = getLoggedInUserId();
  const { data: currentUser, isLoading: isUserLoading } = useUser(loggedInId || "");

  if (isUserLoading) {
    return (
      <div className="p-8 max-w-7xl space-y-6">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!currentUser || currentUser.role !== "ADMIN") {
    return <Navigate to="/dashboard" />;
  }

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name ?? "",
        email: user.email,
        password: "",
        location: (user as any).location ?? "",
        role: (user as any).role ?? "REPORTER",
      });
    }
  }, [user, reset]);

  const onSubmit = (values: EditUserFormValues) => {
    const { password, ...rest } = values;
    updateUser.mutate(password ? { ...rest, password } : rest);
  };

  const role = (user as any)?.role as string | undefined;
  const initials = user?.name
    ? user.name.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? "?";

  return (
    <div className="p-8 max-w-7xl space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <h1 className="text-foreground text-2xl font-semibold tracking-tight">
            {isLoading ? "Loading…" : (user?.name || "User Detail")}
          </h1>
        </div>
        <Link to="/users">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ChevronLeft size={14} />
            Back
          </Button>
        </Link>
      </div>

      {/* ── Profile card ─────────────────────────────────────── */}
      <Card className="rounded-xl">
        <CardContent className="px-5 py-5">
          {isLoading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-full shrink-0" />
              <div className="flex flex-col gap-2 flex-1">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-52" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
            </div>
          ) : isError ? (
            <p className="text-destructive text-sm">Failed to load user.</p>
          ) : user ? (
            <div className="flex items-center gap-4">
              {/* Avatar */}
              <div className="bg-primary/10 text-primary flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-bold">
                {initials}
              </div>
              {/* Info */}
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-foreground text-sm font-semibold truncate">
                  {user.name || "—"}
                </span>
                <span className="text-muted-foreground text-xs truncate">
                  {user.email}
                </span>
                <div className="flex items-center gap-2 mt-1">
                  {role && (
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold">
                      {role}
                    </span>
                  )}
                  {user.role !== "ADMIN" && (
                    <span className="bg-primary/10 text-primary inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                      Balance: IDR {user.balance ?? 0}
                    </span>
                  )}
                  <span className="text-muted-foreground text-[10px]">
                    Joined{" "}
                    {new Date(user.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* ── Historical Payments Card ─────────────────────────── */}
      {user && (user.role === "REPORTER" || user.role === "EDITOR") && (
        <Card className="rounded-xl">
          <CardHeader className="border-b px-5 py-4">
            <CardTitle className="text-sm font-semibold">Payment History</CardTitle>
          </CardHeader>
          <CardContent className="px-5 py-5">
            {user.payments && user.payments.length > 0 ? (
              <div className="divide-y divide-border border border-input rounded-none overflow-hidden">
                {user.payments.map((p) => (
                  <div key={p.id} className="flex justify-between items-center px-4 py-3 bg-muted/10 hover:bg-muted/20 transition-colors">
                    <div className="flex flex-col gap-1 min-w-0">
                      <Link to="/jobs/$jobId" params={{ jobId: p.jobId }} className="text-xs font-semibold text-primary hover:underline truncate">
                        {p.job?.caseName || "Job Link"}
                      </Link>
                      <span className="text-[10px] text-muted-foreground">
                        {p.type} · Paid on {new Date(p.createdAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-foreground shrink-0">IDR {p.amount}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-input py-6 text-center text-xs text-muted-foreground select-none rounded-none">
                No payment history recorded yet.
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle className="text-sm font-semibold">Edit Details</CardTitle>
        </CardHeader>

        <CardContent className="px-5 py-5">
          {isLoading && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-5">
                {[1, 2].map((_, i) => (
                  <div key={i} className="flex flex-col gap-1.5">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-8 w-full" />
              </div>
              <div className="grid grid-cols-2 gap-5">
                {[1, 2].map((_, i) => (
                  <div key={i} className="flex flex-col gap-1.5">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isLoading && !isError && (
            <form
              className="flex flex-col gap-5"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    placeholder="John Doe"
                    aria-invalid={!!errors.name}
                    {...register("name")}
                  />
                  {errors.name && (
                    <p className="text-destructive text-xs">{errors.name.message}</p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="email">Email address</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="off"
                    aria-invalid={!!errors.email}
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="text-destructive text-xs">{errors.email.message}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password">
                  New password{" "}
                  <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Leave blank to keep current"
                    autoComplete="new-password"
                    aria-invalid={!!errors.password}
                    className="pr-9"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex items-center px-2.5 transition-colors"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-destructive text-xs">{errors.password.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="location">Location</Label>
                  <select
                    id="location"
                    className="border-input bg-transparent h-8 w-full rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
                    aria-invalid={!!errors.location}
                    {...register("location")}
                    disabled={isCitiesLoading}
                  >
                    <option value="">{isCitiesLoading ? "Loading cities..." : "— Select City —"}</option>
                    {cities?.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  {errors.location && (
                    <p className="text-destructive text-xs">{errors.location.message}</p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="role">Role</Label>
                  <select
                    id="role"
                    aria-invalid={!!errors.role}
                    className="border-input bg-transparent h-8 w-full rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 aria-invalid:border-destructive"
                    {...register("role")}
                  >
                    {ROLE_OPTIONS.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  {errors.role && (
                    <p className="text-destructive text-xs">{errors.role.message}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => reset()}
                  disabled={!isDirty || updateUser.isPending}
                >
                  Reset
                </Button>
                <Button
                  id="edit-user-submit"
                  type="submit"
                  size="sm"
                  className="gap-1.5"
                  disabled={updateUser.isPending}
                >
                  {updateUser.isPending ? "Saving…" : "Save Changes"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
