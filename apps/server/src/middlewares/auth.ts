import type { JwtPayload } from 'jsonwebtoken';
import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from 'express';
import {AppError} from "@/errors/app-error";

export interface CustomRequest extends Request {
    token: string | JwtPayload;
}

export const auth = async (req: Request, _res: Response, next: NextFunction) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            throw new Error();
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET!);
        (req as CustomRequest).token = decoded;

        next();
    } catch (err) {
        throw new AppError(401, "Unauthorized");
    }
};