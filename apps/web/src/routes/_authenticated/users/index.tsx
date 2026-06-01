import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@voicescript-fullstack-assesment/ui/components/card";
import { Skeleton } from "@voicescript-fullstack-assesment/ui/components/skeleton";
import { Button } from "@voicescript-fullstack-assesment/ui/components/button";
import { Users, UserCircle2, Pencil } from "lucide-react";
import { useState } from "react";

import { useUsers, useUser } from "@/hooks/use-users";
import { authStore } from "@/lib/auth-store";
import { Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/users/")({
  component: UsersPage,
});

const ROLE_OPTIONS = ["ADMIN", "EDITOR", "REPORTER"] as const;
type RoleFilter = (typeof ROLE_OPTIONS)[number] | "";

function UsersPage() {
  const [role, setRole] = useState<RoleFilter>("");
  const { data: users, isLoading, isError } = useUsers(role || undefined);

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

  return (
    <div className="p-8 max-w-7xl">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-8">
        <div>
          <h1 className="text-foreground text-2xl font-semibold tracking-tight">
            Users
          </h1>
        </div>
      </div>

      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-semibold">All Users</CardTitle>
              <CardDescription>
                {users ? `${users.length} ${role ? `${role.toLowerCase()}s` : "total"}` : "Loading…"}
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              {/* Role filter dropdown */}
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as RoleFilter)}
                className="border-input bg-transparent h-8 rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
              >
                <option value="">All roles</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <Link to="/users/create">
                <Button size="sm" className="gap-1.5">
                  New User
                </Button>
              </Link>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Loading */}
          {isLoading && (
            <div className="divide-y">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                  <Skeleton className="size-8 rounded-full shrink-0" />
                  <div className="flex flex-col gap-1.5 flex-1">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-2.5 w-48" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {isError && (
            <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
              <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-xl mb-1">
                <Users size={22} />
              </div>
              <p className="text-foreground text-sm font-medium">
                Failed to load users
              </p>
              <p className="text-muted-foreground text-xs">
                Check your connection or try again later.
              </p>
            </div>
          )}

          {/* Empty */}
          {!isLoading && !isError && users?.length === 0 && (
            <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
              <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-xl mb-1">
                <UserCircle2 size={22} />
              </div>
              <p className="text-foreground text-sm font-medium">
                {role ? `No ${role.toLowerCase()}s found` : "No users yet"}
              </p>
              <p className="text-muted-foreground text-xs">
                {role
                  ? "Try selecting a different role or clear the filter."
                  : "Users will appear here once they register."}
              </p>
            </div>
          )}

          {/* List */}
          {!isLoading && users && users.length > 0 && (
            <div className="divide-y">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                >
                  {/* Avatar */}
                  <div className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold uppercase">
                    {user.name?.[0] ?? user.email[0]}
                  </div>

                  {/* Info */}
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-foreground text-xs font-medium truncate">
                      {user.name ?? "—"}
                    </span>
                    <span className="text-muted-foreground text-[11px] truncate">
                      {user.email}
                    </span>
                  </div>

                  {/* Role badge */}
                  {(user as any).role && (
                    <span className="bg-muted text-muted-foreground inline-flex shrink-0 items-center rounded px-2 py-0.5 text-[10px] font-medium">
                      {(user as any).role}
                    </span>
                  )}

                  {/* Date + Edit */}
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-muted-foreground text-[11px] hidden sm:block">
                      {new Date(user.createdAt).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <Link to="/users/$userId" params={{ userId: user.id }}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil size={13} />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
