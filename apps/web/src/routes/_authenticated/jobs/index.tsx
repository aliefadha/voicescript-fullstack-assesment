import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@voicescript-fullstack-assesment/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@voicescript-fullstack-assesment/ui/components/card";
import { Skeleton } from "@voicescript-fullstack-assesment/ui/components/skeleton";
import { Briefcase, Pencil, Trash2, Eye } from "lucide-react";

import { useJobs, useDeleteJob } from "@/hooks/use-jobs";
import { useUser } from "@/hooks/use-users";
import { authStore } from "@/lib/auth-store";

export const Route = createFileRoute("/_authenticated/jobs/")({
  component: JobsPage,
});

function JobsPage() {
  const { data: jobs, isLoading, isError } = useJobs();
  const deleteJob = useDeleteJob();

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

  return (
    <div className="p-8 max-w-7xl">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-8">
          <h1 className="text-foreground text-2xl font-semibold tracking-tight">
            Jobs
          </h1>
      </div>

      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold">All Jobs</CardTitle>
              <CardDescription>
                {jobs ? `${jobs.length} total` : "Loading…"}
              </CardDescription>
            </div>
            {currentUser?.role === "ADMIN" && (
              <Link to="/jobs/create">
                <Button size="sm" className="gap-1.5">
                  + New Job
                </Button>
              </Link>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Loading */}
          {isLoading && (
            <div className="divide-y">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="flex flex-col gap-1.5 flex-1">
                    <Skeleton className="h-3 w-48" />
                    <Skeleton className="h-2.5 w-32" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-6 w-6 rounded" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {isError && (
            <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
              <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-xl mb-1">
                <Briefcase size={22} />
              </div>
              <p className="text-foreground text-sm font-medium">Failed to load jobs</p>
              <p className="text-muted-foreground text-xs">
                Check your connection or try again later.
              </p>
            </div>
          )}

          {/* Empty */}
          {!isLoading && !isError && jobs?.length === 0 && (
            <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
              <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-xl mb-1">
                <Briefcase size={22} />
              </div>
              <p className="text-foreground text-sm font-medium">No jobs yet</p>
              <p className="text-muted-foreground text-xs">
                Create a new job to get started.
              </p>
            </div>
          )}

          {/* List */}
          {!isLoading && jobs && jobs.length > 0 && (
            <div className="divide-y">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                >
                  {/* Info */}
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-foreground text-xs font-medium truncate">
                      {job.caseName}
                    </span>
                    <span className="text-muted-foreground text-[11px] truncate">
                      {job.location} · {job.duration} min
                    </span>
                  </div>

                  {/* Status badge */}
                  <span className="bg-muted text-muted-foreground inline-flex shrink-0 items-center rounded px-2 py-0.5 text-[10px] font-medium">
                    {job.status}
                  </span>

                  {/* Created date */}
                  <span className="text-muted-foreground text-[11px] shrink-0 hidden sm:block">
                    {new Date(job.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {currentUser?.role === "ADMIN" ? (
                      <>
                        <Link to="/jobs/$jobId" params={{ jobId: job.id }}>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Pencil size={13} />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-destructive"
                          disabled={deleteJob.isPending}
                          onClick={() => deleteJob.mutate(job.id)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </>
                    ) : (
                      <Link to="/jobs/$jobId" params={{ jobId: job.id }}>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Eye size={13} />
                        </Button>
                      </Link>
                    )}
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
