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
import { ChevronLeft, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useCreateUser, useUser } from "@/hooks/use-users";
import { authStore } from "@/lib/auth-store";
import { Navigate } from "@tanstack/react-router";
import { Skeleton } from "@voicescript-fullstack-assesment/ui/components/skeleton";
import { useIndonesiaCities } from "@/hooks/use-cities";

export const Route = createFileRoute("/_authenticated/users/create")({
  component: CreateUserPage,
});

const createUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  location: z.string().min(1, "Location is required"),
  role: z.enum(["ADMIN", "EDITOR", "REPORTER"], {
    message: "Select a valid role",
  }),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Admin" },
  { value: "EDITOR", label: "Editor" },
  { value: "REPORTER", label: "Reporter" },
] as const;

function CreateUserPage() {
  const createUser = useCreateUser();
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
    formState: { errors },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
  });

  const onSubmit = (values: CreateUserFormValues) => {
    createUser.mutate(values);
  };

  return (
    <div className="p-8 max-w-7xl">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="flex-1">
          <h1 className="text-foreground text-2xl font-semibold tracking-tight">
            New User
          </h1>
        </div>
        <Link to="/users">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ChevronLeft size={14} />
            Back
          </Button>
        </Link>
      </div>

      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-2">
          <CardTitle className="text-sm font-semibold">User Details</CardTitle>
        </CardHeader>

        <CardContent className="px-5 py-5">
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
                  placeholder="john@example.com"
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
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 8 characters"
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
                  <option value="" disabled hidden>
                    Select a role…
                  </option>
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
              <Link to="/users">
                <Button type="button" variant="outline" size="sm">
                  Cancel
                </Button>
              </Link>
              <Button
                id="create-user-submit"
                type="submit"
                size="sm"
                className="gap-1.5"
                disabled={createUser.isPending}
              >
                {createUser.isPending ? "Creating…" : "Create User"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
