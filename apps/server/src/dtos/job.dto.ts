import z from "zod";

export const jobStatusValues = ["NEW", "ASSIGNED", "TRANSCRIBED", "REVIEWED", "COMPLETED"] as const;

export const createJobSchema = z.object({
    caseName: z.string().min(1),
    duration: z.number().min(0, { message: "case duration must be greater than or equal to zero" }),
    location: z.string().min(1),
    status: z.enum(jobStatusValues, {
        error: "invalid status"
    }).optional(),
    reporterId: z.string().optional(),
    editorId: z.string().optional(),
    reporterPayment: z.number().min(0, { message: "reporter payment must be greater than or equal to zero" }),
    editorPayment: z.number().min(0, { message: "editor payment must be greater than or equal to zero" }),
    isRemote: z.boolean().default(false).optional(),
})

export const updateJobSchema = createJobSchema.partial().extend({
    reporterId: z.string().nullable().optional(),
    editorId: z.string().nullable().optional(),
    idempotencyKey: z.string().optional(),
});

export type CreateJobDto = z.infer<typeof createJobSchema>;
export type UpdateJobDto = z.infer<typeof updateJobSchema>;