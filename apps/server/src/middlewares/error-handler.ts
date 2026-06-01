import type { NextFunction, Request, Response } from "express";
import { AppError } from "@/errors/app-error";
import { ZodError } from "zod";
import {logger} from "@/middlewares/logger";

function sanitizeBody(body: unknown) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return body;
    }

    const clone = { ...(body as Record<string, unknown>) };

    const sensitiveKeys = [
        "password",
        "confirmPassword",
        "token",
        "accessToken",
        "refreshToken",
        "authorization",
        "secret",
    ];

    for (const key of sensitiveKeys) {
        if (key in clone) {
            clone[key] = "[REDACTED]";
        }
    }

    return clone;
}

export function errorHandler(
    error: unknown,
    req: Request,
    res: Response,
    _next: NextFunction,
) {
    const baseLog = {
        method: req.method,
        endpoint: req.originalUrl,
        params: req.params,
        query: req.query,
        body: sanitizeBody(req.body),
    };

    if (error instanceof ZodError) {
        logger.error("Validation failed", {
            ...baseLog,
            errors: error.flatten(),
            statusCode: 400,
        });

        return res.status(400).json({
            success: false,
            data: null,
            message: "Validation failed",
            errors: error.flatten(),
        });
    }

    if (error instanceof AppError) {
        logger.error(error.message, {
            ...baseLog,
            statusCode: error.statusCode,
        });

        return res.status(error.statusCode).json({
            success: false,
            data: null,
            message: error.message,
        });
    }

    logger.error("Internal server error", {
        ...baseLog,
        statusCode: 500,
    });

    return res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
    });
}