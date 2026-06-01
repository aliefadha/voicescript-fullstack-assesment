import type { CreateJobDto, UpdateJobDto } from "@/dtos/job.dto";
import { AppError } from "@/errors/app-error";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@voicescript-fullstack-assesment/db";
import { job } from "@voicescript-fullstack-assesment/db/schema/jobs";
import { payment } from "@voicescript-fullstack-assesment/db/schema/payments";
import { user } from "@voicescript-fullstack-assesment/db/schema/auth";

export class JobService {
    static async getAll(userId?: string) {
        let conditions = [isNull(job.deletedAt)];

        if (userId) {
            const foundUser = await db.query.user.findFirst({
                where: (u, { eq }) => eq(u.id, userId)
            });

            if (foundUser && foundUser.role !== "ADMIN") {
                conditions.push(
                    or(
                        eq(job.reporterId, userId),
                        eq(job.editorId, userId)
                    )!
                );
            }
        }

        const jobs = await db.select({
            id: job.id,
            caseName: job.caseName,
            location: job.location,
            isRemote: job.isRemote,
            duration: job.duration,
            status: job.status,
            reporterPayment: job.reporterPayment,
            editorPayment: job.editorPayment,
            createdAt: job.createdAt,
            updatedAt: job.updatedAt
        })
            .from(job)
            .where(and(...conditions));
        return jobs;
    }

    static async getById(id: string) {
        const foundJob = await db.query.job.findFirst({
            where: ((job, { eq }) =>
                and(
                    eq(job.id, id),
                    isNull(job.deletedAt)
                )
            ),
            with: {
                reporter: {
                    columns: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                editor: {
                    columns: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        })

        if (!foundJob) {
            throw new AppError(404, "Job not found");
        }
        return foundJob
    }

    static async create(data: CreateJobDto) {
        try {
            const created = await db.insert(job).values({
                caseName: data.caseName,
                duration: data.duration,
                location: data.location,
                isRemote: data.isRemote ?? false,
                status: data.status ?? "NEW",
                reporterId: data.reporterId,
                editorId: data.editorId,
                reporterPayment: data.reporterPayment,
                editorPayment: data.editorPayment,
            })
                .returning()

            return created[0];
        } catch (error: any) {
            if (error?.code === "23505") {
                throw new AppError(400, "Case name already exists");
            }
            if (error?.code === "23503") {
                throw new AppError(400, "Reporter ID or Editor ID is invalid");
            }

            throw error
        }
    }

    static async recordPayments(tx: any, jobId: string) {
        const foundJob = await tx.query.job.findFirst({
            where: eq(job.id, jobId),
        });

        if (!foundJob) return;

        // Prevent duplicate payments (idempotency)
        const existingPayments = await tx.query.payment.findMany({
            where: eq(payment.jobId, jobId),
        });

        if (existingPayments.length > 0) {
            return;
        }

        // 1. Editor Payment (flat amount)
        if (foundJob.editorId) {
            await tx.insert(payment).values({
                jobId: foundJob.id,
                userId: foundJob.editorId,
                amount: foundJob.editorPayment,
                type: "EDITOR",
            });

            await tx.update(user).set({
                balance: sql`${user.balance} + ${foundJob.editorPayment}`,
                updatedAt: new Date(),
            }).where(eq(user.id, foundJob.editorId));
        }

        // 2. Reporter Payment (amount multiplied by minutes/duration)
        if (foundJob.reporterId) {
            const calculatedAmount = foundJob.reporterPayment * foundJob.duration;
            await tx.insert(payment).values({
                jobId: foundJob.id,
                userId: foundJob.reporterId,
                amount: calculatedAmount,
                type: "REPORTER",
            });

            await tx.update(user).set({
                balance: sql`${user.balance} + ${calculatedAmount}`,
                updatedAt: new Date(),
            }).where(eq(user.id, foundJob.reporterId));
        }
    }

    static async update(id: string, data: UpdateJobDto) {
        try {
            const foundJob = await db.query.job.findFirst({
                where: and(eq(job.id, id), isNull(job.deletedAt))
            });

            if (!foundJob) {
                throw new AppError(404, "Job not found");
            }

            if (data.idempotencyKey && foundJob.idempotencyKey === data.idempotencyKey) {
                return foundJob;
            }

            const reporterId = data.reporterId !== undefined ? data.reporterId : foundJob.reporterId;
            const editorId = data.editorId !== undefined ? data.editorId : foundJob.editorId;

            const updateData = { ...data };
            if (reporterId && editorId && (data.status === undefined || data.status === null)) {
                updateData.status = "ASSIGNED";
            }

            const updated = await db.transaction(async (tx) => {
                const updateResult = await tx.update(job).set({
                    ...updateData,
                    updatedAt: new Date()
                })
                    .where(
                        and(
                            eq(job.id, id),
                            isNull(job.deletedAt)
                        ))
                    .returning();

                if (foundJob.status !== "COMPLETED" && updateData.status === "COMPLETED") {
                    await JobService.recordPayments(tx, id);
                }

                return updateResult[0];
            });

            return updated;
        } catch (error: any) {
            if (error?.code === "23505") {
                throw new AppError(400, "Case name already exists");
            }
            if (error?.code === "23503") {
                throw new AppError(400, "Reporter ID or Editor ID is invalid");
            }

            throw error
        }
    }

    static async delete(id: string) {
        const deleted = await db
            .update(job)
            .set({
                deletedAt: new Date(),
                updatedAt: new Date()
            })
            .where(
                and(
                    eq(job.id, id),
                    isNull(job.deletedAt)
                )
            ).returning();

        if (deleted.length === 0) {
            throw new AppError(404, "Job not found")
        }

        return deleted[0]
    }

    static async uploadAudio(id: string, audioUrl: string) {
        const foundJob = await db.query.job.findFirst({
            where: (job, { eq, and, isNull }) =>
                and(eq(job.id, id), isNull(job.deletedAt)),
        });

        if (!foundJob) {
            throw new AppError(404, "Job not found");
        }

        const updated = await db
            .update(job)
            .set({ audioUrl, updatedAt: new Date() })
            .where(eq(job.id, id))
            .returning();

        return updated[0];
    }
}