import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Button } from "@voicescript-fullstack-assesment/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@voicescript-fullstack-assesment/ui/components/card";
import { Input } from "@voicescript-fullstack-assesment/ui/components/input";
import { Label } from "@voicescript-fullstack-assesment/ui/components/label";
import { Eye, EyeOff, Mic2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useLogin } from "@/hooks/use-auth";
import { authStore } from "@/lib/auth-store";

export const Route = createFileRoute("/login")({
  beforeLoad: () => {
    if (authStore.getAccessToken()) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: LoginPage,
});

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginPage() {
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = (values: LoginFormValues) => {
    login.mutate(values);
  };

  return (
    <div className="bg-background min-h-svh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm rounded-xl border shadow-sm">
        <CardHeader className="border-b px-6 py-5">
          <div className="flex items-center justify-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="VoiceScript Logo"
              className="w-32 object-cover"
            />
          </div>
          <div className="mt-4 text-center">
            <h1 className="text-foreground text-xl font-semibold tracking-tight">
              Welcome back
            </h1>
            <p className="text-muted-foreground mt-1 text-xs">
              Sign in to your account to continue
            </p>
          </div>
        </CardHeader>

        <CardContent className="px-6 py-5">
          <form
            className="flex flex-col gap-4"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              {errors.email && (
                <p className="text-destructive text-xs">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="current-password"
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
                <p className="text-destructive text-xs">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              id="login-submit"
              type="submit"
              size="sm"
              className="mt-1 w-full"
              disabled={login.isPending}
            >
              {login.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
