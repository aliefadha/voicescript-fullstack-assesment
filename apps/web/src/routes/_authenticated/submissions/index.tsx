import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@voicescript-fullstack-assesment/ui/components/card";
import { Input } from "@voicescript-fullstack-assesment/ui/components/input";
import { Skeleton } from "@voicescript-fullstack-assesment/ui/components/skeleton";
import { Button } from "@voicescript-fullstack-assesment/ui/components/button";
import { FileText, Download, ExternalLink, Trash2, Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { useSubmissions, useDeleteSubmission, useUpdateSubmission } from "@/hooks/use-submissions";
import { useUser } from "@/hooks/use-users";
import { authStore } from "@/lib/auth-store";

export const Route = createFileRoute("/_authenticated/submissions/")({
  component: SubmissionsPage,
});

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

function SubmissionsPage() {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const { data: submissions, isLoading, isError } = useSubmissions();
  const deleteSubmission = useDeleteSubmission();
  const updateSubmissionStatus = useUpdateSubmission();

  const BASE_URL = import.meta.env.VITE_SERVER_URL ?? "http://localhost:3000";

  // Helper to extract logged-in user id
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

  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [editingNotesValue, setEditingNotesValue] = useState("");

  const handleSaveNotes = (id: string, notes: string) => {
    updateSubmissionStatus.mutate({
      id,
      payload: {
        notes,
        idempotencyKey: self.crypto.randomUUID(),
      },
    }, {
      onSuccess: () => {
        setEditingNotesId(null);
      }
    });
  };

  // Filter submissions by status
  const filteredSubmissions = submissions?.filter((sub) => {
    if (filter === "ALL") return true;
    return sub.status === filter;
  });

  const handleStatusChange = (id: string, status: "PENDING" | "APPROVED" | "REJECTED") => {
    const loggedInId = getLoggedInUserId();
    updateSubmissionStatus.mutate({
      id,
      payload: {
        status,
        reviewedById: loggedInId || undefined,
        idempotencyKey: self.crypto.randomUUID(),
      },
    });
  };

  return (
    <div className="p-8 max-w-7xl">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-8">
        <div>
          <h1 className="text-foreground text-2xl font-semibold tracking-tight">
            Submissions
          </h1>
        </div>
      </div>

      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-semibold">All Submissions</CardTitle>
              <CardDescription>
                {submissions ? `${filteredSubmissions?.length ?? 0} of ${submissions.length} total` : "Loading…"}
              </CardDescription>
            </div>

            {/* Filter controls */}
            <div className="flex items-center gap-2">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as StatusFilter)}
                className="border-input bg-transparent h-8 rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Loading */}
          {isLoading && (
            <div className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="flex flex-col gap-1.5 flex-1">
                    <Skeleton className="h-3 w-48" />
                    <Skeleton className="h-2.5 w-64" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded" />
                  <Skeleton className="h-6 w-6 rounded" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {isError && (
            <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
              <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-xl mb-1">
                <FileText size={22} />
              </div>
              <p className="text-foreground text-sm font-medium">Failed to load submissions</p>
              <p className="text-muted-foreground text-xs">
                Check your connection or try again later.
              </p>
            </div>
          )}

          {/* Empty */}
          {!isLoading && !isError && filteredSubmissions?.length === 0 && (
            <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
              <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-xl mb-1">
                <FileText size={22} />
              </div>
              <p className="text-foreground text-sm font-medium">
                {filter !== "ALL" ? `No ${filter.toLowerCase()} submissions found` : "No submissions yet"}
              </p>
              <p className="text-muted-foreground text-xs">
                {filter !== "ALL"
                  ? "Try selecting a different status filter."
                  : "Upload documents to a job to register transcriptions."}
              </p>
            </div>
          )}

          {/* List */}
          {!isLoading && filteredSubmissions && filteredSubmissions.length > 0 && (
            <div className="divide-y divide-border">
              {filteredSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 px-5 py-4 hover:bg-muted/40 transition-colors"
                >
                  {/* Left: Job, Submitter, and Notes */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {sub.job ? (
                        <Link
                          to="/jobs/$jobId"
                          params={{ jobId: sub.jobId }}
                          className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5"
                        >
                          {sub.job.caseName}
                        </Link>
                      ) : (
                        <span className="text-xs font-semibold text-muted-foreground">Deleted Job</span>
                      )}
                      <span className="text-muted-foreground text-[10px]">·</span>
                      <span className="text-[11px] text-foreground font-medium">
                        Submitted by: {sub.submittedBy?.name || sub.submittedBy?.email}
                      </span>
                    </div>

                    {currentUser?.role === "EDITOR" ? (
                      <div className="pt-0.5">
                        {editingNotesId === sub.id ? (
                          <div className="flex items-center gap-2 mt-1">
                            <Input
                              className="h-7 py-0.5 text-xs max-w-md rounded-none bg-transparent"
                              value={editingNotesValue}
                              onChange={(e) => setEditingNotesValue(e.target.value)}
                              placeholder="Write submission remarks..."
                              autoFocus
                            />
                            <Button
                              size="sm"
                              className="h-7 px-2 py-0.5 text-[10px]"
                              onClick={() => handleSaveNotes(sub.id, editingNotesValue)}
                              disabled={updateSubmissionStatus.isPending}
                            >
                              Save
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 py-0.5 text-[10px]"
                              onClick={() => setEditingNotesId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : sub.notes ? (
                          <div className="flex items-center gap-2 group">
                            <p className="text-xs text-muted-foreground italic truncate max-w-3xl">
                              "{sub.notes}"
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNotesId(sub.id);
                                setEditingNotesValue(sub.notes || "");
                              }}
                              className="text-primary hover:text-primary/80 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 animate-none"
                              title="Edit remark"
                            >
                              <Pencil size={11} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNotesId(sub.id);
                              setEditingNotesValue("");
                            }}
                            className="inline-flex items-center gap-1 text-[10px] text-primary font-medium hover:underline"
                          >
                            <Plus size={10} />
                            Add Remark
                          </button>
                        )}
                      </div>
                    ) : (
                      sub.notes && (
                        <p className="text-xs text-muted-foreground italic truncate max-w-3xl">
                          "{sub.notes}"
                        </p>
                      )
                    )}

                    {sub.reviewedBy && (
                      <p className="text-[10px] text-muted-foreground font-medium">
                        Reviewed by: <span className="text-foreground">{sub.reviewedBy.name || sub.reviewedBy.email}</span>
                      </p>
                    )}

                    <div className="flex items-center gap-3 pt-0.5">
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(sub.createdAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>

                      {sub.documentUrl && (
                        <>
                          <span className="text-muted-foreground text-[10px]">·</span>
                          <a
                            href={`${BASE_URL}${sub.documentUrl}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                          >
                            <Download size={11} />
                            Download Document
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions and Status Dropdown */}
                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                    {/* Status Select */}
                    <div className="flex items-center gap-1.5">
                      {currentUser?.role === "EDITOR" ? (
                        <select
                          value={sub.status}
                          onChange={(e) => handleStatusChange(sub.id, e.target.value as any)}
                          className="text-[11px] border border-input rounded-none bg-transparent px-1.5 py-0.5 outline-none font-medium text-foreground focus:ring-1 focus:ring-primary"
                          disabled={updateSubmissionStatus.isPending}
                        >
                          <option value="PENDING">Pending</option>
                          <option value="APPROVED">Approved</option>
                          <option value="REJECTED">Rejected</option>
                        </select>
                      ) : (
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider select-none bg-muted/30 px-1.5 py-0.5 border border-border">
                          {sub.status}
                        </span>
                      )}

                    </div>

                    {/* Navigation Link to Job */}
                    <Link to="/jobs/$jobId" params={{ jobId: sub.jobId }}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-foreground"
                        title="View Job Details"
                      >
                        <ExternalLink size={13} />
                      </Button>
                    </Link>

                    {/* Delete button (Admin Only) */}
                    {currentUser?.role === "ADMIN" && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-destructive animate-none"
                        onClick={() => {
                          if (confirm("Are you sure you want to delete this submission?")) {
                            deleteSubmission.mutate(sub.id);
                          }
                        }}
                        disabled={deleteSubmission.isPending}
                      >
                        <Trash2 size={13} />
                      </Button>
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
