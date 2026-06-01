import type { CreateSubmissionDto, UpdateSubmissionDto } from "@/dtos/submission.dto";
import { AppError } from "@/errors/app-error";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@voicescript-fullstack-assesment/db";
import { submission } from "@voicescript-fullstack-assesment/db/schema/submissions";
import { job } from "@voicescript-fullstack-assesment/db/schema/jobs";
import { JobService } from "./job.service";

export class SubmissionService {
    static async getAll(userId?: string) {
        const allSubmissions = await db.query.submission.findMany({
            where: isNull(submission.deletedAt),
            with: {
                job: {
                    columns: { id: true, caseName: true, reporterId: true, editorId: true },
                },
                submittedBy: {
                    columns: { id: true, name: true, email: true },
                },
                reviewedBy: {
                    columns: { id: true, name: true, email: true },
                },
            },
            orderBy: (s, { desc }) => [desc(s.createdAt)],
        });

        if (userId) {
            const foundUser = await db.query.user.findFirst({
                where: (u, { eq }) => eq(u.id, userId)
            });

            if (foundUser && foundUser.role !== "ADMIN") {
                return allSubmissions.filter((sub) => {
                    return (
                        sub.submittedById === userId ||
                        sub.reviewedById === userId ||
                        (sub.job && (sub.job.reporterId === userId || sub.job.editorId === userId))
                    );
                });
            }
        }

        return allSubmissions;
    }

    static async getByJob(jobId: string) {
        // Verify job exists
        const foundJob = await db.query.job.findFirst({
            where: and(eq(job.id, jobId), isNull(job.deletedAt)),
        });
        if (!foundJob) throw new AppError(404, "Job not found");

        return db.query.submission.findMany({
            where: and(
                eq(submission.jobId, jobId),
                isNull(submission.deletedAt)
            ),
            with: {
                submittedBy: {
                    columns: { id: true, name: true, email: true },
                },
                reviewedBy: {
                    columns: { id: true, name: true, email: true },
                },
            },
            orderBy: (s, { desc }) => [desc(s.createdAt)],
        });
    }

    static async create(data: CreateSubmissionDto) {
        // Fetch the job to check the reporter_id
        const foundJob = await db.query.job.findFirst({
            where: and(eq(job.id, data.jobId), isNull(job.deletedAt)),
        });

        if (!foundJob) {
            throw new AppError(404, "Job not found");
        }

        if (!foundJob.reporterId || foundJob.reporterId !== data.submittedById) {
            throw new AppError(400, "Only the reporter assigned to the job is allowed to submit a transcription");
        }

        try {
            const created = await db.transaction(async (tx) => {
                const insertResult = await tx
                    .insert(submission)
                    .values({
                        jobId: data.jobId,
                        submittedById: data.submittedById,
                        reviewedById: data.reviewedById,
                        notes: data.notes,
                        status: data.status ?? "PENDING",
                    })
                    .returning();

                await tx
                    .update(job)
                    .set({
                        status: "TRANSCRIBED",
                        updatedAt: new Date(),
                    })
                    .where(eq(job.id, data.jobId));

                return insertResult[0];
            });
            return created;
        } catch (error: any) {
            if (error?.code === "23503") {
                throw new AppError(400, "Job ID or User ID is invalid");
            }
            throw error;
        }
    }

    static async uploadDocument(id: string, documentUrl: string, userId?: string) {
        if (!userId) {
            throw new AppError(401, "Authentication required");
        }

        const foundUser = await db.query.user.findFirst({
            where: (u, { eq }) => eq(u.id, userId),
        });

        if (!foundUser) {
            throw new AppError(404, "User not found");
        }

        if (foundUser.role === "EDITOR") {
            throw new AppError(403, "Editors are not allowed to upload submission files");
        }

        const found = await db.query.submission.findFirst({
            where: and(eq(submission.id, id), isNull(submission.deletedAt)),
        });
        if (!found) throw new AppError(404, "Submission not found");

        const updated = await db
            .update(submission)
            .set({ documentUrl, updatedAt: new Date() })
            .where(eq(submission.id, id))
            .returning();
        return updated[0];
    }

    static async update(id: string, data: UpdateSubmissionDto, userId?: string) {
        const found = await db.query.submission.findFirst({
            where: and(eq(submission.id, id), isNull(submission.deletedAt)),
        });
        if (!found) throw new AppError(404, "Submission not found");

        if (data.idempotencyKey && found.idempotencyKey === data.idempotencyKey) {
            return found;
        }

        let statusChanged = false;
        if (data.status !== undefined && data.status !== found.status) {
            if (!userId) {
                throw new AppError(401, "Authentication required to change status");
            }
            const foundUser = await db.query.user.findFirst({
                where: (u, { eq }) => eq(u.id, userId)
            });
            if (!foundUser || foundUser.role !== "EDITOR") {
                throw new AppError(403, "Only editors are allowed to change the submission status");
            }
            statusChanged = true;
        }

        const updated = await db.transaction(async (tx) => {
            const updateResult = await tx
                .update(submission)
                .set({ ...data, updatedAt: new Date() })
                .where(and(eq(submission.id, id), isNull(submission.deletedAt)))
                .returning();

            if (statusChanged) {
                const newJobStatus = data.status === "APPROVED" ? "COMPLETED" : "REVIEWED";
                await tx
                    .update(job)
                    .set({
                        status: newJobStatus,
                        updatedAt: new Date(),
                    })
                    .where(eq(job.id, found.jobId));

                if (newJobStatus === "COMPLETED") {
                    await JobService.recordPayments(tx, found.jobId);
                }
            }

            return updateResult[0];
        });
        return updated;
    }

    static async delete(id: string, userId?: string) {
        if (!userId) {
            throw new AppError(401, "Authentication required");
        }

        const foundUser = await db.query.user.findFirst({
            where: (u, { eq }) => eq(u.id, userId)
        });

        if (!foundUser || foundUser.role !== "ADMIN") {
            throw new AppError(403, "Only admins are allowed to delete submissions");
        }

        const deleted = await db
            .update(submission)
            .set({ deletedAt: new Date(), updatedAt: new Date() })
            .where(and(eq(submission.id, id), isNull(submission.deletedAt)))
            .returning();
        if (deleted.length === 0) throw new AppError(404, "Submission not found");
        return deleted[0];
    }
}
