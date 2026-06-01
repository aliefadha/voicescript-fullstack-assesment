import type { NextFunction, Request, Response } from "express";
import { UserService } from "@/services/user.service";
import z from "zod";

const userParamsSchema = z.object({
    id: z.uuid({ message: "User id must be a valid UUID" }),
});

const userQuerySchema = z.object({
    role: z.string().optional(),
    location: z.string().optional(),
});

export class UserController {
    static async getAll(req: Request, res: Response, next: NextFunction) {
        try {
            const query = userQuerySchema.parse(req.query);
            const users = await UserService.getAll(query.role, query.location);

            return res.status(200).json({
                success: true,
                data: users,
                message: "retrieved successfully",
            });
        } catch (error) {
            next(error)
        }
    }

    static async getById(req: Request, res: Response, next: NextFunction) {
        try {
            const params = userParamsSchema.parse(req.params);

            const user = await UserService.getById(params.id);

            return res.status(200).json({
                success: true,
                data: user,
                message: "retrieved successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async create(req: Request, res: Response, next: NextFunction) {
        try {
            const user = await UserService.create(req.body)
            return res.status(201).json({
                success: true,
                data: user,
                message: "created successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async update(req: Request, res: Response, next: NextFunction) {
        try {
            const params = userParamsSchema.parse(req.params);

            const user = await UserService.update(params.id, req.body);

            return res.status(200).json({
                success: true,
                data: user,
                message: "update successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    static async remove(req: Request, res: Response, next: NextFunction) {
        try {
            const params = userParamsSchema.parse(req.params);
            await UserService.delete(params.id);

            return res.status(200).json({
                success: true,
                data: null,
                message: "delete successfully",
            });
        } catch (error) {
            next(error);
        }
    }
}