import type { NextFunction, Request, Response } from "express";
import { JobService } from "@/services/job.service";
import { updateJobSchema } from "@/dtos/job.dto";
import z from "zod";

const jobParamsSchema = z.object({
    id: z.uuid({ message: "Job id must be a valid UUID" }),
});

export class JobController {
    static async getAll(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = (req as any).token?.id || (req as any).token?.sub;
            const jobs = await JobService.getAll(userId);

            return res.status(200).json({
                success: true,
                data: jobs,
                message: "retrieved successfully",
              });
        } catch (error) {
            next(error)
        }
    }

    static async getById(req: Request, res: Response, next: NextFunction) {
        try {
            const params = jobParamsSchema.parse(req.params);

            const job = await JobService.getById(params.id);

            return res.status(200).json({
                success: true,
                data: job,
                message: "retrieved successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async create(req: Request, res: Response, next: NextFunction) {
        try {
            const job = await JobService.create(req.body)
            return res.status(201).json({
                success: true,
                data: job,
                message: "created successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async update(req: Request, res: Response, next: NextFunction) {
        try {
            const params = jobParamsSchema.parse(req.params);

            const idempotencyKey = req.body.idempotencyKey || 
                                   req.headers["idempotency-key"] || 
                                   req.headers["x-idempotency-key"];

            const payload = {
                ...req.body,
                ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey) } : {})
            };

            const data = updateJobSchema.parse(payload);
            const job = await JobService.update(params.id, data);

            return res.status(200).json({
                success: true,
                data: job,
                message: "update successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async remove(req: Request, res: Response, next: NextFunction) {
        const jobParamsSchema = z.object({
            id: z.uuid({ message: "Job id must be a valid UUID" }),
        });
        try {
            const params = jobParamsSchema.parse(req.params);
            await JobService.delete(params.id);

            return res.status(200).json({
                success: true,
                data: null,
                message: "delete successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async uploadAudio(req: Request, res: Response, next: NextFunction) {
        try {
            const params = jobParamsSchema.parse(req.params);

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    data: null,
                    message: "No audio file provided",
                });
            }

            const audioUrl = `/uploads/${req.file.filename}`;
            const job = await JobService.uploadAudio(params.id, audioUrl);

            return res.status(200).json({
                success: true,
                data: job,
                message: "Audio uploaded successfully",
            });
        } catch (error) {
            next(error);
        }
    }
}