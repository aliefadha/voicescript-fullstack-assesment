import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@voicescript-fullstack-assesment/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@voicescript-fullstack-assesment/ui/components/card";
import { Input } from "@voicescript-fullstack-assesment/ui/components/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@voicescript-fullstack-assesment/ui/components/dialog";
import { Label } from "@voicescript-fullstack-assesment/ui/components/label";
import { Skeleton } from "@voicescript-fullstack-assesment/ui/components/skeleton";
import {
  Briefcase, ChevronLeft, Music, Upload, X, FileText, Download, Trash2, ExternalLink,
  Plus, Pencil
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useJob, useUpdateJob, useUploadJobAudio } from "@/hooks/use-jobs";
import { useUsers, useUser } from "@/hooks/use-users";
import { useIndonesiaCities } from "@/hooks/use-cities";
import {
  useJobSubmissions,
  useCreateSubmission,
  useUpdateSubmission,
  useDeleteSubmission,
  useUploadSubmissionDocument,
} from "@/hooks/use-submissions";
import { authStore } from "@/lib/auth-store";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/jobs/$jobId")({
  component: JobDetailPage,
});

const JOB_STATUS_VALUES = ["NEW", "ASSIGNED", "TRANSCRIBED", "REVIEWED", "COMPLETED"] as const;

const editJobSchema = z.object({
  caseName: z.string().min(1, "Case name is required"),
  duration: z.number()
    .transform((val) => (Number.isNaN(val) ? 0 : val))
    .pipe(z.number().min(0, "Duration must be greater than or equal to 0")),
  location: z.string().min(1, "Location is required"),
  isRemote: z.boolean().optional(),
  status: z.enum(JOB_STATUS_VALUES).optional(),
  reporterId: z.string().optional(),
  editorId: z.string().optional(),
  reporterPayment: z.number()
    .transform((val) => (Number.isNaN(val) ? 0 : val))
    .pipe(z.number().min(0, "Reporter payment must be greater than or equal to 0")),
  editorPayment: z.number()
    .transform((val) => (Number.isNaN(val) ? 0 : val))
    .pipe(z.number().min(0, "Editor payment must be greater than or equal to 0")),
});

type EditJobFormValues = z.infer<typeof editJobSchema>;

const STATUS_OPTIONS = JOB_STATUS_VALUES.map((v) => ({
  value: v,
  label: v[0] + v.slice(1).toLowerCase(),
}));


function JobDetailPage() {
  const { jobId } = Route.useParams();
  const { data: job, isLoading, isError } = useJob(jobId);
  const updateJob = useUpdateJob(jobId);
  const uploadAudio = useUploadJobAudio(jobId);
  const { data: cities, isLoading: isCitiesLoading } = useIndonesiaCities();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<EditJobFormValues>({
    resolver: zodResolver(editJobSchema),
  });

  const selectedLocation = watch("location");
  const isRemote = watch("isRemote");

  useEffect(() => {
    if (isRemote) {
      setValue("location", "Remote");
    } else if (job && job.location && job.location !== "Remote") {
      setValue("location", job.location);
    } else {
      setValue("location", "");
    }
  }, [isRemote, setValue, job]);

  const locationFilter = isRemote ? undefined : selectedLocation;

  const { data: reporters } = useUsers("REPORTER", locationFilter);
  const { data: editors } = useUsers("EDITOR");

  // Audio upload state
  const [pendingAudio, setPendingAudio] = useState<File | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // Payout confirmation state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<EditJobFormValues | null>(null);

  // Submissions queries and state
  const { data: allUsers } = useUsers();
  const { data: submissions, isLoading: isSubmissionsLoading } = useJobSubmissions(jobId);
  const createSubmission = useCreateSubmission();
  const updateSubmissionStatus = useUpdateSubmission(jobId);
  const deleteSubmission = useDeleteSubmission(jobId);
  const uploadSubmissionDocument = useUploadSubmissionDocument(jobId);

  const [submissionNotes, setSubmissionNotes] = useState("");
  const [submissionUser, setSubmissionUser] = useState("");
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionFileInputRef = useRef<HTMLInputElement>(null);

  const [activeUploadId, setActiveUploadId] = useState<string | null>(null);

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

  // Set the job's reporter as the submitter
  useEffect(() => {
    if (job?.reporter?.id) {
      setSubmissionUser(job.reporter.id);
    } else {
      setSubmissionUser("");
    }
  }, [job]);

  const handleAddSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submissionUser) {
      toast.error("Please select a submitter");
      return;
    }
    if (!submissionFile) {
      toast.error("Please select a document file to upload");
      return;
    }

    setIsSubmitting(true);
    createSubmission.mutate({
      jobId,
      submittedById: submissionUser,
      notes: submissionNotes || undefined,
    }, {
      onSuccess: async (createdRes) => {
        const newSubmissionId = createdRes.data.id;
        if (submissionFile) {
          try {
            await uploadSubmissionDocument.mutateAsync({
              id: newSubmissionId,
              file: submissionFile
            });
          } catch (err: any) {
            toast.error(err.message ?? "Failed to upload document");
          }
        }
        setSubmissionNotes("");
        setSubmissionFile(null);
        if (submissionFileInputRef.current) {
          submissionFileInputRef.current.value = "";
        }
      },
      onSettled: () => {
        setIsSubmitting(false);
      }
    });
  };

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

  const handleInlineDocumentUpload = async (id: string, file: File) => {
    try {
      await uploadSubmissionDocument.mutateAsync({ id, file });
      setActiveUploadId(null);
      toast.success("Document uploaded successfully");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to upload document");
    }
  };

  const BASE_URL = import.meta.env.VITE_SERVER_URL ?? "http://localhost:3000";

  // Form hooks moved to the top of JobDetailPage component

  useEffect(() => {
    if (job) {
      reset({
        caseName: job.caseName,
        duration: job.duration,
        location: job.location,
        status: job.status,
        reporterId: job.reporter?.id ?? "",
        editorId: job.editor?.id ?? "",
        reporterPayment: job.reporterPayment,
        editorPayment: job.editorPayment,
        isRemote: job.isRemote ?? false,
      });
    }
  }, [job, reset]);

  const onSubmit = (values: EditJobFormValues) => {
    if (job && job.status !== "COMPLETED" && values.status === "COMPLETED") {
      setPendingValues(values);
      setConfirmOpen(true);
    } else {
      executeSubmit(values);
    }
  };

  const executeSubmit = (values: EditJobFormValues) => {
    updateJob.mutate({
      ...values,
      reporterId: values.reporterId === "" ? null : values.reporterId,
      editorId: values.editorId === "" ? null : values.editorId,
      idempotencyKey: self.crypto.randomUUID(),
    });
    setConfirmOpen(false);
    setPendingValues(null);
  };

  const handleAudioFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setPendingAudio(file);
  };

  const clearPendingAudio = () => {
    setPendingAudio(null);
    if (audioInputRef.current) audioInputRef.current.value = "";
  };

  const handleAudioUpload = () => {
    if (pendingAudio) {
      uploadAudio.mutate(pendingAudio, {
        onSuccess: () => {
          setPendingAudio(null);
          if (audioInputRef.current) audioInputRef.current.value = "";
        },
      });
    }
  };

  return (
    <div className="p-8 max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/jobs">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ChevronLeft size={14} />
            Back
          </Button>
        </Link>
      </div>

      {/* ── Info card ─────────────────────────────────────────── */}
      <Card className="rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <CardContent className="px-6 py-6">
            <div className="flex flex-col gap-3">
              <Skeleton className="h-7 w-64" />
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-px w-full mt-2" />
              <div className="grid grid-cols-2 gap-4 pt-1">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          </CardContent>
        ) : isError ? (
          <CardContent className="px-6 py-6">
            <p className="text-destructive text-sm">Failed to load job.</p>
          </CardContent>
        ) : job ? (
          <>
            {/* Top strip: case name + status badge */}
            <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-foreground tracking-tight truncate">
                  {job.caseName}
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {new Date(job.createdAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center rounded-md border border-foreground/20 bg-foreground text-background text-[11px] font-semibold uppercase tracking-widest px-3 py-1">
                {job.status}
              </span>
            </div>

            {/* Meta + Payout cards grid */}
            <div className="px-6 pb-6 pt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* Location */}
              <div className="col-span-1 rounded-lg border border-border bg-muted/20 px-4 py-3 flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Location</span>
                <span className="text-sm font-semibold text-foreground truncate">{job.location}</span>
              </div>

              {/* Duration */}
              <div className="col-span-1 rounded-lg border border-border bg-muted/20 px-4 py-3 flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Duration</span>
                <span className="text-sm font-semibold text-foreground">{job.duration} min</span>
              </div>

              {/* Reporter */}
              <div className="col-span-1 rounded-lg border border-border bg-muted/20 px-4 py-3 flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Reporter</span>
                <span className="text-sm font-semibold text-foreground truncate">
                  {job.reporter ? (job.reporter.name || job.reporter.email) : <span className="text-muted-foreground/50 italic font-normal">Unassigned</span>}
                </span>
              </div>

              {/* Editor */}
              <div className="col-span-1 rounded-lg border border-border bg-muted/20 px-4 py-3 flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Editor</span>
                <span className="text-sm font-semibold text-foreground truncate">
                  {job.editor ? (job.editor.name || job.editor.email) : <span className="text-muted-foreground/50 italic font-normal">Unassigned</span>}
                </span>
              </div>

              {/* Reporter Payout */}
              {(currentUser?.role === "ADMIN" || currentUser?.role === "REPORTER") && (
                <div className="col-span-1 rounded-lg border border-border bg-muted/20 px-4 py-3 flex flex-col gap-1">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Reporter Payout</span>
                  <span className="text-sm font-semibold text-foreground">IDR {job.reporterPayment * job.duration}</span>
                  <span className="text-[10px] text-muted-foreground/70">IDR {job.reporterPayment}/min</span>
                </div>
              )}

              {/* Editor Payout */}
              {(currentUser?.role === "ADMIN" || currentUser?.role === "EDITOR") && (
                <div className="col-span-1 rounded-lg border border-border bg-muted/20 px-4 py-3 flex flex-col gap-1">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Editor Payout</span>
                  <span className="text-sm font-semibold text-foreground">IDR {job.editorPayment}</span>
                </div>
              )}
            </div>
          </>
        ) : null}
      </Card>

      {/* ── Audio Transcript card ─────────────────────────────── */}
      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-4">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-semibold">Audio Transcript</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="px-5 py-5 flex flex-col gap-4">
          {isLoading ? (
            <Skeleton className="h-12 w-full" />
          ) : (
            <>
              {/* Existing audio player */}
              {job?.audioUrl && !pendingAudio && (
                <div className="flex flex-col gap-2">
                  <span className="text-muted-foreground text-xs font-medium">Current recording</span>
                  <audio
                    controls
                    src={`${BASE_URL}${job.audioUrl}`}
                    className="w-full h-10"
                    aria-label="Audio transcript player"
                  />
                </div>
              )}

              {/* File Upload Area (Admin Only) */}
              {currentUser?.role === "ADMIN" && (
                <>
                  {/* Pending file preview */}
                  {pendingAudio ? (
                    <div className="border-input flex items-center gap-2.5 rounded-none border px-2.5 py-1.5">
                      <Music size={14} className="text-primary shrink-0" />
                      <span className="text-xs flex-1 truncate">{pendingAudio.name}</span>
                      <span className="text-muted-foreground text-[10px] shrink-0">
                        {(pendingAudio.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                      <button
                        type="button"
                        onClick={clearPendingAudio}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                        aria-label="Remove selected audio file"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="audio-transcript-upload"
                      className="border-input hover:border-ring hover:bg-muted/30 flex cursor-pointer items-center gap-2.5 rounded-none border border-dashed px-2.5 py-3 transition-colors"
                    >
                      <Music size={14} className="text-muted-foreground shrink-0" />
                      <span className="text-muted-foreground text-xs">
                        {job?.audioUrl
                          ? "Click to replace the current audio file"
                          : "Click to attach an audio file — mp3, wav, m4a, ogg (max 100 MB)"}
                      </span>
                    </label>
                  )}

                  <input
                    ref={audioInputRef}
                    id="audio-transcript-upload"
                    type="file"
                    accept="audio/*"
                    className="sr-only"
                    onChange={handleAudioFileChange}
                  />

                  {/* Upload action */}
                  {pendingAudio && (
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={clearPendingAudio}
                        disabled={uploadAudio.isPending}
                      >
                        Cancel
                      </Button>
                      <Button
                        id="upload-audio-submit"
                        type="button"
                        size="sm"
                        className="gap-1.5"
                        onClick={handleAudioUpload}
                        disabled={uploadAudio.isPending}
                      >
                        <Upload size={14} />
                        {uploadAudio.isPending ? "Uploading…" : "Upload Audio"}
                      </Button>
                    </div>
                  )}
                </>
              )}

              {/* Fallback read-only placeholder when no audio is present */}
              {!job?.audioUrl && currentUser?.role !== "ADMIN" && (
                <div className="border border-input bg-muted/10 p-3 text-center text-xs text-muted-foreground rounded-none select-none">
                  No audio recording has been uploaded yet.
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Submissions Card ─────────────────────────────────── */}
      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-4">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-semibold">Submissions</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="px-5 py-5 flex flex-col gap-6">
          {/* List of submissions */}
          {isSubmissionsLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : submissions && submissions.length > 0 ? (
            <div className="border border-input rounded-none overflow-hidden divide-y divide-border">
              {submissions.map((sub) => (
                <div key={sub.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-4 bg-muted/10 hover:bg-muted/20 transition-colors">
                  {/* Left: Submitter & Date & Notes */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {sub.submittedBy?.name || sub.submittedBy?.email || "Unknown Submitter"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(sub.createdAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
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
                            <p className="text-xs text-muted-foreground italic max-w-2xl truncate">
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
                        <p className="text-xs text-muted-foreground italic max-w-2xl truncate">
                          "{sub.notes}"
                        </p>
                      )
                    )}
                    {sub.reviewedBy && (
                      <p className="text-[10px] text-muted-foreground font-medium">
                        Reviewed by: <span className="text-foreground">{sub.reviewedBy.name || sub.reviewedBy.email}</span>
                      </p>
                    )}
                    {sub.documentUrl ? (
                      <a
                        href={`${BASE_URL}${sub.documentUrl}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline pt-1"
                      >
                        <Download size={12} />
                        Download Document
                        <ExternalLink size={10} className="opacity-70" />
                      </a>
                    ) : (
                      <div className="pt-1.5">
                        {currentUser?.role === "EDITOR" ? (
                          <span className="text-[10px] text-muted-foreground italic pt-1 block select-none">
                            No document attached
                          </span>
                        ) : activeUploadId === sub.id ? (
                          <div className="flex items-center gap-2 max-w-sm">
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.txt,.csv"
                              className="text-xs border border-input p-1"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleInlineDocumentUpload(sub.id, file);
                              }}
                            />
                            <Button
                              variant="outline"
                              size="sm"
                              className="px-2 py-0.5 text-[10px] h-7"
                              onClick={() => setActiveUploadId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1 px-2 py-0.5 text-[10px] h-7"
                            onClick={() => setActiveUploadId(sub.id)}
                            disabled={uploadSubmissionDocument.isPending}
                          >
                            <Upload size={10} />
                            Attach Document
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Status Actions & Delete */}
                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                    {/* Status badges / Dropdown */}
                    {currentUser?.role === "EDITOR" && (
                      <div className="flex items-center gap-1.5">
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
                      </div>
                    )}

                    {/* Delete action (Admin Only) */}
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
          ) : (
            <div className="flex flex-col items-center justify-center py-6 text-center border border-dashed border-input rounded-none">
              <FileText size={24} className="text-muted-foreground mb-1.5 opacity-60" />
              <span className="text-xs text-muted-foreground font-medium">No submissions yet</span>
            </div>
          )}

          {/* Form to add a new submission */}
          {currentUser?.role === "REPORTER" && (
            <div className="border-t pt-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3.5">
                Add New Submission
              </h4>
              <form onSubmit={handleAddSubmission} className="space-y-4">
                {/* Submitter */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="submission-user">Submitter</Label>
                  {job?.reporter ? (
                    <div className="border border-input bg-muted/20 h-8 w-full flex items-center px-2.5 text-xs text-foreground font-medium select-none">
                      {job.reporter.name || job.reporter.email} (Reporter)
                    </div>
                  ) : (
                    <div className="border border-destructive bg-destructive/10 h-8 w-full flex items-center px-2.5 text-xs text-destructive font-medium select-none">
                      ⚠️ No reporter assigned to this job. Assign a reporter under "Edit Details" first.
                    </div>
                  )}
                </div>

                {/* Document attachment */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="submission-document">Document File (Required)</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      ref={submissionFileInputRef}
                      id="submission-document"
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.csv"
                      className="flex-1 text-xs pt-1"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setSubmissionFile(file);
                      }}
                    />
                    {submissionFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSubmissionFile(null);
                          if (submissionFileInputRef.current) {
                            submissionFileInputRef.current.value = "";
                          }
                        }}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    Supported formats: PDF, Word, Plain Text, CSV (max 20 MB)
                  </span>
                </div>

                {/* Submit button */}
                <div className="flex justify-end pt-1">
                  <Button
                    id="add-submission-submit"
                    type="submit"
                    size="sm"
                    className="gap-1.5"
                    disabled={isSubmitting || createSubmission.isPending || !job?.reporter}
                  >
                    <Plus size={14} />
                    {isSubmitting ? "Submitting…" : "Register Submission"}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Edit form card ───────────────────────────────────── */}
      {currentUser?.role === "ADMIN" && (
        <Card className="rounded-xl">
          <CardHeader className="border-b px-5 py-4">
            <CardTitle className="text-sm font-semibold">Edit Details</CardTitle>
          </CardHeader>

          <CardContent className="px-5 py-5">
            {isLoading && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-8 w-full" />
                </div>
                <div className="grid grid-cols-2 gap-5">
                  {[...Array(2)].map((_, i) => (
                    <div key={i} className="flex flex-col gap-1.5">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-8 w-full" />
                </div>
                <div className="grid grid-cols-2 gap-5">
                  {[...Array(2)].map((_, i) => (
                    <div key={i} className="flex flex-col gap-1.5">
                      <Skeleton className="h-3 w-20" />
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
                {/* Case name */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="caseName">Case name</Label>
                  <Input
                    id="caseName"
                    aria-invalid={!!errors.caseName}
                    {...register("caseName")}
                  />
                  {errors.caseName && (
                    <p className="text-destructive text-xs">{errors.caseName.message}</p>
                  )}
                </div>

                {/* Duration + Location */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="duration">Duration (minutes)</Label>
                    <Input
                      id="duration"
                      type="number"
                      min={0}
                      aria-invalid={!!errors.duration}
                      {...register("duration", { valueAsNumber: true })}
                    />
                    {errors.duration && (
                      <p className="text-destructive text-xs">{errors.duration.message}</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="location">Location</Label>
                      <label className="flex items-center gap-1.5 cursor-pointer text-xs text-muted-foreground select-none">
                        <input
                          id="isRemote"
                          type="checkbox"
                          className="rounded-none border border-input h-3.5 w-3.5 bg-transparent text-primary accent-primary outline-none focus:ring-1 focus:ring-ring"
                          {...register("isRemote")}
                        />
                        Remote Job
                      </label>
                    </div>
                    <select
                      id="location"
                      className="border-input bg-transparent h-8 w-full rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:opacity-50"
                      aria-invalid={!!errors.location}
                      {...register("location")}
                      disabled={isCitiesLoading || isRemote}
                    >
                      {isRemote ? (
                        <option value="Remote">Remote</option>
                      ) : (
                        <>
                          <option value="">{isCitiesLoading ? "Loading cities..." : "— Select City —"}</option>
                          {cities?.map((city) => (
                            <option key={city} value={city}>
                              {city}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                    {errors.location && (
                      <p className="text-destructive text-xs">{errors.location.message}</p>
                    )}
                  </div>
                </div>

                {/* Payments */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="reporterPayment">Reporter Payment</Label>
                    <Input
                      id="reporterPayment"
                      type="number"
                      min={0}
                      aria-invalid={!!errors.reporterPayment}
                      {...register("reporterPayment", { valueAsNumber: true })}
                    />
                    {errors.reporterPayment && (
                      <p className="text-destructive text-xs">{errors.reporterPayment.message}</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="editorPayment">Editor Payment</Label>
                    <Input
                      id="editorPayment"
                      type="number"
                      min={0}
                      aria-invalid={!!errors.editorPayment}
                      {...register("editorPayment", { valueAsNumber: true })}
                    />
                    {errors.editorPayment && (
                      <p className="text-destructive text-xs">{errors.editorPayment.message}</p>
                    )}
                  </div>
                </div>

                {/* Status */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="status">Status</Label>
                  <select
                    id="status"
                    className="border-input bg-transparent h-8 w-full rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
                    {...register("status")}
                  >
                    {STATUS_OPTIONS.map(({ value, label }) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>

                {/* Reporter + Editor */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="reporter_id">Reporter</Label>
                    <select
                      id="reporter_id"
                      className="border-input bg-transparent h-8 w-full rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
                      {...register("reporterId")}
                    >
                      <option value="">— Unassigned —</option>
                      {reporters?.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name || u.email} {u.location ? `(${u.location})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="editor_id">Editor</Label>
                    <select
                      id="editor_id"
                      className="border-input bg-transparent h-8 w-full rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
                      {...register("editorId")}
                    >
                      <option value="">— Unassigned —</option>
                      {editors?.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name || u.email} {u.location ? `(${u.location})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => reset()}
                    disabled={!isDirty || updateJob.isPending}
                  >
                    Reset
                  </Button>
                  <Button
                    id="edit-job-submit"
                    type="submit"
                    size="sm"
                    className="gap-1.5"
                    disabled={updateJob.isPending}
                  >
                    {updateJob.isPending ? "Saving…" : "Save Changes"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {/* Payout Confirmation Dialog */}
      {pendingValues && (
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Job Payouts</DialogTitle>
              <DialogDescription>
                Are you sure you want to mark this job as Completed? Doing so will atomically record the following payouts:
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 my-2 border border-border bg-muted/20 p-4 rounded-xl">
              <div className="flex justify-between items-center text-xs">
                <span className="text-muted-foreground font-medium">Reporter Payout</span>
                <span className="font-bold text-foreground">
                  IDR {(pendingValues.reporterPayment ?? 0) * (pendingValues.duration ?? 0)}
                </span>
              </div>
              <div className="text-[10px] text-muted-foreground -mt-1 text-right">
                (IDR {pendingValues.reporterPayment}/min for {pendingValues.duration} mins)
              </div>

              <div className="flex justify-between items-center text-xs pt-1 border-t border-border/50">
                <span className="text-muted-foreground font-medium">Editor Payout</span>
                <span className="font-bold text-foreground">
                  IDR {pendingValues.editorPayment ?? 0}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setConfirmOpen(false);
                  setPendingValues(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                id="confirm-payout-submit"
                onClick={() => {
                  if (pendingValues) executeSubmit(pendingValues);
                }}
              >
                Confirm & Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
