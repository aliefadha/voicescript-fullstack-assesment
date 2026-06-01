import type { NextFunction, Request, Response } from "express";
import { SubmissionService } from "@/services/submission.service";
import {
    createSubmissionSchema,
    updateSubmissionSchema,
} from "@/dtos/submission.dto";
import z from "zod";

const submissionParamsSchema = z.object({
    id: z.uuid({ message: "Submission id must be a valid UUID" }),
});

const jobParamsSchema = z.object({
    jobId: z.uuid({ message: "Job id must be a valid UUID" }),
});

export class SubmissionController {
    static async getAll(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = (req as any).token?.id || (req as any).token?.sub;
            const submissions = await SubmissionService.getAll(userId);
            return res.status(200).json({
                success: true,
                data: submissions,
                message: "retrieved successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async getByJob(req: Request, res: Response, next: NextFunction) {
        try {
            const { jobId } = jobParamsSchema.parse(req.params);
            const submissions = await SubmissionService.getByJob(jobId);
            return res.status(200).json({
                success: true,
                data: submissions,
                message: "retrieved successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async create(req: Request, res: Response, next: NextFunction) {
        try {
            const data = createSubmissionSchema.parse(req.body);
            const created = await SubmissionService.create(data);
            return res.status(201).json({
                success: true,
                data: created,
                message: "created successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async uploadDocument(req: Request, res: Response, next: NextFunction) {
        try {
            const { id } = submissionParamsSchema.parse(req.params);

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    data: null,
                    message: "No document file provided",
                });
            }

            const userId = (req as any).token?.id || (req as any).token?.sub;
            const documentUrl = `/uploads/documents/${req.file.filename}`;
            const updated = await SubmissionService.uploadDocument(id, documentUrl, userId);
            return res.status(200).json({
                success: true,
                data: updated,
                message: "Document uploaded successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async update(req: Request, res: Response, next: NextFunction) {
        try {
            const { id } = submissionParamsSchema.parse(req.params);

            const idempotencyKey = req.body.idempotencyKey || 
                                   req.headers["idempotency-key"] || 
                                   req.headers["x-idempotency-key"];

            const payload = {
                ...req.body,
                ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey) } : {})
            };

            const data = updateSubmissionSchema.parse(payload);
            const userId = (req as any).token?.id || (req as any).token?.sub;
            const updated = await SubmissionService.update(id, data, userId);

            return res.status(200).json({
                success: true,
                data: updated,
                message: "updated successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async remove(req: Request, res: Response, next: NextFunction) {
        try {
            const { id } = submissionParamsSchema.parse(req.params);
            const userId = (req as any).token?.id || (req as any).token?.sub;
            await SubmissionService.delete(id, userId);
            return res.status(200).json({
                success: true,
                data: null,
                message: "deleted successfully",
            });
        } catch (error) {
            next(error);
        }
    }
}
