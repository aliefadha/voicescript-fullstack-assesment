import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@voicescript-fullstack-assesment/ui/components/card";
import { Skeleton } from "@voicescript-fullstack-assesment/ui/components/skeleton";
import {
  FileAudio,
  UserX,
} from "lucide-react";

import { useJobs } from "@/hooks/use-jobs";
import { useUsers, useUser } from "@/hooks/use-users";
import { authStore } from "@/lib/auth-store";
import type { JobStatus } from "@/services/job.service";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: DashboardPage,
});

const ALL_STATUSES: JobStatus[] = [
  "NEW",
  "ASSIGNED",
  "TRANSCRIBED",
  "REVIEWED",
  "COMPLETED",
];

function DashboardPage() {
  const { data: jobs, isLoading: jobsLoading } = useJobs();
  const { data: users, isLoading: usersLoading } = useUsers();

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
  const { data: currentUser } = useUser(loggedInId || "");

  const isLoading = jobsLoading || usersLoading;

  const totalJobs = jobs?.length ?? 0;

  const countByStatus = ALL_STATUSES.reduce<Record<JobStatus, number>>(
    (acc, s) => {
      acc[s] = jobs?.filter((j) => j.status === s).length ?? 0;
      return acc;
    },
    {} as Record<JobStatus, number>,
  );


  return (
    <div className="p-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">
          Dashboard
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ── Job list ─────────────────────────────────────────── */}
        <div className="lg:col-span-2">
          <Card className="rounded-xl">
            <CardHeader className="border-b px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">All Jobs</CardTitle>
                </div>
                <Link
                  to="/jobs"
                  className="text-muted-foreground hover:text-foreground text-xs transition-colors"
                >
                  View all →
                </Link>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {isLoading && (
                <div className="divide-y">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                      <div className="flex flex-col gap-1.5 flex-1">
                        <Skeleton className="h-3 w-44" />
                        <Skeleton className="h-2.5 w-28" />
                      </div>
                      <Skeleton className="h-5 w-20 rounded shrink-0" />
                      <Skeleton className="h-2.5 w-16 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {!isLoading && (!jobs || jobs.length === 0) && (
                <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
                  <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-xl mb-1">
                    <FileAudio size={22} />
                  </div>
                  <p className="text-foreground text-sm font-medium">No jobs yet</p>
                  <p className="text-muted-foreground text-xs">
                    Create your first job to get started.
                  </p>
                </div>
              )}

              {!isLoading && jobs && jobs.length > 0 && (
                <div className="divide-y">
                  {jobs.map((job) => (
                    <Link
                      key={job.id}
                      to="/jobs/$jobId"
                      params={{ jobId: job.id }}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-muted/40 transition-colors"
                    >
                      {/* Info */}
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-foreground text-xs font-medium truncate">
                          {job.caseName}
                        </span>
                        <span className="text-muted-foreground text-[11px] truncate">
                          {job.location} · {job.duration} min
                           {currentUser?.role === "REPORTER" && ` · Reporter Payout: IDR ${job.reporterPayment * job.duration}`}
                           {currentUser?.role === "EDITOR" && ` · Editor Payout: IDR ${job.editorPayment}`}
                        </span>
                      </div>

                      {/* Status — plain text badge, no colour */}
                      <span className="bg-muted text-muted-foreground inline-flex shrink-0 items-center rounded px-2 py-0.5 text-[10px] font-medium">
                        {job.status}
                      </span>

                      {/* Date */}
                      <span className="text-muted-foreground text-[10px] shrink-0 hidden sm:block">
                        {new Date(job.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Right column ─────────────────────────────────────── */}
        <div className="flex flex-col gap-6">
          {/* Status breakdown */}
          <Card className="rounded-xl">
            <CardHeader className="border-b px-5 py-4">
              <CardTitle className="text-sm font-semibold">By Status</CardTitle>
            </CardHeader>
            <CardContent className="px-5 py-4 flex flex-col gap-3">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Skeleton className="h-3 flex-1" />
                      <Skeleton className="h-3 w-6" />
                    </div>
                  ))
                : ALL_STATUSES.map((status) => {
                    const count = countByStatus[status];
                    const pct = totalJobs
                      ? Math.round((count / totalJobs) * 100)
                      : 0;
                    return (
                      <div key={status} className="flex items-center gap-2.5">
                        <span className="text-foreground text-xs flex-1 capitalize">
                          {status[0] + status.slice(1).toLowerCase()}
                        </span>
                        {/* Bar */}
                        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-foreground/30"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-muted-foreground text-[11px] w-5 text-right tabular-nums">
                          {count}
                        </span>
                      </div>
                    );
                  })}
            </CardContent>
          </Card>

          {/* Team members */}
          {currentUser?.role === "ADMIN" && (
            <Card className="rounded-xl">
              <CardHeader className="border-b px-5 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold">Registered users</CardTitle>
                  </div>
                  <Link
                    to="/users"
                    className="text-muted-foreground hover:text-foreground text-xs transition-colors"
                  >
                    View all →
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading && (
                  <div className="divide-y">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-3 px-5 py-3">
                        <Skeleton className="size-7 rounded-full shrink-0" />
                        <div className="flex flex-col gap-1.5 flex-1">
                          <Skeleton className="h-3 w-24" />
                          <Skeleton className="h-2.5 w-32" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {!isLoading && users && users.length === 0 && (
                  <div className="flex items-center gap-2 px-5 py-4">
                    <UserX size={14} className="text-muted-foreground" />
                    <p className="text-muted-foreground text-xs">No users yet</p>
                  </div>
                )}
                {!isLoading && users && users.length > 0 && (
                  <div className="divide-y">
                    {users.slice(0, 6).map((user) => (
                      <Link
                        key={user.id}
                        to="/users/$userId"
                        params={{ userId: user.id }}
                        className="flex items-center gap-3 px-5 py-3 hover:bg-muted/40 transition-colors"
                      >
                        <div className="bg-muted text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold uppercase">
                          {user.name?.[0] ?? user.email[0]}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-foreground text-xs font-medium truncate">
                            {user.name || "—"}
                          </span>
                          <span className="text-muted-foreground text-[10px] truncate">
                            {user.email}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
