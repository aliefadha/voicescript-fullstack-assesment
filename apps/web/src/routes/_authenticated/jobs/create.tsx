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
import { ChevronLeft, Music, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useCreateJob } from "@/hooks/use-jobs";
import { jobApi } from "@/services/job.service";
import { useUsers } from "@/hooks/use-users";
import { useIndonesiaCities } from "@/hooks/use-cities";

export const Route = createFileRoute("/_authenticated/jobs/create")({
  component: CreateJobPage,
});

const JOB_STATUS_VALUES = ["NEW", "ASSIGNED", "TRANSCRIBED", "REVIEWED", "COMPLETED"] as const;

const createJobSchema = z.object({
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

type CreateJobFormValues = z.infer<typeof createJobSchema>;


function CreateJobPage() {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const { data: cities, isLoading: isCitiesLoading } = useIndonesiaCities();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateJobFormValues>({
    resolver: zodResolver(createJobSchema),
    defaultValues: { status: "NEW", duration: 0, reporterPayment: 0, editorPayment: 0, isRemote: false },
  });

  const selectedLocation = watch("location");
  const isRemote = watch("isRemote");
  const selectedReporter = watch("reporterId");

  useEffect(() => {
    if (isRemote) {
      setValue("location", "Remote");
    } else {
      setValue("location", "");
    }
  }, [isRemote, setValue]);

  useEffect(() => {
    if (!selectedReporter) {
      setValue("editorId", "");
    }
  }, [selectedReporter, setValue]);

  const locationFilter = isRemote ? undefined : selectedLocation;

  const { data: reporters } = useUsers("REPORTER", locationFilter);
  const { data: editors } = useUsers("EDITOR");

  const createJob = useCreateJob({
    onAfterSuccess: async (res) => {
      if (audioFile) {
        try {
          await jobApi.uploadAudio(res.data.id, audioFile);
        } catch {
          // Audio upload failure is non-blocking; the job was already created.
        }
      }
    },
  });

  const onSubmit = (values: CreateJobFormValues) => {
    createJob.mutate({
      ...values,
      reporterId: values.reporterId || undefined,
      editorId: values.editorId || undefined,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setAudioFile(file);
  };

  const clearAudio = () => {
    setAudioFile(null);
    if (audioInputRef.current) audioInputRef.current.value = "";
  };

  return (
    <div className="p-8 max-w-7xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="flex-1">
          <h1 className="text-foreground text-2xl font-semibold tracking-tight">
            New Job
          </h1>
        </div>
        <Link to="/jobs">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ChevronLeft size={14} />
            Back
          </Button>
        </Link>
      </div>

      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle className="text-sm font-semibold">Job Details</CardTitle>
        </CardHeader>

        <CardContent className="px-5 py-5">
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
                placeholder="e.g. Case #001 — Witness Interview"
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
                  placeholder="e.g. 45"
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
                  placeholder="e.g. 150"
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
                  placeholder="e.g. 100"
                  aria-invalid={!!errors.editorPayment}
                  {...register("editorPayment", { valueAsNumber: true })}
                />
                {errors.editorPayment && (
                  <p className="text-destructive text-xs">{errors.editorPayment.message}</p>
                )}
              </div>
            </div>

            {/* Reporter + Reviewer */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reporter_id">
                  Reporter <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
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
                <Label htmlFor="editor_id">
                  Editor <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <select
                  id="editor_id"
                  className="border-input bg-transparent h-8 w-full rounded-none border px-2.5 py-1 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:opacity-50"
                  {...register("editorId")}
                  disabled={!selectedReporter}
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

            {/* Audio Transcript */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="audio-upload">
                Audio Transcript{" "}
                <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>

              {audioFile ? (
                <div className="border-input flex items-center gap-2.5 rounded-none border px-2.5 py-1.5">
                  <Music size={14} className="text-primary shrink-0" />
                  <span className="text-xs flex-1 truncate">{audioFile.name}</span>
                  <span className="text-muted-foreground text-[10px] shrink-0">
                    {(audioFile.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                  <button
                    type="button"
                    onClick={clearAudio}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                    aria-label="Remove audio file"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="audio-upload"
                  className="border-input hover:border-ring hover:bg-muted/30 flex cursor-pointer items-center gap-2.5 rounded-none border border-dashed px-2.5 py-3 transition-colors"
                >
                  <Music size={14} className="text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground text-xs">
                    Click to attach an audio file — mp3, wav, m4a, ogg (max 100 MB)
                  </span>
                </label>
              )}

              <input
                ref={audioInputRef}
                id="audio-upload"
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={handleFileChange}
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <Link to="/jobs">
                <Button type="button" variant="outline" size="sm">
                  Cancel
                </Button>
              </Link>
              <Button
                id="create-job-submit"
                type="submit"
                size="sm"
                className="gap-1.5"
                disabled={createJob.isPending}
              >
                {createJob.isPending ? "Creating…" : "Create Job"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
