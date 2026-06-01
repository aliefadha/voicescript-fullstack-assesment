import z from "zod";

export const submissionStatusValues = ["PENDING", "APPROVED", "REJECTED"] as const;

export const createSubmissionSchema = z.object({
    jobId: z.uuid({ message: "Job ID must be a valid UUID" }),
    submittedById: z.uuid({ message: "Submitted by ID must be a valid UUID" }),
    reviewedById: z.uuid({ message: "Reviewed by ID must be a valid UUID" }).optional(),
    notes: z.string().optional(),
    status: z.enum(submissionStatusValues).optional(),
});

export const updateSubmissionSchema = z.object({
    reviewedById: z.uuid({ message: "Reviewed by ID must be a valid UUID" }).optional(),
    notes: z.string().optional(),
    status: z.enum(submissionStatusValues).optional(),
    idempotencyKey: z.string().optional(),
});

export type CreateSubmissionDto = z.infer<typeof createSubmissionSchema>;
export type UpdateSubmissionDto = z.infer<typeof updateSubmissionSchema>;
