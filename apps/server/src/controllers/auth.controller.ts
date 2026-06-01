import type { NextFunction, Request, Response } from "express";
import { AuthService } from "@/services/auth.service";
import { AppError } from "@/errors/app-error";
import z from "zod";

const refreshSchema = z.object({
    refreshToken: z.string({ message: "Refresh token is required" }),
});

export class AuthController {
    static async login(req: Request, res: Response, next: NextFunction) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                throw new AppError(400, "Email and password are required");
            }

            const foundUser = await AuthService.login(email, password);

            if (!foundUser) {
                throw new AppError(401, "Invalid email or password");
            }

            return res.status(200).json({
                message: "Login successful",
                data: foundUser,
            });
        } catch (error) {
            next(error);
        }
    }

    static async refresh(req: Request, res: Response, next: NextFunction) {
        try {
            const body = refreshSchema.parse(req.body);

            const result = await AuthService.refresh(body.refreshToken);

            res.status(200).json(result);
        } catch (error) {
            next(error);
        }
    }

    static async logout(req: Request, res: Response, next: NextFunction) {
        try {
            const body =refreshSchema.parse(req.body)

            const result = await AuthService.logout(body.refreshToken);

            res.status(200).json(result);
        } catch (error) {
            next(error);
        }
    }
}